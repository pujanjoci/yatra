import type { NextRequest } from "next/server";
import type { Trip } from "@/types";
import { requireAuth } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireAuth();
    const body = (await request.json()) as { trips?: Trip[] };
    const guestTrips = Array.isArray(body.trips) ? body.trips : [];

    const merged = await mutateDb((db) => {
      const existing = db.tripsByUser[user.id] ?? [];
      if (guestTrips.length === 0) {
        return existing;
      }

      const existingIds = new Set(existing.map((t) => t.id));
      const toAdd = guestTrips.filter((gt) => gt && gt.id && !existingIds.has(gt.id));
      const next = [...toAdd, ...existing];
      db.tripsByUser[user.id] = next;
      return next;
    });

    return ok(merged);
  });
}
