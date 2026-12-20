import type { CityId, CityInfo } from "@/types";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET() {
  return handleApi(async () => {
    const db = await readDb();
    const list: CityInfo[] = Object.values(db.cities) as CityInfo[];
    return ok<{ cities: Record<CityId, CityInfo>; list: CityInfo[] }>({
      cities: db.cities,
      list,
    });
  });
}
