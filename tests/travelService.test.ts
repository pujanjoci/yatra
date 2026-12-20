import { describe, expect, it } from "vitest";
import {
  buildSeatMapForSchedule,
  calculateRoadDistanceKm,
  estimateLocalTransit,
  formatDuration,
  formatNpr,
  sortItineraryItemsByProximity,
} from "@/lib/services/travelService";
import { BUS_SCHEDULES } from "@/lib/data/transport";
import type { ItineraryItem } from "@/types";

describe("travelService", () => {
  it("builds a 27-seat 2x1 map and marks booked seats", () => {
    const vipBus = BUS_SCHEDULES.find((b) => b.layoutType === "2x1");
    expect(vipBus).toBeDefined();
    if (!vipBus) return;

    const seats = buildSeatMapForSchedule(vipBus);
    expect(seats).toHaveLength(27);
    const booked = seats.filter((s) => s.isBooked).map((s) => s.id);
    expect(booked.sort()).toEqual([...vipBus.bookedSeatIds].sort());
  });

  it("calculates positive road distance with 1.32x winding factor", () => {
    const dist = calculateRoadDistanceKm(
      { lat: 27.7172, lng: 85.324 },
      { lat: 27.7152, lng: 85.362 }
    );
    expect(dist).toBeGreaterThan(3);
    expect(dist).toBeLessThan(10);
  });

  it("sorts itinerary items by nearest-neighbor proximity and assigns sequential times", () => {
    const anchor = { lat: 27.715, lng: 85.312 };
    const items: ItineraryItem[] = [
      {
        id: "far",
        title: "Bhaktapur",
        neighborhood: "Bhaktapur",
        category: "Historical places",
        startTime: "14:00",
        durationMinutes: 90,
        estimatedCostNpr: 500,
        notes: "",
        coordinates: { lat: 27.671, lng: 85.429 },
      },
      {
        id: "near",
        title: "Kathmandu Durbar Square",
        neighborhood: "Basantapur",
        category: "Historical places",
        startTime: "16:00",
        durationMinutes: 60,
        estimatedCostNpr: 1000,
        notes: "",
        coordinates: { lat: 27.704, lng: 85.307 },
      },
    ];

    const sorted = sortItineraryItemsByProximity(items, anchor);
    expect(sorted.map((i) => i.id)).toEqual(["near", "far"]);
    expect(sorted[0].startTime).toBe("09:00");
    expect(sorted[1].startTime).toBe("10:35");
  });

  it("estimates local transit options including ride-share for Kathmandu", () => {
    const options = estimateLocalTransit(
      "kathmandu",
      { lat: 27.7172, lng: 85.324 },
      { lat: 27.704, lng: 85.307 },
      "Kathmandu"
    );
    expect(options.some((o) => o.mode === "ride-share-bike")).toBe(true);
    expect(options.some((o) => o.mode === "metered-taxi")).toBe(true);
    expect(options.some((o) => o.mode === "walking")).toBe(true);
  });

  it("formats durations and NPR currency", () => {
    expect(formatDuration(45)).toBe("45m");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(135)).toBe("2h 15m");
    expect(formatNpr(145000)).toBe("NPR 1,45,000");
  });
});
