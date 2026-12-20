import type { NextRequest } from "next/server";
import { requireRole, toSafeUser } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";
import { adminUserPatchSchema } from "@/lib/server/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    await requireRole(["admin"]);
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = adminUserPatchSchema.parse(body);

    const updatedUser = await mutateDb((db) => {
      const idx = db.users.findIndex((u) => u.id === id);
      if (idx === -1) {
        throw new ApiRouteError(404, "USER_NOT_FOUND", "User not found.");
      }
      const target = db.users[idx];
      if (target.role === "admin") {
        throw new ApiRouteError(
          403,
          "PROTECTED_ACCOUNT",
          "Administrator accounts cannot be suspended."
        );
      }

      const nextStatus =
        parsed.status ??
        (target.status === "active" ? "suspended" : "active");

      const nextUser = {
        ...target,
        status: nextStatus,
      };
      db.users[idx] = nextUser;

      if (nextStatus === "suspended") {
        db.sessions = db.sessions.filter((s) => s.userId !== target.id);
      }

      return toSafeUser(nextUser);
    });

    return ok(updatedUser);
  });
}
