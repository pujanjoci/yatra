import type { NextRequest } from "next/server";
import type { HelicopterDetailPayload } from "@/types";
import { readDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const { id } = await context.params;
    const db = await readDb();
    const tour = db.helicopters.find((t) => t.id === id || t.slug === id);
    if (!tour) {
      throw new ApiRouteError(
        404,
        "HELICOPTER_NOT_FOUND",
        "Helicopter charter not found."
      );
    }
    const related = db.helicopters.filter((t) => t.id !== tour.id).slice(0, 2);
    return ok<HelicopterDetailPayload>({ tour, related });
  });
}
