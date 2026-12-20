export type CityId =
  | "kathmandu"
  | "pokhara"
  | "chitwan"
  | "lumbini"
  | "nagarkot"
  | "mustang";

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface CityInfo {
  id: CityId;
  name: string;
  region: string;
  tagline: string;
  description: string;
  elevationMeters: number;
  bestSeason: string;
  heroImage: string;
  coordinates: Coordinates;
  hasAirport: boolean;
  airportCode?: string;
  popularHubs: string[];
}

export type TravelPreference = "balanced" | "comfort" | "budget" | "fastest";

export interface UnifiedSearchQuery {
  origin: CityId;
  destination: CityId;
  departureDate: string;
  returnDate: string;
  travelers: number;
  preference: TravelPreference;
}

/* ---------------- BUS BOOKING ---------------- */

export type BusType =
  | "VIP Sofa Air-Suspension"
  | "Super Deluxe 2x2"
  | "Tourist AC Deluxe"
  | "Executive Sleeper + Seater";

export type SeatStatus = "available" | "booked" | "selected";

export interface BusSeat {
  id: string;
  row: number;
  col: number;
  deck: "lower" | "upper";
  priceNpr: number;
  isBooked: boolean;
  type: "sofa" | "standard" | "sleeper";
}

export interface BusSchedule {
  id: string;
  operatorName: string;
  operatorRating: number;
  reviewCount: number;
  origin: CityId;
  destination: CityId;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  shift: "Morning" | "Day" | "Night";
  busType: BusType;
  layoutType: "2x1" | "2x2";
  priceNpr: number;
  amenities: string[];
  boardingPoints: { name: string; time: string }[];
  droppingPoints: { name: string; time: string }[];
  cancellationPolicy: string;
  totalSeats: number;
  availableSeats: number;
  bookedSeatIds: string[];
}

export interface PassengerDetail {
  fullName: string;
  age: number;
  phone: string;
  email: string;
}

export interface BusBookingRecord {
  id: string;
  pnr: string;
  isDemo: true;
  bookedAt: string;
  travelDate: string;
  schedule: BusSchedule;
  selectedSeatIds: string[];
  boardingPoint: string;
  droppingPoint: string;
  primaryPassenger: PassengerDetail;
  passengerCount: number;
  totalPriceNpr: number;
  status:
    | "Confirmed"
    | "Cancelled"
    | "Demo booking"
    | "Sample booking (Demo)"
    | "Confirmed (Demo)";
}

/* ---------------- FLIGHT BOOKING ---------------- */

export interface FlightOffer {
  id: string;
  airlineName: string;
  airlineCode: string;
  flightNumber: string;
  aircraft: string;
  origin: CityId;
  originAirport: string;
  destination: CityId;
  destinationAirport: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  cabinBaggageKg: number;
  checkedBaggageKg: number;
  refundable: boolean;
  priceNpr: number;
  seatsRemaining: number;
  fareClass: " Saver" | "Flexi" | "Mountain View Flex";
}

export type TransportSchedule = BusSchedule | FlightOffer;

export interface FlightBookingRecord {
  id: string;
  pnr: string;
  isDemo: true;
  bookedAt: string;
  departureDate: string;
  returnDate?: string;
  outboundFlight: FlightOffer;
  passengers: number;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  totalPriceNpr: number;
  status:
    | "Confirmed"
    | "Cancelled"
    | "Demo booking"
    | "Sample booking (Demo)"
    | "Confirmed (Demo)";
}

/* ---------------- HOTEL BOOKING ---------------- */

export interface RoomTier {
  id: string;
  name: string;
  bedConfig: string;
  maxGuests: number;
  sizeSqm: number;
  pricePerNightNpr: number;
  breakfastIncluded: boolean;
  freeCancellation: boolean;
  availableRooms: number;
  highlights: string[];
  image: string;
}

