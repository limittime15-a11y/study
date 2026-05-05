import { prisma } from "@/lib/prisma";
import { dateForStudyDay, taskLists } from "@/lib/scoring";

const MAX_SHIFTED_TASKS_PER_DAY = 2;
const ACTIVE_RECOVERY_STATUSES = ["Must Complete", "Can Shift", "Can Compress"];

export async function reconcileRecoveryPlan(user) {
  const tasks = await prisma.dailyTask.findMany({
    orderBy: [{ monthNumber: "asc" }, { dayNumber: "asc" }]
  });
  if (!tasks.length) {
    return { recovery: [], todayRecovery: [], pendingCount: 0 };
  }

  const todayStudyDay = studyDayFromStartDate(user.startDate);
  const lastLoadedStudyDay = Math.max(...tasks.map(studyDayForTask));
  const autoMissThrough = Math.min(todayStudyDay - 1, lastLoadedStudyDay);
  const tasksByStudyDay = new Map(tasks.map((task) => [studyDayForTask(task), task]));
  const taskByKey = new Map(tasks.map((task) => [taskKey(task.monthNumber, task.dayNumber), task]));

  if (autoMissThrough >= 1) {
    await createMissingProgressRows(user, tasksByStudyDay, autoMissThrough);
  }

  const progressRows = await prisma.userProgress.findMany({
    where: { userId: user.id },
    orderBy: [{ monthNumber: "asc" }, { dayNumber: "asc" }]
  });
  const relevantProgress = progressRows.filter((row) => studyDayForTask(row) <= Math.min(todayStudyDay, lastLoadedStudyDay));
  const existingRecovery = await prisma.recoveryTask.findMany({
    where: { userId: user.id },
    select: { originalMonth: true, originalDay: true, taskName: true, recoveryStatus: true }
  });
  const existingStatusByKey = new Map(existingRecovery.map((item) => [recoveryKey(item), item.recoveryStatus]));
  const recoveredKeys = new Set(
    existingRecovery.filter((item) => item.recoveryStatus === "Already Recovered").map((item) => recoveryKey(item))
  );
  const descriptors = buildRecoveryDescriptors(relevantProgress, taskByKey)
    .filter((descriptor) => !recoveredKeys.has(recoveryKey(descriptor)))
    .map((descriptor) => applyExistingRecoveryStatus(descriptor, existingStatusByKey.get(recoveryKey(descriptor))));

  await prisma.recoveryTask.deleteMany({
    where: {
      userId: user.id,
      recoveryStatus: { not: "Already Recovered" }
    }
  });

  const scheduled = scheduleRecoveryTasks(user, descriptors, todayStudyDay);
  if (scheduled.length) {
    await prisma.recoveryTask.createMany({ data: scheduled.map(({ descriptor, recoveryDate }) => toRecoveryRow(user, descriptor, recoveryDate)) });
  }

  await updateProgressRecoveryLists(user, relevantProgress, scheduled);

  const recovery = await prisma.recoveryTask.findMany({
    where: { userId: user.id },
    orderBy: [{ recoveryDate: "asc" }, { priority: "asc" }, { originalMonth: "asc" }, { originalDay: "asc" }]
  });
  const todayKey = dateKey(dateForStudyDay(user.startDate, todayStudyDay));
  const todayRecovery = recovery.filter(
    (item) => ACTIVE_RECOVERY_STATUSES.includes(item.recoveryStatus) && dateKey(item.recoveryDate) <= todayKey
  );

  return {
    recovery,
    todayRecovery,
    pendingCount: recovery.filter((item) => item.recoveryStatus !== "Already Recovered").length,
    activePendingCount: recovery.filter((item) => ACTIVE_RECOVERY_STATUSES.includes(item.recoveryStatus)).length
  };
}

function studyDayFromStartDate(startDate, now = new Date()) {
  const start = new Date(startDate);
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const nowUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(Math.floor((nowUtc - startUtc) / 86400000) + 1, 1);
}

function studyDayForTask(item) {
  return (item.monthNumber - 1) * 30 + item.dayNumber;
}

