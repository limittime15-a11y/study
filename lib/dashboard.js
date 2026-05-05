import { prisma } from "@/lib/prisma";
import { reconcileRecoveryPlan } from "@/lib/recovery";
import { dateForStudyDay, monthDayFromStudyDay, motivationFor, studyDayFromStart } from "@/lib/scoring";

export async function getDashboardSummary(user) {
  const recoveryPlan = await reconcileRecoveryPlan(user);
  const currentStudyDay = studyDayFromStart(user.startDate);
  const todayPosition = monthDayFromStudyDay(currentStudyDay);
  const planLength = Math.max(Number(user.planLength || 1), 1);
  const totalStudyDays = planLength * 30;
  const daysLeft = Math.max(totalStudyDays - currentStudyDay, 0);
  const displayCurrentMonth = Math.min(todayPosition.monthNumber, planLength);
  const todayTask =
    (await prisma.dailyTask.findUnique({
      where: {
        monthNumber_dayNumber: {
          monthNumber: todayPosition.monthNumber,
          dayNumber: todayPosition.dayNumber
        }
      }
    })) ||
    (await prisma.dailyTask.findFirst({ where: { monthNumber: displayCurrentMonth, dayNumber: 30 } })) ||
    (await prisma.dailyTask.findFirst({ orderBy: [{ monthNumber: "desc" }, { dayNumber: "desc" }] }));

  const tomorrowPosition = monthDayFromStudyDay(currentStudyDay + 1);
  const tomorrowTask = await prisma.dailyTask.findUnique({
    where: {
      monthNumber_dayNumber: {
        monthNumber: tomorrowPosition.monthNumber,
        dayNumber: tomorrowPosition.dayNumber
      }
    }
  });

  const allProgress = await prisma.userProgress.findMany({
    where: { userId: user.id },
    orderBy: [{ monthNumber: "asc" }, { dayNumber: "asc" }]
  });
  const todayProgress = todayTask
    ? allProgress.find((item) => item.monthNumber === todayTask.monthNumber && item.dayNumber === todayTask.dayNumber)
    : null;

  const recoveryTasks = recoveryPlan.recovery;

  const completedDays = allProgress.filter((item) => item.progressPercentage >= 80).length;
  const activeDays = allProgress.filter((item) => item.dayStatus === "Active Day").length;
  const passiveDays = allProgress.filter((item) => item.dayStatus === "Passive Day").length;
  const missedDays = allProgress.filter((item) => item.dayStatus === "Missed Day").length;
  const overallProgress = Math.round(
    allProgress.reduce((sum, item) => sum + item.progressPercentage, 0) / Math.max(currentStudyDay, 1)
  );
  const currentMonthProgress = allProgress.filter((item) => item.monthNumber === displayCurrentMonth);
  const monthlyProgress = Math.round(
    currentMonthProgress.reduce((sum, item) => sum + item.progressPercentage, 0) / 30
  );
  const currentWeekStart = Math.max(todayPosition.dayNumber - ((todayPosition.dayNumber - 1) % 7), 1);
  const weeklyProgressRows = currentMonthProgress.filter(
    (item) => item.dayNumber >= currentWeekStart && item.dayNumber < currentWeekStart + 7
  );
  const weeklyProgress = Math.round(
    weeklyProgressRows.reduce((sum, item) => sum + item.progressPercentage, 0) / 7
  );
  const pendingTasks = recoveryPlan.pendingCount;
  const todayRecoveryTasks = recoveryPlan.todayRecovery.slice(0, 2);
  const streak = calculateStreak(allProgress);
  const studySpeed = currentStudyDay > 0 ? `${completedDays}/${currentStudyDay} strong days` : "No days yet";

  return {
    user,
    currentStudyDay,
    currentMonth: displayCurrentMonth,
    planLength,
    totalStudyDays,
    daysLeft,
    courseStartDate: user.startDate,
    todayDate: dateForStudyDay(user.startDate, currentStudyDay),
    todayTask,
    todayProgress,
    tomorrowTask,
    overallProgress,
    monthlyProgress,
    weeklyProgress,
    studySpeed,
    activeDays,
    passiveDays,
    missedDays,
    pendingTasks,
    todayRecoveryTasks,
    streak,
    recoveryTasks,
    motivation: motivationFor({
      todayProgress,
      missedCount: missedDays,
      streak,
      pendingRecovery: pendingTasks,
      todayTask
    })
  };
}

function calculateStreak(progress) {
  let streak = 0;
  for (const item of [...progress].sort((a, b) => b.date - a.date)) {
    if (item.dayStatus === "Active Day") streak += 1;
    else break;
  }
  return streak;
}
