import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readDatasetForQuery } from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function POST(request: Request) {
  const secret = process.env.SYNC_SECRET;
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return jsonError("Yetkisiz erişim (SYNC_SECRET eşleşmedi).", 401);
  }

  try {
    const { searchParams } = new URL(request.url);
    const il = searchParams.get("il");
    const { dataset } = await readDatasetForQuery({ forceLive: true, il });

    return jsonOk(
      {
        province: dataset.meta.province,
        provinceSlug: dataset.meta.provinceSlug,
        syncedAt: dataset.meta.syncedAt,
        syncDurationMs: dataset.meta.syncDurationMs,
        summary: dataset.summary,
      },
      {
        syncedAt: dataset.meta.syncedAt,
        source: dataset.meta.source,
      },
      { cacheSeconds: 0 }
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Canlı senkronizasyon başarısız.",
      500
    );
  }
}
