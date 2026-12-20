import type {
  Booking,
  BusSchedule,
  CityId,
  CityInfo,
  DestinationPlace,
  FlightOffer,
  HelicopterTour,
  HotelProperty,
  SeatHold,
  Session,
  Trip,
  User,
  VehicleRental,
  VendorListing,
} from "@/types";
import { CITIES } from "@/lib/data/cities";
import { HOTELS } from "@/lib/data/hotels";
import { HELICOPTER_TOURS } from "@/lib/data/expeditions";
import { VEHICLE_RENTALS } from "@/lib/data/rentals";
import { DESTINATION_PLACES } from "@/lib/data/destinations";
import { BUS_SCHEDULES, FLIGHT_OFFERS } from "@/lib/data/transport";
import { SEEDED_USERS, SEEDED_VENDOR_LISTINGS } from "@/lib/services/localAuthDb";
import { hashPassword } from "./auth";

export interface DatabaseSchema {
  version: number;
  cities: Record<CityId, CityInfo>;
  hotels: HotelProperty[];
  helicopters: HelicopterTour[];
  rentals: VehicleRental[];
  destinations: DestinationPlace[];
  busSchedules: BusSchedule[];
  flightOffers: FlightOffer[];
  users: User[];
  sessions: Session[];
  vendorListings: VendorListing[];
  tripsByUser: Record<string, Trip[]>;
  bookings: Booking[];
  seatHolds: SeatHold[];
}

export function createSeedDatabase(): DatabaseSchema {
  const users: User[] = SEEDED_USERS.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    passwordHash: hashPassword(u.password),
    role: u.role,
    phone: u.phone,
    companyName: u.companyName,
    vendorCategory: u.vendorCategory,
    status: u.status,
    createdAt: u.createdAt,
  }));

  return {
    version: 1,
    cities: structuredClone(CITIES),
    hotels: structuredClone(HOTELS),
    helicopters: structuredClone(HELICOPTER_TOURS),
    rentals: structuredClone(VEHICLE_RENTALS),
    destinations: structuredClone(DESTINATION_PLACES),
    busSchedules: structuredClone(BUS_SCHEDULES),
    flightOffers: structuredClone(FLIGHT_OFFERS),
    users,
    sessions: [],
    vendorListings: structuredClone(SEEDED_VENDOR_LISTINGS),
    tripsByUser: {},
    bookings: [],
    seatHolds: [],
  };
}
