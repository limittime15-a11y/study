# Study

A full-stack daily study execution dashboard generated from the provided Phase 1 syllabus PDF and Phase 2 Month 1 daily execution PDF.

## Stack

- Next.js App Router
- React
- Tailwind CSS
- Prisma
- SQLite
- Recharts
- Local email/password login with signed session cookies

## Setup

```bash
npm install
npx prisma migrate dev --name init
npm run seed
npm run dev
```

If Prisma's local schema engine fails on SQLite in your environment, apply the included SQL migration directly once:

```bash
npm run db:apply
npm run seed
```

Open `http://localhost:3000`.

Demo account:

```text
demo@example.com
password123
```

## Data Files

The app is JSON-first in v1:

- `data/phase1_syllabus.json`
- `data/phase2_month1_plan.json`
- `data/progress_sample.json`

The Settings page includes PDF/JSON upload controls as a future import hook. The active v1 source of truth is the JSON seed data.

## Add Month 2 To Month 12

Create a new file using the same shape as `data/phase2_month1_plan.json`, for example:

```text
data/phase2_month2_plan.json
```

Keep these fields:

- `monthNumber`
- `monthTheme`
- `durationDays`
- `dailyPlan`

Each `dailyPlan` row should include:

- `dayNumber`
- `focus`
- `theoryTask`
- `practicalTask`
- `revisionTask`
- `githubTask`
- `motivation`
- `estimatedTime`
- `priority`
- `status`

Then update `scripts/seed.js` to load that file and upsert its daily rows the same way Month 1 is loaded.

## Replace The Sample Subject

Replace `data/phase1_syllabus.json` with another subject using the same field names. Then replace each monthly plan JSON with the new subject’s daily execution rows.

Run:

```bash
npm run seed
```

Existing user progress is not automatically deleted by seed. Use Settings → Reset Progress when you want a fresh learner state.

## Upload Phase 2 PDFs

Settings supports multiple Phase 2 PDF uploads. One PDF maps to one month.

Use filenames that include the month number, for example:

```text
Phase_2_Month_2_Daily_Execution.pdf
Phase_2_Month_3_Daily_Execution.pdf
```

Uploaded PDFs are saved in `uploads/phase2/` and registered in the `MonthlyPlan` table. The current v1 dashboard still executes JSON daily tasks; PDF parsing/import can be connected later.

## Main Features

- Dashboard: today’s task, progress level, active/passive/missed counts, recovery, GitHub proof, tomorrow plan, motivation
- Daily Plan: 30-day task executor with completion checkboxes, notes, time, confidence, proof link, completion status
- Progress Tracker: calendar-style activity, weekly chart, completion score, theory/practical/GitHub balance
- Recovery Planner: shifted tasks by Must Complete, Can Shift, Can Compress, Can Skip, Already Recovered
- Syllabus: Phase 1 roadmap, modules, tools, rules, outcomes, and milestones
- Motivation: condition-based messages for active, passive, missed, consistent, poor, and restart states
- Settings: start date, current month, plan length, reset, export, upload placeholders, monthly plan manager

## Verification

```bash
npm run lint
npm run build
```
# study
