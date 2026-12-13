import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readMasterDataset } from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET() {
  try {
    const dataset = await readMasterDataset();
    return jsonOk(
      {
        status: "healthy",
        province: dataset.meta.province,
        syncedAt: dataset.meta.syncedAt,
        syncDurationMs: dataset.meta.syncDurationMs,
        totalOutages: dataset.summary.totalOutages,
        totalActive: dataset.summary.totalActive,
        totalPlanned: dataset.summary.totalPlanned,
        districtCount: dataset.summary.districtCount,
      },
      {
        syncedAt: dataset.meta.syncedAt,
        source: dataset.meta.source,
      },
      { cacheSeconds: 60 }
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Sağlık kontrolü başarısız.",
      500
    );
  }
}
