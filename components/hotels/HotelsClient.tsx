"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Faders, MagnifyingGlass, Star } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";
import { CITIES, CITY_LIST } from "@/lib/data/cities";
import { HOTELS } from "@/lib/data/hotels";
import { HOTEL_MEDIA } from "@/lib/config/media";
import { formatNpr } from "@/lib/services/travelService";
import type { CityId } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import {
  BottomSheetModal,
  Button,
  EmptyState,
  FilterChip,
  fieldInputClass,
} from "@/components/ui/primitives";

export function HotelsClient() {
  const urlParams = useSearchParams();
  const { searchQuery, updateSearchQuery } = useTrip();

  const urlKey = urlParams.toString();
  const urlCity = urlParams.get("city") as CityId | null;

  const [cityChoice, setCityChoice] = useState<{
    key: string;
    city: CityId | "all";
  } | null>(null);

  const selectedCity: CityId | "all" =
    cityChoice && cityChoice.key === urlKey
      ? cityChoice.city
      : urlCity && CITIES[urlCity]
        ? urlCity
        : searchQuery.destination || "all";

  const [starFilter, setStarFilter] = useState<"all" | 3 | 4 | 5>("all");
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [keyword, setKeyword] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const filteredHotels = useMemo(() => {
    return HOTELS.filter((h) =>
      selectedCity === "all" ? true : h.city === selectedCity
    )
      .filter((h) =>
        starFilter === "all" ? true : h.starCategory === starFilter
      )
      .filter((h) => h.startingPriceNpr <= maxPrice)
      .filter((h) => {
        if (!keyword.trim()) return true;
        const q = keyword.toLowerCase();
        return (
          h.name.toLowerCase().includes(q) ||
          h.neighborhood.toLowerCase().includes(q) ||
          h.amenities.some((a) => a.toLowerCase().includes(q))
        );
      });
  }, [selectedCity, starFilter, maxPrice, keyword]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Direct Heading + Count */}
      <div className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-semibold text-ink">
            {selectedCity === "all"
              ? "Hotels"
              : `Hotels in ${CITIES[selectedCity].name}`}
          </h1>
          <span className="text-xs text-ink-secondary">
            {filteredHotels.length}{" "}
            {filteredHotels.length === 1 ? "property" : "properties"}
          </span>
        </div>

        <div className="p-4 rounded-xl border border-line bg-surface grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3 flex flex-col gap-1.5">
            <label
              htmlFor="htl-city"
              className="text-xs font-medium text-ink-secondary"
            >
              Destination
            </label>
            <select
              id="htl-city"
              value={selectedCity}
              onChange={(e) => {
                const val = e.target.value as CityId | "all";
                setCityChoice({ key: urlKey, city: val });
                if (val !== "all") updateSearchQuery({ destination: val });
              }}
              className={fieldInputClass}
            >
              <option value="all">All destinations</option>
              {CITY_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1.5">
            <label
              htmlFor="htl-checkin"
              className="text-xs font-medium text-ink-secondary"
            >
              Check-in
            </label>
            <input
              id="htl-checkin"
              type="date"
              value={searchQuery.departureDate}
              onChange={(e) =>
                updateSearchQuery({ departureDate: e.target.value })
              }
              className={`${fieldInputClass} font-mono`}
            />
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1.5">
            <label
              htmlFor="htl-checkout"
              className="text-xs font-medium text-ink-secondary"
            >
              Check-out
            </label>
            <input
              id="htl-checkout"
              type="date"
              value={searchQuery.returnDate}
              min={searchQuery.departureDate}
              onChange={(e) =>
                updateSearchQuery({ returnDate: e.target.value })
              }
              className={`${fieldInputClass} font-mono`}
            />
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1.5">
            <label
              htmlFor="htl-guests"
              className="text-xs font-medium text-ink-secondary"
            >
              Guests
            </label>
            <select
              id="htl-guests"
              value={searchQuery.travelers}
              onChange={(e) =>
                updateSearchQuery({ travelers: Number(e.target.value) })
              }
              className={fieldInputClass}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "guest" : "guests"}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-1.5">
            <label
              htmlFor="htl-search"
              className="text-xs font-medium text-ink-secondary"
            >
              Search
            </label>
            <div className="relative">
              <MagnifyingGlass
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
              />
              <input
                id="htl-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Name, area, or amenity"
                className={`${fieldInputClass} pl-9`}
              />
            </div>
          </div>
        </div>

        {/* Mobile Filter Trigger */}
        <div className="md:hidden flex justify-end">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMobileFiltersOpen(true)}
          >
            <Faders size={15} />
            <span>Filters</span>
          </Button>
        </div>

        {/* Desktop Filters */}
        <div className="hidden md:flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            {(["all", 5, 4, 3] as const).map((st) => (
              <FilterChip
                key={String(st)}
                active={starFilter === st}
                onClick={() => setStarFilter(st)}
              >
                {st === "all" ? "Any rating" : `${st}-star`}
              </FilterChip>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <label htmlFor="htl-budget" className="text-ink-secondary">
              Max per night:{" "}
              <AnimatedNumber
                value={maxPrice}
                format={formatNpr}
                className="font-mono font-medium text-ink"
              />
            </label>
            <input
              id="htl-budget"
              type="range"
              min={4500}
              max={25000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="accent-brand cursor-pointer w-32"
            />
          </div>
        </div>
      </div>

      {/* Horizontal Property Listing Rows */}
      {filteredHotels.length === 0 ? (
        <EmptyState
          title="No hotels match these filters."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setCityChoice({ key: urlKey, city: "all" });
                setStarFilter("all");
                setMaxPrice(25000);
                setKeyword("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <motion.div layout className="space-y-4">
          <AnimatePresence mode="popLayout" initial={false}>
          {filteredHotels.map((hotel) => {
            const heroAlt =
              HOTEL_MEDIA[hotel.id]?.hero.alt ??
              `${hotel.name} in ${CITIES[hotel.city].name}`;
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
                          {CITIES[hotel.city].name}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink shrink-0">
                        <Star
                          size={13}
                          weight="fill"
                          className="text-amber-500"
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
                      className="min-h-[40px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center whitespace-nowrap"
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

      {/* Mobile Filters Sheet */}
      <BottomSheetModal
        open={mobileFiltersOpen}
        onClose={() => setMobileFiltersOpen(false)}
        title="Filters"
        footer={
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setStarFilter("all");
                setMaxPrice(25000);
              }}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => setMobileFiltersOpen(false)}>
              Show {filteredHotels.length}
            </Button>
          </div>
        }
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-medium text-ink-secondary block">
              Star rating
            </span>
            <div className="flex flex-wrap gap-2">
              {(["all", 5, 4, 3] as const).map((st) => (
                <FilterChip
                  key={String(st)}
                  active={starFilter === st}
                  onClick={() => setStarFilter(st)}
                >
                  {st === "all" ? "Any" : `${st}-star`}
                </FilterChip>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="mob-htl-budget"
              className="text-xs font-medium text-ink-secondary block"
            >
              Max per night:{" "}
              <strong className="font-mono text-ink">
                {formatNpr(maxPrice)}
              </strong>
            </label>
            <input
              id="mob-htl-budget"
              type="range"
              min={4500}
              max={25000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-brand"
            />
          </div>
        </div>
      </BottomSheetModal>
    </div>
  );
}
