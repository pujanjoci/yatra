import React, { Suspense } from "react";
import type { Metadata } from "next";
import { HelicoptersClient } from "@/components/helicopters/HelicoptersClient";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";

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
    <Suspense fallback={<DirectoryViewSkeleton />}>
      <HelicoptersClient />
    </Suspense>
  );
}
