"use client";

import React, { useEffect, useState } from "react";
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
  const isLoginPage = pathname === "/login";
  const hideFooter =
    pathname === "/login" ||
    pathname === "/vendor" ||
    pathname === "/admin";
  const { theme, toggleTheme, toastMessage } = useTrip();
  const { user } = useAuth();
  const [pastHeroHalf, setPastHeroHalf] = useState(false);
  const [pendingNav, setPendingNav] = useState<{
    from: string;
    href: string;
  } | null>(null);
  const optimisticPath =
    pendingNav && pendingNav.from === pathname ? pendingNav.href : pathname;

  useEffect(() => {
    if (!isLandingPage) return;

    let rafId = 0;
    const measure = () => {
      rafId = 0;
      const hero = document.getElementById("hero-section");
      const threshold = hero
        ? hero.offsetHeight * 0.89
        : window.innerHeight * 0.89;
      const next = window.scrollY >= threshold;
      setPastHeroHalf((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isLandingPage]);

  const showNavLinks = !isLandingPage || pastHeroHalf;

  const portalHref =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "vendor"
        ? "/vendor"
        : user
          ? "/profile"
          : "/login";

  const isRouteActive = (href: string, currentPath = pathname) => {
    if (href === "/") return currentPath === "/";
    return currentPath === href || currentPath.startsWith(`${href}/`);
  };

  return (
    <MotionConfig reducedMotion="never">
      <div className="min-h-[100dvh] flex flex-col bg-canvas text-ink">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-brand focus:text-brand-fg focus:text-sm focus:font-medium"
        >
          Skip to main content
        </a>

        {/* Editorial Studio-Proof Navigation Header (hidden on /login for full-bleed split view) */}
        {!isLoginPage && (
          <header className="sticky top-0 z-40 h-16 border-b border-ink bg-canvas/95 backdrop-blur-md">
            <div
              aria-hidden="true"
              className="studio-proof studio-proof-chrome studio-proof-nav pointer-events-none absolute inset-0"
            />
            <div className="relative z-10 max-w-[1440px] mx-auto h-full px-4 sm:px-10 lg:px-16 flex items-center justify-between gap-4 md:grid md:grid-cols-[1fr_auto_1fr]">
              <Link
                href="/"
                aria-label={`${SITE_CONFIG.name} home`}
                className="min-h-[44px] w-fit justify-self-start inline-flex items-center gap-2.5 rounded-[2px] pr-2 shrink-0"
              >
                <BrandMark size={24} />
                <span className="font-display text-base font-normal leading-6 tracking-[-0.01em] text-ink">
                  {SITE_CONFIG.name}
                </span>
              </Link>

              <nav
                aria-label="Primary"
                aria-hidden={!showNavLinks}
                className={`hidden md:flex h-full items-center gap-1 justify-self-center transition-[opacity,transform] duration-250 ease-out ${showNavLinks
                    ? "opacity-100 translate-y-0 pointer-events-auto"
                    : "opacity-0 -translate-y-1.5 pointer-events-none"
                  }`}
              >
                {DESKTOP_NAV.map((item) => {
                  const active = isRouteActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      tabIndex={showNavLinks ? 0 : -1}
                      aria-current={active ? "page" : undefined}
                      className={`group relative h-full px-3.5 lg:px-4 text-sm whitespace-nowrap inline-flex items-center transition-[color,background-color] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-brand focus-visible:-outline-offset-2 ${active
                          ? "text-ink font-medium bg-brand-soft/65"
                          : "text-ink-muted font-normal hover:text-ink hover:bg-band/80"
                        }`}
                    >
                      <span>{item.label}</span>
                      {active ? (
                        <motion.span
                          layoutId="desktop-nav-indicator"
                          aria-hidden="true"
                          transition={{ type: "spring", bounce: 0.14, duration: 0.35 }}
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-brand"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-3.5 lg:inset-x-4 bottom-0 h-[2px] origin-center scale-x-0 bg-brand/70 transition-transform duration-200 ease-out group-hover:scale-x-100"
                        />
                      )}
                    </Link>
                  );
                })}
              </nav>

              <div className="flex items-center gap-2 justify-self-end shrink-0">
                <Link
                  href={portalHref}
                  aria-label={user ? `${user.name} account` : "Sign in"}
                  className={`w-10 h-10 sm:w-auto sm:min-h-[36px] sm:px-3 rounded-[2px] border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${isRouteActive("/login") ||
                      isRouteActive("/profile") ||
                      isRouteActive("/vendor") ||
                      isRouteActive("/admin")
                      ? "border-ink bg-brand text-brand-fg"
                      : "border-line bg-surface/80 hover:border-ink/40 hover:bg-band text-ink-secondary hover:text-ink"
                    }`}
                >
                  {user?.role === "admin" ? (
                    <ShieldCheck size={17} />
                  ) : user?.role === "vendor" ? (
                    <Buildings size={17} />
                  ) : (
                    <UserCircle size={17} />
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
                  className="hidden md:flex w-9 h-9 rounded-[2px] border border-line bg-surface/80 hover:border-ink/40 hover:bg-band items-center justify-center text-ink-secondary hover:text-ink cursor-pointer transition-colors"
                >
                  {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                </button>
              </div>
            </div>
          </header>
        )}

        <main
          id="main-content"
          className={`flex-1 ${isLoginPage ? "pb-0" : isLandingPage ? "pb-20 md:pb-0" : "pb-24 md:pb-0"}`}
        >
          {children}
        </main>

        {/* Complete Editorial Studio-Proof Footer (hidden on /login, /vendor, /admin, and mobile outside landing page) */}
        {!hideFooter && (
          <footer
            className={`relative shrink-0 overflow-x-clip border-t border-ink bg-canvas text-ink pb-24 md:pb-0 ${isLandingPage ? "block" : "hidden md:block"
              }`}
          >
            <div
              aria-hidden="true"
              className="studio-proof studio-proof-chrome studio-proof-footer pointer-events-none absolute inset-0"
            />
            <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-10 lg:px-16">
              <div className="grid gap-10 py-10 sm:gap-12 sm:py-14 lg:grid-cols-12 lg:py-16">
                <div className="space-y-4 lg:col-span-6">
                  <Link
                    href="/"
                    className="inline-flex items-center gap-2.5 font-display text-base font-normal leading-6 tracking-[-0.01em] text-ink"
                  >
                    <BrandMark size={24} />
                    <span>{SITE_CONFIG.name}</span>
                  </Link>
                  <p className="max-w-[38ch] text-ink-secondary text-sm leading-6">
                    Curated hotels, tours, activities, rentals, and discounted air
                    tickets across Nepal. Book with confidence.
                  </p>
                  <div aria-hidden="true" className="studio-guide w-14" />
                </div>

                <div className="grid gap-10 sm:grid-cols-2 lg:col-span-6 lg:ps-8">
                  <nav aria-label="Categories" className="min-w-0 space-y-3 text-sm">
                    <p className="h-8 border-b border-line pb-2.5 font-medium text-ink text-sm leading-5">
                      Categories
                    </p>
                    <ul className="space-y-0.5">
                      {[
                        { href: "/explore", label: "Explore all" },
                        { href: "/hotels", label: "Hotels & Stays" },
                        { href: "/rentals", label: "Vehicle Rentals" },
                        { href: "/travel?mode=flight", label: "Flights" },
                        { href: "/travel?mode=bus", label: "Bus Tickets" },
                        { href: "/helicopters", label: "Helicopter Charters" },
                      ].map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="inline-flex h-10 items-center text-ink-muted text-sm leading-5 underline-offset-4 decoration-brand transition-colors duration-150 hover:text-ink hover:underline"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>

                  <nav aria-label="Company" className="min-w-0 space-y-3 text-sm">
                    <p className="h-8 border-b border-line pb-2.5 font-medium text-ink text-sm leading-5">
                      Account &amp; Trips
                    </p>
                    <ul className="space-y-0.5">
                      {[
                        { href: "/my-trips", label: "My trips" },
                        { href: "/listings", label: "All listings" },
                        { href: "/login", label: "Sign in" },
                        { href: "/vendor", label: "Vendor portal" },
                        { href: "/admin", label: "Admin console" },
                      ].map((link) => (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className="inline-flex h-10 items-center text-ink-muted text-sm leading-5 underline-offset-4 decoration-brand transition-colors duration-150 hover:text-ink hover:underline"
                          >
                            {link.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>
              </div>

              <div className="flex min-h-[3.75rem] flex-wrap items-center justify-between gap-3 border-t border-line py-5 text-ink-muted text-sm leading-5">
                <p>© 2026 {SITE_CONFIG.name}. All rights reserved.</p>
                <p>Travel booking across Nepal</p>
              </div>
            </div>
          </footer>
        )}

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
              className="fixed bottom-[calc(6.25rem+env(safe-area-inset-bottom))] md:bottom-6 right-4 left-4 sm:left-auto sm:max-w-sm z-50 rounded-xl border border-line-strong bg-surface px-4 py-3 shadow-overlay flex items-center gap-2.5 text-sm font-medium text-ink"
            >
              <CheckCircle size={18} weight="fill" className="text-brand shrink-0" />
              <span>{toastMessage}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Floating Pill Bottom Navigation with Centered Cradle Notch */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pointer-events-none"
        >
          <div className="relative pointer-events-auto mx-auto max-w-md">
            {/* Soft ambient shadow behind pill (kept off parent so backdrop-blur samples the real page) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full shadow-[0_14px_32px_rgba(15,21,29,0.2)] dark:shadow-[0_18px_38px_rgba(0,0,0,0.62)]"
            />
            {/* Floating full-pill Apple-style frosted glass surface with exact 32px-radius center cutout */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border border-white/55 bg-white/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-1px_0_rgba(255,255,255,0.2)] dark:border-white/15 dark:bg-[#101620]/45 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(0,0,0,0.3)]"
              style={{
                backdropFilter: "blur(32px) saturate(200%)",
                WebkitBackdropFilter: "blur(32px) saturate(200%)",
                maskImage:
                  "radial-gradient(circle 32px at 50% 0px, transparent 31.5px, #000 32.5px)",
                WebkitMaskImage:
                  "radial-gradient(circle 32px at 50% 0px, transparent 31.5px, #000 32.5px)",
              }}
            />
            {/* Specular hairline border lining the semicircular center cradle */}
            <svg
              aria-hidden="true"
              width="66"
              height="34"
              viewBox="0 0 66 34"
              fill="none"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 text-white/60 dark:text-white/15"
            >
              <path
                d="M1 0 A32 32 0 0 0 65 0"
                stroke="currentColor"
                strokeWidth="1"
              />
            </svg>

            <div className="relative z-10 grid grid-cols-5 h-16 items-end px-2">
              {MOBILE_NAV.map((item) => {
                const active = isRouteActive(item.href, optimisticPath);
                const Icon = item.icon;
                if (item.prominent) {
                  return (
                    <Link
                      key={item.href}
                      href={`${item.href}?filters=open`}
                      aria-current={active ? "page" : undefined}
                      onClick={(e) => {
                        setPendingNav({ from: pathname, href: item.href });
                        if (pathname === item.href) {
                          e.preventDefault();
                          window.dispatchEvent(
                            new CustomEvent("oncenepal:open-explore-filters")
                          );
                        }
                      }}
                      className="relative flex flex-col items-center justify-end h-full pb-2.5 group"
                    >
                      <span className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[52px] h-[52px] rounded-full bg-brand hover:bg-brand-hover text-brand-fg shadow-[0_6px_18px_rgba(240,124,25,0.4)] flex items-center justify-center group-active:scale-95 transition-transform duration-100">
                        <Icon size={24} weight="fill" />
                      </span>
                      <span
                        className={`font-sans text-[10.5px] leading-none tracking-[0.01em] transition-colors duration-100 ${
                          active
                            ? "font-semibold text-brand"
                            : "font-medium text-ink-muted"
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  );
                }
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() =>
                      setPendingNav({ from: pathname, href: item.href })
                    }
                    className={`relative flex flex-col items-center justify-end h-full pb-2.5 gap-1 active:scale-95 transition-colors duration-150 ${
                      active
                        ? "text-brand"
                        : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="mobile-nav-pill"
                        aria-hidden="true"
                        className="absolute inset-x-1 inset-y-1.5 -z-10 rounded-full bg-brand/12 dark:bg-brand/18"
                        transition={{
                          type: "spring",
                          stiffness: 520,
                          damping: 38,
                          mass: 0.6,
                        }}
                      />
                    )}
                    <motion.span
                      className="inline-flex items-center justify-center"
                      animate={{ y: active ? -1 : 0, scale: active ? 1.06 : 1 }}
                      transition={{
                        type: "spring",
                        stiffness: 520,
                        damping: 34,
                        mass: 0.5,
                      }}
                    >
                      <Icon size={20} weight={active ? "fill" : "regular"} />
                    </motion.span>
                    <span
                      className={`font-sans text-[10.5px] leading-none tracking-[0.01em] ${
                        active ? "font-semibold" : "font-medium"
                      }`}
                    >
                      {item.label}
                    </span>
                    {active && (
                      <motion.span
                        layoutId="mobile-nav-indicator"
                        aria-hidden="true"
                        className="absolute bottom-1 left-1/2 -translate-x-1/2 w-5 h-[2.5px] rounded-full bg-brand"
                        transition={{
                          type: "spring",
                          stiffness: 520,
                          damping: 38,
                          mass: 0.6,
                        }}
                      />
                    )}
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
