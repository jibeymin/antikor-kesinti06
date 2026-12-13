import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { readMasterDataset } from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return jsonError("Geçersiz kesinti ID değeri.", 400);
    }

    const dataset = await readMasterDataset();
    const outage = dataset.outages.find((item) => item.id === numericId);
    if (!outage) {
      return jsonError(`Kesinti bulunamadı: ${numericId}`, 404);
    }

    return jsonOk(outage, {
      syncedAt: dataset.meta.syncedAt,
      source: dataset.meta.source,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Kesinti detayı alınamadı.",
      500
    );
  }
}
