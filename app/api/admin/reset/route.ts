import type { AdminOverviewPayload } from "@/types";
import { requireRole, toSafeUser } from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { createSeedDatabase } from "@/lib/server/seed";
import { handleApi, ok } from "@/lib/server/http";

export async function POST() {
  return handleApi(async () => {
    const admin = await requireRole(["admin"]);

    const overview = await mutateDb((db) => {
      const seed = createSeedDatabase();
      db.users = seed.users;
      db.vendorListings = seed.vendorListings;
      // Preserve the current admin's active sessions
      db.sessions = db.sessions.filter((s) => s.userId === admin.id);

      const users = db.users.map(toSafeUser);
      const activeBookings = db.bookings.filter((b) => b.status !== "cancelled");
      return {
        users,
        vendorListings: db.vendorListings,
        bookings: db.bookings,
        stats: {
          totalAccounts: users.length,
          pendingListings: db.vendorListings.filter(
            (l) => l.status === "pending"
          ).length,
          totalBookings: activeBookings.length,
          grossBookingValueNpr: activeBookings.reduce(
            (sum, b) => sum + b.totalPriceNpr,
            0
          ),
        },
      } satisfies AdminOverviewPayload;
    });

    return ok<AdminOverviewPayload>(overview);
  });
}
