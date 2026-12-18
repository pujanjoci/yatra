import React, { Suspense } from "react";
import type { Metadata } from "next";
import { LoginClient } from "@/components/auth/LoginClient";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to OnceNepal as a Customer, Vendor partner, or Administrator.",
  alternates: {
    canonical: "/login",
  },
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-16 text-sm text-ink-muted text-center">
          Loading sign in...
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
