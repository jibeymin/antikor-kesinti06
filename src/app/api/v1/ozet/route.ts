import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readDatasetForQuery } from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceLive = searchParams.get("live") === "1";
    const il = searchParams.get("il");
    const { dataset, provinceDatasets, resolved } = await readDatasetForQuery({
      forceLive,
      il,
    });

    const districts = dataset.districts.map((d) => ({
      id: d.id,
      name: d.name,
      slug: d.slug,
      ...(d.province ? { province: d.province } : {}),
      ...(d.provinceSlug ? { provinceSlug: d.provinceSlug } : {}),
      activeCount: d.activeCount,
      plannedCount: d.plannedCount,
      completedCount: d.completedCount,
      electricCount: d.electricCount,
      waterCount: d.waterCount,
      totalCount: d.totalCount,
      lastCheckedAt: d.lastCheckedAt,
    }));

    const payload =
      resolved.mode === "multi"
        ? {
            summary: dataset.summary,
            districts,
            provinces: provinceDatasets.map((ds) => ({
              province: ds.meta.province,
              provinceSlug: ds.meta.provinceSlug,
              syncedAt: ds.meta.syncedAt,
              source: ds.meta.source,
              summary: ds.summary,
            })),
          }
        : {
            summary: dataset.summary,
            districts,
          };

    return jsonOk(
      payload,
      {
        syncedAt: dataset.meta.syncedAt,
        source: dataset.meta.source,
      },
      { cacheSeconds: forceLive ? 0 : 120 }
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Özet verisi alınamadı.",
      500
    );
  }
}
