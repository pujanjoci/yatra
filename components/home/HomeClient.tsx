"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { UnifiedSearchBar } from "@/components/search/UnifiedSearchBar";
import { useTrip } from "@/components/providers/TripProvider";
import { CITIES, CITY_LIST } from "@/lib/data/cities";
import { CITY_MEDIA } from "@/lib/config/media";
import { HOTELS } from "@/lib/data/hotels";
import { DESTINATION_PLACES } from "@/lib/data/destinations";
import { formatNpr } from "@/lib/services/travelService";
import type { CityId } from "@/lib/types";

const POPULAR_ROUTES: {
  origin: CityId;
  destination: CityId;
  busDuration: string;
  busFromNpr: number;
  flightDuration: string | null;
  flightFromNpr: number | null;
}[] = [
  {
    origin: "pokhara",
    destination: "kathmandu",
    busDuration: "7h 15m",
    busFromNpr: 1300,
    flightDuration: "25m",
    flightFromNpr: 4680,
  },
  {
    origin: "kathmandu",
    destination: "pokhara",
    busDuration: "7h 15m",
    busFromNpr: 1450,
    flightDuration: "25m",
    flightFromNpr: 4720,
  },
  {
    origin: "kathmandu",
    destination: "chitwan",
    busDuration: "5h 45m",
    busFromNpr: 1750,
    flightDuration: "22m",
    flightFromNpr: 4450,
  },
  {
    origin: "pokhara",
    destination: "mustang",
    busDuration: "8h",
    busFromNpr: 2100,
    flightDuration: "20m",
    flightFromNpr: 8900,
  },
  {
    origin: "kathmandu",
    destination: "lumbini",
    busDuration: "10h",
    busFromNpr: 2300,
    flightDuration: "35m",
    flightFromNpr: 5600,
  },
];

