import React, { Suspense } from "react";
import type { Metadata } from "next";
import { RentalsClient } from "@/components/rentals/RentalsClient";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";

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
    <Suspense fallback={<DirectoryViewSkeleton />}>
      <RentalsClient />
    </Suspense>
  );
}
