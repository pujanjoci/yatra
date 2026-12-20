import type { NextRequest } from "next/server";
import { requireRole } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { ApiRouteError, handleApi, ok } from "@/lib/server/http";

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const user = await requireRole(["vendor", "admin"]);
    const { id } = await context.params;

    await mutateDb((db) => {
      const target = db.vendorListings.find((l) => l.id === id);
      if (!target) {
        throw new ApiRouteError(404, "LISTING_NOT_FOUND", "Listing not found.");
      }
      if (user.role !== "admin" && target.vendorId !== user.id) {
        throw new ApiRouteError(
          403,
          "FORBIDDEN",
          "You cannot delete another vendor's listing."
        );
      }
      db.vendorListings = db.vendorListings.filter((l) => l.id !== id);
    });

    return ok({ ok: true });
  });
}
