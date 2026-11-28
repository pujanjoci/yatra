"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AirplaneTilt,
  ArrowsLeftRight,
  Bus,
  CaretDown,
  Faders,
  Star,
  SuitcaseRolling,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { CITIES, CITY_LIST } from "@/lib/data/cities";
import { getBusesForRoute, getFlightsForRoute } from "@/lib/data/transport";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import type { BusSchedule, CityId, FlightOffer } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import { BusSeatSelectorModal } from "./BusSeatSelectorModal";
import { FlightBookingModal } from "./FlightBookingModal";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { DisclosureContent } from "@/components/motion-primitives/disclosure";
import {
  BottomSheetModal,
  Button,
  EmptyState,
  FilterChip,
  fieldInputClass,
} from "@/components/ui/primitives";

export function TravelBookingClient() {
  const urlParams = useSearchParams();
  const { searchQuery, updateSearchQuery } = useTrip();

  const urlKey = urlParams.toString();
  const [modeChoice, setModeChoice] = useState<{
    key: string;
    mode: "bus" | "flight";
  } | null>(null);

  const mode: "bus" | "flight" =
    modeChoice && modeChoice.key === urlKey
      ? modeChoice.mode
      : urlParams.get("mode") === "flight"
        ? "flight"
        : "bus";

  const setMode = (nextMode: "bus" | "flight") => {
    setModeChoice({ key: urlKey, mode: nextMode });
  };

  const urlOrigin = urlParams.get("origin") as CityId | null;
  const urlDest = urlParams.get("destination") as CityId | null;
  const urlDate = urlParams.get("date");

  const [routeEditedOnKey, setRouteEditedOnKey] = useState<string | null>(null);
  const useUrlDefaults = routeEditedOnKey !== urlKey;

  const effectiveOrigin: CityId =
    useUrlDefaults && urlOrigin && CITIES[urlOrigin]
      ? urlOrigin
      : searchQuery.origin;
  const effectiveDestination: CityId =
    useUrlDefaults && urlDest && CITIES[urlDest]
      ? urlDest
      : searchQuery.destination;
  const effectiveDate: string =
    useUrlDefaults && urlDate ? urlDate : searchQuery.departureDate;

  const [shiftFilter, setShiftFilter] = useState<"all" | "Morning" | "Night">(
    "all"
  );
  const [layoutFilter, setLayoutFilter] = useState<"all" | "2x1" | "2x2">(
    "all"
  );
  const [sortBy, setSortBy] = useState<"price" | "departure" | "rating">(
    "price"
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [activeBusModal, setActiveBusModal] = useState<BusSchedule | null>(
    null
  );
  const [activeFlightModal, setActiveFlightModal] =
    useState<FlightOffer | null>(null);
  const [expandedRouteId, setExpandedRouteId] = useState<string | null>(null);
  const [swapCount, setSwapCount] = useState(0);

  const rawBuses = useMemo(
    () => getBusesForRoute(effectiveOrigin, effectiveDestination),
    [effectiveOrigin, effectiveDestination]
  );

  const rawFlights = useMemo(
    () => getFlightsForRoute(effectiveOrigin, effectiveDestination),
    [effectiveOrigin, effectiveDestination]
  );

  const filteredBuses = useMemo(() => {
    return rawBuses
      .filter((b) => (shiftFilter === "all" ? true : b.shift === shiftFilter))
      .filter((b) =>
        layoutFilter === "all" ? true : b.layoutType === layoutFilter
      )
      .sort((a, b) => {
        if (sortBy === "price") return a.priceNpr - b.priceNpr;
        if (sortBy === "rating") return b.operatorRating - a.operatorRating;
        return a.departureTime.localeCompare(b.departureTime);
      });
  }, [rawBuses, shiftFilter, layoutFilter, sortBy]);

  const sortedFlights = useMemo(() => {
    return [...rawFlights].sort((a, b) => {
      if (sortBy === "price") return a.priceNpr - b.priceNpr;
      return a.departureTime.localeCompare(b.departureTime);
    });
  }, [rawFlights, sortBy]);

  const minBusPrice =
    rawBuses.length > 0 ? Math.min(...rawBuses.map((b) => b.priceNpr)) : null;
  const minFlightPrice =
    rawFlights.length > 0
      ? Math.min(...rawFlights.map((f) => f.priceNpr))
      : null;

  const activeFilterCount =
    (shiftFilter !== "all" ? 1 : 0) +
    (layoutFilter !== "all" ? 1 : 0) +
    (sortBy !== "price" ? 1 : 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink">
            {CITIES[effectiveOrigin].name} to{" "}
            {CITIES[effectiveDestination].name}
          </h1>
          <span className="font-mono text-xs text-ink-secondary">
            {effectiveDate} · {searchQuery.travelers}{" "}
            {searchQuery.travelers === 1 ? "traveler" : "travelers"}
          </span>
        </div>

        <div className="p-4 rounded-xl border border-line bg-surface grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4 flex flex-col gap-1.5">
            <label
              htmlFor="trv-origin"
              className="text-xs font-medium text-ink-secondary"
            >
              From
            </label>
            <div className="flex items-center gap-1.5">
              <select
                id="trv-origin"
                value={effectiveOrigin}
                onChange={(e) => {
                  setRouteEditedOnKey(urlKey);
                  updateSearchQuery({
                    origin: e.target.value as CityId,
                    destination: effectiveDestination,
                    departureDate: effectiveDate,
                  });
                }}
                className={fieldInputClass}
              >
                {CITY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setSwapCount((c) => c + 1);
                  setRouteEditedOnKey(urlKey);
                  updateSearchQuery({
                    origin: effectiveDestination,
                    destination: effectiveOrigin,
                    departureDate: effectiveDate,
                  });
                }}
                aria-label="Swap origin and destination"
                className="min-h-[44px] w-11 shrink-0 rounded-lg border border-line-strong bg-surface hover:bg-elevated flex items-center justify-center text-ink transition-colors cursor-pointer"
              >
                <motion.span
                  animate={{ rotate: swapCount * 180 }}
                  transition={{ type: "spring", stiffness: 360, damping: 24 }}
                  className="inline-flex items-center justify-center"
                >
                  <ArrowsLeftRight size={16} />
                </motion.span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-1.5">
            <label
              htmlFor="trv-dest"
              className="text-xs font-medium text-ink-secondary"
            >
              To
            </label>
            <select
              id="trv-dest"
              value={effectiveDestination}
              onChange={(e) => {
                setRouteEditedOnKey(urlKey);
                updateSearchQuery({
                  origin: effectiveOrigin,
                  destination: e.target.value as CityId,
                  departureDate: effectiveDate,
                });
              }}
              className={fieldInputClass}
            >
              {CITY_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-1.5">
            <label
              htmlFor="trv-date"
              className="text-xs font-medium text-ink-secondary"
            >
              Date
            </label>
            <input
              id="trv-date"
              type="date"
              value={effectiveDate}
              onChange={(e) => {
                setRouteEditedOnKey(urlKey);
                updateSearchQuery({
                  origin: effectiveOrigin,
                  destination: effectiveDestination,
                  departureDate: e.target.value,
                });
              }}
              className={`${fieldInputClass} font-mono`}
            />
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1.5">
            <label
              htmlFor="trv-pax"
              className="text-xs font-medium text-ink-secondary"
            >
              Travelers
            </label>
            <select
              id="trv-pax"
              value={searchQuery.travelers}
              onChange={(e) =>
                updateSearchQuery({ travelers: Number(e.target.value) })
              }
              className={fieldInputClass}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "traveler" : "travelers"}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Mode Tabs + Filter/Sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
        <div
          role="tablist"
          aria-label="Transport mode"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-elevated"
        >
          <AnimatedBackground
            value={mode}
            onValueChange={(id) => setMode(id as "bus" | "flight")}
            className="rounded-md bg-surface border border-line"
          >
            <button
              data-id="bus"
              type="button"
              role="tab"
              aria-selected={mode === "bus"}
              className={`min-h-[38px] px-3.5 rounded-md text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mode === "bus"
                  ? "text-ink font-semibold"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <Bus
                size={16}
                weight={mode === "bus" ? "duotone" : "regular"}
                className={mode === "bus" ? "text-brand" : ""}
              />
              <span>Buses ({rawBuses.length})</span>
              {minBusPrice && (
                <span className="hidden sm:inline text-ink-secondary font-normal">
                  {" "}
                  · from {formatNpr(minBusPrice)}
                </span>
              )}
            </button>
            <button
              data-id="flight"
              type="button"
              role="tab"
              aria-selected={mode === "flight"}
              className={`min-h-[38px] px-3.5 rounded-md text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                mode === "flight"
                  ? "text-ink font-semibold"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <AirplaneTilt
                size={16}
                weight={mode === "flight" ? "duotone" : "regular"}
                className={mode === "flight" ? "text-brand" : ""}
              />
              <span>Flights ({rawFlights.length})</span>
              {minFlightPrice && (
                <span className="hidden sm:inline text-ink-secondary font-normal">
                  {" "}
                  · from {formatNpr(minFlightPrice)}
                </span>
              )}
            </button>
          </AnimatedBackground>
        </div>

        <div className="md:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <Faders size={15} />
            <span>
              Filter & sort
              {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
            </span>
          </Button>
        </div>

        <div className="hidden md:flex flex-wrap items-center gap-2 text-xs">
          {mode === "bus" && (
            <>
              {(["all", "Morning", "Night"] as const).map((sh) => (
                <FilterChip
                  key={sh}
                  active={shiftFilter === sh}
                  onClick={() => setShiftFilter(sh)}
                >
                  {sh === "all" ? "Any time" : sh}
                </FilterChip>
              ))}
              {(["all", "2x1", "2x2"] as const).map((ly) => (
                <FilterChip
                  key={ly}
                  active={layoutFilter === ly}
                  onClick={() => setLayoutFilter(ly)}
                >
                  {ly === "all" ? "All seats" : `${ly} seats`}
                </FilterChip>
              ))}
            </>
          )}

          <label htmlFor="trv-sort" className="sr-only">
            Sort results
          </label>
          <select
            id="trv-sort"
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "price" | "departure" | "rating")
            }
            className="min-h-[40px] px-3 rounded-lg border border-line-strong bg-surface text-xs font-medium text-ink"
          >
            <option value="price">Sort: Price</option>
            <option value="departure">Sort: Departure</option>
            {mode === "bus" && <option value="rating">Sort: Rating</option>}
          </select>
        </div>
      </div>

      {/* Results with Visual Route Timeline Graphics & Smooth Mode Transition */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${mode}-${effectiveOrigin}-${effectiveDestination}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
        >
      {effectiveOrigin === effectiveDestination ? (
        <EmptyState
          title="Origin and destination are the same."
          description="Choose two different cities above to search."
        />
      ) : mode === "bus" ? (
        filteredBuses.length === 0 ? (
          <EmptyState
            title="No buses match these filters."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShiftFilter("all");
                  setLayoutFilter("all");
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="rounded-xl border border-line bg-surface divide-y divide-line">
            {filteredBuses.map((bus) => {
              const isExpanded = expandedRouteId === bus.id;
              return (
              <div key={bus.id} className="p-4 sm:p-5 space-y-0">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                {/* Visual Departure -> Coach Graphic -> Arrival */}
                <div className="lg:col-span-4 flex items-center gap-3">
                  <div>
                    <p className="font-mono text-lg font-semibold text-ink">
                      {bus.departureTime}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {CITIES[bus.origin].name}
                    </p>
                  </div>

                  <div className="flex flex-col items-center px-2 text-xs text-ink-muted flex-1 max-w-[125px]">
                    <span className="font-mono text-[11px]">
                      {formatDuration(bus.durationMinutes)}
                    </span>
                    <div className="w-full flex items-center gap-1 my-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-line-strong shrink-0" />
                      <span className="h-px bg-line-strong flex-1" />
                      <Bus
                        size={14}
                        weight="duotone"
                        className="text-brand shrink-0"
                      />
                      <span className="h-px bg-line-strong flex-1" />
                      <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                    </div>
                  </div>

                  <div>
                    <p className="font-mono text-lg font-semibold text-ink">
                      {bus.arrivalTime}
                    </p>
                    <p className="text-xs text-ink-muted">
                      {CITIES[bus.destination].name}
                    </p>
                  </div>
                </div>

                {/* Operator & Coach Details */}
                <div className="lg:col-span-5 space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-sm font-semibold text-ink">
                      {bus.operatorName}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-xs text-ink-secondary">
                      <Star
                        size={12}
                        weight="fill"
                        className="text-amber-500"
                      />
                      {bus.operatorRating}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary">
                    <span>
                      {bus.busType} ({bus.layoutType}) ·{" "}
                      {bus.amenities.slice(0, 3).join(", ")}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRouteId(isExpanded ? null : bus.id)
                      }
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 font-medium text-brand hover:underline cursor-pointer"
                    >
                      <span>{isExpanded ? "Hide details" : "Route details"}</span>
                      <CaretDown
                        size={12}
                        className={`transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {/* Price & Action */}
                <div className="lg:col-span-3 flex items-center lg:justify-end justify-between gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-line">
                  <div className="lg:text-right">
                    <span className="font-mono text-base font-semibold text-ink block">
                      {formatNpr(bus.priceNpr)}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {bus.availableSeats} seats left
                    </span>
                  </div>
                  <Button
                    type="button"
                    size="md"
                    onClick={() => setActiveBusModal(bus)}
                  >
                    Select seat
                  </Button>
                </div>
                </div>

                <DisclosureContent open={isExpanded}>
                  <div className="mt-4 pt-3.5 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="space-y-1">
                      <p className="font-mono uppercase tracking-wider text-[10px] text-ink-muted">
                        Boarding points
                      </p>
                      <ul className="space-y-0.5 text-ink-secondary">
                        {bus.boardingPoints.map((bp) => (
                          <li key={bp.name}>
                            <span className="font-mono text-ink">{bp.time}</span>{" "}
                            · {bp.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <p className="font-mono uppercase tracking-wider text-[10px] text-ink-muted">
                        Dropping points
                      </p>
                      <ul className="space-y-0.5 text-ink-secondary">
                        {bus.droppingPoints.map((dp) => (
                          <li key={dp.name}>
                            <span className="font-mono text-ink">{dp.time}</span>{" "}
                            · {dp.name}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <p className="font-mono uppercase tracking-wider text-[10px] text-ink-muted">
                        Amenities &amp; layout
                      </p>
                      <p className="text-ink-secondary leading-relaxed">
                        {bus.amenities.join(" · ")}
                      </p>
                    </div>
                  </div>
                </DisclosureContent>
              </div>
              );
            })}
          </div>
        )
      ) : sortedFlights.length === 0 ? (
        <EmptyState
          title={`No flights between ${CITIES[effectiveOrigin].name} and ${CITIES[effectiveDestination].name}.`}
          description={`${
            !CITIES[effectiveOrigin].hasAirport
              ? CITIES[effectiveOrigin].name
              : CITIES[effectiveDestination].name
          } does not have a commercial airport.`}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMode("bus")}
            >
              Show buses
            </Button>
          }
        />
      ) : (
        <div className="rounded-xl border border-line bg-surface divide-y divide-line">
          {sortedFlights.map((flt) => {
            const isExpanded = expandedRouteId === flt.id;
            return (
            <div key={flt.id} className="p-4 sm:p-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              {/* Visual Flight Arc Graphic */}
              <div className="lg:col-span-4 flex items-center gap-3">
                <div>
                  <p className="font-mono text-lg font-semibold text-ink">
                    {flt.departureTime}
                  </p>
                  <p className="font-mono text-xs text-ink-muted">
                    {flt.originAirport}
                  </p>
                </div>

                <div className="flex flex-col items-center px-2 text-xs text-ink-muted flex-1 max-w-[125px]">
                  <span className="font-mono text-[11px]">
                    {formatDuration(flt.durationMinutes)}
                  </span>
                  <div className="w-full flex items-center gap-1 my-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-line-strong shrink-0" />
                    <span className="h-px bg-line-strong flex-1" />
                    <AirplaneTilt
                      size={14}
                      weight="fill"
                      className="text-brand shrink-0"
                    />
                    <span className="h-px bg-line-strong flex-1" />
                    <span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />
                  </div>
                  <span className="text-[11px]">Direct</span>
                </div>

                <div>
                  <p className="font-mono text-lg font-semibold text-ink">
                    {flt.arrivalTime}
                  </p>
                  <p className="font-mono text-xs text-ink-muted">
                    {flt.destinationAirport}
                  </p>
                </div>
              </div>

              {/* Airline Monogram + Aircraft */}
              <div className="lg:col-span-5 flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                  {flt.airlineCode}
                </span>
                <div className="space-y-0.5">
                  <h2 className="font-display text-sm font-semibold text-ink">
                    {flt.airlineName} ·{" "}
                    <span className="font-mono font-normal text-ink-secondary">
                      {flt.flightNumber}
                    </span>
                  </h2>
                  <div className="text-xs text-ink-secondary flex items-center gap-1.5 flex-wrap">
                    <span>{flt.aircraft}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <SuitcaseRolling size={13} className="text-brand" />
                      {flt.checkedBaggageKg}kg + {flt.cabinBaggageKg}kg
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedRouteId(isExpanded ? null : flt.id)
                      }
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 font-medium text-brand hover:underline cursor-pointer ml-1"
                    >
                      <span>{isExpanded ? "Hide" : "Details"}</span>
                      <CaretDown
                        size={12}
                        className={`transition-transform duration-200 ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-3 flex items-center lg:justify-end justify-between gap-4 pt-2 lg:pt-0 border-t lg:border-t-0 border-line">
                <div className="lg:text-right">
                  <span className="font-mono text-base font-semibold text-ink block">
                    {formatNpr(flt.priceNpr)}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {flt.seatsRemaining} seats left
                  </span>
                </div>
                <Button
                  type="button"
                  size="md"
                  onClick={() => setActiveFlightModal(flt)}
                >
                  Select flight
                </Button>
              </div>
              </div>

              <DisclosureContent open={isExpanded}>
                <div className="mt-4 pt-3.5 border-t border-line grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="space-y-1">
                    <p className="font-mono uppercase tracking-wider text-[10px] text-ink-muted">
                      Baggage allowance
                    </p>
                    <p className="text-ink-secondary">
                      {flt.checkedBaggageKg} kg checked · {flt.cabinBaggageKg} kg cabin
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-mono uppercase tracking-wider text-[10px] text-ink-muted">
                      Fare terms
                    </p>
                    <p className="text-ink-secondary">
                      {flt.refundable ? "Refundable with fee" : "Non-refundable"} · Direct flight
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-mono uppercase tracking-wider text-[10px] text-ink-muted">
                      Aircraft &amp; route
                    </p>
                    <p className="text-ink-secondary">
                      {flt.aircraft} · {flt.originAirport} → {flt.destinationAirport}
                    </p>
                  </div>
                </div>
              </DisclosureContent>
            </div>
            );
          })}
        </div>
      )}
        </motion.div>
      </AnimatePresence>

      <BottomSheetModal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filter & sort"
        footer={
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShiftFilter("all");
                setLayoutFilter("all");
                setSortBy("price");
              }}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => setMobileFiltersOpen(false)}>
              Done
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          {mode === "bus" && (
            <>
              <div className="space-y-2">
                <span className="text-xs font-medium text-ink-secondary block">
                  Departure time
                </span>
                <div className="flex flex-wrap gap-2">
                  {(["all", "Morning", "Night"] as const).map((sh) => (
                    <FilterChip
                      key={sh}
                      active={shiftFilter === sh}
                      onClick={() => setShiftFilter(sh)}
                    >
                      {sh === "all" ? "Any time" : sh}
                    </FilterChip>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-medium text-ink-secondary block">
                  Seat layout
                </span>
                <div className="flex flex-wrap gap-2">
                  {(["all", "2x1", "2x2"] as const).map((ly) => (
                    <FilterChip
                      key={ly}
                      active={layoutFilter === ly}
                      onClick={() => setLayoutFilter(ly)}
                    >
                      {ly === "all" ? "All seats" : `${ly} seats`}
                    </FilterChip>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="space-y-2">
            <label
              htmlFor="mob-sort"
              className="text-xs font-medium text-ink-secondary block"
            >
              Sort by
            </label>
            <select
              id="mob-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "price" | "departure" | "rating")
              }
              className={fieldInputClass}
            >
              <option value="price">Price (low to high)</option>
              <option value="departure">Departure time</option>
              {mode === "bus" && <option value="rating">Rating</option>}
            </select>
          </div>
        </div>
      </BottomSheetModal>

      {activeBusModal && (
        <BusSeatSelectorModal
          schedule={activeBusModal}
          travelDate={effectiveDate}
          defaultTravelers={searchQuery.travelers}
          onClose={() => setActiveBusModal(null)}
        />
      )}

      {activeFlightModal && (
        <FlightBookingModal
          offer={activeFlightModal}
          departureDate={effectiveDate}
          returnDate={searchQuery.returnDate}
          defaultPassengers={searchQuery.travelers}
          onClose={() => setActiveFlightModal(null)}
        />
      )}
    </div>
  );
}
