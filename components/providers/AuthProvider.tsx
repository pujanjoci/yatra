"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  SEEDED_USERS,
  SEEDED_VENDOR_LISTINGS,
  readSessionUser,
  readUsers,
  readVendorListings,
  resetLocalAuthDb,
  stripPassword,
  writeSessionUser,
  writeUsers,
  writeVendorListings,
  type AuthUser,
  type SafeAuthUser,
  type UserRole,
  type VendorListing,
} from "@/lib/services/localAuthDb";
import type { CityId } from "@/lib/types";

interface AuthResult {
  ok: boolean;
  error?: string;
  user?: SafeAuthUser;
}

interface AuthSnapshot {
  user: SafeAuthUser | null;
  users: SafeAuthUser[];
  vendorListings: VendorListing[];
  isHydrated: boolean;
}

interface AuthContextValue extends AuthSnapshot {
  login: (email: string, password: string, expectedRole?: UserRole) => AuthResult;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    companyName?: string;
    vendorCategory?: "hotel" | "bus" | "helicopter" | "vehicle";
  }) => AuthResult;
  quickDemoLogin: (role: UserRole) => AuthResult;
  logout: () => void;
  addVendorListing: (payload: {
    type: VendorListing["type"];
    title: string;
    city: CityId;
    priceNpr: number;
    capacityLabel: string;
    summary: string;
  }) => VendorListing | null;
  updateListingStatus: (
    listingId: string,
    status: VendorListing["status"]
  ) => void;
  deleteVendorListing: (listingId: string) => void;
  toggleUserStatus: (userId: string) => void;
  resetAuthData: () => void;
}

const SERVER_SNAPSHOT: AuthSnapshot = {
  user: null,
  users: SEEDED_USERS.map(stripPassword),
  vendorListings: SEEDED_VENDOR_LISTINGS,
  isHydrated: false,
};

let cachedClientSnapshot: AuthSnapshot | null = null;
const listeners = new Set<() => void>();

function buildClientSnapshot(): AuthSnapshot {
  return {
    user: readSessionUser(),
    users: readUsers().map(stripPassword),
    vendorListings: readVendorListings(),
    isHydrated: true,
  };
}

function getClientSnapshot(): AuthSnapshot {
  if (!cachedClientSnapshot) {
    cachedClientSnapshot = buildClientSnapshot();
  }
  return cachedClientSnapshot;
}

function notifyAuthStore(): void {
  cachedClientSnapshot = buildClientSnapshot();
  for (const listener of listeners) {
    listener();
  }
}

