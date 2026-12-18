import type { Metadata } from "next";
import { Suspense } from "react";
import { ExploreClient } from "@/components/explore/ExploreClient";
import { ExploreGridSkeleton } from "@/components/ui/skeletons";

export const metadata: Metadata = {
  title: "Explore Places & Attractions in Nepal",
  description:
    "Discover landmarks, historical squares, temples, trails, markets, and restaurants across Kathmandu, Pokhara, Chitwan, Lumbini, Nagarkot, and Mustang.",
  alternates: {
    canonical: "/explore",
  },
};

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreGridSkeleton />}>
      <ExploreClient />
    </Suspense>
  );
}
