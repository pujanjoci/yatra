"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CarProfile,
  CheckCircle,
  GasPump,
  SuitcaseRolling,
  Users,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";
import { TransitionPanel } from "@/components/motion-primitives/transition-panel";
import { getCityName, useCities } from "@/lib/api/cities";
import { fetchRentals } from "@/lib/api/rentals";
import { useApiQuery } from "@/lib/api/useApiQuery";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";
import { formatNpr } from "@/lib/services/travelService";
import type {
  CityId,
  RentalDriveMode,
  VehicleCategory,
  VehicleRental,
  VehicleRentalBookingRecord,
} from "@/lib/types";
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

const PAGE_SIZE = 6;

const CATEGORIES: ("all" | VehicleCategory)[] = [
  "all",
  "4x4 SUV",
  "Electric SUV",
  "Mountain Motorbike",
  "Group Van",
];

function computeRentalDays(start: string, end: string): number {
  const s = Date.parse(start);
  const e = Date.parse(end);
  if (Number.isNaN(s) || Number.isNaN(e) || e <= s) return 1;
  return Math.max(1, Math.round((e - s) / 86400000));
}

export function RentalsClient() {
  const urlParams = useSearchParams();
  const { searchQuery, updateSearchQuery, addVehicleBooking } = useTrip();
  const { data: citiesData } = useCities();
  const cityList = citiesData?.list ?? [];
  const citiesMap = citiesData?.cities;

  const urlKey = urlParams.toString();
  const urlCity = urlParams.get("city") as CityId | null;
  const urlMode = urlParams.get("mode") as RentalDriveMode | null;
  const urlVehicleSlug = urlParams.get("vehicle");

  const [cityChoice, setCityChoice] = useState<{
    key: string;
    city: CityId | "all";
  } | null>(null);

  const selectedCity: CityId | "all" =
    cityChoice && cityChoice.key === urlKey
      ? cityChoice.city
      : urlCity && (!citiesMap || citiesMap[urlCity])
        ? urlCity
        : "all";

  const [driveFilter, setDriveFilter] = useState<"all" | RentalDriveMode>(
    urlMode === "chauffeured" || urlMode === "self-drive" ? urlMode : "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<"all" | VehicleCategory>(
    "all"
  );

  const [manualVehicle, setManualVehicle] = useState<VehicleRental | null>(
    null
  );
  const [dismissedUrlKey, setDismissedUrlKey] = useState<string | null>(null);

  const [bookingStep, setBookingStep] = useState<0 | 1 | 2>(0);
  const [stepDirection, setStepDirection] = useState<1 | -1>(1);
  const goToStep = (next: 0 | 1 | 2) => {
    setStepDirection(next > bookingStep ? 1 : -1);
    setBookingStep(next);
  };
  const [pickupCity, setPickupCity] = useState<CityId>("kathmandu");
  const [selectedDriveMode, setSelectedDriveMode] =
    useState<RentalDriveMode>("chauffeured");
  const [renterName, setRenterName] = useState("Aarav Adhikari");
  const [renterEmail, setRenterEmail] = useState("aarav.adhikari@example.com");
  const [renterPhone, setRenterPhone] = useState("+977 9841293840");
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);
  const [searchText, setSearchText] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [page, setPage] = useState(1);

  const maxRateNum = maxRate.trim() ? Number(maxRate) : undefined;
  const rentalsQueryKey = JSON.stringify({
    city: selectedCity,
    mode: driveFilter,
    category: categoryFilter,
    maxRate: maxRateNum,
    q: searchText.trim(),
    page,
    pageSize: PAGE_SIZE,
  });

  const { data: rentalsResult, isLoading: isRentalsLoading } = useApiQuery(
    `rentals:${rentalsQueryKey}`,
    (signal) =>
      fetchRentals(
        {
          city: selectedCity,
          mode: driveFilter,
          category: categoryFilter,
          maxRate: maxRateNum,
          q: searchText.trim(),
          page,
          pageSize: PAGE_SIZE,
        },
        signal
      )
  );

  const paginatedVehicles = useMemo(
    () => rentalsResult?.items ?? [],
    [rentalsResult]
  );
  const totalVehicles = rentalsResult?.pagination?.total ?? paginatedVehicles.length;
  const totalPages = rentalsResult?.pagination?.totalPages ?? 1;
  const safePage = rentalsResult?.pagination?.page ?? page;

  const activeVehicle: VehicleRental | null = useMemo(() => {
    if (manualVehicle) return manualVehicle;
    if (urlVehicleSlug && dismissedUrlKey !== urlKey) {
      return paginatedVehicles.find((v) => v.slug === urlVehicleSlug) ?? null;
    }
    return null;
  }, [manualVehicle, urlVehicleSlug, dismissedUrlKey, urlKey, paginatedVehicles]);

  const resetFilters = () => {
    setCityChoice({ key: urlKey, city: "all" });
    setDriveFilter("all");
    setCategoryFilter("all");
    setSearchText("");
    setMaxRate("");
    setPage(1);
  };

  const rentalDays = computeRentalDays(
    searchQuery.departureDate,
    searchQuery.returnDate
  );

  const effectiveDriveMode: RentalDriveMode = activeVehicle
    ? activeVehicle.supportedModes.includes(selectedDriveMode)
      ? selectedDriveMode
      : activeVehicle.supportedModes[0]
    : "chauffeured";

  const effectivePickupCity: CityId = activeVehicle
    ? activeVehicle.availableCities.includes(pickupCity)
      ? pickupCity
      : activeVehicle.availableCities[0]
    : "kathmandu";

  const dailyTotal = activeVehicle
    ? activeVehicle.dailyRateNpr +
    (effectiveDriveMode === "chauffeured"
      ? activeVehicle.driverDailyFeeNpr
      : 0)
    : 0;
  const totalRentalNpr = dailyTotal * rentalDays;

  const openReserveSheet = (vehicle: VehicleRental) => {
    setManualVehicle(vehicle);
    setPickupCity(
      selectedCity !== "all" && vehicle.availableCities.includes(selectedCity)
        ? selectedCity
        : vehicle.availableCities[0]
    );
    setSelectedDriveMode(vehicle.supportedModes[0]);
    setBookingStep(0);
    setConfirmedRef(null);
  };

  const closeSheet = () => {
    setManualVehicle(null);
    setDismissedUrlKey(urlKey);
    setBookingStep(0);
    setConfirmedRef(null);
  };

  const handleConfirmRental = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVehicle || !renterName.trim() || !renterEmail.trim()) return;
    const refCode = `VR-${String(Date.now()).slice(-5)}`;
    const record: VehicleRentalBookingRecord = {
      id: `bk-veh-${Date.now()}`,
      referenceCode: refCode,
      isDemo: true,
      bookedAt: new Date().toISOString().slice(0, 10),
      vehicleId: activeVehicle.id,
      vehicleName: activeVehicle.name,
      category: activeVehicle.category,
      city: effectivePickupCity,
      driveMode: effectiveDriveMode,
      pickupDate: searchQuery.departureDate,
      returnDate: searchQuery.returnDate,
      days: rentalDays,
      renterName: renterName.trim(),
      renterEmail: renterEmail.trim(),
      renterPhone: renterPhone.trim(),
      totalPriceNpr: totalRentalNpr,
      status: "Confirmed",
    };
    addVehicleBooking(record);
    setConfirmedRef(refCode);
    goToStep(2);
  };

  const sidebar = (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="rnt-search">Search</Label>
        <Input
          id="rnt-search"
          value={searchText}
          onChange={(e) => {
            setSearchText(e.target.value);
            setPage(1);
          }}
          placeholder="4x4, EV, motorbike..."
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="rnt-city">Pickup City</Label>
        <select
          id="rnt-city"
          value={selectedCity}
          onChange={(e) => {
            setCityChoice({
              key: urlKey,
              city: e.target.value as CityId | "all",
            });
            setPage(1);
          }}
          className={fieldInputClass}
        >
          <option value="all">All Nepal cities</option>
          {cityList.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label htmlFor="rnt-pickup">Pickup</Label>
          <input
            id="rnt-pickup"
            type="date"
            value={searchQuery.departureDate}
            onChange={(e) =>
              updateSearchQuery({ departureDate: e.target.value })
            }
            className={`${fieldInputClass} font-mono text-xs px-2`}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rnt-return">Return</Label>
          <input
            id="rnt-return"
            type="date"
            min={searchQuery.departureDate}
            value={searchQuery.returnDate}
            onChange={(e) =>
              updateSearchQuery({ returnDate: e.target.value })
            }
            className={`${fieldInputClass} font-mono text-xs px-2`}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="rnt-mode">Driver Option</Label>
        <select
          id="rnt-mode"
          value={driveFilter}
          onChange={(e) => {
            setDriveFilter(e.target.value as "all" | RentalDriveMode);
            setPage(1);
          }}
          className={fieldInputClass}
        >
          <option value="all">Chauffeured or self-drive</option>
          <option value="chauffeured">With local driver</option>
          <option value="self-drive">Self-drive</option>
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="rnt-max">Max Daily Rate (NPR)</Label>
        <Input
          id="rnt-max"
          type="number"
          min={0}
          value={maxRate}
          onChange={(e) => {
            setMaxRate(e.target.value);
            setPage(1);
          }}
          placeholder="Any rate"
        />
      </div>

      <Separator />

      <div className="space-y-2">
        <Label>Vehicle Category</Label>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <FilterChip
              key={cat}
              active={categoryFilter === cat}
              onClick={() => {
                setCategoryFilter(cat);
                setPage(1);
              }}
            >
              {cat === "all" ? "All" : cat}
            </FilterChip>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <DirectorySidebarLayout
        title="Vehicle & Bike Rentals"
        subtitle="Reserve chauffeured or self-drive 4x4 SUVs, electric crossovers, vans, and touring motorcycles."
        sidebar={sidebar}
        mobileFilterCount={
          (selectedCity !== "all" ? 1 : 0) +
          (driveFilter !== "all" ? 1 : 0) +
          (categoryFilter !== "all" ? 1 : 0) +
          (searchText ? 1 : 0) +
          (maxRate ? 1 : 0)
        }
        onResetFilters={resetFilters}
        resultCount={totalVehicles}
        pagination={{
          page: safePage,
          totalPages,
          onPageChange: setPage,
        }}
      >
        {/* Vehicle Cards */}
        {isRentalsLoading && !rentalsResult ? (
          <DirectoryViewSkeleton />
        ) : paginatedVehicles.length === 0 ? (
          <EmptyState
            title="No vehicles match these filters."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCityChoice({ key: urlKey, city: "all" });
                  setDriveFilter("all");
                  setCategoryFilter("all");
                }}
              >
                Reset filters
              </Button>
            }
          />
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {paginatedVehicles.map((vehicle) => (
                <motion.article
                  key={vehicle.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                  className="group rounded-xl border border-line bg-surface overflow-hidden flex flex-col justify-between hover:border-brand transition-colors"
                >
                  <div>
                    <div className="relative aspect-[16/10] w-full bg-elevated overflow-hidden">
                      <Image
                        src={vehicle.image}
                        alt={vehicle.name}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
                      />
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="space-y-1">
                        <span className="text-[11px] font-medium text-terracotta block">
                          {vehicle.category}
                        </span>
                        <h2 className="font-display text-lg font-medium text-ink">
                          {vehicle.name}
                        </h2>
                        <p className="text-xs text-ink-secondary">
                          {vehicle.idealFor}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-ink-muted">
                        <span className="inline-flex items-center gap-1">
                          <Users size={13} />
                          {vehicle.seats} seats
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <SuitcaseRolling size={13} />
                          {vehicle.luggageBags} bags
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <GasPump size={13} />
                          {vehicle.fuelType} · {vehicle.transmission}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {vehicle.supportedModes.map((m) => (
                          <span
                            key={m}
                            className="px-2 py-0.5 rounded bg-elevated text-[11px] font-medium text-ink capitalize"
                          >
                            {m}
                          </span>
                        ))}
                        <span className="px-2 py-0.5 rounded bg-canvas border border-line text-[11px] text-ink-secondary">
                          {vehicle.availableCities
                            .map((c) => getCityName(citiesMap, c))
                            .join(", ")}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 border-t border-line bg-canvas/40 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono text-base font-semibold text-ink block">
                        {formatNpr(vehicle.dailyRateNpr)}
                        <span className="font-sans text-xs font-normal text-ink-muted">
                          {" "}
                          / day
                        </span>
                      </span>
                      {vehicle.driverDailyFeeNpr > 0 && (
                        <span className="text-[11px] text-ink-muted">
                          +{formatNpr(vehicle.driverDailyFeeNpr)}/day with driver
                        </span>
                      )}
                    </div>

                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openReserveSheet(vehicle)}
                    >
                      <CarProfile size={15} />
                      <span>Reserve</span>
                    </Button>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}

        </DirectorySidebarLayout>

      {/* Vehicle Reservation Sheet */}
      <BottomSheetModal
        open={Boolean(activeVehicle)}
        onClose={closeSheet}
        title={activeVehicle?.name ?? "Reserve vehicle"}
        subtitle={
          activeVehicle
            ? `${activeVehicle.category} · ${activeVehicle.transmission} · ${activeVehicle.seats} seats`
            : ""
        }
      >
        {activeVehicle && (
          <div className="space-y-5">
            <StepProgress
              steps={["Rental dates", "Renter details", "Saved to trip"]}
              currentStep={bookingStep}
            />

            <TransitionPanel activeIndex={bookingStep} direction={stepDirection}>
              {[
                <div key="dates" className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField id="veh-bk-city" label="Pickup city">
                      <select
                        id="veh-bk-city"
                        value={effectivePickupCity}
                        onChange={(e) => setPickupCity(e.target.value as CityId)}
                        className={fieldInputClass}
                      >
                        {activeVehicle.availableCities.map((c) => (
                          <option key={c} value={c}>
                            {getCityName(citiesMap, c)}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField id="veh-bk-mode" label="Driver option">
                      <select
                        id="veh-bk-mode"
                        value={effectiveDriveMode}
                        onChange={(e) =>
                          setSelectedDriveMode(e.target.value as RentalDriveMode)
                        }
                        className={fieldInputClass}
                      >
                        {activeVehicle.supportedModes.map((m) => (
                          <option key={m} value={m}>
                            {m === "chauffeured"
                              ? `Chauffeured (+${formatNpr(activeVehicle.driverDailyFeeNpr)}/day)`
                              : "Self-drive (valid license required)"}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField id="veh-bk-start" label="Pickup date">
                      <input
                        id="veh-bk-start"
                        type="date"
                        value={searchQuery.departureDate}
                        onChange={(e) =>
                          updateSearchQuery({ departureDate: e.target.value })
                        }
                        className={`${fieldInputClass} font-mono`}
                      />
                    </FormField>

                    <FormField id="veh-bk-end" label="Return date">
                      <input
                        id="veh-bk-end"
                        type="date"
                        min={searchQuery.departureDate}
                        value={searchQuery.returnDate}
                        onChange={(e) =>
                          updateSearchQuery({ returnDate: e.target.value })
                        }
                        className={`${fieldInputClass} font-mono`}
                      />
                    </FormField>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-line">
                    <div>
                      <span className="text-xs text-ink-muted block">
                        {rentalDays} {rentalDays === 1 ? "day" : "days"} ×{" "}
                        {formatNpr(dailyTotal)}
                      </span>
                      <span className="font-mono text-lg font-semibold text-ink">
                        <AnimatedNumber value={totalRentalNpr} format={formatNpr} />
                      </span>
                    </div>
                    <Button type="button" onClick={() => goToStep(1)}>
                      Continue
                    </Button>
                  </div>
                </div>,

                <form key="details" onSubmit={handleConfirmRental} className="space-y-4">
                  <FormField id="veh-name" label="Full name">
                    <input
                      id="veh-name"
                      type="text"
                      required
                      value={renterName}
                      onChange={(e) => setRenterName(e.target.value)}
                      className={fieldInputClass}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField id="veh-email" label="Email">
                      <input
                        id="veh-email"
                        type="email"
                        required
                        value={renterEmail}
                        onChange={(e) => setRenterEmail(e.target.value)}
                        className={fieldInputClass}
                      />
                    </FormField>

                    <FormField id="veh-phone" label="Phone">
                      <input
                        id="veh-phone"
                        type="tel"
                        required
                        value={renterPhone}
                        onChange={(e) => setRenterPhone(e.target.value)}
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
                      Confirm rental ({formatNpr(totalRentalNpr)})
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
                        Vehicle saved to your trip ({confirmedRef})
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {activeVehicle.name} in {getCityName(citiesMap, effectivePickupCity)}{" "}
                        ·{" "}
                        <span className="font-mono">
                          {searchQuery.departureDate} to {searchQuery.returnDate}
                        </span>{" "}
                        ({rentalDays} {rentalDays === 1 ? "day" : "days"},{" "}
                        {effectiveDriveMode}).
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
