import type { CityId, VendorListing } from "@/types";
import { apiFetch } from "./client";

export async function fetchVendorListings(
  signal?: AbortSignal
): Promise<VendorListing[]> {
  return apiFetch<VendorListing[]>("/vendor/listings", { signal });
}

export async function createVendorListingApi(input: {
  type: VendorListing["type"];
  title: string;
  city: CityId;
  priceNpr: number;
  capacityLabel: string;
  summary: string;
}): Promise<VendorListing> {
  return apiFetch<VendorListing>("/vendor/listings", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function deleteVendorListingApi(
  listingId: string
): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(
    `/vendor/listings/${encodeURIComponent(listingId)}`,
    {
      method: "DELETE",
    }
  );
}
