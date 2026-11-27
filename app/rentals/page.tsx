import React, { Suspense } from "react";
import type { Metadata } from "next";
import { RentalsClient } from "@/components/rentals/RentalsClient";

export const metadata: Metadata = {
  title: "Vehicle Rentals · 4x4 SUVs, EVs & Chauffeured Transfers",
  description:
    "Reserve chauffeured or self-drive 4x4 SUVs, electric crossovers, group vans, and touring motorcycles in Kathmandu, Pokhara, Chitwan, and Mustang.",
  alternates: {
    canonical: "/rentals",
  },
};

export default function RentalsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 text-sm text-ink-muted">
          Loading vehicle rentals...
        </div>
      }
    >
      <RentalsClient />
    </Suspense>
  );
}
