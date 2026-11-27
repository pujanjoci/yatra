import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { HOTELS, getHotelBySlug } from "@/lib/data/hotels";
import { CITIES } from "@/lib/data/cities";
import { SITE_CONFIG } from "@/lib/config/site";
import { HotelDetailClient } from "@/components/hotels/HotelDetailClient";

export function generateStaticParams() {
  return HOTELS.map((hotel) => ({ slug: hotel.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/hotels/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const hotel = getHotelBySlug(slug);
  if (!hotel) {
    return { title: "Hotel not found" };
  }
  const cityName = CITIES[hotel.city].name;
  const imageUrl = hotel.heroImage.startsWith("http")
    ? hotel.heroImage
    : `${SITE_CONFIG.url}${hotel.heroImage}`;

  return {
    title: `${hotel.name} (${cityName})`,
    description: `${hotel.starCategory}-star hotel in ${hotel.neighborhood}, ${cityName}. ${hotel.shortSummary}`,
    alternates: {
      canonical: `/hotels/${hotel.slug}`,
    },
    openGraph: {
      title: `${hotel.name} | ${SITE_CONFIG.name}`,
      description: hotel.shortSummary,
      url: `${SITE_CONFIG.url}/hotels/${hotel.slug}`,
      images: [{ url: imageUrl, alt: hotel.name }],
    },
  };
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

  const hotelJsonLd = {
    "@context": "https://schema.org",
    "@type": "Hotel",
    name: hotel.name,
    description: hotel.description,
    starRating: {
      "@type": "Rating",
      ratingValue: hotel.starCategory,
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: hotel.guestRating,
      reviewCount: hotel.reviewCount,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: hotel.address,
      addressLocality: CITIES[hotel.city].name,
      addressCountry: "NP",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: hotel.coordinates.lat,
      longitude: hotel.coordinates.lng,
    },
    checkinTime: hotel.checkInTime,
    checkoutTime: hotel.checkOutTime,
    priceRange: `From NPR ${hotel.startingPriceNpr}`,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(hotelJsonLd) }}
      />
      <HotelDetailClient hotel={hotel} />
    </>
  );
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
