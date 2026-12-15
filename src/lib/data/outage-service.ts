import { promises as fs } from "fs";
import path from "path";
import {
  DEFAULT_PROVINCE,
  getProvinceConfig,
  PROVINCE_SLUGS,
  resolveProvinceSlug,
} from "@/lib/provinces";
import { scrapeProvinceOutages } from "@/lib/scraper/kesintivar";
import type {
  DistrictDatasetFile,
  DistrictSummary,
  OutageDataset,
  OutageQueryFilters,
  OutageRecord,
  OutageStatus,
  OutageSummary,
  ProvinceSlug,
  ServiceType,
} from "@/types/outage";

const DATA_DIR = path.join(process.cwd(), "data");

// İl bazlı sıcak bellek önbelleği (Fluid Compute instance yeniden kullanımında dosya I/O azaltır)
const memoryCache = new Map<
  ProvinceSlug,
  {
    dataset: OutageDataset;
    loadedAt: number;
  }
>();

const MEMORY_TTL_MS = 60_000; // 1 dakika

function normalizeTurkish(text: string): string {
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/i̇/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .trim();
}

export type ResolvedProvinceQuery =
  | { mode: "single"; province: ProvinceSlug }
  | { mode: "multi"; provinces: ProvinceSlug[] };

export function resolveProvinceQuery(
  rawIl: string | null | undefined
): ResolvedProvinceQuery {
  const raw = (rawIl ?? "").trim().toLowerCase();
  if (!raw) {
    return { mode: "single", province: DEFAULT_PROVINCE };
  }

  const normalized = normalizeTurkish(raw);
  if (
    normalized === "hepsi" ||
    normalized === "all" ||
    normalized === "tum" ||
    normalized === "tumu"
  ) {
    return { mode: "multi", provinces: [...PROVINCE_SLUGS] };
  }

  if (normalized.includes(",")) {
    const picked = new Set<ProvinceSlug>();
    for (const part of normalized.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      if (trimmed === "adiyaman" || trimmed === "02") {
        picked.add("adiyaman");
      } else if (trimmed === "ankara" || trimmed === "06") {
        picked.add("ankara");
      }
    }
    if (picked.size > 1) {
      return { mode: "multi", provinces: Array.from(picked) };
    }
    if (picked.size === 1) {
      return { mode: "single", province: Array.from(picked)[0] };
    }
  }

  return {
    mode: "single",
    province: resolveProvinceSlug(raw, DEFAULT_PROVINCE),
  };
}

export async function readMasterDataset(options?: {
  forceLive?: boolean;
  il?: ProvinceSlug;
}): Promise<OutageDataset> {
  const province = options?.il ?? DEFAULT_PROVINCE;

  if (options?.forceLive) {
    const existing = await readMasterFileFromDisk(province);
    const { dataset } = await scrapeProvinceOutages(province, {
      fetchDetails: true,
      existingOutages: existing?.outages ?? [],
    });
    memoryCache.set(province, { dataset, loadedAt: Date.now() });
    return dataset;
  }

  const cached = memoryCache.get(province);
  if (cached && Date.now() - cached.loadedAt < MEMORY_TTL_MS) {
    return cached.dataset;
  }

  const fromDisk = await readMasterFileFromDisk(province);
  if (fromDisk) {
    memoryCache.set(province, { dataset: fromDisk, loadedAt: Date.now() });
    return fromDisk;
  }

  // Repoda henüz data dosyası yoksa kesintivar.com'dan hızlı özet çek (fallback)
  const { dataset } = await scrapeProvinceOutages(province, {
    fetchDetails: false,
  });
  memoryCache.set(province, { dataset, loadedAt: Date.now() });
  return dataset;
}

