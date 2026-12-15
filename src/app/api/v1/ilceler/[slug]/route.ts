import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import { PROVINCE_SLUGS, resolveProvinceSlug } from "@/lib/provinces";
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
    const { searchParams } = new URL(request.url);
    const rawIl = searchParams.get("il");

    let districtFile = null;
    if (rawIl && rawIl.toLowerCase() !== "hepsi") {
      const province = resolveProvinceSlug(rawIl);
      districtFile = await readDistrictFile(slug, province);
    } else {
      // Geriye dönük uyumluluk: il verilmezse önce Ankara (ör. Gölbaşı) kontrol edilir
      for (const province of PROVINCE_SLUGS) {
        districtFile = await readDistrictFile(slug, province);
        if (districtFile) break;
      }
    }

    if (!districtFile) {
      return jsonError(`İlçe bulunamadı: ${slug}`, 404);
    }

    const includeGeo = searchParams.get("geojson") !== "false";
    const filters = parseOutageQuery(searchParams);
    const filtered = filterOutages(districtFile.outages, {
      ...filters,
      il: undefined,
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
