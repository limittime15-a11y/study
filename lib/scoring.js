export const TASK_LABELS = {
  theoryDone: "Theory task",
  practicalDone: "Practical task",
  revisionDone: "Revision task",
  githubDone: "GitHub/proof task"
};

export function calculateScore(input) {
  let score = 0;
  if (input.theoryDone) score += 20;
  if (input.practicalDone) score += 35;
  if (input.githubDone) score += 20;
  if (input.revisionDone) score += 10;
  if ((input.timeSpentMinutes || 0) >= (input.estimatedTime || 90)) score += 10;
  if ((input.confidenceScore || 0) >= 4) score += 5;
  return Math.min(score, 100);
}

export function progressLevel(score) {
  if (score >= 80) return "Excellent Progress";
  if (score >= 60) return "Good Progress";
  if (score >= 40) return "Normal Progress";
  return "Poor Progress";
}

export function classifyDay(input) {
  if (input.practicalDone && input.githubDone) return "Active Day";
  if (input.theoryDone || input.revisionDone || input.practicalDone || input.githubDone) return "Passive Day";
  return "Missed Day";
}

export function taskLists(input) {
  const completedTasks = [];
  const incompleteTasks = [];

  for (const [key, label] of Object.entries(TASK_LABELS)) {
    if (input[key]) completedTasks.push(label);
    else incompleteTasks.push(label);
  }

  return { completedTasks, incompleteTasks };
}

export function studyDayFromStart(startDate, now = new Date()) {
  const start = new Date(startDate);
  const startUtc = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const nowUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((nowUtc - startUtc) / 86400000) + 1;
  return Math.max(diffDays, 1);
}

export function monthDayFromStudyDay(studyDay) {
  const monthNumber = Math.max(Math.ceil(studyDay / 30), 1);
  const dayNumber = ((studyDay - 1) % 30) + 1;
  return { monthNumber, dayNumber };
}

export function dateForStudyDay(startDate, studyDay) {
  const date = new Date(startDate);
  date.setDate(date.getDate() + studyDay - 1);
  return date;
}

export function motivationFor({ todayProgress, missedCount, streak, pendingRecovery, todayTask }) {
  if (missedCount >= 3) {
    return "Restart small today: one core task, one practical proof, no self-punishment.";
  }
  if (todayProgress?.dayStatus === "Missed Day") {
    return "One missed day is recoverable. Protect the next core task and rebuild from there.";
  }
  if (todayProgress?.dayStatus === "Passive Day") {
    return "You moved, but the plan needs proof. Complete one practical output before adding more reading.";
  }
  if (todayProgress?.dayStatus === "Active Day") {
    return "Excellent execution. Keep the same rhythm and write down what worked.";
  }
  if (streak >= 5) {
    return "Your consistency is becoming a system. Keep the routine light enough to repeat.";
  }
  if (pendingRecovery > 0) {
    return "Recovery is part of execution. Finish one shifted task before starting extra work.";
  }
  return todayTask?.motivation || "Start with the smallest visible task and let momentum do the rest.";
}
