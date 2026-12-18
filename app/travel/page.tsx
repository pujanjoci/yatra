import type { Metadata } from "next";
import { Suspense } from "react";
import { TravelBookingClient } from "@/components/travel/TravelBookingClient";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";

export const metadata: Metadata = {
  title: "Buses & Flights in Nepal",
  description:
    "Search and compare intercity tourist buses and domestic flights between Kathmandu, Pokhara, Chitwan, Lumbini, and Mustang.",
  alternates: {
    canonical: "/travel",
  },
};

export default function TravelPage() {
  return (
    <Suspense fallback={<DirectoryViewSkeleton />}>
      <TravelBookingClient />
    </Suspense>
  );
}
