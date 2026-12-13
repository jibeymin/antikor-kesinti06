"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Droplets,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useOutages } from "@/hooks/useOutages";
import type {
  DistrictSummary,
  OutageRecord,
  OutageStatus,
  OutageSummary,
  ServiceType,
} from "@/types/outage";

interface OutageExplorerProps {
  initialSummary: OutageSummary;
  initialDistricts: DistrictSummary[];
  initialOutages: OutageRecord[];
  initialTotal: number;
  syncedAt: string;
}

const STATUS_LABELS: Record<OutageStatus, string> = {
  aktif: "Aktif Kesinti",
  planli: "Planlı Kesinti",
  tamamlandi: "Tamamlandı",
};

const STATUS_BADGE: Record<OutageStatus, string> = {
  aktif: "bg-[#E11D48]/20 text-[#F2F4FF] border-[#E11D48]/60",
  planli: "bg-amber-500/15 text-amber-200 border-amber-400/40",
  tamamlandi: "bg-emerald-500/15 text-emerald-200 border-emerald-400/40",
};

function formatDateTR(iso: string | null): string {
  if (!iso) return "Belirtilmedi";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Istanbul",
  }).format(d);
}

export function OutageExplorer({
  initialSummary,
  initialDistricts,
  initialOutages,
  initialTotal,
  syncedAt,
}: OutageExplorerProps) {
  const [selectedDistrict, setSelectedDistrict] = useState<string>("");
  const [selectedService, setSelectedService] = useState<ServiceType | "">("");
  const [selectedStatus, setSelectedStatus] = useState<OutageStatus | "">("");
  const [searchText, setSearchText] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const filters = useMemo(
    () => ({
      ilce: selectedDistrict || undefined,
      servis: selectedService || undefined,
      durum: selectedStatus || undefined,
      q: searchText.trim() || undefined,
      sayfa: page,
      limit: 24,
    }),
    [selectedDistrict, selectedService, selectedStatus, searchText, page]
  );

  const { items, total, totalPages, loading, error, refetch } = useOutages(
    filters,
    {
      items: initialOutages,
      total: initialTotal,
      totalPages: Math.max(1, Math.ceil(initialTotal / 24)),
    }
  );

  const handleResetFilters = () => {
    setSelectedDistrict("");
    setSelectedService("");
    setSelectedStatus("");
    setSearchText("");
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Üst Başlık & Navigasyon */}
      <header className="mb-8 flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs text-[var(--text-muted)]">
            <span className="h-2 w-2 rounded-full bg-[#E11D48]" />
            <span>Ankara İli &amp; 25 İlçe Canlı Veri Sistemi</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Ankara Elektrik &amp; Su Kesintileri
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Son senkronizasyon: {formatDateTR(syncedAt)} · Başkent EDAŞ &amp;
            ASKİ verileri
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href="/api-docs">
            <Button
              variant="secondary"
              leftIcon={<Code2 className="h-4 w-4" />}
            >
              API &amp; Entegrasyon
            </Button>
          </Link>
          <Button
            variant="primary"
            onClick={() => void refetch()}
            disabled={loading}
            leftIcon={
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            }
          >
            {loading ? "Yükleniyor" : "Veriyi Yenile"}
          </Button>
        </div>
      </header>

      {/* Özet İstatistik Kartları */}
      <section className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Aktif Kesinti</span>
            <AlertTriangle className="h-4 w-4 text-[#E11D48]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {initialSummary.totalActive}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Elektrik: {initialSummary.activeElectric} · Su:{" "}
            {initialSummary.activeWater}
          </p>
        </div>

        <div className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Planlı Çalışma</span>
            <Clock className="h-4 w-4 text-[var(--btn-icon)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {initialSummary.totalPlanned}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Yaklaşan bakım &amp; şebeke işleri
          </p>
        </div>

        <div className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Etkilenen İlçe</span>
            <MapPin className="h-4 w-4 text-[var(--btn-icon)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {initialSummary.affectedDistrictCount} /{" "}
            {initialSummary.districtCount}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Ankara genelinde aktif/planlı
          </p>
        </div>

        <div className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Toplam Kayıt</span>
            <Zap className="h-4 w-4 text-[var(--btn-icon)]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">
            {initialSummary.totalOutages}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Tamamlanan: {initialSummary.totalCompleted}
          </p>
        </div>
      </section>

      {/* Filtre Çubuğu (Beyza buradaki yerleşimi dilediği gibi özelleştirebilir) */}
      <section className="mb-6 rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--btn-icon)]" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => {
                setSearchText(e.target.value);
                setPage(1);
              }}
              placeholder="Mahalle, sokak, cadde veya sebep ara..."
              className="h-10 w-full rounded-[var(--btn-radius)] border border-[var(--btn-border)]/50 bg-[var(--bg-surface-elevated)] pr-3 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--btn-focus-ring)] focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedDistrict}
              onChange={(e) => {
                setSelectedDistrict(e.target.value);
                setPage(1);
              }}
              className="h-10 w-full rounded-[var(--btn-radius)] border border-[var(--btn-border)]/50 bg-[var(--bg-surface-elevated)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--btn-focus-ring)] focus:outline-none"
            >
              <option value="">Tüm İlçeler (25)</option>
              {initialDistricts.map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name} ({d.activeCount + d.plannedCount} aktif/planlı)
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-5 md:justify-end">
            <Button
              variant="secondary"
              size="sm"
              active={selectedService === "elektrik"}
              leftIcon={<Zap className="h-3.5 w-3.5" />}
              onClick={() => {
                setSelectedService((prev) =>
                  prev === "elektrik" ? "" : "elektrik"
                );
                setPage(1);
              }}
            >
              Elektrik
            </Button>
            <Button
              variant="secondary"
              size="sm"
              active={selectedService === "su"}
              leftIcon={<Droplets className="h-3.5 w-3.5" />}
              onClick={() => {
                setSelectedService((prev) => (prev === "su" ? "" : "su"));
                setPage(1);
              }}
            >
              Su
            </Button>
            <Button
              variant={selectedStatus === "aktif" ? "danger" : "secondary"}
              size="sm"
              onClick={() => {
                setSelectedStatus((prev) => (prev === "aktif" ? "" : "aktif"));
                setPage(1);
              }}
            >
              Aktif
            </Button>
            <Button
              variant="secondary"
              size="sm"
              active={selectedStatus === "planli"}
              onClick={() => {
                setSelectedStatus((prev) =>
                  prev === "planli" ? "" : "planli"
                );
                setPage(1);
              }}
            >
              Planlı
            </Button>
            {(selectedDistrict ||
              selectedService ||
              selectedStatus ||
              searchText) && (
              <Button variant="danger" size="sm" onClick={handleResetFilters}>
                Temizle
              </Button>
            )}
          </div>
        </div>
      </section>

      {/* Hata veya Sonuç Bilgisi */}
      {error ? (
        <div className="mb-6 rounded-[var(--btn-radius)] border border-[#E11D48]/60 bg-[#E11D48]/15 p-4 text-sm text-[#F2F4FF]">
          Hata: {error}
        </div>
      ) : null}

      <div className="mb-4 flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span>
          Toplam <strong className="text-[var(--text-primary)]">{total}</strong>{" "}
          kesinti listeleniyor (Sayfa {page}/{totalPages})
        </span>
        <span>API: /api/v1/kesintiler</span>
      </div>

      {/* Kesinti Kart Listesi */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => {
          const isExpanded = expandedId === item.id;
          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 transition-colors hover:border-[var(--btn-border)]/60"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)]">
                      {item.serviceType === "elektrik" ? (
                        <Zap className="h-3.5 w-3.5 text-sky-400" />
                      ) : (
                        <Droplets className="h-3.5 w-3.5 text-blue-400" />
                      )}
                      {item.serviceType === "elektrik" ? "Elektrik" : "Su"}
                    </span>
                    <span
                      className={`inline-flex items-center rounded-[var(--btn-radius)] border px-2.5 py-1 text-xs font-medium ${STATUS_BADGE[item.status]}`}
                    >
                      {STATUS_LABELS[item.status]}
                    </span>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">
                    {item.provider?.name ?? "Kurum"}
                  </span>
                </div>

                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {item.districtName} —{" "}
                  {item.neighborhoodNames.length > 0
                    ? item.neighborhoodNames.slice(0, 3).join(", ") +
                      (item.neighborhoodNames.length > 3
                        ? ` (+${item.neighborhoodNames.length - 3} mahalle)`
                        : "")
                    : item.neighborhoodName ?? "Genel Bölge"}
                </h2>

                <p className="mt-2 line-clamp-2 text-sm text-[var(--text-muted)]">
                  {item.cause ?? "Kesinti sebebi belirtilmedi."}
                </p>

                <div className="mt-3 flex flex-wrap gap-4 text-xs text-[var(--text-muted)]">
                  <span>Başlangıç: {formatDateTR(item.startsAt)}</span>
                  <span>
                    Tahmini Bitiş:{" "}
                    {formatDateTR(item.endedAt ?? item.estimatedEndAt)}
                  </span>
                  {item.durationMinutes ? (
                    <span>Süre: ~{item.durationMinutes} dk</span>
                  ) : null}
                </div>
              </div>

              <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setExpandedId((prev) =>
                        prev === item.id ? null : item.id
                      )
                    }
                    rightIcon={
                      isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )
                    }
                  >
                    {isExpanded
                      ? "Detayları Gizle"
                      : `Sokak & Detaylar (${item.streets.length + item.avenues.length})`}
                  </Button>

                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[var(--btn-icon)] hover:text-[var(--text-primary)]"
                  >
                    <span>Kaynak</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                {isExpanded ? (
                  <div className="mt-3 space-y-2 rounded-[var(--btn-radius)] bg-[var(--bg-surface-elevated)] p-3 text-xs text-[var(--text-muted)]">
                    {item.rawArea ? (
                      <p>
                        <strong className="text-[var(--text-primary)]">
                          Etkilenen Alan:
                        </strong>{" "}
                        {item.rawArea}
                      </p>
                    ) : null}
                    {item.streets.length > 0 ? (
                      <p>
                        <strong className="text-[var(--text-primary)]">
                          Sokaklar:
                        </strong>{" "}
                        {item.streets.join(", ")}
                      </p>
                    ) : null}
                    {item.avenues.length > 0 ? (
                      <p>
                        <strong className="text-[var(--text-primary)]">
                          Caddeler:
                        </strong>{" "}
                        {item.avenues.join(", ")}
                      </p>
                    ) : null}
                    {item.boulevards.length > 0 ? (
                      <p>
                        <strong className="text-[var(--text-primary)]">
                          Bulvarlar:
                        </strong>{" "}
                        {item.boulevards.join(", ")}
                      </p>
                    ) : null}
                    {item.coordinates.length > 0 ? (
                      <p>
                        <strong className="text-[var(--text-primary)]">
                          Koordinat:
                        </strong>{" "}
                        {item.coordinates
                          .map(
                            (c) =>
                              `${c.name} (${c.lat.toFixed(4)}, ${c.lon.toFixed(4)})`
                          )
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      {/* Sayfalama */}
      {totalPages > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Önceki
          </Button>
          <span className="text-sm text-[var(--text-muted)]">
            {page} / {totalPages}
          </span>
          <Button
            variant="primary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Sonraki
          </Button>
        </div>
      ) : null}
    </div>
  );
}
