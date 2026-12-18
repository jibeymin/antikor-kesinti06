import {
  CalendarClock,
  ChevronDown,
  Clock3,
  ExternalLink,
  MapPin,
  Navigation,
  Info,
} from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

import { formatDateTR, formatDuration } from "@/utils/outageFormat";

import type { OutageRecord } from "@/types/outage";

interface OutageCardProps {
  outage: OutageRecord;
  showProvince?: boolean;
}
import { getProvinceName, getProvinceLabel } from "@/utils/province";

const statusColors = {
  aktif: "var(--status-active)",
  planli: "var(--status-planned)",
  tamamlandi: "var(--status-completed)",
};

export function OutageCard({ outage, showProvince = false }: OutageCardProps) {
  const neighborhoods =
    outage.neighborhoodNames.length > 0
      ? outage.neighborhoodNames
      : outage.neighborhoodName
        ? [outage.neighborhoodName]
        : [];

  const visibleNeighborhoods = neighborhoods.slice(0, 3).join(", ");

  const remainingNeighborhoods = Math.max(0, neighborhoods.length - 3);

  const addressCount =
    outage.streets.length +
    outage.avenues.length +
    outage.boulevards.length +
    outage.places.length;

  const hasDetails = Boolean(
    outage.rawArea ||
    addressCount > 0 ||
    neighborhoods.length > 0 ||
    outage.coordinates.length > 0 ||
    outage.affectedGroups.length > 0,
  );

  const isAdiyaman = outage.provinceSlug === "adiyaman";

  const provider =
    outage.provider?.name?.trim() ||
    (isAdiyaman
      ? outage.serviceType === "elektrik"
        ? "AKEDAŞ"
        : "Su kurumu belirtilmedi"
      : outage.serviceType === "elektrik"
        ? "Başkent EDAŞ"
        : "ASKİ");

  const provinceName = getProvinceName(outage.provinceSlug);

  const provinceLabel = getProvinceLabel(outage.provinceSlug);

  return (
    <article className="min-w-0">
      <Card
        hoverable
        padding="none"
        className="flex h-full flex-col overflow-hidden"
      >
        {/* DURUM ÇİZGİSİ */}

        <div
          aria-hidden="true"
          className="h-1 w-full"
          style={{
            backgroundColor: statusColors[outage.status],
          }}
        />

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          {/* ROZETLER */}

          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant={outage.serviceType} />

            <Badge variant={outage.status} />

            {showProvince && (
              <span
                className="
                  inline-flex
                  items-center
                  gap-1.5
                  rounded-lg
                  border
                  border-[var(--border-subtle)]
                  bg-[var(--bg-surface-elevated)]
                  px-2.5
                  py-1.5
                  text-[11px]
                  font-semibold
                  text-[var(--text-primary)]
                "
              >
                <span
                  className="
                    rounded
                    border
                    border-[var(--border-subtle)]
                    px-1.5
                    py-0.5
                    text-[10px]
                    font-extrabold
                  "
                >
                  {provinceLabel}
                </span>

                {provinceName}
              </span>
            )}

            <Badge variant="kurum" className="sm:ml-auto">
              {provider}
            </Badge>
          </div>

          {/* İLÇE VE MAHALLE */}

          <div className="flex items-start gap-3">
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

            <div className="min-w-0">
              <h3
                className="
                  text-xl font-extrabold
                  tracking-tight
                  text-[var(--text-primary)]
                "
              >
                {outage.districtName}
              </h3>

              <p
                className="
                  mt-1 text-sm leading-6
                  text-[var(--text-muted)]
                "
              >
                {visibleNeighborhoods || "Mahalle bilgisi belirtilmedi"}

                {remainingNeighborhoods > 0 &&
                  ` (+${remainingNeighborhoods} mahalle)`}
              </p>
            </div>
          </div>

          {/* KESİNTİ SEBEBİ */}

          <div
            className="
              mt-5 rounded-xl
              bg-[var(--bg-surface-elevated)]
              p-4
            "
          >
            <div
              className="
                mb-2 flex items-center gap-2
                text-xs font-semibold
                text-[var(--text-muted)]
              "
            >
              <Info size={15} />
              Kesinti sebebi
            </div>

            <p
              className="
                break-words text-sm leading-6
                text-[var(--text-primary)]
              "
            >
              {outage.cause || "Kesinti sebebi belirtilmedi."}
            </p>
          </div>

          {/* TARİH BİLGİLERİ */}

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div
              className="
                rounded-xl border
                border-[var(--border-subtle)]
                p-3
              "
            >
              <div
                className="
                  flex items-center gap-2
                  text-xs
                  text-[var(--text-muted)]
                "
              >
                <CalendarClock size={15} />
                Başlangıç
              </div>

              <p
                className="
                  mt-2 text-sm font-semibold
                  text-[var(--text-primary)]
                "
              >
                {formatDateTR(outage.startsAt)}
              </p>
            </div>

            <div
              className="
                rounded-xl border
                border-[var(--border-subtle)]
                p-3
              "
            >
              <div
                className="
                  flex items-center gap-2
                  text-xs
                  text-[var(--text-muted)]
                "
              >
                <Clock3 size={15} />

                {outage.endedAt ? "Bitiş" : "Tahmini bitiş"}
              </div>

              <p
                className="
                  mt-2 text-sm font-semibold
                  text-[var(--text-primary)]
                "
              >
                {formatDateTR(outage.endedAt ?? outage.estimatedEndAt)}
              </p>
            </div>
          </div>

          {/* KESİNTİ SÜRESİ */}

          <div
            className="
              mt-4 flex items-center gap-2
              text-sm
              text-[var(--text-muted)]
            "
          >
            <Clock3 size={16} />

            <span>
              Süre:{" "}
              <strong className="text-[var(--text-primary)]">
                {formatDuration(outage.durationMinutes)}
              </strong>
            </span>
          </div>

          {/* DETAYLAR */}

          <div className="mt-auto pt-5">
            <div
              className="
                border-t
                border-[var(--border-subtle)]
                pt-4
              "
            >
              <details className="group">
                <summary
                  className="
                    flex cursor-pointer
                    list-none items-center
                    justify-between gap-3
                    rounded-xl
                    border
                    border-[var(--border-subtle)]
                    bg-[var(--bg-surface-elevated)]
                    px-4 py-3
                    text-sm font-semibold
                    text-[var(--text-primary)]
                    [&::-webkit-details-marker]:hidden
                  "
                >
                  <span className="flex items-center gap-2">
                    <Navigation size={16} />
                    Sokak ve detaylar
                    {addressCount > 0 && ` (${addressCount})`}
                  </span>

                  <ChevronDown
                    size={18}
                    className="
                      shrink-0 transition-transform
                      group-open:rotate-180
                    "
                  />
                </summary>

                <div
                  className="
                    mt-3 space-y-4
                    rounded-xl
                    bg-[var(--bg-surface-elevated)]
                    p-4
                    text-sm
                    text-[var(--text-muted)]
                  "
                >
                  {outage.rawArea && (
                    <DetailSection
                      title="Etkilenen alan"
                      content={outage.rawArea}
                    />
                  )}

                  {neighborhoods.length > 0 && (
                    <DetailSection
                      title="Mahalleler"
                      content={neighborhoods.join(", ")}
                    />
                  )}

                  {outage.streets.length > 0 && (
                    <DetailSection
                      title="Sokaklar"
                      content={outage.streets.join(", ")}
                    />
                  )}

                  {outage.avenues.length > 0 && (
                    <DetailSection
                      title="Caddeler"
                      content={outage.avenues.join(", ")}
                    />
                  )}

                  {outage.boulevards.length > 0 && (
                    <DetailSection
                      title="Bulvarlar"
                      content={outage.boulevards.join(", ")}
                    />
                  )}

                  {outage.places.length > 0 && (
                    <DetailSection
                      title="Diğer konumlar"
                      content={outage.places.join(", ")}
                    />
                  )}

                  {/* MAHALLE BAZLI ADRESLER */}

                  {outage.affectedGroups.length > 0 && (
                    <div className="space-y-3">
                      <h4
                        className="
                          font-bold
                          text-[var(--text-primary)]
                        "
                      >
                        Mahalle bazlı adresler
                      </h4>

                      {outage.affectedGroups.map((group, index) => (
                        <div
                          key={`${group.mahalle}-${index}`}
                          className="
                              space-y-2 rounded-xl
                              border
                              border-[var(--border-subtle)]
                              p-3
                            "
                        >
                          <p className="font-semibold text-[var(--text-primary)]">
                            {group.mahalle}
                            {group.koy && " (Köy)"}
                          </p>

                          {group.sokaklar.length > 0 && (
                            <DetailSection
                              title="Sokaklar"
                              content={group.sokaklar.join(", ")}
                            />
                          )}

                          {group.caddeler.length > 0 && (
                            <DetailSection
                              title="Caddeler"
                              content={group.caddeler.join(", ")}
                            />
                          )}

                          {group.bulvarlar.length > 0 && (
                            <DetailSection
                              title="Bulvarlar"
                              content={group.bulvarlar.join(", ")}
                            />
                          )}

                          {group.yerler.length > 0 && (
                            <DetailSection
                              title="Yerler"
                              content={group.yerler.join(", ")}
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* KOORDİNATLAR */}

                  {outage.coordinates.length > 0 && (
                    <div className="space-y-2">
                      <h4
                        className="
                          font-bold
                          text-[var(--text-primary)]
                        "
                      >
                        Konum bilgileri
                      </h4>

                      {outage.coordinates.map((coordinate, index) => (
                        <a
                          key={`${coordinate.name}-${index}`}
                          href={`https://www.google.com/maps/search/?api=1&query=${coordinate.lat},${coordinate.lon}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="
                              flex items-center
                              justify-between gap-3
                              rounded-xl
                              border
                              border-[var(--border-subtle)]
                              p-3
                              hover:bg-[var(--bg-surface)]
                            "
                        >
                          <div className="min-w-0">
                            <p className="break-words font-semibold text-[var(--text-primary)]">
                              {coordinate.name}
                            </p>

                            <p className="mt-1 text-xs">
                              {coordinate.lat.toFixed(5)},{" "}
                              {coordinate.lon.toFixed(5)}
                            </p>
                          </div>

                          <ExternalLink size={15} className="shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}

                  {!hasDetails && (
                    <p>Bu kesinti için detaylı adres bilgisi bulunmuyor.</p>
                  )}
                </div>
              </details>

              {/* KAYNAK */}

              {outage.sourceUrl && (
                <a
                  href={outage.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    mt-4 inline-flex
                    items-center gap-2
                    text-xs font-medium
                    text-[var(--text-muted)]
                    hover:text-[var(--text-primary)]
                  "
                >
                  Kesinti kaynağını görüntüle
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        </div>
      </Card>
    </article>
  );
}

function DetailSection({ title, content }: { title: string; content: string }) {
  return (
    <div>
      <h4
        className="
          mb-1 text-xs font-bold
          text-[var(--text-primary)]
        "
      >
        {title}
      </h4>

      <p className="break-words leading-6">{content}</p>
    </div>
  );
}
