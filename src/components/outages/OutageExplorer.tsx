"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Clock3,
  Droplets,
  ListFilter,
  Map,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  Zap,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";

import { OutageCard } from "./OutageCard";
import { SummaryCards } from "./SummaryCards";

import { useOutages } from "@/hooks/useOutages";
import { formatDateTR } from "@/utils/outageFormat";
import {
  getProvinceName,
  getProvinceInfo,
  getOutageKey,
  withProvince,
  type ProvinceFilter,
} from "@/utils/province";

import type {
  ApiEnvelope,
  DistrictSummary,
  OutageQueryFilters,
  OutageRecord,
  OutageStatus,
  OutageSummary,
  ServiceType,
} from "@/types/outage";

interface OutageExplorerProps {
  selectedProvince: ProvinceFilter;
  initialSummary: OutageSummary;
  initialDistricts: DistrictSummary[];
  initialOutages: OutageRecord[];
  initialTotal: number;
  syncedAt: string;
}

type SortMode = "yeni" | "eski" | "bitis";

const PAGE_SIZE = 24;

export function OutageExplorer({
  selectedProvince,
  initialSummary,
  initialDistricts,
  initialOutages,
  initialTotal,
  syncedAt,
}: OutageExplorerProps) {
  const provinceName = getProvinceName(selectedProvince);

  const provinceInfo = getProvinceInfo(selectedProvince);

  const isAllProvinces = selectedProvince === "hepsi";

  const expectedDistrictCount = provinceInfo.districtCount;
  /* =====================================================
     STATE
     ===================================================== */

  const [summary, setSummary] = useState(initialSummary);

  const [districts, setDistricts] = useState(initialDistricts);

  const [lastSync, setLastSync] = useState<string | null>(syncedAt);

  const [refreshingSummary, setRefreshingSummary] = useState(false);

  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [selectedDistrict, setSelectedDistrict] = useState("");

  const [selectedService, setSelectedService] = useState<ServiceType | "">("");

  const [selectedStatus, setSelectedStatus] = useState<OutageStatus | "">("");

  const [searchText, setSearchText] = useState("");

  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [sort, setSort] = useState<SortMode>("yeni");

  const [page, setPage] = useState(1);

  /* =====================================================
     ARAMA DEBOUNCE
     ===================================================== */

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchText.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchText]);

  /* =====================================================
     API FİLTRELERİ
     ===================================================== */

  const filters = useMemo<OutageQueryFilters>(() => {
    let queryProvince: ProvinceFilter = selectedProvince;

    let queryDistrict = selectedDistrict || undefined;

    if (selectedProvince === "hepsi" && selectedDistrict) {
      const [province, districtSlug] = selectedDistrict.split(":");

      if (districtSlug && (province === "ankara" || province === "adiyaman")) {
        queryProvince = province;
        queryDistrict = districtSlug;
      }
    }

    return {
      il: queryProvince,
      ilce: queryDistrict,
      servis: selectedService || undefined,
      durum: selectedStatus || undefined,
      q: debouncedSearch || undefined,
      sirala: sort,
      sayfa: page,
      limit: PAGE_SIZE,
    };
  }, [
    selectedProvince,
    selectedDistrict,
    selectedService,
    selectedStatus,
    debouncedSearch,
    sort,
    page,
  ]);

  const { items, total, totalPages, loading, error, refetch } = useOutages(
    filters,
    {
      items: initialOutages,
      total: initialTotal,
      totalPages: Math.max(1, Math.ceil(initialTotal / PAGE_SIZE)),
    },
  );

  const isSearching = searchText.trim() !== debouncedSearch;

  const isLoading = loading || isSearching;

  const isRefreshing = isLoading || refreshingSummary;

  /* =====================================================
     İLÇE SEÇENEKLERİ
     ===================================================== */

  const districtOptions = useMemo(() => {
    const options = [...districts]
      .sort((a, b) => a.name.localeCompare(b.name, "tr-TR"))
      .flatMap((district) => {
        if (!isAllProvinces) {
          return [
            {
              value: district.slug,
              label: district.name,
            },
          ];
        }

        const districtProvince = district.provinceSlug;

        if (!districtProvince) {
          return [];
        }

        return [
          {
            value: `${districtProvince}:${district.slug}`,
            label: `${district.name} — ${getProvinceName(districtProvince)}`,
          },
        ];
      });

    return [
      {
        value: "",
        label: "Tüm ilçeler",
      },
      ...options,
    ];
  }, [districts, isAllProvinces]);

  const activeFilterCount = [
    selectedDistrict,
    selectedService,
    selectedStatus,
    searchText.trim(),
    sort !== "yeni" ? sort : "",
  ].filter(Boolean).length;

  /* =====================================================
     FİLTRE TEMİZLEME
     ===================================================== */

  function resetFilters() {
    setSelectedDistrict("");
    setSelectedService("");
    setSelectedStatus("");
    setSearchText("");
    setDebouncedSearch("");
    setSort("yeni");
    setPage(1);
  }

  /* =====================================================
     VERİ YENİLEME
     ===================================================== */

  async function refreshData() {
    if (refreshingSummary) return;

    refetch();

    setRefreshingSummary(true);
    setSummaryError(null);

    try {
      const response = await fetch(`/api/v1/ozet?il=${selectedProvince}`, {
        cache: "no-store",
      });

      const json = (await response.json()) as ApiEnvelope<{
        summary: OutageSummary;
        districts: DistrictSummary[];
      }>;

      if (!response.ok || !json.ok) {
        throw new Error(json.error ?? "Özet verileri güncellenemedi.");
      }

      setSummary(json.data.summary);
      setDistricts(json.data.districts);
      setLastSync(json.meta.syncedAt);
    } catch (error) {
      setSummaryError(
        error instanceof Error
          ? error.message
          : "Özet verileri güncellenemedi.",
      );
    } finally {
      setRefreshingSummary(false);
    }
  }

  /* =====================================================
     SAYFALAMA
     ===================================================== */

  function changePage(nextPage: number) {
    setPage(nextPage);

    document.getElementById("outage-results")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }

  return (
    <div className="antikor-container py-6 sm:py-10">
      {/* =================================================
          HERO
          ================================================= */}

      <section
        className="
          relative mb-8 overflow-hidden
          rounded-[24px]
          border border-[var(--border-subtle)]
          bg-[var(--bg-surface)]
          p-6 sm:p-8 lg:p-10
        "
      >
        {/* DEKORATİF ARKA PLAN */}

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute -right-24 -top-24
            h-80 w-80 rounded-full
            bg-sky-500/10 blur-[100px]
          "
        />

        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute -bottom-24 left-1/3
            h-64 w-64 rounded-full
            bg-blue-600/10 blur-[100px]
          "
        />

        <div
          className="
            relative flex flex-col gap-8
            lg:flex-row
            lg:items-center
            lg:justify-between
          "
        >
          <div className="max-w-3xl">
            <div
              className="
                mb-5 inline-flex
                flex-wrap items-center gap-2
                rounded-full border
                border-[var(--border-subtle)]
                bg-[var(--bg-surface-elevated)]
                px-3 py-1.5
                text-xs font-semibold
                text-[var(--text-muted)]
              "
            >
              <Activity size={14} />
              {provinceName} Açık Veri Sistemi
              <span className="opacity-50">•</span>
              {summary.districtCount} / {expectedDistrictCount} İlçe
            </div>

            <h1
              className="
                text-3xl font-extrabold
                leading-tight tracking-tight
                text-[var(--text-primary)]
                sm:text-4xl lg:text-5xl
              "
            >
              {isAllProvinces ? (
                <>
                  Ankara &amp; Adıyaman
                  <span className="block">Elektrik ve Su Kesintileri</span>
                </>
              ) : (
                <>
                  {provinceName} genelindeki elektrik ve su kesintilerini tek
                  noktadan takip edin. Aktif kesintileri, planlanan çalışmaları
                  ve etkilenen bölgeleri inceleyin.
                </>
              )}
            </h1>

            <p
              className="
                mt-4 max-w-2xl
                text-sm leading-7
                text-[var(--text-muted)]
                sm:text-base
              "
            >
              Ankara ve tüm ilçelerindeki elektrik ve su kesintilerini tek
              noktadan takip edin. Aktif kesintileri, planlanan çalışmaları ve
              etkilenen bölgeleri inceleyin.
            </p>

            {/* SENKRONİZASYON */}

            <div
              className="
                mt-5 flex flex-wrap
                items-center gap-2
                text-xs
                text-[var(--text-muted)]
              "
            >
              <Clock3 size={15} />

              <span>Son senkronizasyon:</span>

              <span
                className="
                  font-semibold
                  text-[var(--text-primary)]
                "
              >
                {formatDateTR(lastSync)}
              </span>
            </div>

            {/* HERO BUTONLARI */}

            <div className="mt-6 flex flex-wrap gap-3">
              <Button
                variant="primary"
                size="lg"
                loading={isRefreshing}
                leftIcon={<RefreshCw size={17} />}
                onClick={() => void refreshData()}
              >
                Verileri yenile
              </Button>

              <Link
                href={withProvince("/harita", selectedProvince)}
                className="
                  inline-flex min-h-12
                  items-center justify-center
                  gap-2 rounded-xl border
                  border-[var(--btn-border)]
                  px-5 py-3
                  text-sm font-semibold
                  text-[var(--text-primary)]
                  transition-colors
                  hover:bg-[var(--bg-surface-elevated)]
                "
              >
                <Map size={18} />
                Kesinti haritası
              </Link>
            </div>
          </div>

          {/* ELEKTRİK VE SU GÖRSEL ALANI */}

          <div
            aria-hidden="true"
            className="
              hidden shrink-0 items-center
              justify-center gap-4
              lg:flex
            "
          >
            <div
              className="
                flex h-28 w-28
                items-center justify-center
                rounded-[28px] border
                border-sky-500/20
                bg-[var(--service-electricity-bg)]
                text-[var(--service-electricity)]
              "
            >
              <Zap size={52} strokeWidth={1.5} />
            </div>

            <div
              className="
                flex h-28 w-28
                translate-y-8
                items-center justify-center
                rounded-[28px] border
                border-blue-500/20
                bg-[var(--service-water-bg)]
                text-[var(--service-water)]
              "
            >
              <Droplets size={52} strokeWidth={1.5} />
            </div>
          </div>
        </div>
      </section>

      {/* =================================================
          ÖZET İSTATİSTİKLER
          ================================================= */}

      <section className="mb-8">
        <div className="mb-4">
          <h2
            className="
              text-xl font-extrabold
              tracking-tight
              text-[var(--text-primary)]
            "
          >
            {provinceName} genel durumu
          </h2>

          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Elektrik ve su kesintilerine ilişkin güncel kayıt özeti.
          </p>
        </div>

        <SummaryCards
          summary={summary}
          loading={refreshingSummary}
          provinceName={provinceName}
        />

        {summaryError && (
          <div
            role="alert"
            className="
              badge-active mt-4
              rounded-xl border p-4
              text-sm
            "
          >
            Özet güncellenemedi: {summaryError}. Son başarılı özet gösteriliyor.
          </div>
        )}
      </section>

      {/* =================================================
          ARAMA VE FİLTRELEME
          ================================================= */}

      <section className="mb-8">
        <Card padding="lg">
          <div
            className="
              mb-6 flex flex-wrap
              items-center justify-between
              gap-4
            "
          >
            <div className="flex items-center gap-3">
              <div
                className="
                  flex h-11 w-11
                  shrink-0 items-center
                  justify-center rounded-xl
                  bg-[var(--bg-surface-elevated)]
                  text-[var(--text-primary)]
                "
              >
                <ListFilter size={21} />
              </div>

              <div>
                <h2
                  className="
                    text-lg font-bold
                    text-[var(--text-primary)]
                  "
                >
                  Kesinti sorgulama
                </h2>

                <p
                  className="
                    mt-1 text-xs
                    text-[var(--text-muted)]
                  "
                >
                  Bölgenize ait kesintileri bulun.
                </p>
              </div>
            </div>

            {activeFilterCount > 0 && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<RotateCcw size={15} />}
                onClick={resetFilters}
              >
                Temizle ({activeFilterCount})
              </Button>
            )}
          </div>

          {/* ARAMA */}

          <div className="mb-5">
            <Input
              label="Kesinti ara"
              type="search"
              value={searchText}
              leftIcon={<Search size={19} />}
              placeholder="Mahalle, sokak, cadde, bulvar veya kesinti sebebi..."
              onChange={(event) => {
                setSearchText(event.target.value);
                setPage(1);
              }}
            />
          </div>

          {/* FİLTRELER */}

          <div
            className="
              grid grid-cols-1 gap-4
              sm:grid-cols-2
              xl:grid-cols-4
            "
          >
            <Select
              label="İlçe"
              value={selectedDistrict}
              leftIcon={<MapPin size={18} />}
              options={districtOptions}
              onChange={(event) => {
                setSelectedDistrict(event.target.value);

                setPage(1);
              }}
            />

            <Select
              label="Hizmet türü"
              value={selectedService}
              leftIcon={<Zap size={18} />}
              options={[
                {
                  value: "",
                  label: "Tüm hizmetler",
                },
                {
                  value: "elektrik",
                  label: "Elektrik",
                },
                {
                  value: "su",
                  label: "Su",
                },
              ]}
              onChange={(event) => {
                setSelectedService(event.target.value as ServiceType | "");

                setPage(1);
              }}
            />

            <Select
              label="Kesinti durumu"
              value={selectedStatus}
              leftIcon={<Activity size={18} />}
              options={[
                {
                  value: "",
                  label: "Tüm durumlar",
                },
                {
                  value: "aktif",
                  label: "Aktif kesintiler",
                },
                {
                  value: "planli",
                  label: "Planlı kesintiler",
                },
                {
                  value: "tamamlandi",
                  label: "Tamamlanan kesintiler",
                },
              ]}
              onChange={(event) => {
                setSelectedStatus(event.target.value as OutageStatus | "");

                setPage(1);
              }}
            />

            <Select
              label="Sıralama"
              value={sort}
              leftIcon={<CalendarClock size={18} />}
              options={[
                {
                  value: "yeni",
                  label: "En yeni kayıtlar",
                },
                {
                  value: "eski",
                  label: "En eski kayıtlar",
                },
                {
                  value: "bitis",
                  label: "Bitiş zamanına göre",
                },
              ]}
              onChange={(event) => {
                setSort(event.target.value as SortMode);

                setPage(1);
              }}
            />
          </div>

          {/* HIZLI DURUM FİLTRELERİ */}

          <div
            className="
              mt-6 flex flex-wrap gap-2
              border-t
              border-[var(--border-subtle)]
              pt-5
            "
          >
            <Button
              variant="secondary"
              size="sm"
              active={selectedStatus === ""}
              aria-pressed={selectedStatus === ""}
              onClick={() => {
                setSelectedStatus("");
                setPage(1);
              }}
            >
              Tümü
            </Button>

            <Button
              variant={selectedStatus === "aktif" ? "danger" : "secondary"}
              size="sm"
              aria-pressed={selectedStatus === "aktif"}
              leftIcon={<Activity size={15} />}
              onClick={() => {
                setSelectedStatus("aktif");
                setPage(1);
              }}
            >
              Aktif
            </Button>

            <Button
              variant="secondary"
              size="sm"
              active={selectedStatus === "planli"}
              aria-pressed={selectedStatus === "planli"}
              leftIcon={<Clock3 size={15} />}
              onClick={() => {
                setSelectedStatus("planli");
                setPage(1);
              }}
            >
              Planlı
            </Button>

            <Button
              variant="secondary"
              size="sm"
              active={selectedStatus === "tamamlandi"}
              aria-pressed={selectedStatus === "tamamlandi"}
              onClick={() => {
                setSelectedStatus("tamamlandi");
                setPage(1);
              }}
            >
              Tamamlanan
            </Button>
          </div>
        </Card>
      </section>

      {/* =================================================
          KESİNTİ SONUÇLARI
          ================================================= */}

      <section
        id="outage-results"
        className="scroll-mt-28"
        aria-busy={isLoading}
      >
        <div
          className="
            mb-5 flex flex-wrap
            items-center justify-between
            gap-3
          "
        >
          <div>
            <h2
              className="
                text-xl font-extrabold
                tracking-tight
                text-[var(--text-primary)]
              "
            >
              Kesinti kayıtları
            </h2>

            <p
              aria-live="polite"
              className="
                mt-1 text-sm
                text-[var(--text-muted)]
              "
            >
              {isLoading
                ? "Kesinti kayıtları yükleniyor..."
                : error
                  ? "Kayıtlar yüklenemedi."
                  : `${total.toLocaleString("tr-TR")} kesinti kaydı bulundu.`}
            </p>
          </div>

          {!isLoading && !error && total > 0 && (
            <div
              className="
                rounded-xl border
                border-[var(--border-subtle)]
                bg-[var(--bg-surface)]
                px-3 py-2 text-xs
                text-[var(--text-muted)]
              "
            >
              Sayfa {page} / {totalPages}
            </div>
          )}
        </div>

        {/* YÜKLEME DURUMU */}

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <OutageSkeleton key={index} />
            ))}
          </div>
        ) : error ? (
          /* HATA DURUMU */

          <Card padding="lg">
            <div
              role="alert"
              className="
                flex flex-col items-center
                px-4 py-12 text-center
              "
            >
              <div
                className="
                  mb-5 flex h-16 w-16
                  items-center justify-center
                  rounded-2xl
                  bg-[var(--status-active-bg)]
                  text-[var(--status-active)]
                "
              >
                <AlertTriangle size={30} />
              </div>

              <h3
                className="
                  text-lg font-bold
                  text-[var(--text-primary)]
                "
              >
                Veriler yüklenemedi
              </h3>

              <p
                className="
                  mt-2 max-w-md
                  text-sm leading-6
                  text-[var(--text-muted)]
                "
              >
                {error}
              </p>

              <Button
                className="mt-6"
                leftIcon={<RefreshCw size={17} />}
                onClick={refetch}
              >
                Tekrar dene
              </Button>
            </div>
          </Card>
        ) : items.length === 0 ? (
          /* BOŞ SONUÇ */

          <Card padding="lg">
            <div
              className="
                flex flex-col items-center
                px-4 py-14 text-center
              "
            >
              <div
                className="
                  mb-5 flex h-20 w-20
                  items-center justify-center
                  rounded-[24px]
                  bg-[var(--bg-surface-elevated)]
                  text-[var(--text-muted)]
                "
              >
                <SearchX size={36} strokeWidth={1.5} />
              </div>

              <h3
                className="
                  text-xl font-extrabold
                  text-[var(--text-primary)]
                "
              >
                Kesinti kaydı bulunamadı
              </h3>

              <p
                className="
                  mt-3 max-w-md
                  text-sm leading-7
                  text-[var(--text-muted)]
                "
              >
                Seçtiğiniz filtrelere uygun bir kesinti kaydı bulunmuyor.
                Filtreleri değiştirerek tekrar sorgulayabilirsiniz.
              </p>

              <Button
                className="mt-6"
                variant="secondary"
                leftIcon={<RotateCcw size={16} />}
                onClick={resetFilters}
              >
                Filtreleri sıfırla
              </Button>
            </div>
          </Card>
        ) : (
          /* KESİNTİ KARTLARI */

          <div
            className="
              grid grid-cols-1
              items-start gap-5
              md:grid-cols-2
            "
          >
            {items.map((outage) => (
              <OutageCard
                key={getOutageKey(outage.id, outage.provinceSlug)}
                outage={outage}
                showProvince={isAllProvinces}
              />
            ))}
          </div>
        )}

        {/* ===============================================
            SAYFALAMA
            =============================================== */}

        {!isLoading && !error && (totalPages > 1 || page > 1) && (
          <nav
            aria-label="Kesinti sayfalama"
            className="
                mt-8 flex flex-wrap
                items-center justify-center
                gap-3
              "
          >
            <Button
              variant="secondary"
              leftIcon={<ArrowLeft size={16} />}
              disabled={page <= 1}
              onClick={() => changePage(Math.max(1, page - 1))}
            >
              Önceki
            </Button>

            <div
              className="
                  flex min-h-10
                  items-center justify-center
                  rounded-xl border
                  border-[var(--border-subtle)]
                  bg-[var(--bg-surface)]
                  px-4 text-sm font-semibold
                  tabular-nums
                  text-[var(--text-primary)]
                "
            >
              {page} / {totalPages}
            </div>

            <Button
              variant="primary"
              rightIcon={<ArrowRight size={16} />}
              disabled={page >= totalPages}
              onClick={() => changePage(Math.min(totalPages, page + 1))}
            >
              Sonraki
            </Button>
          </nav>
        )}
      </section>

      {/* =================================================
          VERİ KAYNAĞI BİLGİSİ
          ================================================= */}

     <div
       className="
         mt-10 rounded-xl border
         border-[var(--border-subtle)]
         bg-[var(--bg-surface)]
         p-4 text-xs leading-6
         text-[var(--text-muted)]
       "
     >
       <span
         className="
           font-bold
           text-[var(--text-primary)]
         "
       >
         Veri kaynağı:
       </span>{" "}

       {selectedProvince === "ankara"
         ? "KesintiVar üzerinden derlenen Başkent EDAŞ ve ASKİ kesinti kayıtları."
         : selectedProvince === "adiyaman"
           ? "KesintiVar üzerinden derlenen AKEDAŞ ve ilgili su hizmeti kurumlarının kesinti kayıtları."
           : "KesintiVar üzerinden derlenen Ankara ve Adıyaman elektrik ve su kesinti kayıtları."}

       {" "}

       Veriler son başarılı senkronizasyonu yansıtır.
       Kesinti saatleri ilgili kurumlar tarafından değiştirilebilir.
     </div>
    </div>
  );
}

/* =======================================================
   KESİNTİ KARTI SKELETON
   ======================================================= */

function OutageSkeleton() {
  return (
    <Card padding="lg">
      <div aria-hidden="true" className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <div className="skeleton h-7 w-20" />
          <div className="skeleton h-7 w-24" />
          <div className="skeleton h-7 w-24" />
        </div>

        <div className="flex items-center gap-3">
          <div className="skeleton h-12 w-12 shrink-0" />

          <div className="flex-1 space-y-2">
            <div className="skeleton h-6 w-2/5" />
            <div className="skeleton h-4 w-4/5" />
          </div>
        </div>

        <div className="skeleton h-24 w-full" />

        <div className="grid grid-cols-2 gap-3">
          <div className="skeleton h-20 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>

        <div className="skeleton h-5 w-32" />

        <div className="skeleton h-12 w-full" />
      </div>
    </Card>
  );
}
