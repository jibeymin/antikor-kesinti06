import { getProvinceConfig, type ProvinceConfig } from "@/lib/provinces";
import type {
  AffectedGroup,
  DistrictDatasetFile,
  DistrictSummary,
  DistrictWithGeoJson,
  OutageCoordinate,
  OutageDataset,
  OutageProvider,
  OutageRecord,
  OutageStatus,
  OutageSummary,
  ProvinceSlug,
  ServiceType,
} from "@/types/outage";

const BASE_URL = (process.env.KESINTIVAR_BASE_URL || "https://kesintivar.com").replace(/\/+$/, "");
const USER_AGENT =
  "AntikorAnkaraKesintiBot/1.0 (+https://github.com/antikor-ankara; public-outage-aggregator)";

export class UpstreamBlockedError extends Error {
  readonly status: number;
  readonly url: string;

  constructor(status: number, url: string) {
    super(
      `HTTP ${status} (${url}) — Kaynak site bulut/datacenter IP adresini veya bot isteğini engelledi.`
    );
    this.name = "UpstreamBlockedError";
    this.status = status;
    this.url = url;
  }
}

interface RawInitialData<T = Record<string, unknown>> {
  component?: string;
  props: T;
}

interface RawDistrictRef {
  id: number;
  name: string;
  slug: string;
}

interface RawDistrictMapItem {
  id: number;
  name: string;
  slug: string;
  geojson?: { type: string; coordinates: unknown } | null;
  active_count?: number;
}

interface RawProvinceProps {
  districts?: RawDistrictRef[];
  summary?: {
    activeElectric?: number;
    activeWater?: number;
  };
  district_map?: {
    districts?: RawDistrictMapItem[];
  };
  activeOutages?: RawOutageItem[];
  electricOutages?: { data?: RawOutageItem[] };
  waterOutages?: { data?: RawOutageItem[] };
}

interface RawOutageItem {
  id: number;
  url: string;
  identity_key?: string | null;
  service_type: string;
  status: string;
  starts_at?: string | null;
  estimated_end_at?: string | null;
  ended_at?: string | null;
  cause?: string | null;
  raw_area?: string | null;
  repair_progress?: number | null;
  scraped_at?: string | null;
  district_name?: string | null;
  district_slug?: string | null;
  neighborhood_name?: string | null;
  neighborhood_count?: number | null;
  neighborhood_names?: string[] | null;
  affected_groups?: AffectedGroup[] | null;
  geometry?: {
    points?: Array<{ name?: string; lat?: number; lon?: number }>;
  } | null;
  provider?: {
    name?: string;
    attribution?: string;
    last_success_scraped_at?: string | null;
  } | null;
}

interface RawDistrictProps {
  il?: string;
  ilce?: string;
  last_checked_at?: string | null;
  district?: RawDistrictRef;
  neighborhoods?: Array<{ name: string; slug: string }>;
  outages?: RawOutageItem[];
  historical?: {
    data?: RawOutageItem[];
    next_page_url?: string | null;
  };
  map?: {
    district?: { type: string; coordinates: unknown } | null;
    points?: Array<{
      name?: string;
      lat?: number;
      lon?: number;
      count?: number;
      outages?: Array<{ id: number }>;
    }>;
  };
}

interface RawDetailProps {
  outage?: RawOutageItem;
  district?: RawDistrictRef;
}

export interface ScrapeOptions {
  /** Detay sayfalarını (sokak, cadde, koordinat) çek. Varsayılan: true */
  fetchDetails?: boolean;
  /** Eski tamamlanan kesintiler için mevcut önbellekten detay yeniden kullan */
  existingOutages?: OutageRecord[];
  /** Eşzamanlı istek limiti. Varsayılan: 5 */
  concurrency?: number;
  /** İsteğe bağlı ilerleme günlüğü */
  onProgress?: (message: string) => void;
}

