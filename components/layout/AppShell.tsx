"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AirplaneTilt,
  Bed,
  Briefcase,
  CheckCircle,
  Compass,
  House,
  MapTrifold,
  Moon,
  PaperPlaneTilt,
  Sun,
} from "@phosphor-icons/react";
import { useTrip } from "@/components/providers/TripProvider";
import { SITE_CONFIG } from "@/lib/config/site";

const NAV_ITEMS = [
  { href: "/", label: "Home", mobileLabel: "Home", icon: House },
  {
    href: "/travel",
    label: "Buses & flights",
    mobileLabel: "Travel",
    icon: AirplaneTilt,
  },
  { href: "/hotels", label: "Hotels", mobileLabel: "Hotels", icon: Bed },
  { href: "/explore", label: "Explore", mobileLabel: "Explore", icon: Compass },
  {
    href: "/planner",
    label: "Itinerary",
    mobileLabel: "Itinerary",
    icon: MapTrifold,
  },
  {
    href: "/my-trips",
    label: "My Trips",
    mobileLabel: "Trips",
    icon: Briefcase,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeTrip, theme, toggleTheme, toastMessage } = useTrip();

  const totalBookings =
    activeTrip.busBookings.length +
    activeTrip.flightBookings.length +
    activeTrip.hotelBookings.length;

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-brand focus:text-brand-fg focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      {/* Header */}
      <header className="sticky top-0 z-40 h-14 md:h-16 border-b border-line bg-surface">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-2.5 rounded-lg pr-2"
          >
            <span className="w-8 h-8 rounded-lg bg-brand text-brand-fg flex items-center justify-center">
              <PaperPlaneTilt size={17} weight="fill" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-ink">
              {SITE_CONFIG.name}
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[40px] px-3.5 py-2 rounded-lg text-sm font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap ${
                    active
                      ? "bg-brand-soft text-brand font-semibold"
                      : "text-ink-secondary hover:text-ink hover:bg-elevated/60"
                  }`}
                >
                  <Icon size={17} weight={active ? "duotone" : "regular"} />
                  <span>{item.label}</span>
                  {item.href === "/my-trips" && totalBookings > 0 && (
                    <span className="font-mono text-xs text-ink-muted">
                      ({totalBookings})
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="w-11 h-11 rounded-lg border border-line bg-surface hover:bg-elevated flex items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <main id="main-content" className="flex-1 pb-20 md:pb-12">
        {children}
      </main>

      <footer className="border-t border-line bg-surface pb-20 md:pb-8 pt-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-ink-muted">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="font-display font-semibold text-ink inline-flex items-center gap-1.5">
              <PaperPlaneTilt size={14} weight="fill" className="text-brand" />
              {SITE_CONFIG.name}
            </span>
            <Link href="/travel" className="hover:text-ink">
              Buses & flights
            </Link>
            <Link href="/hotels" className="hover:text-ink">
              Hotels
            </Link>
            <Link href="/explore" className="hover:text-ink">
              Explore
            </Link>
            <Link href="/planner" className="hover:text-ink">
              Itinerary
            </Link>
            <Link href="/my-trips" className="hover:text-ink">
              My Trips
            </Link>
          </div>
          <p>{SITE_CONFIG.demoNote}</p>
        </div>
      </footer>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 rounded-xl border border-line-strong bg-surface px-4 py-3 shadow-overlay flex items-center gap-2.5 text-sm font-medium text-ink"
        >
          <CheckCircle size={18} weight="fill" className="text-brand shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-6 h-15">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? "text-brand font-semibold" : "text-ink-muted"
                }`}
              >
                <Icon size={20} weight={active ? "fill" : "regular"} />
                <span className="truncate max-w-full px-0.5">
                  {item.mobileLabel}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
