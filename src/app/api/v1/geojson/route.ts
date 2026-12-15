import { handleOptions, jsonError, jsonOk } from "@/lib/api/cors";
import {
  filterOutages,
  parseOutageQuery,
  readAllDistrictGeoJson,
  readDatasetForQuery,
} from "@/lib/data/outage-service";

export async function OPTIONS() {
  return handleOptions();
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("tip") ?? "hepsi"; // hepsi | ilceler | noktalar
    const filters = parseOutageQuery(searchParams);

    const { dataset, resolved } = await readDatasetForQuery({ il: filters.il });
    const features: Array<Record<string, unknown>> = [];

    if (type === "hepsi" || type === "ilceler") {
      const targetProvinces =
        resolved.mode === "single" ? [resolved.province] : resolved.provinces;
      const geoLists = await Promise.all(
        targetProvinces.map((prov) => readAllDistrictGeoJson(prov))
      );
      for (const districts of geoLists) {
        for (const d of districts) {
          if (!d.geojson) continue;
          const featureId =
            resolved.mode === "multi" && d.provinceSlug
              ? `district-${d.provinceSlug}-${d.slug}`
              : `district-${d.slug}`;
          features.push({
            type: "Feature",
            id: featureId,
            geometry: d.geojson,
            properties: {
              featureType: "district",
              id: d.id,
              name: d.name,
              slug: d.slug,
              province: d.province ?? dataset.meta.province,
              provinceSlug: d.provinceSlug ?? dataset.meta.provinceSlug,
              activeCount: d.activeCount,
              plannedCount: d.plannedCount,
              completedCount: d.completedCount,
              totalCount: d.totalCount,
            },
          });
        }
      }
    }

    if (type === "hepsi" || type === "noktalar") {
      const filtered = filterOutages(dataset.outages, {
        ...filters,
        il: undefined,
        limit: 250,
      });
      for (const o of filtered.items) {
        for (const coord of o.coordinates) {
          features.push({
            type: "Feature",
            id: `outage-${o.id}-${coord.name}`,
            geometry: {
              type: "Point",
              coordinates: [coord.lon, coord.lat],
            },
            properties: {
              featureType: "outage",
              outageId: o.id,
              province: o.province,
              provinceSlug: o.provinceSlug,
              districtName: o.districtName,
              districtSlug: o.districtSlug,
              neighborhood: coord.name,
              serviceType: o.serviceType,
              status: o.status,
              startsAt: o.startsAt,
              estimatedEndAt: o.estimatedEndAt,
              cause: o.cause,
              provider: o.provider?.name ?? null,
            },
          });
        }
      }
    }

    return jsonOk(
      {
        type: "FeatureCollection",
        features,
      },
      {
        syncedAt: dataset.meta.syncedAt,
        source: dataset.meta.source,
        total: features.length,
      }
    );
  } catch (err) {
    return jsonError(
      err instanceof Error ? err.message : "GeoJSON üretilemedi.",
      500
    );
  }
}
