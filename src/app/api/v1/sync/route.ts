import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readMasterDataset } from "@/lib/data/outage-service";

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
    const dataset = await readMasterDataset({ forceLive: true });
    return jsonOk(
      {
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
