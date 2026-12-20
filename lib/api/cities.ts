import type { CitiesPayload, CityId, CityInfo } from "@/types";
import { apiFetch } from "./client";
import { getCachedQueryData, useApiQuery } from "./useApiQuery";

const CITIES_CACHE_KEY = "cities";

export async function fetchCities(signal?: AbortSignal): Promise<CitiesPayload> {
  return apiFetch<CitiesPayload>("/cities", { signal });
}

export function useCities() {
  return useApiQuery<CitiesPayload>(
    CITIES_CACHE_KEY,
    (signal) => fetchCities(signal),
    { cacheKey: CITIES_CACHE_KEY, keepPreviousData: true }
  );
}

export function getCityName(
  cities: Record<CityId, CityInfo> | undefined,
  cityId: CityId
): string {
  return (
    cities?.[cityId]?.name ??
    cityId.charAt(0).toUpperCase() + cityId.slice(1)
  );
}

export function getCachedCities(): CitiesPayload | undefined {
  return getCachedQueryData<CitiesPayload>(CITIES_CACHE_KEY);
}
