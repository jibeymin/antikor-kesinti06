"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import {
  Zap,
  Droplets,
  MapPin,
  Activity,
  Info,
  LocateFixed,
} from "lucide-react";

import type { Map as LeafletMap, LayerGroup, GeoJSON } from "leaflet";

import type { FeatureCollection } from "geojson";

import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";

import type {
  DistrictSummary,
  OutageStatus,
  ServiceType,
  ProvinceFilter,
  ProvinceSlug,
} from "@/types/outage";

import {
  getProvinceName,
  getProvinceInfo,
  getDistrictKey,
  getDistrictHref,
} from "@/utils/province";

import { formatDateTR } from "@/utils/outageFormat";

export interface MapOutage {
  id: number;
  province: string;
  provinceSlug: ProvinceSlug;
  districtName: string;
  districtSlug: string;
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
  selectedProvince: ProvinceFilter;
}

interface DistrictDensity {
  total: number;
  active: number;
  planned: number;
  completed: number;
  withoutCoordinates: number;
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
    lon <= 180 &&
    !(lat === 0 && lon === 0)
  );
}

function getInitialView(province: ProvinceFilter): {
  center: [number, number];
  zoom: number;
} {
  const config = getProvinceInfo(province);

  if (config.center) {
    return {
      center: [config.center[0], config.center[1]],
      zoom: config.defaultZoom,
    };
  }

  return {
    center: [38.85, 35.57],
    zoom: 7,
  };
}

function createPopup(title: string, details: string[]) {
  const popup = document.createElement("div");

  popup.className = "outage-map-popup";

  const heading = document.createElement("h3");

  heading.textContent = title;

  popup.appendChild(heading);

  details.forEach((detail) => {
    const paragraph = document.createElement("p");

    paragraph.textContent = detail;

    popup.appendChild(paragraph);
  });

  return popup;
}

