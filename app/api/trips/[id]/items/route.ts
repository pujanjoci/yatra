import type { NextRequest } from "next/server";
import type { ItineraryItem } from "@/types";
import { requireAuth } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const user = await requireAuth();
    const { id } = await context.params;
    const body = (await request.json()) as {
      dayNumber: number;
      item: ItineraryItem;
    };

    const updated = await mutateDb((db) => {
      const list = db.tripsByUser[user.id] ?? [];
      const trip = list.find((t) => t.id === id);
      if (!trip) {
        throw new ApiRouteError(404, "TRIP_NOT_FOUND", "Trip not found.");
      }
      const existingDay = trip.itineraryDays.find(
        (d) => d.dayNumber === body.dayNumber
      );
      if (existingDay) {
        existingDay.items.push(body.item);
      } else {
        trip.itineraryDays.push({
          dayNumber: body.dayNumber,
          title: `Day ${body.dayNumber} in ${db.cities[trip.destination].name}`,
          items: [body.item],
        });
      }
      return trip;
    });

    return ok(updated, undefined, 201);
  });
}
