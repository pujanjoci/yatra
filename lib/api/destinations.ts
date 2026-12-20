import type { CityId, DestinationsPayload, PlaceCategory } from "@/types";
import { apiFetch, buildQueryString } from "./client";

export interface DestinationQueryParams {
  city?: CityId | "all";
  category?: "all" | PlaceCategory;
  time?: "all" | "Morning" | "Afternoon" | "Evening";
  budgetOnly?: boolean;
  q?: string;
}

export async function fetchDestinations(
  params: DestinationQueryParams = {},
  signal?: AbortSignal
): Promise<DestinationsPayload> {
  const qs = buildQueryString({
    city: params.city,
    category: params.category,
    time: params.time,
    budgetOnly: params.budgetOnly ? "true" : undefined,
    q: params.q,
  });
  return apiFetch<DestinationsPayload>(`/destinations${qs}`, { signal });
}
