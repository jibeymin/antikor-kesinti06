import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readDatasetForQuery } from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const il = searchParams.get("il");
    const { dataset, provinceDatasets, resolved } = await readDatasetForQuery({
      il,
    });

    const basePayload = {
      status: "healthy",
      province: dataset.meta.province,
      provinceSlug: dataset.meta.provinceSlug,
      syncedAt: dataset.meta.syncedAt,
      syncDurationMs: dataset.meta.syncDurationMs,
      totalOutages: dataset.summary.totalOutages,
      totalActive: dataset.summary.totalActive,
      totalPlanned: dataset.summary.totalPlanned,
      districtCount: dataset.summary.districtCount,
    };

    const payload =
      resolved.mode === "multi"
        ? {
            ...basePayload,
            provinces: provinceDatasets.map((ds) => ({
              province: ds.meta.province,
              provinceSlug: ds.meta.provinceSlug,
              syncedAt: ds.meta.syncedAt,
              syncDurationMs: ds.meta.syncDurationMs,
              totalOutages: ds.summary.totalOutages,
              totalActive: ds.summary.totalActive,
              totalPlanned: ds.summary.totalPlanned,
              districtCount: ds.summary.districtCount,
            })),
          }
        : basePayload;

    return jsonOk(
      payload,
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
