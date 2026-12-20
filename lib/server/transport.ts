import type { BusSchedule, CityId, FlightOffer } from "@/types";
import type { DatabaseSchema } from "./seed";

export function pruneExpiredHoldsInMemory(db: DatabaseSchema): boolean {
  const now = Date.now();
  const before = db.seatHolds.length;
  db.seatHolds = db.seatHolds.filter((h) => Date.parse(h.expiresAt) > now);
  return db.seatHolds.length !== before;
}

export function buildBaseBusesForRoute(
  db: DatabaseSchema,
  origin: CityId,
  destination: CityId
): BusSchedule[] {
  if (origin === destination) return [];
  const exact = db.busSchedules.filter(
    (b) => b.origin === origin && b.destination === destination
  );
  if (exact.length > 0) return exact;

  const originCity = db.cities[origin];
  const destCity = db.cities[destination];
  return [
    {
      id: `bus-${origin}-${destination}-gen1`,
      operatorName: "OnceNepal Partner Express",
      operatorRating: 4.7,
      reviewCount: 198,
      origin,
      destination,
      departureTime: "07:15",
      arrivalTime: "14:45",
      durationMinutes: 450,
      shift: "Morning",
      busType: "VIP Sofa Air-Suspension",
      layoutType: "2x1",
      priceNpr: 2150,
      amenities: ["Reclining Sofa", "Air Conditioning", "USB Charging", "Mineral Water"],
      boardingPoints: [
        { name: originCity.popularHubs[0] || `${originCity.name} Bus Park`, time: "07:00" },
      ],
      droppingPoints: [
        { name: destCity.popularHubs[0] || `${destCity.name} Bus Stand`, time: "14:45" },
      ],
      cancellationPolicy: "85% refund up to 12 hours before departure",
      totalSeats: 27,
      availableSeats: 21,
      bookedSeatIds: ["A1", "A2", "B2", "C3", "D1", "E2"],
    },
    {
      id: `bus-${origin}-${destination}-gen2`,
      operatorName: "Himalayan Deluxe Yatayat",
      operatorRating: 4.5,
      reviewCount: 142,
      origin,
      destination,
      departureTime: "08:00",
      arrivalTime: "16:00",
      durationMinutes: 480,
      shift: "Morning",
      busType: "Super Deluxe 2x2",
      layoutType: "2x2",
      priceNpr: 1450,
      amenities: ["Air Suspension", "Charging Ports", "Water Bottle"],
      boardingPoints: [
        { name: originCity.popularHubs[1] || `${originCity.name} Station`, time: "07:45" },
      ],
      droppingPoints: [
        { name: destCity.popularHubs[1] || `${destCity.name} Center`, time: "16:00" },
      ],
      cancellationPolicy: "75% refund up to 8 hours before departure",
      totalSeats: 36,
      availableSeats: 28,
      bookedSeatIds: ["A1", "A2", "B1", "B2", "C4", "D3", "E1", "F2"],
    },
  ];
}

export function buildBaseFlightsForRoute(
  db: DatabaseSchema,
  origin: CityId,
  destination: CityId
): FlightOffer[] {
  if (origin === destination) return [];
  const originCity = db.cities[origin];
  const destCity = db.cities[destination];
  if (!originCity.hasAirport || !destCity.hasAirport) return [];

  const exact = db.flightOffers.filter(
    (f) => f.origin === origin && f.destination === destination
  );
  if (exact.length > 0) return exact;

  return [
    {
      id: `flt-${origin}-${destination}-gen1`,
      airlineName: "Buddha Air",
      airlineCode: "U4",
      flightNumber: "U4-512",
      aircraft: "ATR 72-500",
      origin,
      originAirport: originCity.airportCode || "KTM",
      destination,
      destinationAirport: destCity.airportCode || "PKR",
      departureTime: "09:10",
      arrivalTime: "09:40",
      durationMinutes: 30,
      cabinBaggageKg: 5,
      checkedBaggageKg: 20,
      refundable: true,
      priceNpr: 5400,
      seatsRemaining: 8,
      fareClass: "Flexi",
    },
    {
      id: `flt-${origin}-${destination}-gen2`,
      airlineName: "Yeti Airlines",
      airlineCode: "YT",
      flightNumber: "YT-418",
      aircraft: "ATR 72-500",
      origin,
      originAirport: originCity.airportCode || "KTM",
      destination,
      destinationAirport: destCity.airportCode || "PKR",
      departureTime: "14:25",
      arrivalTime: "14:55",
      durationMinutes: 30,
      cabinBaggageKg: 5,
      checkedBaggageKg: 20,
      refundable: false,
      priceNpr: 4850,
      seatsRemaining: 11,
      fareClass: " Saver",
    },
  ];
}

