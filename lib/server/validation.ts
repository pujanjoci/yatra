import { z } from "zod";

export const cityIdSchema = z.enum([
  "kathmandu",
  "pokhara",
  "chitwan",
  "lumbini",
  "nagarkot",
  "mustang",
]);

export const userRoleSchema = z.enum(["customer", "vendor", "admin"]);

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
  expectedRole: userRoleSchema.optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  role: userRoleSchema,
  phone: z.string().trim().optional(),
  companyName: z.string().trim().optional(),
  vendorCategory: z.enum(["hotel", "bus", "helicopter", "vehicle"]).optional(),
});

export const vendorListingCreateSchema = z.object({
  type: z.enum(["hotel", "bus", "helicopter", "vehicle"]),
  title: z.string().trim().min(2, "Listing title is required."),
  city: cityIdSchema,
  priceNpr: z.number().finite().nonnegative(),
  capacityLabel: z.string().trim().min(1),
  summary: z.string().trim().min(2, "Summary is required."),
});

export const adminListingPatchSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]),
});

export const adminUserPatchSchema = z.object({
  status: z.enum(["active", "suspended"]).optional(),
});

export const createTripSchema = z.object({
  title: z.string().trim().optional(),
  origin: cityIdSchema,
  destination: cityIdSchema,
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  travelers: z.number().int().min(1).max(20),
});

export const createSeatHoldSchema = z.object({
  type: z.enum(["bus", "flight"]),
  resourceId: z.string().trim().min(1),
  travelDate: z.string().trim().min(4),
  seatIds: z.array(z.string().trim().min(1)).optional(),
  seatCount: z.number().int().min(1).max(6).optional(),
  holderId: z.string().trim().min(1),
});

export const createBookingSchema = z.object({
  type: z.enum(["hotel", "flight", "bus", "helicopter", "rental"]),
  tripId: z.string().optional(),
  holdId: z.string().optional(),
  holderId: z.string().optional(),
  // Hotel
  hotelId: z.string().optional(),
  roomId: z.string().optional(),
  checkInDate: z.string().optional(),
  checkOutDate: z.string().optional(),
  guests: z.number().int().min(1).max(20).optional(),
  guestName: z.string().trim().optional(),
  guestEmail: z.string().trim().email().optional(),
  guestPhone: z.string().trim().optional(),
  specialRequests: z.string().optional(),
  // Bus
  scheduleId: z.string().optional(),
  travelDate: z.string().optional(),
  selectedSeatIds: z.array(z.string()).optional(),
  boardingPoint: z.string().optional(),
  droppingPoint: z.string().optional(),
  primaryPassenger: z
    .object({
      fullName: z.string().trim().min(1),
      age: z.number().int().min(1).max(120),
      phone: z.string().trim().min(1),
      email: z.string().trim().email(),
    })
    .optional(),
  // Flight
  flightId: z.string().optional(),
  departureDate: z.string().optional(),
  returnDate: z.string().optional(),
  passengers: z.number().int().min(1).max(12).optional(),
  contactName: z.string().trim().optional(),
  contactEmail: z.string().trim().email().optional(),
  contactPhone: z.string().trim().optional(),
  // Helicopter
  tourId: z.string().optional(),
  flightDate: z.string().optional(),
  charterMode: z.enum(["sharing", "private"]).optional(),
  // Rental
  vehicleId: z.string().optional(),
  city: cityIdSchema.optional(),
  driveMode: z.enum(["chauffeured", "self-drive"]).optional(),
  pickupDate: z.string().optional(),
  renterName: z.string().trim().optional(),
  renterEmail: z.string().trim().email().optional(),
  renterPhone: z.string().trim().optional(),
});
