import React, { Suspense } from "react";
import type { Metadata } from "next";
import { HelicoptersClient } from "@/components/helicopters/HelicoptersClient";

export const metadata: Metadata = {
  title: "Helicopter Tours & Alpine Charters",
  description:
    "Compare seat-sharing and private helicopter charters across Everest, Annapurna, Mustang, and Langtang from Kathmandu and Pokhara.",
  alternates: {
    canonical: "/helicopters",
  },
};

export default function HelicoptersPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 text-sm text-ink-muted">
          Loading helicopter charters...
        </div>
      }
    >
      <HelicoptersClient />
    </Suspense>
  );
}
