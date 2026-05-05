import { redirect } from "next/navigation";
import { SettingsClient } from "@/components/SettingsClient";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { serialize } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const monthlyPlans = await prisma.monthlyPlan.findMany({ orderBy: { monthNumber: "asc" } });
  return <SettingsClient initialData={serialize({ user, monthlyPlans })} />;
}
