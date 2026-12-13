import { promises as fs } from "fs";
import path from "path";
import { scrapeAnkaraOutages } from "@/lib/scraper/kesintivar";
import type {
  AnkaraDataset,
  DistrictDatasetFile,
  DistrictSummary,
  OutageQueryFilters,
  OutageRecord,
  OutageStatus,
  ServiceType,
} from "@/types/outage";

const DATA_DIR = path.join(process.cwd(), "data");
const MASTER_FILE = path.join(DATA_DIR, "ankara-kesintiler.json");
const DISTRICTS_DIR = path.join(DATA_DIR, "ilceler");

// Sıcak bellek önbelleği (Fluid Compute instance yeniden kullanımında dosya I/O azaltır)
let memoryCache: {
  dataset: AnkaraDataset;
  loadedAt: number;
} | null = null;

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

export async function readMasterDataset(options?: {
  forceLive?: boolean;
}): Promise<AnkaraDataset> {
  if (options?.forceLive) {
    const existing = await readMasterFileFromDisk();
    const { dataset } = await scrapeAnkaraOutages({
      fetchDetails: true,
      existingOutages: existing?.outages ?? [],
    });
    memoryCache = { dataset, loadedAt: Date.now() };
    return dataset;
  }

  if (memoryCache && Date.now() - memoryCache.loadedAt < MEMORY_TTL_MS) {
    return memoryCache.dataset;
  }

  const fromDisk = await readMasterFileFromDisk();
  if (fromDisk) {
    memoryCache = { dataset: fromDisk, loadedAt: Date.now() };
    return fromDisk;
  }

  // Repoda henüz data dosyası yoksa kesintivar.com'dan hızlı özet çek (fallback)
  const { dataset } = await scrapeAnkaraOutages({ fetchDetails: false });
  memoryCache = { dataset, loadedAt: Date.now() };
  return dataset;
}

async function readMasterFileFromDisk(): Promise<AnkaraDataset | null> {
  try {
    const raw = await fs.readFile(MASTER_FILE, "utf8");
    return JSON.parse(raw) as AnkaraDataset;
  } catch {
    return null;
  }
}

export async function readDistrictFile(
  slug: string
): Promise<DistrictDatasetFile | null> {
  const safeSlug = slug.replace(/[^a-z0-9-]/gi, "").toLowerCase();
  if (!safeSlug) return null;

  try {
    const raw = await fs.readFile(
      path.join(DISTRICTS_DIR, `${safeSlug}.json`),
      "utf8"
    );
    return JSON.parse(raw) as DistrictDatasetFile;
  } catch {
    const master = await readMasterDataset();
    const district = master.districts.find((d) => d.slug === safeSlug);
    if (!district) return null;
    return {
      meta: master.meta,
      district: { ...district, geojson: null },
      outages: master.outages.filter((o) => o.districtSlug === safeSlug),
    };
  }
}

export async function readAllDistrictGeoJson(): Promise<
  Array<DistrictDatasetFile["district"]>
> {
  const master = await readMasterDataset();
  const list = await Promise.all(
    master.districts.map(async (d) => {
      const file = await readDistrictFile(d.slug);
      return file ? file.district : { ...d, geojson: null };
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
