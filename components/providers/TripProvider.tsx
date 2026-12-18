"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  BusBookingRecord,
  CityId,
  DestinationPlace,
  FlightBookingRecord,
  HelicopterBookingRecord,
  HotelBookingRecord,
  ItineraryDay,
  ItineraryItem,
  Trip,
  UnifiedSearchQuery,
  VehicleRentalBookingRecord,
} from "@/lib/types";
import { CITIES } from "@/lib/data/cities";
import { getPlacesByCity } from "@/lib/data/destinations";
import { sortItineraryItemsByProximity } from "@/lib/services/travelService";

const STORAGE_KEY_STATE = "yatra_store_v3";

const DEFAULT_SEARCH: UnifiedSearchQuery = {
  origin: "pokhara",
  destination: "kathmandu",
  departureDate: "2026-12-05",
  returnDate: "2026-12-08",
  travelers: 2,
  preference: "balanced",
};

const EMPTY_DRAFT_TRIP: Trip = {
  id: "draft-empty",
  title: "New Nepal Plan",
  origin: "pokhara",
  destination: "kathmandu",
  startDate: DEFAULT_SEARCH.departureDate,
  endDate: DEFAULT_SEARCH.returnDate,
  travelers: DEFAULT_SEARCH.travelers,
  status: "upcoming",
  coverImage: CITIES.kathmandu.heroImage,
  busBookings: [],
  flightBookings: [],
  hotelBookings: [],
  helicopterBookings: [],
  vehicleBookings: [],
  savedPlaceIds: [],
  itineraryDays: [
    {
      dayNumber: 1,
      date: DEFAULT_SEARCH.departureDate,
      title: "Day 1 in Kathmandu",
      items: [],
    },
  ],
};

interface PersistedState {
  trips: Trip[];
  activeTripId: string;
  searchQuery: UnifiedSearchQuery;
  theme: "light" | "dark";
}

const SERVER_SNAPSHOT: PersistedState = {
  trips: [],
  activeTripId: "",
  searchQuery: DEFAULT_SEARCH,
  theme: "light",
};

let clientCache: PersistedState | null = null;
const storeListeners = new Set<() => void>();

const THEME_OVERRIDE_KEY = "oncenepal_theme_override";

function resolveTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  try {
    const override = window.localStorage.getItem(THEME_OVERRIDE_KEY);
    if (override === "dark" || override === "light") return override;
  } catch {
    // Ignore storage access errors
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readClientStore(): PersistedState {
  if (clientCache) return clientCache;
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_STATE);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed && Array.isArray(parsed.trips)) {
        clientCache = {
          trips: parsed.trips.map((t) => ({
            ...t,
            helicopterBookings: t.helicopterBookings ?? [],
            vehicleBookings: t.vehicleBookings ?? [],
          })),
          activeTripId: parsed.activeTripId || parsed.trips[0]?.id || "",
          searchQuery: parsed.searchQuery || DEFAULT_SEARCH,
          theme: resolveTheme(),
        };
        return clientCache;
      }
    }
    clientCache = {
      ...SERVER_SNAPSHOT,
      theme: resolveTheme(),
    };
    return clientCache;
  } catch {
    clientCache = SERVER_SNAPSHOT;
    return clientCache;
  }
}

function writeClientStore(
  updater: (prev: PersistedState) => PersistedState
): void {
  const prev = readClientStore();
  const next = updater(prev);
  clientCache = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  storeListeners.forEach((listener) => listener());
}

function subscribeStore(listener: () => void) {
  storeListeners.add(listener);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY_STATE || e.key === THEME_OVERRIDE_KEY) {
      clientCache = null;
      listener();
    }
  };
  const mql =
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  const handleColorScheme = () => {
    clientCache = null;
    listener();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
    mql?.addEventListener("change", handleColorScheme);
  }
  return () => {
    storeListeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
      mql?.removeEventListener("change", handleColorScheme);
    }
  };
}

function getServerStore(): PersistedState {
  return SERVER_SNAPSHOT;
}

function computeDayCount(startDate: string, endDate: string): number {
  const s = Date.parse(startDate);
  const e = Date.parse(endDate);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 3;
  const diffDays = Math.round((e - s) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.min(10, diffDays));
}

