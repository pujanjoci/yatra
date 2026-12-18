import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/lib/config/site";
import { HOTELS } from "@/lib/data/hotels";
import { HELICOPTER_TOURS } from "@/lib/data/expeditions";
import { CITY_LIST } from "@/lib/data/cities";

const LAST_MODIFIED = "2026-11-27";

export default function sitemap(): MetadataRoute.Sitemap {
  const coreRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_CONFIG.url,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${SITE_CONFIG.url}/listings`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/travel`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/helicopters`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/hotels`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${SITE_CONFIG.url}/rentals`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_CONFIG.url}/explore`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ];

  const cityExploreRoutes: MetadataRoute.Sitemap = CITY_LIST.map((city) => ({
    url: `${SITE_CONFIG.url}/explore?city=${city.id}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const hotelRoutes: MetadataRoute.Sitemap = HOTELS.map((hotel) => ({
    url: `${SITE_CONFIG.url}/hotels/${hotel.slug}`,
    lastModified: LAST_MODIFIED,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const helicopterRoutes: MetadataRoute.Sitemap = HELICOPTER_TOURS.map(
    (tour) => ({
      url: `${SITE_CONFIG.url}/helicopters/${tour.slug}`,
      lastModified: LAST_MODIFIED,
      changeFrequency: "weekly",
      priority: 0.8,
    })
  );

  return [
    ...coreRoutes,
    ...cityExploreRoutes,
    ...hotelRoutes,
    ...helicopterRoutes,
  ];
}
