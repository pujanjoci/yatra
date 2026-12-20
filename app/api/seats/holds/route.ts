import type { NextRequest } from "next/server";
import type { SeatHold, SeatHoldPayload } from "@/types";
import { getSessionUser } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";
import {
  findBusScheduleById,
  findFlightOfferById,
  getBusLiveBookedSeats,
  getFlightLiveSeatsRemaining,
  pruneExpiredHoldsInMemory,
} from "@/lib/server/transport";
import { createSeatHoldSchema } from "@/lib/server/validation";

const HOLD_TTL_MS = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await getSessionUser();
    const body: unknown = await request.json();
    const parsed = createSeatHoldSchema.parse(body);

    const hold = await mutateDb((db) => {
      pruneExpiredHoldsInMemory(db);
      const now = Date.now();
      const expiresAt = new Date(now + HOLD_TTL_MS).toISOString();

      // Remove existing hold by same holder on same resource + date before re-holding
      db.seatHolds = db.seatHolds.filter(
        (h) =>
          !(
            h.type === parsed.type &&
            h.resourceId === parsed.resourceId &&
            h.travelDate === parsed.travelDate &&
            h.holderId === parsed.holderId
          )
      );

      if (parsed.type === "bus") {
        const schedule = findBusScheduleById(db, parsed.resourceId);
        if (!schedule) {
          throw new ApiRouteError(
            404,
            "SCHEDULE_NOT_FOUND",
            "Bus schedule not found."
          );
        }
        const seatIds = [...new Set(parsed.seatIds ?? [])].sort();
        if (seatIds.length === 0) {
          throw new ApiRouteError(
            422,
            "VALIDATION_ERROR",
            "Select at least one seat."
          );
        }

        const { bookedSeatIds, heldSeatIds } = getBusLiveBookedSeats(
          db,
          schedule,
          parsed.travelDate,
          parsed.holderId
        );
        const taken = new Set([...bookedSeatIds, ...heldSeatIds]);
        const conflict = seatIds.filter((id) => taken.has(id));
        if (conflict.length > 0) {
          throw new ApiRouteError(
            409,
            "SEAT_CONFLICT",
            `Seat${conflict.length > 1 ? "s" : ""} ${conflict.join(", ")} ${conflict.length > 1 ? "are" : "is"} currently held or booked.`
          );
        }

        const nextHold: SeatHold = {
          id: `hold-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: "bus",
          resourceId: parsed.resourceId,
          travelDate: parsed.travelDate,
          seatIds,
          seatCount: seatIds.length,
          holderId: parsed.holderId,
          userId: user?.id ?? null,
          createdAt: new Date(now).toISOString(),
          expiresAt,
        };
        db.seatHolds.push(nextHold);
        return nextHold;
      }

      const flight = findFlightOfferById(db, parsed.resourceId);
      if (!flight) {
        throw new ApiRouteError(404, "FLIGHT_NOT_FOUND", "Flight not found.");
      }
      const seatCount = parsed.seatCount ?? 1;
      const { seatsRemaining } = getFlightLiveSeatsRemaining(
        db,
        flight,
        parsed.travelDate,
        parsed.holderId
      );
      if (seatCount > seatsRemaining) {
        throw new ApiRouteError(
          409,
          "SEAT_CONFLICT",
          seatsRemaining === 0
            ? "No seats remain on this flight."
            : `Only ${seatsRemaining} seat${seatsRemaining === 1 ? "" : "s"} remaining on this flight.`
        );
      }

      const nextHold: SeatHold = {
        id: `hold-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: "flight",
        resourceId: parsed.resourceId,
        travelDate: parsed.travelDate,
        seatIds: [],
        seatCount,
        holderId: parsed.holderId,
        userId: user?.id ?? null,
        createdAt: new Date(now).toISOString(),
        expiresAt,
      };
      db.seatHolds.push(nextHold);
      return nextHold;
    });

    return ok<SeatHoldPayload>({ hold }, undefined, 201);
  });
}
