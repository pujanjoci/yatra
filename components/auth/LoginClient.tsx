"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Buildings,
  ShieldCheck,
  SignOut,
  User,
} from "@phosphor-icons/react";
import { useAuth } from "@/components/providers/AuthProvider";
import type { UserRole } from "@/types";
import { AnimatedBackground } from "@/components/motion-primitives/animated-background";
import {
  Button,
  FormField,
  fieldInputClass,
} from "@/components/ui/primitives";

const ROLE_META: Record<
  UserRole,
  {
    label: string;
    icon: React.ElementType;
    demoEmail: string;
    demoPassword: string;
    redirect: string;
    summary: string;
  }
> = {
  customer: {
    label: "Customer",
    icon: User,
    demoEmail: "customer@yatra.np",
    demoPassword: "password123",
    redirect: "/explore",
    summary: "Plan trips, save destinations, and organize daily itineraries.",
  },
  vendor: {
    label: "Vendor",
    icon: Buildings,
    demoEmail: "vendor@yatra.np",
    demoPassword: "password123",
    redirect: "/vendor",
    summary: "Publish hotel, bus, helicopter, or vehicle listings and view orders.",
  },
  admin: {
    label: "Admin",
    icon: ShieldCheck,
    demoEmail: "admin@yatra.np",
    demoPassword: "password123",
    redirect: "/admin",
    summary: "Approve vendor listings, inspect platform bookings, and manage accounts.",
  },
};

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, login, register, quickDemoLogin, logout } = useAuth();

  const initialRoleParam = searchParams.get("role") as UserRole | null;
  const [role, setRole] = useState<UserRole>(
    initialRoleParam && ROLE_META[initialRoleParam]
      ? initialRoleParam
      : "customer"
  );
  const [mode, setMode] = useState<"login" | "register">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [vendorCategory, setVendorCategory] = useState<
    "hotel" | "bus" | "helicopter" | "vehicle"
  >("hotel");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeMeta = ROLE_META[role];

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setErrorMsg(null);
    if (nextRole === "admin") {
      setMode("login");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === "login") {
      const res = await login(email, password, role);
      if (!res.ok) {
        setErrorMsg(res.error ?? "Sign in failed.");
        return;
      }
      router.push(activeMeta.redirect);
      return;
    }

    const res = await register({
      name,
      email,
      password,
      role,
      phone,
      companyName: role === "vendor" ? companyName : undefined,
      vendorCategory: role === "vendor" ? vendorCategory : undefined,
    });
    if (!res.ok) {
      setErrorMsg(res.error ?? "Could not create account.");
      return;
    }
    router.push(activeMeta.redirect);
  };

  const handleQuickDemo = async (targetRole: UserRole) => {
    setErrorMsg(null);
    const res = await quickDemoLogin(targetRole);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Sign in failed.");
      return;
    }
    router.push(ROLE_META[targetRole].redirect);
  };

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-16 space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-ink">
          {mode === "login" ? "Sign in to OnceNepal" : "Create an OnceNepal account"}
        </h1>
        <p className="text-sm text-ink-secondary">{activeMeta.summary}</p>
      </div>

      {user && (
        <div className="rounded-xl border border-line bg-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-semibold text-ink">
              Signed in as {user.name} ({user.role})
            </p>
            <p className="text-ink-muted">{user.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={ROLE_META[user.role].redirect}
              className="min-h-[36px] px-3 rounded-lg bg-brand text-brand-fg text-xs font-medium inline-flex items-center gap-1"
            >
              <span>Open portal</span>
              <ArrowRight size={12} />
            </Link>
            <Button type="button" variant="outline" size="sm" onClick={logout}>
              <SignOut size={14} />
              <span>Sign out</span>
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-line bg-surface p-5 sm:p-6 space-y-5">
        {/* Role Tabs */}
        <div
          role="tablist"
          aria-label="Account role"
          className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-elevated"
        >
          <AnimatedBackground
            value={role}
            onValueChange={(id) => handleRoleChange(id as UserRole)}
            className="rounded-md bg-surface border border-line shadow-2xs"
          >
            {(["customer", "vendor", "admin"] as const).map((r) => {
              const Icon = ROLE_META[r].icon;
              const active = role === r;
              return (
                <button
                  key={r}
                  data-id={r}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`min-h-[40px] w-full px-2 rounded-md text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${active
                    ? "text-ink font-semibold"
                    : "text-ink-secondary hover:text-ink"
                    }`}
                >
                  <Icon
                    size={15}
                    weight={active ? "fill" : "regular"}
                    className={active ? "text-terracotta" : ""}
                  />
                  <span>{ROLE_META[r].label}</span>
                </button>
              );
            })}
          </AnimatedBackground>
        </div>

        {/* Sign in / Register Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <FormField id="auth-name" label="Full name">
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Bikash Tamang"
                className={fieldInputClass}
              />
            </FormField>
          )}

          {mode === "register" && role === "vendor" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField id="auth-company" label="Business / operator name">
                <input
                  id="auth-company"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Annapurna Trails Lodge"
                  className={fieldInputClass}
                />
              </FormField>

              <FormField id="auth-vcat" label="Service type">
                <select
                  id="auth-vcat"
                  value={vendorCategory}
                  onChange={(e) =>
                    setVendorCategory(
                      e.target.value as
                      | "hotel"
                      | "bus"
                      | "helicopter"
                      | "vehicle"
                    )
                  }
                  className={fieldInputClass}
                >
                  <option value="hotel">Hotel / Lodge</option>
                  <option value="bus">Bus Operator</option>
                  <option value="helicopter">Helicopter Charter</option>
                  <option value="vehicle">Vehicle Rental</option>
                </select>
              </FormField>
            </div>
          )}

          <FormField id="auth-email" label="Email address">
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={activeMeta.demoEmail}
              className={fieldInputClass}
            />
          </FormField>

          <FormField id="auth-password" label="Password">
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className={fieldInputClass}
            />
          </FormField>

          {mode === "register" && (
            <FormField id="auth-phone" label="Phone (optional)">
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+977 98..."
                className={`${fieldInputClass} font-mono`}
              />
            </FormField>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="text-xs font-medium text-red-600 dark:text-red-400"
            >
              {errorMsg}
            </p>
          )}

          <Button type="submit" fullWidth size="lg">
            <span>
              {mode === "login"
                ? `Sign in as ${activeMeta.label}`
                : `Create ${activeMeta.label} account`}
            </span>
            <ArrowRight size={15} />
          </Button>
        </form>

        {/* Toggle Sign in / Register (Customer & Vendor) */}
        {role !== "admin" && (
          <div className="text-center text-xs text-ink-secondary pt-1">
            {mode === "login" ? (
              <>
                New to OnceNepal?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setErrorMsg(null);
                  }}
                  className="font-semibold text-brand hover:underline cursor-pointer"
                >
                  Create a {activeMeta.label.toLowerCase()} account
                </button>
              </>
            ) : (
              <>
                Already registered?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setErrorMsg(null);
                  }}
                  className="font-semibold text-brand hover:underline cursor-pointer"
                >
                  Sign in instead
                </button>
              </>
            )}
          </div>
        )}

        {/* Quick Account Access */}
        <div className="pt-4 border-t border-line space-y-3">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-medium text-ink">
              Quick account access
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              localStorage DB
            </span>
          </div>

          <div className="rounded-lg border border-line bg-canvas p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 font-mono text-[11px]">
              <p className="text-ink font-medium">{activeMeta.demoEmail}</p>
              <p className="text-ink-muted">Pass: {activeMeta.demoPassword}</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleQuickDemo(role)}
            >
              Sign in as {activeMeta.label}
            </Button>
          </div>

          <p className="text-[11px] text-ink-muted leading-relaxed">
            Accounts, sessions, and vendor listings are stored in your browser
            localStorage for prototype testing. No external database is used.
          </p>
        </div>
      </div>
    </div>
  );
}
