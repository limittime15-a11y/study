import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateScore, classifyDay, dateForStudyDay, progressLevel, taskLists } from "@/lib/scoring";
import { reconcileRecoveryPlan } from "@/lib/recovery";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const tasks = await prisma.dailyTask.findMany({
    where: { monthNumber: user.currentMonth },
    orderBy: { dayNumber: "asc" }
  });
  const progress = await prisma.userProgress.findMany({
    where: { userId: user.id, monthNumber: user.currentMonth }
  });

  return NextResponse.json({ tasks, progress });
}

export async function PATCH(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json();
  const monthNumber = Number(body.monthNumber || user.currentMonth);
  const dayNumber = Number(body.dayNumber);
  const task = await prisma.dailyTask.findUnique({
    where: { monthNumber_dayNumber: { monthNumber, dayNumber } }
  });
  if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });

  const progressInput = {
    theoryDone: Boolean(body.theoryDone),
    practicalDone: Boolean(body.practicalDone),
    revisionDone: Boolean(body.revisionDone),
    githubDone: Boolean(body.githubDone),
    timeSpentMinutes: Number(body.timeSpentMinutes || 0),
    confidenceScore: Number(body.confidenceScore || 0)
  };
  const score = calculateScore({ ...progressInput, estimatedTime: task.estimatedTime });
  const lists = taskLists(progressInput);
  const studyDay = (monthNumber - 1) * 30 + dayNumber;
  const date = dateForStudyDay(user.startDate, studyDay);
  const dayStatus =
    body.dayStatus && body.dayStatus !== "Auto" ? normalizeStatus(body.dayStatus, progressInput) : classifyDay(progressInput);
  const level = progressLevel(score);

  const saved = await prisma.userProgress.upsert({
    where: { userId_monthNumber_dayNumber: { userId: user.id, monthNumber, dayNumber } },
    create: {
      userId: user.id,
      dailyTaskId: task.id,
      date,
      monthNumber,
      dayNumber,
      ...progressInput,
      completedTasks: JSON.stringify(lists.completedTasks),
      incompleteTasks: JSON.stringify(lists.incompleteTasks),
      shiftedTasks: "[]",
      skippedTasks: "[]",
      progressPercentage: score,
      dayStatus,
      progressLevel: level,
      githubProof: body.githubProof || null,
      notes: body.notes || null
    },
    update: {
      dailyTaskId: task.id,
      date,
      ...progressInput,
      completedTasks: JSON.stringify(lists.completedTasks),
      incompleteTasks: JSON.stringify(lists.incompleteTasks),
      progressPercentage: score,
      dayStatus,
      progressLevel: level,
      githubProof: body.githubProof || null,
      notes: body.notes || null
    }
  });

  await reconcileRecoveryPlan(user);
  return NextResponse.json({ progress: saved });
}

function normalizeStatus(status, progressInput) {
  if (status === "Active Day") return "Active Day";
  if (status === "Passive Day") return "Passive Day";
  if (status === "Missed Day") return "Missed Day";
  if (status === "Completed") return "Active Day";
  if (status === "Partially Completed" || status === "Shifted to Next Day") return "Passive Day";
  if (status === "Missed" || status === "Skipped") return "Missed Day";
  return classifyDay(progressInput);
}
