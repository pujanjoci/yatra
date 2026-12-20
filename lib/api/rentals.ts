import type { PaginationMeta, RentalQueryParams, VehicleRental } from "@/types";
import { apiFetchWithMeta, buildQueryString } from "./client";

export async function fetchRentals(
  params: RentalQueryParams = {},
  signal?: AbortSignal
): Promise<{ items: VehicleRental[]; pagination?: PaginationMeta }> {
  const qs = buildQueryString({
    city: params.city,
    mode: params.mode,
    category: params.category,
    maxRate: params.maxRate,
    q: params.q,
    slug: params.slug,
    page: params.page,
    pageSize: params.pageSize,
  });
  const { data, meta } = await apiFetchWithMeta<VehicleRental[]>(
    `/rentals${qs}`,
    { signal }
  );
  return { items: data, pagination: meta.pagination };
}
