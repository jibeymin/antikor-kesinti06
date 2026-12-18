import type { Metadata } from "next";

import { MapPin, Activity, CalendarClock, Clock3 } from "lucide-react";

import { StatCard } from "@/components/ui/StatCard";
import { DistrictDirectory } from "@/components/districts/DistrictDirectory";

import { readDatasetForQuery } from "@/lib/data/outage-service";

import { formatDateTR } from "@/utils/outageFormat";

import {
  normalizeProvince,
  getProvinceName,
  getProvinceInfo,
} from "@/utils/province";

export const revalidate = 180;

export const metadata: Metadata = {
  title: "İlçe Rehberi | Antikor Kesinti",
  description:
    "Ankara ve Adıyaman ilçelerindeki elektrik ve su kesintilerini ilçe bazında inceleyin.",
};

interface DistrictsPageProps {
  searchParams: Promise<{
    il?: string | string[];
  }>;
}

export default async function DistrictsPage({
  searchParams,
}: DistrictsPageProps) {
  const query = await searchParams;

  const selectedProvince = normalizeProvince(
    Array.isArray(query.il) ? query.il[0] : query.il,
  );

  const provinceName = getProvinceName(selectedProvince);

  const provinceInfo = getProvinceInfo(selectedProvince);

  const { dataset, provinceDatasets } = await readDatasetForQuery({
    il: selectedProvince,
  });

  const districts =
    selectedProvince === "hepsi"
      ? provinceDatasets.flatMap((item) => {
          const provinceSlug = item.meta.provinceSlug;

          if (provinceSlug === "hepsi") {
            return [];
          }

          return item.districts.map((district) => ({
            ...district,
            province: item.meta.province,
            provinceSlug,
          }));
        })
      : dataset.districts.map((district) => ({
          ...district,
          province: provinceName,
          provinceSlug: selectedProvince,
        }));

  const summary = dataset.summary;

  return (
    <main className="antikor-container py-8 sm:py-10">
      {/* BAŞLIK */}

      <section
        className="
          mb-8 rounded-[24px] border
          border-[var(--border-subtle)]
          bg-[var(--bg-surface)]
          p-6 sm:p-10
        "
      >
        <div
          className="
            mb-5 flex h-14 w-14
            items-center justify-center
            rounded-2xl
            bg-[var(--bg-surface-elevated)]
            text-[var(--text-primary)]
          "
        >
          <MapPin size={28} />
        </div>

        <div
          className="
            mb-3 inline-flex items-center gap-2
            rounded-lg border
            border-[var(--border-subtle)]
            bg-[var(--bg-surface-elevated)]
            px-3 py-1.5
            text-xs font-semibold
            text-[var(--text-muted)]
          "
        >
          {provinceInfo.plateCode && (
            <span
              className="
                rounded border
                border-[var(--border-strong)]
                px-1.5 py-0.5
                font-bold
              "
            >
              {provinceInfo.plateCode}
            </span>
          )}
          {provinceName}
          <span className="opacity-50">•</span>
          {districts.length} / {provinceInfo.districtCount} İlçe
        </div>

        <h1
          className="
            text-3xl font-extrabold
            tracking-tight
            text-[var(--text-primary)]
            sm:text-4xl
          "
        >
          {provinceName} İlçeleri
        </h1>

        <p
          className="
            mt-3 max-w-2xl
            text-sm leading-7
            text-[var(--text-muted)]
            sm:text-base
          "
        >
          {provinceName} genelindeki elektrik ve su kesintilerini inceleyin.
          İlçenizi seçerek mahalle, sokak ve kesinti detaylarına ulaşın.
        </p>

        <div
          className="
            mt-5 flex flex-wrap items-center
            gap-2 text-xs
            text-[var(--text-muted)]
          "
        >
          <Clock3 size={15} />
          Son senkronizasyon:
          <span className="font-semibold text-[var(--text-primary)]">
            {formatDateTR(dataset.meta.syncedAt)}
          </span>
        </div>
      </section>

      {/* ÖZET KARTLARI */}

      <section
        className="
          mb-8 grid grid-cols-1 gap-4
          sm:grid-cols-3
        "
      >
        <StatCard
          title="Toplam İlçe"
          value={summary.districtCount}
          icon={<MapPin size={22} />}
          description={`${provinceName} genelinde`}
        />

        <StatCard
          title="Aktif Kesintisi Olan İlçeler"
          value={
            districts.filter((district) => district.activeCount > 0).length
          }
          icon={<Activity size={22} />}
          variant="danger"
          description="Devam eden kesintiler"
        />

        <StatCard
          title="Planlı Kesintisi Olan İlçeler"
          value={
            districts.filter((district) => district.plannedCount > 0).length
          }
          icon={<CalendarClock size={22} />}
          variant="warning"
          description="Planlanan çalışmalar"
        />
      </section>

      {/* İLÇE REHBERİ */}

      <DistrictDirectory
        key={selectedProvince}
        districts={districts}
        selectedProvince={selectedProvince}
      />
    </main>
  );
}
