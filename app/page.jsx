import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Badge, Card, MetricCard, ProgressBar, statusTone } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardSummary } from "@/lib/dashboard";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const summary = await getDashboardSummary(user);
  const today = summary.todayTask;
  const progressLevel = summary.todayProgress?.progressLevel || "Not Started";

  return (
    <AppShell
      title="Study"
      subtitle={`Day ${summary.currentStudyDay} · ${summary.daysLeft} days left · ${summary.planLength}-month course · Month ${summary.currentMonth}/${summary.planLength} · Started ${formatDashboardDate(summary.courseStartDate)} · Today ${formatDashboardDate(summary.todayDate)}`}
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Overall progress" value={`${summary.overallProgress}%`} detail={progressLevel} tone={statusTone(progressLevel)} />
        <MetricCard label="Monthly progress" value={`${summary.monthlyProgress}%`} detail="Current 30-day plan" tone="blue" />
        <MetricCard label="Weekly progress" value={`${summary.weeklyProgress}%`} detail="This week average" tone="yellow" />
        <MetricCard label="Study speed" value={summary.studySpeed} detail={`${summary.streak} active-day streak`} tone="green" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
        <Card title="Today’s Focus" action={<Badge tone={statusTone(summary.todayProgress?.dayStatus)}>{summary.todayProgress?.dayStatus || "Not Started"}</Badge>}>
          <h2 className="text-2xl font-semibold">{today?.topic}</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <TaskBlock label="Theory" text={today?.theoryTask} />
            <TaskBlock label="Practical" text={today?.practicalTask} />
            <TaskBlock label="Revision" text={today?.revisionTask} />
            <TaskBlock label="GitHub Proof" text={today?.githubTask} />
          </div>
        </Card>

        <Card title="Progress Percentage">
          <div className="space-y-4">
            <ProgressRow label="Overall" value={summary.overallProgress} />
            <ProgressRow label="Monthly" value={summary.monthlyProgress} />
            <ProgressRow label="Weekly" value={summary.weeklyProgress} />
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Active / Passive / Missed Days">
          <div className="grid grid-cols-3 gap-3 text-center">
            <MiniStat label="Active" value={summary.activeDays} tone="text-emerald-600" />
            <MiniStat label="Passive" value={summary.passiveDays} tone="text-amber-600" />
            <MiniStat label="Missed" value={summary.missedDays} tone="text-red-600" />
          </div>
        </Card>
        <Card title="Pending Recovery">
          <p className="text-3xl font-semibold">{summary.pendingTasks}</p>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Shifted, compressed, or skippable tasks still tracked.</p>
        </Card>
        <Card title="GitHub Proof">
          <p className="text-sm text-slate-600 dark:text-slate-300">{today?.githubTask}</p>
          <p className="mt-3 text-xs text-slate-500">Saved proof keeps the day active.</p>
        </Card>
        <Card title="Motivation of the Day">
          <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">{summary.motivation}</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Shifted Tasks for Today" action={<Badge tone="blue">Max 2</Badge>}>
          {summary.todayRecoveryTasks.length ? (
            <div className="space-y-3">
              {summary.todayRecoveryTasks.map((item) => (
                <div key={item.id} className="rounded-lg border border-line p-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium">{item.taskName}</p>
                    <Badge tone={statusTone(item.recoveryStatus)}>{item.recoveryStatus}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    Month {item.originalMonth}, Day {item.originalDay}: {item.suggestedAction}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No shifted tasks are due today. Keep the normal plan moving.</p>
          )}
        </Card>
        <Card title="Tomorrow’s Plan">
          <h3 className="text-lg font-semibold">{summary.tomorrowTask?.topic || "Next monthly plan not loaded yet"}</h3>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{summary.tomorrowTask?.practicalTask || "Add the next month JSON in Settings when ready."}</p>
        </Card>
      </div>
    </AppShell>
  );
}

function TaskBlock({ label, text }) {
  return (
    <div className="rounded-lg border border-line p-4 dark:border-slate-800">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-2 text-sm leading-6">{text}</p>
    </div>
  );
}

function ProgressRow({ label, value }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold">{value}%</span>
      </div>
      <ProgressBar value={value} />
    </div>
  );
}

function MiniStat({ label, value, tone }) {
  return (
    <div>
      <p className={`text-2xl font-semibold ${tone}`}>{value}</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  );
}

function formatDashboardDate(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kathmandu"
  }).format(new Date(date));
}