function mergeSummaries(datasets: OutageDataset[]): OutageSummary {
  const acc: OutageSummary = {
    activeElectric: 0,
    activeWater: 0,
    totalActive: 0,
    totalPlanned: 0,
    totalCompleted: 0,
    totalOutages: 0,
    districtCount: 0,
    affectedDistrictCount: 0,
    byService: {
      elektrik: { aktif: 0, planli: 0, tamamlandi: 0, toplam: 0 },
      su: { aktif: 0, planli: 0, tamamlandi: 0, toplam: 0 },
    },
  };

  for (const ds of datasets) {
    const s = ds.summary;
    acc.activeElectric += s.activeElectric;
    acc.activeWater += s.activeWater;
    acc.totalActive += s.totalActive;
    acc.totalPlanned += s.totalPlanned;
    acc.totalCompleted += s.totalCompleted;
    acc.totalOutages += s.totalOutages;
    acc.districtCount += s.districtCount;
    acc.affectedDistrictCount += s.affectedDistrictCount;
    acc.byService.elektrik.aktif += s.byService.elektrik.aktif;
    acc.byService.elektrik.planli += s.byService.elektrik.planli;
    acc.byService.elektrik.tamamlandi += s.byService.elektrik.tamamlandi;
    acc.byService.elektrik.toplam += s.byService.elektrik.toplam;
    acc.byService.su.aktif += s.byService.su.aktif;
    acc.byService.su.planli += s.byService.su.planli;
    acc.byService.su.tamamlandi += s.byService.su.tamamlandi;
    acc.byService.su.toplam += s.byService.su.toplam;
  }

  return acc;
}

export async function readDatasetForQuery(options?: {
  forceLive?: boolean;
  il?: string | null;
}): Promise<{
  dataset: OutageDataset;
  provinceDatasets: OutageDataset[];
  resolved: ResolvedProvinceQuery;
}> {
  const resolved = resolveProvinceQuery(options?.il);

  if (resolved.mode === "single") {
    const dataset = await readMasterDataset({
      forceLive: options?.forceLive,
      il: resolved.province,
    });
    return { dataset, provinceDatasets: [dataset], resolved };
  }

  const provinceDatasets = await Promise.all(
    resolved.provinces.map((il) =>
      readMasterDataset({ forceLive: options?.forceLive, il })
    )
  );

  const statusRank: Record<OutageStatus, number> = {
    aktif: 0,
    planli: 1,
    tamamlandi: 2,
  };

  const outages = provinceDatasets
    .flatMap((ds) => ds.outages)
    .sort((a, b) => {
      const rDiff = statusRank[a.status] - statusRank[b.status];
      if (rDiff !== 0) return rDiff;
      const tA = a.startsAt ? Date.parse(a.startsAt) : 0;
      const tB = b.startsAt ? Date.parse(b.startsAt) : 0;
      return tB - tA;
    });

  const districts: DistrictSummary[] = provinceDatasets.flatMap((ds) => {
    const provSlug =
      ds.meta.provinceSlug === "hepsi"
        ? DEFAULT_PROVINCE
        : ds.meta.provinceSlug;
    return ds.districts.map((d) => ({
      ...d,
      province: d.province ?? ds.meta.province,
      provinceSlug: d.provinceSlug ?? provSlug,
    }));
  });

  const latestSyncedAt =
    provinceDatasets
      .map((ds) => ds.meta.syncedAt)
      .filter(Boolean)
      .sort()
      .at(-1) ?? new Date().toISOString();

  const dataset: OutageDataset = {
    meta: {
      province: provinceDatasets.map((ds) => ds.meta.province).join(", "),
      provinceSlug: "hepsi",
      source: "https://kesintivar.com",
      syncedAt: latestSyncedAt,
      syncDurationMs: provinceDatasets.reduce(
        (sum, ds) => sum + ds.meta.syncDurationMs,
        0
      ),
      detailEnrichedCount: provinceDatasets.reduce(
        (sum, ds) => sum + ds.meta.detailEnrichedCount,
        0
      ),
      schemaVersion: "1.0.0",
    },
    summary: mergeSummaries(provinceDatasets),
    districts,
    outages,
  };

  return { dataset, provinceDatasets, resolved };
}

