import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const monthlyPlans = await prisma.monthlyPlan.findMany({ orderBy: { monthNumber: "asc" } });
  return NextResponse.json({ user, monthlyPlans });
}

export async function PATCH(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json();
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      startDate: body.startDate ? new Date(`${body.startDate}T00:00:00`) : user.startDate,
      currentMonth: Number(body.currentMonth || user.currentMonth),
      planLength: Number(body.planLength || user.planLength),
      darkMode: Boolean(body.darkMode)
    },
    select: {
      id: true,
      email: true,
      name: true,
      startDate: true,
      currentMonth: true,
      planLength: true,
      darkMode: true
    }
  });
  return NextResponse.json({ user: updated });
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  await prisma.recoveryTask.deleteMany({ where: { userId: user.id } });
  await prisma.userProgress.deleteMany({ where: { userId: user.id } });
  return NextResponse.json({ ok: true });
}
