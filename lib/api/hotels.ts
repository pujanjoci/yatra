import type { HotelProperty, HotelQueryParams, PaginationMeta } from "@/types";
import { apiFetch, apiFetchWithMeta, buildQueryString } from "./client";

export async function fetchHotels(
  params: HotelQueryParams = {},
  signal?: AbortSignal
): Promise<{ items: HotelProperty[]; pagination?: PaginationMeta }> {
  const qs = buildQueryString({
    city: params.city,
    stars: params.stars,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    q: params.q,
    amenities: params.amenities,
    page: params.page,
    pageSize: params.pageSize,
  });
  const { data, meta } = await apiFetchWithMeta<HotelProperty[]>(
    `/hotels${qs}`,
    { signal }
  );
  return { items: data, pagination: meta.pagination };
}

export async function fetchHotelById(
  idOrSlug: string,
  signal?: AbortSignal
): Promise<HotelProperty> {
  return apiFetch<HotelProperty>(`/hotels/${encodeURIComponent(idOrSlug)}`, {
    signal,
  });
}
