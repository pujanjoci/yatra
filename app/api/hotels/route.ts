import type { NextRequest } from "next/server";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { searchHotelsInDb } from "@/lib/server/search";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");
    const amenitiesRaw = sp.get("amenities");

    const { items, pagination } = searchHotelsInDb(db, {
      city: sp.get("city") ?? "all",
      stars: sp.get("stars") ?? "all",
      minPrice: minPriceRaw ? Number(minPriceRaw) : null,
      maxPrice: maxPriceRaw ? Number(maxPriceRaw) : null,
      q: sp.get("q") ?? "",
      amenities: amenitiesRaw
        ? amenitiesRaw.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      page: Number(sp.get("page") ?? "1") || 1,
      pageSize: Number(sp.get("pageSize") ?? "12") || 12,
    });

    return ok(items, { pagination });
  });
}
