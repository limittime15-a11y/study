import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const syllabus = await prisma.syllabus.findFirst();
  if (!syllabus) return NextResponse.json({ syllabus: null });
  return NextResponse.json({
    syllabus: {
      ...syllabus,
      syllabusUnits: JSON.parse(syllabus.syllabusUnits),
      monthRoadmap: JSON.parse(syllabus.monthRoadmap),
      toolsRequired: JSON.parse(syllabus.toolsRequired),
      theoryPracticalRatio: JSON.parse(syllabus.theoryPracticalRatio),
      skillOutcomes: JSON.parse(syllabus.skillOutcomes),
      importantRules: JSON.parse(syllabus.importantRules),
      projectMilestones: JSON.parse(syllabus.projectMilestones),
      progressRules: JSON.parse(syllabus.progressRules),
      recoveryRules: JSON.parse(syllabus.recoveryRules)
    }
  });
}