export async function findOutageById(
  numericId: number,
  rawIl?: string | null
): Promise<{ outage: OutageRecord; dataset: OutageDataset } | null> {
  if (rawIl && rawIl !== "hepsi") {
    const resolved = resolveProvinceQuery(rawIl);
    const targets =
      resolved.mode === "single" ? [resolved.province] : resolved.provinces;
    for (const il of targets) {
      const dataset = await readMasterDataset({ il });
      const found = dataset.outages.find((item) => item.id === numericId);
      if (found) return { outage: found, dataset };
    }
    return null;
  }

  for (const il of PROVINCE_SLUGS) {
    const dataset = await readMasterDataset({ il });
    const found = dataset.outages.find((item) => item.id === numericId);
    if (found) return { outage: found, dataset };
  }
  return null;
}

async function readMasterFileFromDisk(
  province: ProvinceSlug = DEFAULT_PROVINCE
): Promise<OutageDataset | null> {
  try {
    const config = getProvinceConfig(province);
    const raw = await fs.readFile(
      path.join(DATA_DIR, config.masterRelativePath),
      "utf8"
    );
    return JSON.parse(raw) as OutageDataset;
  } catch {
    return null;
  }
}

export async function readDistrictFile(
  slug: string,
  il: ProvinceSlug = DEFAULT_PROVINCE
): Promise<DistrictDatasetFile | null> {
  const safeSlug = slug.replace(/[^a-z0-9-]/gi, "").toLowerCase();
  if (!safeSlug) return null;

  const config = getProvinceConfig(il);
  try {
    const raw = await fs.readFile(
      path.join(DATA_DIR, config.districtsDirRelativePath, `${safeSlug}.json`),
      "utf8"
    );
    return JSON.parse(raw) as DistrictDatasetFile;
  } catch {
    const master = await readMasterDataset({ il });
    const district = master.districts.find((d) => d.slug === safeSlug);
    if (!district) return null;
    return {
      meta: master.meta,
      district: { ...district, geojson: null },
      outages: master.outages.filter((o) => o.districtSlug === safeSlug),
    };
  }
}

export async function readAllDistrictGeoJson(
  il: ProvinceSlug = DEFAULT_PROVINCE
): Promise<Array<DistrictDatasetFile["district"]>> {
  const master = await readMasterDataset({ il });
  const list = await Promise.all(
    master.districts.map(async (d) => {
      const file = await readDistrictFile(d.slug, il);
      const districtData = file ? file.district : { ...d, geojson: null };
      return {
        ...districtData,
        province: districtData.province ?? master.meta.province,
        provinceSlug:
          districtData.provinceSlug ??
          (master.meta.provinceSlug === "hepsi"
            ? il
            : master.meta.provinceSlug),
      };
    })
  );
  return list;
}

