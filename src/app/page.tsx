import { OutageExplorer } from "@/components/outages/OutageExplorer";
import { filterOutages, readMasterDataset } from "@/lib/data/outage-service";

export const revalidate = 180;

export default async function HomePage() {
  const dataset = await readMasterDataset();
  const initialPage = filterOutages(dataset.outages, { sayfa: 1, limit: 24 });

  return (
    <main>
      <OutageExplorer
        initialSummary={dataset.summary}
        initialDistricts={dataset.districts}
        initialOutages={initialPage.items}
        initialTotal={initialPage.total}
        syncedAt={dataset.meta.syncedAt}
      />
    </main>
  );
}
