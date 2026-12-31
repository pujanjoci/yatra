"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  AdminOverviewPayload,
  CityId,
  SafeUser,
  UserRole,
  VendorListing,
} from "@/types";
import {
  fetchMe,
  loginApi,
  logoutApi,
  registerApi,
} from "@/lib/api/auth";
import {
  deleteAdminListingApi,
  fetchAdminOverview,
  resetAdminDbApi,
  toggleAdminUserStatusApi,
  updateAdminListingStatusApi,
} from "@/lib/api/admin";
import {
  createVendorListingApi,
  deleteVendorListingApi as deleteVendorListingEndpoint,
  fetchVendorListings,
} from "@/lib/api/vendor";
import { ApiClientError } from "@/lib/api/client";
import {
  clearLocalSession,
  getLocalSession,
  loginLocalCustomer,
  registerLocalCustomer,
  updateLocalUserProfile,
} from "@/lib/auth/localAuth";

export interface AuthResult {
  ok: boolean;
  error?: string;
  user?: SafeUser;
}

interface AuthContextValue {
  user: SafeUser | null;
  users: SafeUser[];
  vendorListings: VendorListing[];
  adminStats: AdminOverviewPayload["stats"] | null;
  isHydrated: boolean;
  login: (
    email: string,
    password: string,
    expectedRole?: UserRole
  ) => Promise<AuthResult>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: UserRole;
    phone?: string;
    companyName?: string;
    vendorCategory?: "hotel" | "bus" | "helicopter" | "vehicle";
  }) => Promise<AuthResult>;
  quickDemoLogin: (role: UserRole) => Promise<AuthResult>;
  updateProfile: (patch: {
    name?: string;
    email?: string;
    phone?: string;
    companyName?: string;
  }) => Promise<AuthResult>;
  logout: () => Promise<void>;
  addVendorListing: (payload: {
    type: VendorListing["type"];
    title: string;
    city: CityId;
    priceNpr: number;
    capacityLabel: string;
    summary: string;
  }) => Promise<VendorListing | null>;
  updateListingStatus: (
    listingId: string,
    status: VendorListing["status"]
  ) => Promise<void>;
  deleteVendorListing: (listingId: string) => Promise<void>;
  toggleUserStatus: (userId: string) => Promise<void>;
  resetAuthData: () => Promise<void>;
}

