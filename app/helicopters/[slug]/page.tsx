import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/server/db";
import { SITE_CONFIG } from "@/lib/config/site";
import { HelicopterDetailClient } from "@/components/helicopters/HelicopterDetailClient";
import { DetailPageSkeleton } from "@/components/ui/skeletons";

export async function generateStaticParams() {
  const db = await readDb();
  return db.helicopters.map((tour) => ({ slug: tour.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const db = await readDb();
  const tour = db.helicopters.find((t) => t.slug === slug);
  if (!tour) {
    return { title: "Charter not found" };
  }

  return {
    title: `${tour.title} Helicopter Charter`,
    description: tour.shortSummary,
    alternates: {
      canonical: `/helicopters/${tour.slug}`,
    },
    openGraph: {
      title: `${tour.title} | ${SITE_CONFIG.name}`,
      description: tour.shortSummary,
      url: `${SITE_CONFIG.url}/helicopters/${tour.slug}`,
      images: [{ url: tour.image, alt: tour.title }],
    },
  };
}

async function HelicopterDetailLoader({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const db = await readDb();
  const tour = db.helicopters.find((t) => t.slug === slug);
  if (!tour) {
    notFound();
  }

  return <HelicopterDetailClient tour={tour} />;
}

export default function HelicopterDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailPageSkeleton />}>
      <HelicopterDetailLoader params={params} />
    </Suspense>
  );
}
