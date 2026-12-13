import type { Metadata } from "next";

import { Map, Clock3, MapPin, Zap, Droplets } from "lucide-react";

import { StatCard } from "@/components/ui/StatCard";

import { OutageMap, type MapOutage } from "@/components/map/OutageMap";

import { readMasterDataset } from "@/lib/data/outage-service";

import { formatDateTR } from "@/utils/outageFormat";

export const revalidate = 180;

export const metadata: Metadata = {
  title: "Ankara Kesinti Haritası | Antikor",
  description:
    "Ankara elektrik ve su kesintilerini interaktif harita üzerinden inceleyin.",
};

export default async function MapPage() {
  const dataset = await readMasterDataset();

  const outages: MapOutage[] = dataset.outages.map((outage) => ({
    id: outage.id,
    districtName: outage.districtName,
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
        mb-8 rounded-[24px]
        border border-[var(--border-subtle)]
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

        <h1
          className="
          text-3xl font-extrabold
          tracking-tight
          text-[var(--text-primary)]
          sm:text-4xl
        "
        >
          Ankara Kesinti Haritası
        </h1>

        <p
          className="
          mt-3 max-w-2xl
          text-sm leading-7
          text-[var(--text-muted)]
          sm:text-base
        "
        >
          Ankara genelindeki elektrik ve su kesintilerini harita üzerinden
          inceleyin. Kesinti noktalarına tıklayarak kurum kayıtlarındaki konum
          ve zaman bilgilerine ulaşabilirsiniz.
        </p>

        <div
          className="
          mt-5 flex flex-wrap items-center gap-2
          text-xs text-[var(--text-muted)]
        "
        >
          <Clock3 size={15} />
          Son senkronizasyon:
          {formatDateTR(dataset.meta.syncedAt)}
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

      {/* HARİTA BİLEŞENİ */}

      <OutageMap outages={outages} districts={dataset.districts} />
    </main>
  );
}
