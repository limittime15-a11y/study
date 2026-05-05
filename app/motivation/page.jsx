import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Card, MetricCard, statusTone } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardSummary } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export default async function MotivationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const summary = await getDashboardSummary(user);
  const condition = summary.todayProgress?.dayStatus || "Not Started";

  return (
    <AppShell title="Motivation" subtitle="Use the message that matches your current study condition.">
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard label="Today condition" value={condition} detail={summary.todayProgress?.progressLevel || "Start today's first task"} tone={statusTone(condition)} />
        <MetricCard label="Active streak" value={summary.streak} detail="Consecutive active days" tone="green" />
        <MetricCard label="Recovery queue" value={summary.pendingTasks} detail="Pending shifted tasks" tone="yellow" />
      </div>
      <Card title="Motivation of the Day">
        <p className="text-2xl font-semibold leading-10">{summary.motivation}</p>
      </Card>
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <MotivationBlock title="Completed Today" text="Good execution. Keep the routine boring enough to repeat tomorrow." />
        <MotivationBlock title="Partially Completed" text="You still moved. Convert the movement into proof with one practical task." />
        <MotivationBlock title="Missed One Day" text="Restart with one core task only. Do not drag the whole backlog into your head." />
        <MotivationBlock title="Missed Many Days" text="Create a small restart plan: one theory idea, one practical output, one commit." />
        <MotivationBlock title="Consistent" text="Protect the schedule. Consistency grows when the plan stays realistic." />
        <MotivationBlock title="Poor Progress" text="No shame loop. Reduce the load and recover the next useful task." />
      </div>
    </AppShell>
  );
}

function MotivationBlock({ title, text }) {
  return (
    <Card title={title}>
      <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">{text}</p>
    </Card>
  );
}
