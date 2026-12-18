import {
  Activity,
  CalendarClock,
  MapPin,
  CircleCheck,
  Zap,
  Droplets,
} from "lucide-react";

import { StatCard } from "@/components/ui/StatCard";

import type { OutageSummary } from "@/types/outage";

interface SummaryCardsProps {
  summary: OutageSummary;
  loading?: boolean;
  provinceName?: string;
}

export function SummaryCards({
  summary,
  loading = false,
  provinceName = "Ankara",
}: SummaryCardsProps) {
  return (
    <section
      aria-label={`${provinceName} kesinti istatistikleri`}
      className="
        grid grid-cols-1
        gap-4
        min-[480px]:grid-cols-2
        lg:grid-cols-3
        2xl:grid-cols-6
      "
    >
      <StatCard
        title="Aktif Kesintiler"
        value={summary.totalActive}
        description="Devam eden kesintiler"
        icon={<Activity size={22} />}
        variant="danger"
        loading={loading}
      />

      <StatCard
        title="Planlı Kesintiler"
        value={summary.totalPlanned}
        description="Planlanan çalışmalar"
        icon={<CalendarClock size={22} />}
        variant="warning"
        loading={loading}
      />

      <StatCard
        title="Elektrik Kesintileri"
        value={summary.activeElectric}
        description="Aktif elektrik kesintileri"
        icon={<Zap size={22} />}
        variant="electricity"
        loading={loading}
      />

      <StatCard
        title="Su Kesintileri"
        value={summary.activeWater}
        description="Aktif su kesintileri"
        icon={<Droplets size={22} />}
        variant="water"
        loading={loading}
      />

      <StatCard
        title="Etkilenen İlçeler"
        value={`${summary.affectedDistrictCount} / ${summary.districtCount}`}
        description={`${provinceName} genelinde`}
        icon={<MapPin size={22} />}
        variant="default"
        loading={loading}
      />

      <StatCard
        title="Tamamlanan"
        value={summary.totalCompleted}
        description="Sona eren kesintiler"
        icon={<CircleCheck size={22} />}
        variant="success"
        loading={loading}
      />
    </section>
  );
}
