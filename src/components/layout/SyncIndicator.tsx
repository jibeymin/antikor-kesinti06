"use client";

import { useEffect, useState } from "react";
import { Clock3, CircleAlert } from "lucide-react";

import { formatDateTR } from "@/utils/outageFormat";

import type {
  ApiEnvelope,
  OutageSummary,
  DistrictSummary,
  ProvinceFilter,
} from "@/types/outage";

interface SyncIndicatorProps {
  province?: ProvinceFilter;
}

export function SyncIndicator({ province = "ankara" }: SyncIndicatorProps) {
  const [syncedAt, setSyncedAt] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    let controller: AbortController | null = null;

    async function fetchSyncStatus() {
      controller?.abort();

      const request = new AbortController();

      controller = request;

      try {
        const response = await fetch(`/api/v1/ozet?il=${province}`, {
          cache: "no-store",
          signal: request.signal,
        });

        const json = (await response.json()) as ApiEnvelope<{
          summary: OutageSummary;
          districts: DistrictSummary[];
        }>;

        if (!response.ok || !json.ok) {
          throw new Error("Senkronizasyon bilgisi alınamadı.");
        }

        if (cancelled || request.signal.aborted) {
          return;
        }

        setSyncedAt(json.meta.syncedAt);
        setError(false);
      } catch {
        if (!cancelled && !request.signal.aborted) {
          setError(true);
        }
      } finally {
        if (!cancelled && !request.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void fetchSyncStatus();

    const interval = window.setInterval(
      () => {
        void fetchSyncStatus();
      },
      5 * 60 * 1000,
    );

    return () => {
      cancelled = true;

      controller?.abort();

      window.clearInterval(interval);
    };
  }, [province]);

  const hasSyncDate =
    Boolean(syncedAt) && Number.isFinite(new Date(syncedAt ?? "").getTime());

  return (
    <div
      aria-live="polite"
      className="
        flex flex-wrap
        items-center
        gap-x-2 gap-y-1
        text-[11px]
        text-[var(--text-muted)]
      "
    >
      {error ? (
        <CircleAlert size={14} className="text-[var(--status-planned)]" />
      ) : (
        <span
          aria-hidden="true"
          className={`
            h-2
            w-2
            shrink-0
            rounded-full
            ${
              loading
                ? "animate-pulse bg-[var(--text-muted)]"
                : hasSyncDate
                  ? "bg-[var(--status-completed)]"
                  : "bg-[var(--text-muted)]"
            }
          `}
        />
      )}

      <Clock3 size={13} aria-hidden="true" />

      <span>Son senkronizasyon:</span>

      <span className="font-semibold text-[var(--text-primary)]">
        {loading
          ? "Kontrol ediliyor..."
          : hasSyncDate
            ? formatDateTR(syncedAt)
            : "Bilgi alınamadı"}
      </span>

      {error && hasSyncDate && (
        <span
          className="
            badge-planned
            rounded-md
            px-2 py-1
          "
        >
          Güncellenemedi
        </span>
      )}
    </div>
  );
}
