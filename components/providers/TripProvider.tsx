"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type {
  BusBookingRecord,
  CityId,
  CityInfo,
  Coordinates,
  DestinationPlace,
  FlightBookingRecord,
  HelicopterBookingRecord,
  HotelBookingRecord,
  ItineraryDay,
  ItineraryItem,
  Trip,
  UnifiedSearchQuery,
  VehicleRentalBookingRecord,
} from "@/types";
import { getCityName, useCities } from "@/lib/api/cities";
import { fetchDestinations } from "@/lib/api/destinations";
import {
  clearTripsApi,
  createTripApi,
  fetchTrips,
  mergeGuestTripsApi,
  updateTripApi,
} from "@/lib/api/trips";
import { cancelBookingApi } from "@/lib/api/bookings";
import { sortItineraryItemsByProximity } from "@/lib/services/travelService";
import { useAuth } from "./AuthProvider";

const STORAGE_KEY_STATE = "yatra_store_v3";
const THEME_OVERRIDE_KEY = "oncenepal_theme_override";

const DEFAULT_CITY_COORDS: Record<CityId, Coordinates> = {
  kathmandu: { lat: 27.7172, lng: 85.324 },
  pokhara: { lat: 28.2096, lng: 83.9856 },
  chitwan: { lat: 27.5784, lng: 84.4962 },
  lumbini: { lat: 27.4698, lng: 83.2757 },
  nagarkot: { lat: 27.7152, lng: 85.5208 },
  mustang: { lat: 28.7844, lng: 83.7294 },
};

