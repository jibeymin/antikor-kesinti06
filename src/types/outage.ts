export type ServiceType = "elektrik" | "su";
export type OutageStatus = "aktif" | "planli" | "tamamlandi";
export type ProvinceSlug = "ankara" | "adiyaman";
export type ProvinceFilter = ProvinceSlug | "hepsi";

export interface OutageCoordinate {
  name: string;
  lat: number;
  lon: number;
}

export interface AffectedGroup {
  mahalle: string;
  sokaklar: string[];
  caddeler: string[];
  bulvarlar: string[];
  yerler: string[];
  koy: boolean;
}

export interface OutageProvider {
  name: string;
  attribution: string;
  lastSuccessScrapedAt?: string | null;
}

export interface OutageRecord {
  id: number;
  identityKey: string | null;
  sourcePath: string;
  sourceUrl: string;
  province: string;
  provinceSlug: ProvinceSlug;
  districtId: number | null;
  districtName: string;
  districtSlug: string;
  serviceType: ServiceType;
  status: OutageStatus;
  startsAt: string | null;
  estimatedEndAt: string | null;
  endedAt: string | null;
  durationMinutes: number | null;
  cause: string | null;
  rawArea: string | null;
  neighborhoodName: string | null;
  neighborhoodCount: number;
  neighborhoodNames: string[];
  affectedGroups: AffectedGroup[];
  streets: string[];
  avenues: string[];
  boulevards: string[];
  places: string[];
  coordinates: OutageCoordinate[];
  provider: OutageProvider | null;
  repairProgress: number | null;
  scrapedAt: string | null;
  detailFetchedAt: string | null;
}

export interface DistrictSummary {
  id: number;
  name: string;
  slug: string;
  province?: string;
  provinceSlug?: ProvinceSlug;
  lastCheckedAt: string | null;
  activeCount: number;
  plannedCount: number;
  completedCount: number;
  electricCount: number;
  waterCount: number;
  totalCount: number;
  neighborhoodCount: number;
  neighborhoods: Array<{ name: string; slug: string }>;
}

export interface DistrictWithGeoJson extends DistrictSummary {
  geojson: {
    type: string;
    coordinates: unknown;
  } | null;
}

export interface OutageSummary {
  activeElectric: number;
  activeWater: number;
  totalActive: number;
  totalPlanned: number;
  totalCompleted: number;
  totalOutages: number;
  districtCount: number;
  affectedDistrictCount: number;
  byService: {
    elektrik: {
      aktif: number;
      planli: number;
      tamamlandi: number;
      toplam: number;
    };
    su: {
      aktif: number;
      planli: number;
      tamamlandi: number;
      toplam: number;
    };
  };
}

export interface OutageDatasetMeta {
  province: string;
  provinceSlug: ProvinceSlug | "hepsi";
  source: string;
  syncedAt: string;
  syncDurationMs: number;
  detailEnrichedCount: number;
  schemaVersion: string;
}

export type AnkaraDatasetMeta = OutageDatasetMeta;

export interface OutageDataset {
  meta: OutageDatasetMeta;
  summary: OutageSummary;
  districts: DistrictSummary[];
  outages: OutageRecord[];
}

export type AnkaraDataset = OutageDataset;

export interface DistrictDatasetFile {
  meta: OutageDatasetMeta;
  district: DistrictWithGeoJson;
  outages: OutageRecord[];
}

export interface OutageQueryFilters {
  il?: string;
  ilce?: string;
  servis?: ServiceType;
  durum?: OutageStatus;
  mahalle?: string;
  kurum?: string;
  q?: string;
  baslangic?: string;
  bitis?: string;
  sayfa?: number;
  limit?: number;
  sirala?: "yeni" | "eski" | "bitis";
}

export interface ApiEnvelope<T> {
  ok: boolean;
  meta: {
    syncedAt: string | null;
    source: string;
    total?: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    filters?: Record<string, unknown>;
  };
  data: T;
  error?: string;
}
