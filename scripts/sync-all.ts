import { PROVINCE_SLUGS } from "../src/lib/provinces";
import { syncProvince, writeProvincesIndex } from "./sync-province";

async function main() {
  const args = new Set(process.argv.slice(2));
  const fetchDetails = !args.has("--no-details");
  const allowBlocked = args.has("--allow-blocked");

  const errors: Array<{ province: string; error: unknown }> = [];

  for (const province of PROVINCE_SLUGS) {
    try {
      await syncProvince(province, { fetchDetails, allowBlocked });
    } catch (err) {
      console.error(`[sync-all] ${province} senkronizasyon hatası:`, err);
      errors.push({ province, error: err });
    }
  }

  await writeProvincesIndex();

  if (errors.length > 0) {
    throw new Error(
      `${errors.length} il senkronizasyonunda hata oluştu: ${errors
        .map((e) => e.province)
        .join(", ")}`
    );
  }
}

main().catch((err) => {
  console.error("[sync-all] Hata:", err);
  process.exit(1);
});
