"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AirplaneInFlight,
  AirplaneTilt,
  ArrowRight,
  Bed,
  Bus,
  CarProfile,
  Clock,
  MagnifyingGlass,
  Mountains,
  Star,
} from "@phosphor-icons/react";
import {
  UnifiedSearchBar,
  type SearchMode,
} from "@/components/search/UnifiedSearchBar";
import { HeroBackgroundVideo } from "@/components/home/HeroBackgroundVideo";
import { BottomSheetModal } from "@/components/ui/primitives";
import { useTrip } from "@/components/providers/TripProvider";
import { getCityName, useCities } from "@/lib/api/cities";
import { fetchHotels } from "@/lib/api/hotels";
import { fetchHelicopters } from "@/lib/api/helicopters";
import { fetchRentals } from "@/lib/api/rentals";
import { fetchDestinations } from "@/lib/api/destinations";
import { useApiQuery } from "@/lib/api/useApiQuery";
import { CITY_MEDIA, HELICOPTER_MEDIA, ROUTE_MEDIA } from "@/lib/config/media";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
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
  const { searchQuery } = useTrip();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileSearchMode, setMobileSearchMode] = useState<SearchMode>("bus");

  const { data: citiesData } = useCities();
  const citiesMap = citiesData?.cities;
  const { data: hotelsData } = useApiQuery("home:hotels", (signal) =>
    fetchHotels({ pageSize: 12 }, signal)
  );
  const { data: heliData } = useApiQuery("home:helicopters", (signal) =>
    fetchHelicopters({ pageSize: 8 }, signal)
  );
  const { data: rentalsData } = useApiQuery("home:rentals", (signal) =>
    fetchRentals({ pageSize: 8 }, signal)
  );
  const { data: destinationsData } = useApiQuery("home:destinations", (signal) =>
    fetchDestinations({}, signal)
  );

  const openMobileSearch = (mode: SearchMode) => {
    setMobileSearchMode(mode);
    setMobileSearchOpen(true);
  };

  const helicopters = useMemo(() => heliData?.items ?? [], [heliData]);
  const hotels = hotelsData?.items ?? [];
  const rentals = rentalsData?.items ?? [];
  const places = useMemo(() => destinationsData?.places ?? [], [destinationsData]);

  const featuredDestinations = useMemo(() => {
    const cityInfo = (id: CityId) => citiesMap?.[id];
    const placeCount = (id: CityId) =>
      places.filter((p) => p.city === id).length;
    const firstHeli = helicopters[0];

    return [
      {
        id: "kathmandu",
        name: getCityName(citiesMap, "kathmandu"),
        region: cityInfo("kathmandu")?.region ?? "Kathmandu Valley",
        elevation: `${(cityInfo("kathmandu")?.elevationMeters ?? 1400).toLocaleString()} m`,
        summary:
          cityInfo("kathmandu")?.tagline ??
          "Durbar squares, Buddhist stupas, markets, and valley neighborhoods",
        season: cityInfo("kathmandu")?.bestSeason ?? "Oct - Dec, Mar - May",
        image: CITY_MEDIA.kathmandu.src,
        alt: CITY_MEDIA.kathmandu.alt,
        href: "/explore?city=kathmandu",
        meta: `${placeCount("kathmandu")} places`,
        spanClass: "lg:col-span-7",
      },
      {
        id: "pokhara",
        name: getCityName(citiesMap, "pokhara"),
        region: cityInfo("pokhara")?.region ?? "Gandaki",
        elevation: `${(cityInfo("pokhara")?.elevationMeters ?? 822).toLocaleString()} m`,
        summary:
          cityInfo("pokhara")?.tagline ??
          "Phewa Lake, Sarangkot viewpoints, and Annapurna trailheads",
        season: cityInfo("pokhara")?.bestSeason ?? "Sep - May",
        image: CITY_MEDIA.pokhara.src,
        alt: CITY_MEDIA.pokhara.alt,
        href: "/explore?city=pokhara",
        meta: `${placeCount("pokhara")} places`,
        spanClass: "lg:col-span-5",
      },
      {
        id: "everest-khumbu",
        name: "Everest & Khumbu",
        region: "Solukhumbu",
        elevation: "5,364 m",
        summary:
          "High-altitude helicopter flights over Lukla, Syangboche, and Kala Patthar",
        season: "Oct - Dec, Mar - May",
        image:
          firstHeli?.image ?? HELICOPTER_MEDIA["heli-everest-flyover"].src,
        alt: "High-altitude Himalayan peaks along the Everest and Khumbu corridor",
        href: `/helicopters/${firstHeli?.slug ?? "everest-base-camp-kala-patthar"}`,
        meta: "Air charter",
        spanClass: "lg:col-span-4",
      },
      {
        id: "mustang",
        name: getCityName(citiesMap, "mustang"),
        region: cityInfo("mustang")?.region ?? "Trans-Himalayan",
        elevation: `${(cityInfo("mustang")?.elevationMeters ?? 2743).toLocaleString()} m`,
        summary:
          cityInfo("mustang")?.tagline ??
          "Kali Gandaki canyon, Muktinath, and Lo Manthang trails",
        season: cityInfo("mustang")?.bestSeason ?? "Apr - Nov",
        image: CITY_MEDIA.mustang.src,
        alt: CITY_MEDIA.mustang.alt,
        href: "/explore?city=mustang",
        meta: `${placeCount("mustang")} places`,
        spanClass: "lg:col-span-4",
      },
      {
        id: "chitwan",
        name: getCityName(citiesMap, "chitwan"),
        region: cityInfo("chitwan")?.region ?? "Terai",
        elevation: `${(cityInfo("chitwan")?.elevationMeters ?? 150).toLocaleString()} m`,
        summary:
          cityInfo("chitwan")?.tagline ??
          "Chitwan National Park, Rapti River canoeing, and Sauraha",
        season: cityInfo("chitwan")?.bestSeason ?? "Oct - Mar",
        image: CITY_MEDIA.chitwan.src,
        alt: CITY_MEDIA.chitwan.alt,
        href: "/explore?city=chitwan",
        meta: `${placeCount("chitwan")} places`,
        spanClass: "lg:col-span-4",
      },
      {
        id: "nagarkot",
        name: getCityName(citiesMap, "nagarkot"),
        region: cityInfo("nagarkot")?.region ?? "Bagmati Ridge",
        elevation: `${(cityInfo("nagarkot")?.elevationMeters ?? 2175).toLocaleString()} m`,
        summary:
          cityInfo("nagarkot")?.tagline ??
          "Himalayan sunrise ridge and forest walking trails",
        season: cityInfo("nagarkot")?.bestSeason ?? "Oct - Apr",
        image: CITY_MEDIA.nagarkot.src,
        alt: CITY_MEDIA.nagarkot.alt,
        href: "/explore?city=nagarkot",
        meta: `${placeCount("nagarkot")} places`,
        spanClass: "lg:col-span-6",
        horizontal: true,
      },
      {
        id: "lumbini",
        name: getCityName(citiesMap, "lumbini"),
        region: cityInfo("lumbini")?.region ?? "Rupandehi",
        elevation: `${(cityInfo("lumbini")?.elevationMeters ?? 150).toLocaleString()} m`,
        summary:
          cityInfo("lumbini")?.tagline ??
          "Maya Devi Temple, Ashoka Pillar, and monastic zone",
        season: cityInfo("lumbini")?.bestSeason ?? "Oct - Mar",
        image: CITY_MEDIA.lumbini.src,
        alt: CITY_MEDIA.lumbini.alt,
        href: "/explore?city=lumbini",
        meta: `${placeCount("lumbini")} places`,
        spanClass: "lg:col-span-6",
        horizontal: true,
      },
    ];
  }, [citiesMap, helicopters, places]);

  const leadHeli = helicopters[0];
  const companionHelis = helicopters.slice(1, 3);
  const featuredHotels = [hotels[0], hotels[3], hotels[4], hotels[7]].filter(
    Boolean
  );
  const featuredVehicles = rentals.slice(0, 4);

  return (
    <div className="bg-canvas text-ink">
      {/* 1. Editorial Studio-Proof Hero with Quote & Live Playing Video */}
      <section
        id="hero-section"
        className="relative flex min-h-[calc(100dvh-4rem)] flex-col justify-start overflow-x-clip border-b border-line bg-canvas pt-16 pb-32 sm:justify-center sm:py-10 lg:py-12"
      >
        <div
          aria-hidden="true"
          className="studio-proof studio-proof-fade pointer-events-none absolute inset-x-0 top-0 h-[440px]"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-start px-4 sm:justify-center sm:px-10 lg:px-16">
          <div className="grid gap-4 sm:gap-5 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-8">
              <h1 className="max-w-[18ch] font-display font-normal text-[2.25rem] text-ink leading-[1.06] tracking-[-0.025em] sm:text-6xl lg:text-[4.25rem] xl:text-[4.75rem]">
                Book travel across Nepal.
              </h1>
            </div>
            <div className="space-y-3.5 lg:col-span-4 lg:pb-1.5">
              <div aria-hidden="true" className="studio-guide w-12" />
              <p className="max-w-[34ch] text-base text-ink-secondary leading-[1.6]">
                Find discounted air tickets, hotels, tours, activities, and
                rentals all over Nepal. Book with confidence.
              </p>
            </div>
          </div>

          <div className="mt-6 sm:mt-7 lg:mt-8">
            <figure className="studio-crop">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[2px] border border-ink/15 bg-ink sm:aspect-[21/9] lg:min-h-[420px] xl:min-h-[480px]">
                <HeroBackgroundVideo />
              </div>
            </figure>

            {/* Overlapping Studio-Sheet Search Bar */}
            <div className="relative z-20 mx-auto mt-6 w-full sm:-mt-10 sm:max-w-[96%] lg:-mt-14 lg:max-w-[94%]">
              {/* Mobile: Centered rounded outer navigation div (inner buttons untouched) */}
              <div className="sm:hidden studio-sheet mx-auto w-full max-w-sm !rounded-2xl p-3.5 space-y-3">
                <button
                  type="button"
                  onClick={() => openMobileSearch("bus")}
                  aria-label="Search travel across Nepal"
                  className="w-full min-h-[48px] px-3.5 py-2 rounded-[2px] border border-line bg-canvas flex items-center justify-between gap-3 text-left active:scale-[0.99] transition-transform cursor-pointer"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-[2px] bg-brand text-brand-fg flex items-center justify-center shrink-0">
                      <MagnifyingGlass size={15} weight="bold" />
                    </span>
                    <span className="text-sm font-medium text-ink truncate">
                      {getCityName(citiesMap, searchQuery.origin)} to{" "}
                      {getCityName(citiesMap, searchQuery.destination)}
                    </span>
                  </span>
                  <ArrowRight size={15} className="text-ink-secondary shrink-0" />
                </button>

                <div className="grid grid-cols-5 gap-2">
                  {(
                    [
                      { id: "bus", label: "Buses", icon: Bus },
                      { id: "flight", label: "Flights", icon: AirplaneTilt },
                      { id: "hotel", label: "Hotels", icon: Bed },
                      { id: "helicopter", label: "Heli", icon: AirplaneInFlight },
                      { id: "rental", label: "Rentals", icon: CarProfile },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openMobileSearch(item.id)}
                        aria-label={`Search ${item.label}`}
                        className="min-h-[44px] rounded-[2px] border border-line bg-surface hover:border-ink/40 hover:bg-band text-ink flex flex-col items-center justify-center gap-0.5 py-1.5 transition-colors cursor-pointer"
                      >
                        <Icon size={17} weight="regular" />
                        <span className="text-[11px] font-medium text-ink-secondary">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tablet & Desktop: Full inline multi-modal search sheet */}
              <div className="hidden sm:block studio-sheet px-5 py-4 lg:px-7 lg:py-5">
                <UnifiedSearchBar defaultMode="hotel" embedded />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. OnceNepal Editorial Category Directory Ledger */}
      <section className="bg-canvas py-14 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-10 lg:px-16">
          <div className="grid gap-5 pb-10 sm:gap-6 sm:pb-12 lg:grid-cols-12 lg:items-end lg:pb-14">
            <div className="lg:col-span-5">
              <h2 className="max-w-[14ch] font-display font-normal text-3xl text-ink leading-[1.06] tracking-[-0.022em] sm:text-5xl">
                Curated across 5 categories.
              </h2>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-4 lg:col-span-7">
              <p className="max-w-[44ch] text-base text-ink-secondary leading-relaxed">
                Every hotel, flight route, bus operator, helicopter charter, and
                rental is verified directly before publication.
              </p>
              <Link
                href="/listings"
                className="studio-link shrink-0 font-medium text-sm"
              >
                Browse full directory
              </Link>
            </div>
          </div>

          <div className="divide-y divide-line border-ink border-t border-b">
            {[
              {
                name: "Hotels & Stays",
                description:
                  "Hotels, boutique lodges, teahouses, and resorts across Nepal.",
                href: "/hotels",
                count: `${hotels.length || 0} listed`,
              },
              {
                name: "Flights & Bus Tickets",
                description:
                  "Domestic flights and tourist buses connecting major Nepal hubs.",
                href: "/travel",
                count: `${POPULAR_ROUTES.length} routes`,
              },
              {
                name: "Vehicle Rentals",
                description:
                  "Cars, 4x4 SUVs, motorbikes, and chauffeured vans for Nepal roads.",
                href: "/rentals",
                count: `${rentals.length || 0} listed`,
              },
              {
                name: "Destinations & Activities",
                description:
                  "Guided treks, cultural tours, viewpoints, and local experiences.",
                href: "/explore",
                count: `${places.length || 0} places`,
              },
              {
                name: "Helicopter Charters",
                description:
                  "Scenic mountain flights and Everest, Annapurna, and Langtang charters.",
                href: "/helicopters",
                count: `${helicopters.length || 0} listed`,
              },
            ].map((category) => (
              <Link
                key={category.name}
                href={category.href}
                className="group grid min-h-14 items-baseline gap-3 px-2 py-5 transition-colors duration-150 ease-out hover:bg-band/70 sm:px-3 sm:py-7 lg:grid-cols-12 lg:gap-8"
              >
                <h3 className="font-display font-normal text-2xl text-ink tracking-[-0.01em] decoration-brand underline-offset-4 group-hover:underline sm:text-[1.75rem] lg:col-span-4">
                  {category.name}
                </h3>
                <p className="max-w-[54ch] text-base text-ink-secondary leading-relaxed lg:col-span-6">
                  {category.description}
                </p>
                <span className="text-ink-muted text-sm tabular-nums lg:col-span-2 lg:text-end font-mono">
                  {category.count}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <BottomSheetModal
        open={mobileSearchOpen}
        onClose={() => setMobileSearchOpen(false)}
        title="Plan your journey"
        subtitle="Buses, flights, helicopters, hotels & rentals"
      >
        <UnifiedSearchBar
          key={mobileSearchMode}
          defaultMode={mobileSearchMode}
          embedded
          onSearchSubmit={() => setMobileSearchOpen(false)}
        />
      </BottomSheetModal>

      {/* 3. Explore Nepal — Editorial Asymmetric Destination Bento */}
      <section className="bg-band border-t border-line py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl sm:text-5xl font-normal text-ink leading-[1.06] tracking-[-0.022em]">
              Explore Nepal by region
            </h2>
            <Link
              href="/explore"
              className="studio-link shrink-0 font-medium text-sm"
            >
              All destinations
            </Link>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-6 pt-2 pb-3 -mx-4 px-4 no-scrollbar sm:overflow-visible sm:snap-none sm:mx-0 sm:px-0 sm:pt-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-12 sm:gap-7">
            {featuredDestinations.map((dest) => (
              <Link
                key={dest.id}
                href={dest.href}
                className={`group studio-sheet studio-sheet-hover studio-crop min-w-[275px] snap-start sm:min-w-0 ${dest.spanClass} overflow-visible ${dest.horizontal
                  ? "flex flex-col sm:grid sm:grid-cols-12"
                  : "flex flex-col"
                  }`}
              >
                <div
                  className={`relative overflow-hidden bg-elevated rounded-t-[2px] ${dest.horizontal
                    ? "aspect-[16/10] sm:aspect-auto sm:col-span-5 sm:h-full sm:rounded-t-none sm:rounded-l-[2px] min-h-[168px]"
                    : dest.spanClass === "lg:col-span-7"
                      ? "aspect-[16/10] lg:aspect-[16/9]"
                      : "aspect-[16/10]"
                    }`}
                >
                  <Image
                    src={dest.image}
                    alt={dest.alt}
                    fill
                    loading={dest.id === "everest-khumbu" ? "eager" : undefined}
                    sizes={
                      dest.spanClass === "lg:col-span-7"
                        ? "(max-width: 1024px) 100vw, 58vw"
                        : "(max-width: 640px) 275px, 33vw"
                    }
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </div>

                <div
                  className={`p-4 sm:p-5 flex flex-col justify-between gap-3 ${dest.horizontal ? "sm:col-span-7" : "flex-1"
                    }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-display text-lg sm:text-xl font-medium text-ink group-hover:text-brand transition-colors">
                        {dest.name}
                      </h3>
                      <span className="font-mono text-xs text-ink-muted inline-flex items-center gap-1 shrink-0">
                        <Mountains size={13} className="text-terracotta" />
                        {dest.elevation}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2">
                      {dest.summary}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-ink-muted pt-2 border-t border-line">
                    <span>{dest.season}</span>
                    <span className="font-medium text-ink">{dest.meta}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Helicopter Experiences — Lead Feature Split + Two Companion Charters */}
      <section className="bg-canvas border-t border-line py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl sm:text-5xl font-normal text-ink leading-[1.06] tracking-[-0.022em]">
              Helicopter expeditions
            </h2>
            <Link
              href="/helicopters"
              className="studio-link shrink-0 font-medium text-sm"
            >
              All charters
            </Link>
          </div>

          <div className="space-y-7">
            {/* Lead Feature Charter */}
            {leadHeli && (
              <Link
                href={`/helicopters/${leadHeli.slug}`}
                className="group studio-sheet studio-sheet-hover studio-crop grid grid-cols-1 lg:grid-cols-12"
              >
                <div className="lg:col-span-7 relative aspect-[16/10] lg:aspect-auto lg:min-h-[320px] overflow-hidden bg-elevated rounded-t-[2px] lg:rounded-t-none lg:rounded-l-[2px]">
                  <Image
                    src={leadHeli.image}
                    alt={leadHeli.title}
                    fill
                    loading="eager"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </div>

                <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted font-mono">
                      <span>{leadHeli.regionLabel}</span>
                      <span>{formatDuration(leadHeli.durationMinutes)}</span>
                    </div>
                    <h3 className="font-display text-2xl font-medium text-ink leading-snug group-hover:text-brand transition-colors">
                      {leadHeli.title}
                    </h3>
                    <p className="text-sm text-ink-secondary leading-relaxed">
                      {leadHeli.shortSummary}
                    </p>
                    <p className="text-xs text-ink-muted pt-1">
                      Route: {leadHeli.routeStops.join(" -> ")}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-line flex items-end justify-between gap-4">
                    <div>
                      <span className="text-xs text-ink-muted block">
                        Seat-sharing from
                      </span>
                      <span className="font-mono text-lg font-semibold text-ink">
                        {formatNpr(leadHeli.seatSharingPriceNpr)}
                      </span>
                    </div>
                    <span className="studio-btn-primary px-5">
                      View charter
                    </span>
                  </div>
                </div>
              </Link>
            )}

            {/* Companion Charters: Annapurna & Mustang */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {companionHelis.map((tour) => (
                <Link
                  key={tour.id}
                  href={`/helicopters/${tour.slug}`}
                  className="group studio-sheet studio-sheet-hover studio-crop grid grid-cols-1 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5 relative aspect-[16/10] sm:aspect-auto sm:min-h-[190px] overflow-hidden bg-elevated rounded-t-[2px] sm:rounded-t-none sm:rounded-l-[2px]">
                    <Image
                      src={tour.image}
                      alt={tour.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </div>
                  <div className="sm:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-ink-muted font-mono">
                        <span>{tour.regionLabel}</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} />
                          {formatDuration(tour.durationMinutes)}
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-medium text-ink group-hover:text-brand transition-colors">
                        {tour.title}
                      </h3>
                      <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                        {tour.shortSummary}
                      </p>
                    </div>
                    <div className="pt-2.5 border-t border-line flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1 text-ink-muted">
                        <AirplaneInFlight size={13} className="text-brand" />
                        {tour.aircraft.split(" ")[0]}
                      </span>
                      <span className="font-mono font-semibold text-ink">
                        From {formatNpr(tour.seatSharingPriceNpr)}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Hotels & Stays — Two-Column Editorial Property Rows */}
      <section className="bg-band border-t border-line py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl sm:text-5xl font-normal text-ink leading-[1.06] tracking-[-0.022em]">
              Selected stays and lodges.
            </h2>
            <Link
              href="/hotels"
              className="studio-link shrink-0 font-medium text-sm"
            >
              View all hotels
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
            {featuredHotels.map((hotel) => (
              <Link
                key={hotel.id}
                href={`/hotels/${hotel.slug}`}
                className="group studio-sheet studio-sheet-hover studio-crop grid grid-cols-1 sm:grid-cols-12"
              >
                <div className="sm:col-span-5 relative aspect-[16/10] sm:aspect-auto sm:min-h-[196px] overflow-hidden bg-elevated rounded-t-[2px] sm:rounded-t-none sm:rounded-l-[2px]">
                  <Image
                    src={hotel.heroImage}
                    alt={hotel.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 25vw"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </div>
                <div className="sm:col-span-7 p-4 sm:p-5 bg-surface flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-lg font-medium text-ink group-hover:text-brand transition-colors">
                        {hotel.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-ink shrink-0 pt-0.5">
                        <Star
                          size={12}
                          weight="fill"
                          className="text-terracotta"
                        />
                        {hotel.guestRating}
                      </span>
                    </div>
                    <p className="text-xs text-ink-muted">
                      {hotel.starCategory}-star, {hotel.neighborhood},{" "}
                      {getCityName(citiesMap, hotel.city)}
                    </p>
                    <p className="text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {hotel.shortSummary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                    <span>
                      <strong className="font-mono text-sm text-ink">
                        {formatNpr(hotel.startingPriceNpr)}
                      </strong>{" "}
                      <span className="text-ink-muted">/ night</span>
                    </span>
                    <span className="font-medium text-brand inline-flex items-center gap-1">
                      View rooms
                      <ArrowRight size={12} />
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Bus & Domestic Flights — Intercity Route Comparison Ledger */}
      <section className="bg-canvas border-t border-line py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl sm:text-5xl font-normal text-ink leading-[1.06] tracking-[-0.022em]">
              Intercity buses &amp; domestic flights
            </h2>
            <Link
              href="/travel"
              className="studio-link shrink-0 font-medium text-sm"
            >
              All routes
            </Link>
          </div>

          <div className="border-ink border-t border-b divide-y divide-line">
            {POPULAR_ROUTES.map((route) => {
              const routeImg =
                ROUTE_MEDIA[route.mediaKey] ?? CITY_MEDIA[route.destination];
              const origCode =
                citiesMap?.[route.origin]?.airportCode ??
                getCityName(citiesMap, route.origin).slice(0, 3).toUpperCase();
              const destCode =
                citiesMap?.[route.destination]?.airportCode ??
                getCityName(citiesMap, route.destination).slice(0, 3).toUpperCase();

              return (
                <div
                  key={`${route.origin}-${route.destination}`}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-canvas/50 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-[260px]">
                    <div className="relative w-16 h-12 rounded-lg overflow-hidden border border-line shrink-0 bg-elevated">
                      <Image
                        src={routeImg.src}
                        alt={routeImg.alt}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <span className="font-display text-base font-medium text-ink block">
                        {getCityName(citiesMap, route.origin)} to{" "}
                        {getCityName(citiesMap, route.destination)}
                      </span>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-ink-muted mt-0.5">
                        <span>{origCode}</span>
                        <span
                          aria-hidden="true"
                          className="w-6 h-px bg-line-strong inline-block"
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
                        from{" "}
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
                          className="text-terracotta"
                        />
                        <span>
                          <strong className="font-mono text-ink">
                            {route.flightDuration}
                          </strong>{" "}
                          from{" "}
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
                      className="min-h-[38px] px-3.5 rounded-none border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <Bus size={14} className="text-brand" />
                      <span>Buses</span>
                    </Link>
                    {route.flightFromNpr && (
                      <Link
                        href={`/travel?origin=${route.origin}&destination=${route.destination}&mode=flight`}
                        className="min-h-[38px] px-3.5 rounded-none border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                      >
                        <AirplaneTilt size={14} className="text-terracotta" />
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

      {/* 7. Vehicle Rentals — 4-Column Compact Fleet Discovery */}
      <section className="bg-band border-t border-line py-14 sm:py-20 lg:py-24">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-16 space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-3xl sm:text-5xl font-normal text-ink leading-[1.06] tracking-[-0.022em]">
              Self-drive &amp; chauffeured vehicles
            </h2>
            <Link
              href="/rentals"
              className="studio-link shrink-0 font-medium text-sm"
            >
              Full fleet
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
            {featuredVehicles.map((vehicle) => (
              <Link
                key={vehicle.id}
                href={`/rentals?vehicle=${vehicle.slug}`}
                className="group studio-sheet studio-sheet-hover studio-crop flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated rounded-t-[2px]">
                    <Image
                      src={vehicle.image}
                      alt={vehicle.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </div>
                  <div className="p-4 space-y-1.5 bg-surface">
                    <span className="text-[11px] font-medium text-terracotta block">
                      {vehicle.category}
                    </span>
                    <h3 className="font-display text-base font-medium text-ink group-hover:text-brand transition-colors">
                      {vehicle.name}
                    </h3>
                    <p className="text-xs text-ink-muted inline-flex items-center gap-1.5">
                      <CarProfile size={13} className="text-brand" />
                      {vehicle.seats} seats, {vehicle.transmission}
                    </p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-line bg-surface flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-ink">
                    {formatNpr(vehicle.dailyRateNpr)}
                  </span>
                  <span className="text-ink-muted">/ day</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
