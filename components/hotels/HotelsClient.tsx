"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MagnifyingGlass, Star } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";
import { getCityName, useCities } from "@/lib/api/cities";
import { fetchHotels } from "@/lib/api/hotels";
import { useApiQuery } from "@/lib/api/useApiQuery";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";
import { HOTEL_MEDIA } from "@/lib/config/media";
import { formatNpr } from "@/lib/services/travelService";
import type { CityId } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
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

const HOTEL_AMENITIES = [
  "Pool",
  "Breakfast",
  "Wi-Fi",
  "Spa",
  "Airport Pickup",
];

const PAGE_SIZE = 12;

export function HotelsClient() {
  const urlParams = useSearchParams();
  const { searchQuery, updateSearchQuery } = useTrip();

  const { data: citiesData } = useCities();
  const cityList = citiesData?.list ?? [];
  const citiesMap = citiesData?.cities;

  const urlKey = urlParams.toString();
  const urlCity = urlParams.get("city") as CityId | null;

  const [cityChoice, setCityChoice] = useState<{
    key: string;
    city: CityId | "all";
  } | null>(null);

  const selectedCity: CityId | "all" =
    cityChoice && cityChoice.key === urlKey
      ? cityChoice.city
      : urlCity && (!citiesMap || citiesMap[urlCity])
        ? urlCity
        : searchQuery.destination || "all";

  const [starFilter, setStarFilter] = useState<"all" | 3 | 4 | 5>("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [keyword, setKeyword] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [page, setPage] = useState(1);

  const minPriceNum = minPrice.trim() ? Number(minPrice) : undefined;
  const hotelsQueryKey = JSON.stringify({
    city: selectedCity,
    stars: starFilter,
    minPrice: minPriceNum,
    maxPrice,
    q: keyword.trim(),
    amenities: selectedAmenities,
    page,
    pageSize: PAGE_SIZE,
  });

  const { data: hotelsResult, isLoading: isHotelsLoading } = useApiQuery(
    `hotels:${hotelsQueryKey}`,
    (signal) =>
      fetchHotels(
        {
          city: selectedCity,
          stars: starFilter,
          minPrice: minPriceNum,
          maxPrice,
          q: keyword.trim(),
          amenities: selectedAmenities,
          page,
          pageSize: PAGE_SIZE,
        },
        signal
      )
  );

  const paginatedHotels = hotelsResult?.items ?? [];
  const totalHotels = hotelsResult?.pagination?.total ?? paginatedHotels.length;
  const totalPages = hotelsResult?.pagination?.totalPages ?? 1;
  const safePage = hotelsResult?.pagination?.page ?? page;

  const resetFilters = () => {
    setCityChoice({ key: urlKey, city: "all" });
    setStarFilter("all");
    setMinPrice("");
    setMaxPrice(25000);
    setKeyword("");
    setSelectedAmenities([]);
    setPage(1);
  };

  const sidebar = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="htl-search">Search</Label>
        <div className="relative">
          <MagnifyingGlass
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
          />
          <Input
            id="htl-search"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Name, area, or amenity"
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="htl-city">City</Label>
        <select
          id="htl-city"
          value={selectedCity}
          onChange={(e) => {
            const val = e.target.value as CityId | "all";
            setCityChoice({ key: urlKey, city: val });
            if (val !== "all") updateSearchQuery({ destination: val });
            setPage(1);
          }}
          className={fieldInputClass}
        >
          <option value="all">All destinations</option>
          {cityList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="htl-checkin">Check-in</Label>
          <input
            id="htl-checkin"
            type="date"
            value={searchQuery.departureDate}
            onChange={(e) => updateSearchQuery({ departureDate: e.target.value })}
            className={`${fieldInputClass} font-mono text-xs px-2`}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="htl-checkout">Check-out</Label>
          <input
            id="htl-checkout"
            type="date"
            value={searchQuery.returnDate}
            min={searchQuery.departureDate}
            onChange={(e) => updateSearchQuery({ returnDate: e.target.value })}
            className={`${fieldInputClass} font-mono text-xs px-2`}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Price Range (NPR / night)</Label>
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
              setMaxPrice(Number(e.target.value) || 25000);
              setPage(1);
            }}
            placeholder="Max"
          />
        </div>
        <div className="pt-1 flex items-center justify-between text-xs text-ink-muted">
          <span>Cap:</span>
          <AnimatedNumber
            value={maxPrice}
            format={formatNpr}
            className="font-mono font-medium text-ink"
          />
        </div>
        <input
          id="htl-budget"
          type="range"
          min={4500}
          max={25000}
          step={500}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setPage(1);
          }}
          className="accent-brand cursor-pointer w-full"
        />
      </div>

      <Separator />

      <div className="space-y-2">
        <Label>Star Rating</Label>
        <div className="flex flex-wrap gap-1.5">
          {(["all", 5, 4, 3] as const).map((st) => (
            <FilterChip
              key={String(st)}
              active={starFilter === st}
              onClick={() => {
                setStarFilter(st);
                setPage(1);
              }}
            >
              {st === "all" ? "Any" : `${st}-star`}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Property Amenities</Label>
        <div className="space-y-2">
          {HOTEL_AMENITIES.map((am) => (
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
    </div>
  );

  return (
    <DirectorySidebarLayout
      title={
        selectedCity === "all"
          ? "Hotels & Stays"
          : `Hotels in ${getCityName(citiesMap, selectedCity)}`
      }
      subtitle="Heritage courtyard inns, lakeside resorts, and alpine lodges across Nepal."
      sidebar={sidebar}
      mobileFilterCount={
        (starFilter !== "all" ? 1 : 0) +
        (keyword ? 1 : 0) +
        selectedAmenities.length
      }
      onResetFilters={resetFilters}
      resultCount={totalHotels}
      pagination={{
        page: safePage,
        totalPages,
        onPageChange: setPage,
      }}
    >
      {/* Horizontal Property Listing Rows */}
      {isHotelsLoading && !hotelsResult ? (
        <DirectoryViewSkeleton />
      ) : paginatedHotels.length === 0 ? (
        <EmptyState
          title="No hotels match these filters."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <motion.div layout className="space-y-4">
          <AnimatePresence mode="popLayout" initial={false}>
          {paginatedHotels.map((hotel) => {
            const heroAlt =
              HOTEL_MEDIA[hotel.id]?.hero.alt ??
              `${hotel.name} in ${getCityName(citiesMap, hotel.city)}`;
            return (
              <motion.article
                key={hotel.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                className="group rounded-xl border border-line bg-surface overflow-hidden grid grid-cols-1 sm:grid-cols-12 hover:border-brand transition-colors"
              >
                <Link
                  href={`/hotels/${hotel.slug}`}
                  className="sm:col-span-4 relative h-48 sm:h-full min-h-[180px] bg-elevated overflow-hidden block"
                >
                  <Image
                    src={hotel.heroImage}
                    alt={heroAlt}
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                  />
                </Link>

                <div className="sm:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <Link
                          href={`/hotels/${hotel.slug}`}
                          className="text-base sm:text-lg font-semibold text-ink hover:text-brand"
                        >
                          {hotel.name}
                        </Link>
                        <p className="text-xs text-ink-secondary mt-0.5">
                          {hotel.starCategory}-star · {hotel.neighborhood},{" "}
                          {getCityName(citiesMap, hotel.city)}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink shrink-0">
                        <Star
                          size={13}
                          weight="fill"
                          className="text-terracotta"
                        />
                        {hotel.guestRating}{" "}
                        <span className="text-ink-muted">
                          ({hotel.reviewCount})
                        </span>
                      </span>
                    </div>

                    <p className="text-sm text-ink-secondary">
                      {hotel.shortSummary}
                    </p>

                    <p className="text-xs text-ink-muted pt-0.5">
                      {hotel.amenities.slice(0, 4).join(" · ")}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-4">
                    <div>
                      <span className="font-mono text-base font-semibold text-ink">
                        {formatNpr(hotel.startingPriceNpr)}
                      </span>
                      <span className="text-xs text-ink-muted"> / night</span>
                    </div>

                    <Link
                      href={`/hotels/${hotel.slug}`}
                      className="min-h-[40px] px-4 rounded-none bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center whitespace-nowrap"
                    >
                      View rooms
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
          </AnimatePresence>
        </motion.div>
      )}
    </DirectorySidebarLayout>
  );
}