export interface HotelProperty {
  id: string;
  slug: string;
  name: string;
  city: CityId;
  neighborhood: string;
  address: string;
  coordinates: Coordinates;
  starCategory: 3 | 4 | 5;
  guestRating: number;
  reviewCount: number;
  shortSummary: string;
  description: string;
  heroImage: string;
  gallery: string[];
  amenities: string[];
  checkInTime: string;
  checkOutTime: string;
  startingPriceNpr: number;
  propertyTag: string;
  rooms: RoomTier[];
}

export type Hotel = HotelProperty;

export interface HotelBookingRecord {
  id: string;
  confirmationCode: string;
  isDemo: true;
  bookedAt: string;
  hotelId: string;
  hotelSlug: string;
  hotelName: string;
  city: CityId;
  neighborhood: string;
  coordinates: Coordinates;
  heroImage: string;
  roomId: string;
  roomName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guests: number;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  specialRequests?: string;
  totalPriceNpr: number;
  status:
    | "Confirmed"
    | "Cancelled"
    | "Demo booking"
    | "Sample booking (Demo)"
    | "Confirmed (Demo)";
}

/* ---------------- EXPLORE DESTINATIONS ---------------- */

export type PlaceCategory =
  | "Popular attractions"
  | "Historical places"
  | "Cultural destinations"
  | "Temples and religious sites"
  | "Nature and scenic places"
  | "Restaurants and cafes"
  | "Shopping"
  | "Activities and experiences"
  | "Local spots";

export interface DestinationPlace {
  id: string;
  city: CityId;
  name: string;
  category: PlaceCategory;
  neighborhood: string;
  shortDescription: string;
  estimatedDurationMinutes: number;
  estimatedCostNpr: number;
  costNote: string;
  bestTimeOfDay: "Morning" | "Afternoon" | "Evening" | "Anytime";
  rating: number;
  image: string;
  coordinates: Coordinates;
  tags: string[];
}

export type Destination = DestinationPlace;

/* ---------------- TRIP & ITINERARY ---------------- */

export interface ItineraryItem {
  id: string;
  placeId?: string;
  title: string;
  neighborhood: string;
  category: PlaceCategory | "Custom activity";
  startTime: string;
  durationMinutes: number;
  estimatedCostNpr: number;
  notes: string;
  coordinates: Coordinates;
  image?: string;
}

export type TripItem = ItineraryItem;

export interface ItineraryDay {
  dayNumber: number;
  date?: string;
  title: string;
  items: ItineraryItem[];
}

export interface AIItineraryPromptSchema {
  destination: CityId;
  durationDays: number;
  budgetTier: "budget" | "moderate" | "luxury";
  interests: PlaceCategory[];
  companions: "solo" | "couple" | "family" | "friends";
  pacePreference: "relaxed" | "balanced" | "packed";
}

/* ---------------- LOCAL TRANSPORTATION ---------------- */

export type LocalTransitMode =
  | "ride-share-bike"
  | "ride-share-car"
  | "metered-taxi"
  | "local-bus"
  | "walking";

export interface LocalTransitEstimate {
  id: string;
  providerName: string;
  mode: LocalTransitMode;
  vehicleLabel: string;
  distanceKm: number;
  estimatedMinutes: number;
  estimatedFareMinNpr: number;
  estimatedFareMaxNpr: number;
  integrationType: "external-deeplink" | "public-transit-info" | "walk-route";
  externalUrl?: string;
  availabilityNote: string;
  honestDisclosure: string;
}

/* ---------------- HELICOPTER TOURS ---------------- */

export interface HelicopterTour {
  id: string;
  slug: string;
  title: string;
  regionLabel: string;
  departureCity: CityId;
  destinationCity: CityId;
  departureHub: string;
  aircraft: string;
  maxAltitudeMeters: number;
  durationMinutes: number;
  maxPassengers: number;
  seatSharingPriceNpr: number;
  privateCharterPriceNpr: number;
  weatherWindow: string;
  highlights: string[];
  routeStops: string[];
  image: string;
  shortSummary: string;
}

export type Expedition = HelicopterTour;

