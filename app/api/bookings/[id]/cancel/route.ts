import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/server/auth";
import { cancelBookingInDb } from "@/lib/server/bookings";
import { mutateDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const actor = await getSessionUser();
    const { id } = await context.params;
    const cancelled = await mutateDb((db) =>
      cancelBookingInDb(db, id, actor)
    );
    return ok(cancelled);
  });
}
