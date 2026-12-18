import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  normalizeProvince,
  getProvinceName,
  getProvinceLabel,
  getOutageKey,
  withProvince,
} from "@/utils/province";

import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Activity,
  CalendarClock,
  CircleCheck,
  Clock3,
  ChevronDown,
  SearchX,
} from "lucide-react";

import { Card } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";

import { OutageCard } from "@/components/outages/OutageCard";

import { filterOutages, readMasterDataset } from "@/lib/data/outage-service";

import { formatDateTR } from "@/utils/outageFormat";

import type { OutageStatus } from "@/types/outage";

export const revalidate = 180;

const PAGE_SIZE = 24;

interface DistrictPageProps {
  params: Promise<{
    slug: string;
  }>;

  searchParams: Promise<{
    il?: string | string[];
    durum?: string | string[];
    sayfa?: string | string[];
  }>;
}

export default async function DistrictDetailPage({
  params,
  searchParams,
}: DistrictPageProps) {
  const { slug } = await params;

  const query = await searchParams;

  const selectedProvince = normalizeProvince(
    Array.isArray(query.il) ? query.il[0] : query.il,
  );

  if (selectedProvince === "hepsi") {
    redirect("/ilceler?il=hepsi");
  }

  const provinceName = getProvinceName(selectedProvince);

  const provinceLabel = getProvinceLabel(selectedProvince);

  const dataset = await readMasterDataset({
    il: selectedProvince,
  });

  const district = dataset.districts.find((item) => item.slug === slug);

  if (!district) {
    notFound();
  }

  const status: OutageStatus | undefined =
    query.durum === "aktif" ||
    query.durum === "planli" ||
    query.durum === "tamamlandi"
      ? query.durum
      : undefined;

  const rawPage = typeof query.sayfa === "string" ? Number(query.sayfa) : 1;

  const requestedPage =
    Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const districtOutages = dataset.outages.filter(
    (outage) => outage.districtSlug === district.slug,
  );

  const firstResult = filterOutages(districtOutages, {
    durum: status,
    sayfa: 1,
    limit: PAGE_SIZE,
    sirala: "yeni",
  });

  const totalPages = Math.max(1, Math.ceil(firstResult.total / PAGE_SIZE));

  const page = Math.min(requestedPage, totalPages);

  const result =
    page === 1
      ? firstResult
      : filterOutages(districtOutages, {
          durum: status,
          sayfa: page,
          limit: PAGE_SIZE,
          sirala: "yeni",
        });

  const neighborhoods = [...district.neighborhoods].sort((a, b) =>
    a.name.localeCompare(b.name, "tr-TR"),
  );

  const statusFilters = [
    { label: "Tümü", value: "" },
    { label: "Aktif", value: "aktif" },
    { label: "Planlı", value: "planli" },
    { label: "Tamamlanan", value: "tamamlandi" },
  ];

  function buildUrl(nextStatus: string, nextPage = 1) {
    const search = new URLSearchParams();

    if (nextStatus) {
      search.set("durum", nextStatus);
    }

    if (nextPage > 1) {
      search.set("sayfa", String(nextPage));
    }

    const queryString = search.toString();

    const href =
      `/ilceler/${encodeURIComponent(slug)}` +
      (queryString ? `?${queryString}` : "");

    return withProvince(href, selectedProvince);
  }

  return (
    <main className="antikor-container py-8 sm:py-10">
      {/* GERİ DÖN */}

      <Link
        href={withProvince("/ilceler", selectedProvince)}
        className="
          mb-6 inline-flex items-center gap-2
          text-sm font-semibold
          text-[var(--text-muted)]
          hover:text-[var(--text-primary)]
        "
      >
        <ArrowLeft size={17} />
        Tüm ilçelere dön
      </Link>

      {/* İLÇE BAŞLIĞI */}

      <Card padding="lg" className="mb-8">
        <div className="flex items-start gap-4">
          <div
            className="
            flex h-16 w-16 shrink-0
            items-center justify-center
            rounded-2xl
            bg-[var(--bg-surface-elevated)]
            text-[var(--text-primary)]
          "
          >
            <MapPin size={30} />
          </div>

          <div className="min-w-0">
            <div
              className="
                flex flex-wrap
                items-center gap-2
                text-xs font-semibold
                text-[var(--text-muted)]
              "
            >
              <span
                className="
                  rounded-md border
                  border-[var(--border-strong)]
                  bg-[var(--bg-surface-elevated)]
                  px-1.5 py-0.5
                  text-[10px] font-extrabold
                  text-[var(--text-primary)]
                "
              >
                {provinceLabel}
              </span>

              <span>
                {provinceName.toLocaleUpperCase("tr-TR")}
                {" / İLÇELER"}
              </span>
            </div>

            <h1
              className="
              mt-1 text-3xl font-extrabold
              tracking-tight
              text-[var(--text-primary)]
              sm:text-4xl
            "
            >
              {district.name}
            </h1>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Elektrik ve su kesintileri
            </p>
          </div>
        </div>

        <div
          className="
          mt-6 flex flex-wrap items-center gap-2
          text-xs text-[var(--text-muted)]
        "
        >
          <Clock3 size={15} />
          Son kontrol:
          {formatDateTR(district.lastCheckedAt)}
        </div>
      </Card>

      {/* İSTATİSTİKLER */}

      <section
        className="
        mb-8 grid grid-cols-1 gap-4
        sm:grid-cols-2 xl:grid-cols-4
      "
      >
        <StatCard
          title="Aktif Kesintiler"
          value={district.activeCount}
          variant="danger"
          icon={<Activity size={22} />}
        />

        <StatCard
          title="Planlı Kesintiler"
          value={district.plannedCount}
          variant="warning"
          icon={<CalendarClock size={22} />}
        />

        <StatCard
          title="Tamamlanan"
          value={district.completedCount}
          variant="success"
          icon={<CircleCheck size={22} />}
        />

        <StatCard
          title="Mahalle Sayısı"
          value={district.neighborhoodCount}
          icon={<MapPin size={22} />}
        />
      </section>

      {/* MAHALLELER */}

      <Card className="mb-8" padding="lg">
        <details className="group">
          <summary
            className="
            flex cursor-pointer list-none
            items-center justify-between
            gap-3
            [&::-webkit-details-marker]:hidden
          "
          >
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Mahalleler
              </h2>

              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Kayıtlı {neighborhoods.length} mahalle
              </p>
            </div>

            <ChevronDown
              size={21}
              className="
                shrink-0
                text-[var(--text-muted)]
                transition-transform
                group-open:rotate-180
              "
            />
          </summary>

          <div className="mt-5 flex flex-wrap gap-2">
            {neighborhoods.length > 0 ? (
              neighborhoods.map((neighborhood) => (
                <span
                  key={neighborhood.slug}
                  className="
                    rounded-xl border
                    border-[var(--border-subtle)]
                    bg-[var(--bg-surface-elevated)]
                    px-3 py-2 text-xs font-medium
                    text-[var(--text-primary)]
                  "
                >
                  {neighborhood.name}
                </span>
              ))
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                Mahalle bilgisi bulunmuyor.
              </p>
            )}
          </div>
        </details>
      </Card>

      {/* KESİNTİ FİLTRELERİ */}

      <section className="mb-6">
        <h2 className="text-xl font-extrabold text-[var(--text-primary)]">
          {district.name} kesinti kayıtları
        </h2>

        <div className="mt-4 flex flex-wrap gap-2">
          {statusFilters.map((filter) => {
            const active = (status ?? "") === filter.value;

            return (
              <Link
                key={filter.value}
                href={buildUrl(filter.value)}
                aria-current={active ? "page" : undefined}
                className={`
                  inline-flex min-h-10 items-center
                  rounded-xl border px-4 py-2
                  text-sm font-semibold
                  transition-colors
                  ${
                    active
                      ? "border-[var(--btn-border)] bg-[var(--btn-primary)] text-[var(--btn-text)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-elevated)]"
                  }
                `}
              >
                {filter.label}
              </Link>
            );
          })}
        </div>

        <p className="mt-4 text-sm text-[var(--text-muted)]">
          {result.total} kesinti kaydı bulundu.
        </p>
      </section>

      {/* KESİNTİ KARTLARI */}

      {result.items.length > 0 ? (
        <div
          className="
          grid grid-cols-1 items-start
          gap-5 md:grid-cols-2
        "
        >
          {result.items.map((outage) => (
            <OutageCard
              key={getOutageKey(outage.id, outage.provinceSlug)}
              outage={outage}
            />
          ))}
        </div>
      ) : (
        <Card padding="lg">
          <div
            className="
            flex flex-col items-center
            py-14 text-center
          "
          >
            <SearchX size={40} className="mb-4 text-[var(--text-muted)]" />

            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              Kesinti kaydı bulunamadı
            </h3>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Bu ilçede seçilen duruma ait kayıt bulunmuyor.
            </p>
          </div>
        </Card>
      )}

      {/* SAYFALAMA */}

      {totalPages > 1 && (
        <nav
          aria-label="İlçe kesinti sayfaları"
          className="
            mt-8 flex flex-wrap items-center
            justify-center gap-4
          "
        >
          {page > 1 && (
            <Link
              href={buildUrl(status ?? "", page - 1)}
              className="
                inline-flex items-center gap-2
                rounded-xl border
                border-[var(--border-subtle)]
                bg-[var(--bg-surface)]
                px-4 py-3 text-sm font-semibold
                text-[var(--text-primary)]
              "
            >
              <ArrowLeft size={16} />
              Önceki
            </Link>
          )}

          <span className="text-sm text-[var(--text-muted)]">
            {page} / {totalPages}
          </span>

          {page < totalPages && (
            <Link
              href={buildUrl(status ?? "", page + 1)}
              className="
                inline-flex items-center gap-2
                rounded-xl
                bg-[var(--btn-primary)]
                px-4 py-3 text-sm font-semibold
                text-[var(--btn-text)]
              "
            >
              Sonraki
              <ArrowRight size={16} />
            </Link>
          )}
        </nav>
      )}
    </main>
  );
}
