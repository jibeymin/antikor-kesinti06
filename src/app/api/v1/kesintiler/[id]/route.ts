import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { findOutageById } from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId <= 0) {
      return jsonError("Geçersiz kesinti ID değeri.", 400);
    }

    const { searchParams } = new URL(request.url);
    const il = searchParams.get("il");
    const match = await findOutageById(numericId, il);
    if (!match) {
      return jsonError(`Kesinti bulunamadı: ${numericId}`, 404);
    }

    return jsonOk(match.outage, {
      syncedAt: match.dataset.meta.syncedAt,
      source: match.dataset.meta.source,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Kesinti detayı alınamadı.",
      500
    );
  }
}