export interface ScrapeResult {
  dataset: OutageDataset;
  districtFiles: DistrictDatasetFile[];
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchTextWithRetry(
  url: string,
  retries = 3,
  timeoutMs = 15000
): Promise<string> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Language": "tr-TR,tr;q=0.9,en;q=0.8",
        },
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          throw new UpstreamBlockedError(response.status, url);
        }
        throw new Error(`HTTP ${response.status} for ${url}`);
      }
      return await response.text();
    } catch (err) {
      lastError = err;
      if (err instanceof UpstreamBlockedError) {
        throw err;
      }
      if (attempt < retries) {
        await sleep(350 * attempt);
      }
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error(`Failed to fetch ${url}`);
}

export function extractInitialData<T = Record<string, unknown>>(
  html: string,
  sourceUrl: string
): RawInitialData<T> {
  const marker = "window.__INITIAL_DATA__=";
  const idx = html.indexOf(marker);
  if (idx === -1) {
    throw new Error(`window.__INITIAL_DATA__ bulunamadı: ${sourceUrl}`);
  }
  const start = idx + marker.length;
  const endMarker = ";</script>";
  const end = html.indexOf(endMarker, start);
  if (end === -1) {
    throw new Error(`__INITIAL_DATA__ sonu bulunamadı: ${sourceUrl}`);
  }
  const jsonText = html.slice(start, end).trim();
  return JSON.parse(jsonText) as RawInitialData<T>;
}

