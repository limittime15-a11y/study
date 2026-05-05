"use client";

import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/AppShell";
import { Badge, Card, EmptyState, MetricCard, ProgressBar, statusTone } from "@/components/ui";

export function ProgressClient({ initialData }) {
  const data = initialData;
  const stats = useMemo(() => {
    const progress = data?.progress || [];
    const active = progress.filter((item) => item.dayStatus === "Active Day").length;
    const passive = progress.filter((item) => item.dayStatus === "Passive Day").length;
    const missed = progress.filter((item) => item.dayStatus === "Missed Day").length;
    const average = Math.round(progress.reduce((sum, item) => sum + item.progressPercentage, 0) / Math.max(progress.length, 1));
    const theory = progress.filter((item) => item.theoryDone).length;
    const practical = progress.filter((item) => item.practicalDone).length;
    const github = progress.filter((item) => item.githubDone).length;
    return { active, passive, missed, average, theory, practical, github };
  }, [data]);

  const chartData = buildWeeklyData(data.progress);

  return (
    <AppShell title="Progress Tracker" subtitle="See active, passive, missed, weekly, and monthly progress.">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Average completion" value={`${stats.average}%`} detail="Tracked days average" tone={statusTone(`${stats.average >= 80 ? "Excellent" : stats.average >= 60 ? "Good" : stats.average >= 40 ? "Normal" : "Poor"}`)} />
        <MetricCard label="Active days" value={stats.active} detail="Practical plus proof" tone="green" />
        <MetricCard label="Passive days" value={stats.passive} detail="Some study, low proof" tone="yellow" />
        <MetricCard label="Missed days" value={stats.missed} detail="Recovery required" tone="red" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.8fr]">
        <Card title="Completion Chart">
          {chartData.length ? (
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Active" fill="#059669" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Passive" fill="#d97706" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Missed" fill="#dc2626" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState>Save progress from the Daily Plan page to generate weekly charts.</EmptyState>
          )}
        </Card>
        <Card title="Theory vs Practical Balance">
          <div className="space-y-5">
            <BalanceRow label="Theory complete" value={stats.theory} total={Math.max(data.progress.length, 1)} />
            <BalanceRow label="Practical complete" value={stats.practical} total={Math.max(data.progress.length, 1)} />
            <BalanceRow label="GitHub proof" value={stats.github} total={Math.max(data.progress.length, 1)} />
          </div>
        </Card>
      </div>

      <Card title="Calendar-Style Progress" action={<Badge tone="blue">{data.progress.length} tracked days</Badge>}>
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(40px, 1fr))" }}>
          {Array.from({ length: 30 }).map((_, index) => {
            const day = index + 1;
            const item = data.progress.find((entry) => entry.dayNumber === day);
            const color =
              item?.dayStatus === "Active Day"
                ? "bg-emerald-500"
                : item?.dayStatus === "Passive Day"
                  ? "bg-amber-400"
                  : item?.dayStatus === "Missed Day"
                    ? "bg-red-500"
                    : "bg-slate-200 dark:bg-slate-800";
            return (
              <div key={day} title={`Day ${day}: ${item?.dayStatus || "Not Started"}`} className={`grid aspect-square place-items-center rounded-md text-xs font-semibold text-white ${color}`}>
                {day}
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Daily Completion">
        <div className="space-y-3">
          {data.progress.length ? data.progress.map((item) => (
            <div key={item.id} className="grid gap-2 rounded-lg border border-line p-3 dark:border-slate-800 md:grid-cols-[100px_1fr_160px] md:items-center">
              <div>
                <p className="font-semibold">Day {item.dayNumber}</p>
                <Badge tone={statusTone(item.dayStatus)}>{item.dayStatus}</Badge>
              </div>
              <ProgressBar value={item.progressPercentage} />
              <p className="text-sm text-slate-500">{item.progressPercentage}% · {item.progressLevel}</p>
            </div>
          )) : <EmptyState>No saved progress yet.</EmptyState>}
        </div>
      </Card>
    </AppShell>
  );
}

function buildWeeklyData(progress) {
  const weeks = [1, 2, 3, 4, 5].map((week) => ({ label: `Week ${week}`, Active: 0, Passive: 0, Missed: 0 }));
  for (const item of progress || []) {
    const weekIndex = Math.min(Math.floor((item.dayNumber - 1) / 7), 4);
    if (item.dayStatus === "Active Day") weeks[weekIndex].Active += 1;
    if (item.dayStatus === "Passive Day") weeks[weekIndex].Passive += 1;
    if (item.dayStatus === "Missed Day") weeks[weekIndex].Missed += 1;
  }
  return weeks.filter((week) => week.Active || week.Passive || week.Missed);
}

function BalanceRow({ label, value, total }) {
  const percent = Math.round((value / total) * 100);
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span>{label}</span>
        <span>{value}/{total}</span>
      </div>
      <ProgressBar value={percent} />
    </div>
  );
}
