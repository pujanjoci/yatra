import type {
  Booking,
  BookingType,
  BusSchedule,
  CityId,
  CityInfo,
  DestinationPlace,
  FlightOffer,
  HelicopterTour,
  HotelProperty,
  PlaceCategory,
  RentalDriveMode,
  SafeUser,
  SeatHold,
  Trip,
  UserRole,
  VehicleCategory,
  VehicleRental,
  VendorListing,
} from "./domain";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ApiMeta {
  timestamp: string;
  pagination?: PaginationMeta;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface ApiResponse<T> {
  data: T | null;
  error: ApiErrorPayload | null;
  meta: ApiMeta;
}

export type DirectoryVertical =
  | "all"
  | "buses"
  | "helicopters"
  | "hotels"
  | "rentals";

export interface DirectoryItem {
  id: string;
  vertical: Exclude<DirectoryVertical, "all">;
  title: string;
  subtitle: string;
  cityLabel: string;
  originCity?: string;
  destinationCity?: string;
  priceNpr: number;
  priceSuffix: string;
  ratingLabel?: string;
  amenities: string[];
  tags: string[];
  image?: string;
  href: string;
  ctaLabel: string;
}

export interface CitiesPayload {
  cities: Record<CityId, CityInfo>;
  list: CityInfo[];
}

export interface TransportPayload {
  buses: BusSchedule[];
  flights: FlightOffer[];
  minBusPrice: number | null;
  minFlightPrice: number | null;
  totalBuses: number;
  totalFlights: number;
}

export interface DestinationsPayload {
  places: DestinationPlace[];
  categories: PlaceCategory[];
  total: number;
}

export interface HelicopterDetailPayload {
  tour: HelicopterTour;
  related: HelicopterTour[];
}

export interface AdminOverviewPayload {
  users: SafeUser[];
  vendorListings: VendorListing[];
  bookings: Booking[];
  stats: {
    totalAccounts: number;
    pendingListings: number;
    totalBookings: number;
    grossBookingValueNpr: number;
  };
}

export interface SeatAvailabilityPayload {
  type: "bus" | "flight";
  resourceId: string;
  travelDate: string;
  bookedSeatIds: string[];
  heldSeatIds: string[];
  availableSeats: number;
  seatsRemaining: number;
}

export interface CreateSeatHoldInput {
  type: "bus" | "flight";
  resourceId: string;
  travelDate: string;
  seatIds?: string[];
  seatCount?: number;
  holderId: string;
}

export interface CreateBookingInput {
  type: BookingType;
  tripId?: string;
  holdId?: string;
  holderId?: string;
  // Hotel
  hotelId?: string;
  roomId?: string;
  checkInDate?: string;
  checkOutDate?: string;
  guests?: number;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  specialRequests?: string;
  // Bus
  scheduleId?: string;
  travelDate?: string;
  selectedSeatIds?: string[];
  boardingPoint?: string;
  droppingPoint?: string;
  primaryPassenger?: {
    fullName: string;
    age: number;
    phone: string;
    email: string;
  };
  // Flight
  flightId?: string;
  departureDate?: string;
  returnDate?: string;
  passengers?: number;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  // Helicopter
  tourId?: string;
  flightDate?: string;
  charterMode?: "sharing" | "private";
  // Rental
  vehicleId?: string;
  city?: CityId;
  driveMode?: RentalDriveMode;
  pickupDate?: string;
  renterName?: string;
  renterEmail?: string;
  renterPhone?: string;
}

export interface BookingCreateResult {
  booking: Booking;
  trip: Trip | null;
}

export interface SearchAllResult {
  hotels: HotelProperty[];
  helicopters: HelicopterTour[];
  rentals: VehicleRental[];
  destinations: DestinationPlace[];
  buses: BusSchedule[];
  flights: FlightOffer[];
}

export interface AuthMePayload {
  user: SafeUser | null;
}

export interface AuthLoginInput {
  email: string;
  password: string;
  expectedRole?: UserRole;
}

export interface AuthRegisterInput {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  companyName?: string;
  vendorCategory?: "hotel" | "bus" | "helicopter" | "vehicle";
}

export interface HotelQueryParams {
  city?: CityId | "all";
  stars?: "all" | 3 | 4 | 5;
  minPrice?: number;
  maxPrice?: number;
  q?: string;
  amenities?: string[];
  page?: number;
  pageSize?: number;
}

export interface HelicopterQueryParams {
  hub?: "all" | "kathmandu" | "pokhara";
  charterMode?: "sharing" | "private";
  maxPrice?: number;
  q?: string;
  page?: number;
  pageSize?: number;
}

export interface RentalQueryParams {
  city?: CityId | "all";
  mode?: "all" | RentalDriveMode;
  category?: "all" | VehicleCategory;
  maxRate?: number;
  q?: string;
  slug?: string;
  page?: number;
  pageSize?: number;
}

export interface ListingsQueryParams {
  vertical?: DirectoryVertical;
  q?: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  origin?: string;
  destination?: string;
  amenities?: string[];
  minStars?: number;
  driveMode?: "all" | "chauffeured" | "self-drive";
  page?: number;
  pageSize?: number;
}

export type SeatHoldPayload = {
  hold: SeatHold;
};
