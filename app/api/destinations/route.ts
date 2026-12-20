import type { NextRequest } from "next/server";
import type { DestinationsPayload } from "@/types";
import { PLACE_CATEGORIES } from "@/lib/data/destinations";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const city = sp.get("city") ?? "all";
    const category = sp.get("category") ?? "all";
    const time = sp.get("time") ?? "all";
    const budgetOnly = sp.get("budgetOnly") === "true";
    const q = (sp.get("q") ?? "").trim().toLowerCase();

    const places = db.destinations
      .filter((p) => (city === "all" ? true : p.city === city))
      .filter((p) => (category === "all" ? true : p.category === category))
      .filter((p) =>
        time === "all"
          ? true
          : p.bestTimeOfDay === time || p.bestTimeOfDay === "Anytime"
      )
      .filter((p) => (budgetOnly ? p.estimatedCostNpr <= 500 : true))
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.neighborhood.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q)
        );
      });

    return ok<DestinationsPayload>({
      places,
      categories: PLACE_CATEGORIES,
      total: places.length,
    });
  });
}
