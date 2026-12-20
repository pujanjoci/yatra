import type { CityId, TransportPayload } from "@/types";
import { apiFetch, buildQueryString } from "./client";

export interface TransportQueryParams {
  mode?: "bus" | "flight" | "all";
  origin: CityId;
  destination: CityId;
  date?: string;
  shift?: "all" | "Morning" | "Night";
  layout?: "all" | "2x1" | "2x2";
  sortBy?: "price" | "departure" | "rating";
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  amenities?: string[];
  page?: number;
  pageSize?: number;
}

export async function fetchTransport(
  params: TransportQueryParams,
  signal?: AbortSignal
): Promise<TransportPayload> {
  const qs = buildQueryString({
    mode: params.mode,
    origin: params.origin,
    destination: params.destination,
    date: params.date,
    shift: params.shift,
    layout: params.layout,
    sortBy: params.sortBy,
    q: params.q,
    minPrice: params.minPrice,
    maxPrice: params.maxPrice,
    amenities: params.amenities,
    page: params.page,
    pageSize: params.pageSize,
  });
  return apiFetch<TransportPayload>(`/transport${qs}`, { signal });
}
