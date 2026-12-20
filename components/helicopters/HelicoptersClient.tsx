"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle,
  Clock,
  Users,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";
import { TransitionPanel } from "@/components/motion-primitives/transition-panel";
import { getCityName, useCities } from "@/lib/api/cities";
import { fetchHelicopters } from "@/lib/api/helicopters";
import { useApiQuery } from "@/lib/api/useApiQuery";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import type { HelicopterBookingRecord, HelicopterTour } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import { DirectorySidebarLayout } from "@/components/catalog/DirectorySidebarLayout";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  BottomSheetModal,
  Button,
  EmptyState,
  FilterChip,
  FormField,
  StepProgress,
  fieldInputClass,
} from "@/components/ui/primitives";

const PAGE_SIZE = 12;

export function HelicoptersClient() {
  const urlParams = useSearchParams();
  const { searchQuery, updateSearchQuery, addHelicopterBooking } = useTrip();

  const { data: citiesData } = useCities();
  const citiesMap = citiesData?.cities;

  const urlKey = urlParams.toString();
  const urlHub = urlParams.get("hub");
  const urlMode = urlParams.get("mode");
  const urlTourSlug = urlParams.get("tour");

  const [hubChoice, setHubChoice] = useState<{
    key: string;
    hub: "all" | "kathmandu" | "pokhara";
  } | null>(null);

  const selectedHub: "all" | "kathmandu" | "pokhara" =
    hubChoice && hubChoice.key === urlKey
      ? hubChoice.hub
      : urlHub === "kathmandu" || urlHub === "pokhara"
        ? urlHub
        : "all";

  const [charterMode, setCharterMode] = useState<"sharing" | "private">(
    urlMode === "private" ? "private" : "sharing"
  );

  const [manualTour, setManualTour] = useState<HelicopterTour | null>(null);
  const [dismissedUrlKey, setDismissedUrlKey] = useState<string | null>(null);

  const [searchText, setSearchText] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);

  const maxPriceNum = maxPrice.trim() ? Number(maxPrice) : undefined;
  const heliQueryKey = JSON.stringify({
    hub: selectedHub,
    charterMode,
    maxPrice: maxPriceNum,
    q: searchText.trim(),
    page,
    pageSize: PAGE_SIZE,
  });

  const { data: heliResult, isLoading: isHeliLoading } = useApiQuery(
    `helicopters:${heliQueryKey}`,
    (signal) =>
      fetchHelicopters(
        {
          hub: selectedHub,
          charterMode,
          maxPrice: maxPriceNum,
          q: searchText.trim(),
          page,
          pageSize: PAGE_SIZE,
        },
        signal
      )
  );

  const paginatedTours = useMemo(() => heliResult?.items ?? [], [heliResult]);
  const totalTours = heliResult?.pagination?.total ?? paginatedTours.length;
  const totalPages = heliResult?.pagination?.totalPages ?? 1;
  const safePage = heliResult?.pagination?.page ?? page;

  const [bookingStep, setBookingStep] = useState<0 | 1 | 2>(0);
  const [stepDirection, setStepDirection] = useState<1 | -1>(1);
  const goToStep = (next: 0 | 1 | 2) => {
    setStepDirection(next > bookingStep ? 1 : -1);
    setBookingStep(next);
  };
  const [passengers, setPassengers] = useState<number>(
    Math.min(5, Math.max(1, searchQuery.travelers))
  );
  const [contactName, setContactName] = useState("Aarav Adhikari");
  const [contactEmail, setContactEmail] = useState(
    "aarav.adhikari@example.com"
  );
  const [contactPhone, setContactPhone] = useState("+977 9841293840");
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const activeTour: HelicopterTour | null = useMemo(() => {
    if (manualTour) return manualTour;
    if (urlTourSlug && dismissedUrlKey !== urlKey) {
      return paginatedTours.find((t) => t.slug === urlTourSlug) ?? null;
    }
    return null;
  }, [manualTour, urlTourSlug, dismissedUrlKey, urlKey, paginatedTours]);

  const resetFilters = () => {
    setHubChoice({ key: urlKey, hub: "all" });
    setCharterMode("sharing");
    setSearchText("");
    setMaxPrice("");
    setPage(1);
  };

  const closeSheet = () => {
    setManualTour(null);
    setDismissedUrlKey(urlKey);
    setBookingStep(0);
    setConfirmedRef(null);
  };

  const openTourSheet = (tour: HelicopterTour) => {
    setManualTour(tour);
    setBookingStep(0);
    setConfirmedRef(null);
  };

  const modalTotalNpr = activeTour
    ? charterMode === "private"
      ? activeTour.privateCharterPriceNpr
      : activeTour.seatSharingPriceNpr * passengers
    : 0;

  const handleConfirmCharter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTour || !contactName.trim() || !contactEmail.trim()) return;
    const refCode = `HX-${String(Date.now()).slice(-5)}`;
    const record: HelicopterBookingRecord = {
      id: `bk-heli-${Date.now()}`,
      referenceCode: refCode,
      isDemo: true,
      bookedAt: new Date().toISOString().slice(0, 10),
      tourId: activeTour.id,
      tourTitle: activeTour.title,
      departureCity: activeTour.departureCity,
      destinationCity: activeTour.destinationCity,
      flightDate: searchQuery.departureDate,
      charterMode,
      passengers,
      aircraft: activeTour.aircraft,
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      totalPriceNpr: modalTotalNpr,
      status: "Confirmed",
    };
    addHelicopterBooking(record);
    setConfirmedRef(refCode);
    goToStep(2);
  };

  const sidebar = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="heli-search">Search</Label>
        <Input
          id="heli-search"
          value={searchText}
          onChange={(e) => {
            setSearchText(e.target.value);
            setPage(1);
          }}
          placeholder="Everest, Annapurna, Mustang..."
        />
      </div>

      <div className="space-y-2">
        <Label>Departure Hub</Label>
        <div className="flex flex-wrap gap-1.5">
          {(["all", "kathmandu", "pokhara"] as const).map((hub) => (
            <FilterChip
              key={hub}
              active={selectedHub === hub}
              onClick={() => {
                setHubChoice({ key: urlKey, hub });
                setPage(1);
              }}
            >
              {hub === "all" ? "All helipads" : getCityName(citiesMap, hub)}
            </FilterChip>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label>Charter Mode</Label>
        <div className="inline-flex w-full items-center gap-1 p-1 rounded-none bg-elevated text-xs">
          <AnimatedBackground
            value={charterMode}
            onValueChange={(id) =>
              setCharterMode(id as "sharing" | "private")
            }
            className="rounded-none bg-surface border border-line"
          >
            <button
              data-id="sharing"
              type="button"
              className={`flex-1 px-3 py-1.5 rounded-none font-medium transition-colors cursor-pointer ${charterMode === "sharing"
                  ? "text-ink font-semibold"
                  : "text-ink-secondary hover:text-ink"
                }`}
            >
              Seat-sharing
            </button>
            <button
              data-id="private"
              type="button"
              className={`flex-1 px-3 py-1.5 rounded-none font-medium transition-colors cursor-pointer ${charterMode === "private"
                  ? "text-ink font-semibold"
                  : "text-ink-secondary hover:text-ink"
                }`}
            >
              Private charter
            </button>
          </AnimatedBackground>
        </div>
      </div>

      <Separator />

      <div className="space-y-1.5">
        <Label htmlFor="heli-max">Max Price (NPR)</Label>
        <Input
          id="heli-max"
          type="number"
          min={0}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          placeholder="Any budget"
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="heli-date">Flight Date</Label>
        <input
          id="heli-date"
          type="date"
          value={searchQuery.departureDate}
          onChange={(e) =>
            updateSearchQuery({ departureDate: e.target.value })
          }
          className={`${fieldInputClass} font-mono text-xs`}
        />
      </div>
    </div>
  );

  return (
    <>
      <DirectorySidebarLayout
        title="Helicopter Tours & Charters"
        subtitle="Compare seat-sharing and private charters across Everest, Annapurna, and Mustang."
        sidebar={sidebar}
        mobileFilterCount={
          (selectedHub !== "all" ? 1 : 0) +
          (searchText ? 1 : 0) +
          (maxPrice ? 1 : 0)
        }
        onResetFilters={resetFilters}
        resultCount={totalTours}
        pagination={{
          page: safePage,
          totalPages,
          onPageChange: setPage,
        }}
      >
        {/* Tours Grid */}
        {isHeliLoading && !heliResult ? (
          <DirectoryViewSkeleton />
        ) : paginatedTours.length === 0 ? (
          <EmptyState
            title="No helicopter tours match these filters."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetFilters}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {paginatedTours.map((tour) => {
                const shownPrice =
                  charterMode === "private"
                    ? tour.privateCharterPriceNpr
                    : tour.seatSharingPriceNpr;

                return (
                  <motion.article
                    key={tour.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                    className="group rounded-xl border border-line bg-surface overflow-hidden flex flex-col justify-between hover:border-brand transition-colors"
                  >
                    <div>
                      <Link
                        href={`/helicopters/${tour.slug}`}
                        className="relative aspect-[16/10] w-full bg-elevated overflow-hidden block"
                      >
                        <Image
                          src={tour.image}
                          alt={tour.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                          className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                        />
                      </Link>

                      <div className="p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-terracotta truncate">
                            {tour.regionLabel}
                          </span>
                          <span className="font-mono text-ink-muted shrink-0">
                            {tour.aircraft.split(" ")[0]}{" "}
                            {tour.aircraft.split(" ")[1]}
                          </span>
                        </div>

                        <Link href={`/helicopters/${tour.slug}`} className="block">
                          <h2 className="font-display text-lg font-medium text-ink group-hover:text-brand line-clamp-1 leading-snug transition-colors">
                            {tour.title}
                          </h2>
                        </Link>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Clock size={13} />
                            {formatDuration(tour.durationMinutes)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users size={13} />
                            Up to {tour.maxPassengers}
                          </span>
                          <span>{getCityName(citiesMap, tour.departureCity)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="px-4 py-3 border-t border-line bg-canvas/50 space-y-2.5">
                      <div>
                        <AnimatedNumber
                          value={shownPrice}
                          format={formatNpr}
                          className="font-mono text-base font-semibold text-ink"
                        />
                        <span className="text-xs text-ink-muted">
                          {" "}
                          / {charterMode === "private" ? "aircraft" : "seat"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <Link
                          href={`/helicopters/${tour.slug}`}
                          className="flex-1 min-h-[36px] px-3 rounded-none border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink inline-flex items-center justify-center whitespace-nowrap transition-colors"
                        >
                          Details
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          className="flex-1"
                          onClick={() => openTourSheet(tour)}
                        >
                          <span>Book</span>
                        </Button>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}

      </DirectorySidebarLayout>

      {/* Helicopter Charter Booking Modal */}
      <BottomSheetModal
        open={Boolean(activeTour)}
        onClose={closeSheet}
        title={activeTour?.title ?? "Helicopter charter"}
        subtitle={
          activeTour
            ? `${activeTour.departureHub} · ${activeTour.aircraft}`
            : ""
        }
      >
        {activeTour && (
          <div className="space-y-5">
            <StepProgress
              steps={["Charter options", "Passenger details", "Saved to trip"]}
              currentStep={bookingStep}
            />

            <TransitionPanel activeIndex={bookingStep} direction={stepDirection}>
              {[
                <div key="options" className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setCharterMode("sharing")}
                      className={`p-3.5 rounded-xl border text-left space-y-1 cursor-pointer ${charterMode === "sharing"
                          ? "border-brand bg-brand-soft"
                          : "border-line bg-surface"
                        }`}
                    >
                      <span className="text-xs font-semibold text-ink block">
                        Seat-sharing charter
                      </span>
                      <span className="font-mono text-sm font-semibold text-ink block">
                        {formatNpr(activeTour.seatSharingPriceNpr)} / guest
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCharterMode("private")}
                      className={`p-3.5 rounded-xl border text-left space-y-1 cursor-pointer ${charterMode === "private"
                          ? "border-brand bg-brand-soft"
                          : "border-line bg-surface"
                        }`}
                    >
                      <span className="text-xs font-semibold text-ink block">
                        Private helicopter (up to 5)
                      </span>
                      <span className="font-mono text-sm font-semibold text-ink block">
                        {formatNpr(activeTour.privateCharterPriceNpr)} total
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <FormField id="heli-bk-date" label="Flight date">
                      <input
                        id="heli-bk-date"
                        type="date"
                        value={searchQuery.departureDate}
                        onChange={(e) =>
                          updateSearchQuery({ departureDate: e.target.value })
                        }
                        className={`${fieldInputClass} font-mono`}
                      />
                    </FormField>

                    <FormField id="heli-bk-pax" label="Passengers">
                      <select
                        id="heli-bk-pax"
                        value={passengers}
                        onChange={(e) => setPassengers(Number(e.target.value))}
                        className={fieldInputClass}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? "passenger" : "passengers"}
                          </option>
                        ))}
                      </select>
                    </FormField>
                  </div>

                  <div className="rounded-xl border border-line bg-canvas p-3.5 text-xs text-ink-secondary space-y-1">
                    <p className="font-medium text-ink">
                      Altitude & weather window: {activeTour.weatherWindow}
                    </p>
                    <p>
                      Includes supplemental oxygen onboard and flexible morning
                      hold if Lukla or mountain pass visibility shifts.
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-line">
                    <div>
                      <span className="text-xs text-ink-muted block">
                        Estimated charter total
                      </span>
                      <AnimatedNumber
                        value={modalTotalNpr}
                        format={formatNpr}
                        className="font-mono text-lg font-semibold text-ink"
                      />
                    </div>
                    <Button type="button" onClick={() => goToStep(1)}>
                      Continue
                    </Button>
                  </div>
                </div>,

                <form key="details" onSubmit={handleConfirmCharter} className="space-y-4">
                  <FormField id="heli-name" label="Lead passenger full name">
                    <input
                      id="heli-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className={fieldInputClass}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField id="heli-email" label="Email">
                      <input
                        id="heli-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        className={fieldInputClass}
                      />
                    </FormField>

                    <FormField id="heli-phone" label="Phone">
                      <input
                        id="heli-phone"
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        className={fieldInputClass}
                      />
                    </FormField>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => goToStep(0)}
                    >
                      Back
                    </Button>
                    <Button type="submit">
                      Confirm charter ({formatNpr(modalTotalNpr)})
                    </Button>
                  </div>
                </form>,

                <div key="done" className="space-y-4 py-2">
                  <div className="flex items-start gap-3 p-4 rounded-xl border border-line bg-canvas">
                    <CheckCircle
                      size={22}
                      weight="fill"
                      className="text-brand shrink-0 mt-0.5"
                    />
                    <div className="space-y-1 text-sm">
                      <p className="font-semibold text-ink">
                        Charter saved to your trip ({confirmedRef})
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {activeTour.title} on{" "}
                        <span className="font-mono">
                          {searchQuery.departureDate}
                        </span>{" "}
                        · {passengers}{" "}
                        {passengers === 1 ? "passenger" : "passengers"} (
                        {charterMode === "private" ? "Private" : "Seat-sharing"}).
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                    <Button variant="outline" type="button" onClick={closeSheet}>
                      Close
                    </Button>
                    <Link
                      href="/my-trips"
                      onClick={closeSheet}
                      className="min-h-[44px] px-4 rounded-none bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center gap-1.5"
                    >
                      <span>View in My Trips</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </div>,
              ]}
            </TransitionPanel>
          </div>
        )}
      </BottomSheetModal>
    </>
  );
}
