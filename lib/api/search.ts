import type {
  DirectoryItem,
  ListingsQueryParams,
  PaginationMeta,
  SearchAllResult,
} from "@/types";
import { apiFetch, apiFetchWithMeta, buildQueryString } from "./client";

export async function fetchListings(
  params: ListingsQueryParams = {},
  signal?: AbortSignal
): Promise<{ items: DirectoryItem[]; pagination?: PaginationMeta }> {
  const qs = buildQueryString({
    vertical: params.vertical,
    q: params.q,
    city: params.city,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    origin: params.origin,
    destination: params.destination,
    amenities: params.amenities,
    minStars: params.minStars,
    driveMode: params.driveMode,
    page: params.page,
    pageSize: params.pageSize,
  });
  const { data, meta } = await apiFetchWithMeta<DirectoryItem[]>(
    `/listings${qs}`,
    { signal }
  );
  return { items: data, pagination: meta.pagination };
}

export async function fetchUnifiedSearch(
  q: string,
  signal?: AbortSignal
): Promise<SearchAllResult> {
  const qs = buildQueryString({ q });
  return apiFetch<SearchAllResult>(`/search${qs}`, { signal });
}
