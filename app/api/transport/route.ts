import type { NextRequest } from "next/server";
import type { CityId, TransportPayload } from "@/types";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { searchTransportInDb } from "@/lib/server/search";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");
    const amenitiesRaw = sp.get("amenities");

    const payload = searchTransportInDb(db, {
      origin: (sp.get("origin") ?? "pokhara") as CityId,
      destination: (sp.get("destination") ?? "kathmandu") as CityId,
      date: sp.get("date") ?? "2026-12-05",
      shift: sp.get("shift") ?? "all",
      layout: sp.get("layout") ?? "all",
      sortBy: sp.get("sortBy") ?? "price",
      q: sp.get("q") ?? "",
      minPrice: minPriceRaw ? Number(minPriceRaw) : null,
      maxPrice: maxPriceRaw ? Number(maxPriceRaw) : null,
      amenities: amenitiesRaw
        ? amenitiesRaw.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
    });

    return ok<TransportPayload>(payload);
  });
}
