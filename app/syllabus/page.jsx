import { AppShell } from "@/components/AppShell";
import { Badge, Card } from "@/components/ui";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SyllabusPage() {
  const row = await prisma.syllabus.findFirst();
  const syllabus = row
    ? {
        ...row,
        syllabusUnits: JSON.parse(row.syllabusUnits),
        monthRoadmap: JSON.parse(row.monthRoadmap),
        toolsRequired: JSON.parse(row.toolsRequired),
        theoryPracticalRatio: JSON.parse(row.theoryPracticalRatio),
        importantRules: JSON.parse(row.importantRules)
      }
    : null;

  return (
    <AppShell title="Syllabus" subtitle={syllabus?.subjectName || "Master plan from Phase 1 PDF."}>
      {!syllabus ? (
        <Card title="No Syllabus">Run `npm run seed` to load the Phase 1 syllabus.</Card>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
            <Card title="Learning Goal">
              <p className="text-lg leading-8">{syllabus.learningGoal}</p>
              <p className="mt-4 rounded-lg bg-slate-100 p-4 text-sm dark:bg-slate-800">{syllabus.finalProject}</p>
            </Card>
            <Card title="Weekly Skill Split">
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(syllabus.theoryPracticalRatio || {}).map(([key, value]) => (
                  <div key={key} className="rounded-lg border border-line p-3 dark:border-slate-800">
                    <p className="text-2xl font-semibold">{value}</p>
                    <p className="text-sm text-slate-500">{key}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card title="Month-Wise Roadmap">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {(syllabus.monthRoadmap || []).map((month) => (
                <div key={month.month} className="rounded-lg border border-line p-4 dark:border-slate-800">
                  <Badge tone="blue">Month {month.month}</Badge>
                  <h3 className="mt-3 font-semibold">{month.theme}</h3>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{month.coreTopics}</p>
                  <p className="mt-3 text-sm font-medium">{month.mainOutput}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Module Breakdown">
            <div className="space-y-4">
              {(syllabus.syllabusUnits || []).map((unit) => (
                <details key={unit.month} className="rounded-lg border border-line p-4 dark:border-slate-800">
                  <summary className="cursor-pointer font-semibold">Month {unit.month}: {unit.title}</summary>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <List title="Theory Topics" items={unit.theoryTopics} />
                    <List title="Practical Tasks" items={unit.practicalTasks} />
                  </div>
                </details>
              ))}
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Tools Required">
              <div className="flex flex-wrap gap-2">
                {(syllabus.toolsRequired || []).map((tool) => <Badge key={tool}>{tool}</Badge>)}
              </div>
            </Card>
            <Card title="Important Rules">
              <List items={syllabus.importantRules || []} />
            </Card>
          </div>
        </>
      )}
    </AppShell>
  );
}

function List({ title, items }) {
  return (
    <div>
      {title ? <h3 className="mb-2 font-semibold">{title}</h3> : null}
      <ul className="space-y-2 text-sm leading-6 text-slate-600 dark:text-slate-300">
        {items.map((item) => <li key={item}>• {item}</li>)}
      </ul>
    </div>
  );
}
