import { redirect } from "next/navigation";
import { ProgressClient } from "@/components/ProgressClient";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reconcileRecoveryPlan } from "@/lib/recovery";
import { serialize } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  await reconcileRecoveryPlan(user);

  const progress = await prisma.userProgress.findMany({
    where: { userId: user.id },
    orderBy: [{ monthNumber: "asc" }, { dayNumber: "asc" }]
  });
  const recovery = await prisma.recoveryTask.findMany({
    where: { userId: user.id },
    orderBy: { recoveryDate: "asc" }
  });

  return <ProgressClient initialData={serialize({ progress, recovery })} />;
}
