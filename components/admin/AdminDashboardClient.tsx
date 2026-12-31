"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowCounterClockwise,
  ArrowRight,
  Check,
  ShieldCheck,
  SignOut,
  Trash,
  X,
} from "@phosphor-icons/react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useTrip } from "@/components/providers/TripProvider";
import { getCityName, useCities } from "@/lib/api/cities";
import { formatNpr } from "@/lib/services/travelService";
import type { UserRole } from "@/types";
import { Button, EmptyState, FilterChip, FormField, fieldInputClass } from "@/components/ui/primitives";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";

export function AdminDashboardClient() {
  const {
    user,
    users,
    vendorListings,
    adminStats,
    isHydrated,
    login,
    quickDemoLogin,
    logout,
    updateListingStatus,
    deleteVendorListing,
    toggleUserStatus,
    resetAuthData,
  } = useAuth();
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState<string | null>(null);
  const { trips } = useTrip();
  const { data: citiesData } = useCities();
  const citiesMap = citiesData?.cities;

  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");

  const bookingTotals = useMemo(() => {
    let bookings = 0;
    let revenue = 0;
    for (const trip of trips) {
      const items = [
        ...trip.busBookings,
        ...trip.flightBookings,
        ...trip.hotelBookings,
        ...(trip.helicopterBookings ?? []),
        ...(trip.vehicleBookings ?? []),
      ];
      bookings += items.length;
      revenue += items.reduce((sum, item) => sum + item.totalPriceNpr, 0);
    }
    return {
      bookings: adminStats ? adminStats.totalBookings : bookings,
      revenue: adminStats ? adminStats.grossBookingValueNpr : revenue,
    };
  }, [trips, adminStats]);

  const filteredUsers = useMemo(() => {
    if (roleFilter === "all") return users;
    return users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  if (!isHydrated) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 text-sm text-ink-muted">
        Loading admin console...
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="relative overflow-x-clip py-12 sm:py-20 px-4 sm:px-6">
        <div
          aria-hidden="true"
          className="studio-proof studio-proof-fade pointer-events-none absolute inset-x-0 top-0 h-[320px]"
        />
        <div className="relative z-10 max-w-md mx-auto space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-[2px] border border-line bg-brand-soft text-brand mx-auto flex items-center justify-center">
              <ShieldCheck size={24} weight="duotone" />
            </div>
            <h1 className="font-display text-3xl font-normal text-ink">
              Administrator sign in
            </h1>
            <p className="text-sm text-ink-secondary">
              Approve vendor listings, manage customer and vendor accounts, and
              inspect platform data.
            </p>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setAdminError(null);
              const res = await login(adminEmail, adminPassword, "admin");
              if (!res.ok) setAdminError(res.error ?? "Admin sign in failed.");
            }}
            className="studio-sheet studio-crop p-6 space-y-4"
          >
            <FormField id="admin-email" label="Admin email">
              <input
                id="admin-email"
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@yatra.np"
                className={fieldInputClass}
              />
            </FormField>
            <FormField id="admin-password" label="Password">
              <input
                id="admin-password"
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="password123"
                className={fieldInputClass}
              />
            </FormField>
            {adminError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {adminError}
              </p>
            )}
            <button type="submit" className="studio-btn-primary w-full gap-2">
              <span>Sign in to Admin console</span>
              <ArrowRight size={14} />
            </button>
            <div className="pt-3 border-t border-line flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-[11px] text-ink-muted">
                admin@yatra.np / password123
              </span>
              <button
                type="button"
                onClick={() => quickDemoLogin("admin")}
                className="studio-btn min-h-[34px] px-3 text-xs"
              >
                Use demo
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const pendingApprovals = vendorListings.filter(
    (l) => l.status === "pending"
  ).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <span className="text-xs font-medium text-terracotta block">
            Admin console · localStorage DB
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink">
            Platform operations
          </h1>
          <p className="text-xs text-ink-secondary">
            Signed in as {user.name} ({user.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetAuthData}
          >
            <ArrowCounterClockwise size={14} />
            <span>Reset local DB</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={logout}>
            <SignOut size={14} />
            <span>Sign out</span>
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Total accounts</span>
          <AnimatedNumber
            value={users.length}
            className="font-mono text-2xl font-semibold text-ink"
          />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Pending listings</span>
          <AnimatedNumber
            value={pendingApprovals}
            className="font-mono text-2xl font-semibold text-terracotta"
          />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Trip bookings</span>
          <AnimatedNumber
            value={bookingTotals.bookings}
            className="font-mono text-2xl font-semibold text-ink"
          />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Gross Booking Value</span>
          <AnimatedNumber
            value={bookingTotals.revenue}
            format={formatNpr}
            className="font-mono text-xl font-semibold text-brand"
          />
        </div>
      </div>

      {/* Vendor Listings Approval Queue */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-medium text-ink">
          Vendor listings moderation ({vendorListings.length})
        </h2>

        {vendorListings.length === 0 ? (
          <EmptyState title="No vendor listings in local storage." />
        ) : (
          <div className="rounded-xl border border-line bg-surface divide-y divide-line">
            {vendorListings.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="capitalize font-medium text-terracotta">
                      {item.type}
                    </span>
                    <span className="text-ink-muted">
                      {item.vendorName}, {getCityName(citiesMap, item.city)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md font-medium capitalize ${
                        item.status === "approved"
                          ? "bg-brand-soft text-brand"
                          : item.status === "rejected"
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : "bg-terracotta-soft text-terracotta"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-medium text-ink">
                    {item.title}
                  </h3>
                  <p className="text-xs text-ink-secondary">{item.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <span className="font-mono text-sm font-semibold text-ink mr-2">
                    {formatNpr(item.priceNpr)}
                  </span>
                  {item.status !== "approved" && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => updateListingStatus(item.id, "approved")}
                    >
                      <Check size={13} />
                      <span>Approve</span>
                    </Button>
                  )}
                  {item.status !== "rejected" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => updateListingStatus(item.id, "rejected")}
                    >
                      <X size={13} />
                      <span>Reject</span>
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteVendorListing(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="w-10 h-10 rounded-lg border border-line bg-surface hover:border-red-500 hover:text-red-600 flex items-center justify-center text-ink-muted cursor-pointer"
                  >
                    <Trash size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Users Directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-medium text-ink">
            Registered accounts ({filteredUsers.length})
          </h2>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {(["all", "customer", "vendor", "admin"] as const).map((r) => (
              <FilterChip
                key={r}
                active={roleFilter === r}
                onClick={() => setRoleFilter(r)}
              >
                {r === "all"
                  ? "All roles"
                  : r.charAt(0).toUpperCase() + r.slice(1)}
              </FilterChip>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface divide-y divide-line">
          {filteredUsers.map((account) => (
            <div
              key={account.id}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink">
                    {account.name}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-elevated text-[11px] font-medium capitalize text-ink-secondary">
                    {account.role}
                  </span>
                  {account.status === "suspended" && (
                    <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 text-[11px] font-medium">
                      Suspended
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-muted font-mono">
                  {account.email}
                  {account.companyName ? ` · ${account.companyName}` : ""} ·
                  Joined {account.createdAt}
                </p>
              </div>

              <div className="shrink-0">
                {account.role === "admin" ? (
                  <span className="text-xs text-ink-muted">Protected</span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleUserStatus(account.id)}
                  >
                    {account.status === "active" ? "Suspend" : "Activate"}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
