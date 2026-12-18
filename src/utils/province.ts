import type { ProvinceFilter, ProvinceSlug } from "@/types/outage";

export type { ProvinceFilter, ProvinceSlug } from "@/types/outage";

export const DEFAULT_PROVINCE: ProvinceSlug = "ankara";

export const PROVINCE_OPTIONS = [
  {
    slug: "ankara",
    name: "Ankara",
    plateCode: "06",
    districtCount: 25,
    center: [39.9334, 32.8597],
    defaultZoom: 9,
  },
  {
    slug: "adiyaman",
    name: "Adıyaman",
    plateCode: "02",
    districtCount: 9,
    center: [37.7648, 38.2786],
    defaultZoom: 10,
  },
  {
    slug: "hepsi",
    name: "Tümü",
    plateCode: null,
    districtCount: 34,
    center: null,
    defaultZoom: 7,
  },
] as const;

export function normalizeProvince(value?: string | null): ProvinceFilter {
  const normalized = value?.trim().toLowerCase();

  if (
    normalized === "adiyaman" ||
    normalized === "adıyaman" ||
    normalized === "02"
  ) {
    return "adiyaman";
  }

  if (normalized === "hepsi") {
    return "hepsi";
  }

  return DEFAULT_PROVINCE;
}

export function getProvinceInfo(province: ProvinceFilter) {
  return (
    PROVINCE_OPTIONS.find((item) => item.slug === province) ??
    PROVINCE_OPTIONS[0]
  );
}

export function getProvinceName(province: ProvinceFilter): string {
  if (province === "hepsi") {
    return "Ankara & Adıyaman";
  }

  return getProvinceInfo(province).name;
}

export function getProvinceLabel(province: ProvinceFilter): string {
  if (province === "hepsi") {
    return "06 & 02";
  }

  return getProvinceInfo(province).plateCode ?? "";
}

export function withProvince(href: string, province: ProvinceFilter): string {
  const url = new URL(href, "http://localhost");

  if (province === "ankara") {
    url.searchParams.delete("il");
  } else {
    url.searchParams.set("il", province);
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

export function getDistrictHref(slug: string, province: ProvinceSlug): string {
  return withProvince(`/ilceler/${encodeURIComponent(slug)}`, province);
}

export function getDistrictKey(slug: string, province: ProvinceSlug): string {
  return `${province}:${slug}`;
}

export function getOutageKey(id: number, province: ProvinceSlug): string {
  return `${province}:${id}`;
}
