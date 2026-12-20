import type {
  AdminOverviewPayload,
  Booking,
  SafeUser,
  VendorListing,
} from "@/types";
import { apiFetch } from "./client";

export async function fetchAdminOverview(
  signal?: AbortSignal
): Promise<AdminOverviewPayload> {
  return apiFetch<AdminOverviewPayload>("/admin/overview", { signal });
}

export async function fetchAdminBookings(
  signal?: AbortSignal
): Promise<Booking[]> {
  return apiFetch<Booking[]>("/admin/bookings", { signal });
}

export async function toggleAdminUserStatusApi(
  userId: string,
  status: "active" | "suspended"
): Promise<SafeUser> {
  return apiFetch<SafeUser>(`/admin/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

export async function updateAdminListingStatusApi(
  listingId: string,
  status: VendorListing["status"]
): Promise<VendorListing> {
  return apiFetch<VendorListing>(
    `/admin/listings/${encodeURIComponent(listingId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }
  );
}

export async function deleteAdminListingApi(
  listingId: string
): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(
    `/admin/listings/${encodeURIComponent(listingId)}`,
    {
      method: "DELETE",
    }
  );
}

export async function resetAdminDbApi(): Promise<AdminOverviewPayload> {
  return apiFetch<AdminOverviewPayload>("/admin/reset", {
    method: "POST",
  });
}
