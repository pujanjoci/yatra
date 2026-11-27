# Yatra

Unified Nepal travel booking and trip-planning web application built with Next.js 16, React 19, TypeScript, and Tailwind CSS v4.

## Features

- **Unified Architectural Search:** Search helicopter charters, intercity buses, domestic flights, hotels, and vehicle rentals from one centered multi-modal interface.
- **Helicopter Tours (`/helicopters`):** Compare seat-sharing and private charters across Everest, Annapurna, Mustang, and Langtang from Kathmandu and Pokhara helipads.
- **Buses & Flights (`/travel`):** Compare schedules, filter by shift or seat layout, select exact coach seats (`2x1` VIP Sofa and `2x2` Deluxe), and save demo bookings.
- **Hotels & Stays (`/hotels` & `/hotels/[slug]`):** Filter stays by city, star rating, and nightly budget; inspect room tiers and save demo reservations.
- **Vehicle Rentals (`/rentals`):** Reserve chauffeured or self-drive 4x4 SUVs, electric crossovers, group vans, and touring motorcycles across Nepal.
- **Explore (`/explore`):** Browse attractions, temples, trails, markets, cafes, and local spots across Kathmandu, Pokhara, Chitwan, Lumbini, Nagarkot, and Mustang.
- **Itinerary Planner & Local Transport (`/planner`):** Drag-and-drop daily scheduling (mouse and touch), proximity-based route sorting, vector route map, and local fare estimates (Pathao, inDrive, metered taxi, public bus, walking).
- **My Trips (`/my-trips`):** View transport tickets, helicopter charters, vehicle rentals, hotel stays, arrival transfers, saved places, and daily schedules in one unified dossier.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Production Build

```bash
npm run lint
npm run build
npm start
```

> **Note:** Schedules, prices, and booking confirmations run on structured demonstration data without live payment processing or carrier API locks.
