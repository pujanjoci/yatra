import { requireRole } from "@/lib/server/auth";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET() {
  return handleApi(async () => {
    await requireRole(["admin"]);
    const db = await readDb();
    return ok(db.bookings);
  });
}
