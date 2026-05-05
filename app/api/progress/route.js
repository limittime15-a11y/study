import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reconcileRecoveryPlan } from "@/lib/recovery";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await reconcileRecoveryPlan(user);

  const progress = await prisma.userProgress.findMany({
    where: { userId: user.id },
    orderBy: [{ monthNumber: "asc" }, { dayNumber: "asc" }]
  });
  const recovery = await prisma.recoveryTask.findMany({
    where: { userId: user.id },
    orderBy: { recoveryDate: "asc" }
  });
  return NextResponse.json({ progress, recovery });
}
