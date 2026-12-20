import type { NextRequest } from "next/server";
import { readDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const { id } = await context.params;
    const db = await readDb();
    const hotel = db.hotels.find((h) => h.id === id || h.slug === id);
    if (!hotel) {
      throw new ApiRouteError(404, "HOTEL_NOT_FOUND", "Hotel not found.");
    }
    return ok(hotel);
  });
}
