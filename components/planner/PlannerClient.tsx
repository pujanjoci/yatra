"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  DotsSixVertical,
  ListBullets,
  MapTrifold,
  Plus,
  Trash,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { CITIES, CITY_LIST } from "@/lib/data/cities";
import { getPlacesByCity } from "@/lib/data/destinations";
import {
  calculateRoadDistanceKm,
  formatDuration,
  formatNpr,
} from "@/lib/services/travelService";
import type { CityId } from "@/lib/types";
import { useTrip } from "@/components/providers/TripProvider";
import { ItineraryMap } from "./ItineraryMap";
import { LocalTransitWidget } from "./LocalTransitWidget";
import {
  BottomSheetModal,
  Button,
  EmptyState,
  FormField,
  fieldInputClass,
} from "@/components/ui/primitives";

export function PlannerClient() {
  const {
    trips,
    activeTrip,
    setActiveTripId,
    createNewTrip,
    addPlaceToItinerary,
    addCustomItineraryItem,
    updateItineraryItem,
    removeItineraryItem,
    moveItineraryItem,
    reorderDayItems,
    moveItemBetweenDays,
    addItineraryDay,
    optimizeDayByProximity,
    applySmartItineraryPreset,
  } = useTrip();

  const [selectedDayNum, setSelectedDayNum] = useState<number>(1);
  const [mobileView, setMobileView] = useState<"schedule" | "map">("schedule");
  const [newTripSheetOpen, setNewTripSheetOpen] = useState(false);
  const [customSheetOpen, setCustomSheetOpen] = useState(false);

  const [newCity, setNewCity] = useState<CityId>("kathmandu");
  const [newOrigin, setNewOrigin] = useState<CityId>("pokhara");
  const [newStart, setNewStart] = useState("2026-12-10");
  const [newEnd, setNewEnd] = useState("2026-12-13");

  const [customTitle, setCustomTitle] = useState("");
  const [customNeighborhood, setCustomNeighborhood] = useState("");
  const [customTime, setCustomTime] = useState("12:30");
  const [customDuration, setCustomDuration] = useState("75");
  const [customCost, setCustomCost] = useState("800");
  const [customNotes, setCustomNotes] = useState("");

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const pointerDragFromRef = useRef<number | null>(null);

  const activeDay =
    activeTrip.itineraryDays.find((d) => d.dayNumber === selectedDayNum) ??
    activeTrip.itineraryDays[0];

  const cityPlaces = useMemo(
    () => getPlacesByCity(activeTrip.destination),
    [activeTrip.destination]
  );

  const primaryHotel = activeTrip.hotelBookings[0];
  const anchorLabel = primaryHotel
    ? `${primaryHotel.hotelName} (${primaryHotel.neighborhood})`
    : CITIES[activeTrip.destination].name;
  const anchorCoords =
    primaryHotel?.coordinates ?? CITIES[activeTrip.destination].coordinates;

  const dayStats = useMemo(() => {
    if (!activeDay) return { totalMins: 0, totalCost: 0, totalKm: 0 };
    let totalMins = 0;
    let totalCost = 0;
    let totalKm = 0;
    let prev = anchorCoords;
    for (const it of activeDay.items) {
      totalMins += it.durationMinutes;
      totalCost += it.estimatedCostNpr;
      totalKm += calculateRoadDistanceKm(prev, it.coordinates);
      prev = it.coordinates;
    }
    return {
      totalMins,
      totalCost,
      totalKm: Math.round(totalKm * 10) / 10,
    };
  }, [activeDay, anchorCoords]);

  const handleCreateTrip = (e: React.FormEvent) => {
    e.preventDefault();
    createNewTrip({
      origin: newOrigin === newCity ? "pokhara" : newOrigin,
      destination: newCity,
      startDate: newStart,
      endDate: newEnd,
      travelers: 2,
    });
    setSelectedDayNum(1);
    setNewTripSheetOpen(false);
  };

  const handleAddCustomStop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim() || !activeDay) return;
    addCustomItineraryItem(activeDay.dayNumber, {
      title: customTitle.trim(),
      neighborhood: customNeighborhood.trim(),
      startTime: customTime,
      durationMinutes: Number(customDuration) || 60,
      estimatedCostNpr: Number(customCost) || 0,
      notes: customNotes.trim(),
    });
    setCustomTitle("");
    setCustomNeighborhood("");
    setCustomNotes("");
    setCustomSheetOpen(false);
  };

  const handleGripPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    idx: number
  ) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerDragFromRef.current = idx;
    setDragIndex(idx);
    setDragOverIndex(idx);
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (pointerDragFromRef.current === null) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const card = el?.closest("[data-stop-index]") as HTMLElement | null;
    if (card) {
      const over = Number(card.dataset.stopIndex);
      if (!Number.isNaN(over)) {
        setDragOverIndex(over);
      }
    }
  };

  const handleGripPointerUp = () => {
    if (
      pointerDragFromRef.current !== null &&
      dragOverIndex !== null &&
      activeDay &&
      pointerDragFromRef.current !== dragOverIndex
    ) {
      reorderDayItems(
        activeDay.dayNumber,
        pointerDragFromRef.current,
        dragOverIndex
      );
    }
    pointerDragFromRef.current = null;
    setDragIndex(null);
    setDragOverIndex(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* Trip Dates & Controls Up Front (No Intro Text, No Badges) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-ink">
              {activeTrip.title}
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              <span className="font-mono">
                {activeTrip.startDate} to {activeTrip.endDate}
              </span>{" "}
              · Starting from {anchorLabel}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="pln-trip-switch" className="sr-only">
              Switch trip
            </label>
            <select
              id="pln-trip-switch"
              value={activeTrip.id}
              onChange={(e) => {
                setActiveTripId(e.target.value);
                setSelectedDayNum(1);
              }}
              className="min-h-[40px] px-3 rounded-lg border border-line-strong bg-surface text-xs font-medium text-ink"
            >
              {trips.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.startDate})
                </option>
              ))}
            </select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setNewTripSheetOpen(true)}
            >
              New trip
            </Button>
          </div>
        </div>

        {/* Day Tabs + Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-elevated">
              <AnimatedBackground
                value={String(activeDay?.dayNumber ?? 1)}
                onValueChange={(id) => setSelectedDayNum(Number(id))}
                className="rounded-md bg-brand"
              >
                {activeTrip.itineraryDays.map((day) => {
                  const selected = activeDay?.dayNumber === day.dayNumber;
                  return (
                    <button
                      key={day.dayNumber}
                      data-id={String(day.dayNumber)}
                      type="button"
                      className={`min-h-[36px] px-3 rounded-md text-xs sm:text-sm font-medium shrink-0 transition-colors cursor-pointer ${
                        selected
                          ? "text-brand-fg font-semibold"
                          : "text-ink-secondary hover:text-ink"
                      }`}
                    >
                      Day {day.dayNumber} ({day.items.length})
                    </button>
                  );
                })}
              </AnimatedBackground>
            </div>
            <button
              type="button"
              onClick={addItineraryDay}
              className="min-h-[40px] px-3 rounded-lg border border-line-strong bg-surface hover:border-brand text-xs font-medium text-ink-secondary hover:text-ink shrink-0 cursor-pointer"
            >
              + Day
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Schedule / Map view switch */}
            <div className="lg:hidden inline-flex items-center gap-1 p-1 rounded-lg bg-elevated">
              <AnimatedBackground
                value={mobileView}
                onValueChange={(id) => setMobileView(id as "schedule" | "map")}
                className="rounded-md bg-surface border border-line"
              >
                <button
                  data-id="schedule"
                  type="button"
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    mobileView === "schedule" ? "text-ink" : "text-ink-secondary"
                  }`}
                >
                  <ListBullets size={14} />
                  <span>Schedule</span>
                </button>
                <button
                  data-id="map"
                  type="button"
                  className={`min-h-[34px] px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                    mobileView === "map" ? "text-ink" : "text-ink-secondary"
                  }`}
                >
                  <MapTrifold size={14} />
                  <span>Map</span>
                </button>
              </AnimatedBackground>
            </div>

            {activeDay && activeDay.items.length > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => optimizeDayByProximity(activeDay.dayNumber)}
              >
                Reorder by distance
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              onClick={() => setCustomSheetOpen(true)}
            >
              <Plus size={14} />
              <span>Add activity</span>
            </Button>
          </div>
        </div>
      </div>

      {activeDay && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Draggable Daily Schedule */}
          <div
            className={`lg:col-span-7 space-y-3 ${
              mobileView === "map" ? "hidden lg:block" : ""
            }`}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`day-${activeDay.dayNumber}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
                className="space-y-3"
              >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
              <span className="font-mono">
                {activeDay.date ?? `Day ${activeDay.dayNumber}`}
              </span>
              <span className="font-mono">
                {formatDuration(dayStats.totalMins)} · {dayStats.totalKm} km ·{" "}
                {formatNpr(dayStats.totalCost)}
              </span>
            </div>

            {activeDay.items.length === 0 ? (
              <EmptyState
                title={`No stops on Day ${activeDay.dayNumber}.`}
                description="Add places from the list or create a custom activity."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => applySmartItineraryPreset("highlights")}
                    >
                      Auto-fill sample day
                    </Button>
                    <Link
                      href={`/explore?city=${activeTrip.destination}`}
                      className="min-h-[40px] px-3 rounded-lg border border-line-strong bg-surface text-xs font-medium text-ink inline-flex items-center"
                    >
                      Explore {CITIES[activeTrip.destination].name}
                    </Link>
                  </div>
                }
              />
            ) : (
              <div className="space-y-3">
                {activeDay.items.map((item, idx) => {
                  const prevCoords =
                    idx === 0
                      ? anchorCoords
                      : activeDay.items[idx - 1].coordinates;
                  const prevName =
                    idx === 0
                      ? primaryHotel?.hotelName ??
                        CITIES[activeTrip.destination].name
                      : activeDay.items[idx - 1].title;
                  const legKm = calculateRoadDistanceKm(
                    prevCoords,
                    item.coordinates
                  );
                  const legDriveMins = Math.max(
                    6,
                    Math.round((legKm / 19) * 60 + 4)
                  );
                  const isDragged = dragIndex === idx;
                  const isDropTarget =
                    dragOverIndex === idx &&
                    dragIndex !== null &&
                    dragIndex !== idx;

                  return (
                    <motion.div
                      key={item.id}
                      layout="position"
                      transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                      data-stop-index={idx}
                      draggable
                      onDragStart={() => {
                        setDragIndex(idx);
                        setDragOverIndex(idx);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIndex(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragIndex !== null && dragIndex !== idx) {
                          reorderDayItems(activeDay.dayNumber, dragIndex, idx);
                        }
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOverIndex(null);
                      }}
                      className="space-y-1.5"
                    >
                      <p className="pl-2 text-xs text-ink-muted">
                        From {prevName}:{" "}
                        <span className="font-mono">
                          {legKm} km · ~{legDriveMins} min drive
                        </span>
                        {legKm <= 2.5
                          ? ` (~${Math.round((legKm / 4.4) * 60)} min walk)`
                          : ""}
                      </p>

                      <article
                        className={`rounded-xl border bg-surface p-4 space-y-3 ${
                          isDropTarget
                            ? "border-brand ring-1 ring-brand"
                            : isDragged
                              ? "border-brand opacity-70"
                              : "border-line"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <button
                              type="button"
                              aria-label={`Drag ${item.title}`}
                              onPointerDown={(e) =>
                                handleGripPointerDown(e, idx)
                              }
                              onPointerMove={handleGripPointerMove}
                              onPointerUp={handleGripPointerUp}
                              onPointerCancel={handleGripPointerUp}
                              className="w-11 h-11 rounded-lg border border-line bg-canvas hover:border-brand text-ink-secondary flex items-center justify-center shrink-0 touch-none cursor-grab active:cursor-grabbing"
                            >
                              <DotsSixVertical size={18} />
                            </button>

                            <div className="min-w-0">
                              <h3 className="text-sm sm:text-base font-semibold text-ink">
                                {idx + 1}. {item.title}
                              </h3>
                              <p className="text-xs text-ink-muted mt-0.5">
                                {item.neighborhood} ·{" "}
                                <span className="font-mono">
                                  {formatDuration(item.durationMinutes)}
                                </span>{" "}
                                ·{" "}
                                <span className="font-mono">
                                  {item.estimatedCostNpr === 0
                                    ? "Free"
                                    : formatNpr(item.estimatedCostNpr)}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                moveItineraryItem(
                                  activeDay.dayNumber,
                                  item.id,
                                  "up"
                                )
                              }
                              aria-label="Move up"
                              className="w-9 h-9 rounded-lg border border-line bg-surface hover:bg-elevated disabled:opacity-35 flex items-center justify-center text-ink cursor-pointer"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              disabled={idx === activeDay.items.length - 1}
                              onClick={() =>
                                moveItineraryItem(
                                  activeDay.dayNumber,
                                  item.id,
                                  "down"
                                )
                              }
                              aria-label="Move down"
                              className="w-9 h-9 rounded-lg border border-line bg-surface hover:bg-elevated disabled:opacity-35 flex items-center justify-center text-ink cursor-pointer"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                removeItineraryItem(
                                  activeDay.dayNumber,
                                  item.id
                                )
                              }
                              aria-label={`Remove ${item.title}`}
                              className="w-9 h-9 rounded-lg border border-line bg-surface hover:border-red-500 hover:text-red-600 flex items-center justify-center text-ink-muted cursor-pointer"
                            >
                              <Trash size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 pt-2.5 border-t border-line items-end">
                          <div className="sm:col-span-3 flex flex-col gap-1">
                            <label
                              htmlFor={`time-${item.id}`}
                              className="text-[11px] font-medium text-ink-secondary"
                            >
                              Time
                            </label>
                            <input
                              id={`time-${item.id}`}
                              type="time"
                              value={item.startTime}
                              onChange={(e) =>
                                updateItineraryItem(
                                  activeDay.dayNumber,
                                  item.id,
                                  { startTime: e.target.value }
                                )
                              }
                              className="min-h-[38px] px-2.5 rounded-lg border border-line-strong bg-surface font-mono text-xs text-ink"
                            />
                          </div>

                          <div className="sm:col-span-3 flex flex-col gap-1">
                            <label
                              htmlFor={`mv-${item.id}`}
                              className="text-[11px] font-medium text-ink-secondary"
                            >
                              Day
                            </label>
                            <select
                              id={`mv-${item.id}`}
                              value={activeDay.dayNumber}
                              onChange={(e) =>
                                moveItemBetweenDays(
                                  activeDay.dayNumber,
                                  Number(e.target.value),
                                  item.id
                                )
                              }
                              className="min-h-[38px] px-2.5 rounded-lg border border-line-strong bg-surface text-xs text-ink"
                            >
                              {activeTrip.itineraryDays.map((d) => (
                                <option key={d.dayNumber} value={d.dayNumber}>
                                  Day {d.dayNumber}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="col-span-2 sm:col-span-6 flex flex-col gap-1">
                            <label
                              htmlFor={`note-${item.id}`}
                              className="text-[11px] font-medium text-ink-secondary"
                            >
                              Note
                            </label>
                            <input
                              id={`note-${item.id}`}
                              type="text"
                              value={item.notes}
                              onChange={(e) =>
                                updateItineraryItem(
                                  activeDay.dayNumber,
                                  item.id,
                                  { notes: e.target.value }
                                )
                              }
                              placeholder="Add a note"
                              className="min-h-[38px] px-3 rounded-lg border border-line-strong bg-surface text-xs text-ink placeholder:text-ink-muted"
                            />
                          </div>
                        </div>
                      </article>
                    </motion.div>
                  );
                })}
              </div>
            )}
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Map + Add Places List */}
          <div
            className={`lg:col-span-5 space-y-5 ${
              mobileView === "schedule" ? "hidden lg:block" : ""
            }`}
          >
            <ItineraryMap
              cityName={CITIES[activeTrip.destination].name}
              anchorLabel={anchorLabel}
              anchorCoords={anchorCoords}
              items={activeDay.items}
              dayNumber={activeDay.dayNumber}
            />

            <div className="rounded-xl border border-line bg-surface p-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <h3 className="text-sm font-semibold text-ink">
                  Places in {CITIES[activeTrip.destination].name}
                </h3>
                <Link
                  href={`/explore?city=${activeTrip.destination}`}
                  className="text-xs font-medium text-brand hover:underline"
                >
                  Explore all
                </Link>
              </div>

              <div className="divide-y divide-line max-h-72 overflow-y-auto">
                {cityPlaces.map((place) => {
                  const alreadyInDay = activeDay.items.some(
                    (it) => it.placeId === place.id
                  );
                  return (
                    <div
                      key={place.id}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-ink truncate">
                          {place.name}
                        </p>
                        <p className="text-[11px] text-ink-muted truncate">
                          {place.neighborhood} ·{" "}
                          {formatDuration(place.estimatedDurationMinutes)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          addPlaceToItinerary(place, activeDay.dayNumber)
                        }
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-medium shrink-0 cursor-pointer ${
                          alreadyInDay
                            ? "bg-elevated text-ink-secondary"
                            : "border border-line-strong bg-surface hover:border-brand text-ink"
                        }`}
                      >
                        {alreadyInDay ? "Added" : "Add"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <LocalTransitWidget
        city={activeTrip.destination}
        bookedHotel={primaryHotel}
      />

      {/* New Trip Sheet */}
      <BottomSheetModal
        open={newTripSheetOpen}
        onClose={() => setNewTripSheetOpen(false)}
        title="New trip"
      >
        <form onSubmit={handleCreateTrip} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="new-origin" label="Origin">
              <select
                id="new-origin"
                value={newOrigin}
                onChange={(e) => setNewOrigin(e.target.value as CityId)}
                className={fieldInputClass}
              >
                {CITY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="new-dest" label="Destination">
              <select
                id="new-dest"
                value={newCity}
                onChange={(e) => setNewCity(e.target.value as CityId)}
                className={fieldInputClass}
              >
                {CITY_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField id="new-start" label="Start date">
              <input
                id="new-start"
                type="date"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>

            <FormField id="new-end" label="End date">
              <input
                id="new-end"
                type="date"
                min={newStart}
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>
          </div>

          <Button type="submit" fullWidth>
            Create trip
          </Button>
        </form>
      </BottomSheetModal>

      {/* Custom Activity Sheet */}
      <BottomSheetModal
        open={customSheetOpen}
        onClose={() => setCustomSheetOpen(false)}
        title={`Add activity to Day ${activeDay?.dayNumber ?? 1}`}
      >
        <form onSubmit={handleAddCustomStop} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="cst-title" label="Activity">
              <input
                id="cst-title"
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Lunch, museum, walk..."
                className={fieldInputClass}
              />
            </FormField>

            <FormField id="cst-area" label="Area">
              <input
                id="cst-area"
                type="text"
                value={customNeighborhood}
                onChange={(e) => setCustomNeighborhood(e.target.value)}
                className={fieldInputClass}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <FormField id="cst-time" label="Time">
              <input
                id="cst-time"
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
                className={`${fieldInputClass} font-mono text-xs`}
              />
            </FormField>

            <FormField id="cst-dur" label="Minutes">
              <input
                id="cst-dur"
                type="number"
                min={15}
                step={15}
                value={customDuration}
                onChange={(e) => setCustomDuration(e.target.value)}
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>

            <FormField id="cst-cost" label="Cost (NPR)">
              <input
                id="cst-cost"
                type="number"
                min={0}
                step={50}
                value={customCost}
                onChange={(e) => setCustomCost(e.target.value)}
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>
          </div>

          <FormField id="cst-note" label="Note (optional)">
            <input
              id="cst-note"
              type="text"
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              className={fieldInputClass}
            />
          </FormField>

          <Button type="submit" fullWidth>
            Add to Day {activeDay?.dayNumber ?? 1}
          </Button>
        </form>
      </BottomSheetModal>
    </div>
  );
}
