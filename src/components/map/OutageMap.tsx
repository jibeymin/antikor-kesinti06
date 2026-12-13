"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { Zap, Droplets, MapPin, Activity, Info } from "lucide-react";

import type { Map as LeafletMap, LayerGroup } from "leaflet";

import type { FeatureCollection } from "geojson";

import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";

import type {
  DistrictSummary,
  OutageStatus,
  ServiceType,
} from "@/types/outage";

import { formatDateTR } from "@/utils/outageFormat";

export interface MapOutage {
  id: number;
  districtName: string;
  serviceType: ServiceType;
  status: OutageStatus;
  cause: string | null;
  startsAt: string | null;
  estimatedEndAt: string | null;
  coordinates: {
    name: string;
    lat: number;
    lon: number;
  }[];
}

interface OutageMapProps {
  outages: MapOutage[];
  districts: DistrictSummary[];
}

const serviceColors = {
  elektrik: "#38BDF8",
  su: "#60A5FA",
};

const statusLabels = {
  aktif: "Aktif",
  planli: "Planlı",
  tamamlandi: "Tamamlandı",
};

function isValidCoordinate(lat: number, lon: number) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= -90 &&
    lat <= 90 &&
    lon >= -180 &&
    lon <= 180
  );
}

export function OutageMap({ outages, districts }: OutageMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [mapState, setMapState] = useState<{
    map: LeafletMap;
    L: typeof import("leaflet");
  } | null>(null);

  const markerLayerRef = useRef<LayerGroup | null>(null);

  const [mapError, setMapError] = useState<string | null>(null);

  const [boundaryError, setBoundaryError] = useState<string | null>(null);

  const [service, setService] = useState<ServiceType | "">("");

  const [status, setStatus] = useState<OutageStatus | "">("aktif");

  /* =====================================================
     KESİNTİ FİLTRELEME
     ===================================================== */

  const filteredOutages = useMemo(() => {
    return outages.filter((outage) => {
      const matchesService = !service || outage.serviceType === service;

      const matchesStatus = !status || outage.status === status;

      return matchesService && matchesStatus;
    });
  }, [outages, service, status]);

  const mappedOutages = useMemo(() => {
    return filteredOutages.filter((outage) =>
      outage.coordinates.some((coordinate) =>
        isValidCoordinate(coordinate.lat, coordinate.lon),
      ),
    );
  }, [filteredOutages]);

  /* =====================================================
     HARİTAYI OLUŞTUR
     ===================================================== */

  useEffect(() => {
    let cancelled = false;
    let instance: LeafletMap | null = null;
    let observer: ResizeObserver | null = null;

    async function initializeMap() {
      try {
        const L = await import("leaflet");

        if (cancelled || !containerRef.current) {
          return;
        }

        const map = L.map(containerRef.current, {
          center: [39.9334, 32.8597],
          zoom: 8,
          minZoom: 5,
          maxZoom: 18,
          scrollWheelZoom: false,
        });

        instance = map;

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        markerLayerRef.current = L.layerGroup().addTo(map);

        observer = new ResizeObserver(() => {
          map.invalidateSize();
        });

        observer.observe(containerRef.current);

        setMapState({ map, L });
      } catch {
        if (!cancelled) {
          setMapError("Harita yüklenemedi.");
        }
      }
    }

    void initializeMap();

    return () => {
      cancelled = true;

      observer?.disconnect();
      instance?.remove();

      markerLayerRef.current = null;
    };
  }, []);

  /* =====================================================
     İLÇE SINIRLARINI API'DEN YÜKLE
     ===================================================== */

  useEffect(() => {
    if (!mapState) return;

    const { map, L } = mapState;

    const controller = new AbortController();

    let cancelled = false;
    let boundaryLayer: LayerGroup | null = null;

    async function loadBoundaries() {
      try {
        const response = await fetch("/api/v1/geojson?tip=ilceler", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("İlçe sınırları yüklenemedi.");
        }

        const json = await response.json();
        if (json.ok === false) {
          throw new Error(json.error ?? "İlçe sınırları yüklenemedi.");
        }

        const geojson = json.data ?? json;

        if (
          geojson.type !== "FeatureCollection" ||
          !Array.isArray(geojson.features)
        ) {
          throw new Error("GeoJSON veri biçimi desteklenmiyor.");
        }

        if (cancelled) return;

        const layer = L.geoJSON(geojson as FeatureCollection, {
          filter: (feature) =>
            feature.geometry?.type === "Polygon" ||
            feature.geometry?.type === "MultiPolygon",

          style: (feature) => {
            const slug = feature?.properties?.slug;

            const district = districts.find((item) => item.slug === slug);

            const activeCount = district?.activeCount ?? 0;
            const plannedCount = district?.plannedCount ?? 0;

            const fillColor =
              activeCount > 0
                ? "#E11D48"
                : plannedCount > 0
                  ? "#15275A"
                  : "#00082D";

            const fillOpacity =
              activeCount >= 10
                ? 0.55
                : activeCount >= 5
                  ? 0.4
                  : activeCount > 0
                    ? 0.25
                    : plannedCount > 0
                      ? 0.2
                      : 0.08;

            return {
              color: "#64748B",
              weight: 1.4,
              opacity: 0.8,
              fillColor,
              fillOpacity,
            };
          },
        }).addTo(map);

        boundaryLayer = layer;

        layer.bringToBack();

        const bounds = layer.getBounds();

        if (bounds.isValid()) {
          map.fitBounds(bounds, {
            padding: [20, 20],
            maxZoom: 10,
          });
        }

        setBoundaryError(null);
      } catch (error) {
        if (cancelled || controller.signal.aborted) {
          return;
        }

        setBoundaryError(
          error instanceof Error
            ? error.message
            : "İlçe sınırları yüklenemedi.",
        );
      }
    }

    void loadBoundaries();

    return () => {
      cancelled = true;
      controller.abort();
      boundaryLayer?.remove();
    };
  }, [mapState, districts]);

  /* =====================================================
     KESİNTİ NOKTALARI
     ===================================================== */

  useEffect(() => {
    if (!mapState || !markerLayerRef.current) {
      return;
    }

    const { L } = mapState;

    const markerLayer = markerLayerRef.current;

    markerLayer.clearLayers();

    mappedOutages.forEach((outage) => {
      outage.coordinates.forEach((coordinate) => {
        if (!isValidCoordinate(coordinate.lat, coordinate.lon)) {
          return;
        }

        const marker = L.circleMarker([coordinate.lat, coordinate.lon], {
          radius: 7,
          color: "#FFFFFF",
          weight: 2,
          fillColor: serviceColors[outage.serviceType],
          fillOpacity: 0.95,
        });

        /* Güvenli popup içeriği */

        const popup = document.createElement("div");

        popup.className = "outage-map-popup";

        const title = document.createElement("h3");

        title.textContent = outage.districtName;

        popup.appendChild(title);

        const details = [
          coordinate.name,
          `Hizmet: ${outage.serviceType === "elektrik" ? "Elektrik" : "Su"}`,
          `Durum: ${statusLabels[outage.status]}`,
          `Sebep: ${outage.cause ?? "Belirtilmedi"}`,
          `Başlangıç: ${formatDateTR(outage.startsAt)}`,
          `Tahmini bitiş: ${formatDateTR(outage.estimatedEndAt)}`,
        ];

        details.forEach((detail) => {
          const paragraph = document.createElement("p");

          paragraph.textContent = detail;

          popup.appendChild(paragraph);
        });

        marker.bindPopup(popup, {
          maxWidth: 300,
        });

        marker.addTo(markerLayer);
        marker.bringToFront();
      });
    });
  }, [mapState, mappedOutages]);

  return (
    <div className="space-y-5">
      {/* FİLTRELER */}

      <Card padding="lg">
        <div
          className="
          grid grid-cols-1 gap-4
          sm:grid-cols-2
        "
        >
          <Select
            label="Hizmet türü"
            value={service}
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
            onChange={(event) =>
              setService(event.target.value as ServiceType | "")
            }
          />

          <Select
            label="Kesinti durumu"
            value={status}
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
            onChange={(event) =>
              setStatus(event.target.value as OutageStatus | "")
            }
          />
        </div>
      </Card>

      {/* HARİTA */}

      <Card padding="none" className="overflow-hidden">
        <div
          className="
          flex flex-wrap items-center
          justify-between gap-3
          border-b
          border-[var(--border-subtle)]
          p-4
        "
        >
          <div
            className="
            flex items-center gap-2
            text-sm font-semibold
            text-[var(--text-primary)]
          "
          >
            <MapPin size={19} />
            Ankara kesinti konumları
          </div>

          <span
            aria-live="polite"
            className="
              text-xs
              text-[var(--text-muted)]
            "
          >
            {mappedOutages.length} kesinti haritada gösteriliyor
          </span>
        </div>

        <div className="relative isolate">
          <div
            ref={containerRef}
            aria-label="Ankara kesinti haritası"
            className="
              antikor-map
              z-0
              h-[420px]
              w-full
              sm:h-[550px]
              lg:h-[650px]
            "
          />

          {!mapState && !mapError && (
            <div
              className="
              absolute inset-0 z-10
              flex items-center
              justify-center
              bg-[var(--bg-surface)]
              text-sm
              text-[var(--text-muted)]
            "
            >
              Harita yükleniyor...
            </div>
          )}

          {mapError && (
            <div
              role="alert"
              className="
                absolute inset-0 z-10
                flex items-center
                justify-center
                bg-[var(--bg-surface)]
                text-[var(--text-muted)]
              "
            >
              {mapError}
            </div>
          )}
        </div>

        {/* HARİTA AÇIKLAMALARI */}

        <div
          className="
          flex flex-wrap gap-5 p-4
          text-xs text-[var(--text-muted)]
        "
        >
          <span className="flex items-center gap-2">
            <Zap size={17} className="text-[var(--service-electricity)]" />
            Elektrik
          </span>

          <span className="flex items-center gap-2">
            <Droplets size={17} className="text-[var(--service-water)]" />
            Su
          </span>

          <span className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-sm bg-[#E11D48]" />
            Aktif kesinti bulunan ilçe
          </span>
        </div>
      </Card>

      {/* KONUM BİLGİSİ UYARISI */}

      <Card padding="sm">
        <div
          className="
          flex items-start gap-3
          text-sm leading-6
          text-[var(--text-muted)]
        "
        >
          <Info size={19} className="mt-0.5 shrink-0" />

          <div>
            {filteredOutages.length - mappedOutages.length} kesinti kaydı,
            geçerli koordinat bilgisi bulunmadığı için haritada gösterilemiyor.
            Haritadaki konumlar kesintinin kesin etki sınırlarını
            göstermeyebilir.
          </div>
        </div>
      </Card>

      {boundaryError && (
        <div
          role="alert"
          className="
            badge-active rounded-xl
            border p-4 text-sm
          "
        >
          {boundaryError}
        </div>
      )}
    </div>
  );
}
