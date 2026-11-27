"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check, CheckCircle, Star } from "@phosphor-icons/react";
import type { HotelBookingRecord, HotelProperty } from "@/lib/types";
import { CITIES } from "@/lib/data/cities";
import { HOTEL_MEDIA } from "@/lib/config/media";
import { SITE_CONFIG } from "@/lib/config/site";
import { formatNpr } from "@/lib/services/travelService";
import { useTrip } from "@/components/providers/TripProvider";
import {
  BottomSheetModal,
  Button,
  DemoNote,
  FormField,
  fieldInputClass,
} from "@/components/ui/primitives";

export function HotelDetailClient({ hotel }: { hotel: HotelProperty }) {
  const { searchQuery, updateSearchQuery, addHotelBooking } = useTrip();

  const galleryImages = useMemo(() => {
    return hotel.gallery.length >= 2
      ? hotel.gallery
      : [hotel.heroImage, ...hotel.rooms.map((r) => r.image)];
  }, [hotel]);

  const [activePhoto, setActivePhoto] = useState<string>(galleryImages[0]);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    hotel.rooms[0].id
  );
  const [mobileReserveOpen, setMobileReserveOpen] = useState(false);

  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] =
    useState<HotelBookingRecord | null>(null);

  const selectedRoom =
    hotel.rooms.find((r) => r.id === selectedRoomId) ?? hotel.rooms[0];

  const nights = useMemo(() => {
    const s = Date.parse(searchQuery.departureDate);
    const e = Date.parse(searchQuery.returnDate);
    if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 2;
    return Math.max(1, Math.round((e - s) / 86400000));
  }, [searchQuery.departureDate, searchQuery.returnDate]);

  const subtotal = nights * selectedRoom.pricePerNightNpr;
  const serviceCharge = Math.round(subtotal * 0.1);
  const totalPrice = subtotal + serviceCharge;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestEmail.trim() || !guestPhone.trim()) {
      setFormError("Enter guest name, email, and phone number.");
      return;
    }
    setFormError(null);

    const confNum = 10000 + (Date.now() % 89999);
    const record: HotelBookingRecord = {
      id: `bk-htl-${Date.now()}`,
      confirmationCode: `YT-H${confNum}`,
      isDemo: true,
      bookedAt: new Date().toISOString().slice(0, 10),
      hotelId: hotel.id,
      hotelSlug: hotel.slug,
      hotelName: hotel.name,
      city: hotel.city,
      neighborhood: hotel.neighborhood,
      coordinates: hotel.coordinates,
      heroImage: hotel.heroImage,
      roomId: selectedRoom.id,
      roomName: selectedRoom.name,
      checkInDate: searchQuery.departureDate,
      checkOutDate: searchQuery.returnDate,
      nights,
      guests: searchQuery.travelers,
      guestName: guestName.trim(),
      guestEmail: guestEmail.trim(),
      guestPhone: guestPhone.trim(),
      specialRequests: specialRequests.trim() || undefined,
      totalPriceNpr: totalPrice,
      status: "Demo booking",
    };

    addHotelBooking(record);
    setConfirmedBooking(record);
  };

  const heroAlt =
    HOTEL_MEDIA[hotel.id]?.hero.alt ??
    `${hotel.name} in ${CITIES[hotel.city].name}`;

  const renderReservationContent = () => {
    if (confirmedBooking) {
      return (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-line bg-canvas space-y-1.5">
            <div className="flex items-center gap-2 text-ink">
              <CheckCircle size={20} weight="fill" className="text-brand" />
              <h3 className="text-base font-semibold">
                Demo reservation saved ·{" "}
                <span className="font-mono">
                  {confirmedBooking.confirmationCode}
                </span>
              </h3>
            </div>
            <p className="text-xs text-ink-secondary">
              {SITE_CONFIG.bookingDemoNotice}
            </p>
          </div>

          <div className="rounded-xl border border-line divide-y divide-line text-sm">
            <div className="p-3 flex justify-between">
              <span className="text-ink-secondary">Dates</span>
              <span className="font-mono text-ink">
                {confirmedBooking.checkInDate} to{" "}
                {confirmedBooking.checkOutDate}
              </span>
            </div>
            <div className="p-3 flex justify-between font-semibold text-ink">
              <span>Total (demo)</span>
              <span className="font-mono">
                {formatNpr(confirmedBooking.totalPriceNpr)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/planner"
              className="min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium flex items-center justify-center"
            >
              Open itinerary
            </Link>
            <Link
              href="/my-trips"
              className="min-h-[44px] px-4 rounded-lg border border-line-strong bg-surface text-sm font-medium text-ink flex items-center justify-center"
            >
              View trip
            </Link>
          </div>
        </div>
      );
    }

    return (
      <form onSubmit={handleConfirm} className="space-y-4">
        <div>
          <p className="text-xs text-ink-muted">Selected room</p>
          <h2 className="text-base font-semibold text-ink">
            {selectedRoom.name}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <FormField id="dtl-checkin" label="Check-in">
            <input
              id="dtl-checkin"
              type="date"
              value={searchQuery.departureDate}
              onChange={(e) =>
                updateSearchQuery({ departureDate: e.target.value })
              }
              className={`${fieldInputClass} font-mono text-xs`}
            />
          </FormField>

          <FormField id="dtl-checkout" label="Check-out">
            <input
              id="dtl-checkout"
              type="date"
              min={searchQuery.departureDate}
              value={searchQuery.returnDate}
              onChange={(e) =>
                updateSearchQuery({ returnDate: e.target.value })
              }
              className={`${fieldInputClass} font-mono text-xs`}
            />
          </FormField>
        </div>

        <FormField id="dtl-guests" label="Guests">
          <select
            id="dtl-guests"
            value={searchQuery.travelers}
            onChange={(e) =>
              updateSearchQuery({ travelers: Number(e.target.value) })
            }
            className={fieldInputClass}
          >
            {[1, 2, 3, 4].map((g) => (
              <option key={g} value={g}>
                {g} {g === 1 ? "guest" : "guests"}
              </option>
            ))}
          </select>
        </FormField>

        <div className="space-y-3 pt-2 border-t border-line">
          <FormField id="gst-name" label="Full name">
            <input
              id="gst-name"
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              className={fieldInputClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="gst-email" label="Email">
              <input
                id="gst-email"
                type="email"
                required
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className={fieldInputClass}
              />
            </FormField>

            <FormField id="gst-phone" label="Phone">
              <input
                id="gst-phone"
                type="tel"
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>
          </div>

          <FormField id="gst-req" label="Notes (optional)">
            <input
              id="gst-req"
              type="text"
              value={specialRequests}
              onChange={(e) => setSpecialRequests(e.target.value)}
              className={fieldInputClass}
            />
          </FormField>
        </div>

        <div className="rounded-xl border border-line divide-y divide-line text-sm">
          <div className="p-3 flex justify-between">
            <span className="text-ink-secondary">
              {formatNpr(selectedRoom.pricePerNightNpr)} x {nights}{" "}
              {nights === 1 ? "night" : "nights"}
            </span>
            <span className="font-mono text-ink">{formatNpr(subtotal)}</span>
          </div>
          <div className="p-3 flex justify-between">
            <span className="text-ink-secondary">Taxes & fees (10%)</span>
            <span className="font-mono text-ink">
              {formatNpr(serviceCharge)}
            </span>
          </div>
          <div className="p-3 flex justify-between font-semibold text-ink">
            <span>Total (demo)</span>
            <span className="font-mono">{formatNpr(totalPrice)}</span>
          </div>
        </div>

        <DemoNote text={SITE_CONFIG.bookingDemoNotice} />

        {formError && (
          <p
            role="alert"
            className="text-xs font-medium text-red-600 dark:text-red-400"
          >
            {formError}
          </p>
        )}

        <Button type="submit" fullWidth size="lg">
          Reserve room
        </Button>
      </form>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-28 lg:pb-12 space-y-6">
      <div className="flex items-center justify-between gap-3 text-xs text-ink-secondary">
        <Link
          href={`/hotels?city=${hotel.city}`}
          className="min-h-[40px] inline-flex items-center gap-1.5 font-medium hover:text-ink"
        >
          <ArrowLeft size={15} />
          <span>Hotels in {CITIES[hotel.city].name}</span>
        </Link>
        <span>
          Check-in {hotel.checkInTime} · Check-out {hotel.checkOutTime}
        </span>
      </div>

      {/* Property Header */}
      <div className="space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-semibold text-ink">
            {hotel.name}
          </h1>
          <span className="inline-flex items-center gap-1 text-sm font-medium text-ink">
            <Star size={14} weight="fill" className="text-amber-500" />
            {hotel.guestRating}{" "}
            <span className="text-xs text-ink-muted">
              ({hotel.reviewCount} reviews)
            </span>
          </span>
        </div>
        <p className="text-xs sm:text-sm text-ink-secondary">
          {hotel.starCategory}-star hotel · {hotel.address}
        </p>
      </div>

      {/* Gallery */}
      <div className="space-y-2.5">
        <div className="relative h-60 sm:h-96 w-full rounded-xl overflow-hidden border border-line bg-elevated">
          <Image
            src={activePhoto}
            alt={heroAlt}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 80vw"
            className="object-cover"
          />
        </div>
        {galleryImages.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {galleryImages.map((imgUrl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActivePhoto(imgUrl)}
                aria-label={`Photo ${idx + 1}`}
                className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer ${
                  activePhoto === imgUrl
                    ? "border-brand"
                    : "border-transparent opacity-70 hover:opacity-100"
                }`}
              >
                <Image
                  src={imgUrl}
                  alt={`${hotel.name} photo ${idx + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content + Desktop Sticky Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          <section className="space-y-3">
            <p className="text-sm text-ink-secondary leading-relaxed">
              {hotel.description}
            </p>
            <h2 className="text-base font-semibold text-ink pt-2">Amenities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-ink-secondary">
              {hotel.amenities.map((am) => (
                <div key={am} className="flex items-center gap-2 py-1">
                  <Check size={14} className="text-brand shrink-0" />
                  <span>{am}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-base font-semibold text-ink">Rooms</h2>
            <div className="rounded-xl border border-line bg-surface divide-y divide-line">
              {hotel.rooms.map((room) => {
                const isSelected = room.id === selectedRoom.id;
                return (
                  <div
                    key={room.id}
                    className={`p-4 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center ${
                      isSelected ? "bg-brand-soft/35" : ""
                    }`}
                  >
                    <div className="sm:col-span-3 relative h-32 sm:h-24 rounded-lg overflow-hidden bg-elevated">
                      <Image
                        src={room.image}
                        alt={room.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 150px"
                        className="object-cover"
                      />
                    </div>

                    <div className="sm:col-span-6 space-y-1">
                      <h3 className="text-sm font-semibold text-ink">
                        {room.name}
                      </h3>
                      <p className="text-xs text-ink-secondary">
                        {room.bedConfig} · {room.sizeSqm} sqm · Up to{" "}
                        {room.maxGuests}{" "}
                        {room.maxGuests === 1 ? "guest" : "guests"}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {room.breakfastIncluded
                          ? "Breakfast included"
                          : "Room only"}{" "}
                        ·{" "}
                        {room.freeCancellation
                          ? "Free cancellation"
                          : "Non-refundable"}{" "}
                        · {room.availableRooms} left
                      </p>
                    </div>

                    <div className="sm:col-span-3 flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <div className="sm:text-right">
                        <span className="font-mono text-base font-semibold text-ink block">
                          {formatNpr(room.pricePerNightNpr)}
                        </span>
                        <span className="text-xs text-ink-muted">/ night</span>
                      </div>
                      <Button
                        type="button"
                        variant={isSelected ? "primary" : "outline"}
                        size="sm"
                        onClick={() => setSelectedRoomId(room.id)}
                      >
                        {isSelected ? "Selected" : "Select"}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20 rounded-xl border border-line bg-surface p-5">
          {renderReservationContent()}
        </aside>
      </div>

      {/* Mobile Sticky Action Bar */}
      <div className="lg:hidden fixed bottom-[calc(3.75rem+env(safe-area-inset-bottom))] md:bottom-0 inset-x-0 z-30 border-t border-line bg-surface px-4 py-3 flex items-center justify-between gap-4">
        <div>
          <span className="text-xs text-ink-muted block truncate max-w-[170px]">
            {selectedRoom.name} · {nights}n
          </span>
          <span className="font-mono text-base font-semibold text-ink">
            {formatNpr(totalPrice)}
          </span>
        </div>
        <Button type="button" onClick={() => setMobileReserveOpen(true)}>
          {confirmedBooking ? "View reservation" : "Reserve room"}
        </Button>
      </div>

      <BottomSheetModal
        open={mobileReserveOpen}
        onClose={() => setMobileReserveOpen(false)}
        title={hotel.name}
        subtitle={`${selectedRoom.name} · ${nights} nights`}
      >
        {renderReservationContent()}
      </BottomSheetModal>
    </div>
  );
}
