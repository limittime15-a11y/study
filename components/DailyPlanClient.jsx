"use client";

import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge, ProgressBar, statusTone } from "@/components/ui";
import { calculateScore, classifyDay, progressLevel } from "@/lib/scoring";

const defaultProgress = {
  theoryDone: false,
  practicalDone: false,
  revisionDone: false,
  githubDone: false,
  timeSpentMinutes: 0,
  confidenceScore: 0,
  dayStatus: "Auto",
  githubProof: "",
  notes: ""
};

export function DailyPlanClient({ initialTasks, initialProgress }) {
  const [progress, setProgress] = useState(initialProgress);
  const [saving, setSaving] = useState("");
  const [saveError, setSaveError] = useState("");

  const byDay = useMemo(() => new Map(progress.map((item) => [item.dayNumber, item])), [progress]);

  async function save(task, values) {
    setSaving(task.id);
    setSaveError("");

    try {
      const response = await fetch("/api/daily-plan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ monthNumber: task.monthNumber, dayNumber: task.dayNumber, ...values })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Progress could not be saved.");
      }

      if (data.progress) {
        setProgress((current) => {
          const withoutCurrent = current.filter(
            (item) => !(item.monthNumber === data.progress.monthNumber && item.dayNumber === data.progress.dayNumber)
          );
          return [...withoutCurrent, data.progress].sort((a, b) => a.dayNumber - b.dayNumber);
        });
      }
      return data.progress;
    } catch (error) {
      setSaveError(error.message);
      return null;
    } finally {
      setSaving("");
    }
  }

  return (
    <AppShell title="Daily Plan" subtitle="Mark each day’s theory, practical, revision, and proof tasks.">
      <div className="space-y-4">
        {saveError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
            {saveError}
          </div>
        ) : null}
        {initialTasks.map((task) => (
          <DayCard key={task.id} task={task} saved={byDay.get(task.dayNumber)} saving={saving === task.id} onSave={save} />
        ))}
      </div>
    </AppShell>
  );
}