export function filterOutages(
  outages: OutageRecord[],
  filters: OutageQueryFilters
): {
  items: OutageRecord[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  let result = outages;

  if (filters.il && normalizeTurkish(filters.il) !== "hepsi") {
    const targets = filters.il
      .split(",")
      .map((s) => normalizeTurkish(s))
      .filter(Boolean);
    if (targets.length > 0) {
      result = result.filter(
        (o) =>
          targets.includes(normalizeTurkish(o.provinceSlug)) ||
          targets.includes(normalizeTurkish(o.province))
      );
    }
  }

  if (filters.ilce) {
    const targets = filters.ilce
      .split(",")
      .map((s) => normalizeTurkish(s))
      .filter(Boolean);
    if (targets.length > 0) {
      result = result.filter(
        (o) =>
          targets.includes(normalizeTurkish(o.districtSlug)) ||
          targets.includes(normalizeTurkish(o.districtName))
      );
    }
  }

  if (filters.servis) {
    result = result.filter((o) => o.serviceType === filters.servis);
  }

  if (filters.durum) {
    result = result.filter((o) => o.status === filters.durum);
  }

  if (filters.mahalle) {
    const needle = normalizeTurkish(filters.mahalle);
    result = result.filter(
      (o) =>
        normalizeTurkish(o.neighborhoodName ?? "").includes(needle) ||
        o.neighborhoodNames.some((n) => normalizeTurkish(n).includes(needle))
    );
  }

  if (filters.kurum) {
    const needle = normalizeTurkish(filters.kurum);
    result = result.filter((o) =>
      normalizeTurkish(o.provider?.name ?? "").includes(needle)
    );
  }

  if (filters.baslangic) {
    const minMs = Date.parse(filters.baslangic);
    if (Number.isFinite(minMs)) {
      result = result.filter(
        (o) => o.startsAt && Date.parse(o.startsAt) >= minMs
      );
    }
  }

  if (filters.bitis) {
    const maxMs = Date.parse(filters.bitis);
    if (Number.isFinite(maxMs)) {
      result = result.filter(
        (o) => o.startsAt && Date.parse(o.startsAt) <= maxMs
      );
    }
  }

  if (filters.q) {
    const needle = normalizeTurkish(filters.q);
    result = result.filter((o) => {
      const haystack = [
        o.province,
        o.districtName,
        o.neighborhoodName ?? "",
        ...o.neighborhoodNames,
        ...o.streets,
        ...o.avenues,
        ...o.boulevards,
        ...o.places,
        o.cause ?? "",
        o.rawArea ?? "",
        o.provider?.name ?? "",
      ]
        .map(normalizeTurkish)
        .join(" ");
      return haystack.includes(needle);
    });
  }

  if (filters.sirala === "eski") {
    result = [...result].sort((a, b) => {
      const tA = a.startsAt ? Date.parse(a.startsAt) : 0;
      const tB = b.startsAt ? Date.parse(b.startsAt) : 0;
      return tA - tB;
    });
  } else if (filters.sirala === "bitis") {
    result = [...result].sort((a, b) => {
      const tA = (a.endedAt ?? a.estimatedEndAt)
        ? Date.parse((a.endedAt ?? a.estimatedEndAt)!)
        : Number.MAX_SAFE_INTEGER;
      const tB = (b.endedAt ?? b.estimatedEndAt)
        ? Date.parse((b.endedAt ?? b.estimatedEndAt)!)
        : Number.MAX_SAFE_INTEGER;
      return tA - tB;
    });
  }

  const limit = Math.min(Math.max(1, filters.limit ?? 50), 250);
  const total = result.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(Math.max(1, filters.sayfa ?? 1), totalPages);
  const start = (page - 1) * limit;

  return {
    items: result.slice(start, start + limit),
    total,
    page,
    limit,
    totalPages,
  };
}

export function parseOutageQuery(
  searchParams: URLSearchParams
): OutageQueryFilters {
  const servisRaw = searchParams.get("servis");
  const durumRaw = searchParams.get("durum");
  const siralaRaw = searchParams.get("sirala");
  const sayfaNum = Number(searchParams.get("sayfa") ?? "1");
  const limitNum = Number(searchParams.get("limit") ?? "50");

  return {
    il: searchParams.get("il") || undefined,
    ilce: searchParams.get("ilce") || undefined,
    servis:
      servisRaw === "elektrik" || servisRaw === "su"
        ? (servisRaw as ServiceType)
        : undefined,
    durum:
      durumRaw === "aktif" || durumRaw === "planli" || durumRaw === "tamamlandi"
        ? (durumRaw as OutageStatus)
        : undefined,
    mahalle: searchParams.get("mahalle") || undefined,
    kurum: searchParams.get("kurum") || undefined,
    q: searchParams.get("q") || undefined,
    baslangic: searchParams.get("baslangic") || undefined,
    bitis: searchParams.get("bitis") || undefined,
    sayfa: Number.isFinite(sayfaNum) && sayfaNum > 0 ? sayfaNum : 1,
    limit: Number.isFinite(limitNum) && limitNum > 0 ? limitNum : 50,
    sirala:
      siralaRaw === "eski" || siralaRaw === "bitis" || siralaRaw === "yeni"
        ? siralaRaw
        : "yeni",
  };
}

export function findDistrictSummary(
  districts: DistrictSummary[],
  slugOrName: string
): DistrictSummary | undefined {
  const needle = normalizeTurkish(slugOrName);
  return districts.find(
    (d) =>
      normalizeTurkish(d.slug) === needle ||
      normalizeTurkish(d.name) === needle
  );
}
