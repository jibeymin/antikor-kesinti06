import Link from "next/link";

import {
  MapPin,
  ArrowRight,
  Activity,
  CalendarClock,
  CircleCheck,
  Zap,
  Droplets,
} from "lucide-react";

import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

import type { DistrictSummary } from "@/types/outage";
import {
  getDistrictHref,
  getProvinceName,
  getProvinceLabel,
} from "@/utils/province";

interface DistrictCardProps {
  district: DistrictSummary;
  showProvince?: boolean;
}

export function DistrictCard({
  district,
  showProvince = true,
}: DistrictCardProps) {
  const provinceSlug = district.provinceSlug ?? "ankara";

  const provinceName = getProvinceName(provinceSlug);

  const provinceLabel = getProvinceLabel(provinceSlug);

  return (
    <Card
      hoverable
      padding="none"
      className="flex h-full flex-col overflow-hidden"
    >
      <div
        className="h-1 w-full"
        style={{
          backgroundColor:
            district.activeCount > 0
              ? "var(--status-active)"
              : district.plannedCount > 0
                ? "var(--status-planned)"
                : "var(--border-subtle)",
        }}
      />

      <div className="flex flex-1 flex-col p-5">
        {/* İLÇE BAŞLIĞI */}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="
              flex h-11 w-11 shrink-0
              items-center justify-center
              rounded-xl
              bg-[var(--bg-surface-elevated)]
              text-[var(--text-primary)]
            "
            >
              <MapPin size={21} />
            </div>

            <div>
              <h2
                className="
                text-lg font-extrabold
                text-[var(--text-primary)]
              "
              >
                {district.name}
              </h2>
              {showProvince && (
                <div
                  className="
      mt-1.5 inline-flex
      items-center gap-1.5
      rounded-md border
      border-[var(--border-subtle)]
      bg-[var(--bg-surface-elevated)]
      px-2 py-1
      text-[10px] font-semibold
      text-[var(--text-primary)]
    "
                >
                  <span
                    className="
        rounded border
        border-[var(--border-strong)]
        px-1 py-0.5
        font-extrabold
      "
                  >
                    {provinceLabel}
                  </span>

                  {provinceName}
                </div>
              )}
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {district.neighborhoodCount} mahalle
              </p>
            </div>
          </div>

          {district.activeCount > 0 ? (
            <Badge variant="aktif">Aktif kesinti</Badge>
          ) : district.plannedCount > 0 ? (
            <Badge variant="planli">Planlı çalışma</Badge>
          ) : (
            <Badge variant="neutral">Aktif kayıt yok</Badge>
          )}
        </div>

        {/* İSTATİSTİKLER */}

        <div
          className="
          mt-5 grid grid-cols-3 gap-2
          rounded-xl
          bg-[var(--bg-surface-elevated)]
          p-3
        "
        >
          <div className="min-w-0">
            <Activity size={17} className="mb-2 text-[var(--status-active)]" />

            <p className="text-xl font-extrabold text-[var(--text-primary)]">
              {district.activeCount}
            </p>

            <p className="mt-1 text-xs text-[var(--text-muted)]">Aktif</p>
          </div>

          <div className="min-w-0">
            <CalendarClock
              size={17}
              className="mb-2 text-[var(--status-planned)]"
            />

            <p className="text-xl font-extrabold text-[var(--text-primary)]">
              {district.plannedCount}
            </p>

            <p className="mt-1 text-xs text-[var(--text-muted)]">Planlı</p>
          </div>

          <div className="min-w-0">
            <CircleCheck
              size={17}
              className="mb-2 text-[var(--status-completed)]"
            />

            <p className="text-xl font-extrabold text-[var(--text-primary)]">
              {district.completedCount}
            </p>

            <p className="mt-1 text-xs text-[var(--text-muted)]">Biten</p>
          </div>
        </div>

        {/* HİZMET TİPLERİ */}

        <div
          className="
          mt-4 flex flex-wrap items-center
          gap-4 text-xs
          text-[var(--text-muted)]
        "
        >
          <span className="inline-flex items-center gap-2">
            <Zap size={16} className="text-[var(--service-electricity)]" />
            Elektrik: {district.electricCount}
          </span>

          <span className="inline-flex items-center gap-2">
            <Droplets size={16} className="text-[var(--service-water)]" />
            Su: {district.waterCount}
          </span>
        </div>

        {/* DETAY BAĞLANTISI */}

        <div className="mt-auto pt-5">
          <Link
            href={getDistrictHref(district.slug, provinceSlug)}
            className="
              flex min-h-11 w-full
              items-center justify-between
              gap-3 rounded-xl border
              border-[var(--border-subtle)]
              bg-[var(--bg-surface-elevated)]
              px-4 py-3 text-sm font-semibold
              text-[var(--text-primary)]
              transition-colors
              hover:border-[var(--border-strong)]
            "
          >
            İlçeyi incele
            <ArrowRight size={17} />
          </Link>
        </div>
      </div>
    </Card>
  );
}
