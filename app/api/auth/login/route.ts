import type { NextRequest } from "next/server";
import {
  createSessionToken,
  setSessionCookie,
  toSafeUser,
  verifyPassword,
} from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";
import { loginSchema } from "@/lib/server/validation";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const body: unknown = await request.json();
    const parsed = loginSchema.parse(body);
    const normalizedEmail = parsed.email.toLowerCase();

    const result = await mutateDb((db) => {
      const user = db.users.find(
        (u) => u.email.toLowerCase() === normalizedEmail
      );
      if (!user || !verifyPassword(parsed.password, user.passwordHash)) {
        throw new ApiRouteError(
          401,
          "INVALID_CREDENTIALS",
          "Invalid email or password."
        );
      }

      if (parsed.expectedRole && user.role !== parsed.expectedRole) {
        throw new ApiRouteError(
          403,
          "ROLE_MISMATCH",
          `This account is registered as a ${user.role}. Switch tabs to sign in.`
        );
      }

      if (user.status === "suspended") {
        throw new ApiRouteError(
          403,
          "ACCOUNT_SUSPENDED",
          "This account is currently suspended by an administrator."
        );
      }

      const token = createSessionToken();
      const now = Date.now();
      db.sessions = db.sessions.filter((s) => Date.parse(s.expiresAt) > now);
      db.sessions.push({
        token,
        userId: user.id,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + 1000 * 60 * 60 * 24 * 7).toISOString(),
      });

      return { token, user: toSafeUser(user) };
    });

    const response = ok({ user: result.user });
    setSessionCookie(response, result.token);
    return response;
  });
}
