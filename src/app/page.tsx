import { OutageExplorer } from "@/components/outages/OutageExplorer";

import { filterOutages, readDatasetForQuery } from "@/lib/data/outage-service";

import { normalizeProvince } from "@/utils/province";

export const revalidate = 180;

interface HomePageProps {
  searchParams: Promise<{
    il?: string | string[];
  }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;

  const selectedProvince = normalizeProvince(
    Array.isArray(params.il) ? params.il[0] : params.il,
  );

  const { dataset } = await readDatasetForQuery({
    il: selectedProvince,
  });

  const initialPage = filterOutages(dataset.outages, {
    sayfa: 1,
    limit: 24,
    sirala: "yeni",
  });

  return (
    <main>
      <OutageExplorer
        key={selectedProvince}
        selectedProvince={selectedProvince}
        initialSummary={dataset.summary}
        initialDistricts={dataset.districts}
        initialOutages={initialPage.items}
        initialTotal={initialPage.total}
        syncedAt={dataset.meta.syncedAt}
      />
    </main>
  );
}