const DEMO_CREDENTIALS: Record<UserRole, { email: string; password: string }> = {
  customer: { email: "customer@yatra.np", password: "password123" },
  vendor: { email: "vendor@yatra.np", password: "password123" },
  admin: { email: "admin@yatra.np", password: "password123" },
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [users, setUsers] = useState<SafeUser[]>([]);
  const [vendorListings, setVendorListings] = useState<VendorListing[]>([]);
  const [adminStats, setAdminStats] = useState<
    AdminOverviewPayload["stats"] | null
  >(null);
  const [isHydrated, setIsHydrated] = useState(false);

  const refreshRoleData = useCallback(async (activeUser: SafeUser | null) => {
    if (!activeUser) {
      setUsers([]);
      setVendorListings([]);
      setAdminStats(null);
      return;
    }

    if (activeUser.role === "admin") {
      try {
        const overview = await fetchAdminOverview();
        setUsers(overview.users);
        setVendorListings(overview.vendorListings);
        setAdminStats(overview.stats);
      } catch {
        // Ignore if session expired mid-flight
      }
      return;
    }

    if (activeUser.role === "vendor") {
      try {
        const listings = await fetchVendorListings();
        setVendorListings(listings);
        setUsers([]);
        setAdminStats(null);
      } catch {
        // Ignore
      }
      return;
    }

    setUsers([]);
    setVendorListings([]);
    setAdminStats(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then(async ({ user: me }) => {
        if (controller.signal.aborted) return;
        const resolved = me ?? getLocalSession();
        setUser(resolved);
        await refreshRoleData(resolved);
        if (!controller.signal.aborted) {
          setIsHydrated(true);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          const local = getLocalSession();
          setUser(local);
          setIsHydrated(true);
        }
      });
    return () => controller.abort();
  }, [refreshRoleData]);

  const login = useCallback(
    async (
      email: string,
      password: string,
      expectedRole?: UserRole
    ): Promise<AuthResult> => {
      if (!expectedRole || expectedRole === "customer") {
        const localRes = loginLocalCustomer(email, password);
        if (localRes.ok && localRes.user) {
          setUser(localRes.user);
          await refreshRoleData(localRes.user);
          return { ok: true, user: localRes.user };
        }
        if (expectedRole === "customer") {
          return {
            ok: false,
            error: localRes.error ?? "Sign in failed.",
          };
        }
      }
      try {
        const { user: loggedIn } = await loginApi({
          email,
          password,
          expectedRole,
        });
        setUser(loggedIn);
        await refreshRoleData(loggedIn);
        return { ok: true, user: loggedIn };
      } catch (err) {
        const message =
          err instanceof ApiClientError ? err.message : "Sign in failed.";
        return { ok: false, error: message };
      }
    },
    [refreshRoleData]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      role: UserRole;
      phone?: string;
      companyName?: string;
      vendorCategory?: "hotel" | "bus" | "helicopter" | "vehicle";
    }): Promise<AuthResult> => {
      if (payload.role === "customer") {
        const localRes = registerLocalCustomer({
          name: payload.name,
          email: payload.email,
          password: payload.password,
          phone: payload.phone,
        });
        if (!localRes.ok || !localRes.user) {
          return {
            ok: false,
            error: localRes.error ?? "Could not create account.",
          };
        }
        setUser(localRes.user);
        await refreshRoleData(localRes.user);
        return { ok: true, user: localRes.user };
      }
      try {
        const { user: created } = await registerApi(payload);
        setUser(created);
        await refreshRoleData(created);
        return { ok: true, user: created };
      } catch (err) {
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Could not create account.";
        return { ok: false, error: message };
      }
    },
    [refreshRoleData]
  );

  const quickDemoLogin = useCallback(
    async (role: UserRole): Promise<AuthResult> => {
      const creds = DEMO_CREDENTIALS[role];
      return login(creds.email, creds.password, role);
    },
    [login]
  );

  const updateProfile = useCallback(
    async (patch: {
      name?: string;
      email?: string;
      phone?: string;
      companyName?: string;
    }): Promise<AuthResult> => {
      if (!user) return { ok: false, error: "Not signed in." };
      const res = updateLocalUserProfile(user.id, patch, user);
      if (!res.ok || !res.user) {
        return { ok: false, error: res.error ?? "Could not update profile." };
      }
      setUser(res.user);
      return { ok: true, user: res.user };
    },
    [user]
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } catch {
      // Ignore if only localStorage session existed
    } finally {
      clearLocalSession();
      setUser(null);
      setUsers([]);
      setVendorListings([]);
      setAdminStats(null);
    }
  }, []);

  const addVendorListing = useCallback(
    async (payload: {
      type: VendorListing["type"];
      title: string;
      city: CityId;
      priceNpr: number;
      capacityLabel: string;
      summary: string;
    }): Promise<VendorListing | null> => {
      if (!user || (user.role !== "vendor" && user.role !== "admin")) {
        return null;
      }
      try {
        const created = await createVendorListingApi(payload);
        setVendorListings((prev) => [created, ...prev]);
        return created;
      } catch {
        return null;
      }
    },
    [user]
  );

  const updateListingStatus = useCallback(
    async (listingId: string, status: VendorListing["status"]) => {
      try {
        const updated = await updateAdminListingStatusApi(listingId, status);
        setVendorListings((prev) =>
          prev.map((item) => (item.id === listingId ? updated : item))
        );
      } catch {
        // Ignore unauthorized errors
      }
    },
    []
  );

  const deleteVendorListing = useCallback(
    async (listingId: string) => {
      try {
        if (user?.role === "admin") {
          await deleteAdminListingApi(listingId);
        } else {
          await deleteVendorListingEndpoint(listingId);
        }
        setVendorListings((prev) =>
          prev.filter((item) => item.id !== listingId)
        );
      } catch {
        // Ignore unauthorized errors
      }
    },
    [user]
  );

  const toggleUserStatus = useCallback(
    async (userId: string) => {
      const target = users.find((u) => u.id === userId);
      if (!target || target.role === "admin") return;
      const nextStatus = target.status === "active" ? "suspended" : "active";
      try {
        const updated = await toggleAdminUserStatusApi(userId, nextStatus);
        setUsers((prev) =>
          prev.map((u) => (u.id === userId ? updated : u))
        );
      } catch {
        // Ignore unauthorized errors
      }
    },
    [users]
  );

  const resetAuthData = useCallback(async () => {
    try {
      const overview = await resetAdminDbApi();
      setUsers(overview.users);
      setVendorListings(overview.vendorListings);
      setAdminStats(overview.stats);
    } catch {
      // Ignore unauthorized errors
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      users,
      vendorListings,
      adminStats,
      isHydrated,
      login,
      register,
      quickDemoLogin,
      updateProfile,
      logout,
      addVendorListing,
      updateListingStatus,
      deleteVendorListing,
      toggleUserStatus,
      resetAuthData,
    }),
    [
      user,
      users,
      vendorListings,
      adminStats,
      isHydrated,
      login,
      register,
      quickDemoLogin,
      updateProfile,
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
