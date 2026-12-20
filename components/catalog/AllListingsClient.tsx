"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AirplaneInFlight,
  ArrowRight,
  Bed,
  Bus,
  CarProfile,
  Star,
} from "@phosphor-icons/react";
import { fetchListings } from "@/lib/api/search";
import { useApiQuery } from "@/lib/api/useApiQuery";
import { formatNpr } from "@/lib/services/travelService";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";
import {
  DirectorySidebarLayout,
  type DirectoryVertical,
} from "@/components/catalog/DirectorySidebarLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

interface DirectoryItem {
  id: string;
  vertical: Exclude<DirectoryVertical, "all">;
  title: string;
  subtitle: string;
  cityLabel: string;
  originCity?: string;
  destinationCity?: string;
  priceNpr: number;
  priceSuffix: string;
  ratingLabel?: string;
  amenities: string[];
  tags: string[];
  image?: string;
  href: string;
  ctaLabel: string;
}

const BUS_AMENITY_OPTIONS = [
  "Air Conditioning",
  "Wi-Fi",
  "USB Charging",
  "Mineral Water",
  "Blanket",
];

const HOTEL_AMENITY_OPTIONS = [
  "Pool",
  "Breakfast",
  "Wi-Fi",
  "Spa",
  "Airport Pickup",
];

const PAGE_SIZE = 12;

function parseVertical(val: string | null): DirectoryVertical {
  if (
    val === "buses" ||
    val === "helicopters" ||
    val === "hotels" ||
    val === "rentals"
  ) {
    return val;
  }
  return "all";
}

