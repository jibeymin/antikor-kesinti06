"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  ApiEnvelope,
  DistrictSummary,
  OutageQueryFilters,
  OutageRecord,
  OutageSummary,
} from "@/types/outage";

export function buildOutageQueryString(filters: OutageQueryFilters): string {
  const params = new URLSearchParams();
  if (filters.il) params.set("il", filters.il);
  if (filters.ilce) params.set("ilce", filters.ilce);
  if (filters.servis) params.set("servis", filters.servis);
  if (filters.durum) params.set("durum", filters.durum);
  if (filters.mahalle) params.set("mahalle", filters.mahalle);
  if (filters.kurum) params.set("kurum", filters.kurum);
  if (filters.q) params.set("q", filters.q);
  if (filters.sayfa) params.set("sayfa", String(filters.sayfa));
  if (filters.limit) params.set("limit", String(filters.limit));
  if (filters.sirala) params.set("sirala", filters.sirala);
  return params.toString();
}

export function useOutages(
  filters: OutageQueryFilters,
  initialData?: {
    items: OutageRecord[];
    total: number;
    totalPages: number;
  },
) {
  const [reloadTick, setReloadTick] = useState(0);

  const queryString = buildOutageQueryString(filters);
  const requestKey = `${queryString}|${reloadTick}`;

  const [result, setResult] = useState<{
    key: string | null;
    items: OutageRecord[];
    total: number;
    totalPages: number;
    error: string | null;
  }>(() => ({
    key: initialData ? requestKey : null,
    items: initialData?.items ?? [],
    total: initialData?.total ?? 0,
    totalPages: initialData?.totalPages ?? 1,
    error: null,
  }));

  const loading = result.key !== requestKey;

  const refetch = useCallback(() => {
    setReloadTick((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function loadOutages() {
      try {
        const response = await fetch(`/api/v1/kesintiler?${queryString}`, {
          signal: controller.signal,
          cache: "no-store",
        });

        const json = (await response.json()) as ApiEnvelope<OutageRecord[]>;

        if (!response.ok || !json.ok) {
          throw new Error(json.error ?? "Kesinti verileri yüklenemedi.");
        }

        if (cancelled) return;

        setResult({
          key: requestKey,
          items: json.data,
          total: json.meta.total ?? json.data.length,
          totalPages: Math.max(1, json.meta.totalPages ?? 1),
          error: null,
        });
      } catch (error) {
        if (cancelled || controller.signal.aborted) {
          return;
        }

        setResult({
          key: requestKey,
          items: [],
          total: 0,
          totalPages: 1,
          error:
            error instanceof Error
              ? error.message
              : "Beklenmeyen bir hata oluştu.",
        });
      }
    }

    void loadOutages();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [queryString, requestKey]);

  return {
    items: result.items,
    total: result.total,
    totalPages: result.totalPages,
    loading,
    error: loading ? null : result.error,
    refetch,
  };
}

export function useAnkaraSummary() {
  const [summary, setSummary] = useState<OutageSummary | null>(null);
  const [districts, setDistricts] = useState<DistrictSummary[]>([]);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/ozet")
      .then((r) => r.json())
      .then(
        (
          json: ApiEnvelope<{
            summary: OutageSummary;
            districts: DistrictSummary[];
          }>,
        ) => {
          if (cancelled || !json.ok) return;
          setSummary(json.data.summary);
          setDistricts(json.data.districts);
          setSyncedAt(json.meta.syncedAt);
        },
      )
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { summary, districts, syncedAt, loading };
}
