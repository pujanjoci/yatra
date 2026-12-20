import type { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleApi(async () => {
    const user = await getSessionUser();
    const { id } = await context.params;
    const holderId = request.nextUrl.searchParams.get("holderId");

    const released = await mutateDb((db) => {
      const target = db.seatHolds.find((h) => h.id === id);
      if (!target) return false;
      if (
        (!holderId || target.holderId !== holderId) &&
        (!user || (user.role !== "admin" && target.userId !== user.id))
      ) {
        return false;
      }
      db.seatHolds = db.seatHolds.filter((h) => h.id !== id);
      return true;
    });

    return ok({ released });
  });
}
