import path from "path";
import type { ProvinceSlug } from "@/types/outage";

export interface ProvinceConfig {
  slug: ProvinceSlug;
  name: string;
  plateCode: string;
  sourcePath: string;
  sourceUrl: string;
  /** data/ içindeki ana dosya yolu (Ankara için geriye dönük uyumlu kök dosya) */
  masterRelativePath: string;
  summaryRelativePath: string;
  districtsIndexRelativePath: string;
  districtsDirRelativePath: string;
  center: [number, number];
  defaultZoom: number;
}

export const PROVINCE_SLUGS: readonly ProvinceSlug[] = [
  "ankara",
  "adiyaman",
] as const;

export const DEFAULT_PROVINCE: ProvinceSlug = "ankara";

export const PROVINCES: Record<ProvinceSlug, ProvinceConfig> = {
  ankara: {
    slug: "ankara",
    name: "Ankara",
    plateCode: "06",
    sourcePath: "/ankara",
    sourceUrl: "https://kesintivar.com/ankara",
    masterRelativePath: "ankara-kesintiler.json",
    summaryRelativePath: "ozet.json",
    districtsIndexRelativePath: "ilceler.json",
    districtsDirRelativePath: "ilceler",
    center: [39.9334, 32.8597],
    defaultZoom: 9,
  },
  adiyaman: {
    slug: "adiyaman",
    name: "Adıyaman",
    plateCode: "02",
    sourcePath: "/adiyaman",
    sourceUrl: "https://kesintivar.com/adiyaman",
    masterRelativePath: path.join("adiyaman", "adiyaman-kesintiler.json"),
    summaryRelativePath: path.join("adiyaman", "ozet.json"),
    districtsIndexRelativePath: path.join("adiyaman", "ilceler.json"),
    districtsDirRelativePath: path.join("adiyaman", "ilceler"),
    center: [37.7648, 38.2786],
    defaultZoom: 10,
  },
};

export function isProvinceSlug(value: string | null | undefined): value is ProvinceSlug {
  if (!value) return false;
  return value === "ankara" || value === "adiyaman";
}

export function resolveProvinceSlug(
  value: string | null | undefined,
  fallback: ProvinceSlug = DEFAULT_PROVINCE
): ProvinceSlug {
  const normalized = (value ?? "").trim().toLowerCase();
  if (normalized === "adiyaman" || normalized === "adıyaman" || normalized === "02") {
    return "adiyaman";
  }
  if (normalized === "ankara" || normalized === "06") {
    return "ankara";
  }
  return fallback;
}

export function getProvinceConfig(slug: ProvinceSlug): ProvinceConfig {
  return PROVINCES[slug];
}