async function createMissingProgressRows(user, tasksByStudyDay, autoMissThrough) {
  const existing = await prisma.userProgress.findMany({
    where: { userId: user.id },
    select: { monthNumber: true, dayNumber: true }
  });
  const existingKeys = new Set(existing.map((item) => taskKey(item.monthNumber, item.dayNumber)));
  const rows = [];

  for (let studyDay = 1; studyDay <= autoMissThrough; studyDay += 1) {
    const task = tasksByStudyDay.get(studyDay);
    if (!task || existingKeys.has(taskKey(task.monthNumber, task.dayNumber))) continue;
    const lists = taskLists({ theoryDone: false, practicalDone: false, revisionDone: false, githubDone: false });
    rows.push({
      userId: user.id,
      dailyTaskId: task.id,
      date: dateForStudyDay(user.startDate, studyDay),
      monthNumber: task.monthNumber,
      dayNumber: task.dayNumber,
      theoryDone: false,
      practicalDone: false,
      revisionDone: false,
      githubDone: false,
      timeSpentMinutes: 0,
      confidenceScore: 0,
      completedTasks: JSON.stringify(lists.completedTasks),
      incompleteTasks: JSON.stringify(lists.incompleteTasks),
      shiftedTasks: "[]",
      skippedTasks: "[]",
      progressPercentage: 0,
      dayStatus: "Missed Day",
      progressLevel: "Poor Progress"
    });
  }

  if (rows.length) {
    await prisma.userProgress.createMany({ data: rows });
  }
}

function buildRecoveryDescriptors(progressRows, taskByKey) {
  const descriptors = [];

  for (const progress of progressRows) {
    const task = taskByKey.get(taskKey(progress.monthNumber, progress.dayNumber));
    if (!task || progress.dayStatus === "Active Day") continue;

    const reasonIncomplete = progress.dayStatus === "Missed Day" ? "Missed day" : "Incomplete or partially completed day";
    const parts = [
      { done: progress.theoryDone, type: "theory", taskName: `Theory: ${task.theoryTask}` },
      { done: progress.practicalDone, type: "practical", taskName: `Practical: ${task.practicalTask}` },
      { done: progress.revisionDone, type: "revision", taskName: `Revision: ${task.revisionTask}` },
      { done: progress.githubDone, type: "proof", taskName: `GitHub proof: ${task.githubTask}` }
    ];

    for (const part of parts) {
      if (part.done) continue;
      const recoveryStatus = recoveryStatusFor(task, part.type);
      descriptors.push({
        originalMonth: task.monthNumber,
        originalDay: task.dayNumber,
        originalStudyDay: studyDayForTask(task),
        taskName: part.taskName,
        taskType: part.type,
        reasonIncomplete,
        recoveryStatus,
        priority: priorityFor(task, part.type),
        canShift: recoveryStatus !== "Can Skip",
        canSkip: recoveryStatus === "Can Skip",
        canCompress: recoveryStatus === "Can Compress",
        suggestedAction: suggestedActionFor(recoveryStatus, part.type)
      });
    }
  }

  return descriptors.sort(compareRecoveryDescriptors);
}

function recoveryStatusFor(task, taskType) {
  if (isOptional(task)) return "Can Skip";
  if (taskType === "revision" || isReview(task)) return "Can Compress";
  if (taskType === "proof") return "Can Shift";
  return "Must Complete";
}

function applyExistingRecoveryStatus(descriptor, existingStatus) {
  const allowedStatuses = ["Must Complete", "Can Shift", "Can Compress", "Can Skip"];
  if (!allowedStatuses.includes(existingStatus)) return descriptor;
  return {
    ...descriptor,
    recoveryStatus: existingStatus,
    canShift: existingStatus !== "Can Skip",
    canSkip: existingStatus === "Can Skip",
    canCompress: existingStatus === "Can Compress",
    suggestedAction: suggestedActionFor(existingStatus, descriptor.taskType)
  };
}

