"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Armchair,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  SteeringWheel,
} from "@phosphor-icons/react";
import type { BusBookingRecord, BusSchedule } from "@/lib/types";
import {
  buildSeatMapForSchedule,
  formatNpr,
} from "@/lib/services/travelService";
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

export function BusSeatSelectorModal({
  schedule,
  travelDate,
  defaultTravelers: _defaultTravelers,
  onClose,
}: {
  schedule: BusSchedule;
  travelDate: string;
  defaultTravelers: number;
  onClose: () => void;
}) {
  void _defaultTravelers;
  const { addBusBooking } = useTrip();
  const { data: citiesData } = useCities();
  const citiesMap = citiesData?.cities;

  const [liveUnavailableSeatIds, setLiveUnavailableSeatIds] = useState<string[]>(
    schedule.bookedSeatIds
  );
  const holdIdRef = useRef<string | null>(null);
  const holderIdRef = useRef<string>(getClientTabHolderId());

  const effectiveSchedule = useMemo(
    () => ({
      ...schedule,
      bookedSeatIds: liveUnavailableSeatIds,
    }),
    [schedule, liveUnavailableSeatIds]
  );

  const seats = useMemo(
    () => buildSeatMapForSchedule(effectiveSchedule),
    [effectiveSchedule]
  );

  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const goTo = (next: 0 | 1 | 2) => {
    setDirection(next > step ? 1 : -1);
    setStep(next);
  };
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);

  const refreshAvailability = useCallback(async () => {
    try {
      const avail = await fetchSeatAvailability({
        type: "bus",
        resourceId: schedule.id,
        travelDate,
        holderId: holderIdRef.current,
      });
      setLiveUnavailableSeatIds([
        ...new Set([...avail.bookedSeatIds, ...avail.heldSeatIds]),
      ]);
    } catch {
      // Keep fallback schedule availability
    }
  }, [schedule.id, travelDate]);

  useEffect(() => {
    const holderId = holderIdRef.current;
    void refreshAvailability();
    return () => {
      if (holdIdRef.current) {
        void releaseSeatHoldApi(holdIdRef.current, holderId).catch(
          () => undefined
        );
        holdIdRef.current = null;
      }
    };
  }, [refreshAvailability]);

  const [boardingPoint, setBoardingPoint] = useState<string>(
    `${schedule.boardingPoints[0].name} (${schedule.boardingPoints[0].time})`
  );
  const [droppingPoint, setDroppingPoint] = useState<string>(
    `${schedule.droppingPoints[0].name} (${schedule.droppingPoints[0].time})`
  );
  const [fullName, setFullName] = useState("");
  const [age, setAge] = useState("27");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedRecord, setConfirmedRecord] =
    useState<BusBookingRecord | null>(null);

  const syncSeatHold = async (nextSeatIds: string[]) => {
    if (nextSeatIds.length === 0) {
      if (holdIdRef.current) {
        const prevHold = holdIdRef.current;
        holdIdRef.current = null;
        await releaseSeatHoldApi(prevHold, holderIdRef.current).catch(
          () => undefined
        );
      }
      return true;
    }

    try {
      const { hold } = await createSeatHoldApi({
        type: "bus",
        resourceId: schedule.id,
        travelDate,
        seatIds: nextSeatIds,
        holderId: holderIdRef.current,
      });
      holdIdRef.current = hold.id;
      return true;
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Selected seat is no longer available.";
      setFormError(msg);
      await refreshAvailability();
      return false;
    }
  };

  const toggleSeat = (id: string, isBooked: boolean) => {
    if (isBooked) return;
    setFormError(null);
    const nextSeatIds = selectedSeatIds.includes(id)
      ? selectedSeatIds.filter((item) => item !== id)
      : selectedSeatIds.length >= 6
        ? null
        : [...selectedSeatIds, id];

    if (nextSeatIds === null) {
      setFormError("Select up to 6 seats per booking.");
      return;
    }

    setSelectedSeatIds(nextSeatIds);
    void syncSeatHold(nextSeatIds).then((ok) => {
      if (!ok) {
        setSelectedSeatIds((curr) => curr.filter((s) => s !== id));
      }
    });
  };

  const totalPrice = selectedSeatIds.length * schedule.priceNpr;

  const rows = useMemo(() => {
    const grouped: Record<number, typeof seats> = {};
    for (const s of seats) {
      if (!grouped[s.row]) grouped[s.row] = [];
      grouped[s.row].push(s);
    }
    return Object.values(grouped);
  }, [seats]);

  const handleNextToDetails = async () => {
    if (selectedSeatIds.length === 0) {
      setFormError("Select at least one seat.");
      return;
    }
    const ok = await syncSeatHold(selectedSeatIds);
    if (!ok) return;
    setFormError(null);
    goTo(1);
  };

  const handleConfirm = async () => {
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setFormError("Enter passenger name, phone number, and email.");
      return;
    }
    setFormError(null);
    try {
      const result = await createBookingApi({
        type: "bus",
        scheduleId: schedule.id,
        travelDate,
        selectedSeatIds: [...selectedSeatIds].sort(),
        boardingPoint,
        droppingPoint,
        holdId: holdIdRef.current ?? undefined,
        holderId: holderIdRef.current,
        primaryPassenger: {
          fullName: fullName.trim(),
          age: Number(age) || 25,
          phone: phone.trim(),
          email: email.trim(),
        },
      });
      holdIdRef.current = null;
      const record = result.booking.record as BusBookingRecord;
      addBusBooking(record, undefined, result.trip);
      setConfirmedRecord(record);
      goTo(2);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not complete booking.";
      setFormError(msg);
      await refreshAvailability();
    }
  };

  const stickyFooter =
    step === 0 ? (
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="text-xs text-ink-muted block">
            {selectedSeatIds.length > 0
              ? `Seats ${selectedSeatIds.join(", ")}`
              : "No seat selected"}
          </span>
          <span className="font-mono text-base font-semibold text-ink">
            <AnimatedNumber value={totalPrice} format={formatNpr} />
          </span>
        </div>
        <Button type="button" onClick={handleNextToDetails}>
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
            setFormError(null);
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
      title={`${schedule.operatorName} · ${schedule.departureTime}`}
      subtitle={`${getCityName(citiesMap, schedule.origin)} to ${getCityName(citiesMap, schedule.destination)} · ${travelDate}`}
      maxWidthClass="max-w-2xl"
      footer={stickyFooter}
    >
      <div className="space-y-5">
        <StepProgress
          steps={["Select seats", "Passenger details", "Confirmation"]}
          currentStep={step}
        />

        <TransitionPanel activeIndex={step} direction={direction}>
          {[
            <div key="seats" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-xs border border-line-strong bg-surface inline-block" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-xs bg-brand inline-block" />
                    Selected
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-xs bg-elevated inline-block" />
                    Booked
                  </span>
                </div>
                <span className="font-mono text-ink font-medium">
                  {formatNpr(schedule.priceNpr)} / seat
                </span>
              </div>

              <div className="rounded-xl border border-line-strong bg-canvas p-4 max-w-sm mx-auto space-y-3">
                <div className="pb-2.5 border-b border-line flex items-center justify-between text-xs text-ink-muted">
                  <span>Door</span>
                  <span className="inline-flex items-center gap-1 text-ink-secondary">
                    <SteeringWheel size={15} />
                    Driver
                  </span>
                </div>

                <div className="space-y-2">
                  {rows.map((rowSeats, idx) => {
                    const is2x1 = schedule.layoutType === "2x1";
                    const leftSeats = is2x1
                      ? rowSeats.slice(0, 1)
                      : rowSeats.slice(0, 2);
                    const rightSeats = is2x1
                      ? rowSeats.slice(1, 3)
                      : rowSeats.slice(2, 4);

                    return (
                      <div
                        key={idx}
                        className="grid grid-cols-5 items-center gap-2"
                      >
                        <div
                          className={`${is2x1
                            ? "col-span-2"
                            : "col-span-2 grid grid-cols-2 gap-1.5"
                            }`}
                        >
                          {leftSeats.map((seat) => {
                            const selected = selectedSeatIds.includes(seat.id);
                            return (
                              <button
                                key={seat.id}
                                type="button"
                                disabled={seat.isBooked}
                                onClick={() => toggleSeat(seat.id, seat.isBooked)}
                                aria-label={`Seat ${seat.id} ${seat.isBooked
                                  ? "Booked"
                                  : selected
                                    ? "Selected"
                                    : "Available"
                                  }`}
                                className={`w-full min-h-[44px] rounded-lg border text-xs font-mono font-medium flex flex-col items-center justify-center transition-[color,background-color,border-color,transform] duration-150 active:scale-95 ${seat.isBooked
                                  ? "border-line bg-elevated text-ink-muted/50 cursor-not-allowed line-through"
                                  : selected
                                    ? "border-brand bg-brand text-brand-fg cursor-pointer"
                                    : "border-line-strong bg-surface text-ink hover:border-brand cursor-pointer"
                                  }`}
                              >
                                <Armchair
                                  size={14}
                                  weight={selected ? "fill" : "regular"}
                                />
                                <span>{seat.id}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="col-span-1" />

                        <div className="col-span-2 grid grid-cols-2 gap-1.5">
                          {rightSeats.map((seat) => {
                            const selected = selectedSeatIds.includes(seat.id);
                            return (
                              <button
                                key={seat.id}
                                type="button"
                                disabled={seat.isBooked}
                                onClick={() => toggleSeat(seat.id, seat.isBooked)}
                                aria-label={`Seat ${seat.id} ${seat.isBooked
                                  ? "Booked"
                                  : selected
                                    ? "Selected"
                                    : "Available"
                                  }`}
                                className={`w-full min-h-[44px] rounded-lg border text-xs font-mono font-medium flex flex-col items-center justify-center transition-[color,background-color,border-color,transform] duration-150 active:scale-95 ${seat.isBooked
                                  ? "border-line bg-elevated text-ink-muted/50 cursor-not-allowed line-through"
                                  : selected
                                    ? "border-brand bg-brand text-brand-fg cursor-pointer"
                                    : "border-line-strong bg-surface text-ink hover:border-brand cursor-pointer"
                                  }`}
                              >
                                <Armchair
                                  size={14}
                                  weight={selected ? "fill" : "regular"}
                                />
                                <span>{seat.id}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-600 dark:text-red-400 text-center"
                >
                  {formError}
                </p>
              )}
            </div>,

            <div key="details" className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField id="bus-boarding" label="Boarding point">
                  <select
                    id="bus-boarding"
                    value={boardingPoint}
                    onChange={(e) => setBoardingPoint(e.target.value)}
                    className={fieldInputClass}
                  >
                    {schedule.boardingPoints.map((bp) => {
                      const val = `${bp.name} (${bp.time})`;
                      return (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </select>
                </FormField>

                <FormField id="bus-dropping" label="Dropping point">
                  <select
                    id="bus-dropping"
                    value={droppingPoint}
                    onChange={(e) => setDroppingPoint(e.target.value)}
                    className={fieldInputClass}
                  >
                    {schedule.droppingPoints.map((dp) => {
                      const val = `${dp.name} (${dp.time})`;
                      return (
                        <option key={val} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </select>
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField
                  id="pax-name"
                  label="Full name"
                  className="sm:col-span-2"
                >
                  <input
                    id="pax-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className={fieldInputClass}
                  />
                </FormField>

                <FormField id="pax-age" label="Age">
                  <input
                    id="pax-age"
                    type="number"
                    min={5}
                    max={100}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className={`${fieldInputClass} font-mono`}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField id="pax-phone" label="Phone number">
                  <input
                    id="pax-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`${fieldInputClass} font-mono`}
                  />
                </FormField>

                <FormField id="pax-email" label="Email">
                  <input
                    id="pax-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={fieldInputClass}
                  />
                </FormField>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-600 dark:text-red-400"
                >
                  {formError}
                </p>
              )}
            </div>,

            confirmedRecord ? (
              <div key="done" className="space-y-4">
                <div className="p-4 rounded-xl border border-line bg-canvas space-y-2">
                  <div className="flex items-center gap-2 text-ink">
                    <CheckCircle size={20} weight="fill" className="text-brand" />
                    <h3 className="text-base font-semibold">
                      Booking confirmed ·{" "}
                      <span className="font-mono">{confirmedRecord.pnr}</span>
                    </h3>
                  </div>
                </div>

                <div className="rounded-xl border border-line divide-y divide-line text-sm">
                  <div className="p-3 flex justify-between">
                    <span className="text-ink-secondary">Seats</span>
                    <span className="font-mono font-medium text-ink">
                      {confirmedRecord.selectedSeatIds.join(", ")}
                    </span>
                  </div>
                  <div className="p-3 flex justify-between">
                    <span className="text-ink-secondary">Boarding</span>
                    <span className="text-ink">{confirmedRecord.boardingPoint}</span>
                  </div>
                  <div className="p-3 flex justify-between">
                    <span className="text-ink-secondary">Total</span>
                    <span className="font-mono font-semibold text-ink">
                      {formatNpr(confirmedRecord.totalPriceNpr)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/hotels?city=${schedule.destination}&checkIn=${travelDate}`}
                    className="min-h-[44px] px-4 rounded-lg bg-brand hover:bg-brand-hover text-brand-fg text-sm font-medium inline-flex items-center"
                  >
                    Hotels in {getCityName(citiesMap, schedule.destination)}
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
