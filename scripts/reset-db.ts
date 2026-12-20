import { resetDb } from "../lib/server/db";

async function main() {
  const db = await resetDb();
  console.log(
    `Database reset at .data/db.json (${db.hotels.length} hotels, ${db.helicopters.length} helicopters, ${db.rentals.length} rentals, ${db.users.length} users).`
  );
}

main().catch((err) => {
  console.error("Failed to reset database:", err);
  process.exit(1);
});
