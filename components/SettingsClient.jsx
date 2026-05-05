"use client";

import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Badge, Card, EmptyState } from "@/components/ui";

export function SettingsClient({ initialData }) {
  const [data, setData] = useState(initialData);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const startDateRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", Boolean(data.user.darkMode));
  }, [data.user.darkMode]);

  async function load() {
    const response = await fetch("/api/settings");
    if (!response.ok) return;
    const payload = await response.json();
    setData(payload);
  }

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());
    payload.darkMode = payload.darkMode === "on";
    const response = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    setData((current) => ({ ...current, user: result.user }));
    document.documentElement.classList.toggle("dark", Boolean(result.user.darkMode));
    setMessage("Settings saved.");
  }

  async function reset() {
    await fetch("/api/settings", { method: "DELETE" });
    setMessage("Progress reset.");
    await load();
  }

  async function exportReport() {
    const response = await fetch("/api/export");
    const report = await response.json();
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "study-progress-report.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function uploadPhase2Pdfs(event) {
    event.preventDefault();
    setMessage("");
    setUploadResult(null);
    setUploading(true);

    const formData = new FormData(event.currentTarget);
    const response = await fetch("/api/monthly-plans/upload", {
      method: "POST",
      body: formData
    });
    const result = await response.json();
    setUploading(false);

    if (!response.ok) {
      setMessage(result.error || "Upload failed.");
      return;
    }

    setUploadResult(result);
    setData((current) => ({ ...current, monthlyPlans: result.monthlyPlans }));
    setMessage(`${result.uploaded.length} Phase 2 PDF${result.uploaded.length === 1 ? "" : "s"} uploaded.`);
    event.currentTarget.reset();
  }

  function openStartDatePicker() {
    const input = startDateRef.current;
    if (!input) return;
    if (typeof input.showPicker === "function") {
      input.showPicker();
    } else {
      input.focus();
    }
  }

  const startDate = new Date(data.user.startDate).toISOString().slice(0, 10);

  return (
    <AppShell title="Settings" subtitle="Control the plan without needing to understand the backend.">
      {message ? <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{message}</p> : null}
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <Card title="Study Settings">
          <form onSubmit={save} className="space-y-4">
            <label className="block text-sm font-medium">
              Study start date
              <input
                ref={startDateRef}
                name="startDate"
                type="date"
                defaultValue={startDate}
                onClick={openStartDatePicker}
                onFocus={openStartDatePicker}
                className="mt-1 w-full cursor-pointer rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950"
              />
            </label>
            <label className="block text-sm font-medium">
              Current month
              <select name="currentMonth" defaultValue={data.user.currentMonth} className="mt-1 w-full rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
                {Array.from({ length: 12 }).map((_, index) => <option key={index + 1} value={index + 1}>Month {index + 1}</option>)}
              </select>
            </label>
            <label className="block text-sm font-medium">
              Plan length
              <select name="planLength" defaultValue={data.user.planLength} className="mt-1 w-full rounded-lg border border-line px-3 py-2 dark:border-slate-700 dark:bg-slate-950">
                {[1, 3, 6, 12].map((length) => <option key={length} value={length}>{length} month{length > 1 ? "s" : ""}</option>)}
              </select>
            </label>
            <label className="flex items-center gap-3 text-sm font-medium">
              <input name="darkMode" type="checkbox" defaultChecked={data.user.darkMode} className="h-4 w-4 accent-teal" />
              Dark mode preference
            </label>
            <button className="rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white">Save Settings</button>
          </form>
        </Card>

        <Card title="Upload Plan Sources">
          <div className="grid gap-4 md:grid-cols-2">
            <UploadBox label="Phase 1 PDF" hint="Stored later for parser import." />
            <UploadBox label="Syllabus JSON" hint="Active source format for v1." />
            <UploadBox label="Monthly plan JSON" hint="Use phase2_month2_plan.json style." />
          </div>
          <form onSubmit={uploadPhase2Pdfs} className="mt-4 rounded-lg border border-line p-4 dark:border-slate-800">
            <label className="block text-sm font-semibold">
              Phase 2 monthly PDFs
              <span className="mt-1 block text-xs font-normal text-slate-500">
                Upload multiple files. One PDF equals one month. Use filenames like `Phase_2_Month_2_Daily_Execution.pdf`.
              </span>
              <input name="phase2Pdfs" type="file" accept="application/pdf,.pdf" multiple className="mt-3 w-full text-sm" />
            </label>
            <button disabled={uploading} className="mt-4 rounded-lg bg-teal px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
              {uploading ? "Uploading..." : "Upload Phase 2 PDFs"}
            </button>
          </form>
          {uploadResult ? (
            <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-800">
              {uploadResult.uploaded.length ? (
                <div>
                  <p className="font-semibold">Uploaded</p>
                  <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
                    {uploadResult.uploaded.map((item) => (
                      <li key={`${item.monthNumber}-${item.fileName}`}>Month {item.monthNumber}: {item.fileName}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {uploadResult.skipped.length ? (
                <div className="mt-3">
                  <p className="font-semibold text-amber-700 dark:text-amber-300">Skipped</p>
                  <ul className="mt-2 space-y-1 text-slate-600 dark:text-slate-300">
                    {uploadResult.skipped.map((item) => (
                      <li key={item.fileName}>{item.fileName}: {item.reason}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
          <p className="mt-4 text-sm text-slate-500">Uploaded PDFs are stored and mapped to monthly plans. The dashboard still executes JSON daily tasks until PDF parsing is added.</p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Stored Monthly Plans">
          {data.monthlyPlans?.length ? (
            <div className="space-y-3">
              {data.monthlyPlans.map((plan) => (
                <div key={plan.id} className="flex items-center justify-between gap-4 rounded-lg border border-line p-3 dark:border-slate-800">
                  <div>
                    <p className="font-semibold">Month {plan.monthNumber}: {plan.theme}</p>
                    <p className="text-sm text-slate-500">{plan.durationDays} days · {plan.sourceJsonName}</p>
                    {plan.sourcePdfName ? <p className="text-xs text-slate-500">PDF: {plan.sourcePdfName}</p> : null}
                  </div>
                  <Badge tone={plan.isActive ? "green" : "slate"}>{plan.isActive ? "Active" : "Stored"}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState>No monthly plans found. Run the seed command.</EmptyState>
          )}
        </Card>
        <Card title="Progress Data">
          <div className="flex flex-wrap gap-3">
            <button onClick={exportReport} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold dark:border-slate-700">Export Progress Report</button>
            <button onClick={reset} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700">Reset Progress</button>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-500">Reset clears your task progress and recovery queue, but keeps your account, syllabus, and monthly plans.</p>
        </Card>
      </div>
    </AppShell>
  );
}

function UploadBox({ label, hint }) {
  return (
    <label className="block rounded-lg border border-dashed border-line p-4 dark:border-slate-700">
      <span className="block text-sm font-semibold">{label}</span>
      <span className="mt-1 block text-xs text-slate-500">{hint}</span>
      <input type="file" className="mt-3 w-full text-sm" />
    </label>
  );
}
