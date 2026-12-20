import type { NextRequest } from "next/server";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { searchHelicoptersInDb } from "@/lib/server/search";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const maxPriceRaw = sp.get("maxPrice");

    const { items, pagination } = searchHelicoptersInDb(db, {
      hub: sp.get("hub") ?? "all",
      charterMode:
        sp.get("charterMode") === "private" ? "private" : "sharing",
      maxPrice: maxPriceRaw ? Number(maxPriceRaw) : null,
      q: sp.get("q") ?? "",
      page: Number(sp.get("page") ?? "1") || 1,
      pageSize: Number(sp.get("pageSize") ?? "8") || 8,
    });

    return ok(items, { pagination });
  });
}
