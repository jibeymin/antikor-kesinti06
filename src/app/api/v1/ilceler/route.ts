import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import {
  readAllDistrictGeoJson,
  readMasterDataset,
} from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeGeo = searchParams.get("geojson") === "true";

    const dataset = await readMasterDataset();
    const districts = includeGeo
      ? await readAllDistrictGeoJson()
      : dataset.districts;

    return jsonOk(districts, {
      syncedAt: dataset.meta.syncedAt,
      source: dataset.meta.source,
      total: districts.length,
    });
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "İlçe listesi alınamadı.",
      500
    );
  }
}
