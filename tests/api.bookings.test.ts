import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDbCacheForTests, resetDb } from "@/lib/server/db";
import { SESSION_COOKIE_NAME } from "@/lib/server/auth";

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
  }),
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { GET as bookingsGet, POST as bookingsPost } from "@/app/api/bookings/route";
import { POST as cancelBookingPost } from "@/app/api/bookings/[id]/cancel/route";
import { GET as tripsGet } from "@/app/api/trips/route";

let tempDbPath = "";

function extractSessionCookie(res: Response): void {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return;
  const match = setCookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  if (match && match[1]) {
    cookieJar.set(SESSION_COOKIE_NAME, match[1]);
  }
}

describe("API Bookings & Persistence", () => {
  beforeAll(async () => {
    tempDbPath = path.join(
      os.tmpdir(),
      `oncenepal-bookings-test-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
    );
    process.env.FAKE_DB_PATH = tempDbPath;
    process.env.FAKE_API_LATENCY_MS = "0";
    clearDbCacheForTests();
    await resetDb();
  });

  beforeEach(async () => {
    cookieJar.clear();
    clearDbCacheForTests();
    await resetDb();

    const loginRes = await loginPost(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "customer@yatra.np",
          password: "password123",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    extractSessionCookie(loginRes);
  });

  afterAll(async () => {
    delete process.env.FAKE_DB_PATH;
    clearDbCacheForTests();
    await fs.unlink(tempDbPath).catch(() => undefined);
  });

  it("creates hotel, helicopter, and rental bookings, syncs to trips, survives restart, and cancels cleanly", async () => {
    // 1. Hotel booking
    const hotelRes = await bookingsPost(
      new NextRequest("http://localhost:3000/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          type: "hotel",
          hotelId: "htl-grand-ktm",
          checkInDate: "2026-12-05",
          checkOutDate: "2026-12-08",
          guests: 2,
          guestName: "Aarav Adhikari",
          guestEmail: "customer@yatra.np",
          guestPhone: "+977 9841293840",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(hotelRes.status).toBe(201);
    const hotelData = await hotelRes.json();
    const bookingId = hotelData.data.booking.id as string;
    expect(hotelData.data.booking.status).toBe("confirmed");
    expect(hotelData.data.trip).not.toBeNull();

    // 2. Helicopter booking
    const heliRes = await bookingsPost(
      new NextRequest("http://localhost:3000/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          type: "helicopter",
          tourId: "heli-everest-flyover",
          flightDate: "2026-12-06",
          charterMode: "sharing",
          passengers: 2,
          contactName: "Aarav Adhikari",
          contactEmail: "customer@yatra.np",
          contactPhone: "+977 9841293840",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(heliRes.status).toBe(201);

    // 3. Rental booking
    const rentalRes = await bookingsPost(
      new NextRequest("http://localhost:3000/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          type: "rental",
          vehicleId: "veh-prado-4x4",
          city: "pokhara",
          driveMode: "chauffeured",
          pickupDate: "2026-12-07",
          returnDate: "2026-12-09",
          renterName: "Aarav Adhikari",
          renterEmail: "customer@yatra.np",
          renterPhone: "+977 9841293840",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(rentalRes.status).toBe(201);

    // Simulate server restart by clearing in-memory cache
    clearDbCacheForTests();

    const listRes = await bookingsGet();
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.data).toHaveLength(3);

    const tripsRes = await tripsGet();
    expect(tripsRes.status).toBe(200);
    const tripsBody = await tripsRes.json();
    expect(tripsBody.data.length).toBeGreaterThanOrEqual(1);

    // Cancel hotel booking
    const cancelRes = await cancelBookingPost(
      new NextRequest(`http://localhost:3000/api/bookings/${bookingId}/cancel`, {
        method: "POST",
      }),
      { params: Promise.resolve({ id: bookingId }) }
    );
    expect(cancelRes.status).toBe(200);
    const cancelBody = await cancelRes.json();
    expect(cancelBody.data.status).toBe("cancelled");
  });

  it("returns 422 when required booking fields are missing", async () => {
    const badRes = await bookingsPost(
      new NextRequest("http://localhost:3000/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          type: "hotel",
          hotelId: "htl-grand-ktm",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(badRes.status).toBe(422);
  });
});
