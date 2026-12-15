import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import {
  filterOutages,
  parseOutageQuery,
  readDatasetForQuery,
} from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const forceLive = searchParams.get("live") === "1";
    const filters = parseOutageQuery(searchParams);
    const { dataset } = await readDatasetForQuery({
      forceLive,
      il: filters.il,
    });

    const filtered = filterOutages(dataset.outages, {
      ...filters,
      il: undefined,
    });

    return jsonOk(filtered.items, {
      syncedAt: dataset.meta.syncedAt,
      source: dataset.meta.source,
      total: filtered.total,
      page: filtered.page,
      limit: filtered.limit,
      totalPages: filtered.totalPages,
      filters: {
        il: filters.il ?? dataset.meta.provinceSlug,
        ilce: filters.ilce ?? null,
        servis: filters.servis ?? null,
        durum: filters.durum ?? null,
        mahalle: filters.mahalle ?? null,
        kurum: filters.kurum ?? null,
        q: filters.q ?? null,
        sirala: filters.sirala ?? "yeni",
      },
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "Kesinti listesi alınamadı.",
      500
    );
  }
}
