"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AirplaneInFlight,
  AirplaneTilt,
  ArrowRight,
  ArrowsLeftRight,
  Bed,
  Bus,
  CarProfile,
  Minus,
  Plus,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { useCities } from "@/lib/api/cities";
import type { CityId, RentalDriveMode } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";

export type SearchMode = "helicopter" | "bus" | "flight" | "hotel" | "rental";

export function UnifiedSearchBar({
  defaultMode = "bus",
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
  const [mode, setMode] = useState<SearchMode>(defaultMode);
  const [heliHub, setHeliHub] = useState<"all" | "kathmandu" | "pokhara">("all");
  const [heliCharterMode, setHeliCharterMode] = useState<"sharing" | "private">(
    "sharing"
  );
  const [rentalDriveMode, setRentalDriveMode] =
    useState<RentalDriveMode>("chauffeured");
  const [swapCount, setSwapCount] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSwapCities = () => {
    setErrorMsg(null);
    setSwapCount((c) => c + 1);
    updateSearchQuery({
      origin: searchQuery.destination,
      destination: searchQuery.origin,
    });
  };

  const adjustTravelers = (delta: number) => {
    const next = Math.max(1, Math.min(6, searchQuery.travelers + delta));
    updateSearchQuery({ travelers: next });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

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
        `/hotels?city=${searchQuery.destination}&checkIn=${searchQuery.departureDate}&checkOut=${searchQuery.returnDate}&guests=${searchQuery.travelers}`
      );
      onSearchSubmit?.();
      return;
    }

    if (searchQuery.origin === searchQuery.destination) {
      setErrorMsg("Choose different origin and destination cities.");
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
    { id: "helicopter", label: "Helicopter tours", icon: AirplaneInFlight },
    { id: "bus", label: "Bus & overland", icon: Bus },
    { id: "flight", label: "Flights", icon: AirplaneTilt },
    { id: "hotel", label: "Hotels & stays", icon: Bed },
    { id: "rental", label: "Vehicle rentals", icon: CarProfile },
  ];

  const ctaLabel =
    mode === "helicopter"
      ? "Explore"
      : mode === "rental"
        ? "Find vehicles"
        : mode === "hotel"
          ? "Find stays"
          : mode === "flight"
            ? "Search flights"
            : "Search buses";

  return (
    <div
      className={
        embedded
          ? "space-y-1"
          : "rounded-2xl border border-line bg-surface p-4 sm:p-6 shadow-float"
      }
    >
      {/* Booking Category Mode Tabs */}
      <div className="flex items-center justify-center pb-4">
        <div
          role="tablist"
          aria-label="Booking type"
          className="inline-flex items-center gap-1 p-1 rounded-none border border-line bg-elevated/85 overflow-x-auto no-scrollbar max-w-full"
        >
          <AnimatedBackground
            value={mode}
            onValueChange={(id) => {
              setMode(id as SearchMode);
              setErrorMsg(null);
            }}
            className="rounded-none bg-surface border border-line-strong shadow-2xs"
          >
            {tabs.map((tab) => {
              const selected = mode === tab.id;
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  data-id={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`min-h-[36px] px-3.5 rounded-none text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${selected
                    ? "text-ink font-semibold"
                    : "text-ink-secondary hover:text-ink"
                    }`}
                >
                  <Icon
                    size={15}
                    weight={selected ? "fill" : "regular"}
                    className={selected ? "text-terracotta" : ""}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </AnimatedBackground>
        </div>
      </div>

      {/* Segmented Inline Input Container */}
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="rounded-xl border border-line-strong bg-surface p-2 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mode === "bus" || mode === "flight" ? "transport" : mode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.32, 0.72, 0, 1] }}
            >
              {(mode === "bus" || mode === "flight") && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_155px_135px_auto] gap-2 lg:gap-0 items-center">
                  <div className="px-3 py-1.5 flex flex-col">
                    <label
                      htmlFor="search-origin"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Origin
                    </label>
                    <select
                      id="search-origin"
                      value={searchQuery.origin}
                      onChange={(e) => {
                        setErrorMsg(null);
                        updateSearchQuery({ origin: e.target.value as CityId });
                      }}
                      className="w-full h-7 bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
                    >
                      {cityList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="hidden lg:flex items-center px-1">
                    <button
                      type="button"
                      onClick={handleSwapCities}
                      aria-label="Swap origin and destination"
                      className="w-8 h-8 rounded-none border border-line bg-elevated/70 hover:bg-elevated hover:border-line-strong flex items-center justify-center text-ink-secondary hover:text-ink transition-colors cursor-pointer"
                    >
                      <motion.span
                        animate={{ rotate: swapCount * 180 }}
                        transition={{ type: "spring", stiffness: 360, damping: 24 }}
                        className="inline-flex items-center justify-center"
                      >
                        <ArrowsLeftRight size={13} />
                      </motion.span>
                    </button>
                  </div>

                  <div className="px-3 py-1.5 flex flex-col sm:border-l border-line">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="search-destination"
                        className="text-[11px] font-medium text-ink-secondary"
                      >
                        Destination
                      </label>
                      <button
                        type="button"
                        onClick={handleSwapCities}
                        className="lg:hidden text-[10px] font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1 cursor-pointer"
                      >
                        <ArrowsLeftRight size={11} />
                        <span>Swap</span>
                      </button>
                    </div>
                    <select
                      id="search-destination"
                      value={searchQuery.destination}
                      onChange={(e) => {
                        setErrorMsg(null);
                        updateSearchQuery({
                          destination: e.target.value as CityId,
                        });
                      }}
                      className="w-full h-7 bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
                    >
                      {cityList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="px-3 py-1.5 flex flex-col lg:border-l border-line">
                    <label
                      htmlFor="search-departure"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Departure
                    </label>
                    <input
                      id="search-departure"
                      type="date"
                      value={searchQuery.departureDate}
                      onChange={(e) =>
                        updateSearchQuery({ departureDate: e.target.value })
                      }
                      className="w-full h-7 bg-transparent font-mono text-xs sm:text-sm font-medium text-ink focus:outline-none"
                    />
                  </div>

                  <div className="px-3 py-1.5 flex flex-col sm:border-l border-line">
                    <span className="text-[11px] font-medium text-ink-secondary">
                      Travelers
                    </span>
                    <div className="h-7 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => adjustTravelers(-1)}
                        disabled={searchQuery.travelers <= 1}
                        aria-label="Decrease travelers"
                        className="w-6 h-6 rounded-none border border-line bg-elevated/60 hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink transition-colors cursor-pointer"
                      >
                        <Minus size={11} weight="bold" />
                      </button>
                      <span className="text-sm font-medium text-ink font-mono tabular-nums">
                        {searchQuery.travelers}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustTravelers(1)}
                        disabled={searchQuery.travelers >= 6}
                        aria-label="Increase travelers"
                        className="w-6 h-6 rounded-none border border-line bg-elevated/60 hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink transition-colors cursor-pointer"
                      >
                        <Plus size={11} weight="bold" />
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-1 lg:pl-2">
                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-5 rounded-none bg-brand hover:bg-brand-hover active:scale-[0.98] text-brand-fg text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[color,background-color,transform] duration-150 cursor-pointer"
                    >
                      <span>{ctaLabel}</span>
                      <ArrowRight size={14} weight="bold" />
                    </button>
                  </div>
                </div>
              )}

              {mode === "helicopter" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_165px_1fr_auto] gap-2 lg:gap-0 items-center">
                  <div className="px-3 py-1.5 flex flex-col">
                    <label
                      htmlFor="search-heli-hub"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Departure / Region
                    </label>
                    <select
                      id="search-heli-hub"
                      value={heliHub}
                      onChange={(e) =>
                        setHeliHub(
                          e.target.value as "all" | "kathmandu" | "pokhara"
                        )
                      }
                      className="w-full h-7 bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
                    >
                      <option value="all">Khumbu, Annapurna, Mustang</option>
                      <option value="kathmandu">From Kathmandu (Everest & Langtang)</option>
                      <option value="pokhara">From Pokhara (Annapurna & Mustang)</option>
                    </select>
                  </div>

                  <div className="px-3 py-1.5 flex flex-col sm:border-l border-line">
                    <label
                      htmlFor="search-heli-date"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Flight date
                    </label>
                    <input
                      id="search-heli-date"
                      type="date"
                      value={searchQuery.departureDate}
                      onChange={(e) =>
                        updateSearchQuery({ departureDate: e.target.value })
                      }
                      className="w-full h-7 bg-transparent font-mono text-xs sm:text-sm font-medium text-ink focus:outline-none"
                    />
                  </div>

                  <div className="px-3 py-1.5 flex flex-col lg:border-l border-line">
                    <label
                      htmlFor="search-heli-class"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Class & seating
                    </label>
                    <select
                      id="search-heli-class"
                      value={heliCharterMode}
                      onChange={(e) =>
                        setHeliCharterMode(e.target.value as "sharing" | "private")
                      }
                      className="w-full h-7 bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
                    >
                      <option value="sharing">Seat-sharing charter</option>
                      <option value="private">Private helicopter (up to 5)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-1 lg:pl-2">
                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-6 rounded-none bg-brand hover:bg-brand-hover active:scale-[0.98] text-brand-fg text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[color,background-color,transform] duration-150 cursor-pointer"
                    >
                      <span>{ctaLabel}</span>
                      <ArrowRight size={14} weight="bold" />
                    </button>
                  </div>
                </div>
              )}

              {mode === "hotel" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.3fr_155px_155px_130px_auto] gap-2 lg:gap-0 items-center">
                  <div className="px-3 py-1.5 flex flex-col">
                    <label
                      htmlFor="search-hotel-city"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Destination / Region
                    </label>
                    <select
                      id="search-hotel-city"
                      value={searchQuery.destination}
                      onChange={(e) =>
                        updateSearchQuery({
                          destination: e.target.value as CityId,
                        })
                      }
                      className="w-full h-7 bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
                    >
                      {cityList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="px-3 py-1.5 flex flex-col sm:border-l border-line">
                    <label
                      htmlFor="search-checkin"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Check-in
                    </label>
                    <input
                      id="search-checkin"
                      type="date"
                      value={searchQuery.departureDate}
                      onChange={(e) =>
                        updateSearchQuery({ departureDate: e.target.value })
                      }
                      className="w-full h-7 bg-transparent font-mono text-xs sm:text-sm font-medium text-ink focus:outline-none"
                    />
                  </div>

                  <div className="px-3 py-1.5 flex flex-col lg:border-l border-line">
                    <label
                      htmlFor="search-checkout"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Check-out
                    </label>
                    <input
                      id="search-checkout"
                      type="date"
                      value={searchQuery.returnDate}
                      min={searchQuery.departureDate}
                      onChange={(e) =>
                        updateSearchQuery({ returnDate: e.target.value })
                      }
                      className="w-full h-7 bg-transparent font-mono text-xs sm:text-sm font-medium text-ink focus:outline-none"
                    />
                  </div>

                  <div className="px-3 py-1.5 flex flex-col sm:border-l border-line">
                    <span className="text-[11px] font-medium text-ink-secondary">
                      Guests
                    </span>
                    <div className="h-7 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => adjustTravelers(-1)}
                        disabled={searchQuery.travelers <= 1}
                        aria-label="Decrease guests"
                        className="w-6 h-6 rounded-none border border-line bg-elevated/60 hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink transition-colors cursor-pointer"
                      >
                        <Minus size={11} weight="bold" />
                      </button>
                      <span className="text-sm font-medium text-ink font-mono tabular-nums">
                        {searchQuery.travelers}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustTravelers(1)}
                        disabled={searchQuery.travelers >= 6}
                        aria-label="Increase guests"
                        className="w-6 h-6 rounded-none border border-line bg-elevated/60 hover:border-brand disabled:opacity-35 flex items-center justify-center text-ink transition-colors cursor-pointer"
                      >
                        <Plus size={11} weight="bold" />
                      </button>
                    </div>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-1 lg:pl-2">
                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-5 rounded-none bg-brand hover:bg-brand-hover active:scale-[0.98] text-brand-fg text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[color,background-color,transform] duration-150 cursor-pointer"
                    >
                      <span>{ctaLabel}</span>
                      <ArrowRight size={14} weight="bold" />
                    </button>
                  </div>
                </div>
              )}

              {mode === "rental" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.2fr_155px_155px_150px_auto] gap-2 lg:gap-0 items-center">
                  <div className="px-3 py-1.5 flex flex-col">
                    <label
                      htmlFor="search-rental-city"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Pickup city
                    </label>
                    <select
                      id="search-rental-city"
                      value={searchQuery.destination}
                      onChange={(e) =>
                        updateSearchQuery({
                          destination: e.target.value as CityId,
                        })
                      }
                      className="w-full h-7 bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
                    >
                      {cityList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="px-3 py-1.5 flex flex-col sm:border-l border-line">
                    <label
                      htmlFor="search-rental-pickup"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Pickup date
                    </label>
                    <input
                      id="search-rental-pickup"
                      type="date"
                      value={searchQuery.departureDate}
                      onChange={(e) =>
                        updateSearchQuery({ departureDate: e.target.value })
                      }
                      className="w-full h-7 bg-transparent font-mono text-xs sm:text-sm font-medium text-ink focus:outline-none"
                    />
                  </div>

                  <div className="px-3 py-1.5 flex flex-col lg:border-l border-line">
                    <label
                      htmlFor="search-rental-return"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Return date
                    </label>
                    <input
                      id="search-rental-return"
                      type="date"
                      min={searchQuery.departureDate}
                      value={searchQuery.returnDate}
                      onChange={(e) =>
                        updateSearchQuery({ returnDate: e.target.value })
                      }
                      className="w-full h-7 bg-transparent font-mono text-xs sm:text-sm font-medium text-ink focus:outline-none"
                    />
                  </div>

                  <div className="px-3 py-1.5 flex flex-col sm:border-l border-line">
                    <label
                      htmlFor="search-rental-mode"
                      className="text-[11px] font-medium text-ink-secondary"
                    >
                      Driver option
                    </label>
                    <select
                      id="search-rental-mode"
                      value={rentalDriveMode}
                      onChange={(e) =>
                        setRentalDriveMode(e.target.value as RentalDriveMode)
                      }
                      className="w-full h-7 bg-transparent text-sm font-medium text-ink focus:outline-none cursor-pointer"
                    >
                      <option value="chauffeured">Chauffeured</option>
                      <option value="self-drive">Self-drive</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-1 lg:pl-2">
                    <button
                      type="submit"
                      className="w-full min-h-[48px] px-5 rounded-none bg-brand hover:bg-brand-hover active:scale-[0.98] text-brand-fg text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-[color,background-color,transform] duration-150 cursor-pointer"
                    >
                      <span>{ctaLabel}</span>
                      <ArrowRight size={14} weight="bold" />
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400 px-1"
          >
            {errorMsg}
          </p>
        )}
      </form>
    </div>
  );
}
