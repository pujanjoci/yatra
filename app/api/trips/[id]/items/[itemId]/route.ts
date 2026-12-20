import type { NextRequest } from "next/server";
import type { ItineraryItem } from "@/types";
import { requireAuth } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; itemId: string }> }
) {
  return handleApi(async () => {
    const user = await requireAuth();
    const { id, itemId } = await context.params;
    const body = (await request.json()) as {
      dayNumber: number;
      patch: Partial<ItineraryItem>;
    };

    const updated = await mutateDb((db) => {
      const trip = (db.tripsByUser[user.id] ?? []).find((t) => t.id === id);
      if (!trip) {
        throw new ApiRouteError(404, "TRIP_NOT_FOUND", "Trip not found.");
      }
      trip.itineraryDays = trip.itineraryDays.map((day) =>
        day.dayNumber === body.dayNumber
          ? {
              ...day,
              items: day.items.map((it) =>
                it.id === itemId ? { ...it, ...body.patch } : it
              ),
            }
          : day
      );
      return trip;
    });

    return ok(updated);
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; itemId: string }> }
) {
  return handleApi(async () => {
    const user = await requireAuth();
    const { id, itemId } = await context.params;
    const dayNumber = Number(request.nextUrl.searchParams.get("dayNumber") ?? "0");

    const updated = await mutateDb((db) => {
      const trip = (db.tripsByUser[user.id] ?? []).find((t) => t.id === id);
      if (!trip) {
        throw new ApiRouteError(404, "TRIP_NOT_FOUND", "Trip not found.");
      }
      trip.itineraryDays = trip.itineraryDays.map((day) =>
        !dayNumber || day.dayNumber === dayNumber
          ? {
              ...day,
              items: day.items.filter((it) => it.id !== itemId),
            }
          : day
      );
      return trip;
    });

    return ok(updated);
  });
}
