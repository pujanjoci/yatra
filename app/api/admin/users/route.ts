import type { NextRequest } from "next/server";
import { requireRole, toSafeUser } from "@/lib/server/auth";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    await requireRole(["admin"]);
    const db = await readDb();
    const role = request.nextUrl.searchParams.get("role");
    const users = db.users
      .filter((u) => (!role || role === "all" ? true : u.role === role))
      .map(toSafeUser);
    return ok(users);
  });
}
