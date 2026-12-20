import type { CityId, ItineraryItem, Trip } from "@/types";
import { apiFetch } from "./client";

export async function fetchTrips(signal?: AbortSignal): Promise<Trip[]> {
  return apiFetch<Trip[]>("/trips", { signal });
}

export async function createTripApi(input: {
  title?: string;
  origin: CityId;
  destination: CityId;
  startDate: string;
  endDate: string;
  travelers: number;
}): Promise<Trip> {
  return apiFetch<Trip>("/trips", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateTripApi(
  tripId: string,
  patch: Partial<Trip>
): Promise<Trip> {
  return apiFetch<Trip>(`/trips/${encodeURIComponent(tripId)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function deleteTripApi(tripId: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(`/trips/${encodeURIComponent(tripId)}`, {
    method: "DELETE",
  });
}

export async function clearTripsApi(): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>("/trips", {
    method: "DELETE",
  });
}

export async function mergeGuestTripsApi(trips: Trip[]): Promise<Trip[]> {
  return apiFetch<Trip[]>("/trips/merge", {
    method: "POST",
    body: JSON.stringify({ trips }),
  });
}

export async function addTripItemApi(
  tripId: string,
  dayNumber: number,
  item: ItineraryItem
): Promise<Trip> {
  return apiFetch<Trip>(`/trips/${encodeURIComponent(tripId)}/items`, {
    method: "POST",
    body: JSON.stringify({ dayNumber, item }),
  });
}

export async function updateTripItemApi(
  tripId: string,
  itemId: string,
  dayNumber: number,
  patch: Partial<ItineraryItem>
): Promise<Trip> {
  return apiFetch<Trip>(
    `/trips/${encodeURIComponent(tripId)}/items/${encodeURIComponent(itemId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ dayNumber, patch }),
    }
  );
}

export async function deleteTripItemApi(
  tripId: string,
  itemId: string,
  dayNumber: number
): Promise<Trip> {
  return apiFetch<Trip>(
    `/trips/${encodeURIComponent(tripId)}/items/${encodeURIComponent(itemId)}?dayNumber=${dayNumber}`,
    {
      method: "DELETE",
    }
  );
}