function DayCard({ task, saved, saving, onSave }) {
  const [values, setValues] = useState(() => formValuesFromProgress(saved));

  useEffect(() => {
    setValues(formValuesFromProgress(saved));
  }, [saved]);

  function setField(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function saveValues(next) {
    const savedProgress = await onSave(task, next);
    if (savedProgress) {
      setValues((current) => ({ ...current, ...formValuesFromProgress(savedProgress) }));
    }
  }

  function setFieldAndSave(field, value) {
    const next = { ...values, [field]: value };
    setValues(next);
    saveValues(next);
  }

  const previewScore = calculateScore({ ...values, estimatedTime: task.estimatedTime });
  const shouldClassify = Boolean(saved) || hasProgressInput(values);
  const previewStatus = shouldClassify
    ? values.dayStatus && values.dayStatus !== "Auto"
      ? normalizePreviewStatus(values.dayStatus, values)
      : classifyDay(values)
    : task.status;
  const previewLevel = shouldClassify ? progressLevel(previewScore) : "Not Started";

  return (
    <section className="rounded-lg border border-line bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="blue">Day {task.dayNumber}</Badge>
            <Badge tone={statusTone(previewStatus)}>{previewStatus || saved?.dayStatus || task.status}</Badge>
            <Badge tone={statusTone(previewLevel)}>{previewLevel}</Badge>
            <span className="text-xs text-slate-500">{task.estimatedTime} min · {task.priority}</span>
            {saving ? <span className="text-xs font-semibold text-teal">Saving...</span> : null}
          </div>
          <h2 className="text-xl font-semibold">{task.topic}</h2>
        </div>
        <div className="min-w-40">
          <ProgressBar value={previewScore} />
          <p className="mt-1 text-right text-xs text-slate-500">{previewScore}% complete</p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        <CheckItem label="Theory" text={task.theoryTask} checked={values.theoryDone} onChange={(checked) => setFieldAndSave("theoryDone", checked)} />
        <CheckItem label="Practical" text={task.practicalTask} checked={values.practicalDone} onChange={(checked) => setFieldAndSave("practicalDone", checked)} />
        <CheckItem label="Revision" text={task.revisionTask} checked={values.revisionDone} onChange={(checked) => setFieldAndSave("revisionDone", checked)} />
        <CheckItem label="GitHub Proof" text={task.githubTask} checked={values.githubDone} onChange={(checked) => setFieldAndSave("githubDone", checked)} />
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-4">
        <label className="text-sm font-medium">
          Time spent
          <input
            type="number"
            min="0"
            value={values.timeSpentMinutes || 0}
            onChange={(event) => setField("timeSpentMinutes", Number(event.target.value))}
            onBlur={() => saveValues(values)}
            className="mt-1 w-full rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
          />
        </label>
        <label className="text-sm font-medium">
          Confidence
          <select value={values.confidenceScore || 0} onChange={(event) => setFieldAndSave("confidenceScore", Number(event.target.value))} className="mt-1 w-full rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            {[0, 1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          Day status
          <select value={values.dayStatus || "Auto"} onChange={(event) => setFieldAndSave("dayStatus", event.target.value)} className="mt-1 w-full rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
            {["Auto", "Active Day", "Passive Day", "Missed Day", "Completed", "Partially Completed", "Missed", "Shifted to Next Day", "Skipped"].map((status) => <option key={status}>{status}</option>)}
          </select>
        </label>
        <label className="text-sm font-medium">
          GitHub/proof link
          <input value={values.githubProof || ""} onChange={(event) => setField("githubProof", event.target.value)} onBlur={() => saveValues(values)} className="mt-1 w-full rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950" placeholder="Commit URL or note" />
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium">
        Notes
        <textarea value={values.notes || ""} onChange={(event) => setField("notes", event.target.value)} onBlur={() => saveValues(values)} rows={2} className="mt-1 w-full rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950" placeholder="What changed, what was hard, what needs recovery?" />
      </label>
      <div className="mt-4 flex flex-wrap gap-2">
        <button onClick={() => saveValues(values)} className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white">
          {saving ? "Saving..." : "Save Progress"}
        </button>
        <button
          onClick={() =>
            setAndSaveAll(values, setValues, saveValues, {
              theoryDone: true,
              practicalDone: true,
              revisionDone: true,
              githubDone: true,
              timeSpentMinutes: task.estimatedTime,
              confidenceScore: 4,
              dayStatus: "Auto"
            })
          }
          className="rounded-lg border border-line px-4 py-2 text-sm font-semibold dark:border-slate-700"
        >
          Complete
        </button>
        <button
          onClick={() =>
            setAndSaveAll(values, setValues, saveValues, {
              theoryDone: false,
              practicalDone: false,
              revisionDone: false,
              githubDone: false,
              dayStatus: "Missed"
            })
          }
          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700"
        >
          Missed
        </button>
      </div>
    </section>
  );
}

function setAndSaveAll(values, setValues, saveValues, updates) {
  const next = { ...values, ...updates };
  setValues(next);
  saveValues(next);
}

function formValuesFromProgress(saved) {
  return {
    ...defaultProgress,
    ...(saved || {}),
    dayStatus: saved?.dayStatus && saved.dayStatus !== "Not Started" ? "Auto" : saved?.dayStatus || "Auto"
  };
}

function hasProgressInput(values) {
  return Boolean(
    values.theoryDone ||
      values.practicalDone ||
      values.revisionDone ||
      values.githubDone ||
      values.timeSpentMinutes ||
      values.confidenceScore ||
      values.githubProof ||
      values.notes ||
      (values.dayStatus && values.dayStatus !== "Auto")
  );
}

function normalizePreviewStatus(status, values) {
  if (status === "Completed" || status === "Active Day") return "Active Day";
  if (status === "Partially Completed" || status === "Shifted to Next Day" || status === "Passive Day") return "Passive Day";
  if (status === "Missed" || status === "Skipped" || status === "Missed Day") return "Missed Day";
  return classifyDay(values);
}

function CheckItem({ label, text, checked, onChange }) {
  return (
    <label className="flex gap-3 rounded-lg border border-line p-3 dark:border-slate-800">
      <input type="checkbox" checked={Boolean(checked)} onChange={(event) => onChange(event.target.checked)} className="mt-1 h-4 w-4 accent-teal" />
      <span>
        <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className="mt-1 block text-sm leading-6">{text}</span>
      </span>
    </label>
  );
}
