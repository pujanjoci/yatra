import type {
  BusSeat,
  BusSchedule,
  CityId,
  Coordinates,
  ItineraryItem,
  LocalTransitEstimate,
  Trip,
} from "@/lib/types";
import { CITIES } from "@/lib/data/cities";
import { BUS_SCHEDULES } from "@/lib/data/transport";
import { HOTELS } from "@/lib/data/hotels";
import { DESTINATION_PLACES } from "@/lib/data/destinations";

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
 * Strictly avoids pretending live API bookings occur inside the app.
 */
export function estimateLocalTransit(
  city: CityId,
  fromCoords: Coordinates,
  toCoords: Coordinates
): LocalTransitEstimate[] {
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
          : `Active across central ${CITIES[city].name} corridors`,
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

/**
 * Deterministic initial seed trips so the user immediately sees how Bus, Hotel,
 * Saved Destinations, and Daily Itinerary connect inside a unified trip dossier.
 */
export const INITIAL_TRIPS: Trip[] = [
  {
    id: "trip-pokhara-to-ktm-dec",
    title: "Pokhara to Kathmandu",
    origin: "pokhara",
    destination: "kathmandu",
    startDate: "2026-12-05",
    endDate: "2026-12-08",
    travelers: 2,
    status: "upcoming",
    coverImage: "/images/hero-kathmandu.jpg",
    busBookings: [
      {
        id: "bk-bus-seed-01",
        pnr: "SY-84920",
        isDemo: true,
        bookedAt: "2026-11-26",
        travelDate: "2026-12-05",
        schedule: BUS_SCHEDULES[0],
        selectedSeatIds: ["B1", "B2"],
        boardingPoint: "Tourist Bus Park (Rastra Bank Chowk) (07:00)",
        droppingPoint: "Sorhakhutte Tourist Bus Park (14:45)",
        primaryPassenger: {
          fullName: "Aarav Adhikari",
          age: 28,
          phone: "+977 9841293840",
          email: "aarav.adhikari@example.com",
        },
        passengerCount: 2,
        totalPriceNpr: 4400,
        status: "Demo booking",
      },
    ],
    flightBookings: [],
    hotelBookings: [
      {
        id: "bk-htl-seed-01",
        confirmationCode: "TG-30419",
        isDemo: true,
        bookedAt: "2026-11-26",
        hotelId: HOTELS[0].id,
        hotelSlug: HOTELS[0].slug,
        hotelName: HOTELS[0].name,
        city: "kathmandu",
        neighborhood: HOTELS[0].neighborhood,
        coordinates: HOTELS[0].coordinates,
        heroImage: HOTELS[0].heroImage,
        roomId: HOTELS[0].rooms[0].id,
        roomName: HOTELS[0].rooms[0].name,
        checkInDate: "2026-12-05",
        checkOutDate: "2026-12-08",
        nights: 3,
        guests: 2,
        guestName: "Aarav Adhikari",
        guestEmail: "aarav.adhikari@example.com",
        guestPhone: "+977 9841293840",
        specialRequests: "Quiet courtyard wing if available",
        totalPriceNpr: 29400,
        status: "Demo booking",
      },
    ],
    helicopterBookings: [],
    vehicleBookings: [],
    savedPlaceIds: [
      "plc-ktm-boudha",
      "plc-ktm-patan",
      "plc-ktm-swayambhu",
      "plc-ktm-bhaktapur",
      "plc-ktm-kirtipur",
    ],
    itineraryDays: [
      {
        dayNumber: 1,
        date: "2026-12-05",
        title: "Arrival, Garden Pause & Boudha Dusk",
        items: [
          {
            id: "iti-d1-1",
            placeId: "plc-ktm-garden-dreams",
            title: DESTINATION_PLACES[5].name,
            neighborhood: DESTINATION_PLACES[5].neighborhood,
            category: DESTINATION_PLACES[5].category,
            startTime: "15:30",
            durationMinutes: 75,
            estimatedCostNpr: 150,
            notes: "Unwind after arriving at Sorhakhutte bus park and checking into Lazimpat.",
            coordinates: DESTINATION_PLACES[5].coordinates,
            image: DESTINATION_PLACES[5].image,
          },
          {
            id: "iti-d1-2",
            placeId: "plc-ktm-boudha",
            title: DESTINATION_PLACES[0].name,
            neighborhood: DESTINATION_PLACES[0].neighborhood,
            category: DESTINATION_PLACES[0].category,
            startTime: "17:15",
            durationMinutes: 120,
            estimatedCostNpr: 400,
            notes: "Walk clockwise kora as butter lamps light up; rooftop thukpa dinner.",
            coordinates: DESTINATION_PLACES[0].coordinates,
            image: DESTINATION_PLACES[0].image,
          },
        ],
      },
      {
        dayNumber: 2,
        date: "2026-12-06",
        title: "Swayambhu Panorama, Old Bazaar & Patan Squares",
        items: [
          {
            id: "iti-d2-1",
            placeId: "plc-ktm-swayambhu",
            title: DESTINATION_PLACES[2].name,
            neighborhood: DESTINATION_PLACES[2].neighborhood,
            category: DESTINATION_PLACES[2].category,
            startTime: "08:30",
            durationMinutes: 105,
            estimatedCostNpr: 200,
            notes: "Early morning climb via western road before midday haze.",
            coordinates: DESTINATION_PLACES[2].coordinates,
            image: DESTINATION_PLACES[2].image,
          },
          {
            id: "iti-d2-2",
            placeId: "plc-ktm-asan",
            title: DESTINATION_PLACES[9].name,
            neighborhood: DESTINATION_PLACES[9].neighborhood,
            category: DESTINATION_PLACES[9].category,
            startTime: "11:00",
            durationMinutes: 90,
            estimatedCostNpr: 500,
            notes: "Pick up Ilam orthodox tea and taste Indra Chowk lassi.",
            coordinates: DESTINATION_PLACES[9].coordinates,
            image: DESTINATION_PLACES[9].image,
          },
          {
            id: "iti-d2-3",
            placeId: "plc-ktm-patan",
            title: DESTINATION_PLACES[1].name,
            neighborhood: DESTINATION_PLACES[1].neighborhood,
            category: DESTINATION_PLACES[1].category,
            startTime: "14:00",
            durationMinutes: 150,
            estimatedCostNpr: 1000,
            notes: "Explore Patan Museum bronzes and Swotha courtyard alleys.",
            coordinates: DESTINATION_PLACES[1].coordinates,
            image: DESTINATION_PLACES[1].image,
          },
        ],
      },
      {
        dayNumber: 3,
        date: "2026-12-07",
        title: "Specialty Coffee, Bhaktapur Craft & Evening Aarati",
        items: [
          {
            id: "iti-d3-1",
            placeId: "plc-ktm-kar-alley",
            title: DESTINATION_PLACES[8].name,
            neighborhood: DESTINATION_PLACES[8].neighborhood,
            category: DESTINATION_PLACES[8].category,
            startTime: "09:15",
            durationMinutes: 75,
            estimatedCostNpr: 750,
            notes: "Pour-over coffee at Baber Mahal Revisited.",
            coordinates: DESTINATION_PLACES[8].coordinates,
            image: DESTINATION_PLACES[8].image,
          },
          {
            id: "iti-d3-2",
            placeId: "plc-ktm-bhaktapur",
            title: DESTINATION_PLACES[4].name,
            neighborhood: DESTINATION_PLACES[4].neighborhood,
            category: DESTINATION_PLACES[4].category,
            startTime: "11:30",
            durationMinutes: 210,
            estimatedCostNpr: 500,
            notes: "Pottery Square workshop + Juju Dhau near Nyatapola.",
            coordinates: DESTINATION_PLACES[4].coordinates,
            image: DESTINATION_PLACES[4].image,
          },
          {
            id: "iti-d3-3",
            placeId: "plc-ktm-pashupati",
            title: DESTINATION_PLACES[3].name,
            neighborhood: DESTINATION_PLACES[3].neighborhood,
            category: DESTINATION_PLACES[3].category,
            startTime: "17:45",
            durationMinutes: 120,
            estimatedCostNpr: 1000,
            notes: "Attend evening Bagmati Aarati along the eastern steps.",
            coordinates: DESTINATION_PLACES[3].coordinates,
            image: DESTINATION_PLACES[3].image,
          },
        ],
      },
    ],
    notes: "Carry light layers for chilly December valley mornings and evenings.",
  },
  {
    id: "trip-past-pokhara-oct",
    title: "Kathmandu to Pokhara",
    origin: "kathmandu",
    destination: "pokhara",
    startDate: "2026-10-16",
    endDate: "2026-10-19",
    travelers: 2,
    status: "completed",
    coverImage: "/images/hero-pokhara.jpg",
    busBookings: [],
    flightBookings: [
      {
        id: "bk-flt-past-01",
        pnr: "U4-7719B",
        isDemo: true,
        bookedAt: "2026-10-08",
        departureDate: "2026-10-16",
        returnDate: "2026-10-19",
        outboundFlight: {
          id: "flt-ktm-pkr-past",
          airlineName: "Buddha Air",
          airlineCode: "U4",
          flightNumber: "U4-601",
          aircraft: "ATR 72-500",
          origin: "kathmandu",
          originAirport: "KTM",
          destination: "pokhara",
          destinationAirport: "PKR",
          departureTime: "07:35",
          arrivalTime: "08:00",
          durationMinutes: 25,
          cabinBaggageKg: 5,
          checkedBaggageKg: 20,
          refundable: true,
          priceNpr: 5250,
          seatsRemaining: 0,
          fareClass: "Mountain View Flex",
        },
        passengers: 2,
        contactName: "Aarav Adhikari",
        contactEmail: "aarav.adhikari@example.com",
        contactPhone: "+977 9841293840",
        totalPriceNpr: 10500,
        status: "Demo booking",
      },
    ],
    hotelBookings: [],
    helicopterBookings: [],
    vehicleBookings: [],
    savedPlaceIds: ["plc-pkr-phewa", "plc-pkr-sarangkot"],
    itineraryDays: [
      {
        dayNumber: 1,
        date: "2026-10-16",
        title: "Phewa Boating & Lakeside Walk",
        items: [],
      },
    ],
    notes: "Clear post-monsoon Annapurna visibility.",
  },
];
