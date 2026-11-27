import { Suspense } from "react";
import { ExploreClient } from "@/components/explore/ExploreClient";

function ExploreSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
      <div className="h-8 w-40 rounded-lg bg-elevated" />
      <div className="h-11 rounded-lg bg-elevated" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="h-64 rounded-xl bg-elevated" />
        <div className="h-64 rounded-xl bg-elevated" />
        <div className="h-64 rounded-xl bg-elevated" />
      </div>
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<ExploreSkeleton />}>
      <ExploreClient />
    </Suspense>
  );
}
