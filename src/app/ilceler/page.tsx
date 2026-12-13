import type { Metadata } from "next";

import { MapPin, Activity, CalendarClock, Clock3 } from "lucide-react";

import { StatCard } from "@/components/ui/StatCard";

import { DistrictDirectory } from "@/components/districts/DistrictDirectory";

import { readMasterDataset } from "@/lib/data/outage-service";

import { formatDateTR } from "@/utils/outageFormat";

export const revalidate = 180;

export const metadata: Metadata = {
  title: "Ankara İlçeleri | Antikor Kesinti",
  description:
    "Ankara'nın 25 ilçesindeki elektrik ve su kesintilerini ilçe bazında inceleyin.",
};

export default async function DistrictsPage() {
  const dataset = await readMasterDataset();

  const districts = dataset.districts;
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

        <h1
          className="
          text-3xl font-extrabold
          tracking-tight
          text-[var(--text-primary)]
          sm:text-4xl
        "
        >
          Ankara İlçeleri
        </h1>

        <p
          className="
          mt-3 max-w-2xl
          text-sm leading-7
          text-[var(--text-muted)]
          sm:text-base
        "
        >
          Ankara&apos;nın ilçelerindeki elektrik ve su kesintilerini inceleyin.
          İlçenizi seçerek mahalle, sokak ve kesinti detaylarına ulaşın.
        </p>

        <div
          className="
          mt-5 flex flex-wrap items-center
          gap-2 text-xs text-[var(--text-muted)]
        "
        >
          <Clock3 size={15} />
          Son senkronizasyon:
          {formatDateTR(dataset.meta.syncedAt)}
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
          description="Ankara il sınırları"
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

      <DistrictDirectory districts={districts} />
    </main>
  );
}
