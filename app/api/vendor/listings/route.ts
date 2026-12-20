import type { NextRequest } from "next/server";
import type { VendorListing } from "@/types";
import { requireRole } from "@/lib/server/auth";
import { mutateDb, readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";
import { vendorListingCreateSchema } from "@/lib/server/validation";

export async function GET() {
  return handleApi(async () => {
    const user = await requireRole(["vendor", "admin"]);
    const db = await readDb();
    const listings =
      user.role === "admin"
        ? db.vendorListings
        : db.vendorListings.filter((l) => l.vendorId === user.id);
    return ok(listings);
  });
}

export async function POST(request: NextRequest) {
  return handleApi(async () => {
    const user = await requireRole(["vendor", "admin"]);
    const body: unknown = await request.json();
    const parsed = vendorListingCreateSchema.parse(body);

    const created = await mutateDb((db) => {
      const next: VendorListing = {
        id: `vl-${Date.now()}`,
        vendorId: user.id,
        vendorName: user.companyName ?? user.name,
        type: parsed.type,
        title: parsed.title,
        city: parsed.city,
        priceNpr: Math.max(0, Math.round(parsed.priceNpr)),
        capacityLabel: parsed.capacityLabel || "Standard",
        summary: parsed.summary,
        status: user.role === "admin" ? "approved" : "pending",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      db.vendorListings.unshift(next);
      return next;
    });

    return ok(created, undefined, 201);
  });
}
