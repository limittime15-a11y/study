import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const files = formData.getAll("phase2Pdfs").filter((item) => item && typeof item === "object");

  if (!files.length) {
    return NextResponse.json({ error: "Choose at least one Phase 2 PDF." }, { status: 400 });
  }

  const uploadDir = path.join(process.cwd(), "uploads", "phase2");
  await mkdir(uploadDir, { recursive: true });

  const uploaded = [];
  const skipped = [];

  for (const file of files) {
    const originalName = file.name || "phase2.pdf";
    const lowerName = originalName.toLowerCase();

    if (file.type !== "application/pdf" && !lowerName.endsWith(".pdf")) {
      skipped.push({ fileName: originalName, reason: "Only PDF files are accepted." });
      continue;
    }

    const monthNumber = inferMonthNumber(originalName);
    if (!monthNumber || monthNumber < 1 || monthNumber > 12) {
      skipped.push({ fileName: originalName, reason: "Could not detect a month number from the filename." });
      continue;
    }

    const safeName = sanitizeFileName(originalName);
    const storedName = `month-${monthNumber}-${Date.now()}-${safeName}`;
    const storedPath = path.join(uploadDir, storedName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(storedPath, buffer);

    const plan = await prisma.monthlyPlan.upsert({
      where: { monthNumber },
      create: {
        monthNumber,
        theme: `Month ${monthNumber} uploaded PDF`,
        durationDays: 30,
        sourceJsonName: `phase2_month${monthNumber}_plan.json`,
        sourcePdfName: originalName,
        isActive: true
      },
      update: {
        sourcePdfName: originalName,
        isActive: true
      }
    });

    uploaded.push({
      fileName: originalName,
      storedName,
      monthNumber,
      planId: plan.id
    });
  }

  const monthlyPlans = await prisma.monthlyPlan.findMany({ orderBy: { monthNumber: "asc" } });
  return NextResponse.json({ uploaded, skipped, monthlyPlans });
}

function inferMonthNumber(fileName) {
  const normalized = fileName.replace(/[_-]+/g, " ");
  const match = normalized.match(/\bmonth\s*(\d{1,2})\b/i) || normalized.match(/\bm\s*(\d{1,2})\b/i);
  return match ? Number(match[1]) : null;
}

function sanitizeFileName(fileName) {
  return fileName
    .replace(/[^a-z0-9._-]+/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}
