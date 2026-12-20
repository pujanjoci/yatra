import type {
  AuthLoginInput,
  AuthMePayload,
  AuthRegisterInput,
  SafeUser,
} from "@/types";
import { apiFetch } from "./client";

export async function fetchMe(signal?: AbortSignal): Promise<AuthMePayload> {
  return apiFetch<AuthMePayload>("/auth/me", { signal });
}

export async function loginApi(
  input: AuthLoginInput
): Promise<{ user: SafeUser }> {
  return apiFetch<{ user: SafeUser }>("/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function registerApi(
  input: AuthRegisterInput
): Promise<{ user: SafeUser }> {
  return apiFetch<{ user: SafeUser }>("/auth/register", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function logoutApi(): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>("/auth/logout", {
    method: "POST",
  });
}
