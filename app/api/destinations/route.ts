import type { NextRequest } from "next/server";
import type { DestinationsPayload } from "@/types";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { searchDestinationsInDb } from "@/lib/server/search";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const sp = request.nextUrl.searchParams;
    const payload = searchDestinationsInDb(db, {
      city: sp.get("city") ?? "all",
      category: sp.get("category") ?? "all",
      time: sp.get("time") ?? "all",
      budgetOnly: sp.get("budgetOnly") === "true",
      q: sp.get("q") ?? "",
    });
    return ok<DestinationsPayload>(payload);
  });
}