function subscribeAuthStore(callback: () => void): () => void {
  listeners.add(callback);
  const onStorage = () => {
    cachedClientSnapshot = buildClientSnapshot();
    callback();
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeAuthStore,
    getClientSnapshot,
    () => SERVER_SNAPSHOT
  );

  const login = useCallback(
    (email: string, password: string, expectedRole?: UserRole): AuthResult => {
      const normalized = email.trim().toLowerCase();
      const currentUsers = readUsers();
      const match = currentUsers.find(
        (u) => u.email.toLowerCase() === normalized
      );

      if (!match || match.password !== password) {
        return { ok: false, error: "Invalid email or password." };
      }

      if (expectedRole && match.role !== expectedRole) {
        return {
          ok: false,
          error: `This account is registered as a ${match.role}. Switch tabs to sign in.`,
        };
      }

      if (match.status === "suspended") {
        return {
          ok: false,
          error: "This account is currently suspended by an administrator.",
        };
      }

      writeSessionUser(match.id);
      notifyAuthStore();
      return { ok: true, user: stripPassword(match) };
    },
    []
  );

  const register = useCallback(
    (payload: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      phone?: string;
      companyName?: string;
      vendorCategory?: "hotel" | "bus" | "helicopter" | "vehicle";
    }): AuthResult => {
      const normalized = payload.email.trim().toLowerCase();
      if (!payload.name.trim() || !normalized || payload.password.length < 6) {
        return {
          ok: false,
          error:
            "Enter your name, valid email, and a password (min 6 characters).",
        };
      }

      const currentUsers = readUsers();
      if (currentUsers.some((u) => u.email.toLowerCase() === normalized)) {
        return {
          ok: false,
          error: "An account with this email already exists in local storage.",
        };
      }

      const newUser: AuthUser = {
        id: `usr-${payload.role}-${Date.now()}`,
        name: payload.name.trim(),
        email: normalized,
        password: payload.password,
        role: payload.role,
        phone: payload.phone?.trim() || undefined,
        companyName:
          payload.role === "vendor"
            ? payload.companyName?.trim() || `${payload.name.trim()} Travels`
            : undefined,
        vendorCategory:
          payload.role === "vendor"
            ? payload.vendorCategory ?? "hotel"
            : undefined,
        status: "active",
        createdAt: new Date().toISOString().slice(0, 10),
      };

      writeUsers([newUser, ...currentUsers]);
      writeSessionUser(newUser.id);
      notifyAuthStore();
      return { ok: true, user: stripPassword(newUser) };
    },
    []
  );

  const quickDemoLogin = useCallback((role: UserRole): AuthResult => {
    const currentUsers = readUsers();
    const target = currentUsers.find(
      (u) => u.role === role && u.status === "active"
    );
    if (!target) {
      return {
        ok: false,
        error: `No active ${role} account found.`,
      };
    }
    writeSessionUser(target.id);
    notifyAuthStore();
    return { ok: true, user: stripPassword(target) };
  }, []);

  const logout = useCallback(() => {
    writeSessionUser(null);
    notifyAuthStore();
  }, []);

  const addVendorListing = useCallback(
    (payload: {
      type: VendorListing["type"];
      title: string;
      city: CityId;
      priceNpr: number;
      capacityLabel: string;
      summary: string;
    }): VendorListing | null => {
      const currentUser = readSessionUser();
      if (
        !currentUser ||
        (currentUser.role !== "vendor" && currentUser.role !== "admin")
      ) {
        return null;
      }
      const next: VendorListing = {
        id: `vl-${Date.now()}`,
        vendorId: currentUser.id,
        vendorName: currentUser.companyName ?? currentUser.name,
        type: payload.type,
        title: payload.title.trim(),
        city: payload.city,
        priceNpr: Math.max(0, Math.round(payload.priceNpr)),
        capacityLabel: payload.capacityLabel.trim() || "Standard",
        summary: payload.summary.trim(),
        status: currentUser.role === "admin" ? "approved" : "pending",
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const existing = readVendorListings();
      writeVendorListings([next, ...existing]);
      notifyAuthStore();
      return next;
    },
    []
  );

  const updateListingStatus = useCallback(
    (listingId: string, status: VendorListing["status"]) => {
      const updated = readVendorListings().map((item) =>
        item.id === listingId ? { ...item, status } : item
      );
      writeVendorListings(updated);
      notifyAuthStore();
    },
    []
  );

  const deleteVendorListing = useCallback((listingId: string) => {
    const updated = readVendorListings().filter(
      (item) => item.id !== listingId
    );
    writeVendorListings(updated);
    notifyAuthStore();
  }, []);

  const toggleUserStatus = useCallback((userId: string) => {
    const updated = readUsers().map((u) => {
      if (u.id !== userId || u.role === "admin") return u;
      return {
        ...u,
        status:
          u.status === "active"
            ? ("suspended" as const)
            : ("active" as const),
      };
    });
    writeUsers(updated);
    notifyAuthStore();
  }, []);

  const resetAuthData = useCallback(() => {
    resetLocalAuthDb();
    notifyAuthStore();
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...snapshot,
      login,
      register,
      quickDemoLogin,
      logout,
      addVendorListing,
      updateListingStatus,
      deleteVendorListing,
      toggleUserStatus,
      resetAuthData,
    }),
    [
      snapshot,
      login,
      register,
      quickDemoLogin,
      logout,
      addVendorListing,
      updateListingStatus,
      deleteVendorListing,
      toggleUserStatus,
      resetAuthData,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside <AuthProvider />");
  }
  return ctx;
}
