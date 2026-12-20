import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { SafeUser, User, UserRole } from "@/types";
import { readDb } from "./db";
import { ApiRouteError } from "./http";

export const SESSION_COOKIE_NAME = "oncenepal_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(":");
  if (parts.length !== 2) return false;
  const [salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(hashHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function createSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function toSafeUser(user: User): SafeUser {
  const { passwordHash: _removed, ...safe } = user;
  void _removed;
  return safe;
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 0,
  });
}

export async function getSessionTokenFromCookies(): Promise<string | null> {
  try {
    const store = await cookies();
    return store.get(SESSION_COOKIE_NAME)?.value ?? null;
  } catch {
    return null;
  }
}

export async function getSessionUser(explicitToken?: string | null): Promise<SafeUser | null> {
  const token = explicitToken ?? (await getSessionTokenFromCookies());
  if (!token) return null;

  const db = await readDb();
  const now = Date.now();
  const session = db.sessions.find(
    (s) => s.token === token && Date.parse(s.expiresAt) > now
  );
  if (!session) return null;

  const user = db.users.find(
    (u) => u.id === session.userId && u.status === "active"
  );
  return user ? toSafeUser(user) : null;
}

export async function requireAuth(explicitToken?: string | null): Promise<SafeUser> {
  const user = await getSessionUser(explicitToken);
  if (!user) {
    throw new ApiRouteError(401, "UNAUTHORIZED", "Authentication required.");
  }
  return user;
}

export async function requireRole(
  roles: UserRole[],
  explicitToken?: string | null
): Promise<SafeUser> {
  const user = await requireAuth(explicitToken);
  if (!roles.includes(user.role)) {
    throw new ApiRouteError(
      403,
      "FORBIDDEN",
      "You do not have permission to access this resource."
    );
  }
  return user;
}
