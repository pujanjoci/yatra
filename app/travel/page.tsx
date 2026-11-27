import type { Metadata } from "next";
import { Suspense } from "react";
import { TravelBookingClient } from "@/components/travel/TravelBookingClient";

export const metadata: Metadata = {
  title: "Buses & Flights in Nepal",
  description:
    "Search and compare intercity tourist buses and domestic flights between Kathmandu, Pokhara, Chitwan, Lumbini, and Mustang.",
  alternates: {
    canonical: "/travel",
  },
};

function TravelPageSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
      <div className="h-8 w-64 rounded-lg bg-elevated" />
      <div className="h-20 rounded-xl bg-elevated" />
      <div className="h-64 rounded-xl bg-elevated" />
    </div>
  );
}

export default function TravelPage() {
  return (
    <Suspense fallback={<TravelPageSkeleton />}>
      <TravelBookingClient />
    </Suspense>
  );
}
