import type { NextRequest } from "next/server";
import type { DirectoryVertical } from "@/types";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { searchAllListingsInDb } from "@/lib/server/search";

function parseVertical(val: string | null): DirectoryVertical {
  if (
    val === "buses" ||
    val === "helicopters" ||
    val === "hotels" ||
    val === "rentals"
  ) {
    return val;
  }
  return "all";
}

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const minPriceRaw = sp.get("minPrice");
    const maxPriceRaw = sp.get("maxPrice");
    const amenitiesRaw = sp.get("amenities");
    const driveModeRaw = sp.get("driveMode");

    const { items, pagination } = searchAllListingsInDb(db, {
      vertical: parseVertical(sp.get("vertical")),
      q: sp.get("q") ?? "",
      city: sp.get("city") ?? "",
      minPrice: minPriceRaw ? Number(minPriceRaw) : null,
      maxPrice: maxPriceRaw ? Number(maxPriceRaw) : null,
      origin: sp.get("origin") ?? "",
      destination: sp.get("destination") ?? "",
      amenities: amenitiesRaw
        ? amenitiesRaw.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      minStars: Number(sp.get("minStars") ?? "0") || 0,
      driveMode:
        driveModeRaw === "chauffeured" || driveModeRaw === "self-drive"
          ? driveModeRaw
          : "all",
      page: Number(sp.get("page") ?? "1") || 1,
      pageSize: Number(sp.get("pageSize") ?? "12") || 12,
    });

    return ok(items, { pagination });
  });
}
