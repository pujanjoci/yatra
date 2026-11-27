import type { Metadata } from "next";
import { Suspense } from "react";
import { HotelsClient } from "@/components/hotels/HotelsClient";

export const metadata: Metadata = {
  title: "Hotels in Kathmandu, Pokhara & Nepal",
  description:
    "Browse hotels, heritage inns, lakeside resorts, and wildlife lodges across Kathmandu, Pokhara, Chitwan, Lumbini, Nagarkot, and Mustang.",
  alternates: {
    canonical: "/hotels",
  },
};

function HotelsSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
      <div className="h-8 w-56 rounded-lg bg-elevated" />
      <div className="h-20 rounded-xl bg-elevated" />
      <div className="space-y-4">
        <div className="h-48 rounded-xl bg-elevated" />
        <div className="h-48 rounded-xl bg-elevated" />
      </div>
    </div>
  );
}

export default function HotelsPage() {
  return (
    <Suspense fallback={<HotelsSkeleton />}>
      <HotelsClient />
    </Suspense>
  );
}
