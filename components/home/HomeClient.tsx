"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AirplaneInFlight,
  AirplaneTilt,
  ArrowRight,
  Bed,
  Bus,
  CalendarBlank,
  CarProfile,
  Compass,
  MapPin,
  MapTrifold,
  Mountains,
  Star,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { UnifiedSearchBar } from "@/components/search/UnifiedSearchBar";
import { HeroBackgroundVideo } from "@/components/home/HeroBackgroundVideo";
import { useTrip } from "@/components/providers/TripProvider";
import { CITIES, CITY_LIST } from "@/lib/data/cities";
import { CITY_MEDIA, ROUTE_MEDIA } from "@/lib/config/media";
import { HOTELS } from "@/lib/data/hotels";
import { DESTINATION_PLACES } from "@/lib/data/destinations";
import { HELICOPTER_TOURS, VEHICLE_RENTALS } from "@/lib/data/expeditions";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import type { CityId } from "@/lib/types";

const SHOWCASE_SCENES = [
  {
    id: "kathmandu",
    label: "Kathmandu Valley · 1,400 m",
    status: "Clear skies · 15°C · Routes on schedule",
    spec: "200 km from Pokhara · 25 min flight",
    src: CITY_MEDIA.kathmandu.src,
    alt: CITY_MEDIA.kathmandu.alt,
    href: "/explore?city=kathmandu",
  },
  {
    id: "pokhara",
    label: "Pokhara & Annapurna · 822 m",
    status: "Calm lake breeze · 18°C · Dawn charters open",
    spec: "Gateway to Annapurna & Mustang",
    src: CITY_MEDIA.pokhara.src,
    alt: CITY_MEDIA.pokhara.alt,
    href: "/explore?city=pokhara",
  },
  {
    id: "khumbu",
    label: "Khumbu Pass · 5,364 m",
    status: "Morning window · -4°C · Helipad clear",
    spec: "3h 30m round-trip · Airbus H125",
    src: HELICOPTER_TOURS[0].image,
    alt: "High-altitude Himalayan peaks along the Khumbu corridor",
    href: "/helicopters?tour=everest-base-camp-kala-patthar",
  },
];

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

const PILLARS = [
  {
    number: "01",
    title: "One unified trip dossier",
    description:
      "Bus tickets, domestic flights, helicopter charters, hotels, and vehicle rentals all sync into one My Trips schedule and budget.",
  },
  {
    number: "02",
    title: "Route-aware day planner",
    description:
      "Organize daily stops by city, reorder stops by road proximity from your hotel, and estimate local Pathao, inDrive, or taxi transfers.",
  },
  {
    number: "03",
    title: "Clear windows & demo terms",
    description:
      "Mountain weather windows, seat layouts, baggage limits, and honest demo fares are shown upfront before you confirm any plan.",
  },
];