async function fetchInitialData<T>(pathOrUrl: string): Promise<RawInitialData<T>> {
  const url = pathOrUrl.startsWith("http")
    ? pathOrUrl
    : `${BASE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
  const html = await fetchTextWithRetry(url);
  return extractInitialData<T>(html, url);
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;

  async function runWorker(): Promise<void> {
    while (true) {
      const current = cursor++;
      if (current >= items.length) return;
      results[current] = await worker(items[current], current);
    }
  }

  const runners = Array.from(
    { length: Math.min(concurrency, Math.max(1, items.length)) },
    () => runWorker()
  );
  await Promise.all(runners);
  return results;
}

function normalizeServiceType(raw: string | undefined): ServiceType {
  return raw === "su" ? "su" : "elektrik";
}

function normalizeStatus(
  raw: string | undefined,
  startsAt?: string | null,
  estimatedEndAt?: string | null,
  endedAt?: string | null,
  nowMs = Date.now()
): OutageStatus {
  if (raw === "tamamlandi" || endedAt) {
    return "tamamlandi";
  }
  if (raw === "aktif") {
    return "aktif";
  }
  if (startsAt) {
    const startMs = Date.parse(startsAt);
    const endMs = estimatedEndAt ? Date.parse(estimatedEndAt) : null;
    if (
      Number.isFinite(startMs) &&
      startMs <= nowMs &&
      (endMs === null || !Number.isFinite(endMs) || endMs >= nowMs)
    ) {
      return "aktif";
    }
  }
  return "planli";
}

function computeDurationMinutes(
  startsAt: string | null,
  endAt: string | null
): number | null {
  if (!startsAt || !endAt) return null;
  const startMs = Date.parse(startsAt);
  const endMs = Date.parse(endAt);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) {
    return null;
  }
  return Math.round((endMs - startMs) / 60000);
}

function uniqueStrings(values: Array<string | null | undefined>): string[] {
  const set = new Set<string>();
  for (const val of values) {
    const trimmed = typeof val === "string" ? val.trim() : "";
    if (trimmed) set.add(trimmed);
  }
  return Array.from(set);
}

function normalizeProvider(
  raw: RawOutageItem["provider"]
): OutageProvider | null {
  if (!raw?.name) return null;
  return {
    name: raw.name,
    attribution: raw.attribution ?? raw.name,
    lastSuccessScrapedAt: raw.last_success_scraped_at ?? null,
  };
}

function normalizeCoordinates(
  rawPoints: Array<{ name?: string; lat?: number; lon?: number }> | undefined,
  fallbackPoints: OutageCoordinate[] = []
): OutageCoordinate[] {
  const source = rawPoints && rawPoints.length > 0 ? rawPoints : fallbackPoints;
  const dedup = new Map<string, OutageCoordinate>();
  for (const pt of source) {
    if (
      typeof pt.lat === "number" &&
      typeof pt.lon === "number" &&
      Number.isFinite(pt.lat) &&
      Number.isFinite(pt.lon)
    ) {
      const name = pt.name?.trim() || "Bölge";
      const key = `${name}:${pt.lat.toFixed(6)},${pt.lon.toFixed(6)}`;
      if (!dedup.has(key)) {
        dedup.set(key, { name, lat: pt.lat, lon: pt.lon });
      }
    }
  }
  return Array.from(dedup.values());
}

function flattenAffectedGroups(groups: AffectedGroup[] | null | undefined) {
  const list = Array.isArray(groups) ? groups : [];
  return {
    affectedGroups: list,
    streets: uniqueStrings(list.flatMap((g) => g.sokaklar ?? [])),
    avenues: uniqueStrings(list.flatMap((g) => g.caddeler ?? [])),
    boulevards: uniqueStrings(list.flatMap((g) => g.bulvarlar ?? [])),
    places: uniqueStrings(list.flatMap((g) => g.yerler ?? [])),
  };
}

function buildOutageRecord(
  raw: RawOutageItem,
  district: RawDistrictRef,
  province: ProvinceConfig,
  detail: RawOutageItem | null,
  cached: OutageRecord | null,
  fallbackCoords: OutageCoordinate[],
  detailFetchedAt: string | null
): OutageRecord {
  const source = detail ?? raw;
  const startsAt = source.starts_at ?? raw.starts_at ?? null;
  const estimatedEndAt = source.estimated_end_at ?? raw.estimated_end_at ?? null;
  const endedAt = source.ended_at ?? raw.ended_at ?? null;
  const status = normalizeStatus(
    source.status ?? raw.status,
    startsAt,
    estimatedEndAt,
    endedAt
  );
  const effectiveEnd = endedAt ?? estimatedEndAt;

  const affectedGroupsSource =
    detail?.affected_groups ??
    raw.affected_groups ??
    cached?.affectedGroups ??
    [];
  const flattened = flattenAffectedGroups(affectedGroupsSource);

  const neighborhoodNames = uniqueStrings([
    ...(raw.neighborhood_names ?? []),
    ...(detail?.neighborhood_names ?? []),
    ...flattened.affectedGroups.map((g) => g.mahalle),
    raw.neighborhood_name,
  ]);

  const detailPoints = detail?.geometry?.points;
  const coordinates = normalizeCoordinates(
    detailPoints,
    cached?.coordinates?.length ? cached.coordinates : fallbackCoords
  );

  const sourcePath = raw.url.startsWith("/") ? raw.url : `/${raw.url}`;

  return {
    id: raw.id,
    identityKey: raw.identity_key ?? detail?.identity_key ?? cached?.identityKey ?? null,
    sourcePath,
    sourceUrl: `${BASE_URL}${sourcePath}`,
    province: province.name,
    provinceSlug: province.slug,
    districtId: district.id ?? null,
    districtName: raw.district_name ?? district.name,
    districtSlug: raw.district_slug ?? district.slug,
    serviceType: normalizeServiceType(source.service_type ?? raw.service_type),
    status,
    startsAt,
    estimatedEndAt,
    endedAt,
    durationMinutes: computeDurationMinutes(startsAt, effectiveEnd),
    cause: detail?.cause ?? raw.cause ?? cached?.cause ?? null,
    rawArea: detail?.raw_area ?? raw.raw_area ?? cached?.rawArea ?? null,
    neighborhoodName:
      raw.neighborhood_name ??
      neighborhoodNames[0] ??
      cached?.neighborhoodName ??
      null,
    neighborhoodCount:
      raw.neighborhood_count ??
      (neighborhoodNames.length || 0),
    neighborhoodNames,
    affectedGroups: flattened.affectedGroups,
    streets: flattened.streets,
    avenues: flattened.avenues,
    boulevards: flattened.boulevards,
    places: flattened.places,
    coordinates,
    provider: normalizeProvider(detail?.provider ?? raw.provider) ?? cached?.provider ?? null,
    repairProgress:
      detail?.repair_progress ??
      raw.repair_progress ??
      cached?.repairProgress ??
      null,
    scrapedAt: detail?.scraped_at ?? raw.scraped_at ?? cached?.scrapedAt ?? null,
    detailFetchedAt: detail
      ? detailFetchedAt
      : cached?.detailFetchedAt ?? null,
  };
}

function buildSummary(
  outages: OutageRecord[],
  districts: DistrictSummary[]
): OutageSummary {
  let activeElectric = 0;
  let activeWater = 0;
  let plannedElectric = 0;
  let plannedWater = 0;
  let completedElectric = 0;
  let completedWater = 0;

  for (const item of outages) {
    if (item.serviceType === "elektrik") {
      if (item.status === "aktif") activeElectric++;
      else if (item.status === "planli") plannedElectric++;
      else completedElectric++;
    } else {
      if (item.status === "aktif") activeWater++;
      else if (item.status === "planli") plannedWater++;
      else completedWater++;
    }
  }

  return {
    activeElectric,
    activeWater,
    totalActive: activeElectric + activeWater,
    totalPlanned: plannedElectric + plannedWater,
    totalCompleted: completedElectric + completedWater,
    totalOutages: outages.length,
    districtCount: districts.length,
    affectedDistrictCount: districts.filter(
      (d) => d.activeCount > 0 || d.plannedCount > 0
    ).length,
    byService: {
      elektrik: {
        aktif: activeElectric,
        planli: plannedElectric,
        tamamlandi: completedElectric,
        toplam: activeElectric + plannedElectric + completedElectric,
      },
      su: {
        aktif: activeWater,
        planli: plannedWater,
        tamamlandi: completedWater,
        toplam: activeWater + plannedWater + completedWater,
      },
    },
  };
}

/**
 * Belirtilen il ve tüm ilçe sayfalarından kesintileri çeker,
 * detay sayfalarıyla (mahalle/sokak/cadde/koordinat) zenginleştirir.
 */
export async function scrapeProvinceOutages(
  provinceSlug: ProvinceSlug,
  options: ScrapeOptions = {}
): Promise<ScrapeResult> {
  const province = getProvinceConfig(provinceSlug);
  const startedAt = Date.now();
  const fetchDetails = options.fetchDetails ?? true;
  const concurrency = options.concurrency ?? 5;
  const log = options.onProgress ?? (() => {});

  const cachedById = new Map<number, OutageRecord>();
  for (const item of options.existingOutages ?? []) {
    cachedById.set(item.id, item);
  }

  log(`${province.name} ana sayfası çekiliyor...`);
  const provinceInit = await fetchInitialData<RawProvinceProps>(province.sourcePath);
  const provinceProps = provinceInit.props;
  const districts = provinceProps.districts ?? [];

  if (districts.length === 0) {
    throw new Error(
      `${province.name} ilçe listesi ${province.sourceUrl} üzerinden alınamadı.`
    );
  }

  const geoJsonBySlug = new Map<
    string,
    { type: string; coordinates: unknown } | null
  >();
  for (const item of provinceProps.district_map?.districts ?? []) {
    geoJsonBySlug.set(item.slug, item.geojson ?? null);
  }

  log(`${districts.length} ilçe sayfası taranıyor...`);
  const districtPages = await mapWithConcurrency(
    districts,
    concurrency,
    async (district) => {
      const init = await fetchInitialData<RawDistrictProps>(
        `${province.sourcePath}/${district.slug}`
      );
      return { district, props: init.props };
    }
  );

  // İlçelerdeki aktif/planlı ve son tamamlanan kesintileri tekilleştirerek topla
  interface PendingOutage {
    raw: RawOutageItem;
    district: RawDistrictRef;
    fallbackCoords: OutageCoordinate[];
  }

  const pendingById = new Map<number, PendingOutage>();
  const districtCoordMapBySlug = new Map<
    string,
    Map<number, OutageCoordinate[]>
  >();

  for (const { district, props } of districtPages) {
    const coordByOutageId = new Map<number, OutageCoordinate[]>();
    for (const pt of props.map?.points ?? []) {
      if (typeof pt.lat !== "number" || typeof pt.lon !== "number") continue;
      const coord: OutageCoordinate = {
        name: pt.name ?? district.name,
        lat: pt.lat,
        lon: pt.lon,
      };
      for (const o of pt.outages ?? []) {
        const list = coordByOutageId.get(o.id) ?? [];
        list.push(coord);
        coordByOutageId.set(o.id, list);
      }
    }
    districtCoordMapBySlug.set(district.slug, coordByOutageId);

    if (!geoJsonBySlug.get(district.slug) && props.map?.district) {
      geoJsonBySlug.set(district.slug, props.map.district);
    }

    const combined = [
      ...(props.outages ?? []),
      ...(props.historical?.data ?? []),
    ];

    for (const raw of combined) {
      if (!raw?.id || !raw?.url) continue;
      if (!pendingById.has(raw.id)) {
        pendingById.set(raw.id, {
          raw,
          district,
          fallbackCoords: coordByOutageId.get(raw.id) ?? [],
        });
      }
    }
  }

  // İl ana sayfasındaki özet akıştan eksik kalmış kayıt varsa ekle
  const districtBySlug = new Map(districts.map((d) => [d.slug, d]));
  const provinceFeed = [
    ...(provinceProps.activeOutages ?? []),
    ...(provinceProps.electricOutages?.data ?? []),
    ...(provinceProps.waterOutages?.data ?? []),
  ];
  for (const raw of provinceFeed) {
    if (!raw?.id || !raw?.url || pendingById.has(raw.id)) continue;
    const slug = raw.district_slug ?? raw.url.split("/")[2] ?? "";
    const district = districtBySlug.get(slug);
    if (!district) continue;
    const coordMap = districtCoordMapBySlug.get(district.slug);
    pendingById.set(raw.id, {
      raw,
      district,
      fallbackCoords: coordMap?.get(raw.id) ?? [],
    });
  }

  const pendingList = Array.from(pendingById.values());
  log(`Toplam ${pendingList.length} tekil kesinti bulundu.`);

  // Detay sayfası çekimi: aktif/planlı olanlar her zaman güncellenir;
  // tamamlanmış ve önbellekte detayı mevcut olanlar yeniden çekilmez.
  const toFetchDetails = fetchDetails
    ? pendingList.filter(({ raw }) => {
        const cached = cachedById.get(raw.id);
        const status = normalizeStatus(
          raw.status,
          raw.starts_at,
          raw.estimated_end_at,
          raw.ended_at
        );
        if (!cached || !cached.detailFetchedAt) return true;
        if (status !== "tamamlandi") return true;
        if (cached.status !== status) return true;
        if (raw.scraped_at && cached.scrapedAt !== raw.scraped_at) return true;
        return false;
      })
    : [];

  const detailById = new Map<number, RawOutageItem>();
  let detailEnrichedCount = 0;

  if (toFetchDetails.length > 0) {
    log(
      `${toFetchDetails.length} kesinti için detay sayfası (sokak/cadde/koordinat) çekiliyor...`
    );
    await mapWithConcurrency(toFetchDetails, concurrency, async ({ raw }) => {
      try {
        const init = await fetchInitialData<RawDetailProps>(raw.url);
        if (init.props?.outage) {
          detailById.set(raw.id, init.props.outage);
          detailEnrichedCount++;
        }
      } catch (err) {
        log(
          `Uyarı: Detay alınamadı (${raw.id}): ${err instanceof Error ? err.message : String(err)}`
        );
      }
    });
  }

  const syncedAt = new Date().toISOString();
  const outages: OutageRecord[] = pendingList
    .map(({ raw, district, fallbackCoords }) =>
      buildOutageRecord(
        raw,
        district,
        province,
        detailById.get(raw.id) ?? null,
        cachedById.get(raw.id) ?? null,
        fallbackCoords,
        syncedAt
      )
    )
    .sort((a, b) => {
      // Öncelik: aktif -> planli -> tamamlandi, sonra en yeni startsAt
      const rank = { aktif: 0, planli: 1, tamamlandi: 2 };
      const rDiff = rank[a.status] - rank[b.status];
      if (rDiff !== 0) return rDiff;
      const tA = a.startsAt ? Date.parse(a.startsAt) : 0;
      const tB = b.startsAt ? Date.parse(b.startsAt) : 0;
      return tB - tA;
    });

  // İlçe özetlerini ve ilçe dosyalarını üret
  const outagesByDistrict = new Map<string, OutageRecord[]>();
  for (const outage of outages) {
    const arr = outagesByDistrict.get(outage.districtSlug) ?? [];
    arr.push(outage);
    outagesByDistrict.set(outage.districtSlug, arr);
  }

  const districtMetaBySlug = new Map(
    districtPages.map(({ district, props }) => [district.slug, props])
  );

  const districtSummaries: DistrictSummary[] = [];
  const districtWithGeoList: DistrictWithGeoJson[] = [];

  for (const district of districts) {
    const props = districtMetaBySlug.get(district.slug);
    const list = outagesByDistrict.get(district.slug) ?? [];
    const activeCount = list.filter((o) => o.status === "aktif").length;
    const plannedCount = list.filter((o) => o.status === "planli").length;
    const completedCount = list.filter((o) => o.status === "tamamlandi").length;
    const electricCount = list.filter((o) => o.serviceType === "elektrik").length;
    const waterCount = list.filter((o) => o.serviceType === "su").length;
    const neighborhoods = props?.neighborhoods ?? [];

    const summary: DistrictSummary = {
      id: district.id,
      name: district.name,
      slug: district.slug,
      province: province.name,
      provinceSlug: province.slug,
      lastCheckedAt: props?.last_checked_at ?? null,
      activeCount,
      plannedCount,
      completedCount,
      electricCount,
      waterCount,
      totalCount: list.length,
      neighborhoodCount: neighborhoods.length,
      neighborhoods,
    };

    districtSummaries.push(summary);
    districtWithGeoList.push({
      ...summary,
      geojson: geoJsonBySlug.get(district.slug) ?? null,
    });
  }

  const summary = buildSummary(outages, districtSummaries);
  const meta = {
    province: province.name,
    provinceSlug: province.slug,
    source: province.sourceUrl,
    syncedAt,
    syncDurationMs: Date.now() - startedAt,
    detailEnrichedCount,
    schemaVersion: "1.0.0",
  };

  const dataset: OutageDataset = {
    meta,
    summary,
    districts: districtSummaries,
    outages,
  };

  const districtFiles: DistrictDatasetFile[] = districtWithGeoList.map(
    (districtWithGeo) => ({
      meta,
      district: districtWithGeo,
      outages: outagesByDistrict.get(districtWithGeo.slug) ?? [],
    })
  );

  log(
    `Tamamlandı (${province.name}): ${outages.length} kesinti, ${detailEnrichedCount} detay güncellendi (${meta.syncDurationMs}ms).`
  );

  return { dataset, districtFiles };
}

/**
 * kesintivar.com/ankara ve tüm 25 ilçe sayfalarından kesintileri çeker.
 */
export async function scrapeAnkaraOutages(
  options: ScrapeOptions = {}
): Promise<ScrapeResult> {
  return scrapeProvinceOutages("ankara", options);
}

/**
 * kesintivar.com/adiyaman ve tüm 9 ilçe sayfalarından kesintileri çeker.
 */
export async function scrapeAdiyamanOutages(
  options: ScrapeOptions = {}
): Promise<ScrapeResult> {
  return scrapeProvinceOutages("adiyaman", options);
}
