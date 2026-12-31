"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AirplaneInFlight,
  AirplaneTilt,
  ArrowsLeftRight,
  Bed,
  Bus,
  CalendarBlank,
  CarProfile,
  MagnifyingGlass,
  MapPin,
  Minus,
  Mountains,
  Plus,
  Users,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { getCityName, useCities } from "@/lib/api/cities";
import type { CityId, RentalDriveMode } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";

export type SearchMode =
  | "hotel"
  | "flight"
  | "rental"
  | "activity"
  | "bus"
  | "helicopter";

type ActivePanel = "where" | "when" | "who" | null;

function formatShortDate(iso: string): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function UnifiedSearchBar({
  defaultMode = "hotel",
  embedded = false,
  onSearchSubmit,
}: {
  defaultMode?: SearchMode;
  embedded?: boolean;
  onSearchSubmit?: () => void;
}) {
  const router = useRouter();
  const { searchQuery, updateSearchQuery, ensureTripForCity } = useTrip();
  const { data: citiesData } = useCities();
  const cityList = citiesData?.list ?? [];
  const citiesMap = citiesData?.cities;

  const [mode, setMode] = useState<SearchMode>(defaultMode);
  const [openPanel, setOpenPanel] = useState<ActivePanel>(null);
  const [hasPickedWhere, setHasPickedWhere] = useState(false);
  const [hasPickedDates, setHasPickedDates] = useState(false);
  const [rooms, setRooms] = useState(1);
  const [heliHub, setHeliHub] = useState<"all" | "kathmandu" | "pokhara">("all");
  const [heliCharterMode, setHeliCharterMode] = useState<"sharing" | "private">(
    "sharing"
  );
  const [rentalDriveMode, setRentalDriveMode] =
    useState<RentalDriveMode>("chauffeured");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openPanel) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenPanel(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenPanel(null);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openPanel]);

  const handleSwapCities = () => {
    setErrorMsg(null);
    setHasPickedWhere(true);
    updateSearchQuery({
      origin: searchQuery.destination,
      destination: searchQuery.origin,
    });
  };

  const adjustTravelers = (delta: number) => {
    const next = Math.max(1, Math.min(8, searchQuery.travelers + delta));
    updateSearchQuery({ travelers: next });
  };

  const adjustRooms = (delta: number) => {
    setRooms((prev) => Math.max(1, Math.min(5, prev + delta)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setOpenPanel(null);

    if (mode === "helicopter") {
      const params = new URLSearchParams({
        date: searchQuery.departureDate,
        mode: heliCharterMode,
        passengers: String(searchQuery.travelers),
      });
      if (heliHub !== "all") {
        params.set("hub", heliHub);
        ensureTripForCity(heliHub);
      }
      router.push(`/helicopters?${params.toString()}`);
      onSearchSubmit?.();
      return;
    }

    if (mode === "activity") {
      const params = new URLSearchParams();
      if (hasPickedWhere) params.set("city", searchQuery.destination);
      if (hasPickedDates) params.set("date", searchQuery.departureDate);
      const qs = params.toString();
      router.push(qs ? `/explore?${qs}` : "/explore");
      onSearchSubmit?.();
      return;
    }

    if (mode === "rental") {
      ensureTripForCity(searchQuery.destination);
      const params = new URLSearchParams({
        city: searchQuery.destination,
        mode: rentalDriveMode,
        pickup: searchQuery.departureDate,
        returnDate: searchQuery.returnDate,
      });
      router.push(`/rentals?${params.toString()}`);
      onSearchSubmit?.();
      return;
    }

    if (mode === "hotel") {
      ensureTripForCity(searchQuery.destination);
      router.push(
        `/hotels?city=${searchQuery.destination}&checkIn=${searchQuery.departureDate}&checkOut=${searchQuery.returnDate}&guests=${searchQuery.travelers}&rooms=${rooms}`
      );
      onSearchSubmit?.();
      return;
    }

    if (searchQuery.origin === searchQuery.destination) {
      setErrorMsg("Choose different origin and destination cities.");
      setOpenPanel("where");
      return;
    }

    ensureTripForCity(searchQuery.destination);
    const params = new URLSearchParams({
      origin: searchQuery.origin,
      destination: searchQuery.destination,
      date: searchQuery.departureDate,
      returnDate: searchQuery.returnDate,
      travelers: String(searchQuery.travelers),
      mode,
    });
    router.push(`/travel?${params.toString()}`);
    onSearchSubmit?.();
  };

  const tabs: { id: SearchMode; label: string; icon: React.ElementType }[] = [
    { id: "hotel", label: "Hotels & Stays", icon: Bed },
    { id: "flight", label: "Flights", icon: AirplaneTilt },
    { id: "rental", label: "Vehicle Rentals", icon: CarProfile },
    { id: "activity", label: "Activities", icon: Mountains },
    { id: "bus", label: "Bus Tickets", icon: Bus },
    { id: "helicopter", label: "Helicopter Charters", icon: AirplaneInFlight },
  ];

  const whereSummary = (() => {
    if (mode === "helicopter") {
      if (heliHub === "kathmandu") return "From Kathmandu";
      if (heliHub === "pokhara") return "From Pokhara";
      return "Khumbu, Annapurna, Mustang";
    }
    if (mode === "bus" || mode === "flight") {
      return `${getCityName(citiesMap, searchQuery.origin)} to ${getCityName(
        citiesMap,
        searchQuery.destination
      )}`;
    }
    if (!hasPickedWhere && mode === "hotel") return "Search Nepal destinations";
    return getCityName(citiesMap, searchQuery.destination);
  })();

  const whereMuted = !hasPickedWhere && mode === "hotel";

  const whenSummary = (() => {
    if (!hasPickedDates) return "Add dates";
    if (mode === "helicopter" || mode === "activity") {
      return formatShortDate(searchQuery.departureDate);
    }
    if (searchQuery.returnDate && searchQuery.returnDate !== searchQuery.departureDate) {
      return `${formatShortDate(searchQuery.departureDate)} – ${formatShortDate(
        searchQuery.returnDate
      )}`;
    }
    return formatShortDate(searchQuery.departureDate);
  })();

  const whoSummary = (() => {
    const count = searchQuery.travelers;
    if (mode === "hotel") {
      return `${count} ${count === 1 ? "adult" : "adults"}, ${rooms} ${
        rooms === 1 ? "room" : "rooms"
      }`;
    }
    if (mode === "helicopter") {
      return heliCharterMode === "private"
        ? `Private charter (up to 5)`
        : `${count} ${count === 1 ? "seat" : "seats"}, sharing`;
    }
    if (mode === "rental") {
      return rentalDriveMode === "chauffeured" ? "Chauffeured" : "Self-drive";
    }
    return `${count} ${count === 1 ? "traveler" : "travelers"}`;
  })();

  const singleDateMode = mode === "helicopter" || mode === "activity";

  return (
    <div
      ref={rootRef}
      className={
        embedded
          ? "space-y-4"
          : "border border-line bg-surface p-5 sm:p-6 shadow-float space-y-4"
      }
    >
      {/* Top Category Tabs — horizontal underline strip matching OG OnceNepal */}
      <div
        role="tablist"
        aria-label="Booking type"
        className="flex items-center gap-1 sm:gap-5 border-b border-line overflow-x-auto no-scrollbar"
      >
        {tabs.map((tab) => {
          const selected = mode === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => {
                setMode(tab.id);
                setErrorMsg(null);
              }}
              className={`relative pb-3 pt-1 px-1.5 sm:px-0.5 text-[13px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                selected
                  ? "text-ink font-semibold"
                  : "text-ink-secondary font-medium hover:text-ink"
              }`}
            >
              <Icon
                size={15}
                weight={selected ? "regular" : "light"}
                className={selected ? "text-ink" : "text-ink-secondary"}
              />
              <span>{tab.label}</span>
              {selected && (
                <motion.span
                  layoutId="search-tab-underline"
                  transition={{ type: "spring", stiffness: 460, damping: 38 }}
                  className="absolute inset-x-0 -bottom-[1px] h-[2px] bg-brand"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main 3-field Where / When / Who + Search Form */}
      <form onSubmit={handleSubmit} className="relative space-y-2.5">
        <div className="grid grid-cols-1 sm:grid-cols-[1.15fr_1fr_1fr_auto] border border-line-strong bg-surface divide-y sm:divide-y-0 sm:divide-x divide-line">
          {/* WHERE */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openPanel === "where"}
              onClick={() => setOpenPanel(openPanel === "where" ? null : "where")}
              className={`w-full h-full px-4 py-3 text-left transition-colors cursor-pointer hover:bg-elevated/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                openPanel === "where" ? "bg-elevated/60" : ""
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
                <MapPin size={13} className="text-ink-secondary" />
                <span>Where</span>
              </span>
              <span
                className={`mt-1 block truncate text-sm ${
                  whereMuted
                    ? "text-ink-secondary font-normal"
                    : "text-ink font-medium"
                }`}
              >
                {whereSummary}
              </span>
            </button>
          </div>

          {/* WHEN */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openPanel === "when"}
              onClick={() => setOpenPanel(openPanel === "when" ? null : "when")}
              className={`w-full h-full px-4 py-3 text-left transition-colors cursor-pointer hover:bg-elevated/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                openPanel === "when" ? "bg-elevated/60" : ""
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
                <CalendarBlank size={13} className="text-ink-secondary" />
                <span>When</span>
              </span>
              <span
                className={`mt-1 block truncate text-sm ${
                  hasPickedDates
                    ? "text-ink font-medium"
                    : "text-ink-secondary font-normal"
                }`}
              >
                {whenSummary}
              </span>
            </button>
          </div>

          {/* WHO */}
          <div className="relative">
            <button
              type="button"
              aria-expanded={openPanel === "who"}
              onClick={() => setOpenPanel(openPanel === "who" ? null : "who")}
              className={`w-full h-full px-4 py-3 text-left transition-colors cursor-pointer hover:bg-elevated/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                openPanel === "who" ? "bg-elevated/60" : ""
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs font-medium text-ink">
                <Users size={13} className="text-ink-secondary" />
                <span>Who</span>
              </span>
              <span className="mt-1 block truncate text-sm font-medium text-ink">
                {whoSummary}
              </span>
            </button>
          </div>

          {/* SEARCH BUTTON */}
          <div className="p-2 flex items-center justify-center">
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[46px] px-6 border border-ink/85 dark:border-ink/40 bg-brand hover:bg-brand-hover active:scale-[0.98] text-brand-fg text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[background-color,transform] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              <MagnifyingGlass size={15} weight="bold" />
              <span>Search</span>
            </button>
          </div>
        </div>

        {/* Interactive Popovers for Where / When / Who */}
        <AnimatePresence>
          {openPanel && (
            <motion.div
              key={openPanel}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.14, ease: [0.32, 0.72, 0, 1] }}
              className={`relative sm:absolute sm:top-[calc(100%+8px)] z-30 w-full border border-line-strong bg-surface p-4 shadow-float ${
                openPanel === "where"
                  ? "sm:left-0 sm:max-w-[380px]"
                  : openPanel === "when"
                    ? "sm:left-[28%] sm:max-w-[380px]"
                    : "sm:right-0 sm:max-w-[320px]"
              }`}
            >
              {openPanel === "where" && (
                <div className="space-y-3">
                  {mode === "helicopter" ? (
                    <div className="space-y-2">
                      <label
                        htmlFor="search-heli-hub"
                        className="block text-xs font-medium text-ink-secondary"
                      >
                        Departure hub / region
                      </label>
                      <select
                        id="search-heli-hub"
                        value={heliHub}
                        onChange={(e) => {
                          setHeliHub(
                            e.target.value as "all" | "kathmandu" | "pokhara"
                          );
                          setHasPickedWhere(true);
                        }}
                        className="w-full h-10 px-3 border border-line-strong bg-canvas text-sm text-ink focus:outline-none focus:border-brand cursor-pointer"
                      >
                        <option value="all">Khumbu, Annapurna, Mustang</option>
                        <option value="kathmandu">
                          From Kathmandu (Everest &amp; Langtang)
                        </option>
                        <option value="pokhara">
                          From Pokhara (Annapurna &amp; Mustang)
                        </option>
                      </select>
                    </div>
                  ) : mode === "bus" || mode === "flight" ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="search-origin"
                          className="block text-xs font-medium text-ink-secondary"
                        >
                          From
                        </label>
                        <select
                          id="search-origin"
                          value={searchQuery.origin}
                          onChange={(e) => {
                            setErrorMsg(null);
                            setHasPickedWhere(true);
                            updateSearchQuery({
                              origin: e.target.value as CityId,
                            });
                          }}
                          className="w-full h-10 px-3 border border-line-strong bg-canvas text-sm text-ink focus:outline-none focus:border-brand cursor-pointer"
                        >
                          {cityList.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex justify-center">
                        <button
                          type="button"
                          onClick={handleSwapCities}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-line bg-elevated hover:border-line-strong text-xs font-medium text-ink cursor-pointer"
                        >
                          <ArrowsLeftRight size={13} />
                          <span>Swap cities</span>
                        </button>
                      </div>
                      <div className="space-y-1.5">
                        <label
                          htmlFor="search-destination"
                          className="block text-xs font-medium text-ink-secondary"
                        >
                          To
                        </label>
                        <select
                          id="search-destination"
                          value={searchQuery.destination}
                          onChange={(e) => {
                            setErrorMsg(null);
                            setHasPickedWhere(true);
                            updateSearchQuery({
                              destination: e.target.value as CityId,
                            });
                          }}
                          className="w-full h-10 px-3 border border-line-strong bg-canvas text-sm text-ink focus:outline-none focus:border-brand cursor-pointer"
                        >
                          {cityList.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label
                        htmlFor="search-destination-single"
                        className="block text-xs font-medium text-ink-secondary"
                      >
                        Destination in Nepal
                      </label>
                      <select
                        id="search-destination-single"
                        value={searchQuery.destination}
                        onChange={(e) => {
                          setHasPickedWhere(true);
                          updateSearchQuery({
                            destination: e.target.value as CityId,
                          });
                        }}
                        className="w-full h-10 px-3 border border-line-strong bg-canvas text-sm text-ink focus:outline-none focus:border-brand cursor-pointer"
                      >
                        {cityList.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {cityList.slice(0, 6).map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setHasPickedWhere(true);
                              updateSearchQuery({
                                destination: c.id as CityId,
                              });
                              setOpenPanel(null);
                            }}
                            className={`px-2.5 py-1 border text-xs transition-colors cursor-pointer ${
                              searchQuery.destination === c.id && hasPickedWhere
                                ? "border-brand bg-brand-soft/60 text-ink font-medium"
                                : "border-line bg-canvas text-ink-secondary hover:text-ink hover:border-line-strong"
                            }`}
                          >
                            {c.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {openPanel === "when" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className={singleDateMode ? "sm:col-span-2 space-y-1.5" : "space-y-1.5"}>
                    <label
                      htmlFor="search-date-start"
                      className="block text-xs font-medium text-ink-secondary"
                    >
                      {mode === "hotel"
                        ? "Check-in"
                        : mode === "rental"
                          ? "Pickup date"
                          : mode === "helicopter"
                            ? "Flight date"
                            : "Departure"}
                    </label>
                    <input
                      id="search-date-start"
                      type="date"
                      value={searchQuery.departureDate}
                      onChange={(e) => {
                        setHasPickedDates(true);
                        updateSearchQuery({ departureDate: e.target.value });
                      }}
                      className="w-full h-10 px-3 border border-line-strong bg-canvas font-mono text-xs text-ink focus:outline-none focus:border-brand"
                    />
                  </div>
                  {!singleDateMode && (
                    <div className="space-y-1.5">
                      <label
                        htmlFor="search-date-end"
                        className="block text-xs font-medium text-ink-secondary"
                      >
                        {mode === "hotel" ? "Check-out" : "Return date"}
                      </label>
                      <input
                        id="search-date-end"
                        type="date"
                        min={searchQuery.departureDate}
                        value={searchQuery.returnDate}
                        onChange={(e) => {
                          setHasPickedDates(true);
                          updateSearchQuery({ returnDate: e.target.value });
                        }}
                        className="w-full h-10 px-3 border border-line-strong bg-canvas font-mono text-xs text-ink focus:outline-none focus:border-brand"
                      />
                    </div>
                  )}
                </div>
              )}

              {openPanel === "who" && (
                <div className="space-y-3">
                  {mode === "rental" ? (
                    <div className="space-y-2">
                      <label
                        htmlFor="search-rental-mode"
                        className="block text-xs font-medium text-ink-secondary"
                      >
                        Driver option
                      </label>
                      <select
                        id="search-rental-mode"
                        value={rentalDriveMode}
                        onChange={(e) =>
                          setRentalDriveMode(e.target.value as RentalDriveMode)
                        }
                        className="w-full h-10 px-3 border border-line-strong bg-canvas text-sm text-ink focus:outline-none focus:border-brand cursor-pointer"
                      >
                        <option value="chauffeured">Chauffeured</option>
                        <option value="self-drive">Self-drive</option>
                      </select>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {mode === "hotel" ? "Adults" : "Travelers"}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {mode === "helicopter"
                            ? "Up to 5 seats per helicopter"
                            : "Ages 12 and above"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => adjustTravelers(-1)}
                          disabled={searchQuery.travelers <= 1}
                          aria-label="Decrease travelers"
                          className="w-8 h-8 border border-line-strong bg-canvas hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink cursor-pointer"
                        >
                          <Minus size={12} weight="bold" />
                        </button>
                        <span className="w-5 text-center font-mono text-sm font-medium text-ink tabular-nums">
                          {searchQuery.travelers}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustTravelers(1)}
                          disabled={
                            searchQuery.travelers >= (mode === "helicopter" ? 5 : 8)
                          }
                          aria-label="Increase travelers"
                          className="w-8 h-8 border border-line-strong bg-canvas hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink cursor-pointer"
                        >
                          <Plus size={12} weight="bold" />
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === "hotel" && (
                    <div className="flex items-center justify-between gap-4 pt-3 border-t border-line">
                      <div>
                        <p className="text-sm font-medium text-ink">Rooms</p>
                        <p className="text-xs text-ink-secondary">
                          Standard or family suites
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => adjustRooms(-1)}
                          disabled={rooms <= 1}
                          aria-label="Decrease rooms"
                          className="w-8 h-8 border border-line-strong bg-canvas hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink cursor-pointer"
                        >
                          <Minus size={12} weight="bold" />
                        </button>
                        <span className="w-5 text-center font-mono text-sm font-medium text-ink tabular-nums">
                          {rooms}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustRooms(1)}
                          disabled={rooms >= 5}
                          aria-label="Increase rooms"
                          className="w-8 h-8 border border-line-strong bg-canvas hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink cursor-pointer"
                        >
                          <Plus size={12} weight="bold" />
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === "helicopter" && (
                    <div className="space-y-1.5 pt-3 border-t border-line">
                      <label
                        htmlFor="search-heli-class"
                        className="block text-xs font-medium text-ink-secondary"
                      >
                        Charter type
                      </label>
                      <select
                        id="search-heli-class"
                        value={heliCharterMode}
                        onChange={(e) =>
                          setHeliCharterMode(
                            e.target.value as "sharing" | "private"
                          )
                        }
                        className="w-full h-10 px-3 border border-line-strong bg-canvas text-sm text-ink focus:outline-none focus:border-brand cursor-pointer"
                      >
                        <option value="sharing">Seat-sharing charter</option>
                        <option value="private">
                          Private helicopter (up to 5)
                        </option>
                      </select>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-3 pt-2.5 border-t border-line flex justify-end">
                <button
                  type="button"
                  onClick={() => setOpenPanel(null)}
                  className="text-xs font-medium text-ink hover:text-brand cursor-pointer"
                >
                  Done
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {errorMsg && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400 px-0.5"
          >
            {errorMsg}
          </p>
        )}
      </form>
    </div>
  );
}
