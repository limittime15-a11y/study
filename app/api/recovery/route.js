import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reconcileRecoveryPlan } from "@/lib/recovery";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const plan = await reconcileRecoveryPlan(user);
  return NextResponse.json({ recovery: plan.recovery, todayRecovery: plan.todayRecovery });
}

export async function PATCH(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  await prisma.recoveryTask.updateMany({
    where: { id: body.id, userId: user.id },
    data: { recoveryStatus: body.recoveryStatus }
  });
  const recovery = await prisma.recoveryTask.findFirst({
    where: { id: body.id, userId: user.id }
  });
  return NextResponse.json({ recovery });
}
