"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AirplaneTilt,
  ArrowRight,
  Bed,
  Bus,
  CalendarBlank,
  Compass,
  MapPin,
  MapTrifold,
  Mountains,
} from "@phosphor-icons/react";
import { UnifiedSearchBar } from "@/components/search/UnifiedSearchBar";
import { useTrip } from "@/components/providers/TripProvider";
import { CITIES, CITY_LIST } from "@/lib/data/cities";
import { CITY_MEDIA, ROUTE_MEDIA } from "@/lib/config/media";
import { HOTELS } from "@/lib/data/hotels";
import { DESTINATION_PLACES } from "@/lib/data/destinations";
import { formatNpr } from "@/lib/services/travelService";
import type { CityId } from "@/lib/types";

const POPULAR_ROUTES: {
  origin: CityId;
  destination: CityId;
  mediaKey: string;
  busDuration: string;
  busFromNpr: number;
  flightDuration: string | null;
  flightFromNpr: number | null;
}[] = [
  {
    origin: "pokhara",
    destination: "kathmandu",
    mediaKey: "pokhara-kathmandu",
    busDuration: "7h 15m",
    busFromNpr: 1300,
    flightDuration: "25m",
    flightFromNpr: 4680,
  },
  {
    origin: "kathmandu",
    destination: "pokhara",
    mediaKey: "kathmandu-pokhara",
    busDuration: "7h 15m",
    busFromNpr: 1450,
    flightDuration: "25m",
    flightFromNpr: 4720,
  },
  {
    origin: "kathmandu",
    destination: "chitwan",
    mediaKey: "kathmandu-chitwan",
    busDuration: "5h 45m",
    busFromNpr: 1750,
    flightDuration: "22m",
    flightFromNpr: 4450,
  },
  {
    origin: "pokhara",
    destination: "mustang",
    mediaKey: "pokhara-mustang",
    busDuration: "8h",
    busFromNpr: 2100,
    flightDuration: "20m",
    flightFromNpr: 8900,
  },
  {
    origin: "kathmandu",
    destination: "lumbini",
    mediaKey: "kathmandu-lumbini",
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
      {/* 1-Page Full Viewport Commercial Hero */}
      <section className="relative min-h-[calc(100dvh-7.25rem)] md:min-h-[calc(100dvh-4rem)] flex flex-col justify-between border-b border-line bg-slate-950">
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

        <div aria-hidden="true" className="hidden md:block h-6" />

        {/* Primary Search Focus */}
        <div className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 my-auto space-y-6 sm:space-y-7">
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white max-w-2xl leading-[1.1]">
            Where do you want to go?
          </h1>

          <UnifiedSearchBar />
        </div>

        {/* Bottom Direct Route Strip with Route Icons */}
        <div className="relative z-10 border-t border-white/15 bg-slate-950/45">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
            <div className="flex items-center gap-x-5 gap-y-2 overflow-x-auto no-scrollbar">
              <span className="text-slate-400 shrink-0">Direct routes:</span>
              <Link
                href="/travel?origin=pokhara&destination=kathmandu&mode=bus"
                className="hover:text-white font-medium inline-flex items-center gap-1.5 shrink-0"
              >
                <Bus size={14} className="text-sky-300" />
                <span>Pokhara to Kathmandu</span>
              </Link>
              <Link
                href="/travel?origin=kathmandu&destination=chitwan&mode=bus"
                className="hover:text-white font-medium inline-flex items-center gap-1.5 shrink-0"
              >
                <Bus size={14} className="text-sky-300" />
                <span>Kathmandu to Chitwan</span>
              </Link>
              <Link
                href="/travel?origin=pokhara&destination=mustang&mode=flight"
                className="hover:text-white font-medium inline-flex items-center gap-1.5 shrink-0"
              >
                <AirplaneTilt size={14} className="text-sky-300" />
                <span>Pokhara to Mustang</span>
              </Link>
            </div>

            <Link
              href="/planner"
              className="hidden sm:inline-flex items-center gap-1.5 font-medium text-white hover:underline shrink-0"
            >
              <MapTrifold size={15} className="text-sky-300" />
              <span>Open itinerary planner</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-14 sm:space-y-16">
        {/* 1. Upcoming Trip Summary Card with Visual Route Graphic */}
        {upcomingTrip && (
          <section aria-label="Upcoming trip">
            <div className="rounded-xl border border-line bg-surface p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4">
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-line shrink-0 bg-elevated">
                  <Image
                    src={
                      CITY_MEDIA[upcomingTrip.destination]?.src ??
                      upcomingTrip.coverImage
                    }
                    alt={CITIES[upcomingTrip.destination].name}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-ink-muted">
                    <CalendarBlank size={14} className="text-brand" />
                    <span className="font-mono">
                      {upcomingTrip.startDate} to {upcomingTrip.endDate}
                    </span>
                  </div>

                  {/* Route Connector Graphic */}
                  <div className="flex items-center gap-2 text-base font-display font-semibold text-ink">
                    <span>{CITIES[upcomingTrip.origin].name}</span>
                    <span
                      aria-hidden="true"
                      className="inline-flex items-center gap-1 text-brand"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-brand" />
                      <span className="w-6 h-px bg-brand/60" />
                      <ArrowRight size={13} weight="bold" />
                    </span>
                    <span>{CITIES[upcomingTrip.destination].name}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1">
                      <Bus size={13} className="text-brand" />
                      {upcomingTrip.busBookings.length +
                        upcomingTrip.flightBookings.length}{" "}
                      transport
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Bed size={13} className="text-brand" />
                      {upcomingTrip.hotelBookings.length}{" "}
                      {upcomingTrip.hotelBookings.length === 1
                        ? "hotel"
                        : "hotels"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} className="text-brand" />
                      {upcomingTrip.itineraryDays.reduce(
                        (s, d) => s + d.items.length,
                        0
                      )}{" "}
                      stops
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href="/planner"
                  onClick={() => setActiveTripId(upcomingTrip.id)}
                  className="min-h-[40px] px-3.5 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5"
                >
                  <MapTrifold size={15} className="text-brand" />
                  <span>Itinerary</span>
                </Link>
                <Link
                  href="/my-trips"
                  onClick={() => setActiveTripId(upcomingTrip.id)}
                  className="min-h-[40px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <span>View trip</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* 2. Destinations Grid */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
              Destinations
            </h2>
            <Link
              href="/explore"
              className="text-xs sm:text-sm font-medium text-brand hover:underline inline-flex items-center gap-1"
            >
              <span>Explore all</span>
              <ArrowRight size={13} />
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
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-ink">
                        {city.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-ink-muted">
                        <Mountains size={13} className="text-brand" />
                        {city.elevationMeters}m
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <Compass size={13} className="text-ink-muted" />
                        {placeCount} {placeCount === 1 ? "place" : "places"}
                      </span>
                      {lowestHotel && (
                        <span className="inline-flex items-center gap-1">
                          <Bed size={13} className="text-ink-muted" />
                          From{" "}
                          <span className="font-mono font-medium text-ink">
                            {formatNpr(lowestHotel)}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Popular Routes with Thumbnail + Visual Transit Diagram */}
        <section className="space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-ink">
            Popular routes
          </h2>

          <div className="rounded-xl border border-line bg-surface divide-y divide-line">
            {POPULAR_ROUTES.map((route) => {
              const routeImg =
                ROUTE_MEDIA[route.mediaKey] ?? CITY_MEDIA[route.destination];
              const origCode =
                CITIES[route.origin].airportCode ??
                CITIES[route.origin].name.slice(0, 3).toUpperCase();
              const destCode =
                CITIES[route.destination].airportCode ??
                CITIES[route.destination].name.slice(0, 3).toUpperCase();

              return (
                <div
                  key={`${route.origin}-${route.destination}`}
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Route Photo + Visual Origin -> Destination Diagram */}
                  <div className="flex items-center gap-3.5 min-w-[260px]">
                    <div className="relative w-14 h-11 rounded-lg overflow-hidden border border-line shrink-0 bg-elevated">
                      <Image
                        src={routeImg.src}
                        alt={routeImg.alt}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <span className="font-display text-sm font-semibold text-ink block">
                        {CITIES[route.origin].name} to{" "}
                        {CITIES[route.destination].name}
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-ink-muted mt-0.5">
                        <span>{origCode}</span>
                        <span
                          aria-hidden="true"
                          className="w-8 h-px bg-line-strong inline-block"
                        />
                        <span>{destCode}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bus & Flight Metrics with Icons */}
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-secondary flex-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Bus size={15} weight="duotone" className="text-brand" />
                      <span>
                        <strong className="font-mono text-ink">
                          {route.busDuration}
                        </strong>{" "}
                        · from{" "}
                        <strong className="font-mono text-ink">
                          {formatNpr(route.busFromNpr)}
                        </strong>
                      </span>
                    </span>

                    {route.flightDuration && route.flightFromNpr && (
                      <span className="inline-flex items-center gap-1.5">
                        <AirplaneTilt
                          size={15}
                          weight="duotone"
                          className="text-brand"
                        />
                        <span>
                          <strong className="font-mono text-ink">
                            {route.flightDuration}
                          </strong>{" "}
                          · from{" "}
                          <strong className="font-mono text-ink">
                            {formatNpr(route.flightFromNpr)}
                          </strong>
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/travel?origin=${route.origin}&destination=${route.destination}&mode=bus`}
                      className="min-h-[38px] px-3 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5"
                    >
                      <Bus size={14} className="text-brand" />
                      <span>Buses</span>
                    </Link>
                    {route.flightFromNpr && (
                      <Link
                        href={`/travel?origin=${route.origin}&destination=${route.destination}&mode=flight`}
                        className="min-h-[38px] px-3 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5"
                      >
                        <AirplaneTilt size={14} className="text-brand" />
                        <span>Flights</span>
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
