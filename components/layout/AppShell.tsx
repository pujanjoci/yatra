"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AirplaneTilt,
  Bed,
  Buildings,
  CarProfile,
  CheckCircle,
  Compass,
  House,
  Moon,
  ShieldCheck,
  Sun,
  UserCircle,
} from "@phosphor-icons/react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useTrip } from "@/components/providers/TripProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import { BrandMark } from "@/components/ui/BrandMark";
import { SITE_CONFIG } from "@/lib/config/site";

const DESKTOP_NAV = [
  { href: "/helicopters", label: "Helicopter" },
  { href: "/hotels", label: "Hotels" },
  { href: "/travel", label: "Overland & Air" },
  { href: "/rentals", label: "Rentals" },
  { href: "/explore", label: "Explore" },
];

const MOBILE_NAV: {
  href: string;
  label: string;
  icon: typeof House;
  prominent?: boolean;
}[] = [
  { href: "/", label: "Home", icon: House },
  { href: "/travel", label: "Travel", icon: AirplaneTilt },
  { href: "/explore", label: "Explore", icon: Compass, prominent: true },
  { href: "/hotels", label: "Hotels", icon: Bed },
  { href: "/rentals", label: "Rentals", icon: CarProfile },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLandingPage = pathname === "/";
  const { theme, toggleTheme, toastMessage } = useTrip();
  const { user } = useAuth();

  const portalHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "vendor"
        ? "/vendor"
        : "/login";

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

        {/* Editorial Navigation Header */}
        <header className="sticky top-0 z-40 h-16 border-b border-line bg-surface/95 backdrop-blur-md">
          <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
            <Link
              href="/"
              aria-label={`${SITE_CONFIG.name} home`}
              className="min-h-[44px] inline-flex items-center gap-2.5 rounded-lg pr-2 shrink-0"
            >
              <BrandMark size={30} />
              <span className="hidden md:inline font-display text-xl font-medium tracking-tight text-ink">
                {SITE_CONFIG.name}
              </span>
            </Link>

            <nav
              aria-label="Primary"
              className="hidden lg:flex items-center gap-1"
            >
              <AnimatedBackground
                value={DESKTOP_NAV.find((i) => isRouteActive(i.href))?.href ?? null}
                className="rounded-none bg-brand-soft"
              >
                {DESKTOP_NAV.map((item) => {
                  const active = isRouteActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      data-id={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`min-h-[38px] px-3.5 py-2 rounded-none text-sm transition-colors inline-flex items-center whitespace-nowrap ${active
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

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Link
                href="/explore"
                aria-label="Explore destinations"
                className="hidden md:inline-flex lg:hidden sm:w-auto sm:px-3 h-10 rounded-none border border-line bg-surface hover:bg-elevated text-xs font-medium text-ink-secondary hover:text-ink items-center justify-center gap-1.5"
              >
                <Compass size={18} />
                <span>Explore</span>
              </Link>

              <Link
                href={portalHref}
                aria-label={user ? `${user.name} account` : "Sign in"}
                className={`w-10 h-10 sm:w-auto sm:min-h-[38px] sm:px-3 rounded-none border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${isRouteActive("/login") ||
                  isRouteActive("/vendor") ||
                  isRouteActive("/admin")
                  ? "border-brand bg-brand-soft text-ink font-semibold"
                  : "border-line bg-surface hover:border-brand text-ink-secondary hover:text-ink"
                  }`}
              >
                {user?.role === "admin" ? (
                  <ShieldCheck size={18} className="text-terracotta" />
                ) : user?.role === "vendor" ? (
                  <Buildings size={18} className="text-terracotta" />
                ) : (
                  <UserCircle size={18} />
                )}
                <span className="hidden sm:inline">
                  {user
                    ? user.role === "admin"
                      ? "Admin"
                      : user.role === "vendor"
                        ? "Vendor"
                        : user.name.split(" ")[0]
                    : "Sign in"}
                </span>
              </Link>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
                }
                className="hidden md:flex w-10 h-10 rounded-none border border-line bg-surface hover:bg-elevated items-center justify-center text-ink-secondary hover:text-ink cursor-pointer"
              >
                {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
              </button>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className={`flex-1 ${isLandingPage ? "pb-20 md:pb-0" : "pb-24 md:pb-0"}`}
        >
          {children}
        </main>

        {/* Complete Editorial Footer (hidden on mobile outside landing page) */}
        <footer
          className={`border-t border-line bg-surface pb-24 md:pb-12 pt-14 ${
            isLandingPage ? "block" : "hidden md:block"
          }`}
        >
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 text-sm">
              <div className="col-span-2 lg:col-span-4 space-y-3">
                <Link
                  href="/"
                  className="font-display text-lg font-medium text-ink inline-flex items-center gap-2.5"
                >
                  <BrandMark size={28} />
                  {SITE_CONFIG.name}
                </Link>
                <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed max-w-sm">
                  Book intercity tourist buses, domestic flights, alpine
                  helicopter charters, hotels, and vehicle rentals across Nepal.
                </p>
                <p className="text-xs text-ink-muted">
                  Durbar Marg &amp; Lazimpat, Kathmandu, Nepal
                </p>
              </div>

              <div className="lg:col-span-3 space-y-3">
                <p className="text-xs font-semibold text-ink">Book &amp; Travel</p>
                <ul className="space-y-2.5 text-xs text-ink-secondary">
                  <li>
                    <Link href="/helicopters" className="hover:text-ink transition-colors">
                      Helicopter charters
                    </Link>
                  </li>
                  <li>
                    <Link href="/hotels" className="hover:text-ink transition-colors">
                      Hotels &amp; lodges
                    </Link>
                  </li>
                  <li>
                    <Link href="/travel?mode=bus" className="hover:text-ink transition-colors">
                      Intercity buses
                    </Link>
                  </li>
                  <li>
                    <Link href="/travel?mode=flight" className="hover:text-ink transition-colors">
                      Domestic flights
                    </Link>
                  </li>
                  <li>
                    <Link href="/rentals" className="hover:text-ink transition-colors">
                      Vehicle rentals
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="lg:col-span-3 space-y-3">
                <p className="text-xs font-semibold text-ink">Discover &amp; Plan</p>
                <ul className="space-y-2.5 text-xs text-ink-secondary">
                  <li>
                    <Link href="/explore" className="hover:text-ink transition-colors">
                      Explore Nepal
                    </Link>
                  </li>
                  <li>
                    <Link href="/listings" className="hover:text-ink transition-colors">
                      All listings
                    </Link>
                  </li>
                  <li>
                    <Link href="/my-trips" className="hover:text-ink transition-colors">
                      My trips
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1 lg:col-span-2 space-y-3">
                <p className="text-xs font-semibold text-ink">Accounts</p>
                <ul className="space-y-2.5 text-xs text-ink-secondary">
                  <li>
                    <Link href="/login" className="hover:text-ink transition-colors">
                      Sign in
                    </Link>
                  </li>
                  <li>
                    <Link href="/vendor" className="hover:text-ink transition-colors">
                      Vendor portal
                    </Link>
                  </li>
                  <li>
                    <Link href="/admin" className="hover:text-ink transition-colors">
                      Admin console
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-6 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted">
              <span>© 2026 {SITE_CONFIG.name}. All rights reserved.</span>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                <Link href="/explore?city=kathmandu" className="hover:text-ink transition-colors">
                  Kathmandu
                </Link>
                <Link href="/explore?city=pokhara" className="hover:text-ink transition-colors">
                  Pokhara
                </Link>
                <Link href="/explore?city=chitwan" className="hover:text-ink transition-colors">
                  Chitwan
                </Link>
                <Link href="/explore?city=mustang" className="hover:text-ink transition-colors">
                  Mustang
                </Link>
                <Link href="/explore?city=lumbini" className="hover:text-ink transition-colors">
                  Lumbini
                </Link>
                <Link href="/explore?city=nagarkot" className="hover:text-ink transition-colors">
                  Nagarkot
                </Link>
              </div>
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

        {/* Mobile Bottom Navigation (Single seamless rounded bar with CSS-masked center notch & bottom active indicator) */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 pointer-events-none"
        >
          <div className="relative w-full pointer-events-auto pb-[env(safe-area-inset-bottom)]">
            {/* Single seamless bar surface with exact circular cutout (zero vertical seams) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-surface rounded-t-[28px] border-t border-x border-line"
              style={{
                maskImage:
                  "radial-gradient(circle 32px at 50% 0px, transparent 31.5px, #000 32.5px)",
                WebkitMaskImage:
                  "radial-gradient(circle 32px at 50% 0px, transparent 31.5px, #000 32.5px)",
              }}
            />
            {/* Hairline border lining the semicircular center notch */}
            <svg
              aria-hidden="true"
              width="66"
              height="34"
              viewBox="0 0 66 34"
              fill="none"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2"
            >
              <path
                d="M1 0 A32 32 0 0 0 65 0"
                stroke="var(--border-subtle)"
                strokeWidth="1"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-5 h-16 items-center">
              {MOBILE_NAV.map((item) => {
                const active = isRouteActive(item.href);
                const Icon = item.icon;
                if (item.prominent) {
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-label={item.label}
                      aria-current={active ? "page" : undefined}
                      className="self-start -mt-7 mx-auto w-14 h-14 rounded-full bg-brand hover:bg-brand-hover text-brand-fg shadow-[0_6px_18px_rgba(0,0,0,0.28)] flex items-center justify-center active:scale-95 transition-transform"
                    >
                      <Icon size={25} weight="fill" />
                      <span className="sr-only">{item.label}</span>
                    </Link>
                  );
                }
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-label={item.label}
                    aria-current={active ? "page" : undefined}
                    className={`relative h-16 pb-1 flex items-center justify-center transition-colors active:scale-95 ${
                      active ? "text-brand" : "text-ink-muted"
                    }`}
                  >
                    <Icon size={22} weight={active ? "fill" : "regular"} />
                    {active && (
                      <motion.span
                        layoutId="mobile-nav-indicator"
                        aria-hidden="true"
                        className="absolute bottom-2 left-1/2 -translate-x-1/2 w-6 h-[2.5px] rounded-full bg-brand"
                        transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                      />
                    )}
                    <span className="sr-only">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>
      </div>
    </MotionConfig>
  );
}
