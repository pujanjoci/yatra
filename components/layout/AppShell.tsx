"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AirplaneTilt,
  Bed,
  Briefcase,
  CarProfile,
  CheckCircle,
  Compass,
  House,
  MapTrifold,
  Moon,
  PaperPlaneTilt,
  Sun,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useTrip } from "@/components/providers/TripProvider";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { SITE_CONFIG } from "@/lib/config/site";

const DESKTOP_NAV = [
  { href: "/helicopters", label: "Helicopter" },
  { href: "/hotels", label: "Hotels" },
  { href: "/travel", label: "Overland & Air" },
  { href: "/rentals", label: "Rentals" },
  { href: "/explore", label: "Explore" },
  { href: "/planner", label: "Itinerary" },
];

const MOBILE_NAV = [
  { href: "/", label: "Home", icon: House },
  { href: "/travel", label: "Travel", icon: AirplaneTilt },
  { href: "/hotels", label: "Hotels", icon: Bed },
  { href: "/rentals", label: "Rentals", icon: CarProfile },
  { href: "/planner", label: "Plan", icon: MapTrifold },
  { href: "/my-trips", label: "Trips", icon: Briefcase },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { activeTrip, theme, toggleTheme, toastMessage } = useTrip();

  const totalBookings =
    activeTrip.busBookings.length +
    activeTrip.flightBookings.length +
    activeTrip.hotelBookings.length +
    (activeTrip.helicopterBookings?.length ?? 0) +
    (activeTrip.vehicleBookings?.length ?? 0);

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-[100dvh] flex flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-brand focus:text-brand-fg focus:text-sm focus:font-medium"
      >
        Skip to main content
      </a>

      {/* Clean Architectural Header (Travel-X centered nav + Yatra utility controls) */}
      <header className="sticky top-0 z-40 h-15 md:h-16 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="min-h-[44px] inline-flex items-center gap-2.5 rounded-lg pr-2 shrink-0"
          >
            <span className="w-7 h-7 rounded-md bg-brand text-brand-fg flex items-center justify-center">
              <PaperPlaneTilt size={15} weight="fill" />
            </span>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-ink">
              {SITE_CONFIG.name}
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden lg:flex items-center gap-1"
          >
            <AnimatedBackground
              value={DESKTOP_NAV.find((i) => isRouteActive(i.href))?.href ?? null}
              className="rounded-lg bg-brand-soft"
            >
              {DESKTOP_NAV.map((item) => {
                const active = isRouteActive(item.href);
                return (
                  <Link
                    key={item.href}
                    data-id={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`min-h-[38px] px-3.5 py-2 rounded-lg text-sm transition-colors inline-flex items-center whitespace-nowrap ${
                      active
                        ? "text-ink font-semibold"
                        : "text-ink-secondary hover:text-ink hover:bg-elevated/60 font-medium"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </AnimatedBackground>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/explore"
              className="lg:hidden min-h-[38px] px-3 rounded-lg border border-line bg-surface hover:bg-elevated text-xs font-medium text-ink-secondary hover:text-ink inline-flex items-center gap-1.5"
            >
              <Compass size={15} />
              <span className="hidden sm:inline">Explore</span>
            </Link>

            <Link
              href="/my-trips"
              className={`min-h-[38px] px-3.5 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isRouteActive("/my-trips")
                  ? "border-brand bg-brand text-brand-fg"
                  : "border-line-strong bg-surface hover:border-brand text-ink"
              }`}
            >
              <Briefcase size={15} weight={isRouteActive("/my-trips") ? "fill" : "regular"} />
              <span>My Trips</span>
              {totalBookings > 0 && (
                <span
                  className={`font-mono text-[11px] px-1.5 py-0.5 rounded ${
                    isRouteActive("/my-trips")
                      ? "bg-brand-fg/20 text-brand-fg"
                      : "bg-elevated text-ink-secondary"
                  }`}
                >
                  {totalBookings}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
              }
              className="w-10 h-10 rounded-lg border border-line bg-surface hover:bg-elevated flex items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 pb-20 md:pb-0">
        {children}
      </main>

      {/* 3-Column Architectural Footer (Travel-X layout + Yatra Nepal scope) */}
      <footer className="border-t border-line bg-surface pb-24 md:pb-10 pt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
            <div className="space-y-2.5">
              <span className="font-display text-sm font-bold text-ink inline-flex items-center gap-2">
                <span className="w-6 h-6 rounded-md bg-brand text-brand-fg flex items-center justify-center">
                  <PaperPlaneTilt size={12} weight="fill" />
                </span>
                {SITE_CONFIG.name}
              </span>
              <p className="text-ink-secondary leading-relaxed max-w-xs">
                Unified Nepal travel companion connecting intercity buses,
                domestic flights, helicopter charters, hotels, rentals, and
                daily itineraries.
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="font-semibold text-ink">Explore</p>
              <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-ink-secondary">
                <li>
                  <Link href="/helicopters" className="hover:text-ink">
                    Helicopter tours
                  </Link>
                </li>
                <li>
                  <Link href="/hotels" className="hover:text-ink">
                    Hotels & stays
                  </Link>
                </li>
                <li>
                  <Link href="/travel" className="hover:text-ink">
                    Bus & overland
                  </Link>
                </li>
                <li>
                  <Link href="/rentals" className="hover:text-ink">
                    Vehicle rentals
                  </Link>
                </li>
                <li>
                  <Link href="/explore" className="hover:text-ink">
                    Destinations
                  </Link>
                </li>
                <li>
                  <Link href="/planner" className="hover:text-ink">
                    Itinerary planner
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <p className="font-semibold text-ink">Kathmandu base</p>
              <p className="text-ink-secondary leading-relaxed">
                Durbar Marg & Lazimpat, Kathmandu, Nepal
              </p>
              <p className="text-ink-muted leading-relaxed">
                {SITE_CONFIG.demoNote}
              </p>
            </div>
          </div>

          <div className="pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-ink-muted">
            <span>© 2026 {SITE_CONFIG.name}. Nepal travel planning platform.</span>
            <span className="font-mono">Kathmandu · Pokhara · Chitwan · Mustang</span>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
            className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 rounded-xl border border-line-strong bg-surface px-4 py-3 shadow-overlay flex items-center gap-2.5 text-sm font-medium text-ink"
          >
            <CheckCircle size={18} weight="fill" className="text-brand shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-line bg-surface/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-6 h-15">
          {MOBILE_NAV.map((item) => {
            const active = isRouteActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors active:scale-95 ${
                  active ? "text-brand font-semibold" : "text-ink-muted"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mobile-nav-indicator"
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-brand"
                    transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                  />
                )}
                <Icon size={20} weight={active ? "fill" : "regular"} />
                <span className="truncate max-w-full px-0.5">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
    </MotionConfig>
  );
}