export function OutageMap({
  outages,
  districts,
  selectedProvince,
}: OutageMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const markerLayerRef = useRef<LayerGroup | null>(null);

  const boundaryLayerRef = useRef<GeoJSON | null>(null);

  const hasFittedBoundsRef = useRef(false);

  const [mapState, setMapState] = useState<{
    map: LeafletMap;
    L: typeof import("leaflet");
  } | null>(null);

  const [boundaries, setBoundaries] = useState<FeatureCollection | null>(null);

  const [mapError, setMapError] = useState<string | null>(null);

  const [boundaryError, setBoundaryError] = useState<string | null>(null);

  const [boundariesLoading, setBoundariesLoading] = useState(true);

  const [service, setService] = useState<ServiceType | "">("");

  const [status, setStatus] = useState<OutageStatus | "">("aktif");

  const [selectedDistrict, setSelectedDistrict] = useState("");

  const provinceName = getProvinceName(selectedProvince);

  /* =====================================================
     İLÇE SEÇENEKLERİ
     ===================================================== */

  const districtOptions = useMemo(() => {
    return [
      {
        value: "",
        label: "Tüm ilçeler",
      },

      ...[...districts]
        .sort((a, b) => a.name.localeCompare(b.name, "tr-TR"))
        .flatMap((district) => {
          const provinceSlug =
            district.provinceSlug ??
            (selectedProvince === "hepsi" ? null : selectedProvince);

          if (!provinceSlug) {
            return [];
          }

          return [
            {
              value: getDistrictKey(district.slug, provinceSlug),

              label:
                selectedProvince === "hepsi"
                  ? `${district.name} — ${getProvinceName(provinceSlug)}`
                  : district.name,
            },
          ];
        }),
    ];
  }, [districts, selectedProvince]);

  /* =====================================================
     KESİNTİ FİLTRELEME
     ===================================================== */

  const filteredOutages = useMemo(() => {
    return outages.filter((outage) => {
      const matchesService = !service || outage.serviceType === service;

      const matchesStatus = !status || outage.status === status;

      const matchesDistrict =
        !selectedDistrict ||
        getDistrictKey(outage.districtSlug, outage.provinceSlug) ===
          selectedDistrict;

      return matchesService && matchesStatus && matchesDistrict;
    });
  }, [outages, service, status, selectedDistrict]);

  const mappedOutages = useMemo(() => {
    return filteredOutages.filter((outage) =>
      outage.coordinates.some((coordinate) =>
        isValidCoordinate(coordinate.lat, coordinate.lon),
      ),
    );
  }, [filteredOutages]);

  const withoutCoordinates = filteredOutages.length - mappedOutages.length;

  /* =====================================================
     İLÇE KESİNTİ YOĞUNLUĞU
     ===================================================== */

  const districtDensity = useMemo(() => {
    const result = new Map<string, DistrictDensity>();

    for (const outage of filteredOutages) {
      const key = getDistrictKey(outage.districtSlug, outage.provinceSlug);

      const current = result.get(key) ?? {
        total: 0,
        active: 0,
        planned: 0,
        completed: 0,
        withoutCoordinates: 0,
      };

      current.total += 1;

      if (outage.status === "aktif") {
        current.active += 1;
      }

      if (outage.status === "planli") {
        current.planned += 1;
      }

      if (outage.status === "tamamlandi") {
        current.completed += 1;
      }

      const hasCoordinates = outage.coordinates.some((coordinate) =>
        isValidCoordinate(coordinate.lat, coordinate.lon),
      );

      if (!hasCoordinates) {
        current.withoutCoordinates += 1;
      }

      result.set(key, current);
    }

    return result;
  }, [filteredOutages]);

  /* =====================================================
     LEAFLET HARİTASINI OLUŞTUR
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

        const view = getInitialView(selectedProvince);

        const map = L.map(containerRef.current, {
          center: view.center,
          zoom: view.zoom,
          minZoom: 5,
          maxZoom: 18,
          scrollWheelZoom: false,
          preferCanvas: true,
        });

        instance = map;

        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,

          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);

        map.createPane("districtBoundaries");

        const districtPane = map.getPane("districtBoundaries");

        if (districtPane) {
          districtPane.style.zIndex = "350";
        }

        map.createPane("outageMarkers");

        const markerPane = map.getPane("outageMarkers");

        if (markerPane) {
          markerPane.style.zIndex = "450";
        }

        markerLayerRef.current = L.layerGroup().addTo(map);

        observer = new ResizeObserver(() => {
          map.invalidateSize();
        });

        observer.observe(containerRef.current);

        setMapState({
          map,
          L,
        });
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

      boundaryLayerRef.current = null;

      hasFittedBoundsRef.current = false;
    };
  }, [selectedProvince]);

  /* =====================================================
     GEOJSON İLÇE SINIRLARINI YÜKLE
     ===================================================== */

  useEffect(() => {
    const controller = new AbortController();

    async function loadBoundaries() {
      try {
        const response = await fetch(
          `/api/v1/geojson?tip=ilceler&il=${selectedProvince}`,
          {
            signal: controller.signal,
          },
        );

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

        if (controller.signal.aborted) {
          return;
        }

        setBoundaries(geojson as FeatureCollection);

        setBoundaryError(null);
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }

        setBoundaryError(
          error instanceof Error
            ? error.message
            : "İlçe sınırları yüklenemedi.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setBoundariesLoading(false);
        }
      }
    }

    void loadBoundaries();

    return () => {
      controller.abort();
    };
  }, [selectedProvince]);

  /* =====================================================
     İLÇE POLİGONLARI
     ===================================================== */

  useEffect(() => {
    if (!mapState || !boundaries) {
      return;
    }

    const { map, L } = mapState;

    boundaryLayerRef.current?.remove();

    const layer = L.geoJSON(boundaries, {
      pane: "districtBoundaries",

      filter: (feature) =>
        feature.geometry?.type === "Polygon" ||
        feature.geometry?.type === "MultiPolygon",

      style: (feature) => {
        const properties = feature?.properties;

        const provinceSlug = properties?.provinceSlug ?? selectedProvince;

        const key = `${provinceSlug}:${properties?.slug}`;

        const density = districtDensity.get(key);

        const active = density?.active ?? 0;

        const planned = density?.planned ?? 0;

        const completed = density?.completed ?? 0;

        const total = density?.total ?? 0;

        const fillColor =
          active > 0
            ? "#E11D48"
            : planned > 0
              ? "#F59E0B"
              : completed > 0
                ? "#10B981"
                : "#00082D";

        const fillOpacity =
          total >= 10 ? 0.55 : total >= 5 ? 0.4 : total > 0 ? 0.25 : 0.06;

        const isSelected = selectedDistrict === key;

        return {
          color: isSelected ? "#38BDF8" : "#64748B",

          weight: isSelected ? 3 : 1.4,

          opacity: 0.8,

          fillColor,

          fillOpacity,
        };
      },

      onEachFeature: (feature, featureLayer) => {
        const properties = feature.properties;

        if (!properties) {
          return;
        }

        const rawProvince = properties.provinceSlug ?? selectedProvince;

        if (rawProvince !== "ankara" && rawProvince !== "adiyaman") {
          return;
        }

        const provinceSlug: ProvinceSlug = rawProvince;

        const slug = String(properties.slug ?? "");

        const districtName = String(properties.name ?? "İlçe");

        const key = getDistrictKey(slug, provinceSlug);

        const density = districtDensity.get(key);

        const popup = createPopup(
          `${districtName} — ${getProvinceName(provinceSlug)}`,
          [
            `Aktif kesinti: ${density?.active ?? 0}`,
            `Planlı kesinti: ${density?.planned ?? 0}`,
            `Tamamlanan: ${density?.completed ?? 0}`,
            `Toplam eşleşen kayıt: ${density?.total ?? 0}`,
            `Nokta koordinatı olmayan: ${density?.withoutCoordinates ?? 0}`,
          ],
        );

        if (slug) {
          const link = document.createElement("a");

          link.href = getDistrictHref(slug, provinceSlug);

          link.textContent = "İlçe detaylarını görüntüle →";

          link.style.display = "block";

          link.style.marginTop = "12px";

          link.style.fontWeight = "700";

          link.style.color = "var(--text-primary)";

          popup.appendChild(link);
        }

        featureLayer.bindPopup(popup, {
          maxWidth: 300,
        });

        const tooltip = document.createElement("span");

        tooltip.textContent = `${districtName} — ${getProvinceName(provinceSlug)}`;

        featureLayer.bindTooltip(tooltip, {
          sticky: true,
        });
      },
    }).addTo(map);

    boundaryLayerRef.current = layer;

    if (!hasFittedBoundsRef.current) {
      hasFittedBoundsRef.current = true;

      const bounds = layer.getBounds();

      if (selectedProvince === "hepsi" && bounds.isValid()) {
        map.fitBounds(bounds, {
          padding: [24, 24],
          maxZoom: 10,
        });
      }
    }

    return () => {
      layer.remove();

      if (boundaryLayerRef.current === layer) {
        boundaryLayerRef.current = null;
      }
    };
  }, [
    mapState,
    boundaries,
    districtDensity,
    selectedProvince,
    selectedDistrict,
  ]);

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
          pane: "outageMarkers",
          radius: 7,
          color: "#FFFFFF",
          weight: 2,

          fillColor: serviceColors[outage.serviceType],

          fillOpacity: 0.95,
        });

        const popup = createPopup(
          `${outage.districtName} — ${getProvinceName(outage.provinceSlug)}`,
          [
            coordinate.name,

            `Hizmet: ${outage.serviceType === "elektrik" ? "Elektrik" : "Su"}`,

            `Durum: ${statusLabels[outage.status]}`,

            `Sebep: ${outage.cause ?? "Belirtilmedi"}`,

            `Başlangıç: ${formatDateTR(outage.startsAt)}`,

            `Tahmini bitiş: ${formatDateTR(outage.estimatedEndAt)}`,
          ],
        );

        marker.bindPopup(popup, {
          maxWidth: 300,
        });

        marker.addTo(markerLayer);
      });
    });
  }, [mapState, mappedOutages]);

  /* =====================================================
     HARİTAYI MERKEZLE
     ===================================================== */

  function resetMapView() {
    if (!mapState) {
      return;
    }

    const { map } = mapState;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (selectedProvince === "hepsi") {
      const bounds = boundaryLayerRef.current?.getBounds();

      if (bounds?.isValid()) {
        map.fitBounds(bounds, {
          padding: [24, 24],
          maxZoom: 10,
          animate: !reduceMotion,
        });

        return;
      }
    }

    const view = getInitialView(selectedProvince);

    if (reduceMotion) {
      map.setView(view.center, view.zoom);

      return;
    }

    map.flyTo(view.center, view.zoom, {
      duration: 0.8,
    });
  }

  function resetFilters() {
    setSelectedDistrict("");
    setService("");
    setStatus("aktif");
  }

  /* =====================================================
     ARAYÜZ
     ===================================================== */

  return (
    <div className="space-y-5">
      {/* FİLTRELER */}

      <Card padding="lg">
        <div
          className="
            mb-5 flex flex-wrap
            items-center justify-between
            gap-3
          "
        >
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Harita filtreleri
            </h2>

            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {provinceName} kesinti kayıtlarını filtreleyin.
            </p>
          </div>

          <Button variant="secondary" size="sm" onClick={resetFilters}>
            Filtreleri sıfırla
          </Button>
        </div>

        <div
          className="
            grid grid-cols-1 gap-4
            md:grid-cols-3
          "
        >
          <Select
            label="İlçe"
            value={selectedDistrict}
            leftIcon={<MapPin size={18} />}
            options={districtOptions}
            onChange={(event) => setSelectedDistrict(event.target.value)}
          />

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
          <div>
            <div
              className="
                flex items-center gap-2
                text-sm font-semibold
                text-[var(--text-primary)]
              "
            >
              <MapPin size={19} />
              {provinceName} kesinti konumları
            </div>

            <p
              aria-live="polite"
              className="
                mt-1 text-xs
                text-[var(--text-muted)]
              "
            >
              {filteredOutages.length} eşleşen kayıt
              {" • "}
              {mappedOutages.length} nokta verili kesinti
            </p>
          </div>

          <Button
            variant="secondary"
            size="sm"
            disabled={!mapState}
            leftIcon={<LocateFixed size={16} />}
            onClick={resetMapView}
          >
            Haritayı merkezle
          </Button>
        </div>

        <div className="relative isolate">
          <div
            ref={containerRef}
            aria-label={`${provinceName} kesinti haritası`}
            className="
              antikor-map z-0
              h-[420px] w-full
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

          {mapState && boundariesLoading && (
            <div
              className="
                  pointer-events-none
                  absolute bottom-8 left-3
                  z-10 rounded-xl border
                  border-[var(--border-subtle)]
                  bg-[var(--bg-surface)]
                  px-3 py-2 text-xs
                  text-[var(--text-muted)]
                  shadow-sm
                "
            >
              İlçe sınırları yükleniyor...
            </div>
          )}
        </div>

        {/* HARİTA AÇIKLAMALARI */}

        <div
          className="
            flex flex-wrap gap-5 p-4
            text-xs
            text-[var(--text-muted)]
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
            <span
              className="
                h-3 w-3 rounded-sm
                bg-[var(--status-active)]
              "
            />
            Aktif kesinti
          </span>

          <span className="flex items-center gap-2">
            <span
              className="
                h-3 w-3 rounded-sm
                bg-[var(--status-planned)]
              "
            />
            Planlı çalışma
          </span>

          <span className="flex items-center gap-2">
            <span
              className="
                h-3 w-3 rounded-sm
                bg-[var(--status-completed)]
              "
            />
            Tamamlanan
          </span>
        </div>
      </Card>

      {/* KONUM BİLGİSİ */}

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
            {withoutCoordinates > 0 ? (
              <>
                <strong className="text-[var(--text-primary)]">
                  {withoutCoordinates} kesinti kaydında
                </strong>{" "}
                geçerli nokta koordinatı bulunmuyor. Bu kayıtlar, ilçe poligonu
                mevcutsa yoğunluk hesabına dahil edilir.
              </>
            ) : (
              <>
                Seçili filtrelerle eşleşen koordinatsız kesinti kaydı
                bulunmuyor.
              </>
            )}

            <p className="mt-2">
              İlçe poligonları kesinti yoğunluğunu temsil eder. Kesintinin kesin
              etki sınırlarını göstermez.
            </p>
          </div>
        </div>
      </Card>

      {boundaryError && (
        <div
          role="alert"
          className="
            rounded-xl border
            border-[var(--status-active)]
            bg-[var(--status-active-bg)]
            p-4 text-sm
            text-[var(--text-primary)]
          "
        >
          {boundaryError}
        </div>
      )}
    </div>
  );
}
