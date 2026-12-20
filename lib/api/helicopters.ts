import type {
  HelicopterDetailPayload,
  HelicopterQueryParams,
  HelicopterTour,
  PaginationMeta,
} from "@/types";
import { apiFetch, apiFetchWithMeta, buildQueryString } from "./client";

export async function fetchHelicopters(
  params: HelicopterQueryParams = {},
  signal?: AbortSignal
): Promise<{ items: HelicopterTour[]; pagination?: PaginationMeta }> {
  const qs = buildQueryString({
    hub: params.hub,
    charterMode: params.charterMode,
    maxPrice: params.maxPrice,
    q: params.q,
    page: params.page,
    pageSize: params.pageSize,
  });
  const { data, meta } = await apiFetchWithMeta<HelicopterTour[]>(
    `/helicopters${qs}`,
    { signal }
  );
  return { items: data, pagination: meta.pagination };
}

export async function fetchHelicopterById(
  idOrSlug: string,
  signal?: AbortSignal
): Promise<HelicopterDetailPayload> {
  return apiFetch<HelicopterDetailPayload>(
    `/helicopters/${encodeURIComponent(idOrSlug)}`,
    { signal }
  );
}
