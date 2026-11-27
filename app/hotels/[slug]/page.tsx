import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HOTELS, getHotelBySlug } from "@/lib/data/hotels";
import { HotelDetailClient } from "@/components/hotels/HotelDetailClient";

export function generateStaticParams() {
  return HOTELS.map((hotel) => ({ slug: hotel.slug }));
}

async function HotelDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const hotel = getHotelBySlug(slug);
  if (!hotel) {
    notFound();
  }
  return <HotelDetailClient hotel={hotel} />;
}

function HotelDetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
      <div className="h-8 w-72 rounded-lg bg-elevated" />
      <div className="h-80 rounded-xl bg-elevated" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 h-80 rounded-xl bg-elevated" />
        <div className="lg:col-span-5 h-80 rounded-xl bg-elevated" />
      </div>
    </div>
  );
}

export default function HotelDetailPage({
  params,
}: PageProps<"/hotels/[slug]">) {
  return (
    <Suspense fallback={<HotelDetailSkeleton />}>
      <HotelDetailLoader params={params} />
    </Suspense>
  );
}
