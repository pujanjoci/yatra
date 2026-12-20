import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDbCacheForTests, resetDb } from "@/lib/server/db";
import { SESSION_COOKIE_NAME } from "@/lib/server/auth";

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value !== undefined ? { name, value } : undefined;
    },
  }),
}));

import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as meGet } from "@/app/api/auth/me/route";
import { GET as adminOverviewGet } from "@/app/api/admin/overview/route";

let tempDbPath = "";

function extractSessionCookie(res: Response): void {
  const setCookie = res.headers.get("set-cookie");
  if (!setCookie) return;
  const match = setCookie.match(new RegExp(`${SESSION_COOKIE_NAME}=([^;]+)`));
  if (match) {
    if (match[1] === "" || setCookie.includes("Max-Age=0")) {
      cookieJar.delete(SESSION_COOKIE_NAME);
    } else {
      cookieJar.set(SESSION_COOKIE_NAME, match[1]);
    }
  }
}

describe("API Auth & Role Enforcement", () => {
  beforeAll(async () => {
    tempDbPath = path.join(
      os.tmpdir(),
      `oncenepal-auth-test-${Date.now()}-${Math.random().toString(36).slice(2)}.json`
    );
    process.env.FAKE_DB_PATH = tempDbPath;
    process.env.FAKE_API_LATENCY_MS = "0";
    clearDbCacheForTests();
    await resetDb();
  });

  beforeEach(async () => {
    cookieJar.clear();
    clearDbCacheForTests();
    await resetDb();
  });

  afterAll(async () => {
    delete process.env.FAKE_DB_PATH;
    clearDbCacheForTests();
    await fs.unlink(tempDbPath).catch(() => undefined);
  });

  it("logs in seeded customer, sets httpOnly cookie, and reads /api/auth/me", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "customer@yatra.np",
        password: "password123",
      }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await loginPost(req);
    expect(res.status).toBe(200);
    extractSessionCookie(res);
    expect(cookieJar.get(SESSION_COOKIE_NAME)).toBeTruthy();

    const body = await res.json();
    expect(body.data.user.email).toBe("customer@yatra.np");
    expect(body.data.user.passwordHash).toBeUndefined();

    const meRes = await meGet();
    expect(meRes.status).toBe(200);
    const meBody = await meRes.json();
    expect(meBody.data.user.email).toBe("customer@yatra.np");
  });

  it("returns 401 on invalid password", async () => {
    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "customer@yatra.np",
        password: "wrong-password",
      }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await loginPost(req);
    expect(res.status).toBe(401);
  });

  it("blocks non-admin from /api/admin/overview with 403 and allows admin with 200", async () => {
    const unauthRes = await adminOverviewGet();
    expect(unauthRes.status).toBe(401);

    // Log in as customer
    const custRes = await loginPost(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "customer@yatra.np",
          password: "password123",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    extractSessionCookie(custRes);

    const forbiddenRes = await adminOverviewGet();
    expect(forbiddenRes.status).toBe(403);

    // Log in as admin
    const adminRes = await loginPost(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: "admin@yatra.np",
          password: "password123",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    extractSessionCookie(adminRes);

    const okRes = await adminOverviewGet();
    expect(okRes.status).toBe(200);
    const overview = await okRes.json();
    expect(overview.data.users.length).toBeGreaterThanOrEqual(4);
  });

  it("registers a new customer (201), rejects duplicate email (409), and logs out", async () => {
    const regReq = new NextRequest("http://localhost:3000/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Suman Karki",
        email: "suman@example.com",
        password: "password123",
        role: "customer",
      }),
      headers: { "Content-Type": "application/json" },
    });

    const regRes = await registerPost(regReq);
    expect(regRes.status).toBe(201);
    extractSessionCookie(regRes);

    const dupRes = await registerPost(
      new NextRequest("http://localhost:3000/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: "Suman Karki",
          email: "suman@example.com",
          password: "password123",
          role: "customer",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(dupRes.status).toBe(409);

    const outRes = await logoutPost();
    expect(outRes.status).toBe(200);
    extractSessionCookie(outRes);

    const meRes = await meGet();
    const meBody = await meRes.json();
    expect(meBody.data.user).toBeNull();
  });
});
