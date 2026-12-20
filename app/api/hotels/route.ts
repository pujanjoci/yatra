import type { NextRequest } from "next/server";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const city = sp.get("city") ?? "all";
    const starsParam = sp.get("stars") ?? "all";
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");
    const q = (sp.get("q") ?? "").trim().toLowerCase();
    const amenitiesRaw = sp.get("amenities");
    const selectedAmenities = amenitiesRaw
      ? amenitiesRaw.split(",").map((s) => s.trim()).filter(Boolean)
      : [];
    const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
    const pageSize = Math.max(1, Math.min(50, Number(sp.get("pageSize") ?? "12") || 12));

    const minPrice = minPriceRaw ? Number(minPriceRaw) : 0;
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : Number.POSITIVE_INFINITY;
    const stars = starsParam === "all" ? null : Number(starsParam);

    const filtered = db.hotels
      .filter((h) => (city === "all" ? true : h.city === city))
      .filter((h) => (stars && !Number.isNaN(stars) ? h.starCategory === stars : true))
      .filter(
        (h) =>
          h.startingPriceNpr >= (Number.isNaN(minPrice) ? 0 : minPrice) &&
          h.startingPriceNpr <= (Number.isNaN(maxPrice) ? Number.POSITIVE_INFINITY : maxPrice)
      )
      .filter((h) => {
        if (!q) return true;
        return (
          h.name.toLowerCase().includes(q) ||
          h.neighborhood.toLowerCase().includes(q) ||
          h.amenities.some((a) => a.toLowerCase().includes(q))
        );
      })
      .filter((h) => {
        if (selectedAmenities.length === 0) return true;
        const joined = h.amenities.join(" ").toLowerCase();
        return selectedAmenities.every((am) => joined.includes(am.toLowerCase()));
      });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, totalPages);
    const items = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

    return ok(items, {
      pagination: {
        page: safePage,
        pageSize,
        total,
        totalPages,
      },
    });
  });
}
