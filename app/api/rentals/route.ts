import type { NextRequest } from "next/server";
import type { CityId, RentalDriveMode, VehicleCategory } from "@/types";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const city = (sp.get("city") ?? "all") as CityId | "all";
    const mode = (sp.get("mode") ?? "all") as "all" | RentalDriveMode;
    const category = (sp.get("category") ?? "all") as "all" | VehicleCategory;
    const slug = sp.get("slug");
    const maxRateRaw = sp.get("maxRate");
    const maxRate = maxRateRaw ? Number(maxRateRaw) : null;
    const q = (sp.get("q") ?? "").trim().toLowerCase();
    const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
    const pageSize = Math.max(1, Math.min(50, Number(sp.get("pageSize") ?? "6") || 6));

    const filtered = db.rentals
      .filter((v) => (slug ? v.slug === slug : true))
      .filter((v) => (city === "all" ? true : v.availableCities.includes(city)))
      .filter((v) => (mode === "all" ? true : v.supportedModes.includes(mode)))
      .filter((v) => (category === "all" ? true : v.category === category))
      .filter((v) => {
        if (!q) return true;
        return (
          v.name.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.idealFor.toLowerCase().includes(q)
        );
      })
      .filter((v) => {
        if (maxRate === null || Number.isNaN(maxRate)) return true;
        return v.dailyRateNpr <= maxRate;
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
