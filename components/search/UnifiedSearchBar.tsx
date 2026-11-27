"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AirplaneTilt,
  ArrowsLeftRight,
  Bed,
  Bus,
  CalendarBlank,
  MagnifyingGlass,
  MapPin,
  NavigationArrow,
  Users,
} from "@phosphor-icons/react";
import { CITY_LIST } from "@/lib/data/cities";
import type { CityId } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import { Button } from "@/components/ui/primitives";

type SearchMode = "bus" | "flight" | "hotel";

const iconControlClass =
  "w-full h-12 pl-9 pr-3 rounded-lg border border-line-strong bg-surface text-sm text-ink transition-colors hover:border-brand/60 focus:border-brand focus:outline-none";

export function UnifiedSearchBar({
  defaultMode = "bus",
}: {
  defaultMode?: SearchMode;
}) {
  const router = useRouter();
  const { searchQuery, updateSearchQuery, ensureTripForCity } = useTrip();
  const [mode, setMode] = useState<SearchMode>(defaultMode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSwapCities = () => {
    setErrorMsg(null);
    updateSearchQuery({
      origin: searchQuery.destination,
      destination: searchQuery.origin,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      (mode === "bus" || mode === "flight") &&
      searchQuery.origin === searchQuery.destination
    ) {
      setErrorMsg("Choose different origin and destination cities.");
      return;
    }
    setErrorMsg(null);
    ensureTripForCity(searchQuery.destination);

    if (mode === "hotel") {
      router.push(
        `/hotels?city=${searchQuery.destination}&checkIn=${searchQuery.departureDate}&checkOut=${searchQuery.returnDate}&guests=${searchQuery.travelers}`
      );
      return;
    }

    const params = new URLSearchParams({
      origin: searchQuery.origin,
      destination: searchQuery.destination,
      date: searchQuery.departureDate,
      returnDate: searchQuery.returnDate,
      travelers: String(searchQuery.travelers),
      mode,
    });
    router.push(`/travel?${params.toString()}`);
  };

  const tabs: { id: SearchMode; label: string; icon: React.ElementType }[] = [
    { id: "bus", label: "Bus", icon: Bus },
    { id: "flight", label: "Flight", icon: AirplaneTilt },
    { id: "hotel", label: "Hotel", icon: Bed },
  ];

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-6 shadow-overlay">
      {/* Mode Selector Tabs with Icons */}
      <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-line">
        <div
          role="tablist"
          aria-label="Booking type"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-elevated"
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
                className={`min-h-[38px] px-4 rounded-md text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                  selected
                    ? "bg-surface text-ink font-semibold border border-line"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                <Icon
                  size={17}
                  weight={selected ? "duotone" : "regular"}
                  className={selected ? "text-brand" : ""}
                />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {mode !== "hotel" && (
          <button
            type="button"
            onClick={handleSwapCities}
            className="lg:hidden min-h-[38px] px-3 rounded-lg border border-line bg-surface hover:bg-elevated text-xs font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowsLeftRight size={14} />
            <span>Swap</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode !== "hotel" ? (
          <div className="grid grid-cols-2 lg:grid-cols-[1fr_auto_1fr_175px_155px_auto] gap-3 items-end">
            {/* Origin */}
            <div className="col-span-2 sm:col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-origin"
                className="text-xs font-medium text-ink-secondary"
              >
                From
              </label>
              <div className="relative">
                <NavigationArrow
                  size={15}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-brand pointer-events-none"
                />
                <select
                  id="search-origin"
                  value={searchQuery.origin}
                  onChange={(e) => {
                    setErrorMsg(null);
                    updateSearchQuery({ origin: e.target.value as CityId });
                  }}
                  className={iconControlClass}
                >
                  {CITY_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Desktop Swap */}
            <button
              type="button"
              onClick={handleSwapCities}
              aria-label="Swap origin and destination"
              className="hidden lg:flex h-12 w-11 rounded-lg border border-line-strong bg-surface hover:bg-elevated items-center justify-center text-ink-secondary hover:text-brand cursor-pointer"
            >
              <ArrowsLeftRight size={16} />
            </button>

            {/* Destination */}
            <div className="col-span-2 sm:col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-destination"
                className="text-xs font-medium text-ink-secondary"
              >
                To
              </label>
              <div className="relative">
                <MapPin
                  size={16}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-brand pointer-events-none"
                />
                <select
                  id="search-destination"
                  value={searchQuery.destination}
                  onChange={(e) => {
                    setErrorMsg(null);
                    updateSearchQuery({
                      destination: e.target.value as CityId,
                    });
                  }}
                  className={iconControlClass}
                >
                  {CITY_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Date */}
            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-departure"
                className="text-xs font-medium text-ink-secondary"
              >
                Departure
              </label>
              <div className="relative">
                <CalendarBlank
                  size={15}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                />
                <input
                  id="search-departure"
                  type="date"
                  value={searchQuery.departureDate}
                  onChange={(e) =>
                    updateSearchQuery({ departureDate: e.target.value })
                  }
                  className={`${iconControlClass} font-mono text-xs sm:text-sm`}
                />
              </div>
            </div>

            {/* Travelers */}
            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-travelers"
                className="text-xs font-medium text-ink-secondary"
              >
                Travelers
              </label>
              <div className="relative">
                <Users
                  size={15}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                />
                <select
                  id="search-travelers"
                  value={searchQuery.travelers}
                  onChange={(e) =>
                    updateSearchQuery({ travelers: Number(e.target.value) })
                  }
                  className={iconControlClass}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "traveler" : "travelers"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Submit */}
            <div className="col-span-2 lg:col-span-1">
              <Button type="submit" size="lg" fullWidth className="lg:px-6">
                <MagnifyingGlass size={17} weight="bold" />
                <span>
                  {mode === "bus" ? "Search buses" : "Search flights"}
                </span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-[1.4fr_170px_170px_150px_auto] gap-3 items-end">
            <div className="col-span-2 lg:col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-hotel-city"
                className="text-xs font-medium text-ink-secondary"
              >
                Destination
              </label>
              <div className="relative">
                <MapPin
                  size={16}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-brand pointer-events-none"
                />
                <select
                  id="search-hotel-city"
                  value={searchQuery.destination}
                  onChange={(e) =>
                    updateSearchQuery({
                      destination: e.target.value as CityId,
                    })
                  }
                  className={iconControlClass}
                >
                  {CITY_LIST.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-checkin"
                className="text-xs font-medium text-ink-secondary"
              >
                Check-in
              </label>
              <div className="relative">
                <CalendarBlank
                  size={15}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                />
                <input
                  id="search-checkin"
                  type="date"
                  value={searchQuery.departureDate}
                  onChange={(e) =>
                    updateSearchQuery({ departureDate: e.target.value })
                  }
                  className={`${iconControlClass} font-mono text-xs sm:text-sm`}
                />
              </div>
            </div>

            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-checkout"
                className="text-xs font-medium text-ink-secondary"
              >
                Check-out
              </label>
              <div className="relative">
                <CalendarBlank
                  size={15}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                />
                <input
                  id="search-checkout"
                  type="date"
                  value={searchQuery.returnDate}
                  min={searchQuery.departureDate}
                  onChange={(e) =>
                    updateSearchQuery({ returnDate: e.target.value })
                  }
                  className={`${iconControlClass} font-mono text-xs sm:text-sm`}
                />
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-guests"
                className="text-xs font-medium text-ink-secondary"
              >
                Guests
              </label>
              <div className="relative">
                <Users
                  size={15}
                  weight="duotone"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
                />
                <select
                  id="search-guests"
                  value={searchQuery.travelers}
                  onChange={(e) =>
                    updateSearchQuery({ travelers: Number(e.target.value) })
                  }
                  className={iconControlClass}
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "guest" : "guests"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <Button type="submit" size="lg" fullWidth className="lg:px-6">
                <MagnifyingGlass size={17} weight="bold" />
                <span>Search hotels</span>
              </Button>
            </div>
          </div>
        )}

        {errorMsg && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400"
          >
            {errorMsg}
          </p>
        )}
      </form>
    </div>
  );
}
