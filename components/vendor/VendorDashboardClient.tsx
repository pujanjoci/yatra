"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/components/ui/BrandMark";
import {
  ArrowRight,
  Buildings,
  CheckCircle,
  Clock,
  Plus,
  SignOut,
  Trash,
  XCircle,
} from "@phosphor-icons/react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useTrip } from "@/components/providers/TripProvider";
import { getCityName, useCities } from "@/lib/api/cities";
import { formatNpr } from "@/lib/services/travelService";
import type { CityId, VendorListing } from "@/types";
import {
  BottomSheetModal,
  Button,
  EmptyState,
  FormField,
  fieldInputClass,
} from "@/components/ui/primitives";
import { AnimatedNumber } from "@/components/motion-primitives/animated-number";

export function VendorDashboardClient() {
  const {
    user,
    isHydrated,
    vendorListings,
    addVendorListing,
    deleteVendorListing,
    login,
    quickDemoLogin,
    logout,
  } = useAuth();
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const { trips } = useTrip();
  const { data: citiesData } = useCities();
  const cityList = citiesData?.list ?? [];
  const citiesMap = citiesData?.cities;

  const [createOpen, setCreateOpen] = useState(false);
  const [type, setType] = useState<VendorListing["type"]>("hotel");
  const [title, setTitle] = useState("");
  const [city, setCity] = useState<CityId>("pokhara");
  const [priceNpr, setPriceNpr] = useState("9500");
  const [capacityLabel, setCapacityLabel] = useState("2 guests");
  const [summary, setSummary] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const myListings = useMemo(() => {
    if (!user) return [];
    if (user.role === "admin") return vendorListings;
    return vendorListings.filter((l) => l.vendorId === user.id);
  }, [user, vendorListings]);

  const bookingStats = useMemo(() => {
    let count = 0;
    let totalNpr = 0;
    for (const trip of trips) {
      for (const b of trip.busBookings) {
        count += 1;
        totalNpr += b.totalPriceNpr;
      }
      for (const f of trip.flightBookings) {
        count += 1;
        totalNpr += f.totalPriceNpr;
      }
      for (const h of trip.hotelBookings) {
        count += 1;
        totalNpr += h.totalPriceNpr;
      }
      for (const hl of trip.helicopterBookings ?? []) {
        count += 1;
        totalNpr += hl.totalPriceNpr;
      }
      for (const vh of trip.vehicleBookings ?? []) {
        count += 1;
        totalNpr += vh.totalPriceNpr;
      }
    }
    return { count, totalNpr };
  }, [trips]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    const created = await addVendorListing({
      type,
      title,
      city,
      priceNpr: Number(priceNpr) || 0,
      capacityLabel,
      summary,
    });
    if (created) {
      setTitle("");
      setSummary("");
      setCreateOpen(false);
      setNotice(
        created.status === "pending"
          ? "Listing saved to localStorage and queued for admin approval."
          : "Listing published to localStorage."
      );
    }
  };

  if (!isHydrated) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 text-sm text-ink-muted">
        Loading vendor portal...
      </div>
    );
  }

  if (!user || (user.role !== "vendor" && user.role !== "admin")) {
    return (
      <div className="relative flex min-h-[calc(100dvh-4rem)] flex-col items-center justify-center overflow-x-clip bg-canvas px-4 py-8 sm:px-6 lg:px-10">
        <div
          aria-hidden="true"
          className="studio-proof studio-proof-fade pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        />
        <div className="relative z-10 w-full max-w-5xl">
          <div className="studio-sheet studio-crop grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* Left Editorial Image & Quote Panel */}
            <div className="relative hidden lg:flex lg:col-span-6 min-h-[520px] flex-col justify-between p-8 xl:p-10 bg-ink text-white overflow-hidden">
              <Image
                src="/images/hero-pokhara.jpg"
                alt="Annapurna mountain reflection over Phewa Lake in Pokhara, Nepal"
                fill
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/45"
              />

              <div className="relative z-10 inline-flex items-center gap-2.5 w-fit">
                <BrandMark size={24} className="text-white" />
                <span className="font-display text-base font-normal tracking-[-0.01em] text-white">
                  Once Nepal
                </span>
              </div>

              <div className="relative z-10 space-y-4 max-w-sm">
                <div aria-hidden="true" className="studio-guide w-12" />
                <p className="font-display text-2xl xl:text-[1.75rem] font-normal leading-[1.2] tracking-[-0.015em] text-white">
                  Partner with Once Nepal.
                </p>
                <p className="text-sm text-white/85 leading-relaxed">
                  Every hotel, tour, activity, and rental is checked directly by
                  our team before publication. Reach travelers across Nepal.
                </p>
              </div>
            </div>

            {/* Right Vendor Sign-In Panel */}
            <div className="lg:col-span-6 p-6 sm:p-8 xl:p-10 flex flex-col justify-center space-y-6 bg-surface">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-terracotta">
                  <Buildings size={15} weight="duotone" />
                  <span>Vendor partner portal</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-normal text-ink tracking-[-0.02em]">
                  Vendor sign in.
                </h1>
                <p className="text-sm text-ink-secondary">
                  Manage hotels, buses, helicopter charters, and vehicle rentals
                  across Nepal.
                </p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setLoginError(null);
                  const res = await login(loginEmail, loginPassword, "vendor");
                  if (!res.ok) setLoginError(res.error ?? "Vendor sign in failed.");
                }}
                className="space-y-4"
              >
                <FormField id="vendor-email" label="Vendor email">
                  <input
                    id="vendor-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="vendor@yatra.np"
                    className={fieldInputClass}
                  />
                </FormField>
                <FormField id="vendor-password" label="Password">
                  <input
                    id="vendor-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="password123"
                    className={fieldInputClass}
                  />
                </FormField>
                {loginError && (
                  <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                    {loginError}
                  </p>
                )}
                <button type="submit" className="studio-btn-primary w-full gap-2">
                  <span>Sign in to Vendor portal</span>
                  <ArrowRight size={14} />
                </button>
              </form>

              <div className="pt-4 border-t border-line flex items-center justify-between gap-2 text-xs">
                <div className="font-mono text-[11px] text-ink-muted min-w-0 truncate">
                  <span className="text-ink font-medium">vendor@yatra.np</span>
                  <span className="block">password123</span>
                </div>
                <button
                  type="button"
                  onClick={() => quickDemoLogin("vendor")}
                  className="studio-btn min-h-[36px] px-3 text-xs shrink-0"
                >
                  Use demo
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const approvedCount = myListings.filter((l) => l.status === "approved").length;
  const pendingCount = myListings.filter((l) => l.status === "pending").length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
        <div className="space-y-1">
          <span className="text-xs font-medium text-terracotta block">
            Vendor portal · localStorage DB
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink">
            {user.companyName ?? user.name}
          </h1>
          <p className="text-xs text-ink-secondary">
            Signed in as {user.name} ({user.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} />
            <span>New listing</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={logout}>
            <SignOut size={14} />
            <span>Sign out</span>
          </Button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-line bg-brand-soft/60 px-4 py-3 text-xs text-ink flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="font-medium text-brand hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Approved listings</span>
          <AnimatedNumber
            value={approvedCount}
            className="font-mono text-2xl font-semibold text-ink"
          />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Pending review</span>
          <AnimatedNumber
            value={pendingCount}
            className="font-mono text-2xl font-semibold text-terracotta"
          />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Total bookings</span>
          <AnimatedNumber
            value={bookingStats.count}
            className="font-mono text-2xl font-semibold text-ink"
          />
        </div>
        <div className="rounded-xl border border-line bg-surface p-4 space-y-1">
          <span className="text-xs text-ink-muted block">Booked volume</span>
          <AnimatedNumber
            value={bookingStats.totalNpr}
            format={formatNpr}
            className="font-mono text-xl font-semibold text-brand"
          />
        </div>
      </div>

      {/* Vendor Listings */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-xl font-medium text-ink">
            Your listings ({myListings.length})
          </h2>
          <Link
            href="/login?role=admin"
            className="text-xs font-medium text-brand hover:underline"
          >
            Switch to Admin to approve
          </Link>
        </div>

        {myListings.length === 0 ? (
          <EmptyState
            title="No vendor listings yet."
            description="Submit a hotel room, bus route, helicopter charter, or vehicle rental to store it in localStorage."
            action={
              <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                <Plus size={14} />
                <span>Create first listing</span>
              </Button>
            }
          />
        ) : (
          <div className="rounded-xl border border-line bg-surface divide-y divide-line">
            {myListings.map((item) => (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="capitalize font-medium text-terracotta">
                      {item.type}
                    </span>
                    <span className="text-ink-muted">{getCityName(citiesMap, item.city)}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${
                        item.status === "approved"
                          ? "bg-brand-soft text-brand"
                          : item.status === "rejected"
                            ? "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300"
                            : "bg-terracotta-soft text-terracotta"
                      }`}
                    >
                      {item.status === "approved" ? (
                        <CheckCircle size={12} weight="fill" />
                      ) : item.status === "rejected" ? (
                        <XCircle size={12} weight="fill" />
                      ) : (
                        <Clock size={12} weight="fill" />
                      )}
                      <span className="capitalize">{item.status}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-lg font-medium text-ink">
                    {item.title}
                  </h3>
                  <p className="text-xs text-ink-secondary">{item.summary}</p>
                  <p className="text-[11px] text-ink-muted font-mono">
                    {item.capacityLabel} · Added {item.createdAt}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <span className="font-mono text-base font-semibold text-ink">
                    {formatNpr(item.priceNpr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteVendorListing(item.id)}
                    aria-label={`Delete ${item.title}`}
                    className="w-10 h-10 rounded-lg border border-line bg-surface hover:border-red-500 hover:text-red-600 flex items-center justify-center text-ink-muted transition-colors cursor-pointer"
                  >
                    <Trash size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create Listing Sheet */}
      <BottomSheetModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add vendor listing"
        subtitle="Saved locally in browser localStorage"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="vl-type" label="Category">
              <select
                id="vl-type"
                value={type}
                onChange={(e) =>
                  setType(e.target.value as VendorListing["type"])
                }
                className={fieldInputClass}
              >
                <option value="hotel">Hotel / Lodge</option>
                <option value="bus">Bus Route</option>
                <option value="helicopter">Helicopter Charter</option>
                <option value="vehicle">Vehicle Rental</option>
              </select>
            </FormField>

            <FormField id="vl-city" label="City / Region">
              <select
                id="vl-city"
                value={city}
                onChange={(e) => setCity(e.target.value as CityId)}
                className={fieldInputClass}
              >
                {cityList.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField id="vl-title" label="Listing title">
            <input
              id="vl-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Lakeside Boutique Villa or Deluxe Bus"
              className={fieldInputClass}
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField id="vl-price" label="Price (NPR)">
              <input
                id="vl-price"
                type="number"
                required
                min={100}
                step={50}
                value={priceNpr}
                onChange={(e) => setPriceNpr(e.target.value)}
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>

            <FormField id="vl-cap" label="Capacity / unit">
              <input
                id="vl-cap"
                type="text"
                value={capacityLabel}
                onChange={(e) => setCapacityLabel(e.target.value)}
                placeholder="2 guests, 5 seats, per day..."
                className={fieldInputClass}
              />
            </FormField>
          </div>

          <FormField id="vl-summary" label="Short description">
            <input
              id="vl-summary"
              type="text"
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Key details, departure point, or inclusions"
              className={fieldInputClass}
            />
          </FormField>

          <Button type="submit" fullWidth size="lg">
            Save listing to localStorage
          </Button>
        </form>
      </BottomSheetModal>
    </div>
  );
}