export function AllListingsClient() {
  const urlParams = useSearchParams();
  const initialVertical = parseVertical(urlParams.get("vertical"));

  const [vertical, setVertical] = useState<DirectoryVertical>(initialVertical);
  const [search, setSearch] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [originFilter, setOriginFilter] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [minStars, setMinStars] = useState<number>(0);
  const [driveMode, setDriveMode] = useState<"all" | "chauffeured" | "self-drive">("all");
  const [page, setPage] = useState(1);

  const minPriceNum = minPrice.trim() ? Number(minPrice) : undefined;
  const maxPriceNum = maxPrice.trim() ? Number(maxPrice) : undefined;
  const listingsKey = JSON.stringify({
    vertical,
    q: search.trim(),
    city: cityFilter.trim(),
    minPrice: minPriceNum,
    maxPrice: maxPriceNum,
    origin: originFilter.trim(),
    destination: destinationFilter.trim(),
    amenities: selectedAmenities,
    minStars,
    driveMode,
    page,
    pageSize: PAGE_SIZE,
  });

  const { data: listingsResult, isLoading: isListingsLoading } = useApiQuery(
    `listings:${listingsKey}`,
    (signal) =>
      fetchListings(
        {
          vertical,
          q: search.trim(),
          city: cityFilter.trim(),
          minPrice: minPriceNum,
          maxPrice: maxPriceNum,
          origin: originFilter.trim(),
          destination: destinationFilter.trim(),
          amenities: selectedAmenities,
          minStars,
          driveMode,
          page,
          pageSize: PAGE_SIZE,
        },
        signal
      )
  );

  const paginated = listingsResult?.items ?? [];
  const totalResults = listingsResult?.pagination?.total ?? paginated.length;
  const totalPages = listingsResult?.pagination?.totalPages ?? 1;
  const safePage = listingsResult?.pagination?.page ?? page;

  const toggleAmenity = (label: string) => {
    setPage(1);
    setSelectedAmenities((prev) =>
      prev.includes(label) ? prev.filter((x) => x !== label) : [...prev, label]
    );
  };

  const resetFilters = () => {
    setSearch("");
    setCityFilter("");
    setMinPrice("");
    setMaxPrice("");
    setOriginFilter("");
    setDestinationFilter("");
    setSelectedAmenities([]);
    setMinStars(0);
    setDriveMode("all");
    setPage(1);
  };

  const activeFilterCount =
    (search ? 1 : 0) +
    (cityFilter ? 1 : 0) +
    (minPrice ? 1 : 0) +
    (maxPrice ? 1 : 0) +
    (originFilter ? 1 : 0) +
    (destinationFilter ? 1 : 0) +
    selectedAmenities.length +
    (minStars > 0 ? 1 : 0) +
    (driveMode !== "all" ? 1 : 0);

  const sidebar = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="dir-vertical">Category</Label>
        <select
          id="dir-vertical"
          value={vertical}
          onChange={(e) => {
            setVertical(e.target.value as DirectoryVertical);
            setSelectedAmenities([]);
            setPage(1);
          }}
          className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
        >
          <option value="all">All listings</option>
          <option value="buses">Tourist &amp; Intercity Buses</option>
          <option value="helicopters">Helicopter Tours &amp; Charters</option>
          <option value="hotels">Hotels &amp; Stays</option>
          <option value="rentals">Vehicle &amp; Bike Rentals</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="dir-search">Search</Label>
        <Input
          id="dir-search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Title or keyword..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="dir-city">City</Label>
        <Input
          id="dir-city"
          value={cityFilter}
          onChange={(e) => {
            setCityFilter(e.target.value);
            setPage(1);
          }}
          placeholder="e.g. Kathmandu, Pokhara"
        />
      </div>

      <div className="space-y-1.5">
        <Label>Price Range (NPR)</Label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            aria-label="Minimum price"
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
            aria-label="Maximum price"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max"
          />
        </div>
      </div>

      {vertical === "buses" && (
        <>
          <Separator />
          <div className="space-y-3">
            <p className="text-xs font-semibold text-ink-secondary">
              Tourist & Intercity Buses
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="dir-origin">Origin City</Label>
              <Input
                id="dir-origin"
                value={originFilter}
                onChange={(e) => {
                  setOriginFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by origin city"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dir-dest">Destination City</Label>
              <Input
                id="dir-dest"
                value={destinationFilter}
                onChange={(e) => {
                  setDestinationFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by destination city"
              />
            </div>
            <div className="space-y-2">
              <Label>Onboard Amenities</Label>
              <div className="space-y-2">
                {BUS_AMENITY_OPTIONS.map((am) => (
                  <label
                    key={am}
                    className="flex items-center gap-2 text-xs text-ink cursor-pointer"
                  >
                    <Checkbox
                      checked={selectedAmenities.includes(am)}
                      onCheckedChange={() => toggleAmenity(am)}
                    />
                    <span>{am}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {vertical === "hotels" && (
        <>
          <Separator />
          <div className="space-y-3">
            <p className="text-xs font-semibold text-ink-secondary">
              Hotels & Stays
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="dir-stars">Minimum rating</Label>
              <select
                id="dir-stars"
                value={minStars}
                onChange={(e) => {
                  setMinStars(Number(e.target.value));
                  setPage(1);
                }}
                className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
              >
                <option value={0}>Any star rating</option>
                <option value={5}>5-star only</option>
                <option value={4}>4-star and up</option>
                <option value={3}>3-star and up</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Property Amenities</Label>
              <div className="space-y-2">
                {HOTEL_AMENITY_OPTIONS.map((am) => (
                  <label
                    key={am}
                    className="flex items-center gap-2 text-xs text-ink cursor-pointer"
                  >
                    <Checkbox
                      checked={selectedAmenities.includes(am)}
                      onCheckedChange={() => toggleAmenity(am)}
                    />
                    <span>{am}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {vertical === "rentals" && (
        <>
          <Separator />
          <div className="space-y-2">
            <Label htmlFor="dir-drive">Drive Mode</Label>
            <select
              id="dir-drive"
              value={driveMode}
              onChange={(e) => {
                setDriveMode(
                  e.target.value as "all" | "chauffeured" | "self-drive"
                );
                setPage(1);
              }}
              className="h-10 w-full rounded-lg border border-line-strong bg-surface px-3 text-sm text-ink"
            >
              <option value="all">All drive modes</option>
              <option value="chauffeured">Chauffeured</option>
              <option value="self-drive">Self-drive available</option>
            </select>
          </div>
        </>
      )}
    </div>
  );

  return (
    <DirectorySidebarLayout
      title="Explore Once Nepal"
      subtitle="Filter across verified hotels, vehicle rentals, tourist buses, and helicopter charters."
      sidebar={sidebar}
      mobileFilterCount={activeFilterCount}
      onResetFilters={resetFilters}
      resultCount={totalResults}
      pagination={{
        page: safePage,
        totalPages,
        onPageChange: setPage,
      }}
    >
      {isListingsLoading && !listingsResult ? (
        <DirectoryViewSkeleton />
      ) : paginated.length === 0 ? (
        <Card className="p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-ink">
            No matching listings found
          </p>
          <p className="text-xs text-ink-secondary">
            Try clearing a filter or switching to another vertical.
          </p>
          <div className="pt-2 flex justify-center">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
            >
              Clear filters
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {paginated.map((item) => {
            const VerticalIcon =
              item.vertical === "buses"
                ? Bus
                : item.vertical === "helicopters"
                  ? AirplaneInFlight
                  : item.vertical === "hotels"
                    ? Bed
                    : CarProfile;

            return (
              <Card
                key={item.id}
                className="overflow-hidden grid grid-cols-1 sm:grid-cols-12 hover:border-brand transition-colors"
              >
                {item.image && (
                  <Link
                    href={item.href}
                    className="sm:col-span-4 relative h-44 sm:h-full min-h-[168px] bg-elevated overflow-hidden block"
                  >
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover"
                    />
                  </Link>
                )}

                <div
                  className={`${
                    item.image ? "sm:col-span-8" : "sm:col-span-12"
                  } p-4 sm:p-5 flex flex-col justify-between gap-4`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        href={item.href}
                        className="text-base sm:text-lg font-semibold text-ink hover:text-brand leading-snug"
                      >
                        {item.title}
                      </Link>
                      <Badge variant="secondary" className="shrink-0">
                        <VerticalIcon size={12} />
                        <span className="capitalize">{item.vertical}</span>
                      </Badge>
                    </div>

                    <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                      {item.subtitle}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {item.ratingLabel && (
                        <Badge variant="muted" className="font-mono">
                          <Star size={11} weight="fill" />
                          <span>{item.ratingLabel}</span>
                        </Badge>
                      )}
                      {item.tags.slice(0, 2).map((tag) => (
                        <Badge key={tag} variant="outline">
                          {tag}
                        </Badge>
                      ))}
                      {item.amenities.slice(0, 3).map((am) => (
                        <Badge key={am} variant="outline">
                          {am}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between gap-4">
                    <div>
                      <span className="font-mono text-base font-semibold text-ink">
                        {formatNpr(item.priceNpr)}
                      </span>
                      <span className="text-xs text-ink-muted ml-1.5">
                        {item.priceSuffix}
                      </span>
                    </div>

                    <Link href={item.href}>
                      <Button type="button" size="sm">
                        <span>{item.ctaLabel}</span>
                        <ArrowRight size={13} />
                      </Button>
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </DirectorySidebarLayout>
  );
}
