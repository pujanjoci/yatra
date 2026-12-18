import type { CityId } from "@/lib/types";

export type UserRole = "customer" | "vendor" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  companyName?: string;
  vendorCategory?: "hotel" | "bus" | "helicopter" | "vehicle";
  status: "active" | "suspended";
  createdAt: string;
}

export type SafeAuthUser = Omit<AuthUser, "password">;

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

const USERS_KEY = "yatra_local_db_users_v1";
const SESSION_KEY = "yatra_local_db_session_v1";
const LISTINGS_KEY = "yatra_local_db_vendor_listings_v2";

export const SEEDED_USERS: AuthUser[] = [
  {
    id: "usr-customer-1",
    name: "Aarav Adhikari",
    email: "customer@yatra.np",
    password: "password123",
    role: "customer",
    phone: "+977 9841293840",
    status: "active",
    createdAt: "2026-10-14",
  },
  {
    id: "usr-vendor-1",
    name: "Nima Sherpa",
    email: "vendor@yatra.np",
    password: "password123",
    role: "vendor",
    phone: "+977 9851104422",
    companyName: "Himalayan Overland & Air",
    vendorCategory: "helicopter",
    status: "active",
    createdAt: "2026-09-22",
  },
  {
    id: "usr-vendor-2",
    name: "Prakash Shrestha",
    email: "courtyard@yatra.np",
    password: "password123",
    role: "vendor",
    phone: "+977 9851228710",
    companyName: "Lazimpat Heritage Stays",
    vendorCategory: "hotel",
    status: "active",
    createdAt: "2026-09-30",
  },
  {
    id: "usr-admin-1",
    name: "Sita Gurung",
    email: "admin@yatra.np",
    password: "password123",
    role: "admin",
    phone: "+977 9801002003",
    status: "active",
    createdAt: "2026-08-01",
  },
];

export const SEEDED_VENDOR_LISTINGS: VendorListing[] = [];

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function stripPassword(user: AuthUser): SafeAuthUser {
  const { password: _removed, ...safe } = user;
  void _removed;
  return safe;
}

export function readUsers(): AuthUser[] {
  if (!isBrowser()) return SEEDED_USERS;
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (!raw) {
      window.localStorage.setItem(USERS_KEY, JSON.stringify(SEEDED_USERS));
      return SEEDED_USERS;
    }
    const parsed = JSON.parse(raw) as AuthUser[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      window.localStorage.setItem(USERS_KEY, JSON.stringify(SEEDED_USERS));
      return SEEDED_USERS;
    }
    return parsed;
  } catch {
    return SEEDED_USERS;
  }
}

export function writeUsers(users: AuthUser[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

export function readSessionUser(): SafeAuthUser | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as { userId: string };
    const found = readUsers().find(
      (u) => u.id === session.userId && u.status === "active"
    );
    return found ? stripPassword(found) : null;
  } catch {
    return null;
  }
}

export function writeSessionUser(userId: string | null): void {
  if (!isBrowser()) return;
  try {
    if (!userId) {
      window.localStorage.removeItem(SESSION_KEY);
    } else {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify({ userId }));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function readVendorListings(): VendorListing[] {
  if (!isBrowser()) return SEEDED_VENDOR_LISTINGS;
  try {
    const raw = window.localStorage.getItem(LISTINGS_KEY);
    if (!raw) {
      window.localStorage.setItem(
        LISTINGS_KEY,
        JSON.stringify(SEEDED_VENDOR_LISTINGS)
      );
      return SEEDED_VENDOR_LISTINGS;
    }
    const parsed = JSON.parse(raw) as VendorListing[];
    if (!Array.isArray(parsed)) return SEEDED_VENDOR_LISTINGS;
    return parsed;
  } catch {
    return SEEDED_VENDOR_LISTINGS;
  }
}

export function writeVendorListings(listings: VendorListing[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetLocalAuthDb(): {
  users: AuthUser[];
  listings: VendorListing[];
} {
  writeUsers(SEEDED_USERS);
  writeVendorListings(SEEDED_VENDOR_LISTINGS);
  writeSessionUser(null);
  return { users: SEEDED_USERS, listings: SEEDED_VENDOR_LISTINGS };
}
