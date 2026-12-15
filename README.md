# Ankara & Adıyaman Elektrik & Su Kesintileri — Açık Veri ve API Sistemi

`https://kesintivar.com/ankara` (25 ilçe) ve `https://kesintivar.com/adiyaman` (9 ilçe) üzerinden elektrik ve su kesinti verilerini detaylarıyla (mahalle, sokak, cadde, bulvar, koordinat, sebep, kurum) çeken, GitHub üzerinde JSON olarak saklayan ve Vercel üzerinden CORS açık REST API + web arayüzü olarak sunan sistem.

> Mevcut Ankara uçları (`?il=` parametresi verilmeden çağrıldığında) %100 geriye dönük uyumlu şekilde Ankara verisini döndürmeye devam eder.

## Mimari

1. **Veri Çekici (`scripts/sync-all.ts`, `scripts/sync-ankara.ts`, `scripts/sync-adiyaman.ts` & `src/lib/scraper/kesintivar.ts`)**
   - Ankara (25 ilçe) ve Adıyaman (9 ilçe) il/ilçe sayfalarını tarar.
   - Aktif, planlı ve son tamamlanan kesintileri tekilleştirir.
   - Her kesintinin detay sayfasından sokak, cadde, bulvar ve koordinat verilerini zenginleştirir (tamamlanan kayıtlar önbellekten tekrar kullanılır).
   - Çıktıları `data/` klasörüne yazar:
     - `data/iller.json` (tüm illerin özet indeksi)
     - Ankara: `data/ankara-kesintiler.json`, `data/ozet.json`, `data/ilceler.json`, `data/ilceler/<ilce-slug>.json`
     - Adıyaman: `data/adiyaman/adiyaman-kesintiler.json`, `data/adiyaman/ozet.json`, `data/adiyaman/ilceler.json`, `data/adiyaman/ilceler/<ilce-slug>.json`
2. **GitHub Actions (`.github/workflows/sync-ankara.yml`)**
   - Her 30 dakikada bir otomatik çalışır, `data/` klasörünü güncelleyip repoya commitler.
   - Commit sonrası Vercel projesi otomatik olarak güncel veriyi yayınlar.
3. **Vercel REST API (`src/app/api/v1/...`)**
   - Tüm uçlarda `Access-Control-Allow-Origin: *` CORS başlıkları açıktır.
   - Mobil uygulamalar ve harici web siteleri doğrudan tüketebilir.

## API Uçları

| Method | Endpoint | Açıklama |
| --- | --- | --- |
| `GET` | `/api/v1/iller` | Desteklenen illeri (`ankara`, `adiyaman`) ve özetlerini listeler |
| `GET` | `/api/v1/health` | Sistem ve son senkronizasyon durumu (`?il=ankara\|adiyaman\|hepsi`) |
| `GET` | `/api/v1/ozet` | İl geneli ve ilçe özet sayıları (`?il=ankara\|adiyaman\|hepsi`) |
| `GET` | `/api/v1/kesintiler` | Filtrelenebilir, aranabilir, sayfalanabilir kesinti listesi |
| `GET` | `/api/v1/kesintiler/[id]` | Tekil kesinti detayı |
| `GET` | `/api/v1/ilceler` | İlçe listesi (`?il=ankara\|adiyaman\|hepsi`, `?geojson=true` destekli) |
| `GET` | `/api/v1/ilceler/[slug]` | Tek ilçenin kesintileri ve mahalleleri (`?il=adiyaman` ile Adıyaman Gölbaşı) |
| `GET` | `/api/v1/geojson` | Harita için GeoJSON `FeatureCollection` (`?il=ankara\|adiyaman\|hepsi`) |
| `POST` | `/api/v1/sync` | `Authorization: Bearer $SYNC_SECRET` ile anlık yenileme |

### `/api/v1/kesintiler` Sorgu Parametreleri
- `il`: `ankara` (varsayılan) | `adiyaman` | `hepsi`
- `ilce`: İlçe slug veya adı (virgülle çoklu: `cankaya,mamak` veya `merkez,kahta`)
- `servis`: `elektrik` | `su`
- `durum`: `aktif` | `planli` | `tamamlandi`
- `mahalle`: Mahalle adı araması
- `kurum`: Kurum araması (`ASKİ`, `Başkent EDAŞ`, `AKEDAŞ`)
- `q`: Mahalle, sokak, cadde, sebep içinde tam metin arama
- `sirala`: `yeni` | `eski` | `bitis`
- `sayfa`: Sayfa numarası (varsayılan `1`)
- `limit`: Sayfa başına kayıt (varsayılan `50`, maks `250`)
- `live=1`: Diskteki dosya yerine doğrudan kaynaktan canlı çekim yapar

## Kurulum ve Yayınlama (GitHub + Vercel)

```bash
# 1. Yerelde ilk veriyi çek
npm run sync

# 2. Geliştirme sunucusunu başlat
npm run dev
```

GitHub reposu oluşturup pushladıktan sonra:
1. GitHub Repo Settings -> Actions -> General -> **Workflow permissions** ayarını `Read and write permissions` yapın.
2. **Önemli (Cloudflare HTTP 403 Notu):** `kesintivar.com` Cloudflare koruması GitHub Actions'ın (`ubuntu-latest`) bulut/datacenter IP adreslerini `HTTP 403` ile engelleyebilir. Bu durumda:
   - İş akışı `--allow-blocked` ile mevcut `data/` dosyalarını korur ve Summary ekranında uyarı gösterir.
   - Veriyi kendi Türkiye IP'li bilgisayarınızdan istediğiniz zaman tek tıkla veya komutla çekip GitHub'a göndermek için:
     - Proje kökündeki `veriyi-guncelle.bat` dosyasına çift tıklayın **veya** terminalde şunu çalıştırın:
     ```bash
     npm run sync:push
     ```
   - Veya Türkiye IP'li bir sunucuya GitHub **self-hosted runner** kurup Repo Settings -> Variables altına `SYNC_RUNNER=self-hosted` ekleyebilirsiniz.
3. Vercel Dashboard -> **Add New Project** ile GitHub reposunu bağlayın ve Deploy edin.
4. Beyza için arayüz ve tasarım planı dokümanları:
   - [BEYZA_ADIYAMAN_TASARIM_PLANI.md](./BEYZA_ADIYAMAN_TASARIM_PLANI.md) — **Yeni:** Adıyaman (02) ve çoklu il arayüz tasarım planı
   - [BEYZA_TASARIM_PLANI.md](./BEYZA_TASARIM_PLANI.md) — Faz bazlı temel tasarım planı, renk/buton tokenları, sayfa mimarisi ve Git akışı
   - [BEYZA_GUIDE.md](./BEYZA_GUIDE.md) — Hızlı başlangıç ve bileşen kullanım rehberi
