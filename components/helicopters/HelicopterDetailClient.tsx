"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AirplaneInFlight,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle,
  Clock,
  Mountains,
  SunHorizon,
  Users,
} from "@phosphor-icons/react";
import type { HelicopterBookingRecord, HelicopterTour } from "@/lib/types";
import { fetchHelicopterById } from "@/lib/api/helicopters";
import { useApiQuery } from "@/lib/api/useApiQuery";
import { SITE_CONFIG } from "@/lib/config/site";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import { useTrip } from "@/components/providers/TripProvider";
import {
  BottomSheetModal,
  Button,
  FormField,
  fieldInputClass,
} from "@/components/ui/primitives";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";

export function HelicopterDetailClient({ tour: initialTour }: { tour: HelicopterTour }) {
  const { searchQuery, updateSearchQuery, addHelicopterBooking } = useTrip();
  const { data: detailData } = useApiQuery(
    `helicopter:${initialTour.slug}`,
    (signal) => fetchHelicopterById(initialTour.slug, signal)
  );
  const tour = detailData?.tour ?? initialTour;

  const [charterMode, setCharterMode] = useState<"sharing" | "private">(
    "sharing"
  );
  const [passengers, setPassengers] = useState<number>(
    Math.min(tour.maxPassengers, Math.max(1, searchQuery.travelers))
  );
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<HelicopterBookingRecord | null>(
    null
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  const totalPrice =
    charterMode === "private"
      ? tour.privateCharterPriceNpr
      : tour.seatSharingPriceNpr * passengers;

  const otherTours = detailData?.related ?? [];

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      setFormError("Enter lead passenger name, email, and phone number.");
      return;
    }
    setFormError(null);
    const refCode = `HX-${String(Date.now()).slice(-5)}`;
    const record: HelicopterBookingRecord = {
      id: `bk-heli-${Date.now()}`,
      referenceCode: refCode,
      isDemo: true,
      bookedAt: new Date().toISOString().slice(0, 10),
      tourId: tour.id,
      tourTitle: tour.title,
      departureCity: tour.departureCity,
      destinationCity: tour.destinationCity,
      flightDate: searchQuery.departureDate,
      charterMode,
      passengers,
      aircraft: tour.aircraft,
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      totalPriceNpr: totalPrice,
      status: "Confirmed",
    };
    addHelicopterBooking(record);
    setConfirmed(record);
  };

  const renderBookingForm = () => {
    if (confirmed) {
      return (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-line bg-canvas space-y-1.5">
            <div className="flex items-center gap-2 text-ink">
              <CheckCircle size={20} weight="fill" className="text-brand" />
              <h3 className="text-base font-semibold">
                Charter confirmed,{" "}
                <span className="font-mono">{confirmed.referenceCode}</span>
              </h3>
            </div>
          </div>

          <div className="rounded-xl border border-line divide-y divide-line text-sm">
            <div className="p-3 flex justify-between">
              <span className="text-ink-secondary">Flight date</span>
              <span className="font-mono text-ink">{confirmed.flightDate}</span>
            </div>
            <div className="p-3 flex justify-between">
              <span className="text-ink-secondary">Booking type</span>
              <span className="text-ink">
                {confirmed.charterMode === "private"
                  ? "Private aircraft"
                  : `${confirmed.passengers} sharing ${
                      confirmed.passengers === 1 ? "seat" : "seats"
                    }`}
              </span>
            </div>
            <div className="p-3 flex justify-between font-semibold text-ink">
              <span>Total</span>
              <span className="font-mono">
                {formatNpr(confirmed.totalPriceNpr)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/my-trips"
              className="min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium flex items-center justify-center"
            >
              View in My Trips
            </Link>
            <Link
              href="/explore"
              className="min-h-[44px] px-4 rounded-lg border border-line-strong bg-surface text-sm font-medium text-ink flex items-center justify-center"
            >
              Explore places
            </Link>
          </div>
        </div>
      );
    }

    return (
      <form onSubmit={handleConfirm} className="space-y-4">
        <div className="space-y-2">
          <span className="text-xs font-medium text-ink-secondary block">
            Charter type
          </span>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setCharterMode("sharing")}
              className={`p-3 rounded-lg border text-left space-y-0.5 transition-colors cursor-pointer ${
                charterMode === "sharing"
                  ? "border-brand bg-brand-soft"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <span className="text-xs font-semibold text-ink block">
                Seat-sharing
              </span>
              <span className="font-mono text-xs text-ink-secondary block">
                {formatNpr(tour.seatSharingPriceNpr)} / guest
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCharterMode("private")}
              className={`p-3 rounded-lg border text-left space-y-0.5 transition-colors cursor-pointer ${
                charterMode === "private"
                  ? "border-brand bg-brand-soft"
                  : "border-line bg-surface hover:border-line-strong"
              }`}
            >
              <span className="text-xs font-semibold text-ink block">
                Private charter
              </span>
              <span className="font-mono text-xs text-ink-secondary block">
                {formatNpr(tour.privateCharterPriceNpr)} total
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField id="hdtl-date" label="Flight date">
            <input
              id="hdtl-date"
              type="date"
              value={searchQuery.departureDate}
              onChange={(e) =>
                updateSearchQuery({ departureDate: e.target.value })
              }
              className={`${fieldInputClass} font-mono text-xs`}
            />
          </FormField>

          <FormField id="hdtl-pax" label="Passengers">
            <select
              id="hdtl-pax"
              value={passengers}
              onChange={(e) => setPassengers(Number(e.target.value))}
              className={fieldInputClass}
            >
              {Array.from({ length: tour.maxPassengers }, (_, i) => i + 1).map(
                (n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? "passenger" : "passengers"}
                  </option>
                )
              )}
            </select>
          </FormField>
        </div>

        <div className="space-y-3 pt-2 border-t border-line">
          <FormField id="hdtl-name" label="Lead passenger name">
            <input
              id="hdtl-name"
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className={fieldInputClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="hdtl-email" label="Email">
              <input
                id="hdtl-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className={fieldInputClass}
              />
            </FormField>

            <FormField id="hdtl-phone" label="Phone">
              <input
                id="hdtl-phone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>
          </div>
        </div>

        <div className="rounded-xl border border-line divide-y divide-line text-sm">
          <div className="p-3 flex justify-between">
            <span className="text-ink-secondary">
              {charterMode === "private"
                ? `Private ${tour.aircraft.split(" ")[0]} (up to ${tour.maxPassengers})`
                : `${formatNpr(tour.seatSharingPriceNpr)} x ${passengers} ${
                    passengers === 1 ? "guest" : "guests"
                  }`}
            </span>
            <AnimatedNumber
              value={totalPrice}
              format={formatNpr}
              className="font-mono font-semibold text-ink"
            />
          </div>
        </div>

        {formError && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400"
          >
            {formError}
          </p>
        )}

        <Button type="submit" fullWidth size="lg">
          Reserve charter
        </Button>
      </form>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 lg:pb-12 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-ink-secondary">
        <Link
          href="/helicopters"
          className="min-h-[40px] inline-flex items-center gap-1.5 font-medium hover:text-ink"
        >
          <ArrowLeft size={15} />
          <span>All helicopter charters</span>
        </Link>
        <span className="font-mono">{tour.departureHub}</span>
      </div>

      {/* Editorial Header */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-terracotta block">
          {tour.regionLabel}
        </span>
        <h1 className="font-display text-2xl sm:text-4xl font-medium text-ink leading-tight">
          {tour.title}
        </h1>
        <p className="text-sm sm:text-base text-ink-secondary max-w-2xl leading-relaxed">
          {tour.shortSummary}
        </p>
      </div>

      {/* Clean Edge-to-Edge Photograph */}
      <div className="relative aspect-[16/9] sm:aspect-[21/9] w-full rounded-xl overflow-hidden border border-line bg-elevated">
        <Image
          src={tour.image}
          alt={tour.title}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 1152px"
          className="object-cover"
        />
      </div>

      {/* Main Content + Sticky Charter Booking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Key Flight Specs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-line">
            <div className="space-y-1">
              <span className="text-xs text-ink-muted inline-flex items-center gap-1">
                <Clock size={13} className="text-terracotta" />
                Duration
              </span>
              <p className="font-mono text-sm font-semibold text-ink">
                {formatDuration(tour.durationMinutes)}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-ink-muted inline-flex items-center gap-1">
                <Mountains size={13} className="text-terracotta" />
                Max altitude
              </span>
              <p className="font-mono text-sm font-semibold text-ink">
                {tour.maxAltitudeMeters.toLocaleString()} m
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-ink-muted inline-flex items-center gap-1">
                <Users size={13} className="text-terracotta" />
                Capacity
              </span>
              <p className="font-mono text-sm font-semibold text-ink">
                Up to {tour.maxPassengers}
              </p>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-ink-muted inline-flex items-center gap-1">
                <AirplaneInFlight size={13} className="text-terracotta" />
                Aircraft
              </span>
              <p className="text-sm font-medium text-ink">
                {tour.aircraft.split(" ")[0]} {tour.aircraft.split(" ")[1]}
              </p>
            </div>
          </div>

          {/* Flight Route Timeline */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-medium text-ink">
              Flight corridor &amp; stops
            </h2>
            <ol className="relative ml-2.5 border-l border-line-strong pl-5 space-y-4">
              {tour.routeStops.map((stop, idx) => (
                <li key={stop} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[25px] top-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-canvas ${
                      idx === 0 || idx === tour.routeStops.length - 1
                        ? "bg-terracotta"
                        : "bg-brand"
                    }`}
                  />
                  <p className="text-sm font-medium text-ink">{stop}</p>
                  <p className="text-xs text-ink-muted">
                    {idx === 0
                      ? `Departure from ${tour.departureHub}`
                      : idx === tour.routeStops.length - 1
                        ? "Scenic landing / turnaround stop before return"
                        : "Waypoint along flight corridor"}
                  </p>
                </li>
              ))}
            </ol>
          </section>

          {/* Included Highlights */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-ink">
              Included on this flight
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-ink-secondary">
              {tour.highlights.map((item) => (
                <div key={item} className="flex items-center gap-2 py-1">
                  <Check size={15} className="text-brand shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Weather & Safety Window */}
          <section className="rounded-xl border border-line bg-surface p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-ink">
              <SunHorizon size={17} className="text-terracotta" />
              <span>Weather window: {tour.weatherWindow}</span>
            </div>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
              Mountain flights operate strictly in visual meteorological
              conditions. Supplemental oxygen is carried onboard for flights
              above 4,000 m, and morning departures may shift slightly if valley
              visibility changes.
            </p>
          </section>

          {/* Other Charters */}
          <section className="space-y-4 pt-2">
            <h2 className="font-display text-xl font-medium text-ink">
              More alpine charters
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {otherTours.map((item) => (
                <Link
                  key={item.id}
                  href={`/helicopters/${item.slug}`}
                  className="group rounded-xl border border-line bg-surface hover:border-brand overflow-hidden transition-colors"
                >
                  <div className="relative aspect-[16/10] bg-elevated overflow-hidden">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 320px"
                      className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                    />
                  </div>
                  <div className="p-4 space-y-1">
                    <p className="text-xs text-ink-muted font-mono">
                      {item.regionLabel}
                    </p>
                    <h3 className="font-display text-base font-medium text-ink group-hover:text-brand">
                      {item.title}
                    </h3>
                    <p className="font-mono text-xs font-semibold text-ink pt-1">
                      From {formatNpr(item.seatSharingPriceNpr)}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Desktop Sticky Reservation Card */}
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20 rounded-xl border border-line bg-surface p-5">
          {renderBookingForm()}
        </aside>
      </div>

      {/* Mobile Sticky Action Bar */}
      <div className="lg:hidden fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom))] md:bottom-0 inset-x-0 z-30 border-t border-line bg-surface px-4 py-3 flex items-center justify-between gap-4">
        <div>
          <span className="text-xs text-ink-muted block">
            {charterMode === "private"
              ? "Private aircraft"
              : `${passengers} ${passengers === 1 ? "seat" : "seats"}`}
          </span>
          <AnimatedNumber
            value={totalPrice}
            format={formatNpr}
            className="font-mono text-base font-semibold text-ink"
          />
        </div>
        <Button type="button" onClick={() => setMobileOpen(true)}>
          <span>{confirmed ? "View booking" : "Book charter"}</span>
          <ArrowRight size={14} />
        </Button>
      </div>

      <BottomSheetModal
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={tour.title}
        subtitle={`${tour.departureHub}, ${tour.aircraft}`}
      >
        {renderBookingForm()}
      </BottomSheetModal>
    </div>
  );
}