export function HomeClient() {
  const { trips, setActiveTripId } = useTrip();

  const upcomingTrip = trips.find((t) => t.status === "upcoming");

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* Full 1-Viewport Clean Commercial Hero (Header + Hero = 100dvh) */}
      <section className="relative min-h-[calc(100dvh-7.25rem)] md:min-h-[calc(100dvh-4rem)] flex flex-col justify-between border-b border-line bg-slate-950">
        {/* Crisp Full-Resolution Photography with Subtle Scrim */}
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src={CITY_MEDIA.kathmandu.src}
            alt={CITY_MEDIA.kathmandu.alt}
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-slate-950/45"
          />
        </div>

        {/* Top Spacer for Optical Balance */}
        <div aria-hidden="true" className="hidden md:block h-6" />

        {/* Center Primary Focus: Direct Heading + Search */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 my-auto space-y-6 sm:space-y-7">
          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-white max-w-2xl leading-[1.12]">
            Where do you want to go?
          </h1>

          <UnifiedSearchBar />
        </div>

        {/* Bottom Utility Strip Inside 1-Page Hero: Direct Route & Planner Shortcuts */}
        <div className="relative z-10 border-t border-white/15 bg-slate-950/40">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
            <div className="flex items-center gap-x-5 gap-y-2 overflow-x-auto no-scrollbar">
              <span className="text-slate-400 shrink-0">Direct routes:</span>
              <Link
                href="/travel?origin=pokhara&destination=kathmandu&mode=bus"
                className="hover:text-white font-medium shrink-0"
              >
                Pokhara to Kathmandu
              </Link>
              <Link
                href="/travel?origin=kathmandu&destination=chitwan&mode=bus"
                className="hover:text-white font-medium shrink-0"
              >
                Kathmandu to Chitwan
              </Link>
              <Link
                href="/travel?origin=pokhara&destination=mustang&mode=flight"
                className="hover:text-white font-medium shrink-0"
              >
                Pokhara to Mustang
              </Link>
            </div>

            <Link
              href="/planner"
              className="hidden sm:inline-flex items-center gap-1.5 font-medium text-white hover:underline shrink-0"
            >
              <span>Open itinerary planner</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      {/* Below the Fold: Useful Content Only */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14 sm:space-y-16">
        {/* 1. Upcoming Trip Summary Row */}
        {upcomingTrip && (
          <section aria-label="Upcoming trip">
            <div className="rounded-xl border border-line bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-ink-muted">
                  Upcoming trip
                </p>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="text-base font-semibold text-ink">
                    {CITIES[upcomingTrip.origin].name} to{" "}
                    {CITIES[upcomingTrip.destination].name}
                  </h2>
                  <span className="font-mono text-xs text-ink-secondary">
                    {upcomingTrip.startDate} to {upcomingTrip.endDate}
                  </span>
                </div>
                <p className="text-xs text-ink-secondary">
                  {upcomingTrip.busBookings.length +
                    upcomingTrip.flightBookings.length}{" "}
                  transport, {upcomingTrip.hotelBookings.length}{" "}
                  {upcomingTrip.hotelBookings.length === 1 ? "hotel" : "hotels"}
                  ,{" "}
                  {upcomingTrip.itineraryDays.reduce(
                    (s, d) => s + d.items.length,
                    0
                  )}{" "}
                  itinerary stops
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href="/planner"
                  onClick={() => setActiveTripId(upcomingTrip.id)}
                  className="min-h-[40px] px-3.5 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center"
                >
                  Edit itinerary
                </Link>
                <Link
                  href="/my-trips"
                  onClick={() => setActiveTripId(upcomingTrip.id)}
                  className="min-h-[40px] px-3.5 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <span>View trip</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* 2. Destinations */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-lg sm:text-xl font-semibold text-ink">
              Destinations
            </h2>
            <Link
              href="/explore"
              className="text-xs sm:text-sm font-medium text-brand hover:underline"
            >
              All places
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {CITY_LIST.map((city) => {
              const media = CITY_MEDIA[city.id];
              const cityHotels = HOTELS.filter((h) => h.city === city.id);
              const lowestHotel =
                cityHotels.length > 0
                  ? Math.min(...cityHotels.map((h) => h.startingPriceNpr))
                  : null;
              const placeCount = DESTINATION_PLACES.filter(
                (p) => p.city === city.id
              ).length;

              return (
                <Link
                  key={city.id}
                  href={`/explore?city=${city.id}`}
                  className="group rounded-xl border border-line bg-surface overflow-hidden hover:border-brand transition-colors block"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated">
                    <Image
                      src={media.src}
                      alt={media.alt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <h3 className="text-base font-semibold text-ink">
                      {city.name}
                    </h3>
                    <p className="text-xs text-ink-secondary">
                      {placeCount} {placeCount === 1 ? "place" : "places"}
                      {lowestHotel
                        ? ` · Hotels from ${formatNpr(lowestHotel)}`
                        : ""}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Popular Routes */}
        <section className="space-y-4">
          <h2 className="text-lg sm:text-xl font-semibold text-ink">
            Popular routes
          </h2>

          <div className="rounded-xl border border-line bg-surface divide-y divide-line">
            {POPULAR_ROUTES.map((route) => (
              <div
                key={`${route.origin}-${route.destination}`}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-[190px]">
                  <span className="text-sm font-semibold text-ink">
                    {CITIES[route.origin].name} to{" "}
                    {CITIES[route.destination].name}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-ink-secondary flex-1">
                  <span>
                    Bus:{" "}
                    <strong className="font-mono text-ink">
                      {route.busDuration}
                    </strong>
                    , from{" "}
                    <strong className="font-mono text-ink">
                      {formatNpr(route.busFromNpr)}
                    </strong>
                  </span>
                  {route.flightDuration && route.flightFromNpr && (
                    <span>
                      Flight:{" "}
                      <strong className="font-mono text-ink">
                        {route.flightDuration}
                      </strong>
                      , from{" "}
                      <strong className="font-mono text-ink">
                        {formatNpr(route.flightFromNpr)}
                      </strong>
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link
                    href={`/travel?origin=${route.origin}&destination=${route.destination}&mode=bus`}
                    className="min-h-[38px] px-3 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center"
                  >
                    Buses
                  </Link>
                  {route.flightFromNpr && (
                    <Link
                      href={`/travel?origin=${route.origin}&destination=${route.destination}&mode=flight`}
                      className="min-h-[38px] px-3 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center"
                    >
                      Flights
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
