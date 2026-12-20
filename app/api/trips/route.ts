import type { NextRequest } from "next/server";
import type { ItineraryDay, Trip } from "@/types";
import { requireAuth } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { createTripSchema } from "@/lib/server/validation";

function computeDayCount(startDate: string, endDate: string): number {
  const s = Date.parse(startDate);
  const e = Date.parse(endDate);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 3;
  return Math.max(1, Math.min(10, Math.round((e - s) / 86400000)));
}

function addDaysToIso(baseDate: string, offsetDays: number): string {
  const ms = Date.parse(baseDate);
  if (Number.isNaN(ms)) return baseDate;
  return new Date(ms + offsetDays * 86400000).toISOString().slice(0, 10);
}

export async function GET() {
  return handleApi(async () => {
    const user = await requireAuth();
    const db = await readDb();
    return ok(db.tripsByUser[user.id] ?? []);
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireAuth();
    const body: unknown = await request.json();
    const parsed = createTripSchema.parse(body);

    const created = await mutateDb((db) => {
      const city = db.cities[parsed.destination];
      const dayCount = computeDayCount(parsed.startDate, parsed.endDate);
      const days: ItineraryDay[] = Array.from({ length: dayCount }, (_, i) => ({
        dayNumber: i + 1,
        date: addDaysToIso(parsed.startDate, i),
        title: `Day ${i + 1} in ${city.name}`,
        items: [],
      }));

      const newTrip: Trip = {
        id: `trip-${Date.now()}`,
        title: parsed.title?.trim() || `${city.name} ${dayCount}-Day Plan`,
        origin: parsed.origin,
        destination: parsed.destination,
        startDate: parsed.startDate,
        endDate: parsed.endDate,
        travelers: parsed.travelers,
        status: "upcoming",
        coverImage: city.heroImage,
        busBookings: [],
        flightBookings: [],
        hotelBookings: [],
        helicopterBookings: [],
        vehicleBookings: [],
        savedPlaceIds: [],
        itineraryDays: days,
      };

      const existing = db.tripsByUser[user.id] ?? [];
      db.tripsByUser[user.id] = [newTrip, ...existing];
      return newTrip;
    });

    return ok(created, undefined, 201);
  });
}

export async function DELETE() {
  return handleApi(async () => {
    const user = await requireAuth();
    await mutateDb((db) => {
      db.tripsByUser[user.id] = [];
    });
    return ok({ ok: true });
  });
}
