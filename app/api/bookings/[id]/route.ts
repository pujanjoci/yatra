import type { NextRequest } from "next/server";
import { getSessionUser, requireAuth } from "@/lib/server/auth";
import { cancelBookingInDb } from "@/lib/server/bookings";
import { mutateDb, readDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const user = await requireAuth();
    const { id } = await context.params;
    const db = await readDb();
    const booking = db.bookings.find((b) => b.id === id);
    if (!booking) {
      throw new ApiRouteError(404, "BOOKING_NOT_FOUND", "Booking not found.");
    }
    if (
      booking.userId &&
      user.role !== "admin" &&
      booking.userId !== user.id
    ) {
      throw new ApiRouteError(403, "FORBIDDEN", "Access denied.");
    }
    return ok(booking);
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const actor = await getSessionUser();
    const { id } = await context.params;
    const body = (await request.json()) as { status?: string };
    if (body.status !== "cancelled") {
      throw new ApiRouteError(
        422,
        "VALIDATION_ERROR",
        "Only status='cancelled' is supported."
      );
    }

    const cancelled = await mutateDb((db) =>
      cancelBookingInDb(db, id, actor)
    );
    return ok(cancelled);
  });
}

export async function DELETE(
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
