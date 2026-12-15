import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import {
  readAllDistrictGeoJson,
  readDatasetForQuery,
} from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeGeo = searchParams.get("geojson") === "true";
    const il = searchParams.get("il");

    const { dataset, resolved } = await readDatasetForQuery({ il });

    let districts;
    if (includeGeo) {
      const targetProvinces =
        resolved.mode === "single" ? [resolved.province] : resolved.provinces;
      const geoLists = await Promise.all(
        targetProvinces.map((prov) => readAllDistrictGeoJson(prov))
      );
      districts = geoLists.flat();
    } else {
      districts = dataset.districts;
    }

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
