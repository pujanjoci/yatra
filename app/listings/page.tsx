import type { Metadata } from "next";
import { Suspense } from "react";
import { AllListingsClient } from "@/components/catalog/AllListingsClient";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";

export const metadata: Metadata = {
  title: "Explore All Nepal Listings",
  description:
    "Filter across verified hotels, vehicle rentals, tourist buses, and helicopter charters in Nepal.",
  alternates: {
    canonical: "/listings",
  },
};

export default function ListingsPage() {
  return (
    <Suspense fallback={<DirectoryViewSkeleton />}>
      <AllListingsClient />
    </Suspense>
  );
}