export function findBusScheduleById(
  db: DatabaseSchema,
  scheduleId: string
): BusSchedule | null {
  const direct = db.busSchedules.find((b) => b.id === scheduleId);
  if (direct) return direct;

  if (scheduleId.startsWith("bus-")) {
    const cityIds = Object.keys(db.cities) as CityId[];
    for (const o of cityIds) {
      for (const d of cityIds) {
        if (o === d) continue;
        const found = buildBaseBusesForRoute(db, o, d).find(
          (b) => b.id === scheduleId
        );
        if (found) return found;
      }
    }
  }
  return null;
}

export function findFlightOfferById(
  db: DatabaseSchema,
  flightId: string
): FlightOffer | null {
  const direct = db.flightOffers.find((f) => f.id === flightId);
  if (direct) return direct;

  if (flightId.startsWith("flt-")) {
    const cityIds = Object.keys(db.cities) as CityId[];
    for (const o of cityIds) {
      for (const d of cityIds) {
        if (o === d) continue;
        const found = buildBaseFlightsForRoute(db, o, d).find(
          (f) => f.id === flightId
        );
        if (found) return found;
      }
    }
  }
  return null;
}

export function getBusLiveBookedSeats(
  db: DatabaseSchema,
  schedule: BusSchedule,
  travelDate: string,
  excludeHolderId?: string
): { bookedSeatIds: string[]; heldSeatIds: string[] } {
  const now = Date.now();
  const baseBooked = new Set<string>(schedule.bookedSeatIds);

  for (const booking of db.bookings) {
    if (booking.type !== "bus" || booking.status === "cancelled") continue;
    const rec = booking.record;
    if (
      "schedule" in rec &&
      rec.schedule.id === schedule.id &&
      rec.travelDate === travelDate
    ) {
      for (const seatId of rec.selectedSeatIds) {
        baseBooked.add(seatId);
      }
    }
  }

  const held = new Set<string>();
  for (const hold of db.seatHolds) {
    if (
      hold.type === "bus" &&
      hold.resourceId === schedule.id &&
      hold.travelDate === travelDate &&
      Date.parse(hold.expiresAt) > now &&
      (!excludeHolderId || hold.holderId !== excludeHolderId)
    ) {
      for (const seatId of hold.seatIds) {
        if (!baseBooked.has(seatId)) {
          held.add(seatId);
        }
      }
    }
  }

  return {
    bookedSeatIds: Array.from(baseBooked),
    heldSeatIds: Array.from(held),
  };
}

export function getFlightLiveSeatsRemaining(
  db: DatabaseSchema,
  flight: FlightOffer,
  travelDate: string,
  excludeHolderId?: string
): { bookedCount: number; heldCount: number; seatsRemaining: number } {
  const now = Date.now();
  let bookedCount = 0;

  for (const booking of db.bookings) {
    if (booking.type !== "flight" || booking.status === "cancelled") continue;
    const rec = booking.record;
    if (
      "outboundFlight" in rec &&
      rec.outboundFlight.id === flight.id &&
      rec.departureDate === travelDate
    ) {
      bookedCount += rec.passengers;
    }
  }

  let heldCount = 0;
  for (const hold of db.seatHolds) {
    if (
      hold.type === "flight" &&
      hold.resourceId === flight.id &&
      hold.travelDate === travelDate &&
      Date.parse(hold.expiresAt) > now &&
      (!excludeHolderId || hold.holderId !== excludeHolderId)
    ) {
      heldCount += hold.seatCount;
    }
  }

  const seatsRemaining = Math.max(
    0,
    flight.seatsRemaining - bookedCount - heldCount
  );

  return { bookedCount, heldCount, seatsRemaining };
}
