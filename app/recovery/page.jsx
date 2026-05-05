import { redirect } from "next/navigation";
import { RecoveryClient } from "@/components/RecoveryClient";
import { getCurrentUser } from "@/lib/auth";
import { reconcileRecoveryPlan } from "@/lib/recovery";
import { serialize } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function RecoveryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const plan = await reconcileRecoveryPlan(user);

  return <RecoveryClient initialRecovery={serialize(plan.recovery)} />;
}