function priorityFor(task, taskType) {
  if (isOptional(task)) return "low";
  if (taskType === "practical" || taskType === "theory") return "high";
  if (taskType === "proof") return "medium";
  return isReview(task) ? "low" : "medium";
}

function suggestedActionFor(status, taskType) {
  if (status === "Can Skip") return "Optional backlog. Skip this if it blocks the current week.";
  if (status === "Can Compress") return "Compress into a short review block before starting extra work.";
  if (taskType === "proof") return "Submit late proof or a clear note before the next proof task.";
  return "Recover this core task before adding optional study.";
}

function compareRecoveryDescriptors(a, b) {
  const statusRank = { "Must Complete": 0, "Can Shift": 1, "Can Compress": 2, "Can Skip": 3 };
  const priorityRank = { high: 0, medium: 1, low: 2 };
  return (
    statusRank[a.recoveryStatus] - statusRank[b.recoveryStatus] ||
    priorityRank[a.priority] - priorityRank[b.priority] ||
    a.originalStudyDay - b.originalStudyDay
  );
}

function scheduleRecoveryTasks(user, descriptors, todayStudyDay) {
  const scheduled = [];
  const loadByDate = new Map();

  for (const descriptor of descriptors) {
    if (descriptor.recoveryStatus === "Can Skip") {
      scheduled.push({ descriptor, recoveryDate: dateForStudyDay(user.startDate, todayStudyDay) });
      continue;
    }

    let offset = 0;
    while (true) {
      const recoveryDate = dateForStudyDay(user.startDate, todayStudyDay + offset);
      const key = dateKey(recoveryDate);
      const load = loadByDate.get(key) || 0;
      if (load < MAX_SHIFTED_TASKS_PER_DAY) {
        loadByDate.set(key, load + 1);
        scheduled.push({ descriptor, recoveryDate });
        break;
      }
      offset += 1;
    }
  }

  return scheduled;
}

function toRecoveryRow(user, descriptor, recoveryDate) {
  return {
    userId: user.id,
    originalMonth: descriptor.originalMonth,
    originalDay: descriptor.originalDay,
    taskName: descriptor.taskName,
    taskType: descriptor.taskType,
    reasonIncomplete: descriptor.reasonIncomplete,
    recoveryDate,
    recoveryStatus: descriptor.recoveryStatus,
    priority: descriptor.priority,
    canShift: descriptor.canShift,
    canSkip: descriptor.canSkip,
    canCompress: descriptor.canCompress,
    suggestedAction: descriptor.suggestedAction
  };
}

async function updateProgressRecoveryLists(user, progressRows, scheduled) {
  const byOriginalDay = new Map();

  for (const item of scheduled) {
    const key = taskKey(item.descriptor.originalMonth, item.descriptor.originalDay);
    const current = byOriginalDay.get(key) || { shifted: [], skipped: [] };
    if (item.descriptor.recoveryStatus === "Can Skip") {
      current.skipped.push(item.descriptor.taskName);
    } else {
      current.shifted.push(item.descriptor.taskName);
    }
    byOriginalDay.set(key, current);
  }

  await Promise.all(
    progressRows.map((progress) => {
      const grouped = byOriginalDay.get(taskKey(progress.monthNumber, progress.dayNumber)) || { shifted: [], skipped: [] };
      return prisma.userProgress.update({
        where: { id: progress.id },
        data: {
          shiftedTasks: JSON.stringify(grouped.shifted),
          skippedTasks: JSON.stringify(grouped.skipped)
        }
      });
    })
  );
}

function isOptional(task) {
  return /optional/i.test(task.priority || "") || /optional/i.test(task.status || "");
}

function isReview(task) {
  return /review/i.test(task.priority || "") || /review/i.test(task.topic || "");
}

function taskKey(monthNumber, dayNumber) {
  return `${monthNumber}:${dayNumber}`;
}

function recoveryKey(item) {
  return `${item.originalMonth}:${item.originalDay}:${item.taskName}`;
}

function dateKey(date) {
  return new Date(date).toISOString().slice(0, 10);
}
