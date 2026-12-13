import { promises as fs } from "fs";
import path from "path";
import { scrapeAnkaraOutages } from "../src/lib/scraper/kesintivar";
import type { AnkaraDataset } from "../src/types/outage";

const DATA_DIR = path.join(process.cwd(), "data");
const DISTRICTS_DIR = path.join(DATA_DIR, "ilceler");
const MASTER_FILE = path.join(DATA_DIR, "ankara-kesintiler.json");
const SUMMARY_FILE = path.join(DATA_DIR, "ozet.json");
const DISTRICTS_INDEX_FILE = path.join(DATA_DIR, "ilceler.json");

async function readExistingMaster(): Promise<AnkaraDataset | null> {
  try {
    const raw = await fs.readFile(MASTER_FILE, "utf8");
    return JSON.parse(raw) as AnkaraDataset;
  } catch {
    return null;
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const fetchDetails = !args.has("--no-details");

  await fs.mkdir(DISTRICTS_DIR, { recursive: true });
  const existing = await readExistingMaster();

  const { dataset, districtFiles } = await scrapeAnkaraOutages({
    fetchDetails,
    existingOutages: existing?.outages ?? [],
    concurrency: 5,
    onProgress: (msg) => console.log(`[sync-ankara] ${msg}`),
  });

  await fs.writeFile(
    MASTER_FILE,
    JSON.stringify(dataset, null, 2) + "\n",
    "utf8"
  );

  await fs.writeFile(
    SUMMARY_FILE,
    JSON.stringify(
      {
        meta: dataset.meta,
        summary: dataset.summary,
        districts: dataset.districts.map((d) => ({
          id: d.id,
          name: d.name,
          slug: d.slug,
          activeCount: d.activeCount,
          plannedCount: d.plannedCount,
          completedCount: d.completedCount,
          electricCount: d.electricCount,
          waterCount: d.waterCount,
          totalCount: d.totalCount,
          lastCheckedAt: d.lastCheckedAt,
        })),
      },
      null,
      2
    ) + "\n",
    "utf8"
  );

  await fs.writeFile(
    DISTRICTS_INDEX_FILE,
    JSON.stringify(
      {
        meta: dataset.meta,
        districts: dataset.districts,
      },
      null,
      2
    ) + "\n",
    "utf8"
  );

  for (const file of districtFiles) {
    const targetPath = path.join(DISTRICTS_DIR, `${file.district.slug}.json`);
    await fs.writeFile(
      targetPath,
      JSON.stringify(file, null, 2) + "\n",
      "utf8"
    );
  }

  console.log(
    `[sync-ankara] Başarılı: ${dataset.summary.totalOutages} kesinti (${dataset.summary.totalActive} aktif, ${dataset.summary.totalPlanned} planlı, ${dataset.summary.totalCompleted} tamamlandı) -> data/ klasörüne yazıldı.`
  );
}

main().catch((err) => {
  console.error("[sync-ankara] Hata:", err);
  process.exit(1);
});
