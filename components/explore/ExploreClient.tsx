"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowSquareOut,
  BookmarkSimple,
  Faders,
  MagnifyingGlass,
  Plus,
} from "@phosphor-icons/react";
import { CITIES, CITY_LIST } from "@/lib/data/cities";
import { PLACE_MEDIA } from "@/lib/config/media";
import {
  DESTINATION_PLACES,
  PLACE_CATEGORIES,
} from "@/lib/data/destinations";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import type { CityId, DestinationPlace, PlaceCategory } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import {
  BottomSheetModal,
  Button,
  EmptyState,
  FilterChip,
  fieldInputClass,
} from "@/components/ui/primitives";

export function ExploreClient() {
  const urlParams = useSearchParams();
  const {
    activeTrip,
    updateSearchQuery,
    toggleSavedPlace,
    addPlaceToItinerary,
  } = useTrip();

  const urlKey = urlParams.toString();
  const urlCity = urlParams.get("city") as CityId | null;

  const [cityChoice, setCityChoice] = useState<{
    key: string;
    city: CityId;
  } | null>(null);

  const selectedCity: CityId =
    cityChoice && cityChoice.key === urlKey
      ? cityChoice.city
      : urlCity && CITIES[urlCity]
        ? urlCity
        : activeTrip.destination || "kathmandu";

  const [categoryFilter, setCategoryFilter] = useState<"all" | PlaceCategory>(
    "all"
  );
  const [timeFilter, setTimeFilter] = useState<
    "all" | "Morning" | "Afternoon" | "Evening"
  >("all");
  const [budgetOnly, setBudgetOnly] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [targetDayByPlace, setTargetDayByPlace] = useState<
    Record<string, number>
  >({});
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [detailPlace, setDetailPlace] = useState<DestinationPlace | null>(null);

  const cityInfo = CITIES[selectedCity];

  const places = useMemo(() => {
    return DESTINATION_PLACES.filter((p) => p.city === selectedCity)
      .filter((p) =>
        categoryFilter === "all" ? true : p.category === categoryFilter
      )
      .filter((p) =>
        timeFilter === "all"
          ? true
          : p.bestTimeOfDay === timeFilter || p.bestTimeOfDay === "Anytime"
      )
      .filter((p) => (budgetOnly ? p.estimatedCostNpr <= 500 : true))
      .filter((p) => {
        if (!searchText.trim()) return true;
        const q = searchText.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.neighborhood.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
        );
      });
  }, [selectedCity, categoryFilter, timeFilter, budgetOnly, searchText]);

  const availableDayNumbers =
    activeTrip.destination === selectedCity &&
    activeTrip.itineraryDays.length > 0
      ? activeTrip.itineraryDays.map((d) => d.dayNumber)
      : [1, 2, 3];

  const findScheduledDay = (placeId: string): number | null => {
    if (activeTrip.destination !== selectedCity) return null;
    for (const d of activeTrip.itineraryDays) {
      if (d.items.some((it) => it.placeId === placeId)) {
        return d.dayNumber;
      }
    }
    return null;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Direct Heading + City Switcher + Search + Category Chips Immediately */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-semibold text-ink">
            Explore
          </h1>

          <div className="flex items-center gap-2">
            <label htmlFor="exp-city-select" className="sr-only">
              City
            </label>
            <select
              id="exp-city-select"
              value={selectedCity}
              onChange={(e) => {
                const c = e.target.value as CityId;
                setCityChoice({ key: urlKey, city: c });
                updateSearchQuery({ destination: c });
              }}
              className="min-h-[40px] px-3 rounded-lg border border-line-strong bg-surface text-sm font-medium text-ink"
            >
              {CITY_LIST.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="md:hidden">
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
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative">
            <label htmlFor="exp-search" className="sr-only">
              Search places
            </label>
            <MagnifyingGlass
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted"
            />
            <input
              id="exp-search"
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={`Search places in ${cityInfo.name}`}
              className={`${fieldInputClass} pl-9`}
            />
          </div>

          <div className="hidden md:flex md:col-span-6 flex-wrap items-center gap-2">
            {(["all", "Morning", "Afternoon", "Evening"] as const).map((tm) => (
              <FilterChip
                key={tm}
                active={timeFilter === tm}
                onClick={() => setTimeFilter(tm)}
              >
                {tm === "all" ? "Any time" : tm}
              </FilterChip>
            ))}
            <FilterChip
              active={budgetOnly}
              onClick={() => setBudgetOnly((p) => !p)}
            >
              Under NPR 500
            </FilterChip>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Categories"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          <FilterChip
            active={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
          >
            All ({DESTINATION_PLACES.filter((p) => p.city === selectedCity).length})
          </FilterChip>
          {PLACE_CATEGORIES.map((cat) => (
            <FilterChip
              key={cat}
              active={categoryFilter === cat}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </FilterChip>
          ))}
        </div>
      </div>

      {/* Places Grid */}
      {places.length === 0 ? (
        <EmptyState
          title="No places match these filters."
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setCategoryFilter("all");
                setTimeFilter("all");
                setBudgetOnly(false);
                setSearchText("");
              }}
            >
              Clear filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {places.map((place) => {
            const isSaved = activeTrip.savedPlaceIds.includes(place.id);
            const scheduledDay = findScheduledDay(place.id);
            const selectedDay = targetDayByPlace[place.id] ?? 1;
            const placeAlt =
              PLACE_MEDIA[place.id]?.alt ??
              `${place.name} in ${CITIES[place.city].name}`;
            const osmUrl = `https://www.openstreetmap.org/?mlat=${place.coordinates.lat}&mlon=${place.coordinates.lng}#map=16/${place.coordinates.lat}/${place.coordinates.lng}`;

            return (
              <article
                key={place.id}
                className="rounded-xl border border-line bg-surface overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => setDetailPlace(place)}
                    aria-label={`View details for ${place.name}`}
                    className="relative aspect-[16/10] w-full block overflow-hidden bg-elevated cursor-pointer"
                  >
                    <Image
                      src={place.image}
                      alt={placeAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover"
                    />
                  </button>

                  <div className="p-4 space-y-2">
                    <div>
                      <button
                        type="button"
                        onClick={() => setDetailPlace(place)}
                        className="text-left text-base font-semibold text-ink hover:text-brand cursor-pointer"
                      >
                        {place.name}
                      </button>
                      <div className="flex items-center justify-between gap-2 text-xs text-ink-muted mt-0.5">
                        <span>
                          {place.neighborhood} ·{" "}
                          <span className="font-mono">
                            {formatDuration(place.estimatedDurationMinutes)}
                          </span>{" "}
                          ·{" "}
                          <span className="font-mono">
                            {place.estimatedCostNpr === 0
                              ? "Free"
                              : formatNpr(place.estimatedCostNpr)}
                          </span>
                        </span>
                        <a
                          href={osmUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-brand hover:underline shrink-0"
                        >
                          <span>Map</span>
                          <ArrowSquareOut size={12} />
                        </a>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-ink-secondary line-clamp-2">
                      {place.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 border-t border-line flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-1">
                    <label
                      htmlFor={`day-sel-${place.id}`}
                      className="sr-only"
                    >
                      Itinerary day
                    </label>
                    <select
                      id={`day-sel-${place.id}`}
                      value={selectedDay}
                      onChange={(e) =>
                        setTargetDayByPlace((prev) => ({
                          ...prev,
                          [place.id]: Number(e.target.value),
                        }))
                      }
                      className="min-h-[40px] px-2 rounded-lg border border-line-strong bg-surface text-xs font-medium text-ink"
                    >
                      {availableDayNumbers.map((dn) => (
                        <option key={dn} value={dn}>
                          Day {dn}
                        </option>
                      ))}
                    </select>

                    <Button
                      type="button"
                      size="sm"
                      className="flex-1"
                      onClick={() => addPlaceToItinerary(place, selectedDay)}
                    >
                      <Plus size={13} />
                      <span>
                        {scheduledDay
                          ? `Added (Day ${scheduledDay})`
                          : "Add to trip"}
                      </span>
                    </Button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleSavedPlace(place.id, place.city)}
                    aria-label={
                      isSaved ? `Unsave ${place.name}` : `Save ${place.name}`
                    }
                    className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
                      isSaved
                        ? "border-brand bg-brand text-brand-fg"
                        : "border-line-strong bg-surface text-ink-secondary hover:border-brand"
                    }`}
                  >
                    <BookmarkSimple
                      size={16}
                      weight={isSaved ? "fill" : "regular"}
                    />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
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
                setTimeFilter("all");
                setBudgetOnly(false);
              }}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => setMobileFiltersOpen(false)}>
              Show {places.length}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="text-xs font-medium text-ink-secondary block">
              Time of day
            </span>
            <div className="flex flex-wrap gap-2">
              {(["all", "Morning", "Afternoon", "Evening"] as const).map(
                (tm) => (
                  <FilterChip
                    key={tm}
                    active={timeFilter === tm}
                    onClick={() => setTimeFilter(tm)}
                  >
                    {tm === "all" ? "Any time" : tm}
                  </FilterChip>
                )
              )}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-ink-secondary block">
              Cost
            </span>
            <FilterChip
              active={budgetOnly}
              onClick={() => setBudgetOnly((p) => !p)}
            >
              Under NPR 500
            </FilterChip>
          </div>
        </div>
      </BottomSheetModal>

      {/* Place Detail Sheet */}
      <BottomSheetModal
        open={Boolean(detailPlace)}
        onClose={() => setDetailPlace(null)}
        title={detailPlace?.name ?? ""}
        subtitle={
          detailPlace
            ? `${detailPlace.neighborhood}, ${CITIES[detailPlace.city].name}`
            : ""
        }
        footer={
          detailPlace && (
            <div className="flex items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  toggleSavedPlace(detailPlace.id, detailPlace.city)
                }
              >
                {activeTrip.savedPlaceIds.includes(detailPlace.id)
                  ? "Saved"
                  : "Save"}
              </Button>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Day"
                  value={targetDayByPlace[detailPlace.id] ?? 1}
                  onChange={(e) =>
                    setTargetDayByPlace((prev) => ({
                      ...prev,
                      [detailPlace.id]: Number(e.target.value),
                    }))
                  }
                  className="min-h-[44px] px-3 rounded-lg border border-line-strong bg-surface text-xs font-medium text-ink"
                >
                  {availableDayNumbers.map((dn) => (
                    <option key={dn} value={dn}>
                      Day {dn}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  onClick={() => {
                    addPlaceToItinerary(
                      detailPlace,
                      targetDayByPlace[detailPlace.id] ?? 1
                    );
                    setDetailPlace(null);
                  }}
                >
                  Add to trip
                </Button>
              </div>
            </div>
          )
        }
      >
        {detailPlace && (
          <div className="space-y-4">
            <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden border border-line bg-elevated">
              <Image
                src={detailPlace.image}
                alt={PLACE_MEDIA[detailPlace.id]?.alt ?? detailPlace.name}
                fill
                sizes="(max-width: 768px) 100vw, 600px"
                className="object-cover"
              />
            </div>

            <p className="text-sm text-ink-secondary leading-relaxed">
              {detailPlace.shortDescription}
            </p>

            <div className="rounded-xl border border-line divide-y divide-line text-xs">
              <div className="p-3 flex justify-between">
                <span className="text-ink-secondary">Category</span>
                <span className="text-ink font-medium">
                  {detailPlace.category}
                </span>
              </div>
              <div className="p-3 flex justify-between">
                <span className="text-ink-secondary">Visit duration</span>
                <span className="font-mono text-ink">
                  {formatDuration(detailPlace.estimatedDurationMinutes)}
                </span>
              </div>
              <div className="p-3 flex justify-between gap-4">
                <span className="text-ink-secondary shrink-0">Entry / cost</span>
                <span className="text-ink text-right">
                  {detailPlace.estimatedCostNpr === 0
                    ? "Free"
                    : formatNpr(detailPlace.estimatedCostNpr)}{" "}
                  ({detailPlace.costNote})
                </span>
              </div>
              <div className="p-3 flex justify-between items-center">
                <span className="text-ink-secondary">Location</span>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${detailPlace.coordinates.lat}&mlon=${detailPlace.coordinates.lng}#map=16/${detailPlace.coordinates.lat}/${detailPlace.coordinates.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
                >
                  <span>OpenStreetMap</span>
                  <ArrowSquareOut size={13} />
                </a>
              </div>
            </div>
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
}
