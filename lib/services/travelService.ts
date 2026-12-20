import type {
  BusSeat,
  BusSchedule,
  CityId,
  Coordinates,
  ItineraryItem,
  LocalTransitEstimate,
} from "@/lib/types";

/**
 * Generates an interactive seat matrix matching Nepal tourist coaches:
 * - 2x1 VIP Sofa: 9 rows x 3 seats (Left single sofa, aisle, Right pair) = 27 seats
 * - 2x2 Deluxe: 9 rows x 4 seats (Left pair, aisle, Right pair) = 36 seats
 */
export function buildSeatMapForSchedule(schedule: BusSchedule): BusSeat[] {
  const rows = 9;
  const rowLetters = ["A", "B", "C", "D", "E", "F", "G", "H", "J"];
  const seatsPerRow = schedule.layoutType === "2x1" ? 3 : 4;
  const seats: BusSeat[] = [];

  for (let r = 0; r < rows; r++) {
    const letter = rowLetters[r];
    for (let c = 1; c <= seatsPerRow; c++) {
      const id = `${letter}${c}`;
      seats.push({
        id,
        row: r,
        col: c - 1,
        deck: "lower",
        priceNpr: schedule.priceNpr,
        isBooked: schedule.bookedSeatIds.includes(id),
        type:
          schedule.busType === "Executive Sleeper + Seater" && c === 1
            ? "sleeper"
            : schedule.layoutType === "2x1"
              ? "sofa"
              : "standard",
      });
    }
  }
  return seats;
}

/**
 * Calculates Haversine straight-line distance multiplied by 1.32 road-winding factor
 * typical for Kathmandu Valley and Pokhara urban corridors.
 */
export function calculateRoadDistanceKm(a: Coordinates, b: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinLng * sinLng;
  const straightKm = 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.max(0.6, Math.round(straightKm * 1.32 * 10) / 10);
}

/**
 * Greedy nearest-neighbor geographical sorting starting from an anchor point
 * (such as the traveler's booked hotel or city center).
 */
export function sortItineraryItemsByProximity(
  items: ItineraryItem[],
  anchor: Coordinates
): ItineraryItem[] {
  if (items.length <= 1) return items;
  const remaining = [...items];
  const sorted: ItineraryItem[] = [];
  let currentPos = anchor;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = calculateRoadDistanceKm(currentPos, remaining[i].coordinates);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const [nextItem] = remaining.splice(bestIdx, 1);
    sorted.push(nextItem);
    currentPos = nextItem.coordinates;
  }

  // Re-assign sensible sequential visit start times
  let minutesFromMidnight = 9 * 60; // 09:00 AM
  return sorted.map((item) => {
    const hrs = String(Math.floor(minutesFromMidnight / 60)).padStart(2, "0");
    const mins = String(minutesFromMidnight % 60).padStart(2, "0");
    minutesFromMidnight += item.durationMinutes + 35; // +35m transit & buffer
    return {
      ...item,
      startTime: `${hrs}:${mins}`,
    };
  });
}

/**
 * Computes realistic Nepal local transit & ride-sharing options between two points.
 */
export function estimateLocalTransit(
  city: CityId,
  fromCoords: Coordinates,
  toCoords: Coordinates,
  cityName?: string
): LocalTransitEstimate[] {
  const displayCity =
    cityName ?? city.charAt(0).toUpperCase() + city.slice(1);
  const distanceKm = calculateRoadDistanceKm(fromCoords, toCoords);
  const rideShareSupported = city === "kathmandu" || city === "pokhara" || city === "chitwan";

  const options: LocalTransitEstimate[] = [];

  if (rideShareSupported) {
    const bikeMins = Math.max(6, Math.round((distanceKm / 24) * 60 + 4));
    const bikeBase = Math.round(65 + distanceKm * 22);
    options.push({
      id: "transit-pathao-bike",
      providerName: "Pathao Bike",
      mode: "ride-share-bike",
      vehicleLabel: "Motorbike (1 rider)",
      distanceKm,
      estimatedMinutes: bikeMins,
      estimatedFareMinNpr: bikeBase,
      estimatedFareMaxNpr: Math.round(bikeBase * 1.2),
      integrationType: "external-deeplink",
      externalUrl: "https://pathao.com/np/",
      availabilityNote:
        city === "kathmandu"
          ? "Fastest through valley traffic; widely available in Kathmandu & Lalitpur"
          : `Active across central ${displayCity} corridors`,
      honestDisclosure:
        "Estimated fare based on typical Nepal per-km rates. Opens external Pathao website/app.",
    });

    const inDriveMins = Math.max(10, Math.round((distanceKm / 19) * 60 + 6));
    const cabBase = Math.round(180 + distanceKm * 52);
    options.push({
      id: "transit-indrive-cab",
      providerName: "inDrive / Pathao Car",
      mode: "ride-share-car",
      vehicleLabel: "AC Hatchback (up to 4)",
      distanceKm,
      estimatedMinutes: inDriveMins,
      estimatedFareMinNpr: cabBase,
      estimatedFareMaxNpr: Math.round(cabBase * 1.25),
      integrationType: "external-deeplink",
      externalUrl: "https://indrive.com/",
      availabilityNote: "Good for groups, luggage, or airport/bus-park transfers",
      honestDisclosure:
        "Fare-offer estimate only. Live driver matching requires the official inDrive or Pathao app.",
    });
  }

  const taxiMins = Math.max(10, Math.round((distanceKm / 19) * 60 + 5));
  const taxiMin = Math.round(220 + distanceKm * 58);
  options.push({
    id: "transit-local-taxi",
    providerName: "Local Metered / Curbside Taxi",
    mode: "metered-taxi",
    vehicleLabel: "Private Cab (up to 4)",
    distanceKm,
    estimatedMinutes: taxiMins,
    estimatedFareMinNpr: taxiMin,
    estimatedFareMaxNpr: Math.round(taxiMin * 1.3),
    integrationType: "public-transit-info",
    availabilityNote: "Available at airport stands, bus parks, and hotel concierge desks",
    honestDisclosure:
      "Reference daytime fare range; night transfers after 21:00 typically add 25-50%.",
  });

  if (distanceKm >= 1.5 && distanceKm <= 18) {
    options.push({
      id: "transit-sajha-bus",
      providerName:
        city === "kathmandu" ? "Sajha Yatayat / Electric Tempo" : "Local City Bus / Micro",
      mode: "local-bus",
      vehicleLabel: "Public Transit Route",
      distanceKm,
      estimatedMinutes: Math.round((distanceKm / 13) * 60 + 12),
      estimatedFareMinNpr: 25,
      estimatedFareMaxNpr: 45,
      integrationType: "public-transit-info",
      availabilityNote: "Runs along main ring road and arterial chowks (06:30 - 19:30)",
      honestDisclosure: "Cash fare paid onboard; may require a short walk from the nearest stop.",
    });
  }

  if (distanceKm <= 4.5) {
    options.push({
      id: "transit-walk",
      providerName: "Walking Route",
      mode: "walking",
      vehicleLabel: "On Foot",
      distanceKm,
      estimatedMinutes: Math.round((distanceKm / 4.4) * 60),
      estimatedFareMinNpr: 0,
      estimatedFareMaxNpr: 0,
      integrationType: "walk-route",
      availabilityNote: "Great for heritage courtyards, Lakeside promenade, and bazaar lanes",
      honestDisclosure: "Estimated at comfortable sightseeing pace (4.4 km/h).",
    });
  }

  return options;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatNpr(amount: number): string {
  return `NPR ${amount.toLocaleString("en-IN")}`;
}
