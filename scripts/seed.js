const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const syllabus = require("../data/phase1_syllabus.json");
const month1 = require("../data/phase2_month1_plan.json");
const progressSample = require("../data/progress_sample.json");

const prisma = new PrismaClient();

async function main() {
  await prisma.syllabus.deleteMany();
  await prisma.syllabus.create({
    data: {
      subjectName: syllabus.subjectName,
      learningGoal: syllabus.learningGoal,
      syllabusUnits: JSON.stringify(syllabus.syllabusUnits),
      monthRoadmap: JSON.stringify(syllabus.monthRoadmap),
      toolsRequired: JSON.stringify(syllabus.toolsRequired),
      finalProject: syllabus.finalProject,
      theoryPracticalRatio: JSON.stringify(syllabus.theoryPracticalRatio),
      skillOutcomes: JSON.stringify(syllabus.skillOutcomes),
      importantRules: JSON.stringify(syllabus.importantRules),
      projectMilestones: JSON.stringify(syllabus.projectMilestones),
      progressRules: JSON.stringify(syllabus.progressRules),
      recoveryRules: JSON.stringify(syllabus.recoveryRules),
      durationMonths: syllabus.durationMonths
    }
  });

  await prisma.monthlyPlan.upsert({
    where: { monthNumber: month1.monthNumber },
    create: {
      monthNumber: month1.monthNumber,
      theme: month1.monthTheme,
      durationDays: month1.durationDays,
      sourceJsonName: "phase2_month1_plan.json",
      sourcePdfName: "Phase_2_Month_1_Foundations_Daily_Execution.pdf",
      isActive: true
    },
    update: {
      theme: month1.monthTheme,
      durationDays: month1.durationDays,
      sourceJsonName: "phase2_month1_plan.json",
      sourcePdfName: "Phase_2_Month_1_Foundations_Daily_Execution.pdf",
      isActive: true
    }
  });

  for (const day of month1.dailyPlan) {
    await prisma.dailyTask.upsert({
      where: {
        monthNumber_dayNumber: {
          monthNumber: month1.monthNumber,
          dayNumber: day.dayNumber
        }
      },
      create: {
        monthNumber: month1.monthNumber,
        dayNumber: day.dayNumber,
        topic: day.focus,
        theoryTask: day.theoryTask,
        practicalTask: day.practicalTask,
        revisionTask: day.revisionTask,
        githubTask: day.githubTask,
        motivation: day.motivation,
        priority: day.priority,
        estimatedTime: day.estimatedTime,
        status: day.status
      },
      update: {
        topic: day.focus,
        theoryTask: day.theoryTask,
        practicalTask: day.practicalTask,
        revisionTask: day.revisionTask,
        githubTask: day.githubTask,
        motivation: day.motivation,
        priority: day.priority,
        estimatedTime: day.estimatedTime,
        status: day.status
      }
    });
  }

  for (let monthNumber = 2; monthNumber <= 12; monthNumber += 1) {
    await prisma.monthlyPlan.upsert({
      where: { monthNumber },
      create: {
        monthNumber,
        theme: `Month ${monthNumber} plan placeholder`,
        durationDays: 30,
        sourceJsonName: `phase2_month${monthNumber}_plan.json`,
        isActive: false
      },
      update: {}
    });
  }

  const demo = await prisma.user.upsert({
    where: { email: progressSample.sampleUser },
    create: {
      email: progressSample.sampleUser,
      name: "Demo Student",
      passwordHash: await bcrypt.hash("password123", 12),
      startDate: new Date(`${progressSample.startDate}T00:00:00`),
      currentMonth: 1,
      planLength: 6
    },
    update: {
      startDate: new Date(`${progressSample.startDate}T00:00:00`),
      currentMonth: 1,
      planLength: 6
    }
  });

  await prisma.recoveryTask.deleteMany({ where: { userId: demo.id } });
  await prisma.userProgress.deleteMany({ where: { userId: demo.id } });

  for (const item of progressSample.progress) {
    const task = await prisma.dailyTask.findUnique({
      where: {
        monthNumber_dayNumber: {
          monthNumber: item.monthNumber,
          dayNumber: item.dayNumber
        }
      }
    });
    const completedTasks = [];
    const incompleteTasks = [];
    for (const [field, label] of [
      ["theoryDone", "Theory task"],
      ["practicalDone", "Practical task"],
      ["revisionDone", "Revision task"],
      ["githubDone", "GitHub/proof task"]
    ]) {
      if (item[field]) completedTasks.push(label);
      else incompleteTasks.push(label);
    }

    await prisma.userProgress.upsert({
      where: {
        userId_monthNumber_dayNumber: {
          userId: demo.id,
          monthNumber: item.monthNumber,
          dayNumber: item.dayNumber
        }
      },
      create: {
        userId: demo.id,
        dailyTaskId: task.id,
        date: new Date(`${item.date}T00:00:00`),
        monthNumber: item.monthNumber,
        dayNumber: item.dayNumber,
        theoryDone: item.theoryDone,
        practicalDone: item.practicalDone,
        revisionDone: item.revisionDone,
        githubDone: item.githubDone,
        timeSpentMinutes: item.timeSpentMinutes,
        confidenceScore: item.confidenceScore,
        completedTasks: JSON.stringify(completedTasks),
        incompleteTasks: JSON.stringify(incompleteTasks),
        shiftedTasks: "[]",
        skippedTasks: "[]",
        progressPercentage: item.progressPercentage,
        dayStatus: item.dayStatus,
        progressLevel: item.progressLevel,
        notes: item.notes
      },
      update: {
        dailyTaskId: task.id,
        date: new Date(`${item.date}T00:00:00`),
        theoryDone: item.theoryDone,
        practicalDone: item.practicalDone,
        revisionDone: item.revisionDone,
        githubDone: item.githubDone,
        timeSpentMinutes: item.timeSpentMinutes,
        confidenceScore: item.confidenceScore,
        completedTasks: JSON.stringify(completedTasks),
        incompleteTasks: JSON.stringify(incompleteTasks),
        shiftedTasks: "[]",
        skippedTasks: "[]",
        progressPercentage: item.progressPercentage,
        dayStatus: item.dayStatus,
        progressLevel: item.progressLevel,
        notes: item.notes
      }
    });
  }

  console.log("Seed complete. Demo login: demo@example.com / password123");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
