import type { AdminOverviewPayload } from "@/types";
import { requireRole, toSafeUser } from "@/lib/server/auth";
import { readDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function GET() {
  return handleApi(async () => {
    await requireRole(["admin"]);
    const db = await readDb();

    const users = db.users.map(toSafeUser);
    const activeBookings = db.bookings.filter((b) => b.status !== "cancelled");
    const grossBookingValueNpr = activeBookings.reduce(
      (sum, b) => sum + b.totalPriceNpr,
      0
    );
    const pendingListings = db.vendorListings.filter(
      (l) => l.status === "pending"
    ).length;

    return ok<AdminOverviewPayload>({
      users,
      vendorListings: db.vendorListings,
      bookings: db.bookings,
      stats: {
        totalAccounts: users.length,
        pendingListings,
        totalBookings: activeBookings.length,
        grossBookingValueNpr,
      },
    });
  });
}
