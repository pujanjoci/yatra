"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AirplaneInFlight,
  AirplaneTilt,
  ArrowRight,
  Bed,
  Buildings,
  Bus,
  CarProfile,
  CheckCircle,
  ShieldCheck,
  SignOut,
  SuitcaseRolling,
  User,
} from "@phosphor-icons/react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useTrip } from "@/components/providers/TripProvider";
import { getTravelerPrefs, saveTravelerPrefs } from "@/lib/auth/localAuth";
import { getCityName, useCities } from "@/lib/api/cities";
import { formatNpr } from "@/lib/services/travelService";
import type { SafeUser } from "@/types";
import {
  Button,
  FormField,
  fieldInputClass,
} from "@/components/ui/primitives";

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function ProfileEditor({ user }: { user: SafeUser }) {
  const router = useRouter();
  const { updateProfile, logout } = useAuth();
  const { trips } = useTrip();
  const { data: citiesData } = useCities();
  const citiesMap = citiesData?.cities;

  const initialPrefs = useMemo(() => getTravelerPrefs(user.id), [user.id]);

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone ?? "");
  const [companyName, setCompanyName] = useState(user.companyName ?? "");
  const [nationality, setNationality] = useState(
    initialPrefs.nationality ?? ""
  );
  const [idOrPassport, setIdOrPassport] = useState(
    initialPrefs.idOrPassport ?? ""
  );
  const [emergencyContact, setEmergencyContact] = useState(
    initialPrefs.emergencyContact ?? ""
  );
  const [dateOfBirth, setDateOfBirth] = useState(
    initialPrefs.dateOfBirth ?? ""
  );

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const roleLabel =
    user.role === "admin"
      ? "Administrator"
      : user.role === "vendor"
        ? "Vendor Partner"
        : "Customer";

  const RoleIcon =
    user.role === "admin"
      ? ShieldCheck
      : user.role === "vendor"
        ? Buildings
        : User;

  const tripSummaries = useMemo(() => {
    return trips.map((trip) => {
      const busCount = trip.busBookings.length;
      const flightCount = trip.flightBookings.length;
      const hotelCount = trip.hotelBookings.length;
      const heliCount = (trip.helicopterBookings ?? []).length;
      const vehicleCount = (trip.vehicleBookings ?? []).length;
      const totalBookings =
        busCount + flightCount + hotelCount + heliCount + vehicleCount;
      const totalNpr = [
        ...trip.busBookings,
        ...trip.flightBookings,
        ...trip.hotelBookings,
        ...(trip.helicopterBookings ?? []),
        ...(trip.vehicleBookings ?? []),
      ].reduce((sum, item) => sum + item.totalPriceNpr, 0);

      return {
        id: trip.id,
        title: trip.title,
        cityName: getCityName(citiesMap, trip.destination),
        startDate: trip.startDate,
        endDate: trip.endDate,
        busCount,
        flightCount,
        hotelCount,
        heliCount,
        vehicleCount,
        totalBookings,
        totalNpr,
      };
    });
  }, [trips, citiesMap]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setSaving(true);
    try {
      const res = await updateProfile({
        name,
        email,
        phone,
        companyName: user.role === "vendor" ? companyName : undefined,
      });
      if (!res.ok) {
        setErrorMsg(res.error ?? "Could not update profile.");
        return;
      }
      saveTravelerPrefs(user.id, {
        nationality,
        idOrPassport,
        emergencyContact,
        dateOfBirth,
      });
      setStatusMsg("Changes saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  return (
    <div className="relative overflow-x-clip bg-canvas py-10 sm:py-14">
      <div
        aria-hidden="true"
        className="studio-proof studio-proof-fade pointer-events-none absolute inset-x-0 top-0 h-[280px]"
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Clean Customer Profile Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-[2px] border border-ink bg-brand text-brand-fg font-display text-xl flex items-center justify-center shrink-0">
              {getInitials(user.name) || "U"}
            </div>
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted font-medium">
                <RoleIcon size={14} className="text-terracotta" />
                <span>{roleLabel}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-normal text-ink leading-tight">
                {user.name}
              </h1>
              <p className="text-xs sm:text-sm text-ink-secondary">
                {user.email}
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleLogout}
          >
            <SignOut size={15} />
            <span>Sign out</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Account & Traveler Booking Details */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-6 studio-sheet studio-crop p-5 sm:p-7 space-y-6"
          >
            <div className="space-y-1.5">
              <div aria-hidden="true" className="studio-guide w-10" />
              <h2 className="font-display text-2xl font-normal text-ink">
                Account details
              </h2>
              <p className="text-xs sm:text-sm text-ink-secondary">
                Keep your contact and traveler details up to date for faster
                checkout on flights, buses, stays, and charters.
              </p>
            </div>

            <div className="space-y-4">
              <FormField id="profile-name" label="Full name">
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={fieldInputClass}
                />
              </FormField>

              <FormField id="profile-email" label="Email address">
                <input
                  id="profile-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={fieldInputClass}
                />
              </FormField>

              <FormField id="profile-phone" label="Phone number">
                <input
                  id="profile-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+977 98..."
                  className={`${fieldInputClass} font-mono`}
                />
              </FormField>

              {user.role === "vendor" && (
                <FormField
                  id="profile-company"
                  label="Business / operator name"
                >
                  <input
                    id="profile-company"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className={fieldInputClass}
                  />
                </FormField>
              )}
            </div>

            <div className="border-t border-line pt-5 space-y-4">
              <p className="text-xs font-medium text-ink">
                Traveler preferences
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField id="profile-nationality" label="Nationality">
                  <input
                    id="profile-nationality"
                    type="text"
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value)}
                    placeholder="Nepali"
                    className={fieldInputClass}
                  />
                </FormField>

                <FormField id="profile-dob" label="Date of birth">
                  <input
                    id="profile-dob"
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className={`${fieldInputClass} font-mono`}
                  />
                </FormField>
              </div>

              <FormField
                id="profile-id"
                label="ID or passport number (optional)"
              >
                <input
                  id="profile-id"
                  type="text"
                  value={idOrPassport}
                  onChange={(e) => setIdOrPassport(e.target.value)}
                  placeholder="Used for domestic flights & hotel check-in"
                  className={`${fieldInputClass} font-mono`}
                />
              </FormField>

              <FormField
                id="profile-emergency"
                label="Emergency contact (optional)"
              >
                <input
                  id="profile-emergency"
                  type="text"
                  value={emergencyContact}
                  onChange={(e) => setEmergencyContact(e.target.value)}
                  placeholder="Name & phone number"
                  className={fieldInputClass}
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

            {statusMsg && (
              <p
                role="status"
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5"
              >
                <CheckCircle size={15} weight="fill" />
                <span>{statusMsg}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="studio-btn-primary px-6 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </form>

          {/* Right Column: Embedded My Trips Viewer */}
          <div className="lg:col-span-6 space-y-5">
            <div className="studio-sheet studio-crop p-5 sm:p-7 space-y-5">
              <div className="flex items-end justify-between gap-4 border-b border-line pb-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-terracotta">
                    <SuitcaseRolling size={15} weight="duotone" />
                    <span>Your itineraries</span>
                  </div>
                  <h2 className="font-display text-2xl font-normal text-ink">
                    My trips
                  </h2>
                </div>
                <Link
                  href="/my-trips"
                  className="studio-link shrink-0 text-xs sm:text-sm font-medium"
                >
                  Manage trips
                </Link>
              </div>

              {tripSummaries.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="font-display text-xl text-ink">
                    No trips yet
                  </p>
                  <p className="text-xs sm:text-sm text-ink-secondary max-w-xs mx-auto">
                    Book a bus, flight, hotel, helicopter charter, or rental and
                    it will appear here automatically.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <Link
                      href="/travel"
                      className="studio-btn-primary min-h-[40px] px-4 text-xs gap-1.5"
                    >
                      <span>Book travel</span>
                      <ArrowRight size={13} />
                    </Link>
                    <Link
                      href="/explore"
                      className="studio-btn min-h-[40px] px-4 text-xs"
                    >
                      Explore Nepal
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-line">
                  {tripSummaries.map((trip) => (
                    <Link
                      key={trip.id}
                      href="/my-trips"
                      className="group block py-4 first:pt-1 last:pb-1 space-y-2.5 hover:bg-band/40 -mx-2 px-2 rounded-[2px] transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="font-display text-lg font-normal text-ink group-hover:text-brand transition-colors truncate">
                            {trip.title}
                          </h3>
                          <p className="text-xs text-ink-muted font-mono tabular-nums">
                            {trip.cityName}
                            {trip.startDate ? ` · ${trip.startDate}` : ""}
                            {trip.endDate ? ` to ${trip.endDate}` : ""}
                          </p>
                        </div>
                        <span className="font-mono text-xs font-semibold text-ink tabular-nums shrink-0 pt-0.5">
                          {trip.totalNpr > 0 ? formatNpr(trip.totalNpr) : "Saved"}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-ink-secondary">
                        {trip.flightCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <AirplaneTilt size={13} className="text-terracotta" />
                            {trip.flightCount} flight{trip.flightCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {trip.busCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Bus size={13} className="text-brand" />
                            {trip.busCount} bus{trip.busCount > 1 ? "es" : ""}
                          </span>
                        )}
                        {trip.hotelCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <Bed size={13} className="text-ink-muted" />
                            {trip.hotelCount} stay{trip.hotelCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {trip.heliCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <AirplaneInFlight size={13} className="text-terracotta" />
                            {trip.heliCount} charter{trip.heliCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {trip.vehicleCount > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <CarProfile size={13} className="text-ink-muted" />
                            {trip.vehicleCount} rental{trip.vehicleCount > 1 ? "s" : ""}
                          </span>
                        )}
                        {trip.totalBookings === 0 && (
                          <span className="text-ink-muted">No bookings added yet</span>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {user.role === "vendor" && (
              <Link
                href="/vendor"
                className="studio-sheet px-5 py-4 flex items-center justify-between gap-3 text-sm text-ink hover:text-brand transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 font-medium">
                  <Buildings size={18} className="text-terracotta" />
                  <span>Open Vendor portal</span>
                </span>
                <ArrowRight size={15} className="text-ink-muted" />
              </Link>
            )}

            {user.role === "admin" && (
              <Link
                href="/admin"
                className="studio-sheet px-5 py-4 flex items-center justify-between gap-3 text-sm text-ink hover:text-brand transition-colors"
              >
                <span className="inline-flex items-center gap-2.5 font-medium">
                  <ShieldCheck size={18} className="text-terracotta" />
                  <span>Open Admin console</span>
                </span>
                <ArrowRight size={15} className="text-ink-muted" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileClient() {
  const { user, isHydrated } = useAuth();

  if (!isHydrated) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-sm text-ink-muted">
        Loading profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative overflow-x-clip py-16 sm:py-24 px-4 sm:px-6">
        <div
          aria-hidden="true"
          className="studio-proof studio-proof-fade pointer-events-none absolute inset-x-0 top-0 h-[320px]"
        />
        <div className="relative z-10 max-w-md mx-auto studio-sheet studio-crop p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-[2px] border border-line bg-brand-soft text-brand mx-auto flex items-center justify-center">
            <User size={24} weight="duotone" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-normal text-ink">
              Your profile
            </h1>
            <p className="text-sm text-ink-secondary">
              Sign in or create a customer account to view and edit your profile
              and saved trips.
            </p>
          </div>
          <Link href="/login" className="studio-btn-primary w-full gap-2">
            <span>Sign in or register</span>
            <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ProfileEditor key={`${user.id}:${user.email}:${user.name}`} user={user} />
  );
}
