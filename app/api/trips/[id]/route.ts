import type { NextRequest } from "next/server";
import type { Trip } from "@/types";
import { requireAuth } from "@/lib/server/auth";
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
    const trip = (db.tripsByUser[user.id] ?? []).find((t) => t.id === id);
    if (!trip) {
      throw new ApiRouteError(404, "TRIP_NOT_FOUND", "Trip not found.");
    }
    return ok(trip);
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const user = await requireAuth();
    const { id } = await context.params;
    const patch = (await request.json()) as Partial<Trip>;

    const updated = await mutateDb((db) => {
      const list = db.tripsByUser[user.id] ?? [];
      const idx = list.findIndex((t) => t.id === id);
      if (idx === -1) {
        throw new ApiRouteError(404, "TRIP_NOT_FOUND", "Trip not found.");
      }
      const next: Trip = {
        ...list[idx],
        ...patch,
        id: list[idx].id,
      };
      list[idx] = next;
      db.tripsByUser[user.id] = list;
      return next;
    });

    return ok(updated);
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const user = await requireAuth();
    const { id } = await context.params;

    await mutateDb((db) => {
      const list = db.tripsByUser[user.id] ?? [];
      if (!list.some((t) => t.id === id)) {
        throw new ApiRouteError(404, "TRIP_NOT_FOUND", "Trip not found.");
      }
      db.tripsByUser[user.id] = list.filter((t) => t.id !== id);
    });

    return ok({ ok: true });
  });
}