const DEFAULT_CITY_COVER: Record<CityId, string> = {
  kathmandu: "/images/city-kathmandu.jpg",
  pokhara: "/images/city-pokhara.jpg",
  chitwan: "/images/city-chitwan.jpg",
  lumbini: "/images/city-lumbini.jpg",
  nagarkot: "/images/city-nagarkot.jpg",
  mustang: "/images/city-mustang.jpg",
};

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
  coverImage: DEFAULT_CITY_COVER.kathmandu,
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
    try {
      window.localStorage.removeItem(THEME_OVERRIDE_KEY);
    } catch {
      // Ignore storage access errors
    }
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
  syncServerTrip: (trip: Trip | null) => void;
  cancelBooking: (bookingId: string) => Promise<void>;
  addBusBooking: (
    booking: BusBookingRecord,
    targetTripId?: string,
    serverTrip?: Trip | null
  ) => void;
  addFlightBooking: (
    booking: FlightBookingRecord,
    targetTripId?: string,
    serverTrip?: Trip | null
  ) => void;
  addHotelBooking: (
    booking: HotelBookingRecord,
    targetTripId?: string,
    serverTrip?: Trip | null
  ) => void;
  addHelicopterBooking: (
    booking: HelicopterBookingRecord,
    targetTripId?: string,
    serverTrip?: Trip | null
  ) => void;
  addVehicleBooking: (
    booking: VehicleRentalBookingRecord,
    targetTripId?: string,
    serverTrip?: Trip | null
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
  const { user, isHydrated: isAuthHydrated } = useAuth();
  const { data: citiesData } = useCities();
  const citiesMap: Record<CityId, CityInfo> | undefined = citiesData?.cities;

  const store = useSyncExternalStore(
    subscribeStore,
    readClientStore,
    getServerStore
  );
  const { activeTripId: localActiveTripId, searchQuery, theme } = store;

  const [serverTrips, setServerTrips] = useState<Trip[]>([]);
  const [serverActiveTripId, setServerActiveTripId] = useState<string>("");
  const lastSyncedUserIdRef = useRef<string | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync trips from API when user authenticates (and merge any guest localStorage trips)
  useEffect(() => {
    if (!isAuthHydrated) return;

    if (!user) {
      if (lastSyncedUserIdRef.current !== null) {
        lastSyncedUserIdRef.current = null;
        Promise.resolve().then(() => {
          setServerTrips([]);
          setServerActiveTripId("");
        });
      }
      return;
    }

    if (lastSyncedUserIdRef.current === user.id) return;
    lastSyncedUserIdRef.current = user.id;

    let cancelled = false;
    const guestTrips = readClientStore().trips;

    const load = async () => {
      try {
        const synced =
          guestTrips.length > 0
            ? await mergeGuestTripsApi(guestTrips)
            : await fetchTrips();
        if (cancelled) return;
        if (guestTrips.length > 0) {
          writeClientStore((prev) => ({
            ...prev,
            trips: [],
            activeTripId: "",
          }));
        }
        setServerTrips(synced);
        setServerActiveTripId((prev) =>
          synced.some((t) => t.id === prev) ? prev : (synced[0]?.id ?? "")
        );
      } catch {
        // Ignore transient fetch errors
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [user, isAuthHydrated]);

  const trips = user ? serverTrips : store.trips;
  const activeTripId = user ? serverActiveTripId : localActiveTripId;

  // Synchronize React theme state out to DOM documentElement class & color-scheme
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const cityCover = useCallback(
    (cityId: CityId) =>
      citiesMap?.[cityId]?.heroImage ?? DEFAULT_CITY_COVER[cityId],
    [citiesMap]
  );

  const cityCoords = useCallback(
    (cityId: CityId) =>
      citiesMap?.[cityId]?.coordinates ?? DEFAULT_CITY_COORDS[cityId],
    [citiesMap]
  );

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
    return (
      trips.find((t) => t.id === activeTripId) ?? trips[0] ?? EMPTY_DRAFT_TRIP
    );
  }, [trips, activeTripId]);

  const setActiveTripId = useCallback(
    (id: string) => {
      if (user) {
        setServerActiveTripId(id);
      } else {
        writeClientStore((prev) => ({ ...prev, activeTripId: id }));
      }
    },
    [user]
  );

  const syncServerTrip = useCallback(
    (trip: Trip | null) => {
      if (!user || !trip) return;
      setServerTrips((prev) => {
        const exists = prev.some((t) => t.id === trip.id);
        return exists
          ? prev.map((t) => (t.id === trip.id ? trip : t))
          : [trip, ...prev];
      });
      setServerActiveTripId(trip.id);
    },
    [user]
  );

  const persistServerTripUpdate = useCallback(
    (tripId: string, updater: (trip: Trip) => Trip) => {
      setServerTrips((prev) => {
        const target = prev.find((t) => t.id === tripId);
        if (!target) return prev;
        const nextTrip = updater(target);
        void updateTripApi(tripId, nextTrip).catch(() => undefined);
        return prev.map((t) => (t.id === tripId ? nextTrip : t));
      });
    },
    []
  );

  const createNewTrip = useCallback(
    (input: CreateTripInput): Trip => {
      const cityLabel = getCityName(citiesMap, input.destination);
      const dayCount = computeDayCount(input.startDate, input.endDate);
      const days: ItineraryDay[] = Array.from({ length: dayCount }, (_, i) => ({
        dayNumber: i + 1,
        date: addDaysToIso(input.startDate, i),
        title: `Day ${i + 1} in ${cityLabel}`,
        items: [],
      }));

      const newTrip: Trip = {
        id: `trip-${Date.now()}`,
        title: input.title?.trim() || `${cityLabel} ${dayCount}-Day Plan`,
        origin: input.origin,
        destination: input.destination,
        startDate: input.startDate,
        endDate: input.endDate,
        travelers: input.travelers,
        status: "upcoming",
        coverImage: cityCover(input.destination),
        busBookings: [],
        flightBookings: [],
        hotelBookings: [],
        helicopterBookings: [],
        vehicleBookings: [],
        savedPlaceIds: [],
        itineraryDays: days,
      };

      if (user) {
        setServerTrips((prev) => [newTrip, ...prev]);
        setServerActiveTripId(newTrip.id);
        void createTripApi(input)
          .then((created) => {
            setServerTrips((prev) =>
              prev.map((t) => (t.id === newTrip.id ? created : t))
            );
            setServerActiveTripId((curr) =>
              curr === newTrip.id ? created.id : curr
            );
          })
          .catch(() => undefined);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: [newTrip, ...prev.trips],
          activeTripId: newTrip.id,
        }));
      }

      showToast(`Created active trip: ${newTrip.title}`);
      return newTrip;
    },
    [citiesMap, cityCover, showToast, user]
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
        setActiveTripId(matchingUpcoming.id);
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
    [activeTrip, trips, searchQuery, createNewTrip, setActiveTripId]
  );

  const cancelBooking = useCallback(
    async (bookingId: string) => {
      await cancelBookingApi(bookingId);
      if (user) {
        const refreshed = await fetchTrips();
        setServerTrips(refreshed);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) => ({
            ...trip,
            busBookings: trip.busBookings.filter((b) => b.id !== bookingId),
            flightBookings: trip.flightBookings.filter(
              (f) => f.id !== bookingId
            ),
            hotelBookings: trip.hotelBookings.filter((h) => h.id !== bookingId),
            helicopterBookings: (trip.helicopterBookings ?? []).filter(
              (hl) => hl.id !== bookingId
            ),
            vehicleBookings: (trip.vehicleBookings ?? []).filter(
              (vh) => vh.id !== bookingId
            ),
          })),
        }));
      }
      showToast("Booking cancelled");
    },
    [user, showToast]
  );

  const addBusBooking = useCallback(
    (
      booking: BusBookingRecord,
      targetTripId?: string,
      serverTrip?: Trip | null
    ) => {
      if (user) {
        if (serverTrip) {
          syncServerTrip(serverTrip);
        }
        showToast(`Bus ticket ${booking.pnr} added to your trip`);
        return;
      }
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
        const cityLabel = getCityName(citiesMap, destCity);
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityLabel} Getaway`,
          origin: booking.schedule.origin,
          destination: destCity,
          startDate: booking.travelDate,
          endDate: addDaysToIso(booking.travelDate, 3),
          travelers: booking.passengerCount,
          status: "upcoming",
          coverImage: cityCover(destCity),
          busBookings: [booking],
          flightBookings: [],
          hotelBookings: [],
          savedPlaceIds: [],
          itineraryDays: [1, 2, 3].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.travelDate, d - 1),
            title: `Day ${d} in ${cityLabel}`,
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
    [user, syncServerTrip, citiesMap, cityCover, showToast]
  );

  const addFlightBooking = useCallback(
    (
      booking: FlightBookingRecord,
      targetTripId?: string,
      serverTrip?: Trip | null
    ) => {
      if (user) {
        if (serverTrip) {
          syncServerTrip(serverTrip);
        }
        showToast(`Flight booking ${booking.pnr} saved to your trip`);
        return;
      }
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
        const cityLabel = getCityName(citiesMap, destCity);
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityLabel} Trip`,
          origin: booking.outboundFlight.origin,
          destination: destCity,
          startDate: booking.departureDate,
          endDate:
            booking.returnDate || addDaysToIso(booking.departureDate, 3),
          travelers: booking.passengers,
          status: "upcoming",
          coverImage: cityCover(destCity),
          busBookings: [],
          flightBookings: [booking],
          hotelBookings: [],
          savedPlaceIds: [],
          itineraryDays: [1, 2, 3].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.departureDate, d - 1),
            title: `Day ${d} in ${cityLabel}`,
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
    [user, syncServerTrip, citiesMap, cityCover, showToast]
  );

  const addHotelBooking = useCallback(
    (
      booking: HotelBookingRecord,
      targetTripId?: string,
      serverTrip?: Trip | null
    ) => {
      if (user) {
        if (serverTrip) {
          syncServerTrip(serverTrip);
        }
        showToast(
          `Reserved ${booking.hotelName} (${booking.confirmationCode})`
        );
        return;
      }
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
        const cityLabel = getCityName(citiesMap, destCity);
        const dayCount = Math.max(1, Math.min(7, booking.nights));
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityLabel} Stay & Plan`,
          origin: destCity === "kathmandu" ? "pokhara" : "kathmandu",
          destination: destCity,
          startDate: booking.checkInDate,
          endDate: booking.checkOutDate,
          travelers: booking.guests,
          status: "upcoming",
          coverImage: cityCover(destCity),
          busBookings: [],
          flightBookings: [],
          hotelBookings: [booking],
          savedPlaceIds: [],
          itineraryDays: Array.from({ length: dayCount }, (_, i) => ({
            dayNumber: i + 1,
            date: addDaysToIso(booking.checkInDate, i),
            title: `Day ${i + 1} in ${cityLabel}`,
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
    [user, syncServerTrip, citiesMap, cityCover, showToast]
  );

  const addHelicopterBooking = useCallback(
    (
      booking: HelicopterBookingRecord,
      targetTripId?: string,
      serverTrip?: Trip | null
    ) => {
      if (user) {
        if (serverTrip) {
          syncServerTrip(serverTrip);
        }
        showToast(
          `Helicopter charter ${booking.referenceCode} saved to your trip`
        );
        return;
      }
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
        const cityLabel = getCityName(citiesMap, destCity);
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityLabel} Air Charter`,
          origin: booking.departureCity,
          destination: destCity,
          startDate: booking.flightDate,
          endDate: addDaysToIso(booking.flightDate, 2),
          travelers: booking.passengers,
          status: "upcoming",
          coverImage: cityCover(destCity),
          busBookings: [],
          flightBookings: [],
          hotelBookings: [],
          helicopterBookings: [booking],
          vehicleBookings: [],
          savedPlaceIds: [],
          itineraryDays: [1, 2].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.flightDate, d - 1),
            title: `Day ${d} in ${cityLabel}`,
            items: [],
          })),
        };
        return {
          ...prev,
          activeTripId: newTrip.id,
          trips: [newTrip, ...prev.trips],
        };
      });
      showToast(
        `Helicopter charter ${booking.referenceCode} saved to your trip`
      );
    },
    [user, syncServerTrip, citiesMap, cityCover, showToast]
  );

  const addVehicleBooking = useCallback(
    (
      booking: VehicleRentalBookingRecord,
      targetTripId?: string,
      serverTrip?: Trip | null
    ) => {
      if (user) {
        if (serverTrip) {
          syncServerTrip(serverTrip);
        }
        showToast(
          `Vehicle ${booking.vehicleName} (${booking.referenceCode}) added`
        );
        return;
      }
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
        const cityLabel = getCityName(citiesMap, city);
        const newTrip: Trip = {
          id: `trip-${Date.now()}`,
          title: `${cityLabel} Overland`,
          origin: city,
          destination: city,
          startDate: booking.pickupDate,
          endDate: booking.returnDate,
          travelers: 2,
          status: "upcoming",
          coverImage: cityCover(city),
          busBookings: [],
          flightBookings: [],
          hotelBookings: [],
          helicopterBookings: [],
          vehicleBookings: [booking],
          savedPlaceIds: [],
          itineraryDays: [1, 2].map((d) => ({
            dayNumber: d,
            date: addDaysToIso(booking.pickupDate, d - 1),
            title: `Day ${d} in ${cityLabel}`,
            items: [],
          })),
        };
        return {
          ...prev,
          activeTripId: newTrip.id,
          trips: [newTrip, ...prev.trips],
        };
      });
      showToast(
        `Vehicle ${booking.vehicleName} (${booking.referenceCode}) added`
      );
    },
    [user, syncServerTrip, citiesMap, cityCover, showToast]
  );

  const toggleSavedPlace = useCallback(
    (placeId: string, city?: CityId) => {
      const targetTrip =
        trips.length > 0
          ? activeTrip
          : ensureTripForCity(city ?? searchQuery.destination);
      const exists = targetTrip.savedPlaceIds.includes(placeId);
      const nextSaved = exists
        ? targetTrip.savedPlaceIds.filter((id) => id !== placeId)
        : [...targetTrip.savedPlaceIds, placeId];

      if (user) {
        persistServerTripUpdate(targetTrip.id, (trip) => ({
          ...trip,
          savedPlaceIds: nextSaved,
        }));
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === targetTrip.id
              ? { ...trip, savedPlaceIds: nextSaved }
              : trip
          ),
        }));
      }

      showToast(
        !exists
          ? `Saved to ${city ? getCityName(citiesMap, city) : "active"} shortlist`
          : "Removed from saved places"
      );
    },
    [
      trips.length,
      activeTrip,
      ensureTripForCity,
      searchQuery.destination,
      user,
      persistServerTripUpdate,
      citiesMap,
      showToast,
    ]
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

      const apply = (trip: Trip): Trip => {
        const hasDay = trip.itineraryDays.some((d) => d.dayNumber === dayNumber);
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
                title: `Day ${dayNumber} in ${getCityName(citiesMap, place.city)}`,
                items: [newItem],
              },
            ];
        const savedPlaceIds = trip.savedPlaceIds.includes(place.id)
          ? trip.savedPlaceIds
          : [...trip.savedPlaceIds, place.id];
        return { ...trip, itineraryDays: updatedDays, savedPlaceIds };
      };

      if (user) {
        persistServerTripUpdate(targetTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === targetTrip.id ? apply(trip) : trip
          ),
        }));
      }
      showToast(`Added ${place.name} to Day ${dayNumber}`);
    },
    [ensureTripForCity, citiesMap, user, persistServerTripUpdate, showToast]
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
      const coords = cityCoords(targetTrip.destination);
      const customItem: ItineraryItem = {
        id: `iti-custom-${Date.now()}`,
        title: input.title,
        neighborhood:
          input.neighborhood || getCityName(citiesMap, targetTrip.destination),
        category: "Custom activity",
        startTime: input.startTime || "11:00",
        durationMinutes: input.durationMinutes || 60,
        estimatedCostNpr: input.estimatedCostNpr || 0,
        notes: input.notes,
        coordinates: {
          lat: coords.lat + 0.004 * dayNumber,
          lng: coords.lng + 0.003 * dayNumber,
        },
      };

      const apply = (trip: Trip): Trip => ({
        ...trip,
        itineraryDays: trip.itineraryDays.map((d) =>
          d.dayNumber === dayNumber
            ? { ...d, items: [...d.items, customItem] }
            : d
        ),
      });

      if (user) {
        persistServerTripUpdate(targetTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === targetTrip.id ? apply(trip) : trip
          ),
        }));
      }
      showToast(`Added "${input.title}" to Day ${dayNumber}`);
    },
    [
      trips.length,
      activeTrip,
      ensureTripForCity,
      searchQuery.destination,
      cityCoords,
      citiesMap,
      user,
      persistServerTripUpdate,
      showToast,
    ]
  );

  const updateItineraryItem = useCallback(
    (dayNumber: number, itemId: string, patch: Partial<ItineraryItem>) => {
      const apply = (trip: Trip): Trip => ({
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
      });
      if (user) {
        persistServerTripUpdate(activeTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === activeTrip.id ? apply(trip) : trip
          ),
        }));
      }
    },
    [activeTrip.id, user, persistServerTripUpdate]
  );

  const removeItineraryItem = useCallback(
    (dayNumber: number, itemId: string) => {
      const apply = (trip: Trip): Trip => ({
        ...trip,
        itineraryDays: trip.itineraryDays.map((d) =>
          d.dayNumber === dayNumber
            ? { ...d, items: d.items.filter((it) => it.id !== itemId) }
            : d
        ),
      });
      if (user) {
        persistServerTripUpdate(activeTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === activeTrip.id ? apply(trip) : trip
          ),
        }));
      }
      showToast("Removed activity from itinerary");
    },
    [activeTrip.id, user, persistServerTripUpdate, showToast]
  );

  const moveItineraryItem = useCallback(
    (dayNumber: number, itemId: string, direction: "up" | "down") => {
      const apply = (trip: Trip): Trip => ({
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
      });
      if (user) {
        persistServerTripUpdate(activeTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === activeTrip.id ? apply(trip) : trip
          ),
        }));
      }
    },
    [activeTrip.id, user, persistServerTripUpdate]
  );

  const reorderDayItems = useCallback(
    (dayNumber: number, fromIndex: number, toIndex: number) => {
      if (fromIndex === toIndex) return;
      const apply = (trip: Trip): Trip => ({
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
      });
      if (user) {
        persistServerTripUpdate(activeTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === activeTrip.id ? apply(trip) : trip
          ),
        }));
      }
    },
    [activeTrip.id, user, persistServerTripUpdate]
  );

  const moveItemBetweenDays = useCallback(
    (fromDay: number, toDay: number, itemId: string) => {
      if (fromDay === toDay) return;
      const apply = (trip: Trip): Trip => {
        const source = trip.itineraryDays.find((d) => d.dayNumber === fromDay);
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
      };
      if (user) {
        persistServerTripUpdate(activeTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === activeTrip.id ? apply(trip) : trip
          ),
        }));
      }
      showToast(`Moved stop to Day ${toDay}`);
    },
    [activeTrip.id, user, persistServerTripUpdate, showToast]
  );

  const addItineraryDay = useCallback(() => {
    const targetTrip =
      trips.length > 0
        ? activeTrip
        : ensureTripForCity(searchQuery.destination);
    const apply = (trip: Trip): Trip => {
      const nextNum = trip.itineraryDays.length + 1;
      return {
        ...trip,
        endDate: addDaysToIso(trip.startDate, nextNum),
        itineraryDays: [
          ...trip.itineraryDays,
          {
            dayNumber: nextNum,
            date: addDaysToIso(trip.startDate, nextNum - 1),
            title: `Day ${nextNum} in ${getCityName(citiesMap, trip.destination)}`,
            items: [],
          },
        ],
      };
    };
    if (user) {
      persistServerTripUpdate(targetTrip.id, apply);
    } else {
      writeClientStore((prev) => ({
        ...prev,
        trips: prev.trips.map((trip) =>
          trip.id === targetTrip.id ? apply(trip) : trip
        ),
      }));
    }
    showToast("Added another day to your itinerary");
  }, [
    trips.length,
    activeTrip,
    ensureTripForCity,
    searchQuery.destination,
    citiesMap,
    user,
    persistServerTripUpdate,
    showToast,
  ]);

  const optimizeDayByProximity = useCallback(
    (dayNumber: number) => {
      const apply = (trip: Trip): Trip => {
        const anchor =
          trip.hotelBookings[0]?.coordinates ?? cityCoords(trip.destination);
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
      };
      if (user) {
        persistServerTripUpdate(activeTrip.id, apply);
      } else {
        writeClientStore((prev) => ({
          ...prev,
          trips: prev.trips.map((trip) =>
            trip.id === activeTrip.id ? apply(trip) : trip
          ),
        }));
      }
      showToast(`Reordered Day ${dayNumber} by shortest road route`);
    },
    [activeTrip.id, cityCoords, user, persistServerTripUpdate, showToast]
  );

  const applySmartItineraryPreset = useCallback(
    (preset: "cultural" | "relaxed" | "highlights") => {
      const targetTrip =
        trips.length > 0
          ? activeTrip
          : ensureTripForCity(searchQuery.destination);

      void fetchDestinations({ city: targetTrip.destination })
        .then(({ places }) => {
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

          const apply = (trip: Trip): Trip => {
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
                      ? `Day ${day.dayNumber}: ${getCityName(citiesMap, trip.destination)} (${preset})`
                      : day.title,
                  items,
                };
              }
            );
            return { ...trip, itineraryDays: updatedDays };
          };

          if (user) {
            persistServerTripUpdate(targetTrip.id, apply);
          } else {
            writeClientStore((prev) => ({
              ...prev,
              trips: prev.trips.map((trip) =>
                trip.id === targetTrip.id ? apply(trip) : trip
              ),
            }));
          }
          showToast(`Populated ${preset} itinerary template`);
        })
        .catch(() => undefined);
    },
    [
      trips.length,
      activeTrip,
      ensureTripForCity,
      searchQuery.destination,
      citiesMap,
      user,
      persistServerTripUpdate,
      showToast,
    ]
  );

  const resetDemoData = useCallback(() => {
    if (user) {
      setServerTrips([]);
      setServerActiveTripId("");
      void clearTripsApi().catch(() => undefined);
    } else {
      writeClientStore((prev) => ({
        trips: [],
        activeTripId: "",
        searchQuery: DEFAULT_SEARCH,
        theme: prev.theme,
      }));
    }
    showToast("Cleared all saved trips");
  }, [user, showToast]);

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
      syncServerTrip,
      cancelBooking,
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
      syncServerTrip,
      cancelBooking,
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
