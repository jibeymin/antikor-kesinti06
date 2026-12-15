import { promises as fs } from "fs";
import path from "path";
import {
  getProvinceConfig,
  PROVINCE_SLUGS,
} from "../src/lib/provinces";
import {
  scrapeProvinceOutages,
  UpstreamBlockedError,
} from "../src/lib/scraper/kesintivar";
import type { OutageDataset, ProvinceSlug } from "../src/types/outage";

const DATA_DIR = path.join(process.cwd(), "data");
const PROVINCES_INDEX_FILE = path.join(DATA_DIR, "iller.json");

async function readExistingMaster(
  masterFile: string
): Promise<OutageDataset | null> {
  try {
    const raw = await fs.readFile(masterFile, "utf8");
    return JSON.parse(raw) as OutageDataset;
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

export interface SyncProvinceOptions {
  fetchDetails?: boolean;
  allowBlocked?: boolean;
  concurrency?: number;
}

export interface SyncProvinceOutcome {
  province: ProvinceSlug;
  status: "synced" | "blocked";
  dataset: OutageDataset | null;
}

export async function syncProvince(
  provinceSlug: ProvinceSlug,
  options: SyncProvinceOptions = {}
): Promise<SyncProvinceOutcome> {
  const config = getProvinceConfig(provinceSlug);
  const tag = `[sync-${provinceSlug}]`;
  const fetchDetails = options.fetchDetails ?? true;
  const allowBlocked = options.allowBlocked ?? false;
  const concurrency = options.concurrency ?? 5;

  const masterFile = path.join(DATA_DIR, config.masterRelativePath);
  const summaryFile = path.join(DATA_DIR, config.summaryRelativePath);
  const districtsIndexFile = path.join(
    DATA_DIR,
    config.districtsIndexRelativePath
  );
  const districtsDir = path.join(DATA_DIR, config.districtsDirRelativePath);

  await fs.mkdir(path.dirname(masterFile), { recursive: true });
  await fs.mkdir(districtsDir, { recursive: true });

  const existing = await readExistingMaster(masterFile);

  let result;
  try {
    result = await scrapeProvinceOutages(provinceSlug, {
      fetchDetails,
      existingOutages: existing?.outages ?? [],
      concurrency,
      onProgress: (msg) => console.log(`${tag} ${msg}`),
    });
  } catch (err) {
    if (err instanceof UpstreamBlockedError && allowBlocked) {
      const notice = [
        `### ${config.name} Kaynak Erişim Uyarısı (HTTP ${err.status})`,
        "",
        `- **Sebep:** \`kesintivar.com\` Cloudflare koruması GitHub Actions'ın bulut/datacenter IP adresinden gelen isteği (${err.status}) engelledi.`,
        "- **Mevcut Veri:** Repodaki mevcut `data/` dosyaları korundu, üzerine yazılmadı.",
        "- **Çözüm:** Veriyi Türkiye IP'li bilgisayarınızdan `npm run sync:push` komutuyla güncelleyebilir veya repoya `self-hosted` bir runner ekleyip `SYNC_RUNNER=self-hosted` tanımlayabilirsiniz.",
      ].join("\n");

      console.warn(`${tag} UYARI:`, err.message);
      console.warn(
        `${tag} --allow-blocked aktif olduğu için mevcut data/ dosyaları korundu.`
      );
      await appendGitHubSummary(notice);
      return { province: provinceSlug, status: "blocked", dataset: existing };
    }
    throw err;
  }

  const { dataset, districtFiles } = result;

  await fs.writeFile(
    masterFile,
    JSON.stringify(dataset, null, 2) + "\n",
    "utf8"
  );

  await fs.writeFile(
    summaryFile,
    JSON.stringify(
      {
        meta: dataset.meta,
        summary: dataset.summary,
        districts: dataset.districts.map((d) => ({
          id: d.id,
          name: d.name,
          slug: d.slug,
          province: d.province,
          provinceSlug: d.provinceSlug,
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
    districtsIndexFile,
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
    const targetPath = path.join(districtsDir, `${file.district.slug}.json`);
    await fs.writeFile(
      targetPath,
      JSON.stringify(file, null, 2) + "\n",
      "utf8"
    );
  }

  console.log(
    `${tag} Başarılı: ${dataset.summary.totalOutages} kesinti (${dataset.summary.totalActive} aktif, ${dataset.summary.totalPlanned} planlı, ${dataset.summary.totalCompleted} tamamlandı) -> ${path.relative(process.cwd(), masterFile)}`
  );

  return { province: provinceSlug, status: "synced", dataset };
}

export async function writeProvincesIndex(): Promise<void> {
  const entries = [];
  for (const slug of PROVINCE_SLUGS) {
    const config = getProvinceConfig(slug);
    const masterFile = path.join(DATA_DIR, config.masterRelativePath);
    const dataset = await readExistingMaster(masterFile);
    entries.push({
      slug: config.slug,
      name: config.name,
      plateCode: config.plateCode,
      source: config.sourceUrl,
      center: config.center,
      defaultZoom: config.defaultZoom,
      syncedAt: dataset?.meta.syncedAt ?? null,
      summary: dataset?.summary ?? null,
    });
  }

  await fs.writeFile(
    PROVINCES_INDEX_FILE,
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        provinces: entries,
      },
      null,
      2
    ) + "\n",
    "utf8"
  );
}
