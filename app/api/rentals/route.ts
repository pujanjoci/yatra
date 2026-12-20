import type { NextRequest } from "next/server";
import type { CityId, RentalDriveMode, VehicleCategory } from "@/types";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { searchRentalsInDb } from "@/lib/server/search";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const maxRateRaw = sp.get("maxRate");

    const { items, pagination } = searchRentalsInDb(db, {
      city: (sp.get("city") ?? "all") as CityId | "all",
      mode: (sp.get("mode") ?? "all") as "all" | RentalDriveMode,
      category: (sp.get("category") ?? "all") as "all" | VehicleCategory,
      slug: sp.get("slug"),
      maxRate: maxRateRaw ? Number(maxRateRaw) : null,
      q: sp.get("q") ?? "",
      page: Number(sp.get("page") ?? "1") || 1,
      pageSize: Number(sp.get("pageSize") ?? "6") || 6,
    });

    return ok(items, { pagination });
  });
}
