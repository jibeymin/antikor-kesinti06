"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ApiEnvelope,
  DistrictSummary,
  OutageQueryFilters,
  OutageRecord,
  OutageSummary,
} from "@/types/outage";

export function buildOutageQueryString(filters: OutageQueryFilters): string {
  const params = new URLSearchParams();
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
  initialData?: { items: OutageRecord[]; total: number; totalPages: number }
) {
  const [items, setItems] = useState<OutageRecord[]>(initialData?.items ?? []);
  const [total, setTotal] = useState<number>(initialData?.total ?? 0);
  const [totalPages, setTotalPages] = useState<number>(
    initialData?.totalPages ?? 1
  );
  const [loading, setLoading] = useState<boolean>(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState<number>(0);

  const queryString = buildOutageQueryString(filters);
  const skipInitialRef = useRef<boolean>(Boolean(initialData));

  const refetch = useCallback(() => {
    skipInitialRef.current = false;
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (skipInitialRef.current) {
      skipInitialRef.current = false;
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    fetch(`/api/v1/kesintiler?${queryString}`, { signal: controller.signal })
      .then(async (res) => {
        const json = (await res.json()) as ApiEnvelope<OutageRecord[]>;
        if (!res.ok || !json.ok) {
          throw new Error(json.error ?? "Veri yüklenemedi.");
        }
        return json;
      })
      .then((json) => {
        if (cancelled) return;
        setItems(json.data);
        setTotal(json.meta.total ?? json.data.length);
        setTotalPages(json.meta.totalPages ?? 1);
        setError(null);
      })
      .catch((err) => {
        if (cancelled || (err instanceof Error && err.name === "AbortError")) {
          return;
        }
        setError(err instanceof Error ? err.message : "Bilinmeyen hata");
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [queryString, reloadTick]);

  return { items, total, totalPages, loading, error, refetch };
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
          }>
        ) => {
          if (cancelled || !json.ok) return;
          setSummary(json.data.summary);
          setDistricts(json.data.districts);
          setSyncedAt(json.meta.syncedAt);
        }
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
