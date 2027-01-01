"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Buildings,
  CheckCircle,
  Compass,
  House,
  MagnifyingGlass,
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
  const [navHidden, setNavHidden] = useState(false);
  const [pendingNav, setPendingNav] = useState<{
    from: string;
    href: string;
  } | null>(null);
  const optimisticPath =
    pendingNav && pendingNav.from === pathname ? pendingNav.href : pathname;

  useEffect(() => {
    let rafId = 0;
    let lastY = window.scrollY;

    const measure = () => {
      rafId = 0;
      const y = window.scrollY;

      if (isLandingPage) {
        const hero = document.getElementById("hero-section");
        const threshold = hero
          ? hero.offsetHeight * 0.89
          : window.innerHeight * 0.89;
        const nextPast = y >= threshold;
        setPastHeroHalf((prev) => (prev === nextPast ? prev : nextPast));
      }

      const delta = y - lastY;
      if (y < 48) {
        setNavHidden(false);
        lastY = y;
      } else if (Math.abs(delta) >= 6) {
        if (delta > 0 && y > 80) {
          setNavHidden(true);
        } else if (delta < 0) {
          setNavHidden(false);
        }
        lastY = y;
      }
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
          <motion.header
            initial={false}
            animate={{
              y: navHidden ? "-100%" : "0%",
              opacity: navHidden ? 0 : 1,
            }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className={`sticky top-0 z-40 h-16 border-b border-ink bg-canvas/95 backdrop-blur-md will-change-transform ${
              navHidden ? "pointer-events-none" : "pointer-events-auto"
            }`}
          >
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

              <motion.nav
                aria-label="Primary"
                aria-hidden={!showNavLinks}
                initial={false}
                animate={{
                  opacity: showNavLinks ? 1 : 0,
                  y: showNavLinks ? 0 : -8,
                }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className={`hidden md:flex h-full items-center gap-1 justify-self-center ${
                  showNavLinks ? "pointer-events-auto" : "pointer-events-none"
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
              </motion.nav>

              <div className="flex items-center gap-2 justify-self-end shrink-0">
                <Link
                  href={portalHref}
                  aria-label={user ? `${user.name} account` : "Sign in"}
                  className={`hidden md:inline-flex w-10 h-10 sm:w-auto sm:min-h-[36px] sm:px-3 rounded-[2px] border text-xs sm:text-sm font-medium items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${isRouteActive("/login") ||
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
          </motion.header>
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

        {/* Mobile Floating Rounded-Rectangle Bottom Navigation (hides on scroll down) */}
        <motion.nav
          aria-label="Mobile Navigation"
          initial={false}
          animate={{
            y: navHidden ? 110 : 0,
            opacity: navHidden ? 0 : 1,
            scale: navHidden ? 0.96 : 1,
          }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="md:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pointer-events-none will-change-transform"
        >
          <div
            className={`relative mx-auto max-w-md ${
              navHidden ? "pointer-events-none" : "pointer-events-auto"
            }`}
          >
            {/* Soft ambient shadow behind bar (kept off parent so backdrop-blur samples the real page) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-2xl shadow-[0_14px_32px_rgba(15,21,29,0.2)] dark:shadow-[0_18px_38px_rgba(0,0,0,0.62)]"
            />
            {/* Simple rounded-rectangle Apple-style frosted glass surface */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-2xl border border-white/55 bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-1px_0_rgba(255,255,255,0.2)] dark:border-white/15 dark:bg-[#101620]/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(0,0,0,0.3)]"
              style={{
                backdropFilter: "blur(32px) saturate(200%)",
                WebkitBackdropFilter: "blur(32px) saturate(200%)",
              }}
            />

            <div className="relative z-10 grid grid-cols-4 h-[62px] items-center px-1.5">
              {[
                { href: "/", label: "Home", icon: House },
                { href: "/listings", label: "Search", icon: MagnifyingGlass },
                {
                  href: "/explore",
                  label: "Explore",
                  icon: Compass,
                  openFilters: true,
                },
                {
                  href: portalHref,
                  label: "Profile",
                  icon:
                    user?.role === "admin"
                      ? ShieldCheck
                      : user?.role === "vendor"
                        ? Buildings
                        : UserCircle,
                },
              ].map((item) => {
                const active = isRouteActive(item.href, optimisticPath);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    href={item.openFilters ? `${item.href}?filters=open` : item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={(e) => {
                      setPendingNav({ from: pathname, href: item.href });
                      if (item.openFilters && pathname === item.href) {
                        e.preventDefault();
                        window.dispatchEvent(
                          new CustomEvent("oncenepal:open-explore-filters")
                        );
                      }
                    }}
                    className={`relative flex flex-col items-center justify-center h-full gap-1 active:scale-95 transition-colors duration-150 ${
                      active ? "text-brand" : "text-ink/70 hover:text-ink"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="mobile-nav-pill"
                        aria-hidden="true"
                        className="absolute inset-x-1.5 inset-y-1.5 -z-10 rounded-xl bg-brand/12 dark:bg-brand/18"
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
        </motion.nav>
      </div>
    </MotionConfig>
  );
}
