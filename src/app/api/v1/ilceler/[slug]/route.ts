import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import {
  filterOutages,
  parseOutageQuery,
  readDistrictFile,
} from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const districtFile = await readDistrictFile(slug);
    if (!districtFile) {
      return jsonError(`Ankara ilçesi bulunamadı: ${slug}`, 404);
    }

    const { searchParams } = new URL(request.url);
    const includeGeo = searchParams.get("geojson") !== "false";
    const filters = parseOutageQuery(searchParams);
    const filtered = filterOutages(districtFile.outages, {
      ...filters,
      ilce: undefined,
    });

    const districtPayload = includeGeo
      ? districtFile.district
      : { ...districtFile.district, geojson: undefined };

    return jsonOk(
      {
        district: districtPayload,
        outages: filtered.items,
      },
      {
        syncedAt: districtFile.meta.syncedAt,
        source: districtFile.meta.source,
        total: filtered.total,
        page: filtered.page,
        limit: filtered.limit,
        totalPages: filtered.totalPages,
      }
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "İlçe kesinti verisi alınamadı.",
      500
    );
  }
}