export interface HelicopterBookingRecord {
  id: string;
  referenceCode: string;
  isDemo: true;
  bookedAt: string;
  tourId: string;
  tourTitle: string;
  departureCity: CityId;
  destinationCity: CityId;
  flightDate: string;
  charterMode: "sharing" | "private";
  passengers: number;
  aircraft: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  totalPriceNpr: number;
  status: "Confirmed" | "Cancelled" | "Demo booking" | "Confirmed (Demo)";
}

/* ---------------- VEHICLE RENTALS ---------------- */

export type VehicleCategory =
  | "4x4 SUV"
  | "Electric SUV"
  | "Mountain Motorbike"
  | "Group Van";

export type RentalDriveMode = "chauffeured" | "self-drive";

export interface VehicleRental {
  id: string;
  slug: string;
  name: string;
  category: VehicleCategory;
  transmission: "Automatic" | "Manual";
  fuelType: "Diesel" | "Electric" | "Petrol";
  seats: number;
  luggageBags: number;
  supportedModes: RentalDriveMode[];
  availableCities: CityId[];
  dailyRateNpr: number;
  driverDailyFeeNpr: number;
  idealFor: string;
  features: string[];
  image: string;
}

export type Rental = VehicleRental;

export interface VehicleRentalBookingRecord {
  id: string;
  referenceCode: string;
  isDemo: true;
  bookedAt: string;
  vehicleId: string;
  vehicleName: string;
  category: VehicleCategory;
  city: CityId;
  driveMode: RentalDriveMode;
  pickupDate: string;
  returnDate: string;
  days: number;
  renterName: string;
  renterEmail: string;
  renterPhone: string;
  totalPriceNpr: number;
  status: "Confirmed" | "Cancelled" | "Demo booking" | "Confirmed (Demo)";
}

/* ---------------- UNIFIED TRIP DOSSIER ---------------- */

export interface Trip {
  id: string;
  title: string;
  origin: CityId;
  destination: CityId;
  startDate: string;
  endDate: string;
  travelers: number;
  status: "upcoming" | "completed";
  coverImage: string;
  busBookings: BusBookingRecord[];
  flightBookings: FlightBookingRecord[];
  hotelBookings: HotelBookingRecord[];
  helicopterBookings?: HelicopterBookingRecord[];
  vehicleBookings?: VehicleRentalBookingRecord[];
  savedPlaceIds: string[];
  itineraryDays: ItineraryDay[];
  notes?: string;
}

/* ---------------- AUTH, VENDOR & BOOKING ENTITIES ---------------- */

export type UserRole = "customer" | "vendor" | "admin";

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  companyName?: string;
  vendorCategory?: "hotel" | "bus" | "helicopter" | "vehicle";
  status: "active" | "suspended";
  createdAt: string;
}

export type SafeUser = Omit<User, "passwordHash">;

export interface Session {
  token: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface VendorListing {
  id: string;
  vendorId: string;
  vendorName: string;
  type: "hotel" | "bus" | "helicopter" | "vehicle";
  title: string;
  city: CityId;
  priceNpr: number;
  capacityLabel: string;
  summary: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export type BookingType = "hotel" | "flight" | "bus" | "helicopter" | "rental";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export type BookingRecordUnion =
  | { type: "hotel"; record: HotelBookingRecord }
  | { type: "flight"; record: FlightBookingRecord }
  | { type: "bus"; record: BusBookingRecord }
  | { type: "helicopter"; record: HelicopterBookingRecord }
  | { type: "rental"; record: VehicleRentalBookingRecord };

export interface Booking {
  id: string;
  userId: string | null;
  tripId: string | null;
  type: BookingType;
  referenceCode: string;
  status: BookingStatus;
  startDate: string;
  endDate?: string;
  travelers: number;
  totalPriceNpr: number;
  createdAt: string;
  cancelledAt?: string;
  record: BookingRecordUnion["record"];
}

export interface SeatHold {
  id: string;
  type: "bus" | "flight";
  resourceId: string;
  travelDate: string;
  seatIds: string[];
  seatCount: number;
  holderId: string;
  userId: string | null;
  createdAt: string;
  expiresAt: string;
}
