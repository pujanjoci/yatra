import type {
  Booking,
  BookingCreateResult,
  CreateBookingInput,
} from "@/types";
import { apiFetch } from "./client";

export async function fetchBookings(signal?: AbortSignal): Promise<Booking[]> {
  return apiFetch<Booking[]>("/bookings", { signal });
}

export async function createBookingApi(
  input: CreateBookingInput
): Promise<BookingCreateResult> {
  return apiFetch<BookingCreateResult>("/bookings", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function cancelBookingApi(bookingId: string): Promise<Booking> {
  return apiFetch<Booking>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    {
      method: "POST",
    }
  );
}
