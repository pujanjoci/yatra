"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowsLeftRight } from "@phosphor-icons/react";
import { CITY_LIST } from "@/lib/data/cities";
import type { CityId } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import { Button } from "@/components/ui/primitives";

type SearchMode = "bus" | "flight" | "hotel";

const controlClass =
  "w-full h-12 px-3.5 rounded-lg border border-line-strong bg-surface text-sm text-ink transition-colors hover:border-brand/60 focus:border-brand focus:outline-none";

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

  const tabs: { id: SearchMode; label: string }[] = [
    { id: "bus", label: "Bus" },
    { id: "flight", label: "Flight" },
    { id: "hotel", label: "Hotel" },
  ];

  return (
    <div className="rounded-xl border border-line bg-surface p-4 sm:p-6 shadow-overlay">
      {/* Clean Segmented Mode Bar */}
      <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-line">
        <div
          role="tablist"
          aria-label="Booking type"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-elevated"
        >
          {tabs.map((tab) => {
            const selected = mode === tab.id;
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
                className={`min-h-[38px] px-4 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                  selected
                    ? "bg-surface text-ink font-semibold border border-line"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                {tab.label}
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
            <span>Swap cities</span>
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {mode !== "hotel" ? (
          <div className="grid grid-cols-2 lg:grid-cols-[1fr_auto_1fr_165px_145px_auto] gap-3 items-end">
            {/* Origin */}
            <div className="col-span-2 sm:col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-origin"
                className="text-xs font-medium text-ink-secondary"
              >
                From
              </label>
              <select
                id="search-origin"
                value={searchQuery.origin}
                onChange={(e) => {
                  setErrorMsg(null);
                  updateSearchQuery({ origin: e.target.value as CityId });
                }}
                className={controlClass}
              >
                {CITY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Swap Button Centered Between From & To */}
            <button
              type="button"
              onClick={handleSwapCities}
              aria-label="Swap origin and destination"
              className="hidden lg:flex h-12 w-11 rounded-lg border border-line-strong bg-surface hover:bg-elevated items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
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
              <select
                id="search-destination"
                value={searchQuery.destination}
                onChange={(e) => {
                  setErrorMsg(null);
                  updateSearchQuery({ destination: e.target.value as CityId });
                }}
                className={controlClass}
              >
                {CITY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Departure Date */}
            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-departure"
                className="text-xs font-medium text-ink-secondary"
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
                className={`${controlClass} font-mono text-xs sm:text-sm`}
              />
            </div>

            {/* Travelers */}
            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-travelers"
                className="text-xs font-medium text-ink-secondary"
              >
                Travelers
              </label>
              <select
                id="search-travelers"
                value={searchQuery.travelers}
                onChange={(e) =>
                  updateSearchQuery({ travelers: Number(e.target.value) })
                }
                className={controlClass}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "traveler" : "travelers"}
                  </option>
                ))}
              </select>
            </div>

            {/* Submit */}
            <div className="col-span-2 lg:col-span-1">
              <Button type="submit" size="lg" fullWidth className="lg:px-6">
                {mode === "bus" ? "Search buses" : "Search flights"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-[1.4fr_160px_160px_140px_auto] gap-3 items-end">
            {/* Hotel Destination */}
            <div className="col-span-2 lg:col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-hotel-city"
                className="text-xs font-medium text-ink-secondary"
              >
                Destination
              </label>
              <select
                id="search-hotel-city"
                value={searchQuery.destination}
                onChange={(e) =>
                  updateSearchQuery({ destination: e.target.value as CityId })
                }
                className={controlClass}
              >
                {CITY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Check-in */}
            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-checkin"
                className="text-xs font-medium text-ink-secondary"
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
                className={`${controlClass} font-mono text-xs sm:text-sm`}
              />
            </div>

            {/* Check-out */}
            <div className="col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-checkout"
                className="text-xs font-medium text-ink-secondary"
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
                className={`${controlClass} font-mono text-xs sm:text-sm`}
              />
            </div>

            {/* Guests */}
            <div className="col-span-2 sm:col-span-1 flex flex-col gap-1.5">
              <label
                htmlFor="search-guests"
                className="text-xs font-medium text-ink-secondary"
              >
                Guests
              </label>
              <select
                id="search-guests"
                value={searchQuery.travelers}
                onChange={(e) =>
                  updateSearchQuery({ travelers: Number(e.target.value) })
                }
                className={controlClass}
              >
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "guest" : "guests"}
                  </option>
                ))}
              </select>
            </div>

            {/* Submit */}
            <div className="col-span-2 sm:col-span-1">
              <Button type="submit" size="lg" fullWidth className="lg:px-6">
                Search hotels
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
