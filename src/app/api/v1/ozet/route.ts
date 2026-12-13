import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readMasterDataset } from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceLive = searchParams.get("live") === "1";
    const dataset = await readMasterDataset({ forceLive });

    return jsonOk(
      {
        summary: dataset.summary,
        districts: dataset.districts.map((d) => ({
          id: d.id,
          name: d.name,
          slug: d.slug,
          activeCount: d.activeCount,
          plannedCount: d.plannedCount,
          completedCount: d.completedCount,
          electricCount: d.electricCount,
          waterCount: d.waterCount,
          totalCount: d.totalCount,
          lastCheckedAt: d.lastCheckedAt,
        })),
      },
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
