"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AirplaneInFlight,
  ArrowRight,
  CheckCircle,
  Clock,
  Mountains,
  SunHorizon,
  Users,
} from "@phosphor-icons/react";
import { CITIES } from "@/lib/data/cities";
import { HELICOPTER_TOURS } from "@/lib/data/expeditions";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import type { HelicopterBookingRecord, HelicopterTour } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import {
  BottomSheetModal,
  Button,
  DemoNote,
  EmptyState,
  FilterChip,
  FormField,
  StepProgress,
  fieldInputClass,
} from "@/components/ui/primitives";

export function HelicoptersClient() {
  const urlParams = useSearchParams();
  const { searchQuery, updateSearchQuery, addHelicopterBooking } = useTrip();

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

  const activeTour: HelicopterTour | null = useMemo(() => {
    if (manualTour) return manualTour;
    if (urlTourSlug && dismissedUrlKey !== urlKey) {
      return HELICOPTER_TOURS.find((t) => t.slug === urlTourSlug) ?? null;
    }
    return null;
  }, [manualTour, urlTourSlug, dismissedUrlKey, urlKey]);

  const [bookingStep, setBookingStep] = useState<0 | 1 | 2>(0);
  const [passengers, setPassengers] = useState<number>(
    Math.min(5, Math.max(1, searchQuery.travelers))
  );
  const [contactName, setContactName] = useState("Aarav Adhikari");
  const [contactEmail, setContactEmail] = useState(
    "aarav.adhikari@example.com"
  );
  const [contactPhone, setContactPhone] = useState("+977 9841293840");
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const filteredTours = useMemo(() => {
    return HELICOPTER_TOURS.filter((t) =>
      selectedHub === "all" ? true : t.departureCity === selectedHub
    );
  }, [selectedHub]);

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
      status: "Demo booking",
    };
    addHelicopterBooking(record);
    setConfirmedRef(refCode);
    setBookingStep(2);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Architectural Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
              Air charter · Nepal
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink">
              Helicopter tours
            </h1>
          </div>
          <span className="font-mono text-xs text-ink-secondary">
            {filteredTours.length}{" "}
            {filteredTours.length === 1 ? "charter" : "charters"}
          </span>
        </div>

        {/* Filter Bar */}
        <div className="p-4 rounded-xl border border-line bg-surface flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["all", "kathmandu", "pokhara"] as const).map((hub) => (
              <FilterChip
                key={hub}
                active={selectedHub === hub}
                onClick={() => setHubChoice({ key: urlKey, hub })}
              >
                {hub === "all"
                  ? "All helipads"
                  : `From ${CITIES[hub].name}`}
              </FilterChip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-elevated text-xs">
              <button
                type="button"
                onClick={() => setCharterMode("sharing")}
                className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                  charterMode === "sharing"
                    ? "bg-surface text-ink border border-line"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Seat-sharing
              </button>
              <button
                type="button"
                onClick={() => setCharterMode("private")}
                className={`px-3 py-1.5 rounded-md font-medium cursor-pointer ${
                  charterMode === "private"
                    ? "bg-surface text-ink border border-line"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Private charter
              </button>
            </div>

            <input
              type="date"
              aria-label="Flight date"
              value={searchQuery.departureDate}
              onChange={(e) =>
                updateSearchQuery({ departureDate: e.target.value })
              }
              className="min-h-[40px] px-3 rounded-lg border border-line-strong bg-surface font-mono text-xs text-ink"
            />
          </div>
        </div>
      </div>

      {/* Tours Grid */}
      {filteredTours.length === 0 ? (
        <EmptyState title="No helicopter tours match this hub." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredTours.map((tour) => {
            const shownPrice =
              charterMode === "private"
                ? tour.privateCharterPriceNpr
                : tour.seatSharingPriceNpr;

            return (
              <article
                key={tour.id}
                className="rounded-xl border border-line bg-surface overflow-hidden flex flex-col justify-between hover:border-brand transition-colors"
              >
                <div>
                  <div className="relative aspect-[16/9] w-full bg-elevated overflow-hidden">
                    <Image
                      src={tour.image}
                      alt={tour.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                    <span className="absolute top-3.5 left-3.5 px-3 py-1 rounded-full bg-black/65 text-white font-mono text-xs">
                      {tour.regionLabel}
                    </span>
                    <span className="absolute bottom-3.5 left-3.5 px-2.5 py-1 rounded-md bg-white/92 text-slate-900 font-mono text-[11px] font-medium">
                      {tour.aircraft}
                    </span>
                  </div>

                  <div className="p-5 space-y-3.5">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <AirplaneInFlight size={14} className="text-brand" />
                          {tour.departureHub}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock size={13} />
                          {formatDuration(tour.durationMinutes)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users size={13} />
                          Up to {tour.maxPassengers}
                        </span>
                      </div>

                      <h2 className="font-display text-lg sm:text-xl font-semibold text-ink">
                        {tour.title}
                      </h2>
                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {tour.shortSummary}
                      </p>
                    </div>

                    {/* Route Stops */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-ink-secondary pt-1">
                      {tour.routeStops.map((stop, idx) => (
                        <React.Fragment key={stop}>
                          <span className="px-2 py-0.5 rounded bg-elevated font-medium text-ink">
                            {stop}
                          </span>
                          {idx < tour.routeStops.length - 1 && (
                            <ArrowRight size={11} className="text-ink-muted" />
                          )}
                        </React.Fragment>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <SunHorizon size={14} className="text-brand" />
                        {tour.weatherWindow}
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Mountains size={14} className="text-brand" />
                        Max {tour.maxAltitudeMeters.toLocaleString()} m
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-line bg-canvas/50 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-mono text-base sm:text-lg font-semibold text-ink">
                      {formatNpr(shownPrice)}
                    </span>
                    <span className="text-xs text-ink-muted">
                      {" "}
                      / {charterMode === "private" ? "aircraft" : "seat"}
                    </span>
                  </div>

                  <Button
                    type="button"
                    onClick={() => openTourSheet(tour)}
                  >
                    <span>Book charter</span>
                    <ArrowRight size={14} />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <DemoNote />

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

            {bookingStep === 0 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setCharterMode("sharing")}
                    className={`p-3.5 rounded-xl border text-left space-y-1 cursor-pointer ${
                      charterMode === "sharing"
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
                    className={`p-3.5 rounded-xl border text-left space-y-1 cursor-pointer ${
                      charterMode === "private"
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
                    <span className="font-mono text-lg font-semibold text-ink">
                      {formatNpr(modalTotalNpr)}
                    </span>
                  </div>
                  <Button type="button" onClick={() => setBookingStep(1)}>
                    Continue
                  </Button>
                </div>
              </div>
            )}

            {bookingStep === 1 && (
              <form onSubmit={handleConfirmCharter} className="space-y-4">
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

                <DemoNote />

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-line">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setBookingStep(0)}
                  >
                    Back
                  </Button>
                  <Button type="submit">
                    Save demo charter ({formatNpr(modalTotalNpr)})
                  </Button>
                </div>
              </form>
            )}

            {bookingStep === 2 && (
              <div className="space-y-4 py-2">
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

                <DemoNote />

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
                  <Button variant="outline" type="button" onClick={closeSheet}>
                    Close
                  </Button>
                  <Link
                    href="/my-trips"
                    onClick={closeSheet}
                    className="min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center gap-1.5"
                  >
                    <span>View in My Trips</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </BottomSheetModal>
    </div>
  );
}
