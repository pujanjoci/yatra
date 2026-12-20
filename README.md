# OnceNepal

Unified Nepal travel booking and trip-planning web application built with Next.js 16, React 19, TypeScript, and Tailwind CSS v4.

## Features

- **Unified Architectural Search:** Search helicopter charters, intercity buses, domestic flights, hotels, and vehicle rentals from one centered multi-modal interface.
- **Helicopter Tours (`/helicopters`):** Compare seat-sharing and private charters across Everest, Annapurna, Mustang, and Langtang from Kathmandu and Pokhara helipads.
- **Buses & Flights (`/travel`):** Compare schedules, filter by shift or seat layout, select exact coach seats (`2x1` VIP Sofa and `2x2` Deluxe) with live 10-minute seat holds, and save bookings.
- **Hotels & Stays (`/hotels` & `/hotels/[slug]`):** Filter stays by city, star rating, and nightly budget; inspect room tiers and save reservations.
- **Vehicle Rentals (`/rentals`):** Reserve chauffeured or self-drive 4x4 SUVs, electric crossovers, group vans, and touring motorcycles across Nepal.
- **Explore (`/explore`):** Browse attractions, temples, trails, markets, cafes, and local spots across Kathmandu, Pokhara, Chitwan, Lumbini, Nagarkot, and Mustang.
- **All Listings (`/listings`):** Consolidated directory across buses, helicopters, hotels, and vehicle rentals.
- **My Trips (`/my-trips`):** View transport tickets, helicopter charters, vehicle rentals, hotel stays, arrival transfers, and saved places in one unified dossier.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Fake Backend & API Layer

This prototype runs a full local fake backend using Next.js App Router Route Handlers under `/api/*`, backed by a persistent JSON file store at `.data/db.json` (gitignored, auto-seeded on first request from `lib/data/*`).

- **Response envelope:** Every API route returns `{ data, error, meta }` with standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`).
- **Authentication:** Cookie-backed (`httpOnly`, `SameSite=Lax`) sessions with `scrypt`-hashed passwords in `.data/db.json`. Role checks (`customer`, `vendor`, `admin`) are enforced server-side (`403` on `/api/admin/*` for non-admins).
- **Trips & Bookings:** Authenticated users persist trips and bookings to `.data/db.json`; guest trips stay in `localStorage` and automatically merge on sign-in.
- **Seat Holds:** Selecting bus seats or flight passengers creates a 10-minute hold per browser tab (`POST /api/seats/holds`); confirming a booking converts the hold atomically, while conflicting tabs receive `409 Conflict`.
- **Resetting local data:**

```bash
npm run db:reset
```

### Environment Variables

See `.env.example`:

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `/api` | Base URL used by `lib/api/client.ts` |
| `FAKE_API_LATENCY_MS` | `150-500` | Simulated network latency (`0` disables, single ms or `min-max`) |
| `FAKE_API_ERROR_RATE` | `0` | Optional failure injection probability (`0` to `1`) |

### Demo Credentials

All seeded accounts share the password `password123`:

| Role | Email | Password | Portal |
|---|---|---|---|
| Customer | `customer@yatra.np` | `password123` | `/explore` / `/my-trips` |
| Vendor (Helicopter) | `vendor@yatra.np` | `password123` | `/vendor` |
| Vendor (Hotel) | `courtyard@yatra.np` | `password123` | `/vendor` |
| Admin | `admin@yatra.np` | `password123` | `/admin` |

### Swapping in a Real Backend Later

1. Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` to your production API origin (for example `https://api.oncenepal.com/v1`).
2. Remove `app/api/**` and `lib/server/**` once all endpoints are served externally.

## Testing & Production Build

```bash
npm test
npm run lint
npm run build
npm start
```
