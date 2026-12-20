import type { NextRequest } from "next/server";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const hub = sp.get("hub") ?? "all";
    const charterMode = sp.get("charterMode") === "private" ? "private" : "sharing";
    const maxPriceRaw = sp.get("maxPrice");
    const maxPrice = maxPriceRaw ? Number(maxPriceRaw) : null;
    const q = (sp.get("q") ?? "").trim().toLowerCase();
    const page = Math.max(1, Number(sp.get("page") ?? "1") || 1);
    const pageSize = Math.max(1, Math.min(50, Number(sp.get("pageSize") ?? "8") || 8));

    const filtered = db.helicopters
      .filter((t) => (hub === "all" ? true : t.departureCity === hub))
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.regionLabel.toLowerCase().includes(q) ||
          t.routeStops.some((s) => s.toLowerCase().includes(q))
        );
      })
      .filter((t) => {
        if (maxPrice === null || Number.isNaN(maxPrice)) return true;
        const price =
          charterMode === "private"
            ? t.privateCharterPriceNpr
            : t.seatSharingPriceNpr;
        return price <= maxPrice;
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
