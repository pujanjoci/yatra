import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDbCacheForTests, mutateDb, resetDb } from "@/lib/server/db";

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () => undefined,
  }),
}));

import { GET as availabilityGet } from "@/app/api/seats/availability/route";
import { POST as holdPost } from "@/app/api/seats/holds/route";
import { DELETE as holdDelete } from "@/app/api/seats/holds/[id]/route";
import { POST as bookingsPost } from "@/app/api/bookings/route";

let tempDbPath = "";

describe("API Seat Availability & Holds", () => {
  beforeAll(async () => {
    tempDbPath = path.join(
      os.tmpdir(),
      `oncenepal-seats-test-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
    );
    process.env.FAKE_DB_PATH = tempDbPath;
    process.env.FAKE_API_LATENCY_MS = "0";
    clearDbCacheForTests();
    await resetDb();
  });

  beforeEach(async () => {
    clearDbCacheForTests();
    await resetDb();
  });

  afterAll(async () => {
    delete process.env.FAKE_DB_PATH;
    clearDbCacheForTests();
    await fs.unlink(tempDbPath).catch(() => undefined);
  });

  it("holds bus seats (201), blocks second tab with 409, and frees on release", async () => {
    // Hold seat B1 from tab-1
    const holdRes1 = await holdPost(
      new NextRequest("http://localhost:3000/api/seats/holds", {
        method: "POST",
        body: JSON.stringify({
          type: "bus",
          resourceId: "bus-pkr-ktm-01",
          travelDate: "2026-12-05",
          seatIds: ["B1"],
          holderId: "tab-1",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(holdRes1.status).toBe(201);
    const holdBody = await holdRes1.json();
    const holdId = holdBody.data.hold.id as string;

    // Second tab (tab-2) tries to hold B1 -> 409
    const holdRes2 = await holdPost(
      new NextRequest("http://localhost:3000/api/seats/holds", {
        method: "POST",
        body: JSON.stringify({
          type: "bus",
          resourceId: "bus-pkr-ktm-01",
          travelDate: "2026-12-05",
          seatIds: ["B1"],
          holderId: "tab-2",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(holdRes2.status).toBe(409);

    // Availability for tab-2 sees B1 held
    const availRes = await availabilityGet(
      new NextRequest(
        "http://localhost:3000/api/seats/availability?type=bus&resourceId=bus-pkr-ktm-01&date=2026-12-05&holderId=tab-2"
      )
    );
    expect(availRes.status).toBe(200);
    const availBody = await availRes.json();
    expect(availBody.data.heldSeatIds).toContain("B1");

    // Release hold from tab-1
    const delRes = await holdDelete(
      new NextRequest(
        `http://localhost:3000/api/seats/holds/${holdId}?holderId=tab-1`,
        { method: "DELETE" }
      ),
      { params: Promise.resolve({ id: holdId }) }
    );
    expect(delRes.status).toBe(200);

    // Now tab-2 can hold B1
    const holdRes2Retry = await holdPost(
      new NextRequest("http://localhost:3000/api/seats/holds", {
        method: "POST",
        body: JSON.stringify({
          type: "bus",
          resourceId: "bus-pkr-ktm-01",
          travelDate: "2026-12-05",
          seatIds: ["B1"],
          holderId: "tab-2",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(holdRes2Retry.status).toBe(201);
  });

  it("prevents two tabs from booking the same bus seat (second gets 409)", async () => {
    const book1 = await bookingsPost(
      new NextRequest("http://localhost:3000/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          type: "bus",
          scheduleId: "bus-pkr-ktm-01",
          travelDate: "2026-12-05",
          selectedSeatIds: ["C2"],
          holderId: "tab-a",
          primaryPassenger: {
            fullName: "Traveler One",
            age: 28,
            phone: "9800000001",
            email: "one@example.com",
          },
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(book1.status).toBe(201);

    const book2 = await bookingsPost(
      new NextRequest("http://localhost:3000/api/bookings", {
        method: "POST",
        body: JSON.stringify({
          type: "bus",
          scheduleId: "bus-pkr-ktm-01",
          travelDate: "2026-12-05",
          selectedSeatIds: ["C2"],
          holderId: "tab-b",
          primaryPassenger: {
            fullName: "Traveler Two",
            age: 30,
            phone: "9800000002",
            email: "two@example.com",
          },
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(book2.status).toBe(409);
  });

  it("automatically expires holds older than 10 minutes", async () => {
    await mutateDb((db) => {
      db.seatHolds.push({
        id: "hold-expired",
        type: "bus",
        resourceId: "bus-pkr-ktm-01",
        travelDate: "2026-12-05",
        seatIds: ["D1"],
        seatCount: 1,
        holderId: "old-tab",
        userId: null,
        createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
        expiresAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      });
    });

    const holdFresh = await holdPost(
      new NextRequest("http://localhost:3000/api/seats/holds", {
        method: "POST",
        body: JSON.stringify({
          type: "bus",
          resourceId: "bus-pkr-ktm-01",
          travelDate: "2026-12-05",
          seatIds: ["D1"],
          holderId: "new-tab",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(holdFresh.status).toBe(201);
  });
});
