-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "currentMonth" INTEGER NOT NULL DEFAULT 1,
    "planLength" INTEGER NOT NULL DEFAULT 6,
    "darkMode" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Syllabus" (
    "id" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "learningGoal" TEXT NOT NULL,
    "syllabusUnits" TEXT NOT NULL,
    "monthRoadmap" TEXT NOT NULL,
    "toolsRequired" TEXT NOT NULL,
    "finalProject" TEXT NOT NULL,
    "theoryPracticalRatio" TEXT NOT NULL,
    "skillOutcomes" TEXT NOT NULL,
    "importantRules" TEXT NOT NULL,
    "projectMilestones" TEXT NOT NULL,
    "progressRules" TEXT NOT NULL,
    "recoveryRules" TEXT NOT NULL,
    "durationMonths" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Syllabus_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyPlan" (
    "id" TEXT NOT NULL,
    "monthNumber" INTEGER NOT NULL,
    "theme" TEXT NOT NULL,
    "durationDays" INTEGER NOT NULL,
    "sourceJsonName" TEXT NOT NULL,
    "sourcePdfName" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MonthlyPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailyTask" (
    "id" TEXT NOT NULL,
    "monthNumber" INTEGER NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "topic" TEXT NOT NULL,
    "theoryTask" TEXT NOT NULL,
    "practicalTask" TEXT NOT NULL,
    "revisionTask" TEXT NOT NULL,
    "githubTask" TEXT NOT NULL,
    "motivation" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "estimatedTime" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Not Started',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DailyTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dailyTaskId" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "monthNumber" INTEGER NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "theoryDone" BOOLEAN NOT NULL DEFAULT false,
    "practicalDone" BOOLEAN NOT NULL DEFAULT false,
    "revisionDone" BOOLEAN NOT NULL DEFAULT false,
    "githubDone" BOOLEAN NOT NULL DEFAULT false,
    "timeSpentMinutes" INTEGER NOT NULL DEFAULT 0,
    "confidenceScore" INTEGER NOT NULL DEFAULT 0,
    "completedTasks" TEXT NOT NULL,
    "incompleteTasks" TEXT NOT NULL,
    "shiftedTasks" TEXT NOT NULL,
    "skippedTasks" TEXT NOT NULL,
    "progressPercentage" INTEGER NOT NULL DEFAULT 0,
    "dayStatus" TEXT NOT NULL DEFAULT 'Not Started',
    "progressLevel" TEXT NOT NULL DEFAULT 'Poor Progress',
    "githubProof" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UserProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecoveryTask" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "originalMonth" INTEGER NOT NULL,
    "originalDay" INTEGER NOT NULL,
    "taskName" TEXT NOT NULL,
    "taskType" TEXT NOT NULL,
    "reasonIncomplete" TEXT NOT NULL,
    "recoveryDate" TIMESTAMP(3) NOT NULL,
    "recoveryStatus" TEXT NOT NULL DEFAULT 'Must Complete',
    "priority" TEXT NOT NULL,
    "canShift" BOOLEAN NOT NULL DEFAULT true,
    "canSkip" BOOLEAN NOT NULL DEFAULT false,
    "canCompress" BOOLEAN NOT NULL DEFAULT false,
    "suggestedAction" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecoveryTask_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyPlan_monthNumber_key" ON "MonthlyPlan"("monthNumber");

-- CreateIndex
CREATE UNIQUE INDEX "DailyTask_monthNumber_dayNumber_key" ON "DailyTask"("monthNumber", "dayNumber");

-- CreateIndex
CREATE UNIQUE INDEX "UserProgress_userId_monthNumber_dayNumber_key" ON "UserProgress"("userId", "monthNumber", "dayNumber");

-- AddForeignKey
ALTER TABLE "DailyTask" ADD CONSTRAINT "DailyTask_monthNumber_fkey" FOREIGN KEY ("monthNumber") REFERENCES "MonthlyPlan"("monthNumber") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProgress" ADD CONSTRAINT "UserProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserProgress" ADD CONSTRAINT "UserProgress_dailyTaskId_fkey" FOREIGN KEY ("dailyTaskId") REFERENCES "DailyTask"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecoveryTask" ADD CONSTRAINT "RecoveryTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
