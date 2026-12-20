import type {
  BusSchedule,
  CityId,
  DestinationPlace,
  DirectoryItem,
  DirectoryVertical,
  FlightOffer,
  HelicopterTour,
  HotelProperty,
  PaginationMeta,
  PlaceCategory,
  RentalDriveMode,
  SearchAllResult,
  TransportPayload,
  VehicleCategory,
  VehicleRental,
} from "@/types";
import { PLACE_CATEGORIES } from "@/lib/data/destinations";
import { formatDuration } from "@/lib/services/travelService";
import type { DatabaseSchema } from "./seed";
import {
  buildBaseBusesForRoute,
  buildBaseFlightsForRoute,
  getBusLiveBookedSeats,
  getFlightLiveSeatsRemaining,
} from "./transport";

function paginateItems<T>(
  items: T[],
  page = 1,
  pageSize = 12
): { items: T[]; pagination: PaginationMeta } {
  const safeSize = Math.max(1, Math.min(50, pageSize));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeSize));
  const safePage = Math.max(1, Math.min(page, totalPages));
  return {
    items: items.slice((safePage - 1) * safeSize, safePage * safeSize),
    pagination: {
      page: safePage,
      pageSize: safeSize,
      total,
      totalPages,
    },
  };
}

export function searchHotelsInDb(
  db: DatabaseSchema,
  params: {
    city?: string;
    stars?: string;
    minPrice?: number | null;
    maxPrice?: number | null;
    q?: string;
    amenities?: string[];
    page?: number;
    pageSize?: number;
  }
): { items: HotelProperty[]; pagination: PaginationMeta } {
  const city = params.city ?? "all";
  const starsNum =
    params.stars && params.stars !== "all" ? Number(params.stars) : null;
  const minPrice = params.minPrice ?? 0;
  const maxPrice = params.maxPrice ?? Number.POSITIVE_INFINITY;
  const q = (params.q ?? "").trim().toLowerCase();
  const selectedAmenities = params.amenities ?? [];

  const filtered = db.hotels
    .filter((h) => (city === "all" ? true : h.city === city))
    .filter((h) =>
      starsNum && !Number.isNaN(starsNum) ? h.starCategory === starsNum : true
    )
    .filter(
      (h) =>
        h.startingPriceNpr >= (Number.isNaN(minPrice) ? 0 : minPrice) &&
        h.startingPriceNpr <=
          (Number.isNaN(maxPrice) ? Number.POSITIVE_INFINITY : maxPrice)
    )
    .filter((h) => {
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        h.neighborhood.toLowerCase().includes(q) ||
        h.amenities.some((a) => a.toLowerCase().includes(q))
      );
    })
    .filter((h) => {
      if (selectedAmenities.length === 0) return true;
      const joined = h.amenities.join(" ").toLowerCase();
      return selectedAmenities.every((am) => joined.includes(am.toLowerCase()));
    });

  return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 12);
}

export function searchHelicoptersInDb(
  db: DatabaseSchema,
  params: {
    hub?: string;
    charterMode?: "sharing" | "private";
    maxPrice?: number | null;
    q?: string;
    page?: number;
    pageSize?: number;
  }
): { items: HelicopterTour[]; pagination: PaginationMeta } {
  const hub = params.hub ?? "all";
  const charterMode = params.charterMode ?? "sharing";
  const maxPrice = params.maxPrice ?? null;
  const q = (params.q ?? "").trim().toLowerCase();

  const filtered = db.helicopters
    .filter((t) => (hub === "all" ? true : t.departureCity === hub))
    .filter((t) => {
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.regionLabel.toLowerCase().includes(q) ||
        t.routeStops.some((s) => s.toLowerCase().includes(q))
      );
    })
    .filter((t) => {
      if (maxPrice === null || Number.isNaN(maxPrice)) return true;
      const price =
        charterMode === "private"
          ? t.privateCharterPriceNpr
          : t.seatSharingPriceNpr;
      return price <= maxPrice;
    });

  return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 8);
}

