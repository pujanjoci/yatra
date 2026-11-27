import type { Metadata } from "next";
import { PlannerClient } from "@/components/planner/PlannerClient";

export const metadata: Metadata = {
  title: "Trip Itinerary Planner & Local Transport",
  description:
    "Organize multi-day Nepal travel itineraries with distance-based stop sorting, route maps, and local taxi, bus, Pathao, and inDrive fare estimates.",
  alternates: {
    canonical: "/planner",
  },
};

export default function PlannerPage() {
  return <PlannerClient />;
}
