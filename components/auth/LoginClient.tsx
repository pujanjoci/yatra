"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeSlash } from "@phosphor-icons/react";
import { useAuth } from "@/components/providers/AuthProvider";
import { BrandMark } from "@/components/ui/BrandMark";

function GoogleGlyph() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.02c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.11A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27a7.21 7.21 0 0 1 0-4.54V6.62H1.29a12 12 0 0 0 0 10.76l3.99-3.11Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.6 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l3.99 3.11c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function LoginClient() {
  const router = useRouter();
  const { login, register } = useAuth();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNoticeMsg(null);
    setSubmitting(true);

    try {
      if (mode === "login") {
        const res = await login(email, password, "customer");
        if (!res.ok) {
          setErrorMsg(res.error ?? "Invalid email or password.");
          return;
        }
        router.push("/profile");
        return;
      }

      const res = await register({
        name,
        email,
        password,
        role: "customer",
      });
      if (!res.ok) {
        setErrorMsg(res.error ?? "Could not create your account.");
        return;
      }
      router.push("/profile");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleClick = () => {
    setErrorMsg(null);
    setNoticeMsg(
      "Google sign-in is not configured in this preview. Sign in or create an account with your email below."
    );
  };

  return (
    <div className="grid min-h-dvh w-full grid-cols-1 lg:grid-cols-2 bg-canvas text-ink">
      {/* Left Full-Bleed Nepal Editorial Panel */}
      <aside className="relative hidden lg:flex flex-col justify-end overflow-hidden bg-ink text-white border-r border-ink">
        <Image
          src="/images/hero-nepal-login.jpg"
          alt="Misty dawn light across the Himalayan foothills of Nepal"
          fill
          priority
          sizes="50vw"
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/88 via-black/42 to-black/15"
        />

        <div className="relative z-10 w-full px-10 pb-10 pt-24 xl:px-14 xl:pb-12 space-y-6">
          <div className="space-y-4 max-w-md">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-white w-fit"
            >
              <BrandMark size={24} className="text-white" />
              <span className="font-display text-base font-normal tracking-[-0.01em]">
                Once Nepal
              </span>
            </Link>

            <h2 className="font-display text-4xl xl:text-[3.1rem] font-normal leading-[1.06] tracking-[-0.02em] text-white">
              Booking travel
              <br />
              across Nepal.
            </h2>

            <div aria-hidden="true" className="studio-guide w-10" />

            <p className="text-sm leading-relaxed text-white/85 max-w-[40ch]">
              Find discounted air tickets, curated hotels, tours, activities,
              and rentals across Nepal — with upfront rates and direct booking
              requests.
            </p>
          </div>

          <nav
            aria-label="Categories"
            className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/20 pt-5 text-xs font-medium text-white/85"
          >
            <Link href="/hotels" className="hover:text-white transition-colors">
              Hotels
            </Link>
            <Link href="/explore" className="hover:text-white transition-colors">
              Tours &amp; Activities
            </Link>
            <Link href="/rentals" className="hover:text-white transition-colors">
              Rentals
            </Link>
            <Link
              href="/travel?mode=flight"
              className="hover:text-white transition-colors"
            >
              Air Tickets
            </Link>
          </nav>
        </div>
      </aside>

      {/* Right Dot-Grid Auth Panel */}
      <section className="relative flex min-h-dvh flex-col bg-canvas">
        <div
          aria-hidden="true"
          className="studio-proof studio-proof-chrome pointer-events-none absolute inset-0 opacity-65"
        />

        {/* Top Back Link */}
        <div className="relative z-10 px-6 pt-6 sm:px-10 sm:pt-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-ink transition-colors"
          >
            <ArrowLeft size={15} />
            <span>Back</span>
          </Link>
        </div>

        {/* Centered Studio-Crop Card */}
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-[420px] space-y-5">
            <div className="studio-sheet studio-crop p-6 sm:p-8 space-y-5">
              <div className="space-y-1.5">
                <h1 className="font-display text-[2rem] font-normal leading-[1.12] tracking-[-0.02em] text-ink">
                  {mode === "login" ? "Welcome back" : "Create account"}
                </h1>
                <p className="text-sm text-ink-secondary">
                  {mode === "login"
                    ? "Sign in to access your Once Nepal traveler profile."
                    : "Create your Once Nepal traveler profile to save and manage trips."}
                </p>
              </div>

              {/* Segmented Tabs */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 rounded-[2px] border border-line bg-band p-0.5"
              >
                {(
                  [
                    { id: "login", label: "Sign in" },
                    { id: "register", label: "Create account" },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setMode(tab.id);
                        setErrorMsg(null);
                        setNoticeMsg(null);
                      }}
                      className={`min-h-[36px] rounded-[2px] text-sm transition-colors cursor-pointer ${
                        active
                          ? "border border-line bg-surface font-medium text-ink shadow-2xs"
                          : "border border-transparent text-ink-muted hover:text-ink"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Continue with Google */}
              <button
                type="button"
                onClick={handleGoogleClick}
                className="studio-btn min-h-[42px] w-full gap-2.5 text-sm font-medium text-ink"
              >
                <GoogleGlyph />
                <span>Continue with Google</span>
              </button>

              {/* Divider */}
              <div className="flex items-center gap-3 text-xs text-ink-muted">
                <span aria-hidden="true" className="h-px flex-1 bg-line" />
                <span>or continue with email</span>
                <span aria-hidden="true" className="h-px flex-1 bg-line" />
              </div>

              {/* Email / Password Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "register" && (
                  <div className="space-y-1.5">
                    <label
                      htmlFor="login-name"
                      className="block text-xs font-medium text-ink"
                    >
                      Full name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="login-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Shrestha"
                      className="h-10 w-full rounded-[2px] border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-ink"
                  >
                    Email <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-[2px] border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-ink"
                    >
                      Password <span className="text-red-500">*</span>
                    </label>
                    {mode === "login" && (
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg(null);
                          setNoticeMsg(
                            "Demo account: customer@oncenepal.com / password123"
                          );
                        }}
                        className="text-xs text-ink underline decoration-line underline-offset-4 hover:decoration-brand cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>

                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-10 w-full rounded-[2px] border border-line-strong bg-surface pl-3 pr-10 text-sm text-ink placeholder:text-ink-muted focus:border-ink focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeSlash size={16} />
                      ) : (
                        <Eye size={16} />
                      )}
                    </button>
                  </div>
                </div>

                {errorMsg && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    {errorMsg}
                  </p>
                )}

                {noticeMsg && (
                  <p
                    role="status"
                    className="text-xs text-ink-secondary bg-band border border-line rounded-[2px] px-3 py-2"
                  >
                    {noticeMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="studio-btn-primary min-h-[42px] w-full text-sm font-medium disabled:opacity-60"
                >
                  {submitting
                    ? mode === "login"
                      ? "Signing in..."
                      : "Creating account..."
                    : mode === "login"
                      ? "Sign in"
                      : "Create account"}
                </button>
              </form>
            </div>

            <p className="text-center text-xs text-ink-muted">
              By continuing, you agree to our{" "}
              <Link href="/explore" className="studio-link text-xs">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/explore" className="studio-link text-xs">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