export function searchRentalsInDb(
  db: DatabaseSchema,
  params: {
    city?: CityId | "all";
    mode?: "all" | RentalDriveMode;
    category?: "all" | VehicleCategory;
    slug?: string | null;
    maxRate?: number | null;
    q?: string;
    page?: number;
    pageSize?: number;
  }
): { items: VehicleRental[]; pagination: PaginationMeta } {
  const city = params.city ?? "all";
  const mode = params.mode ?? "all";
  const category = params.category ?? "all";
  const slug = params.slug ?? null;
  const maxRate = params.maxRate ?? null;
  const q = (params.q ?? "").trim().toLowerCase();

  const filtered = db.rentals
    .filter((v) => (slug ? v.slug === slug : true))
    .filter((v) => (city === "all" ? true : v.availableCities.includes(city)))
    .filter((v) => (mode === "all" ? true : v.supportedModes.includes(mode)))
    .filter((v) => (category === "all" ? true : v.category === category))
    .filter((v) => {
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.idealFor.toLowerCase().includes(q) ||
        v.features.some((f) => f.toLowerCase().includes(q))
      );
    })
    .filter((v) => {
      if (maxRate === null || Number.isNaN(maxRate)) return true;
      return v.dailyRateNpr <= maxRate;
    });

  return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 6);
}

export function searchDestinationsInDb(
  db: DatabaseSchema,
  params: {
    city?: string;
    category?: string;
    time?: string;
    budgetOnly?: boolean;
    q?: string;
  }
): {
  places: DestinationPlace[];
  categories: PlaceCategory[];
  total: number;
} {
  const city = params.city ?? "all";
  const category = params.category ?? "all";
  const time = params.time ?? "all";
  const budgetOnly = Boolean(params.budgetOnly);
  const q = (params.q ?? "").trim().toLowerCase();

  const places = db.destinations
    .filter((p) => (city === "all" ? true : p.city === city))
    .filter((p) => (category === "all" ? true : p.category === category))
    .filter((p) =>
      time === "all"
        ? true
        : p.bestTimeOfDay === time || p.bestTimeOfDay === "Anytime"
    )
    .filter((p) => (budgetOnly ? p.estimatedCostNpr <= 500 : true))
    .filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.neighborhood.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q)
      );
    });

  return {
    places,
    categories: PLACE_CATEGORIES,
    total: places.length,
  };
}

export function searchTransportInDb(
  db: DatabaseSchema,
  params: {
    origin: CityId;
    destination: CityId;
    date?: string;
    shift?: string;
    layout?: string;
    sortBy?: string;
    q?: string;
    minPrice?: number | null;
    maxPrice?: number | null;
    amenities?: string[];
  }
): TransportPayload {
  const date = params.date ?? "2026-12-05";
  const shift = params.shift ?? "all";
  const layout = params.layout ?? "all";
  const sortBy = params.sortBy ?? "price";
  const q = (params.q ?? "").trim().toLowerCase();
  const minPrice = params.minPrice ?? null;
  const maxPrice = params.maxPrice ?? null;
  const selectedAmenities = params.amenities ?? [];

  const rawBuses: BusSchedule[] = buildBaseBusesForRoute(
    db,
    params.origin,
    params.destination
  ).map((bus) => {
    const live = getBusLiveBookedSeats(db, bus, date);
    const bookedSet = new Set([...live.bookedSeatIds, ...live.heldSeatIds]);
    return {
      ...bus,
      bookedSeatIds: live.bookedSeatIds,
      availableSeats: Math.max(0, bus.totalSeats - bookedSet.size),
    };
  });

  const rawFlights: FlightOffer[] = buildBaseFlightsForRoute(
    db,
    params.origin,
    params.destination
  ).map((flt) => {
    const live = getFlightLiveSeatsRemaining(db, flt, date);
    return {
      ...flt,
      seatsRemaining: live.seatsRemaining,
    };
  });

  const buses = rawBuses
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

  const flights = rawFlights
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

  return {
    buses,
    flights,
    minBusPrice:
      rawBuses.length > 0 ? Math.min(...rawBuses.map((b) => b.priceNpr)) : null,
    minFlightPrice:
      rawFlights.length > 0
        ? Math.min(...rawFlights.map((f) => f.priceNpr))
        : null,
    totalBuses: rawBuses.length,
    totalFlights: rawFlights.length,
  };
}

