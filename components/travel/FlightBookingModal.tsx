"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle } from "@phosphor-icons/react";
import type { FlightBookingRecord, FlightOffer } from "@/lib/types";
import { formatDuration, formatNpr } from "@/lib/services/travelService";
import { getCityName, useCities } from "@/lib/api/cities";
import { ApiClientError, getClientTabHolderId } from "@/lib/api/client";
import { createBookingApi } from "@/lib/api/bookings";
import {
  createSeatHoldApi,
  fetchSeatAvailability,
  releaseSeatHoldApi,
} from "@/lib/api/seats";
import { useTrip } from "@/components/providers/TripProvider";
import {
  BottomSheetModal,
  Button,
  FormField,
  StepProgress,
  fieldInputClass,
} from "@/components/ui/primitives";
import { TransitionPanel } from "@/components/motion-primitives/transition-panel";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";

export function FlightBookingModal({
  offer,
  departureDate,
  returnDate,
  defaultPassengers,
  onClose,
}: {
  offer: FlightOffer;
  departureDate: string;
  returnDate?: string;
  defaultPassengers: number;
  onClose: () => void;
}) {
  const { addFlightBooking } = useTrip();
  const { data: citiesData } = useCities();
  const citiesMap = citiesData?.cities;
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const goTo = (next: 0 | 1 | 2) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };
  const [liveSeatsRemaining, setLiveSeatsRemaining] = useState(
    offer.seatsRemaining
  );
  const holdIdRef = useRef<string | null>(null);
  const holderIdRef = useRef<string>(getClientTabHolderId());

  const [passengers, setPassengers] = useState(
    Math.max(1, Math.min(offer.seatsRemaining, defaultPassengers))
  );
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<FlightBookingRecord | null>(null);

  useEffect(() => {
    let active = true;
    const holderId = holderIdRef.current;
    void fetchSeatAvailability({
      type: "flight",
      resourceId: offer.id,
      travelDate: departureDate,
      holderId,
    })
      .then((avail) => {
        if (!active) return;
        setLiveSeatsRemaining(avail.seatsRemaining);
      })
      .catch(() => undefined);

    return () => {
      active = false;
      if (holdIdRef.current) {
        void releaseSeatHoldApi(holdIdRef.current, holderId).catch(
          () => undefined
        );
        holdIdRef.current = null;
      }
    };
  }, [offer.id, departureDate]);

  const airportFeePerPax = 200;
  const totalPrice = passengers * (offer.priceNpr + airportFeePerPax);

  const handleContinueToDetails = async () => {
    setErrorMsg(null);
    try {
      const { hold } = await createSeatHoldApi({
        type: "flight",
        resourceId: offer.id,
        travelDate: departureDate,
        seatCount: passengers,
        holderId: holderIdRef.current,
      });
      holdIdRef.current = hold.id;
      goTo(1);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : "Selected seats are no longer available."
      );
    }
  };

  const handleConfirm = async () => {
    if (!contactName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      setErrorMsg("Enter traveler name, email, and phone number.");
      return;
    }
    setErrorMsg(null);

    try {
      const result = await createBookingApi({
        type: "flight",
        flightId: offer.id,
        departureDate,
        returnDate,
        passengers,
        holdId: holdIdRef.current ?? undefined,
        holderId: holderIdRef.current,
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim(),
      });
      holdIdRef.current = null;
      const record = result.booking.record as FlightBookingRecord;
      addFlightBooking(record, undefined, result.trip);
      setConfirmed(record);
      goTo(2);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : "Could not complete flight booking."
      );
    }
  };

  const footer =
    step === 0 ? (
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="text-xs text-ink-muted block">
            {passengers} {passengers === 1 ? "traveler" : "travelers"}
          </span>
          <span className="font-mono text-base font-semibold text-ink">
            <AnimatedNumber value={totalPrice} format={formatNpr} />
          </span>
        </div>
        <Button type="button" onClick={handleContinueToDetails}>
          <span>Continue</span>
          <ArrowRight size={15} />
        </Button>
      </div>
    ) : step === 1 ? (
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setErrorMsg(null);
            if (holdIdRef.current) {
              const prevHold = holdIdRef.current;
              holdIdRef.current = null;
              void releaseSeatHoldApi(prevHold, holderIdRef.current).catch(
                () => undefined
              );
            }
            goTo(0);
          }}
        >
          <ArrowLeft size={15} />
          <span>Back</span>
        </Button>
        <Button type="button" onClick={handleConfirm}>
          Confirm booking ({formatNpr(totalPrice)})
        </Button>
      </div>
    ) : undefined;

  return (
    <BottomSheetModal
      open
      onClose={onClose}
      title={`${offer.airlineName} ${offer.flightNumber}`}
      subtitle={`${offer.originAirport} to ${offer.destinationAirport} · ${departureDate} · ${offer.departureTime}`}
      maxWidthClass="max-w-xl"
      footer={footer}
    >
      <div className="space-y-5">
        <StepProgress
          steps={["Flight summary", "Traveler details", "Confirmation"]}
          currentStep={step}
        />

        <TransitionPanel activeIndex={step} direction={direction}>
          {[
            <div key="summary" className="space-y-4">
              <div className="p-4 rounded-xl border border-line bg-canvas space-y-1.5 text-sm">
                <p className="font-semibold text-ink">
                  {offer.departureTime} {offer.originAirport} to{" "}
                  {offer.arrivalTime} {offer.destinationAirport} (
                  {formatDuration(offer.durationMinutes)})
                </p>
                <p className="text-xs text-ink-secondary">
                  {offer.aircraft} · {offer.cabinBaggageKg}kg cabin +{" "}
                  {offer.checkedBaggageKg}kg checked ·{" "}
                  {offer.refundable ? "Refundable" : "Non-refundable"}
                </p>
              </div>

              <FormField id="flt-passengers" label="Travelers">
                <select
                  id="flt-passengers"
                  value={passengers}
                  onChange={(e) => setPassengers(Number(e.target.value))}
                  className={fieldInputClass}
                >
                  {Array.from(
                    { length: Math.max(1, Math.min(6, liveSeatsRemaining)) },
                    (_, i) => i + 1
                  ).map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? "traveler" : "travelers"}
                    </option>
                  ))}
                </select>
              </FormField>

              <div className="rounded-xl border border-line divide-y divide-line text-sm">
                <div className="p-3 flex justify-between">
                  <span className="text-ink-secondary">
                    Fare ({passengers} x {formatNpr(offer.priceNpr)})
                  </span>
                  <span className="font-mono text-ink">
                    {formatNpr(passengers * offer.priceNpr)}
                  </span>
                </div>
                <div className="p-3 flex justify-between">
                  <span className="text-ink-secondary">
                    Terminal fee ({passengers} x {formatNpr(airportFeePerPax)})
                  </span>
                  <span className="font-mono text-ink">
                    {formatNpr(passengers * airportFeePerPax)}
                  </span>
                </div>
                <div className="p-3 flex justify-between font-semibold text-ink">
                  <span>Total</span>
                  <span className="font-mono">{formatNpr(totalPrice)}</span>
                </div>
              </div>
            </div>,

            <div key="details" className="space-y-4">
              <FormField id="flt-name" label="Full name">
                <input
                  id="flt-name"
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className={fieldInputClass}
                />
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField id="flt-email" label="Email">
                  <input
                    id="flt-email"
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className={fieldInputClass}
                  />
                </FormField>

                <FormField id="flt-phone" label="Phone number">
                  <input
                    id="flt-phone"
                    type="tel"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className={`${fieldInputClass} font-mono`}
                  />
                </FormField>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-600 dark:text-red-400"
                >
                  {errorMsg}
                </p>
              )}
            </div>,

            confirmed ? (
              <div key="done" className="space-y-4">
                <div className="p-4 rounded-xl border border-line bg-canvas space-y-2">
                  <div className="flex items-center gap-2 text-ink">
                    <CheckCircle size={20} weight="fill" className="text-brand" />
                    <h3 className="text-base font-semibold">
                      Flight confirmed ·{" "}
                      <span className="font-mono">{confirmed.pnr}</span>
                    </h3>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/hotels?city=${offer.destination}&checkIn=${departureDate}`}
                    className="min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center"
                  >
                    Hotels in {getCityName(citiesMap, offer.destination)}
                  </Link>
                  <Link
                    href="/my-trips"
                    className="min-h-[44px] px-4 rounded-lg border border-line-strong bg-surface text-sm font-medium text-ink inline-flex items-center"
                  >
                    View trip
                  </Link>
                </div>
              </div>
            ) : (
              <div key="done" />
            ),
          ]}
        </TransitionPanel>
      </div>
    </BottomSheetModal>
  );
}