export function HomeClient() {
  const { trips, setActiveTripId } = useTrip();
  const [sceneIdx, setSceneIdx] = useState(0);

  const upcomingTrip = trips.find((t) => t.status === "upcoming");
  const activeScene = SHOWCASE_SCENES[sceneIdx] ?? SHOWCASE_SCENES[0];
  const featuredHotels = HOTELS.slice(0, 3);
  const featuredHelis = HELICOPTER_TOURS.slice(0, 3);
  const featuredVehicles = VEHICLE_RENTALS.slice(0, 3);

  return (
    <div>
      {/* 1. Architectural Hero with Looping 3-Clip Nepal Video Backdrop */}
      <section className="relative overflow-hidden bg-slate-950 pt-12 sm:pt-16 pb-16 sm:pb-20">
        <HeroBackgroundVideo />

        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 space-y-8 sm:space-y-10">
          {/* Centered Two-Tone Editorial Headline */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-white/75">
              Nepal travel · Air, overland & stays
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] drop-shadow-sm">
              Travel further,{" "}
              <span className="text-white/75">on one plan.</span>
            </h1>
            <p className="text-sm sm:text-base text-white/85 max-w-lg mx-auto">
              Intercity buses, domestic flights, helicopter charters, hotels,
              and 4x4 rentals across Nepal.
            </p>
          </div>

          {/* Floating Multi-Modal Unified Search Card */}
          <div className="max-w-4xl mx-auto">
            <UnifiedSearchBar defaultMode="bus" />
          </div>

          {/* Minimal Factual Catalog Coverage Strip (Real Data Counts) */}
          <div className="max-w-2xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-6 pt-1 text-center">
            <div>
              <p className="font-display text-lg sm:text-xl font-bold text-white font-mono">
                {CITY_LIST.length}
              </p>
              <p className="text-[11px] text-white/70 mt-0.5">
                Nepal regions
              </p>
            </div>
            <div>
              <p className="font-display text-lg sm:text-xl font-bold text-white font-mono">
                {HOTELS.length}
              </p>
              <p className="text-[11px] text-white/70 mt-0.5">
                Hotels & lodges
              </p>
            </div>
            <div>
              <p className="font-display text-lg sm:text-xl font-bold text-white font-mono">
                {HELICOPTER_TOURS.length}
              </p>
              <p className="text-[11px] text-white/70 mt-0.5">
                Air charters
              </p>
            </div>
            <div>
              <p className="font-display text-lg sm:text-xl font-bold text-white font-mono">
                {VEHICLE_RENTALS.length}
              </p>
              <p className="text-[11px] text-white/70 mt-0.5">
                Rental vehicles
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Showcase Photo Card & Active Trip Strip */}
      <section className="bg-canvas py-10 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">

          {/* Signature Travel-X Rounded Framed Himalayan Showcase Photo Card */}
          <div className="max-w-5xl mx-auto">
            <div className="relative aspect-[16/10] sm:aspect-[21/10] w-full rounded-2xl overflow-hidden border border-line bg-slate-950">
              <AnimatePresence mode="sync" initial={false}>
                <motion.div
                  key={activeScene.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
                  className="absolute inset-0"
                >
                  <Image
                    src={activeScene.src}
                    alt={activeScene.alt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 1024px"
                    className="object-cover object-center"
                  />
                </motion.div>
              </AnimatePresence>
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-slate-950/20"
              />

              {/* Top-left translucent weather/status pill */}
              <div className="absolute top-3.5 left-3.5 sm:top-5 sm:left-5 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/90 text-slate-900 text-[11px] font-medium backdrop-blur-sm">
                <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                <span>{activeScene.status}</span>
              </div>

              {/* Top-right compact scene switcher */}
              <div className="flex absolute top-3.5 right-3.5 sm:top-5 sm:right-5 items-center gap-1 bg-slate-950/55 backdrop-blur-sm p-1 rounded-full border border-white/15">
                <AnimatedBackground
                  value={activeScene.id}
                  onValueChange={(id) => {
                    const nextIdx = SHOWCASE_SCENES.findIndex((s) => s.id === id);
                    if (nextIdx >= 0) setSceneIdx(nextIdx);
                  }}
                  className="rounded-full bg-white"
                >
                  {SHOWCASE_SCENES.map((scene) => (
                    <button
                      key={scene.id}
                      data-id={scene.id}
                      type="button"
                      className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                        scene.id === activeScene.id
                          ? "text-slate-950"
                          : "text-slate-200 hover:text-white"
                      }`}
                    >
                      {scene.id === "kathmandu"
                        ? "Kathmandu"
                        : scene.id === "pokhara"
                          ? "Pokhara"
                          : "Khumbu"}
                    </button>
                  ))}
                </AnimatedBackground>
              </div>

              {/* Bottom caption + mono elevation/route specs */}
              <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 text-white">
                <Link
                  href={activeScene.href}
                  className="font-display text-lg sm:text-2xl font-semibold tracking-tight hover:underline"
                >
                  {activeScene.label}
                </Link>
                <span className="font-mono text-[11px] sm:text-xs text-slate-200">
                  {activeScene.spec}
                </span>
              </div>
            </div>
          </div>

          {/* Connected Active Trip Companion Strip */}
          {upcomingTrip && (
            <div className="max-w-5xl mx-auto rounded-xl border border-line bg-surface p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-line shrink-0 bg-elevated">
                  <Image
                    src={
                      CITY_MEDIA[upcomingTrip.destination]?.src ??
                      upcomingTrip.coverImage
                    }
                    alt={CITIES[upcomingTrip.destination].name}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px] text-ink-muted font-mono">
                    <CalendarBlank size={13} className="text-brand" />
                    <span>
                      Active trip · {upcomingTrip.startDate} to{" "}
                      {upcomingTrip.endDate}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm sm:text-base font-display font-semibold text-ink">
                    <span>{CITIES[upcomingTrip.origin].name}</span>
                    <ArrowRight size={13} className="text-brand" />
                    <span>{CITIES[upcomingTrip.destination].name}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-secondary">
                    <span className="inline-flex items-center gap-1">
                      <Bus size={13} className="text-brand" />
                      {upcomingTrip.busBookings.length +
                        upcomingTrip.flightBookings.length +
                        (upcomingTrip.helicopterBookings?.length ?? 0)}{" "}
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

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/planner"
                  onClick={() => setActiveTripId(upcomingTrip.id)}
                  className="min-h-[38px] px-3.5 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5"
                >
                  <MapTrifold size={14} className="text-brand" />
                  <span>Itinerary</span>
                </Link>
                <Link
                  href="/my-trips"
                  onClick={() => setActiveTripId(upcomingTrip.id)}
                  className="min-h-[38px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <span>View trip</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. AIR CHARTER · Helicopter tours (Surface Band) */}
      <section className="bg-surface border-t border-line py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                Air charter
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                Helicopter tours
              </h2>
            </div>
            <Link
              href="/helicopters"
              className="min-h-[36px] px-3.5 rounded-full border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5 shrink-0"
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredHelis.map((tour) => (
              <Link
                key={tour.id}
                href={`/helicopters?tour=${tour.slug}`}
                className="group rounded-xl border border-line bg-canvas/40 hover:border-brand overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated">
                    <Image
                      src={tour.image}
                      alt={tour.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-950/75 text-white font-mono text-[10px]">
                      {tour.regionLabel}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-ink">
                      {tour.title}
                    </h3>
                    <p className="text-xs text-ink-secondary line-clamp-2">
                      {tour.shortSummary}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-line bg-surface flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted font-mono">
                    <AirplaneInFlight size={13} className="text-brand" />
                    {formatDuration(tour.durationMinutes)}
                  </span>
                  <span className="font-mono font-semibold text-ink">
                    From {formatNpr(tour.seatSharingPriceNpr)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. LODGES & RETREATS · Hotels & stays (Subtle Band) */}
      <section className="bg-band border-t border-line py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                Lodges & retreats
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                Hotels & stays
              </h2>
            </div>
            <Link
              href="/hotels"
              className="min-h-[36px] px-3.5 rounded-full border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5 shrink-0"
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredHotels.map((hotel) => (
              <Link
                key={hotel.id}
                href={`/hotels/${hotel.slug}`}
                className="group rounded-xl border border-line bg-surface hover:border-brand overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated">
                    <Image
                      src={hotel.heroImage}
                      alt={hotel.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-ink">
                        {hotel.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-ink shrink-0">
                        <Star
                          size={12}
                          weight="fill"
                          className="text-amber-500"
                        />
                        {hotel.guestRating}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {hotel.neighborhood}, {CITIES[hotel.city].name}
                    </p>
                    <p className="text-xs text-ink-secondary line-clamp-2 pt-0.5">
                      {hotel.shortSummary}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="text-ink-muted">
                    {hotel.starCategory}-star
                  </span>
                  <span>
                    <strong className="font-mono text-ink">
                      {formatNpr(hotel.startingPriceNpr)}
                    </strong>{" "}
                    <span className="text-ink-muted">/ night</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. ROADS & TRANSITS · Bus & overland (Surface Band) */}
      <section className="bg-surface border-t border-line py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                Roads & transits
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                Bus & overland
              </h2>
            </div>
            <Link
              href="/travel"
              className="min-h-[36px] px-3.5 rounded-full border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5 shrink-0"
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="rounded-xl border border-line bg-canvas/40 divide-y divide-line">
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
                  className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-surface/80"
                >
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
        </div>
      </section>

      {/* 5. SELF-DRIVE & CHAUFFEURED · Vehicle rentals (Subtle Band) */}
      <section className="bg-band border-t border-line py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                Self-drive & chauffeured
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                Vehicle rentals
              </h2>
            </div>
            <Link
              href="/rentals"
              className="min-h-[36px] px-3.5 rounded-full border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5 shrink-0"
            >
              <span>View all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredVehicles.map((vehicle) => (
              <Link
                key={vehicle.id}
                href={`/rentals?vehicle=${vehicle.slug}`}
                className="group rounded-xl border border-line bg-surface hover:border-brand overflow-hidden flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated">
                    <Image
                      src={vehicle.image}
                      alt={vehicle.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-surface/90 text-ink font-mono text-[10px] font-medium">
                      {vehicle.category}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="font-display text-base font-semibold text-ink">
                      {vehicle.name}
                    </h3>
                    <p className="text-xs text-ink-secondary line-clamp-2">
                      {vehicle.idealFor}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-line flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-ink-muted">
                    <CarProfile size={14} className="text-brand" />
                    {vehicle.seats} seats · {vehicle.transmission}
                  </span>
                  <span>
                    <strong className="font-mono text-ink">
                      {formatNpr(vehicle.dailyRateNpr)}
                    </strong>{" "}
                    <span className="text-ink-muted">/ day</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. DESTINATIONS · Explore Nepal (Surface Band) */}
      <section className="bg-surface border-t border-line py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                Destination guides
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                Explore Nepal
              </h2>
            </div>
            <Link
              href="/explore"
              className="min-h-[36px] px-3.5 rounded-full border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5 shrink-0"
            >
              <span>Explore all</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-4 px-4 no-scrollbar sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 sm:gap-5">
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
                  className="group min-w-[265px] snap-start sm:min-w-0 rounded-xl border border-line bg-canvas/40 overflow-hidden hover:border-brand transition-colors block"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated">
                    <Image
                      src={media.src}
                      alt={media.alt}
                      fill
                      sizes="(max-width: 640px) 265px, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </div>
                  <div className="p-4 bg-surface space-y-2">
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
        </div>
      </section>

      {/* 7. Travel-X Architectural 3-Pillar Strip */}
      <section className="bg-band border-t border-line py-14 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          <div className="lg:col-span-4 space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
              Platform standards
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink leading-tight">
              Three pillars of connected Nepal travel
            </h2>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
            {PILLARS.map((pillar) => (
              <div key={pillar.number} className="space-y-2.5">
                <span className="font-mono text-xs text-ink-muted block">
                  {pillar.number}
                </span>
                <h3 className="font-display text-base font-semibold text-ink">
                  {pillar.title}
                </h3>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
