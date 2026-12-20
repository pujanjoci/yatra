import type {
  Booking,
  BookingCreateResult,
  BusBookingRecord,
  CityId,
  CreateBookingInput,
  FlightBookingRecord,
  HelicopterBookingRecord,
  HotelBookingRecord,
  SafeUser,
  Trip,
  VehicleRentalBookingRecord,
} from "@/types";
import type { DatabaseSchema } from "./seed";
import { ApiRouteError } from "./http";
import {
  findBusScheduleById,
  findFlightOfferById,
  getBusLiveBookedSeats,
  getFlightLiveSeatsRemaining,
  pruneExpiredHoldsInMemory,
} from "./transport";

function addDaysToIso(baseDate: string, offsetDays: number): string {
  const ms = Date.parse(baseDate);
  if (Number.isNaN(ms)) return baseDate;
  return new Date(ms + offsetDays * 86400000).toISOString().slice(0, 10);
}

function computeDays(start: string, end: string, fallback = 1): number {
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return fallback;
  return Math.max(1, Math.round((e - s) / 86400000));
}

function getOrCreateTripForDestination(
  db: DatabaseSchema,
  userId: string,
  params: {
    targetTripId?: string;
    title: string;
    origin: CityId;
    destination: CityId;
    startDate: string;
    endDate: string;
    travelers: number;
    dayCount?: number;
  }
): Trip {
  const userTrips = db.tripsByUser[userId] ?? [];
  db.tripsByUser[userId] = userTrips;

  if (params.targetTripId) {
    const exact = userTrips.find(
      (t) => t.id === params.targetTripId && t.status === "upcoming"
    );
    if (exact) return exact;
  }

  const byDest = userTrips.find(
    (t) => t.destination === params.destination && t.status === "upcoming"
  );
  if (byDest) return byDest;

  const cityInfo = db.cities[params.destination];
  const days = Math.max(
    1,
    Math.min(10, params.dayCount ?? computeDays(params.startDate, params.endDate, 3))
  );
  const newTrip: Trip = {
    id: `trip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: params.title,
    origin: params.origin,
    destination: params.destination,
    startDate: params.startDate,
    endDate: params.endDate,
    travelers: params.travelers,
    status: "upcoming",
    coverImage: cityInfo.heroImage,
    busBookings: [],
    flightBookings: [],
    hotelBookings: [],
    helicopterBookings: [],
    vehicleBookings: [],
    savedPlaceIds: [],
    itineraryDays: Array.from({ length: days }, (_, i) => ({
      dayNumber: i + 1,
      date: addDaysToIso(params.startDate, i),
      title: `Day ${i + 1} in ${cityInfo.name}`,
      items: [],
    })),
  };

  userTrips.unshift(newTrip);
  return newTrip;
}

export function createBookingInDb(
  db: DatabaseSchema,
  userId: string | null,
  input: CreateBookingInput
): BookingCreateResult {
  pruneExpiredHoldsInMemory(db);
  const nowIso = new Date().toISOString();
  const bookedDate = nowIso.slice(0, 10);

  if (input.type === "hotel") {
    const hotel = db.hotels.find((h) => h.id === input.hotelId);
    if (!hotel) {
      throw new ApiRouteError(404, "HOTEL_NOT_FOUND", "Hotel not found.");
    }
    const room = hotel.rooms.find((r) => r.id === input.roomId) ?? hotel.rooms[0];
    if (!room) {
      throw new ApiRouteError(404, "ROOM_NOT_FOUND", "Selected room not found.");
    }
    const checkInDate = input.checkInDate ?? "2026-12-05";
    const checkOutDate = input.checkOutDate ?? "2026-12-08";
    const nights = computeDays(checkInDate, checkOutDate, 2);
    const guests = input.guests ?? 2;
    if (!input.guestName || !input.guestEmail || !input.guestPhone) {
      throw new ApiRouteError(
        422,
        "VALIDATION_ERROR",
        "Enter guest name, email, and phone number."
      );
    }

    const subtotal = nights * room.pricePerNightNpr;
    const totalPriceNpr = subtotal + Math.round(subtotal * 0.1);
    const confirmationCode = `YT-H${10000 + (Date.now() % 89999)}`;
    const recordId = `bk-htl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const record: HotelBookingRecord = {
      id: recordId,
      confirmationCode,
      isDemo: true,
      bookedAt: bookedDate,
      hotelId: hotel.id,
      hotelSlug: hotel.slug,
      hotelName: hotel.name,
      city: hotel.city,
      neighborhood: hotel.neighborhood,
      coordinates: hotel.coordinates,
      heroImage: hotel.heroImage,
      roomId: room.id,
      roomName: room.name,
      checkInDate,
      checkOutDate,
      nights,
      guests,
      guestName: input.guestName.trim(),
      guestEmail: input.guestEmail.trim(),
      guestPhone: input.guestPhone.trim(),
      specialRequests: input.specialRequests?.trim() || undefined,
      totalPriceNpr,
      status: "Confirmed",
    };

    let syncedTrip: Trip | null = null;
    if (userId) {
      syncedTrip = getOrCreateTripForDestination(db, userId, {
        targetTripId: input.tripId,
        title: `${db.cities[hotel.city].name} Stay & Plan`,
        origin: hotel.city === "kathmandu" ? "pokhara" : "kathmandu",
        destination: hotel.city,
        startDate: checkInDate,
        endDate: checkOutDate,
        travelers: guests,
        dayCount: Math.max(1, Math.min(7, nights)),
      });
      syncedTrip.hotelBookings.unshift(record);
    }

    const booking: Booking = {
      id: recordId,
      userId,
      tripId: syncedTrip?.id ?? null,
      type: "hotel",
      referenceCode: confirmationCode,
      status: "confirmed",
      startDate: checkInDate,
      endDate: checkOutDate,
      travelers: guests,
      totalPriceNpr,
      createdAt: nowIso,
      record,
    };
    db.bookings.unshift(booking);
    return { booking, trip: syncedTrip };
  }

  if (input.type === "bus") {
    if (!input.scheduleId || !input.selectedSeatIds?.length) {
      throw new ApiRouteError(
        422,
        "VALIDATION_ERROR",
        "Select at least one bus seat."
      );
    }
    const schedule = findBusScheduleById(db, input.scheduleId);
    if (!schedule) {
      throw new ApiRouteError(404, "SCHEDULE_NOT_FOUND", "Bus schedule not found.");
    }
    if (!input.primaryPassenger) {
      throw new ApiRouteError(
        422,
        "VALIDATION_ERROR",
        "Enter passenger name, phone number, and email."
      );
    }
    const travelDate = input.travelDate ?? "2026-12-05";
    const sortedSeats = [...new Set(input.selectedSeatIds)].sort();
    const { bookedSeatIds, heldSeatIds } = getBusLiveBookedSeats(
      db,
      schedule,
      travelDate,
      input.holderId
    );
    const unavailable = new Set([...bookedSeatIds, ...heldSeatIds]);
    const conflictSeats = sortedSeats.filter((s) => unavailable.has(s));
    if (conflictSeats.length > 0) {
      throw new ApiRouteError(
        409,
        "SEAT_CONFLICT",
        `Seat${conflictSeats.length > 1 ? "s" : ""} ${conflictSeats.join(", ")} ${conflictSeats.length > 1 ? "are" : "is"} no longer available.`
      );
    }

    // Consume matching hold(s)
    if (input.holdId) {
      db.seatHolds = db.seatHolds.filter((h) => h.id !== input.holdId);
    } else if (input.holderId) {
      db.seatHolds = db.seatHolds.filter(
        (h) =>
          !(
            h.type === "bus" &&
            h.resourceId === schedule.id &&
            h.travelDate === travelDate &&
            h.holderId === input.holderId
          )
      );
    }

    const totalPriceNpr = sortedSeats.length * schedule.priceNpr;
    const pnr = `YT-B${10000 + (Date.now() % 89999)}`;
    const recordId = `bk-bus-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const record: BusBookingRecord = {
      id: recordId,
      pnr,
      isDemo: true,
      bookedAt: bookedDate,
      travelDate,
      schedule,
      selectedSeatIds: sortedSeats,
      boardingPoint:
        input.boardingPoint ??
        `${schedule.boardingPoints[0].name} (${schedule.boardingPoints[0].time})`,
      droppingPoint:
        input.droppingPoint ??
        `${schedule.droppingPoints[0].name} (${schedule.droppingPoints[0].time})`,
      primaryPassenger: input.primaryPassenger,
      passengerCount: sortedSeats.length,
      totalPriceNpr,
      status: "Confirmed",
    };

    let syncedTrip: Trip | null = null;
    if (userId) {
      syncedTrip = getOrCreateTripForDestination(db, userId, {
        targetTripId: input.tripId,
        title: `${db.cities[schedule.destination].name} Getaway`,
        origin: schedule.origin,
        destination: schedule.destination,
        startDate: travelDate,
        endDate: addDaysToIso(travelDate, 3),
        travelers: sortedSeats.length,
        dayCount: 3,
      });
      syncedTrip.busBookings.unshift(record);
    }

    const booking: Booking = {
      id: recordId,
      userId,
      tripId: syncedTrip?.id ?? null,
      type: "bus",
      referenceCode: pnr,
      status: "confirmed",
      startDate: travelDate,
      travelers: sortedSeats.length,
      totalPriceNpr,
      createdAt: nowIso,
      record,
    };
    db.bookings.unshift(booking);
    return { booking, trip: syncedTrip };
  }

  if (input.type === "flight") {
    if (!input.flightId) {
      throw new ApiRouteError(422, "VALIDATION_ERROR", "Flight is required.");
    }
    const flight = findFlightOfferById(db, input.flightId);
    if (!flight) {
      throw new ApiRouteError(404, "FLIGHT_NOT_FOUND", "Flight offer not found.");
    }
    if (!input.contactName || !input.contactEmail || !input.contactPhone) {
      throw new ApiRouteError(
        422,
        "VALIDATION_ERROR",
        "Enter traveler name, email, and phone number."
      );
    }
    const departureDate = input.departureDate ?? "2026-12-05";
    const passengers = input.passengers ?? 1;
    const live = getFlightLiveSeatsRemaining(
      db,
      flight,
      departureDate,
      input.holderId
    );
    if (passengers > live.seatsRemaining) {
      throw new ApiRouteError(
        409,
        "SEAT_CONFLICT",
        live.seatsRemaining === 0
          ? "No seats remain on this flight."
          : `Only ${live.seatsRemaining} seat${live.seatsRemaining === 1 ? "" : "s"} remaining on this flight.`
      );
    }

    if (input.holdId) {
      db.seatHolds = db.seatHolds.filter((h) => h.id !== input.holdId);
    } else if (input.holderId) {
      db.seatHolds = db.seatHolds.filter(
        (h) =>
          !(
            h.type === "flight" &&
            h.resourceId === flight.id &&
            h.travelDate === departureDate &&
            h.holderId === input.holderId
          )
      );
    }

    const totalPriceNpr = passengers * (flight.priceNpr + 200);
    const pnr = `${flight.airlineCode}-${1000 + (Date.now() % 8999)}`;
    const recordId = `bk-flt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const record: FlightBookingRecord = {
      id: recordId,
      pnr,
      isDemo: true,
      bookedAt: bookedDate,
      departureDate,
      returnDate: input.returnDate,
      outboundFlight: flight,
      passengers,
      contactName: input.contactName.trim(),
      contactEmail: input.contactEmail.trim(),
      contactPhone: input.contactPhone.trim(),
      totalPriceNpr,
      status: "Confirmed",
    };

    let syncedTrip: Trip | null = null;
    if (userId) {
      syncedTrip = getOrCreateTripForDestination(db, userId, {
        targetTripId: input.tripId,
        title: `${db.cities[flight.destination].name} Trip`,
        origin: flight.origin,
        destination: flight.destination,
        startDate: departureDate,
        endDate: input.returnDate || addDaysToIso(departureDate, 3),
        travelers: passengers,
        dayCount: 3,
      });
      syncedTrip.flightBookings.unshift(record);
    }

    const booking: Booking = {
      id: recordId,
      userId,
      tripId: syncedTrip?.id ?? null,
      type: "flight",
      referenceCode: pnr,
      status: "confirmed",
      startDate: departureDate,
      endDate: input.returnDate,
      travelers: passengers,
      totalPriceNpr,
      createdAt: nowIso,
      record,
    };
    db.bookings.unshift(booking);
    return { booking, trip: syncedTrip };
  }

  if (input.type === "helicopter") {
    const tour = db.helicopters.find((t) => t.id === input.tourId);
    if (!tour) {
      throw new ApiRouteError(
        404,
        "HELICOPTER_NOT_FOUND",
        "Helicopter charter not found."
      );
    }
    if (!input.contactName || !input.contactEmail) {
      throw new ApiRouteError(
        422,
        "VALIDATION_ERROR",
        "Enter lead passenger name and email."
      );
    }
    const flightDate = input.flightDate ?? "2026-12-05";
    const charterMode = input.charterMode ?? "sharing";
    const passengers = Math.max(
      1,
      Math.min(tour.maxPassengers, input.passengers ?? 1)
    );
    const totalPriceNpr =
      charterMode === "private"
        ? tour.privateCharterPriceNpr
        : tour.seatSharingPriceNpr * passengers;
    const referenceCode = `HX-${String(Date.now()).slice(-5)}`;
    const recordId = `bk-heli-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const record: HelicopterBookingRecord = {
      id: recordId,
      referenceCode,
      isDemo: true,
      bookedAt: bookedDate,
      tourId: tour.id,
      tourTitle: tour.title,
      departureCity: tour.departureCity,
      destinationCity: tour.destinationCity,
      flightDate,
      charterMode,
      passengers,
      aircraft: tour.aircraft,
      contactName: input.contactName.trim(),
      contactEmail: input.contactEmail.trim(),
      contactPhone: input.contactPhone?.trim() || "",
      totalPriceNpr,
      status: "Confirmed",
    };

    let syncedTrip: Trip | null = null;
    if (userId) {
      syncedTrip = getOrCreateTripForDestination(db, userId, {
        targetTripId: input.tripId,
        title: `${db.cities[tour.destinationCity].name} Air Charter`,
        origin: tour.departureCity,
        destination: tour.destinationCity,
        startDate: flightDate,
        endDate: addDaysToIso(flightDate, 2),
        travelers: passengers,
        dayCount: 2,
      });
      syncedTrip.helicopterBookings = [
        record,
        ...(syncedTrip.helicopterBookings ?? []),
      ];
    }

    const booking: Booking = {
      id: recordId,
      userId,
      tripId: syncedTrip?.id ?? null,
      type: "helicopter",
      referenceCode,
      status: "confirmed",
      startDate: flightDate,
      travelers: passengers,
      totalPriceNpr,
      createdAt: nowIso,
      record,
    };
    db.bookings.unshift(booking);
    return { booking, trip: syncedTrip };
  }

  // Rental
  const vehicle = db.rentals.find((v) => v.id === input.vehicleId);
  if (!vehicle) {
    throw new ApiRouteError(404, "VEHICLE_NOT_FOUND", "Vehicle not found.");
  }
  if (!input.renterName || !input.renterEmail) {
    throw new ApiRouteError(
      422,
      "VALIDATION_ERROR",
      "Enter renter name and email."
    );
  }
  const city = input.city ?? vehicle.availableCities[0];
  const driveMode = input.driveMode ?? vehicle.supportedModes[0];
  const pickupDate = input.pickupDate ?? "2026-12-05";
  const returnDate = input.returnDate ?? "2026-12-08";
  const days = computeDays(pickupDate, returnDate, 1);
  const perDay =
    vehicle.dailyRateNpr +
    (driveMode === "chauffeured" ? vehicle.driverDailyFeeNpr : 0);
  const totalPriceNpr = perDay * days;
  const referenceCode = `VR-${String(Date.now()).slice(-5)}`;
  const recordId = `bk-veh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const record: VehicleRentalBookingRecord = {
    id: recordId,
    referenceCode,
    isDemo: true,
    bookedAt: bookedDate,
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    category: vehicle.category,
    city,
    driveMode,
    pickupDate,
    returnDate,
    days,
    renterName: input.renterName.trim(),
    renterEmail: input.renterEmail.trim(),
    renterPhone: input.renterPhone?.trim() || "",
    totalPriceNpr,
    status: "Confirmed",
  };

  let syncedTrip: Trip | null = null;
  if (userId) {
    syncedTrip = getOrCreateTripForDestination(db, userId, {
      targetTripId: input.tripId,
      title: `${db.cities[city].name} Overland`,
      origin: city,
      destination: city,
      startDate: pickupDate,
      endDate: returnDate,
      travelers: 2,
      dayCount: 2,
    });
    syncedTrip.vehicleBookings = [
      record,
      ...(syncedTrip.vehicleBookings ?? []),
    ];
  }

  const booking: Booking = {
    id: recordId,
    userId,
    tripId: syncedTrip?.id ?? null,
    type: "rental",
    referenceCode,
    status: "confirmed",
    startDate: pickupDate,
    endDate: returnDate,
    travelers: 2,
    totalPriceNpr,
    createdAt: nowIso,
    record,
  };
  db.bookings.unshift(booking);
  return { booking, trip: syncedTrip };
}

export function cancelBookingInDb(
  db: DatabaseSchema,
  bookingId: string,
  actor: SafeUser | null
): Booking {
  const idx = db.bookings.findIndex((b) => b.id === bookingId);
  if (idx === -1) {
    throw new ApiRouteError(404, "BOOKING_NOT_FOUND", "Booking not found.");
  }

  const target = db.bookings[idx];
  if (
    target.userId &&
    (!actor || (actor.role !== "admin" && target.userId !== actor.id))
  ) {
    throw new ApiRouteError(
      403,
      "FORBIDDEN",
      "You cannot cancel another user's booking."
    );
  }

  const cancelled: Booking = {
    ...target,
    status: "cancelled",
    cancelledAt: new Date().toISOString(),
    record: {
      ...target.record,
      status: "Cancelled",
    },
  };
  db.bookings[idx] = cancelled;

  if (target.userId && db.tripsByUser[target.userId]) {
    db.tripsByUser[target.userId] = db.tripsByUser[target.userId].map(
      (trip) => ({
        ...trip,
        busBookings: trip.busBookings.filter((b) => b.id !== bookingId),
        flightBookings: trip.flightBookings.filter((f) => f.id !== bookingId),
        hotelBookings: trip.hotelBookings.filter((h) => h.id !== bookingId),
        helicopterBookings: (trip.helicopterBookings ?? []).filter(
          (hl) => hl.id !== bookingId
        ),
        vehicleBookings: (trip.vehicleBookings ?? []).filter(
          (vh) => vh.id !== bookingId
        ),
      })
    );
  }

  return cancelled;
}
