import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

const COOKIE_NAME = "admin_session";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function sign(value: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(password: string): boolean {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret) return false;
  // constant-time-ish comparison
  const a = Buffer.from(password);
  const b = Buffer.from(secret);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createSessionToken(): string {
  const secret = process.env.ADMIN_PASSWORD as string;
  const ts = Date.now().toString();
  return `${ts}.${sign(ts, secret)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || !token) return false;
  const [ts, sig] = token.split(".");
  if (!ts || !sig) return false;
  if (sign(ts, secret) !== sig) return false;
  const age = Date.now() - Number(ts);
  return age >= 0 && age <= MAX_AGE_MS;
}

export function setSessionCookie(res: NextResponse): void {
  res.cookies.set(COOKIE_NAME, createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_MS / 1000,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(COOKIE_NAME, "", { path: "/", maxAge: 0 });
}

export function isAdminRequest(req: NextRequest): boolean {
  return verifySessionToken(req.cookies.get(COOKIE_NAME)?.value);
}

/** Returns an error response if the request isn't an authenticated admin; otherwise null. */
export function requireAdmin(req: NextRequest): NextResponse | null {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "Admin access is not configured on this deployment. Set the ADMIN_PASSWORD environment variable." },
      { status: 503 }
    );
  }
  if (!isAdminRequest(req)) {
    return NextResponse.json({ error: "Admin login required for this action." }, { status: 401 });
  }
  return null;
}
