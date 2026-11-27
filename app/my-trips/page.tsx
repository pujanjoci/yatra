import type { Metadata } from "next";
import { MyTripsClient } from "@/components/trips/MyTripsClient";

export const metadata: Metadata = {
  title: "My Trips",
  description:
    "View your saved Nepal trips, bus and flight demo bookings, hotel reservations, and daily itineraries.",
  robots: {
    index: false,
    follow: true,
  },
};

export default function MyTripsPage() {
  return <MyTripsClient />;
}
