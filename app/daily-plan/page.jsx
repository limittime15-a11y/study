import { redirect } from "next/navigation";
import { DailyPlanClient } from "@/components/DailyPlanClient";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serialize } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function DailyPlanPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const tasks = await prisma.dailyTask.findMany({
    where: { monthNumber: user.currentMonth },
    orderBy: { dayNumber: "asc" }
  });
  const progress = await prisma.userProgress.findMany({
    where: { userId: user.id, monthNumber: user.currentMonth }
  });

  return <DailyPlanClient initialTasks={serialize(tasks)} initialProgress={serialize(progress)} />;
}
