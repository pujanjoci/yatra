import type { Metadata } from "next";
import { Suspense } from "react";
import { HotelsClient } from "@/components/hotels/HotelsClient";
import { DirectoryViewSkeleton } from "@/components/ui/skeletons";

export const metadata: Metadata = {
  title: "Hotels in Kathmandu, Pokhara & Nepal",
  description:
    "Browse hotels, heritage inns, lakeside resorts, and wildlife lodges across Kathmandu, Pokhara, Chitwan, Lumbini, Nagarkot, and Mustang.",
  alternates: {
    canonical: "/hotels",
  },
};

export default function HotelsPage() {
  return (
    <Suspense fallback={<DirectoryViewSkeleton />}>
      <HotelsClient />
    </Suspense>
  );
}
