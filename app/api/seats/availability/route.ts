import type { NextRequest } from "next/server";
import type { SeatAvailabilityPayload } from "@/types";
import { mutateDb, readDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";
import {
  findBusScheduleById,
  findFlightOfferById,
  getBusLiveBookedSeats,
  getFlightLiveSeatsRemaining,
  pruneExpiredHoldsInMemory,
} from "@/lib/server/transport";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const sp = request.nextUrl.searchParams;
    const type = sp.get("type") === "flight" ? "flight" : "bus";
    const resourceId = sp.get("resourceId") ?? "";
    const travelDate = sp.get("date") ?? "2026-12-05";
    const holderId = sp.get("holderId") ?? undefined;

    if (!resourceId) {
      throw new ApiRouteError(
        422,
        "VALIDATION_ERROR",
        "resourceId query parameter is required."
      );
    }

    // Prune expired holds if any exist
    const currentDb = await readDb();
    const hasExpired = currentDb.seatHolds.some(
      (h) => Date.parse(h.expiresAt) <= Date.now()
    );
    const db = hasExpired
      ? await mutateDb((draft) => {
          pruneExpiredHoldsInMemory(draft);
          return draft;
        })
      : currentDb;

    if (type === "bus") {
      const schedule = findBusScheduleById(db, resourceId);
      if (!schedule) {
        throw new ApiRouteError(
          404,
          "SCHEDULE_NOT_FOUND",
          "Bus schedule not found."
        );
      }
      const { bookedSeatIds, heldSeatIds } = getBusLiveBookedSeats(
        db,
        schedule,
        travelDate,
        holderId
      );
      const taken = new Set([...bookedSeatIds, ...heldSeatIds]);
      const availableSeats = Math.max(0, schedule.totalSeats - taken.size);

      return ok<SeatAvailabilityPayload>({
        type: "bus",
        resourceId,
        travelDate,
        bookedSeatIds,
        heldSeatIds,
        availableSeats,
        seatsRemaining: availableSeats,
      });
    }

    const flight = findFlightOfferById(db, resourceId);
    if (!flight) {
      throw new ApiRouteError(404, "FLIGHT_NOT_FOUND", "Flight not found.");
    }
    const { seatsRemaining } = getFlightLiveSeatsRemaining(
      db,
      flight,
      travelDate,
      holderId
    );

    return ok<SeatAvailabilityPayload>({
      type: "flight",
      resourceId,
      travelDate,
      bookedSeatIds: [],
      heldSeatIds: [],
      availableSeats: seatsRemaining,
      seatsRemaining,
    });
  });
}
