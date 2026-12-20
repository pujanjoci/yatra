import type { NextRequest } from "next/server";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { unifiedSearchInDb } from "@/lib/server/search";

export async function GET(request: NextRequest) {
  return handleApi(async () => {
    const db = await readDb();
    const q = request.nextUrl.searchParams.get("q") ?? "";
    return ok(unifiedSearchInDb(db, q));
  });
}
