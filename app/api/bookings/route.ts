import type { NextRequest } from "next/server";
import { getSessionUser, requireAuth } from "@/lib/server/auth";
import { createBookingInDb } from "@/lib/server/bookings";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { createBookingSchema } from "@/lib/server/validation";

export async function GET() {
  return handleApi(async () => {
    const user = await requireAuth();
    const db = await readDb();
    const list =
      user.role === "admin"
        ? db.bookings
        : db.bookings.filter((b) => b.userId === user.id);
    return ok(list);
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await getSessionUser();
    const body: unknown = await request.json();
    const parsed = createBookingSchema.parse(body);

    const result = await mutateDb((db) =>
      createBookingInDb(db, user?.id ?? null, parsed)
    );

    return ok(result, undefined, 201);
  });
}
