"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AirplaneInFlight,
  AirplaneTilt,
  ArrowRight,
  Bed,
  BookmarkSimple,
  Bus,
  CalendarBlank,
  CarProfile,
  CaretDown,
  MapTrifold,
  Plus,
} from "@phosphor-icons/react";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";
import { DisclosureContent } from "@/components/motion-primitives/disclosure";
import { CITIES } from "@/lib/data/cities";
import { CITY_MEDIA } from "@/lib/config/media";
import { DESTINATION_PLACES } from "@/lib/data/destinations";
import {
  estimateLocalTransit,
  formatDuration,
  formatNpr,
} from "@/lib/services/travelService";
import { useTrip } from "@/components/providers/TripProvider";
import {
  Button,
  DemoNote,
  EmptyState,
} from "@/components/ui/primitives";

export function MyTripsClient() {
  const {
    trips,
    activeTrip,
    setActiveTripId,
    toggleSavedPlace,
    addPlaceToItinerary,
    resetDemoData,
  } = useTrip();

  const [tab, setTab] = useState<"upcoming" | "completed">("upcoming");
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({
    1: true,
  });

  const toggleDay = (dayNumber: number) => {
    setExpandedDays((prev) => ({ ...prev, [dayNumber]: !prev[dayNumber] }));
  };

  const visibleTrips = useMemo(
    () => trips.filter((t) => t.status === tab),
    [trips, tab]
  );

  const selectedTrip = useMemo(() => {
    if (activeTrip.status === tab) return activeTrip;
    return visibleTrips[0] ?? null;
  }, [activeTrip, tab, visibleTrips]);

  const savedPlaces = useMemo(() => {
    if (!selectedTrip) return [];
    return DESTINATION_PLACES.filter((p) =>
      selectedTrip.savedPlaceIds.includes(p.id)
    );
  }, [selectedTrip]);

  const costSummary = useMemo(() => {
    if (!selectedTrip) {
      return { transport: 0, hotel: 0, activities: 0, total: 0 };
    }
    const busCost = selectedTrip.busBookings.reduce(
      (s, b) => s + b.totalPriceNpr,
      0
    );
    const flightCost = selectedTrip.flightBookings.reduce(
      (s, f) => s + f.totalPriceNpr,
      0
    );
    const heliCost = (selectedTrip.helicopterBookings ?? []).reduce(
      (s, h) => s + h.totalPriceNpr,
      0
    );
    const vehicleCost = (selectedTrip.vehicleBookings ?? []).reduce(
      (s, v) => s + v.totalPriceNpr,
      0
    );
    const hotelCost = selectedTrip.hotelBookings.reduce(
      (s, h) => s + h.totalPriceNpr,
      0
    );
    const activityCost = selectedTrip.itineraryDays.reduce(
      (s, d) =>
        s +
        d.items.reduce(
          (acc, it) => acc + it.estimatedCostNpr * selectedTrip.travelers,
          0
        ),
      0
    );
    const transportTotal = busCost + flightCost + heliCost + vehicleCost;
    return {
      transport: transportTotal,
      hotel: hotelCost,
      activities: activityCost,
      total: transportTotal + hotelCost + activityCost,
    };
  }, [selectedTrip]);

  const arrivalTransfer = useMemo(() => {
    if (!selectedTrip) return null;
    const primaryHotel = selectedTrip.hotelBookings[0];
    if (!primaryHotel) return null;
    const cityHubCoords = CITIES[selectedTrip.destination].coordinates;
    const options = estimateLocalTransit(
      selectedTrip.destination,
      cityHubCoords,
      primaryHotel.coordinates
    );
    return {
      hubName: CITIES[selectedTrip.destination].popularHubs[0],
      hotelName: primaryHotel.hotelName,
      options: options.slice(0, 2),
    };
  }, [selectedTrip]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <h1 className="font-display text-xl sm:text-2xl font-semibold text-ink">
          My Trips
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Trip status"
            className="inline-flex items-center gap-1 p-1 rounded-lg bg-elevated"
          >
            <AnimatedBackground
              value={tab}
              onValueChange={(id) => setTab(id as "upcoming" | "completed")}
              className="rounded-md bg-surface border border-line"
            >
              <button
                data-id="upcoming"
                type="button"
                role="tab"
                aria-selected={tab === "upcoming"}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  tab === "upcoming"
                    ? "text-ink font-semibold"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Upcoming ({trips.filter((t) => t.status === "upcoming").length})
              </button>
              <button
                data-id="completed"
                type="button"
                role="tab"
                aria-selected={tab === "completed"}
                className={`min-h-[36px] px-3 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                  tab === "completed"
                    ? "text-ink font-semibold"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Past ({trips.filter((t) => t.status === "completed").length})
              </button>
            </AnimatedBackground>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={resetDemoData}
          >
            Reset demo
          </Button>
        </div>
      </div>

      {!selectedTrip ? (
        <EmptyState
          title="No trips yet."
          description="Search for a bus, flight, or hotel to start one."
          action={
            <Link
              href="/"
              className="min-h-[40px] px-4 rounded-lg bg-brand text-brand-fg text-sm font-medium inline-flex items-center"
            >
              Search travel
            </Link>
          }
        />
      ) : (
        <>
          {visibleTrips.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {visibleTrips.map((t) => {
                const active = t.id === selectedTrip.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTripId(t.id)}
                    className={`min-h-[40px] px-3.5 rounded-lg border text-xs font-medium shrink-0 cursor-pointer ${
                      active
                        ? "border-brand bg-brand-soft text-brand font-semibold"
                        : "border-line bg-surface text-ink-secondary hover:text-ink"
                    }`}
                  >
                    {t.title} ({t.startDate})
                  </button>
                );
              })}
            </div>
          )}

          {/* Trip Summary Header with Destination Photo & Route Graphic */}
          <section className="rounded-xl border border-line bg-surface p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-line shrink-0 bg-elevated">
                  <Image
                    src={
                      CITY_MEDIA[selectedTrip.destination]?.src ??
                      selectedTrip.coverImage
                    }
                    alt={CITIES[selectedTrip.destination].name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2 font-display text-lg sm:text-xl font-semibold text-ink">
                    <span>{CITIES[selectedTrip.origin].name}</span>
                    <ArrowRight size={15} className="text-brand" />
                    <span>{CITIES[selectedTrip.destination].name}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-ink-secondary mt-0.5 inline-flex items-center gap-1.5">
                    <CalendarBlank size={14} className="text-brand" />
                    <span className="font-mono">
                      {selectedTrip.startDate} to {selectedTrip.endDate}
                    </span>
                    <span>·</span>
                    <span>
                      {selectedTrip.travelers}{" "}
                      {selectedTrip.travelers === 1 ? "traveler" : "travelers"}
                    </span>
                  </p>
                </div>
              </div>

              <Link
                href="/planner"
                onClick={() => setActiveTripId(selectedTrip.id)}
                className="min-h-[40px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center gap-1.5"
              >
                <MapTrifold size={16} />
                <span>Edit itinerary</span>
              </Link>
            </div>

            <div className="pt-4 border-t border-line grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div>
                <span className="text-ink-muted block">Transport</span>
                <AnimatedNumber
                  value={costSummary.transport}
                  format={formatNpr}
                  className="font-mono text-sm font-semibold text-ink"
                />
              </div>
              <div>
                <span className="text-ink-muted block">Hotels</span>
                <AnimatedNumber
                  value={costSummary.hotel}
                  format={formatNpr}
                  className="font-mono text-sm font-semibold text-ink"
                />
              </div>
              <div>
                <span className="text-ink-muted block">Activities</span>
                <AnimatedNumber
                  value={costSummary.activities}
                  format={formatNpr}
                  className="font-mono text-sm font-semibold text-ink"
                />
              </div>
              <div>
                <span className="text-ink-muted block">Total (est.)</span>
                <AnimatedNumber
                  value={costSummary.total}
                  format={formatNpr}
                  className="font-mono text-sm font-semibold text-brand"
                />
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-8">
              {/* Transport Bookings */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Transport, charters & rentals
                  </h3>
                  <div className="flex items-center gap-3 text-xs font-medium">
                    <Link
                      href={`/travel?origin=${selectedTrip.origin}&destination=${selectedTrip.destination}&date=${selectedTrip.startDate}`}
                      className="text-brand hover:underline"
                    >
                      + Bus / flight
                    </Link>
                    <Link
                      href="/helicopters"
                      className="text-brand hover:underline"
                    >
                      + Helicopter
                    </Link>
                    <Link
                      href={`/rentals?city=${selectedTrip.destination}`}
                      className="text-brand hover:underline"
                    >
                      + Vehicle
                    </Link>
                  </div>
                </div>

                {selectedTrip.busBookings.length === 0 &&
                selectedTrip.flightBookings.length === 0 &&
                (selectedTrip.helicopterBookings?.length ?? 0) === 0 &&
                (selectedTrip.vehicleBookings?.length ?? 0) === 0 ? (
                  <EmptyState
                    title="No transport booked."
                    description={`Search buses, flights, helicopter charters, or vehicle rentals for ${CITIES[selectedTrip.destination].name}.`}
                  />
                ) : (
                  <div className="rounded-xl border border-line bg-surface divide-y divide-line">
                    {(selectedTrip.helicopterBookings ?? []).map((hl) => (
                      <div
                        key={hl.id}
                        className="p-4 flex items-start gap-3.5 text-sm"
                      >
                        <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0 mt-0.5">
                          <AirplaneInFlight size={18} weight="duotone" />
                        </span>
                        <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-ink">
                              {hl.tourTitle}
                            </p>
                            <p className="text-xs text-ink-secondary mt-0.5">
                              <span className="font-mono">{hl.flightDate}</span>{" "}
                              ·{" "}
                              {hl.charterMode === "private"
                                ? "Private charter"
                                : `${hl.passengers} sharing ${hl.passengers === 1 ? "seat" : "seats"}`}{" "}
                              · {hl.aircraft}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono font-semibold text-ink block">
                              {formatNpr(hl.totalPriceNpr)}
                            </span>
                            <span className="font-mono text-xs text-ink-muted">
                              {hl.referenceCode} · Demo
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}

                    {(selectedTrip.vehicleBookings ?? []).map((vh) => (
                      <div
                        key={vh.id}
                        className="p-4 flex items-start gap-3.5 text-sm"
                      >
                        <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0 mt-0.5">
                          <CarProfile size={18} weight="duotone" />
                        </span>
                        <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-ink">
                              {vh.vehicleName}
                            </p>
                            <p className="text-xs text-ink-secondary mt-0.5">
                              {CITIES[vh.city].name} ·{" "}
                              {vh.driveMode === "chauffeured"
                                ? "With driver"
                                : "Self-drive"}{" "}
                              ·{" "}
                              <span className="font-mono">
                                {vh.pickupDate} to {vh.returnDate} ({vh.days}{" "}
                                {vh.days === 1 ? "day" : "days"})
                              </span>
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono font-semibold text-ink block">
                              {formatNpr(vh.totalPriceNpr)}
                            </span>
                            <span className="font-mono text-xs text-ink-muted">
                              {vh.referenceCode} · Demo
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {selectedTrip.busBookings.map((bk) => (
                      <div
                        key={bk.id}
                        className="p-4 flex items-start gap-3.5 text-sm"
                      >
                        <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0 mt-0.5">
                          <Bus size={18} weight="duotone" />
                        </span>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-ink">
                                {bk.schedule.operatorName} ·{" "}
                                {bk.schedule.busType}
                              </p>
                              <p className="text-xs text-ink-secondary mt-0.5">
                                <span className="font-mono">
                                  {bk.travelDate}
                                </span>{" "}
                                ·{" "}
                                <span className="font-mono">
                                  {bk.schedule.departureTime} -{" "}
                                  {bk.schedule.arrivalTime}
                                </span>{" "}
                                · Seats{" "}
                                <span className="font-mono">
                                  {bk.selectedSeatIds.join(", ")}
                                </span>
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-mono font-semibold text-ink block">
                                {formatNpr(bk.totalPriceNpr)}
                              </span>
                              <span className="font-mono text-xs text-ink-muted">
                                {bk.pnr} · Demo
                              </span>
                            </div>
                          </div>
                          <p className="text-xs text-ink-muted">
                            Boarding: {bk.boardingPoint}
                          </p>
                        </div>
                      </div>
                    ))}

                    {selectedTrip.flightBookings.map((flt) => (
                      <div
                        key={flt.id}
                        className="p-4 flex items-start gap-3.5 text-sm"
                      >
                        <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0 mt-0.5">
                          <AirplaneTilt size={18} weight="duotone" />
                        </span>
                        <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-ink">
                              {flt.outboundFlight.airlineName}{" "}
                              <span className="font-mono font-normal">
                                {flt.outboundFlight.flightNumber}
                              </span>{" "}
                              ({flt.outboundFlight.originAirport} to{" "}
                              {flt.outboundFlight.destinationAirport})
                            </p>
                            <p className="text-xs text-ink-secondary mt-0.5">
                              <span className="font-mono">
                                {flt.departureDate}
                              </span>{" "}
                              ·{" "}
                              <span className="font-mono">
                                {flt.outboundFlight.departureTime} -{" "}
                                {flt.outboundFlight.arrivalTime}
                              </span>{" "}
                              · {flt.passengers}{" "}
                              {flt.passengers === 1 ? "traveler" : "travelers"}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono font-semibold text-ink block">
                              {formatNpr(flt.totalPriceNpr)}
                            </span>
                            <span className="font-mono text-xs text-ink-muted">
                              {flt.pnr} · Demo
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Hotel Reservations */}
              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Hotels
                  </h3>
                  <Link
                    href={`/hotels?city=${selectedTrip.destination}`}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    Find hotels
                  </Link>
                </div>

                {selectedTrip.hotelBookings.length === 0 ? (
                  <EmptyState
                    title="No hotel reserved."
                    description={`Browse hotels in ${CITIES[selectedTrip.destination].name}.`}
                  />
                ) : (
                  <div className="rounded-xl border border-line bg-surface divide-y divide-line">
                    {selectedTrip.hotelBookings.map((htl) => (
                      <div
                        key={htl.id}
                        className="p-4 flex items-start gap-3.5 text-sm"
                      >
                        <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-line shrink-0 bg-elevated">
                          <Image
                            src={htl.heroImage}
                            alt={htl.hotelName}
                            fill
                            sizes="56px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex items-start justify-between gap-3">
                          <div>
                            <Link
                              href={`/hotels/${htl.hotelSlug}`}
                              className="font-semibold text-ink hover:text-brand inline-flex items-center gap-1.5"
                            >
                              <Bed size={15} className="text-brand shrink-0" />
                              <span>{htl.hotelName}</span>
                            </Link>
                            <p className="text-xs text-ink-secondary mt-0.5">
                              {htl.roomName} · {htl.neighborhood}
                            </p>
                            <p className="font-mono text-xs text-ink-muted mt-1">
                              {htl.checkInDate} to {htl.checkOutDate} (
                              {htl.nights}{" "}
                              {htl.nights === 1 ? "night" : "nights"})
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-mono font-semibold text-ink block">
                              {formatNpr(htl.totalPriceNpr)}
                            </span>
                            <span className="font-mono text-xs text-ink-muted">
                              {htl.confirmationCode} · Demo
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Arrival Transfer */}
              {arrivalTransfer && (
                <section className="space-y-3">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Transfer to hotel
                  </h3>
                  <div className="rounded-xl border border-line bg-surface divide-y divide-line text-xs">
                    <div className="p-3 text-ink-secondary flex items-center gap-2">
                      <CarProfile size={15} className="text-brand shrink-0" />
                      <span>
                        {arrivalTransfer.hubName} to {arrivalTransfer.hotelName}
                      </span>
                    </div>
                    {arrivalTransfer.options.map((opt) => (
                      <div
                        key={opt.id}
                        className="p-3 flex items-center justify-between gap-2"
                      >
                        <span className="font-medium text-ink">
                          {opt.providerName}{" "}
                          <span className="font-normal text-ink-muted">
                            ({opt.distanceKm} km, ~{opt.estimatedMinutes} min)
                          </span>
                        </span>
                        <span className="font-mono font-semibold text-ink">
                          {formatNpr(opt.estimatedFareMinNpr)} -{" "}
                          {formatNpr(opt.estimatedFareMaxNpr)}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right: Itinerary & Saved Places */}
            <div className="lg:col-span-5 space-y-8">
              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Itinerary
                  </h3>
                  <Link
                    href="/planner"
                    onClick={() => setActiveTripId(selectedTrip.id)}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    Open planner
                  </Link>
                </div>

                <div className="rounded-xl border border-line bg-surface divide-y divide-line">
                  {selectedTrip.itineraryDays.map((day) => {
                    const isOpen = expandedDays[day.dayNumber] ?? day.dayNumber === 1;
                    const dayMins = day.items.reduce(
                      (acc, it) => acc + it.durationMinutes,
                      0
                    );
                    return (
                      <div key={day.dayNumber} className="text-xs">
                        <button
                          type="button"
                          onClick={() => toggleDay(day.dayNumber)}
                          aria-expanded={isOpen}
                          className="w-full p-4 flex items-center justify-between gap-2 text-left hover:bg-elevated/40 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-ink">
                              Day {day.dayNumber}
                            </span>
                            <span className="text-ink-muted">
                              · {day.items.length}{" "}
                              {day.items.length === 1 ? "stop" : "stops"}
                              {dayMins > 0 ? ` · ${formatDuration(dayMins)}` : ""}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {day.date && (
                              <span className="font-mono text-ink-muted">
                                {day.date}
                              </span>
                            )}
                            <CaretDown
                              size={14}
                              className={`text-ink-muted transition-transform duration-200 ${
                                isOpen ? "rotate-180" : ""
                              }`}
                            />
                          </div>
                        </button>

                        <DisclosureContent open={isOpen}>
                          <div className="px-4 pb-4">
                            {day.items.length === 0 ? (
                              <p className="text-ink-muted">No stops scheduled.</p>
                            ) : (
                              <ol className="relative ml-2 border-l border-line pl-4 space-y-2.5">
                                {day.items.map((it) => (
                                  <li
                                    key={it.id}
                                    className="relative flex items-start justify-between gap-2 text-ink-secondary"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="absolute -left-[21px] top-1.5 w-2 h-2 rounded-full bg-brand ring-2 ring-surface"
                                    />
                                    <div className="min-w-0">
                                      <p className="text-ink font-medium truncate">
                                        <span className="font-mono text-ink-muted mr-2">
                                          {it.startTime}
                                        </span>
                                        {it.title}
                                      </p>
                                      {it.neighborhood && (
                                        <p className="text-[11px] text-ink-muted truncate">
                                          {it.neighborhood}
                                        </p>
                                      )}
                                    </div>
                                    <span className="font-mono text-ink-muted shrink-0">
                                      {formatDuration(it.durationMinutes)}
                                    </span>
                                  </li>
                                ))}
                              </ol>
                            )}
                          </div>
                        </DisclosureContent>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-base font-semibold text-ink">
                    Saved places ({savedPlaces.length})
                  </h3>
                  <Link
                    href={`/explore?city=${selectedTrip.destination}`}
                    className="text-xs font-medium text-brand hover:underline"
                  >
                    Explore
                  </Link>
                </div>

                {savedPlaces.length === 0 ? (
                  <EmptyState title="No saved places." />
                ) : (
                  <div className="rounded-xl border border-line bg-surface divide-y divide-line">
                    {savedPlaces.map((pl) => (
                      <div
                        key={pl.id}
                        className="p-3 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">
                            {pl.name}
                          </p>
                          <p className="text-ink-muted truncate">
                            {pl.neighborhood}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => addPlaceToItinerary(pl, 1)}
                            className="min-h-[36px] px-2.5 rounded-lg border border-line-strong bg-surface hover:border-brand font-medium text-ink inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus size={12} />
                            <span>Day 1</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleSavedPlace(pl.id, pl.city)}
                            aria-label={`Remove ${pl.name}`}
                            className="w-9 h-9 rounded-lg border border-line bg-surface text-brand flex items-center justify-center cursor-pointer"
                          >
                            <BookmarkSimple size={14} weight="fill" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>

          <DemoNote />
        </>
      )}
    </div>
  );
}