export function searchAllListingsInDb(
  db: DatabaseSchema,
  params: {
    vertical?: DirectoryVertical;
    q?: string;
    city?: string;
    minPrice?: number | null;
    maxPrice?: number | null;
    origin?: string;
    destination?: string;
    amenities?: string[];
    minStars?: number;
    driveMode?: "all" | "chauffeured" | "self-drive";
    page?: number;
    pageSize?: number;
  }
): { items: DirectoryItem[]; pagination: PaginationMeta } {
  const vertical = params.vertical ?? "all";
  const q = (params.q ?? "").trim().toLowerCase();
  const cityQ = (params.city ?? "").trim().toLowerCase();
  const minPrice = params.minPrice ?? null;
  const maxPrice = params.maxPrice ?? null;
  const origQ = (params.origin ?? "").trim().toLowerCase();
  const destQ = (params.destination ?? "").trim().toLowerCase();
  const selectedAmenities = params.amenities ?? [];
  const minStars = params.minStars ?? 0;
  const driveMode = params.driveMode ?? "all";

  const busItems: DirectoryItem[] = db.busSchedules.map((b) => ({
    id: b.id,
    vertical: "buses",
    title: `${b.operatorName} · ${b.busType}`,
    subtitle: `${db.cities[b.origin].name} to ${db.cities[b.destination].name} · ${b.departureTime} (${formatDuration(b.durationMinutes)})`,
    cityLabel: `${db.cities[b.origin].name}, ${db.cities[b.destination].name}`,
    originCity: db.cities[b.origin].name,
    destinationCity: db.cities[b.destination].name,
    priceNpr: b.priceNpr,
    priceSuffix: "per seat",
    ratingLabel: `${b.operatorRating} (${b.reviewCount})`,
    amenities: b.amenities,
    tags: [b.shift, b.layoutType],
    href: `/travel?origin=${b.origin}&destination=${b.destination}&mode=bus`,
    ctaLabel: "Select seat",
  }));

  const heliItems: DirectoryItem[] = db.helicopters.map((h) => ({
    id: h.id,
    vertical: "helicopters",
    title: h.title,
    subtitle: `${h.departureHub} · ${formatDuration(h.durationMinutes)} · Up to ${h.maxPassengers} seats`,
    cityLabel: db.cities[h.departureCity].name,
    priceNpr: h.seatSharingPriceNpr,
    priceSuffix: "per seat",
    amenities: h.highlights,
    tags: [h.regionLabel, h.aircraft],
    image: h.image,
    href: `/helicopters/${h.slug}`,
    ctaLabel: "View charter",
  }));

  const hotelItems: DirectoryItem[] = db.hotels.map((ht) => ({
    id: ht.id,
    vertical: "hotels",
    title: ht.name,
    subtitle: `${ht.neighborhood}, ${db.cities[ht.city].name} · ${ht.propertyTag}`,
    cityLabel: `${db.cities[ht.city].name} ${ht.neighborhood}`,
    priceNpr: ht.startingPriceNpr,
    priceSuffix: "per night",
    ratingLabel: `${ht.guestRating} (${ht.reviewCount})`,
    amenities: ht.amenities,
    tags: [`${ht.starCategory}-star`],
    image: ht.heroImage,
    href: `/hotels/${ht.slug}`,
    ctaLabel: "View rooms",
  }));

  const rentalItems: DirectoryItem[] = db.rentals.map((v) => ({
    id: v.id,
    vertical: "rentals",
    title: v.name,
    subtitle: `${v.availableCities.map((c) => db.cities[c].name).join(", ")} · ${v.category} · ${v.seats} seats`,
    cityLabel: v.availableCities.map((c) => db.cities[c].name).join(", "),
    priceNpr: v.dailyRateNpr + v.driverDailyFeeNpr,
    priceSuffix: "per day",
    amenities: v.features,
    tags: [
      v.category,
      v.supportedModes.includes("self-drive") ? "self-drive" : "chauffeured",
    ],
    image: v.image,
    href: `/rentals?vehicle=${v.slug}`,
    ctaLabel: "Reserve vehicle",
  }));

  const allItems = [...busItems, ...heliItems, ...hotelItems, ...rentalItems];

  const filtered = allItems.filter((item) => {
    if (vertical !== "all" && item.vertical !== vertical) return false;
    if (q) {
      const hay = `${item.title} ${item.subtitle} ${item.amenities.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (cityQ && !item.cityLabel.toLowerCase().includes(cityQ)) return false;
    if (minPrice !== null && !Number.isNaN(minPrice) && item.priceNpr < minPrice) {
      return false;
    }
    if (maxPrice !== null && !Number.isNaN(maxPrice) && item.priceNpr > maxPrice) {
      return false;
    }

    if (vertical === "buses") {
      if (origQ && !(item.originCity ?? "").toLowerCase().includes(origQ)) {
        return false;
      }
      if (destQ && !(item.destinationCity ?? "").toLowerCase().includes(destQ)) {
        return false;
      }
    }

    if (vertical === "hotels" && minStars > 0) {
      const hasStar = item.tags.some((t) => {
        const n = parseInt(t, 10);
        return !Number.isNaN(n) && n >= minStars;
      });
      if (!hasStar) return false;
    }

    if (vertical === "rentals" && driveMode === "self-drive") {
      if (!item.tags.includes("self-drive")) return false;
    }

    if (selectedAmenities.length > 0) {
      const joined = item.amenities.join(" ").toLowerCase();
      for (const am of selectedAmenities) {
        if (!joined.includes(am.toLowerCase())) return false;
      }
    }

    return true;
  });

  return paginateItems(filtered, params.page ?? 1, params.pageSize ?? 12);
}

export function unifiedSearchInDb(
  db: DatabaseSchema,
  query: string
): SearchAllResult {
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      hotels: db.hotels.slice(0, 6),
      helicopters: db.helicopters,
      rentals: db.rentals,
      destinations: db.destinations.slice(0, 8),
      buses: db.busSchedules.slice(0, 6),
      flights: db.flightOffers.slice(0, 6),
    };
  }

  return {
    hotels: db.hotels.filter(
      (h) =>
        h.name.toLowerCase().includes(q) ||
        h.city.toLowerCase().includes(q) ||
        h.neighborhood.toLowerCase().includes(q)
    ),
    helicopters: db.helicopters.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.regionLabel.toLowerCase().includes(q) ||
        t.routeStops.some((s) => s.toLowerCase().includes(q))
    ),
    rentals: db.rentals.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        v.idealFor.toLowerCase().includes(q)
    ),
    destinations: db.destinations.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.city.toLowerCase().includes(q) ||
        d.neighborhood.toLowerCase().includes(q)
    ),
    buses: db.busSchedules.filter(
      (b) =>
        b.operatorName.toLowerCase().includes(q) ||
        b.origin.toLowerCase().includes(q) ||
        b.destination.toLowerCase().includes(q)
    ),
    flights: db.flightOffers.filter(
      (f) =>
        f.airlineName.toLowerCase().includes(q) ||
        f.origin.toLowerCase().includes(q) ||
        f.destination.toLowerCase().includes(q)
    ),
  };
}
