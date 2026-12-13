import { promises as fs } from "fs";
import path from "path";
import {
  scrapeAnkaraOutages,
  UpstreamBlockedError,
} from "../src/lib/scraper/kesintivar";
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

async function appendGitHubSummary(markdown: string): Promise<void> {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;
  try {
    await fs.appendFile(summaryPath, markdown + "\n", "utf8");
  } catch {
    // yoksay
  }
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const fetchDetails = !args.has("--no-details");
  const allowBlocked = args.has("--allow-blocked");

  await fs.mkdir(DISTRICTS_DIR, { recursive: true });
  const existing = await readExistingMaster();

  let result;
  try {
    result = await scrapeAnkaraOutages({
      fetchDetails,
      existingOutages: existing?.outages ?? [],
      concurrency: 5,
      onProgress: (msg) => console.log(`[sync-ankara] ${msg}`),
    });
  } catch (err) {
    if (err instanceof UpstreamBlockedError && allowBlocked) {
      const notice = [
        "### Kaynak Erişim Uyarısı (HTTP " + err.status + ")",
        "",
        `- **Sebep:** \`kesintivar.com\` Cloudflare koruması GitHub Actions'ın bulut/datacenter IP adresinden gelen isteği (${err.status}) engelledi.`,
        "- **Mevcut Veri:** Repodaki mevcut `data/` dosyaları korundu, üzerine yazılmadı.",
        "- **Çözüm:** Veriyi Türkiye IP'li bilgisayarınızdan `npm run sync:push` komutuyla güncelleyebilir veya repoya `self-hosted` bir runner ekleyip `SYNC_RUNNER=self-hosted` tanımlayabilirsiniz.",
      ].join("\n");

      console.warn("[sync-ankara] UYARI:", err.message);
      console.warn(
        "[sync-ankara] --allow-blocked aktif olduğu için mevcut data/ dosyaları korundu."
      );
      await appendGitHubSummary(notice);
      return;
    }
    throw err;
  }

  const { dataset, districtFiles } = result;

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
