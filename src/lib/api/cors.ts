import { NextResponse } from "next/server";
import type { ApiEnvelope } from "@/types/outage";

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Requested-With",
  "Access-Control-Max-Age": "86400",
};

export function jsonOk<T>(
  data: T,
  meta: ApiEnvelope<T>["meta"],
  options?: { status?: number; cacheSeconds?: number }
): NextResponse<ApiEnvelope<T>> {
  const maxAge = options?.cacheSeconds ?? 180;
  const swr = Math.max(maxAge * 2, 300);

  return NextResponse.json(
    {
      ok: true,
      meta,
      data,
    },
    {
      status: options?.status ?? 200,
      headers: {
        ...CORS_HEADERS,
        "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${swr}`,
      },
    }
  );
}

export function jsonError(
  message: string,
  status = 400
): NextResponse<ApiEnvelope<null>> {
  return NextResponse.json(
    {
      ok: false,
      meta: {
        syncedAt: null,
        source: "https://kesintivar.com/ankara",
      },
      data: null,
      error: message,
    },
    {
      status,
      headers: {
        ...CORS_HEADERS,
        "Cache-Control": "no-store",
      },
    }
  );
}

export function handleOptions(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: CORS_HEADERS,
  });
}