function addDaysToIso(baseDate: string, offsetDays: number): string {
  const ms = Date.parse(baseDate);
  if (Number.isNaN(ms)) return baseDate;
  const d = new Date(ms + offsetDays * 86400000);
  return d.toISOString().slice(0, 10);
}

interface CreateTripInput {
  title?: string;
  origin: CityId;
  destination: CityId;
  startDate: string;
  endDate: string;
  travelers: number;
}

interface TripContextValue {
  searchQuery: UnifiedSearchQuery;
  updateSearchQuery: (patch: Partial<UnifiedSearchQuery>) => void;
  trips: Trip[];
  activeTrip: Trip;
  activeTripId: string;
  setActiveTripId: (id: string) => void;
  createNewTrip: (input: CreateTripInput) => Trip;
  ensureTripForCity: (city: CityId) => Trip;
  addBusBooking: (booking: BusBookingRecord, targetTripId?: string) => void;
  addFlightBooking: (
    booking: FlightBookingRecord,
    targetTripId?: string
  ) => void;
  addHotelBooking: (booking: HotelBookingRecord, targetTripId?: string) => void;
  addHelicopterBooking: (
    booking: HelicopterBookingRecord,
    targetTripId?: string
  ) => void;
  addVehicleBooking: (
    booking: VehicleRentalBookingRecord,
    targetTripId?: string
  ) => void;
  toggleSavedPlace: (placeId: string, city?: CityId) => void;
  addPlaceToItinerary: (place: DestinationPlace, dayNumber: number) => void;
  addCustomItineraryItem: (
    dayNumber: number,
    input: {
      title: string;
      neighborhood: string;
      startTime: string;
      durationMinutes: number;
      estimatedCostNpr: number;
      notes: string;
    }
  ) => void;
  updateItineraryItem: (
    dayNumber: number,
    itemId: string,
    patch: Partial<ItineraryItem>
  ) => void;
  removeItineraryItem: (dayNumber: number, itemId: string) => void;
  moveItineraryItem: (
    dayNumber: number,
    itemId: string,
    direction: "up" | "down"
  ) => void;
  reorderDayItems: (
    dayNumber: number,
    fromIndex: number,
    toIndex: number
  ) => void;
  moveItemBetweenDays: (
    fromDay: number,
    toDay: number,
    itemId: string
  ) => void;
  addItineraryDay: () => void;
  optimizeDayByProximity: (dayNumber: number) => void;
  applySmartItineraryPreset: (
    preset: "cultural" | "relaxed" | "highlights"
  ) => void;
  resetDemoData: () => void;
  theme: "light" | "dark";
  toggleTheme: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const TripContext = createContext<TripContextValue | null>(null);

export function TripProvider({ children }: { children: React.ReactNode }) {
  const store = useSyncExternalStore(
    subscribeStore,
    readClientStore,
    getServerStore
  );
  const { trips, activeTripId, searchQuery, theme } = store;

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Synchronize React theme state out to DOM documentElement class
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const toggleTheme = useCallback(() => {
    writeClientStore((prev) => {
      const nextTheme = prev.theme === "light" ? "dark" : "light";
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(THEME_OVERRIDE_KEY, nextTheme);
        } catch {
          // Ignore storage quota errors
        }
      }
      return {
        ...prev,
        theme: nextTheme,
      };
    });
  }, []);

  const updateSearchQuery = useCallback(
    (patch: Partial<UnifiedSearchQuery>) => {
      writeClientStore((prev) => ({
        ...prev,
        searchQuery: { ...prev.searchQuery, ...patch },
      }));
    },
    []
  );

  const activeTrip = useMemo(() => {
    return trips.find((t) => t.id === activeTripId) ?? trips[0] ?? EMPTY_DRAFT_TRIP;
  }, [trips, activeTripId]);

  const setActiveTripId = useCallback((id: string) => {
    writeClientStore((prev) => ({ ...prev, activeTripId: id }));
  }, []);

  const createNewTrip = useCallback(
    (input: CreateTripInput): Trip => {
      const city = CITIES[input.destination];
      const dayCount = computeDayCount(input.startDate, input.endDate);
      const days: ItineraryDay[] = Array.from({ length: dayCount }, (_, i) => ({
        dayNumber: i + 1,
        date: addDaysToIso(input.startDate, i),
        title: `Day ${i + 1} in ${city.name}`,
        items: [],
      }));

      const newTrip: Trip = {
        id: `trip-${Date.now()}`,
        title: input.title?.trim() || `${city.name} ${dayCount}-Day Plan`,
        origin: input.origin,
        destination: input.destination,
        startDate: input.startDate,
        endDate: input.endDate,
        travelers: input.travelers,
        status: "upcoming",
        coverImage: city.heroImage,
        busBookings: [],
        flightBookings: [],
        hotelBookings: [],
        savedPlaceIds: [],
        itineraryDays: days,
      };

      writeClientStore((prev) => ({
        ...prev,
        trips: [newTrip, ...prev.trips],
        activeTripId: newTrip.id,
      }));
      showToast(`Created active trip: ${newTrip.title}`);
      return newTrip;
    },
    [showToast]
  );

  const ensureTripForCity = useCallback(
    (city: CityId): Trip => {
      if (
        trips.length > 0 &&
        activeTrip.id !== EMPTY_DRAFT_TRIP.id &&
        activeTrip.destination === city &&
        activeTrip.status === "upcoming"
      ) {
        return activeTrip;
      }
      const matchingUpcoming = trips.find(
        (t) => t.destination === city && t.status === "upcoming"
      );
      if (matchingUpcoming) {
        writeClientStore((prev) => ({
          ...prev,
          activeTripId: matchingUpcoming.id,
        }));
        return matchingUpcoming;
      }
      const fallbackOrigin: CityId =
        searchQuery.origin !== city
          ? searchQuery.origin
          : city === "kathmandu"
            ? "pokhara"
            : "kathmandu";
      return createNewTrip({
        origin: fallbackOrigin,
        destination: city,
        startDate: searchQuery.departureDate,
        endDate: searchQuery.returnDate,
        travelers: searchQuery.travelers,
      });
    },
    [activeTrip, trips, searchQuery, createNewTrip]
  );

  const addBusBooking = useCallback(
    (booking: BusBookingRecord, targetTripId?: string) => {
      const destCity = booking.schedule.destination;
      writeClientStore((prev) => {
        const target =
          prev.trips.find((t) => t.id === (targetTripId ?? prev.activeTripId)) ??
          prev.trips[0];
        if (
          target &&
          target.destination === destCity &&
          target.status === "upcoming"
        ) {
          return {
            ...prev,
            trips: prev.trips.map((t) =>
              t.id === target.id
                ? { ...t, busBookings: [booking, ...t.busBookings] }
                : t
            ),
          };
        }
        const existingForDest = prev.trips.find(
          (t) => t.destination === destCity && t.status === "upcoming"
        );
        if (existingForDest) {
          return {
            ...prev,
            activeTripId: existingForDest.id,
            trips: prev.trips.map((t) =>
              t.id === existingForDest.id
                ? { ...t, busBookings: [booking, ...t.busBookings] }
                : t
            ),
          };
        }
        const cityInfo = CITIES[destCity];
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityInfo.name} Getaway`,
          origin: booking.schedule.origin,
          destination: destCity,
          startDate: booking.travelDate,
          endDate: addDaysToIso(booking.travelDate, 3),
          travelers: booking.passengerCount,
          status: "upcoming",
          coverImage: cityInfo.heroImage,
          busBookings: [booking],
          flightBookings: [],
          hotelBookings: [],
          savedPlaceIds: [],
          itineraryDays: [1, 2, 3].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.travelDate, d - 1),
            title: `Day ${d} in ${cityInfo.name}`,
            items: [],
          })),
        };
        return {
          ...prev,
          activeTripId: newTrip.id,
          trips: [newTrip, ...prev.trips],
        };
      });
      showToast(`Bus ticket ${booking.pnr} added to your trip`);
    },
    [showToast]
  );

  const addFlightBooking = useCallback(
    (booking: FlightBookingRecord, targetTripId?: string) => {
      const destCity = booking.outboundFlight.destination;
      writeClientStore((prev) => {
        const target =
          prev.trips.find((t) => t.id === (targetTripId ?? prev.activeTripId)) ??
          prev.trips[0];
        if (
          target &&
          target.destination === destCity &&
          target.status === "upcoming"
        ) {
          return {
            ...prev,
            trips: prev.trips.map((t) =>
              t.id === target.id
                ? { ...t, flightBookings: [booking, ...t.flightBookings] }
                : t
            ),
          };
        }
        const existingForDest = prev.trips.find(
          (t) => t.destination === destCity && t.status === "upcoming"
        );
        if (existingForDest) {
          return {
            ...prev,
            activeTripId: existingForDest.id,
            trips: prev.trips.map((t) =>
              t.id === existingForDest.id
                ? { ...t, flightBookings: [booking, ...t.flightBookings] }
                : t
            ),
          };
        }
        const cityInfo = CITIES[destCity];
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityInfo.name} Trip`,
          origin: booking.outboundFlight.origin,
          destination: destCity,
          startDate: booking.departureDate,
          endDate: booking.returnDate || addDaysToIso(booking.departureDate, 3),
          travelers: booking.passengers,
          status: "upcoming",
          coverImage: cityInfo.heroImage,
          busBookings: [],
          flightBookings: [booking],
          hotelBookings: [],
          savedPlaceIds: [],
          itineraryDays: [1, 2, 3].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.departureDate, d - 1),
            title: `Day ${d} in ${cityInfo.name}`,
            items: [],
          })),
        };
        return {
          ...prev,
          activeTripId: newTrip.id,
          trips: [newTrip, ...prev.trips],
        };
      });
      showToast(`Flight booking ${booking.pnr} saved to your trip`);
    },
    [showToast]
  );

  const addHotelBooking = useCallback(
    (booking: HotelBookingRecord, targetTripId?: string) => {
      const destCity = booking.city;
      writeClientStore((prev) => {
        const target =
          prev.trips.find((t) => t.id === (targetTripId ?? prev.activeTripId)) ??
          prev.trips[0];
        if (
          target &&
          target.destination === destCity &&
          target.status === "upcoming"
        ) {
          return {
            ...prev,
            trips: prev.trips.map((t) =>
              t.id === target.id
                ? { ...t, hotelBookings: [booking, ...t.hotelBookings] }
                : t
            ),
          };
        }
        const existingForDest = prev.trips.find(
          (t) => t.destination === destCity && t.status === "upcoming"
        );
        if (existingForDest) {
          return {
            ...prev,
            activeTripId: existingForDest.id,
            trips: prev.trips.map((t) =>
              t.id === existingForDest.id
                ? { ...t, hotelBookings: [booking, ...t.hotelBookings] }
                : t
            ),
          };
        }
        const cityInfo = CITIES[destCity];
        const dayCount = Math.max(1, Math.min(7, booking.nights));
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityInfo.name} Stay & Plan`,
          origin: destCity === "kathmandu" ? "pokhara" : "kathmandu",
          destination: destCity,
          startDate: booking.checkInDate,
          endDate: booking.checkOutDate,
          travelers: booking.guests,
          status: "upcoming",
          coverImage: cityInfo.heroImage,
          busBookings: [],
          flightBookings: [],
          hotelBookings: [booking],
          savedPlaceIds: [],
          itineraryDays: Array.from({ length: dayCount }, (_, i) => ({
            dayNumber: i + 1,
            date: addDaysToIso(booking.checkInDate, i),
            title: `Day ${i + 1} in ${cityInfo.name}`,
            items: [],
          })),
        };
        return {
          ...prev,
          activeTripId: newTrip.id,
          trips: [newTrip, ...prev.trips],
        };
      });
      showToast(`Reserved ${booking.hotelName} (${booking.confirmationCode})`);
    },
    [showToast]
  );

  const addHelicopterBooking = useCallback(
    (booking: HelicopterBookingRecord, targetTripId?: string) => {
      const destCity = booking.destinationCity;
      writeClientStore((prev) => {
        const target =
          prev.trips.find((t) => t.id === (targetTripId ?? prev.activeTripId)) ??
          prev.trips[0];
        if (target && target.status === "upcoming") {
          return {
            ...prev,
            trips: prev.trips.map((t) =>
              t.id === target.id
                ? {
                    ...t,
                    helicopterBookings: [
                      booking,
                      ...(t.helicopterBookings ?? []),
                    ],
                  }
                : t
            ),
          };
        }
        const cityInfo = CITIES[destCity];
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityInfo.name} Air Charter`,
          origin: booking.departureCity,
          destination: destCity,
          startDate: booking.flightDate,
          endDate: addDaysToIso(booking.flightDate, 2),
          travelers: booking.passengers,
          status: "upcoming",
          coverImage: cityInfo.heroImage,
          busBookings: [],
          flightBookings: [],
          hotelBookings: [],
          helicopterBookings: [booking],
          vehicleBookings: [],
          savedPlaceIds: [],
          itineraryDays: [1, 2].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.flightDate, d - 1),
            title: `Day ${d} in ${cityInfo.name}`,
            items: [],
          })),
        };
        return {
          ...prev,
          activeTripId: newTrip.id,
          trips: [newTrip, ...prev.trips],
        };
      });
      showToast(`Helicopter charter ${booking.referenceCode} saved to your trip`);
    },
    [showToast]
  );

  const addVehicleBooking = useCallback(
    (booking: VehicleRentalBookingRecord, targetTripId?: string) => {
      const city = booking.city;
      writeClientStore((prev) => {
        const target =
          prev.trips.find((t) => t.id === (targetTripId ?? prev.activeTripId)) ??
          prev.trips[0];
        if (target && target.status === "upcoming") {
          return {
            ...prev,
            trips: prev.trips.map((t) =>
              t.id === target.id
                ? {
                    ...t,
                    vehicleBookings: [booking, ...(t.vehicleBookings ?? [])],
                  }
                : t
            ),
          };
        }
        const cityInfo = CITIES[city];
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityInfo.name} Overland`,
          origin: city,
          destination: city,
          startDate: booking.pickupDate,
          endDate: booking.returnDate,
          travelers: 2,
          status: "upcoming",
          coverImage: cityInfo.heroImage,
          busBookings: [],
          flightBookings: [],
          hotelBookings: [],
          helicopterBookings: [],
          vehicleBookings: [booking],
          savedPlaceIds: [],
          itineraryDays: [1, 2].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.pickupDate, d - 1),
            title: `Day ${d} in ${cityInfo.name}`,
            items: [],
          })),
        };
        return {
          ...prev,
          activeTripId: newTrip.id,
          trips: [newTrip, ...prev.trips],
        };
      });
      showToast(`Vehicle ${booking.vehicleName} (${booking.referenceCode}) added`);
    },
    [showToast]
  );

  const toggleSavedPlace = useCallback(
    (placeId: string, city?: CityId) => {
      const targetTrip =
        trips.length > 0
          ? activeTrip
          : ensureTripForCity(city ?? searchQuery.destination);
      let added = false;
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) => {
          if (trip.id !== targetTrip.id) return trip;
          const exists = trip.savedPlaceIds.includes(placeId);
          added = !exists;
          return {
            ...trip,
            savedPlaceIds: exists
              ? trip.savedPlaceIds.filter((id) => id !== placeId)
              : [...trip.savedPlaceIds, placeId],
          };
        }),
      }));
      showToast(
        added
          ? `Saved to ${city ? CITIES[city].name : "active"} shortlist`
          : "Removed from saved places"
      );
    },
    [trips.length, activeTrip, ensureTripForCity, searchQuery.destination, showToast]
  );

  const addPlaceToItinerary = useCallback(
    (place: DestinationPlace, dayNumber: number) => {
      const targetTrip = ensureTripForCity(place.city);
      const newItem: ItineraryItem = {
        id: `iti-${Date.now()}-${place.id}`,
        placeId: place.id,
        title: place.name,
        neighborhood: place.neighborhood,
        category: place.category,
        startTime:
          place.bestTimeOfDay === "Morning"
            ? "09:00"
            : place.bestTimeOfDay === "Evening"
              ? "17:00"
              : "13:00",
        durationMinutes: place.estimatedDurationMinutes,
        estimatedCostNpr: place.estimatedCostNpr,
        notes: place.costNote,
        coordinates: place.coordinates,
        image: place.image,
      };

      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) => {
          if (trip.id !== targetTrip.id) return trip;
          const hasDay = trip.itineraryDays.some(
            (d) => d.dayNumber === dayNumber
          );
          const updatedDays = hasDay
            ? trip.itineraryDays.map((d) =>
                d.dayNumber === dayNumber
                  ? { ...d, items: [...d.items, newItem] }
                  : d
              )
            : [
                ...trip.itineraryDays,
                {
                  dayNumber,
                  date: addDaysToIso(trip.startDate, dayNumber - 1),
                  title: `Day ${dayNumber} in ${CITIES[place.city].name}`,
                  items: [newItem],
                },
              ];
          const savedPlaceIds = trip.savedPlaceIds.includes(place.id)
            ? trip.savedPlaceIds
            : [...trip.savedPlaceIds, place.id];
          return { ...trip, itineraryDays: updatedDays, savedPlaceIds };
        }),
      }));
      showToast(`Added ${place.name} to Day ${dayNumber}`);
    },
    [ensureTripForCity, showToast]
  );

  const addCustomItineraryItem = useCallback(
    (
      dayNumber: number,
      input: {
        title: string;
        neighborhood: string;
        startTime: string;
        durationMinutes: number;
        estimatedCostNpr: number;
        notes: string;
      }
    ) => {
      const targetTrip =
        trips.length > 0
          ? activeTrip
          : ensureTripForCity(searchQuery.destination);
      const cityCoords = CITIES[targetTrip.destination].coordinates;
      const customItem: ItineraryItem = {
        id: `iti-custom-${Date.now()}`,
        title: input.title,
        neighborhood: input.neighborhood || CITIES[targetTrip.destination].name,
        category: "Custom activity",
        startTime: input.startTime || "11:00",
        durationMinutes: input.durationMinutes || 60,
        estimatedCostNpr: input.estimatedCostNpr || 0,
        notes: input.notes,
        coordinates: {
          lat: cityCoords.lat + 0.004 * dayNumber,
          lng: cityCoords.lng + 0.003 * dayNumber,
        },
      };
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) =>
          trip.id !== targetTrip.id
            ? trip
            : {
                ...trip,
                itineraryDays: trip.itineraryDays.map((d) =>
                  d.dayNumber === dayNumber
                    ? { ...d, items: [...d.items, customItem] }
                    : d
                ),
              }
        ),
      }));
      showToast(`Added "${input.title}" to Day ${dayNumber}`);
    },
    [trips.length, activeTrip, ensureTripForCity, searchQuery.destination, showToast]
  );

  const updateItineraryItem = useCallback(
    (dayNumber: number, itemId: string, patch: Partial<ItineraryItem>) => {
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) =>
          trip.id !== activeTrip.id
            ? trip
            : {
                ...trip,
                itineraryDays: trip.itineraryDays.map((d) =>
                  d.dayNumber === dayNumber
                    ? {
                        ...d,
                        items: d.items.map((it) =>
                          it.id === itemId ? { ...it, ...patch } : it
                        ),
                      }
                    : d
                ),
              }
        ),
      }));
    },
    [activeTrip.id]
  );

  const removeItineraryItem = useCallback(
    (dayNumber: number, itemId: string) => {
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) =>
          trip.id !== activeTrip.id
            ? trip
            : {
                ...trip,
                itineraryDays: trip.itineraryDays.map((d) =>
                  d.dayNumber === dayNumber
                    ? { ...d, items: d.items.filter((it) => it.id !== itemId) }
                    : d
                ),
              }
        ),
      }));
      showToast("Removed activity from itinerary");
    },
    [activeTrip.id, showToast]
  );

  const moveItineraryItem = useCallback(
    (dayNumber: number, itemId: string, direction: "up" | "down") => {
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) => {
          if (trip.id !== activeTrip.id) return trip;
          return {
            ...trip,
            itineraryDays: trip.itineraryDays.map((d) => {
              if (d.dayNumber !== dayNumber) return d;
              const idx = d.items.findIndex((it) => it.id === itemId);
              if (idx === -1) return d;
              const targetIdx = direction === "up" ? idx - 1 : idx + 1;
              if (targetIdx < 0 || targetIdx >= d.items.length) return d;
              const nextItems = [...d.items];
              const [moved] = nextItems.splice(idx, 1);
              nextItems.splice(targetIdx, 0, moved);
              return { ...d, items: nextItems };
            }),
          };
        }),
      }));
    },
    [activeTrip.id]
  );

  const reorderDayItems = useCallback(
    (dayNumber: number, fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) => {
          if (trip.id !== activeTrip.id) return trip;
          return {
            ...trip,
            itineraryDays: trip.itineraryDays.map((d) => {
              if (d.dayNumber !== dayNumber) return d;
              if (
                fromIndex < 0 ||
                toIndex < 0 ||
                fromIndex >= d.items.length ||
                toIndex >= d.items.length
              ) {
                return d;
              }
              const nextItems = [...d.items];
              const [moved] = nextItems.splice(fromIndex, 1);
              nextItems.splice(toIndex, 0, moved);
              return { ...d, items: nextItems };
            }),
          };
        }),
      }));
    },
    [activeTrip.id]
  );

  const moveItemBetweenDays = useCallback(
    (fromDay: number, toDay: number, itemId: string) => {
      if (fromDay === toDay) return;
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) => {
          if (trip.id !== activeTrip.id) return trip;
          const source = trip.itineraryDays.find(
            (d) => d.dayNumber === fromDay
          );
          const item = source?.items.find((it) => it.id === itemId);
          if (!item) return trip;
          return {
            ...trip,
            itineraryDays: trip.itineraryDays.map((d) => {
              if (d.dayNumber === fromDay) {
                return {
                  ...d,
                  items: d.items.filter((it) => it.id !== itemId),
                };
              }
              if (d.dayNumber === toDay) {
                return { ...d, items: [...d.items, item] };
              }
              return d;
            }),
          };
        }),
      }));
      showToast(`Moved stop to Day ${toDay}`);
    },
    [activeTrip.id, showToast]
  );

  const addItineraryDay = useCallback(() => {
    const targetTrip =
      trips.length > 0
        ? activeTrip
        : ensureTripForCity(searchQuery.destination);
    writeClientStore((prev) => ({
      ...prev,
      trips: prev.trips.map((trip) => {
        if (trip.id !== targetTrip.id) return trip;
        const nextNum = trip.itineraryDays.length + 1;
        return {
          ...trip,
          endDate: addDaysToIso(trip.startDate, nextNum),
          itineraryDays: [
            ...trip.itineraryDays,
            {
              dayNumber: nextNum,
              date: addDaysToIso(trip.startDate, nextNum - 1),
              title: `Day ${nextNum} in ${CITIES[trip.destination].name}`,
              items: [],
            },
          ],
        };
      }),
    }));
    showToast("Added another day to your itinerary");
  }, [trips.length, activeTrip, ensureTripForCity, searchQuery.destination, showToast]);

  const optimizeDayByProximity = useCallback(
    (dayNumber: number) => {
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) => {
          if (trip.id !== activeTrip.id) return trip;
          const anchor =
            trip.hotelBookings[0]?.coordinates ??
            CITIES[trip.destination].coordinates;
          return {
            ...trip,
            itineraryDays: trip.itineraryDays.map((d) =>
              d.dayNumber === dayNumber
                ? {
                    ...d,
                    items: sortItineraryItemsByProximity(d.items, anchor),
                  }
                : d
            ),
          };
        }),
      }));
      showToast(`Reordered Day ${dayNumber} by shortest road route`);
    },
    [activeTrip.id, showToast]
  );

  const applySmartItineraryPreset = useCallback(
    (preset: "cultural" | "relaxed" | "highlights") => {
      const targetTrip =
        trips.length > 0
          ? activeTrip
          : ensureTripForCity(searchQuery.destination);
      const places = getPlacesByCity(targetTrip.destination);
      if (places.length === 0) return;

      const filtered =
        preset === "cultural"
          ? places.filter((p) =>
              [
                "Historical places",
                "Cultural destinations",
                "Temples and religious sites",
                "Restaurants and cafes",
              ].includes(p.category)
            )
          : preset === "relaxed"
            ? places.filter((p) =>
                [
                  "Nature and scenic places",
                  "Restaurants and cafes",
                  "Local spots",
                ].includes(p.category)
              )
            : places;

      const pool = filtered.length >= 3 ? filtered : places;

      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) => {
          if (trip.id !== targetTrip.id) return trip;
          const dayCount = Math.max(1, trip.itineraryDays.length);
          const perDay = preset === "relaxed" ? 2 : 3;
          const updatedDays: ItineraryDay[] = trip.itineraryDays.map(
            (day, dayIdx) => {
              const slice = pool.slice(
                (dayIdx * perDay) % pool.length,
                ((dayIdx * perDay) % pool.length) + perDay
              );
              const chosen =
                slice.length > 0
                  ? slice
                  : pool.slice(0, Math.min(2, pool.length));
              const items: ItineraryItem[] = chosen.map((place, idx) => ({
                id: `iti-preset-${Date.now()}-${day.dayNumber}-${idx}`,
                placeId: place.id,
                title: place.name,
                neighborhood: place.neighborhood,
                category: place.category,
                startTime:
                  idx === 0 ? "09:00" : idx === 1 ? "13:00" : "16:30",
                durationMinutes: place.estimatedDurationMinutes,
                estimatedCostNpr: place.estimatedCostNpr,
                notes: place.costNote,
                coordinates: place.coordinates,
                image: place.image,
              }));
              return {
                ...day,
                title:
                  dayIdx < dayCount
                    ? `Day ${day.dayNumber}: ${CITIES[trip.destination].name} (${preset})`
                    : day.title,
                items,
              };
            }
          );
          return { ...trip, itineraryDays: updatedDays };
        }),
      }));
      showToast(`Populated ${preset} itinerary template`);
    },
    [trips.length, activeTrip, ensureTripForCity, searchQuery.destination, showToast]
  );

  const resetDemoData = useCallback(() => {
    writeClientStore((prev) => ({
      trips: [],
      activeTripId: "",
      searchQuery: DEFAULT_SEARCH,
      theme: prev.theme,
    }));
    showToast("Cleared all saved trips");
  }, [showToast]);

  const value = useMemo<TripContextValue>(
    () => ({
      searchQuery,
      updateSearchQuery,
      trips,
      activeTrip,
      activeTripId,
      setActiveTripId,
      createNewTrip,
      ensureTripForCity,
      addBusBooking,
      addFlightBooking,
      addHotelBooking,
      addHelicopterBooking,
      addVehicleBooking,
      toggleSavedPlace,
      addPlaceToItinerary,
      addCustomItineraryItem,
      updateItineraryItem,
      removeItineraryItem,
      moveItineraryItem,
      reorderDayItems,
      moveItemBetweenDays,
      addItineraryDay,
      optimizeDayByProximity,
      applySmartItineraryPreset,
      resetDemoData,
      theme,
      toggleTheme,
      toastMessage,
      showToast,
    }),
    [
      searchQuery,
      updateSearchQuery,
      trips,
      activeTrip,
      activeTripId,
      setActiveTripId,
      createNewTrip,
      ensureTripForCity,
      addBusBooking,
      addFlightBooking,
      addHotelBooking,
      addHelicopterBooking,
      addVehicleBooking,
      toggleSavedPlace,
      addPlaceToItinerary,
      addCustomItineraryItem,
      updateItineraryItem,
      removeItineraryItem,
      moveItineraryItem,
      reorderDayItems,
      moveItemBetweenDays,
      addItineraryDay,
      optimizeDayByProximity,
      applySmartItineraryPreset,
      resetDemoData,
      theme,
      toggleTheme,
      toastMessage,
      showToast,
    ]
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip(): TripContextValue {
  const ctx = useContext(TripContext);
  if (!ctx) {
    throw new Error("useTrip must be used inside TripProvider");
  }
  return ctx;
}
