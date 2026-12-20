import type { NextRequest } from "next/server";
import type { CityId, TransportPayload } from "@/types";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import {
  buildBaseBusesForRoute,
  buildBaseFlightsForRoute,
  getBusLiveBookedSeats,
  getFlightLiveSeatsRemaining,
} from "@/lib/server/transport";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const origin = (sp.get("origin") ?? "pokhara") as CityId;
    const destination = (sp.get("destination") ?? "kathmandu") as CityId;
    const date = sp.get("date") ?? "2026-12-05";
    const shift = sp.get("shift") ?? "all";
    const layout = sp.get("layout") ?? "all";
    const sortBy = sp.get("sortBy") ?? "price";
    const q = (sp.get("q") ?? "").trim().toLowerCase();
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");
    const minPrice = minPriceRaw ? Number(minPriceRaw) : null;
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : null;
    const amenitiesRaw = sp.get("amenities");
    const selectedAmenities = amenitiesRaw
      ? amenitiesRaw.split(",").map((s) => s.trim()).filter(Boolean)
      : [];

    const rawBuses = buildBaseBusesForRoute(db, origin, destination).map((bus) => {
      const live = getBusLiveBookedSeats(db, bus, date);
      const bookedSet = new Set([...live.bookedSeatIds, ...live.heldSeatIds]);
      return {
        ...bus,
        bookedSeatIds: live.bookedSeatIds,
        availableSeats: Math.max(0, bus.totalSeats - bookedSet.size),
      };
    });

    const rawFlights = buildBaseFlightsForRoute(db, origin, destination).map(
      (flt) => {
        const live = getFlightLiveSeatsRemaining(db, flt, date);
        return {
          ...flt,
          seatsRemaining: live.seatsRemaining,
        };
      }
    );

    const filteredBuses = rawBuses
      .filter((b) => (shift === "all" ? true : b.shift === shift))
      .filter((b) => (layout === "all" ? true : b.layoutType === layout))
      .filter((b) => {
        if (!q) return true;
        return (
          b.operatorName.toLowerCase().includes(q) ||
          b.busType.toLowerCase().includes(q) ||
          b.amenities.some((a) => a.toLowerCase().includes(q))
        );
      })
      .filter((b) =>
        minPrice !== null && !Number.isNaN(minPrice) ? b.priceNpr >= minPrice : true
      )
      .filter((b) =>
        maxPrice !== null && !Number.isNaN(maxPrice) ? b.priceNpr <= maxPrice : true
      )
      .filter((b) => {
        if (selectedAmenities.length === 0) return true;
        const joined = b.amenities.join(" ").toLowerCase();
        return selectedAmenities.every((am) => joined.includes(am.toLowerCase()));
      })
      .sort((a, b) => {
        if (sortBy === "price") return a.priceNpr - b.priceNpr;
        if (sortBy === "rating") return b.operatorRating - a.operatorRating;
        return a.departureTime.localeCompare(b.departureTime);
      });

    const filteredFlights = rawFlights
      .filter((f) => {
        if (!q) return true;
        return (
          f.airlineName.toLowerCase().includes(q) ||
          f.flightNumber.toLowerCase().includes(q) ||
          f.fareClass.toLowerCase().includes(q)
        );
      })
      .filter((f) =>
        minPrice !== null && !Number.isNaN(minPrice) ? f.priceNpr >= minPrice : true
      )
      .filter((f) =>
        maxPrice !== null && !Number.isNaN(maxPrice) ? f.priceNpr <= maxPrice : true
      )
      .sort((a, b) => {
        if (sortBy === "price") return a.priceNpr - b.priceNpr;
        return a.departureTime.localeCompare(b.departureTime);
      });

    const minBusPrice =
      rawBuses.length > 0 ? Math.min(...rawBuses.map((b) => b.priceNpr)) : null;
    const minFlightPrice =
      rawFlights.length > 0
        ? Math.min(...rawFlights.map((f) => f.priceNpr))
        : null;

    return ok<TransportPayload>({
      buses: filteredBuses,
      flights: filteredFlights,
      minBusPrice,
      minFlightPrice,
      totalBuses: rawBuses.length,
      totalFlights: rawFlights.length,
    });
  });
}
