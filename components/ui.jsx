export function Card({ title, children, action }) {
  return (
    <section className="rounded-lg border border-line bg-white p-5 shadow-soft dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-start justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function MetricCard({ label, value, detail, tone = "default" }) {
  const tones = {
    default: "border-line bg-white dark:border-slate-800 dark:bg-slate-900",
    green: "border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950",
    yellow: "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950",
    red: "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950",
    blue: "border-sky-200 bg-sky-50 dark:border-sky-900 dark:bg-sky-950"
  };
  return (
    <div className={`rounded-lg border p-4 ${tones[tone]}`}>
      <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
      {detail ? <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{detail}</p> : null}
    </div>
  );
}

export function ProgressBar({ value }) {
  const safe = Math.max(0, Math.min(Number(value || 0), 100));
  return (
    <div className="h-3 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
      <div className="h-full rounded-full bg-teal transition-all" style={{ width: `${safe}%` }} />
    </div>
  );
}

export function Badge({ children, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200",
    green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
    yellow: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200",
    red: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-200",
    blue: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-200"
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function LoadingState() {
  return <div className="rounded-lg border border-line bg-white p-6 text-sm text-slate-500 shadow-soft dark:border-slate-800 dark:bg-slate-900">Loading study system...</div>;
}

export function EmptyState({ children }) {
  return <div className="rounded-lg border border-dashed border-line p-6 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">{children}</div>;
}

export function statusTone(status) {
  if (status?.includes("Active") || status?.includes("Excellent") || status?.includes("Completed")) return "green";
  if (status?.includes("Passive") || status?.includes("Normal") || status?.includes("Partial") || status?.includes("Compress")) return "yellow";
  if (status?.includes("Missed") || status?.includes("Poor")) return "red";
  if (status?.includes("Good") || status?.includes("Shift")) return "blue";
  return "slate";
}
