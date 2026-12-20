import type {
  CreateSeatHoldInput,
  SeatAvailabilityPayload,
  SeatHoldPayload,
} from "@/types";
import { apiFetch, buildQueryString } from "./client";

export async function fetchSeatAvailability(
  params: {
    type: "bus" | "flight";
    resourceId: string;
    travelDate: string;
    holderId?: string;
  },
  signal?: AbortSignal
): Promise<SeatAvailabilityPayload> {
  const qs = buildQueryString({
    type: params.type,
    resourceId: params.resourceId,
    travelDate: params.travelDate,
    holderId: params.holderId,
  });
  return apiFetch<SeatAvailabilityPayload>(`/seats/availability${qs}`, {
    signal,
  });
}

export async function createSeatHoldApi(
  input: CreateSeatHoldInput
): Promise<SeatHoldPayload> {
  return apiFetch<SeatHoldPayload>("/seats/holds", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function releaseSeatHoldApi(
  holdId: string,
  holderId?: string
): Promise<{ released: boolean }> {
  const qs = buildQueryString({ holderId });
  return apiFetch<{ released: boolean }>(
    `/seats/holds/${encodeURIComponent(holdId)}${qs}`,
    {
      method: "DELETE",
    }
  );
}
