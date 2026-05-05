import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "study_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  return process.env.SESSION_SECRET || "replace-this-local-development-secret";
}

function sign(value) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

function encodeSession(userId) {
  const nonce = randomBytes(12).toString("base64url");
  const value = `${userId}.${Date.now()}.${nonce}`;
  return `${value}.${sign(value)}`;
}

function verifySession(token) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const value = parts.slice(0, 3).join(".");
  const signature = parts[3];
  const expected = sign(value);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (signatureBuffer.length !== expectedBuffer.length) return null;
  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) return null;
  return parts[0];
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

export async function setSessionCookie(userId) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, encodeSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: MAX_AGE,
    path: "/",
    secure: process.env.NODE_ENV === "production"
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  const userId = verifySession(token);
  if (!userId) return null;
  try {
    return await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        startDate: true,
        currentMonth: true,
        planLength: true,
        darkMode: true
      }
    });
  } catch {
    return null;
  }
}

export function databaseSetupError() {
  return NextResponse.json(
    {
      error: "Database is not connected. Set DATABASE_URL to a PostgreSQL/Neon URL, then run `npx prisma migrate deploy` and `npm run seed`."
    },
    { status: 503 }
  );
}
