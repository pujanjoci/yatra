import { NextResponse } from "next/server";
import { ZodError } from "zod";
import type { ApiMeta, ApiResponse } from "@/types";

export class ApiRouteError extends Error {
  status: number;
  code: string;
  details?: Record<string, unknown>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function parseLatencyMs(): number {
  if (process.env.NODE_ENV === "test" && !process.env.FAKE_API_LATENCY_MS) {
    return 0;
  }
  const raw = process.env.FAKE_API_LATENCY_MS?.trim();
  if (raw === "0") return 0;
  if (!raw) {
    return 150 + Math.floor(Math.random() * 351);
  }
  if (raw.includes("-")) {
    const [minStr, maxStr] = raw.split("-");
    const min = Number(minStr);
    const max = Number(maxStr);
    if (!Number.isNaN(min) && !Number.isNaN(max) && max >= min) {
      return Math.max(0, min + Math.floor(Math.random() * (max - min + 1)));
    }
  }
  const single = Number(raw);
  if (!Number.isNaN(single) && single >= 0) {
    return single;
  }
  return 150 + Math.floor(Math.random() * 351);
}

export async function simulateNetwork(): Promise<void> {
  const delay = parseLatencyMs();
  if (delay > 0) {
    await new Promise<void>((resolve) => setTimeout(resolve, delay));
  }

  const rateRaw = process.env.FAKE_API_ERROR_RATE?.trim();
  if (rateRaw) {
    const rate = Number(rateRaw);
    if (!Number.isNaN(rate) && rate > 0 && Math.random() < rate) {
      throw new ApiRouteError(
        500,
        "INJECTED_ERROR",
        "Simulated upstream server error. Please retry."
      );
    }
  }
}

export function ok<T>(
  data: T,
  meta?: Omit<ApiMeta, "timestamp">,
  status = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      data,
      error: null,
      meta: {
        timestamp: new Date().toISOString(),
        ...meta,
      },
    },
    { status }
  );
}

export function fail(
  status: number,
  code: string,
  message: string,
  details?: Record<string, unknown>
): NextResponse<ApiResponse<null>> {
  return NextResponse.json(
    {
      data: null,
      error: {
        code,
        message,
        details,
      },
      meta: {
        timestamp: new Date().toISOString(),
      },
    },
    { status }
  );
}

export async function handleApi(
  handler: () => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    await simulateNetwork();
    return await handler();
  } catch (err) {
    if (err instanceof ApiRouteError) {
      return fail(err.status, err.code, err.message, err.details);
    }
    if (err instanceof ZodError) {
      return fail(422, "VALIDATION_ERROR", err.issues[0]?.message ?? "Invalid request payload.", {
        issues: err.issues,
      });
    }
    const message =
      err instanceof Error ? err.message : "Unexpected server error.";
    return fail(500, "INTERNAL_ERROR", message);
  }
}
