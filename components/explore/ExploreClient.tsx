"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  ArrowSquareOut,
  BookmarkSimple,
  CalendarBlank,
  Faders,
  MagnifyingGlass,
  MapPin,
  Mountains,
} from "@phosphor-icons/react";
import { getCityName, useCities } from "@/lib/api/cities";
import { fetchDestinations } from "@/lib/api/destinations";
import { useApiQuery } from "@/lib/api/useApiQuery";
import { PLACE_MEDIA } from "@/lib/config/media";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import type { CityId, DestinationPlace, PlaceCategory } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import {
  BottomSheetModal,
  EmptyState,
  FilterChip,
} from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { AnimatePresence, motion } from "motion/react";
import { ViewOnMap } from "@/components/ui/ViewOnMap";

export function ExploreClient() {
  const urlParams = useSearchParams();
  const {
    activeTrip,
    updateSearchQuery,
    toggleSavedPlace,
  } = useTrip();
  const { data: citiesData } = useCities();
  const cityList = citiesData?.list ?? [];
  const citiesMap = citiesData?.cities;

  const urlKey = urlParams.toString();
  const urlCity = urlParams.get("city") as CityId | null;

  const [cityChoice, setCityChoice] = useState<{
    key: string;
    city: CityId;
  } | null>(null);

  const selectedCity: CityId =
    cityChoice && cityChoice.key === urlKey
      ? cityChoice.city
      : urlCity && (!citiesMap || citiesMap[urlCity])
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(
    () => urlParams.get("filters") === "open"
  );
  const [detailPlace, setDetailPlace] = useState<DestinationPlace | null>(null);

  useEffect(() => {
    const onOpenFilters = () => setMobileFiltersOpen(true);
    window.addEventListener("oncenepal:open-explore-filters", onOpenFilters);
    return () => {
      window.removeEventListener(
        "oncenepal:open-explore-filters",
        onOpenFilters
      );
    };
  }, []);

  const cityInfo = citiesMap?.[selectedCity] ?? {
    id: selectedCity,
    name: getCityName(citiesMap, selectedCity),
    region: "",
    tagline: "",
    description: "",
    elevationMeters: 0,
    bestSeason: "",
    heroImage: "",
    coordinates: { lat: 27.7172, lng: 85.324 },
    hasAirport: false,
    popularHubs: [],
  };

  const destQueryKey = JSON.stringify({
    city: selectedCity,
    category: categoryFilter,
    time: timeFilter,
    budgetOnly,
    q: searchText.trim(),
  });

  const { data: destData } = useApiQuery(
    `destinations:${destQueryKey}`,
    (signal) =>
      fetchDestinations(
        {
          city: selectedCity,
          category: categoryFilter,
          time: timeFilter,
          budgetOnly,
          q: searchText.trim(),
        },
        signal
      )
  );

  const { data: cityAllDestData } = useApiQuery(
    `destinations:all:${selectedCity}`,
    (signal) => fetchDestinations({ city: selectedCity }, signal)
  );

  const places = destData?.places ?? [];
  const categories = destData?.categories ?? [];
  const cityTotalCount = cityAllDestData?.total ?? places.length;

  const resetFilters = () => {
    setCategoryFilter("all");
    setTimeFilter("all");
    setBudgetOnly(false);
    setSearchText("");
  };

  const activeFilterCount =
    (categoryFilter !== "all" ? 1 : 0) +
    (timeFilter !== "all" ? 1 : 0) +
    (budgetOnly ? 1 : 0) +
    (searchText.trim() ? 1 : 0);

  const filterSidebar = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="exp-search">Search</Label>
        <div className="relative">
          <MagnifyingGlass
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none"
          />
          <Input
            id="exp-search"
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={`Search in ${cityInfo.name}...`}
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="exp-city-select">City</Label>
        <select
          id="exp-city-select"
          value={selectedCity}
          onChange={(e) => {
            const c = e.target.value as CityId;
            setCityChoice({ key: urlKey, city: c });
            updateSearchQuery({ destination: c });
          }}
          className="h-10 w-full rounded-none border border-line-strong bg-surface px-3 text-sm font-medium text-ink"
        >
          {cityList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <Separator />

      <div className="space-y-2">
        <Label>Time of Day</Label>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "Morning", "Afternoon", "Evening"] as const).map((tm) => (
            <FilterChip
              key={tm}
              active={timeFilter === tm}
              onClick={() => setTimeFilter(tm)}
            >
              {tm === "all" ? "Any time" : tm}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Category</Label>
        <div className="flex flex-wrap gap-1.5">
          <FilterChip
            active={categoryFilter === "all"}
            onClick={() => setCategoryFilter("all")}
          >
            All ({cityTotalCount})
          </FilterChip>
          {categories.map((cat) => (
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

      <Separator />

      <label className="flex items-center gap-2 text-xs text-ink cursor-pointer">
        <Checkbox
          checked={budgetOnly}
          onCheckedChange={(checked) => setBudgetOnly(checked)}
        />
        <span>Under NPR 500 entry</span>
      </label>
    </div>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5 pb-24 lg:pb-10">
      <h1 className="sr-only">Explore {cityInfo.name}</h1>

      {/* Left Filter Sidebar + Center Places Grid + Right City Details */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)_250px] xl:grid-cols-[250px_minmax(0,1fr)_270px] gap-6 items-start">
        <aside className="hidden lg:block lg:sticky lg:top-20">
          <Card className="p-4 space-y-4">
            {filterSidebar}
            <Button
              type="button"
              variant="outline"
              fullWidth
              onClick={resetFilters}
            >
              Reset Filters
            </Button>
          </Card>
        </aside>

        <div className="min-w-0">
          {places.length === 0 ? (
            <EmptyState
              title="No places match these filters."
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
            <motion.div
              layout
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4"
            >
          <AnimatePresence mode="popLayout" initial={false}>
          {places.map((place) => {
            const isSaved = activeTrip.savedPlaceIds.includes(place.id);
            const placeAlt =
              PLACE_MEDIA[place.id]?.alt ??
              `${place.name} in ${getCityName(citiesMap, place.city)}`;
            const osmUrl = `https://www.openstreetmap.org/?mlat=${place.coordinates.lat}&mlon=${place.coordinates.lng}#map=16/${place.coordinates.lat}/${place.coordinates.lng}`;

            return (
              <motion.article
                key={place.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                className="group min-w-0 rounded-xl border border-line bg-surface hover:border-brand overflow-hidden flex flex-col transition-colors"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-elevated">
                  <button
                    type="button"
                    onClick={() => setDetailPlace(place)}
                    aria-label={`View details for ${place.name}`}
                    className="relative w-full h-full block cursor-pointer"
                  >
                    <Image
                      src={place.image}
                      alt={placeAlt}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSavedPlace(place.id, place.city);
                    }}
                    aria-label={
                      isSaved ? `Unsave ${place.name}` : `Save ${place.name}`
                    }
                    className={`absolute top-3 right-3 z-10 w-9 h-9 rounded-none border flex items-center justify-center transition-colors cursor-pointer ${
                      isSaved
                        ? "border-brand bg-brand text-brand-fg"
                        : "border-line-strong bg-surface/95 text-ink hover:border-brand"
                    }`}
                  >
                    <BookmarkSimple
                      size={16}
                      weight={isSaved ? "fill" : "regular"}
                    />
                  </button>
                </div>

                <div className="p-4 space-y-2 flex-1">
                  <div>
                    <button
                      type="button"
                      onClick={() => setDetailPlace(place)}
                      className="text-left text-base font-semibold text-ink hover:text-brand cursor-pointer"
                    >
                      {place.name}
                    </button>
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-muted mt-1">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <span>{place.neighborhood}</span>
                        <span className="font-mono">
                          {formatDuration(place.estimatedDurationMinutes)}
                        </span>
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
              </motion.article>
            );
          })}
          </AnimatePresence>
        </motion.div>
      )}
        </div>

        <aside className="hidden lg:block lg:sticky lg:top-20">
          <Card className="p-5 space-y-4">
            <div className="space-y-2">
              <h2 className="font-display text-xl font-medium text-ink">
                Explore {cityInfo.name}
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                {cityInfo.description}
              </p>
            </div>

            <Separator />

            <div className="space-y-2.5 text-xs text-ink-secondary">
              <div className="flex items-center gap-2">
                <Mountains size={15} className="text-terracotta shrink-0" />
                <span>
                  <span className="font-mono font-medium text-ink">
                    {cityInfo.elevationMeters.toLocaleString()} m
                  </span>{" "}
                  elevation
                </span>
              </div>
              <div className="flex items-center gap-2">
                <CalendarBlank size={15} className="text-brand shrink-0" />
                <span>Best season: {cityInfo.bestSeason}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin size={15} className="text-brand shrink-0" />
                <span>{cityInfo.region}</span>
              </div>
            </div>
          </Card>
        </aside>
      </div>

      {/* Mobile Floating Filter Button */}
      <button
        type="button"
        onClick={() => setMobileFiltersOpen(true)}
        aria-label="Open filters"
        className="lg:hidden fixed right-4 bottom-[calc(6.25rem+env(safe-area-inset-bottom))] md:bottom-6 z-40 h-12 px-4 rounded-full bg-brand hover:bg-brand-hover text-brand-fg shadow-float inline-flex items-center gap-2 text-sm font-medium active:scale-[0.97] transition-transform cursor-pointer"
      >
        <Faders size={18} weight="bold" />
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <span className="min-w-5 h-5 px-1.5 rounded-full bg-brand-fg text-brand font-mono text-[11px] font-semibold inline-flex items-center justify-center">
            {activeFilterCount}
          </span>
        )}
      </button>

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
              onClick={resetFilters}
            >
              Reset
            </Button>
            <Button type="button" onClick={() => setMobileFiltersOpen(false)}>
              Show {places.length}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">{filterSidebar}</div>
      </BottomSheetModal>

      {/* Place Detail Sheet */}
      <BottomSheetModal
        open={Boolean(detailPlace)}
        onClose={() => setDetailPlace(null)}
        title={detailPlace?.name ?? ""}
        subtitle={
          detailPlace
            ? `${detailPlace.neighborhood}, ${getCityName(citiesMap, detailPlace.city)}`
            : ""
        }
        footer={
          detailPlace && (
            <div className="flex items-center justify-between gap-3">
              <a
                href={`https://www.openstreetmap.org/?mlat=${detailPlace.coordinates.lat}&mlon=${detailPlace.coordinates.lng}#map=16/${detailPlace.coordinates.lat}/${detailPlace.coordinates.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
              >
                <span>Open in OpenStreetMap</span>
                <ArrowSquareOut size={13} />
              </a>

              <Button
                type="button"
                variant={
                  activeTrip.savedPlaceIds.includes(detailPlace.id)
                    ? "default"
                    : "outline"
                }
                onClick={() =>
                  toggleSavedPlace(detailPlace.id, detailPlace.city)
                }
              >
                <BookmarkSimple
                  size={15}
                  weight={
                    activeTrip.savedPlaceIds.includes(detailPlace.id)
                      ? "fill"
                      : "regular"
                  }
                />
                <span>
                  {activeTrip.savedPlaceIds.includes(detailPlace.id)
                    ? "Saved"
                    : "Save"}
                </span>
              </Button>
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
            </div>

            <ViewOnMap
              coords={detailPlace.coordinates}
              label={detailPlace.name}
            />
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
}
