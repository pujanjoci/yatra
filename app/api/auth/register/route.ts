import type { NextRequest } from "next/server";
import type { User } from "@/types";
import {
  createSessionToken,
  hashPassword,
  setSessionCookie,
  toSafeUser,
} from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";
import { registerSchema } from "@/lib/server/validation";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const body: unknown = await request.json();
    const parsed = registerSchema.parse(body);
    const normalizedEmail = parsed.email.toLowerCase();

    if (parsed.role === "admin") {
      throw new ApiRouteError(
        403,
        "FORBIDDEN_ROLE",
        "Administrator accounts cannot be self-registered."
      );
    }

    const result = await mutateDb((db) => {
      if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
        throw new ApiRouteError(
          409,
          "EMAIL_EXISTS",
          "An account with this email already exists."
        );
      }

      const newUser: User = {
        id: `usr-${parsed.role}-${Date.now()}`,
        name: parsed.name.trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(parsed.password),
        role: parsed.role,
        phone: parsed.phone?.trim() || undefined,
        companyName:
          parsed.role === "vendor"
            ? parsed.companyName?.trim() || `${parsed.name.trim()} Travels`
            : undefined,
        vendorCategory:
          parsed.role === "vendor"
            ? parsed.vendorCategory ?? "hotel"
            : undefined,
        status: "active",
        createdAt: new Date().toISOString().slice(0, 10),
      };

      db.users.unshift(newUser);

      const token = createSessionToken();
      const now = Date.now();
      db.sessions.push({
        token,
        userId: newUser.id,
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + 1000 * 60 * 60 * 24 * 7).toISOString(),
      });

      return { token, user: toSafeUser(newUser) };
    });

    const response = ok({ user: result.user }, undefined, 201);
    setSessionCookie(response, result.token);
    return response;
  });
}
