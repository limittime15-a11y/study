import { NextResponse } from "next/server";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request) {
  const body = await request.json();
  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "").trim() || "Student";
  const password = String(body.password || "");

  if (!email || password.length < 6) {
    return NextResponse.json({ error: "Use a valid email and a password with at least 6 characters." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "This email already has an account." }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await hashPassword(password),
      startDate: new Date()
    }
  });

  await setSessionCookie(user.id);
  return NextResponse.json({ ok: true });
}
