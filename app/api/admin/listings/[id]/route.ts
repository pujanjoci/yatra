import type { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";
import { adminListingPatchSchema } from "@/lib/server/validation";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    await requireRole(["admin"]);
    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = adminListingPatchSchema.parse(body);

    const updated = await mutateDb((db) => {
      const idx = db.vendorListings.findIndex((l) => l.id === id);
      if (idx === -1) {
        throw new ApiRouteError(404, "LISTING_NOT_FOUND", "Listing not found.");
      }
      const next = { ...db.vendorListings[idx], status: parsed.status };
      db.vendorListings[idx] = next;
      return next;
    });

    return ok(updated);
  });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    await requireRole(["admin"]);
    const { id } = await context.params;

    await mutateDb((db) => {
      const exists = db.vendorListings.some((l) => l.id === id);
      if (!exists) {
        throw new ApiRouteError(404, "LISTING_NOT_FOUND", "Listing not found.");
      }
      db.vendorListings = db.vendorListings.filter((l) => l.id !== id);
    });

    return ok({ ok: true });
  });
}
