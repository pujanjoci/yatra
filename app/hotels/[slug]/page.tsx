import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/server/db";
import { SITE_CONFIG } from "@/lib/config/site";
import { HotelDetailClient } from "@/components/hotels/HotelDetailClient";
import { DetailPageSkeleton } from "@/components/ui/skeletons";

export async function generateStaticParams() {
  const db = await readDb();
  return db.hotels.map((hotel) => ({ slug: hotel.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/hotels/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const db = await readDb();
  const hotel = db.hotels.find((h) => h.slug === slug);
  if (!hotel) {
    return { title: "Hotel not found" };
  }
  const cityName = db.cities[hotel.city].name;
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
  const db = await readDb();
  const hotel = db.hotels.find((h) => h.slug === slug);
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
      addressLocality: db.cities[hotel.city].name,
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

export default function HotelDetailPage({
  params,
}: PageProps<"/hotels/[slug]">) {
  return (
    <Suspense fallback={<DetailPageSkeleton />}>
      <HotelDetailLoader params={params} />
    </Suspense>
  );
}
