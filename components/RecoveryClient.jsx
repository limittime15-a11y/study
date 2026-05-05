"use client";

import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge, Card, EmptyState, statusTone } from "@/components/ui";

const categories = ["Must Complete", "Can Shift", "Can Compress", "Can Skip", "Already Recovered"];

export function RecoveryClient({ initialRecovery }) {
  const [recovery, setRecovery] = useState(initialRecovery);

  async function load() {
    const response = await fetch("/api/recovery");
    if (!response.ok) return;
    const data = await response.json();
    setRecovery(data.recovery || []);
  }

  async function update(id, recoveryStatus) {
    await fetch("/api/recovery", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, recoveryStatus })
    });
    await load();
  }

  return (
    <AppShell title="Recovery Planner" subtitle="Recover core work first, compress revision, and skip only optional items.">
      <div className="grid gap-6 lg:grid-cols-2">
        {categories.map((category) => {
          const items = recovery.filter((item) => item.recoveryStatus === category);
          return (
            <Card key={category} title={category} action={<Badge tone={statusTone(category)}>{items.length}</Badge>}>
              {items.length ? (
                <div className="space-y-3">
                  {items.map((item) => (
                    <div key={item.id} className="rounded-lg border border-line p-4 dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold">{item.taskName}</h3>
                        <Badge tone={item.priority === "high" ? "red" : "yellow"}>{item.priority}</Badge>
                      </div>
                      <dl className="mt-3 grid gap-2 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
                        <Info label="Original day" value={`Month ${item.originalMonth}, Day ${item.originalDay}`} />
                        <Info label="New recovery date" value={new Date(item.recoveryDate).toLocaleDateString()} />
                        <Info label="Reason" value={item.reasonIncomplete} />
                        <Info label="Task type" value={item.taskType} />
                      </dl>
                      <p className="mt-3 text-sm">{item.suggestedAction}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {categories.map((status) => (
                          <button key={status} onClick={() => update(item.id, status)} className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold dark:border-slate-700">
                            {status}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState>No tasks in this category.</EmptyState>
              )}
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
