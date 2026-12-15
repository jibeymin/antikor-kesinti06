import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readMasterDataset } from "@/lib/data/outage-service";
import { getProvinceConfig, PROVINCE_SLUGS } from "@/lib/provinces";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceLive = searchParams.get("live") === "1";

    const datasets = await Promise.all(
      PROVINCE_SLUGS.map((slug) => readMasterDataset({ forceLive, il: slug }))
    );

    const provinces = datasets.map((ds, index) => {
      const config = getProvinceConfig(PROVINCE_SLUGS[index]);
      return {
        slug: config.slug,
        name: config.name,
        plateCode: config.plateCode,
        source: ds.meta.source,
        syncedAt: ds.meta.syncedAt,
        center: config.center,
        defaultZoom: config.defaultZoom,
        summary: ds.summary,
      };
    });

    const latestSyncedAt =
      datasets
        .map((ds) => ds.meta.syncedAt)
        .filter(Boolean)
        .sort()
        .at(-1) ?? null;

    return jsonOk(
      provinces,
      {
        syncedAt: latestSyncedAt,
        source: "https://kesintivar.com",
        total: provinces.length,
      },
      { cacheSeconds: forceLive ? 0 : 120 }
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "İl listesi alınamadı.",
      500
    );
  }
}
