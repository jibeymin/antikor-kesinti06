import { syncProvince, writeProvincesIndex } from "./sync-province";

async function main() {
  const args = new Set(process.argv.slice(2));
  const fetchDetails = !args.has("--no-details");
  const allowBlocked = args.has("--allow-blocked");

  await syncProvince("ankara", { fetchDetails, allowBlocked });
  await writeProvincesIndex();
}

main().catch((err) => {
  console.error("[sync-ankara] Hata:", err);
  process.exit(1);
});
