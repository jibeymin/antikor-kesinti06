import type { Metadata } from "next";

import { Map, Clock3, MapPin, Zap, Droplets } from "lucide-react";

import { StatCard } from "@/components/ui/StatCard";

import { OutageMap, type MapOutage } from "@/components/map/OutageMap";

import { readDatasetForQuery } from "@/lib/data/outage-service";

import { formatDateTR } from "@/utils/outageFormat";

import {
  normalizeProvince,
  getProvinceName,
  getProvinceInfo,
} from "@/utils/province";

export const revalidate = 180;

export const metadata: Metadata = {
  title: "Kesinti Haritası | Antikor",
  description:
    "Ankara ve Adıyaman elektrik ve su kesintilerini interaktif harita üzerinden inceleyin.",
};

interface MapPageProps {
  searchParams: Promise<{
    il?: string | string[];
  }>;
}

export default async function MapPage({ searchParams }: MapPageProps) {
  const query = await searchParams;

  const selectedProvince = normalizeProvince(
    Array.isArray(query.il) ? query.il[0] : query.il,
  );

  const provinceName = getProvinceName(selectedProvince);

  const provinceInfo = getProvinceInfo(selectedProvince);

  const { dataset, provinceDatasets } = await readDatasetForQuery({
    il: selectedProvince,
  });

  const districts = provinceDatasets.flatMap((item) => {
    const provinceSlug = item.meta.provinceSlug;

    if (provinceSlug === "hepsi") {
      return [];
    }

    return item.districts.map((district) => ({
      ...district,
      province: item.meta.province,
      provinceSlug,
    }));
  });

  const outages: MapOutage[] = dataset.outages.map((outage) => ({
    id: outage.id,
    province: outage.province,
    provinceSlug: outage.provinceSlug,
    districtName: outage.districtName,
    districtSlug: outage.districtSlug,
    serviceType: outage.serviceType,
    status: outage.status,
    cause: outage.cause,
    startsAt: outage.startsAt,
    estimatedEndAt: outage.estimatedEndAt,
    coordinates: outage.coordinates,
  }));

  const summary = dataset.summary;

  return (
    <main className="antikor-container py-8 sm:py-10">
      {/* SAYFA BAŞLIĞI */}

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
          <Map size={28} />
        </div>

        <div
          className="
            mb-3 inline-flex flex-wrap
            items-center gap-2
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
          {provinceName} Kesinti Haritası
        </h1>

        <p
          className="
            mt-3 max-w-2xl
            text-sm leading-7
            text-[var(--text-muted)]
            sm:text-base
          "
        >
          {provinceName} genelindeki elektrik ve su kesintilerini harita
          üzerinden inceleyin. Kesinti noktalarına ve ilçe sınırlarına
          tıklayarak konum, yoğunluk ve zaman bilgilerine ulaşın.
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

      {/* İSTATİSTİKLER */}

      <section
        className="
          mb-8 grid grid-cols-1 gap-4
          sm:grid-cols-3
        "
      >
        <StatCard
          title="Aktif Elektrik Kesintileri"
          value={summary.activeElectric}
          icon={<Zap size={22} />}
          variant="electricity"
        />

        <StatCard
          title="Aktif Su Kesintileri"
          value={summary.activeWater}
          icon={<Droplets size={22} />}
          variant="water"
        />

        <StatCard
          title="Etkilenen İlçeler"
          value={`${summary.affectedDistrictCount} / ${summary.districtCount}`}
          icon={<MapPin size={22} />}
        />
      </section>

      {/* HARİTA */}

      <OutageMap
        key={selectedProvince}
        selectedProvince={selectedProvince}
        outages={outages}
        districts={districts}
      />
    </main>
  );
}
