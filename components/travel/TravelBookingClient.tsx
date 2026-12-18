"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AirplaneTilt,
  ArrowsLeftRight,
  Bus,
  CaretDown,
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
import { DirectorySidebarLayout } from "@/components/catalog/DirectorySidebarLayout";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Button,
  EmptyState,
  FilterChip,
  fieldInputClass,
} from "@/components/ui/primitives";

const BUS_AMENITIES = [
  "Air Conditioning",
  "Wi-Fi",
  "USB Charging",
  "Mineral Water",
  "Blanket",
];

const PAGE_SIZE = 12;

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
  const [searchText, setSearchText] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [page, setPage] = useState(1);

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
    const q = searchText.trim().toLowerCase();
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;
    return rawBuses
      .filter((b) => (shiftFilter === "all" ? true : b.shift === shiftFilter))
      .filter((b) =>
        layoutFilter === "all" ? true : b.layoutType === layoutFilter
      )
      .filter((b) => {
        if (!q) return true;
        return (
          b.operatorName.toLowerCase().includes(q) ||
          b.busType.toLowerCase().includes(q) ||
          b.amenities.some((a) => a.toLowerCase().includes(q))
        );
      })
      .filter((b) => (min !== null && !Number.isNaN(min) ? b.priceNpr >= min : true))
      .filter((b) => (max !== null && !Number.isNaN(max) ? b.priceNpr <= max : true))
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
  }, [rawBuses, shiftFilter, layoutFilter, sortBy, searchText, minPrice, maxPrice, selectedAmenities]);

  const sortedFlights = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const min = minPrice.trim() ? Number(minPrice) : null;
    const max = maxPrice.trim() ? Number(maxPrice) : null;
    return [...rawFlights]
      .filter((f) => {
        if (!q) return true;
        return (
          f.airlineName.toLowerCase().includes(q) ||
          f.aircraft.toLowerCase().includes(q)
        );
      })
      .filter((f) => (min !== null && !Number.isNaN(min) ? f.priceNpr >= min : true))
      .filter((f) => (max !== null && !Number.isNaN(max) ? f.priceNpr <= max : true))
      .sort((a, b) => {
        if (sortBy === "price") return a.priceNpr - b.priceNpr;
        return a.departureTime.localeCompare(b.departureTime);
      });
  }, [rawFlights, sortBy, searchText, minPrice, maxPrice]);

  const minBusPrice =
    rawBuses.length > 0 ? Math.min(...rawBuses.map((b) => b.priceNpr)) : null;
  const minFlightPrice =
    rawFlights.length > 0
      ? Math.min(...rawFlights.map((f) => f.priceNpr))
      : null;

  const activeFilterCount =
    (shiftFilter !== "all" ? 1 : 0) +
    (layoutFilter !== "all" ? 1 : 0) +
    (sortBy !== "price" ? 1 : 0) +
    (searchText ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    selectedAmenities.length;

  const activeListCount =
    effectiveOrigin === effectiveDestination
      ? 0
      : mode === "bus"
        ? filteredBuses.length
        : sortedFlights.length;
  const totalPages = Math.max(1, Math.ceil(activeListCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedBuses = filteredBuses.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );
  const paginatedFlights = sortedFlights.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const resetFilters = () => {
    setShiftFilter("all");
    setLayoutFilter("all");
    setSortBy("price");
    setSearchText("");
    setMinPrice("");
    setMaxPrice("");
    setSelectedAmenities([]);
    setPage(1);
  };

  const sidebar = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="trv-search">Search</Label>
        <Input
          id="trv-search"
          value={searchText}
          onChange={(e) => {
            setSearchText(e.target.value);
            setPage(1);
          }}
          placeholder="Operator, airline, or keyword..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="trv-origin">Origin City</Label>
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
              setPage(1);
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
              setPage(1);
            }}
            aria-label="Swap origin and destination"
            className="min-h-[44px] w-11 shrink-0 rounded-none border border-line-strong bg-surface hover:bg-elevated flex items-center justify-center text-ink transition-colors cursor-pointer"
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

      <div className="space-y-1.5">
        <Label htmlFor="trv-dest">Destination City</Label>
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
            setPage(1);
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

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="trv-date">Date</Label>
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
            className={`${fieldInputClass} font-mono text-xs px-2`}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="trv-pax">Travelers</Label>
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
                {n} {n === 1 ? "pax" : "pax"}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Price Range (NPR)</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            aria-label="Min price"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Min"
          />
          <Input
            type="number"
            min={0}
            aria-label="Max price"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max"
          />
        </div>
      </div>

      {mode === "bus" && (
        <>
          <Separator />
          <div className="space-y-2">
            <Label>Departure Shift</Label>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "Morning", "Night"] as const).map((sh) => (
                <FilterChip
                  key={sh}
                  active={shiftFilter === sh}
                  onClick={() => {
                    setShiftFilter(sh);
                    setPage(1);
                  }}
                >
                  {sh === "all" ? "Any" : sh}
                </FilterChip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Seat Layout</Label>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "2x1", "2x2"] as const).map((ly) => (
                <FilterChip
                  key={ly}
                  active={layoutFilter === ly}
                  onClick={() => {
                    setLayoutFilter(ly);
                    setPage(1);
                  }}
                >
                  {ly === "all" ? "All" : ly}
                </FilterChip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Onboard Amenities</Label>
            <div className="space-y-2">
              {BUS_AMENITIES.map((am) => (
                <label
                  key={am}
                  className="flex items-center gap-2 text-xs text-ink cursor-pointer"
                >
                  <Checkbox
                    checked={selectedAmenities.includes(am)}
                    onCheckedChange={() => {
                      setPage(1);
                      setSelectedAmenities((prev) =>
                        prev.includes(am)
                          ? prev.filter((x) => x !== am)
                          : [...prev, am]
                      );
                    }}
                  />
                  <span>{am}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="trv-sort">Sort Results</Label>
            <select
              id="trv-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as "price" | "departure" | "rating");
                setPage(1);
              }}
              className={fieldInputClass}
            >
              <option value="price">Price: Low to High</option>
              <option value="departure">Departure Time</option>
              {mode === "bus" && <option value="rating">Operator Rating</option>}
            </select>
          </div>
        </>
      )}
      {mode === "flight" && (
        <>
          <Separator />
          <div className="space-y-1.5">
            <Label htmlFor="trv-sort">Sort Results</Label>
            <select
              id="trv-sort"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as "price" | "departure" | "rating");
                setPage(1);
              }}
              className={fieldInputClass}
            >
              <option value="price">Price: Low to High</option>
              <option value="departure">Departure Time</option>
            </select>
          </div>
        </>
      )}
    </div>
  );

  return (
    <>
      <DirectorySidebarLayout
        title={`${CITIES[effectiveOrigin].name} to ${CITIES[effectiveDestination].name}`}
        subtitle="Compare verified tourist buses and domestic flights across Nepal."
        sidebar={sidebar}
        mobileFilterCount={activeFilterCount}
        onResetFilters={resetFilters}
        resultCount={activeListCount}
        pagination={{
          page: safePage,
          totalPages,
          onPageChange: setPage,
        }}
      >
        {/* Mode Tabs + Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <div
            role="tablist"
            aria-label="Transport mode"
            className="inline-flex items-center gap-1 p-1 rounded-none bg-elevated"
          >
            <AnimatedBackground
              value={mode}
              onValueChange={(id) => {
                setMode(id as "bus" | "flight");
                setPage(1);
              }}
              className="rounded-none bg-surface border border-line"
            >
              <button
                data-id="bus"
                type="button"
                role="tab"
                aria-selected={mode === "bus"}
                className={`min-h-[38px] px-3.5 rounded-none text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${mode === "bus"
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
                className={`min-h-[38px] px-3.5 rounded-none text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${mode === "flight"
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
                  {paginatedBuses.map((bus) => {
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
                                  className="text-terracotta"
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
                                  className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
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
                              <p className="text-xs font-medium text-ink">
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
                              <p className="text-xs font-medium text-ink">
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
                              <p className="text-xs font-medium text-ink">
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
                description={`${!CITIES[effectiveOrigin].hasAirport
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
                {paginatedFlights.map((flt) => {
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
                                  className={`transition-transform duration-200 ${isExpanded ? "rotate-180" : ""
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
                            <p className="text-xs font-medium text-ink">
                              Baggage allowance
                            </p>
                            <p className="text-ink-secondary">
                              {flt.checkedBaggageKg} kg checked · {flt.cabinBaggageKg} kg cabin
                            </p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-ink">
                              Fare terms
                            </p>
                            <p className="text-ink-secondary">
                              {flt.refundable ? "Refundable with fee" : "Non-refundable"} · Direct flight
                            </p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs font-medium text-ink">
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
      </DirectorySidebarLayout>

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
    </>
  );
}
