import type { SafeUser, UserRole } from "@/types";

export interface LocalUserRecord extends SafeUser {
  password: string;
  updatedAt?: string;
}

export const LOCAL_USERS_KEY = "oncenepal_local_users_v1";
export const LOCAL_SESSION_KEY = "oncenepal_local_session_v1";

function nowIso(): string {
  return new Date().toISOString();
}

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `usr_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `usr_${Math.random().toString(36).slice(2, 10)}`;
}

function toSafeUser(record: LocalUserRecord): SafeUser {
  const { password: _password, ...safe } = record;
  void _password;
  return safe;
}

const SEED_CUSTOMER: LocalUserRecord = {
  id: "usr_demo_customer",
  name: "Aarav Shrestha",
  email: "customer@oncenepal.com",
  password: "password123",
  role: "customer",
  phone: "+977 9801234567",
  status: "active",
  createdAt: "2026-01-15T08:00:00.000Z",
};

export function getLocalUsers(): LocalUserRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    if (!raw) {
      window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify([SEED_CUSTOMER]));
      return [SEED_CUSTOMER];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalUserRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveLocalUsers(users: LocalUserRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

export function getLocalSession(): SafeUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SafeUser;
    return parsed && parsed.id && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

export function setLocalSession(user: SafeUser): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(user));
}

export function clearLocalSession(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(LOCAL_SESSION_KEY);
}

export function registerLocalCustomer(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): { ok: boolean; user?: SafeUser; error?: string } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const phone = input.phone?.trim() || undefined;

  if (!name) return { ok: false, error: "Full name is required." };
  if (!email || !email.includes("@")) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (password.length < 6) {
    return { ok: false, error: "Password must be at least 6 characters." };
  }

  const users = getLocalUsers();
  if (users.some((u) => u.email.toLowerCase() === email)) {
    return { ok: false, error: "An account with this email already exists." };
  }

  const created: LocalUserRecord = {
    id: makeId(),
    name,
    email,
    password,
    role: "customer",
    phone,
    status: "active",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  saveLocalUsers([created, ...users]);
  const safe = toSafeUser(created);
  setLocalSession(safe);
  return { ok: true, user: safe };
}

export function loginLocalCustomer(
  emailInput: string,
  password: string
): { ok: boolean; user?: SafeUser; error?: string } {
  const email = emailInput.trim().toLowerCase();
  const users = getLocalUsers();
  const found = users.find((u) => u.email.toLowerCase() === email);

  if (!found) {
    return { ok: false, error: "No customer account found for this email." };
  }
  if (found.status === "suspended") {
    return { ok: false, error: "This account has been suspended." };
  }
  if (found.password !== password) {
    return { ok: false, error: "Incorrect password. Please try again." };
  }

  const safe = toSafeUser(found);
  setLocalSession(safe);
  return { ok: true, user: safe };
}

export function updateLocalUserProfile(
  userId: string,
  patch: {
    name?: string;
    email?: string;
    phone?: string;
    companyName?: string;
  },
  fallbackUser?: SafeUser
): { ok: boolean; user?: SafeUser; error?: string } {
  const nextName = patch.name?.trim();
  const nextEmail = patch.email?.trim().toLowerCase();
  const nextPhone = patch.phone?.trim() || undefined;
  const nextCompany = patch.companyName?.trim() || undefined;

  if (nextName !== undefined && !nextName) {
    return { ok: false, error: "Name cannot be empty." };
  }
  if (nextEmail !== undefined && !nextEmail.includes("@")) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const users = getLocalUsers();
  const idx = users.findIndex((u) => u.id === userId);

  if (idx >= 0) {
    const existing = users[idx];
    if (
      nextEmail &&
      nextEmail !== existing.email.toLowerCase() &&
      users.some((u, i) => i !== idx && u.email.toLowerCase() === nextEmail)
    ) {
      return { ok: false, error: "That email is already used by another account." };
    }

    const updated: LocalUserRecord = {
      ...existing,
      name: nextName ?? existing.name,
      email: nextEmail ?? existing.email,
      phone: nextPhone,
      companyName: nextCompany ?? existing.companyName,
      updatedAt: nowIso(),
    };

    const nextUsers = [...users];
    nextUsers[idx] = updated;
    saveLocalUsers(nextUsers);
    const safe = toSafeUser(updated);
    setLocalSession(safe);
    return { ok: true, user: safe };
  }

  if (fallbackUser) {
    const safe: SafeUser = {
      ...fallbackUser,
      name: nextName ?? fallbackUser.name,
      email: nextEmail ?? fallbackUser.email,
      phone: nextPhone,
      companyName: nextCompany ?? fallbackUser.companyName,
    };
    setLocalSession(safe);
    return { ok: true, user: safe };
  }

  return { ok: false, error: "Account not found." };
}

export interface TravelerPrefs {
  nationality?: string;
  idOrPassport?: string;
  emergencyContact?: string;
  dateOfBirth?: string;
}

export const LOCAL_TRAVELER_PREFS_KEY = "oncenepal_traveler_prefs_v1";

export function getTravelerPrefs(userId: string): TravelerPrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_TRAVELER_PREFS_KEY);
    if (!raw) return {};
    const map = JSON.parse(raw) as Record<string, TravelerPrefs>;
    return map?.[userId] ?? {};
  } catch {
    return {};
  }
}

export function saveTravelerPrefs(userId: string, prefs: TravelerPrefs): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LOCAL_TRAVELER_PREFS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, TravelerPrefs>) : {};
    map[userId] = {
      nationality: prefs.nationality?.trim() || undefined,
      idOrPassport: prefs.idOrPassport?.trim() || undefined,
      emergencyContact: prefs.emergencyContact?.trim() || undefined,
      dateOfBirth: prefs.dateOfBirth?.trim() || undefined,
    };
    window.localStorage.setItem(LOCAL_TRAVELER_PREFS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function getRoleHomeRoute(role: UserRole): string {
  if (role === "admin") return "/admin";
  if (role === "vendor") return "/vendor";
  return "/profile";
}
