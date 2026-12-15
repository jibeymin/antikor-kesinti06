# Beyza İçin Adıyaman & Çoklu İl Tasarım ve Frontend Planı

Merhaba Beyza!  
Backend ekibi olarak mevcut **Ankara** kesinti bağlantısını ve API yapısını **hiç bozmadan**, sisteme ikinci il olarak **Adıyaman (02)** desteğini ekledik. Artık backend hem Ankara'nın 25 ilçesinden hem de Adıyaman'ın 9 ilçesinden aktif, planlı ve tamamlanan kesintileri (mahalle, sokak, cadde, kurum ve GeoJSON poligon sınırlarıyla birlikte) çekiyor.

Bu plan, mevcut **Ankara arayüzünü koruyarak** Adıyaman'ı ve il seçimi deneyimini tasarıma sorunsuz entegre edebilmen için adım adım hazırlanmıştır.

---

## 1. Rol Paylaşımı ve Güvence

| Katman | Sorumlu | Klasörler / Dosyalar |
| --- | --- | --- |
| **Tasarım & Frontend** | **Beyza** | `src/styles/theme.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/**/page.tsx`, `src/components/**`, `src/hooks/**` |
| **Backend & Veri & Otomasyon** | **Backend (Hazır)** | `src/lib/**`, `src/app/api/**`, `scripts/**`, `data/**`, `.github/workflows/**` |

> **Önemli Not:** Mevcut Ankara veri akışı (`GET /api/v1/ozet`, `GET /api/v1/kesintiler`, `GET /api/v1/ilceler`, `GET /api/v1/geojson`) `?il=` parametresi gönderilmediğinde **varsayılan olarak Ankara** dönmeye devam eder. Yani mevcut uygulama/site bağlantısı kesinlikle etkilenmez.

---

## 2. Backend'den Gelen Yeni Adıyaman Verileri ve Uçları

Backend tüm mevcut API uçlarına `il` parametresi desteği ve yeni bir `/api/v1/iller` ucu ekledi:

| İhtiyaç | Endpoint | Örnek Kullanım | Açıklama |
| --- | --- | --- | --- |
| Desteklenen iller ve özetleri | `GET /api/v1/iller` | `/api/v1/iller` | Ankara (`06`) ve Adıyaman (`02`) için isim, plaka, harita merkezi (`center`), zoom ve özet sayıları döner. |
| İl bazlı özet ve ilçeler | `GET /api/v1/ozet` | `/api/v1/ozet?il=adiyaman` | Adıyaman özeti + 9 ilçe (`Besni`, `Çelikhan`, `Gerger`, `Gölbaşı`, `Kahta`, `Merkez`, `Samsat`, `Sincik`, `Tut`). |
| Tüm illerin birleşik özeti | `GET /api/v1/ozet` | `/api/v1/ozet?il=hepsi` | Ankara + Adıyaman toplam sayıları ve `provinces` kırılımı. |
| İl bazlı kesinti listesi | `GET /api/v1/kesintiler` | `/api/v1/kesintiler?il=adiyaman&durum=planli` | `il=ankara`, `il=adiyaman` veya `il=hepsi` ile filtreleme. |
| İlçeler + GeoJSON sınırları | `GET /api/v1/ilceler` | `/api/v1/ilceler?il=adiyaman&geojson=true` | Adıyaman'ın 9 ilçesinin poligon sınırlarını ve kesinti sayılarını döner. |
| Tek ilçe detayı | `GET /api/v1/ilceler/{slug}` | `/api/v1/ilceler/golbasi?il=adiyaman` | **Kritik:** Hem Ankara'da hem Adıyaman'da `Gölbaşı (golbasi)` ilçesi vardır! Adıyaman Gölbaşı için mutlaka `?il=adiyaman` gönderilmelidir. |
| Harita FeatureCollection | `GET /api/v1/geojson` | `/api/v1/geojson?il=adiyaman&tip=hepsi` | Harita poligonları ve kesinti noktaları. |

### `useOutages` Hook Güncellemesi
`src/hooks/useOutages.ts` artık `filters.il` (`"ankara" | "adiyaman" | "hepsi"`) alanını destekler:
```ts
const { items, total, loading } = useOutages({
  il: selectedProvince, // "ankara" | "adiyaman" | "hepsi"
  ilce: selectedDistrict,
  servis: selectedService,
  durum: selectedStatus,
  q: debouncedSearch,
});
```

---

## 3. Tasarım Sistemi (Mevcut Tokenlara Tam Uyum)

`src/styles/theme.ts` ve `src/app/globals.css` içindeki renk paleti, buton tokenları (`#00082D`, `#0D1C4D`, `#E11D48`, `#F2F4FF`, `#B4B4B4`, `12px` radius) **aynen korunacaktır**. Ek il rozetleri için önerilen görsel ayrım:

- **İl Seçici Sekmeleri (Segmented Control / Pill Tabs):**
  - Pasif il sekmesi: `bg-transparent`, border `rgba(180, 180, 180, 0.22)`, metin `#B4B4B4`, hover `#15275A`.
  - Aktif il sekmesi: `bg-[#00082D]`, border `#B4B4B4`, metin `#F2F4FF`, plaka rozeti (`06` / `02`) küçük pill olarak yanında.
- **İl & Kurum Rozetleri (`Badge.tsx`):**
  - **Ankara (`06`):** Başkent EDAŞ / ASKİ rozetlerinin yanında nötr koyu rozet (`06 Ankara`).
  - **Adıyaman (`02`):** **AKEDAŞ** (elektrik) ve ilgili su kurumu için aynı `#38BDF8` / `#60A5FA` servis renkleriyle uyumlu `02 Adıyaman` etiketi.

---

## 4. Adım Adım Frontend / Tasarım Görevleri (Fazlar)

### Faz 1: İl Seçici (Province Switcher) Bileşeni (`src/components/layout/` veya `src/components/ui/`)
1. **`ProvinceSwitcher.tsx` bileşeni oluştur:**
   - Seçenekler: **Ankara (06)** · **Adıyaman (02)** · (opsiyonel) **Tümü**.
   - Her sekmede aktif kesinti sayısı varsa küçük kırmızı (`#E11D48`) nokta/sayaç rozeti göster.
   - Seçili il URL query parametresinde (`?il=adiyaman`) veya global state'te tutulabilir (URL query kullanmak link paylaşımında ve `/ilceler` <-> `/harita` geçişlerinde seçili ilin korunmasını sağlar!).
2. **`Navbar.tsx` güncellemesi:**
   - Marka başlığı olan `ANTIKOR` altında "Ankara Kesinti" ifadesini dinamik veya kapsayıcı hale getir (örn. `Antikor Kesinti • Ankara & Adıyaman` veya seçili ile göre `Ankara` / `Adıyaman`).
   - Nav linklerinin (`Ana Panel`, `İlçeler`, `Harita`) seçili `?il=` parametresini koruması kullanıcı deneyimini çok akıcı yapar.

### Faz 2: Ana Panel (`src/app/page.tsx` & `src/components/outages/OutageExplorer.tsx`)
1. **SSR Başlangıç Desteği (`src/app/page.tsx`):**
   - `searchParams` içinden `il` parametresini oku (`"ankara"` varsayılan, `"adiyaman"` veya `"hepsi"` destekli).
   - `readDatasetForQuery({ il })` ile sunucu tarafında doğru ilin özetini, ilçelerini ve ilk 24 kesintisini yükle.
2. **Hero & Özet Kartları (`OutageExplorer.tsx` & `SummaryCards.tsx`):**
   - Başlık ve alt açıklama seçili ile göre dinamik değişsin:
     - Ankara seçiliyken: *"Ankara Elektrik & Su Kesintileri"* (`X / 25 İlçe`)
     - Adıyaman seçiliyken: *"Adıyaman Elektrik & Su Kesintileri"* (`X / 9 İlçe`)
     - Tümü seçiliyken: *"Ankara & Adıyaman Kesintileri"* (`X / 34 İlçe`)
   - İl değiştirildiğinde `selectedDistrict` state'ini sıfırla (`""`), `/api/v1/ozet?il=...` ve `useOutages({ il, ... })` üzerinden yeni ilin ilçe listesi ve kesintilerini yükle.
3. **Kesinti Kartları (`OutageCard.tsx`):**
   - Özellikle **"Tümü"** seçiliyken kartın üst köşesinde hangi ile ait olduğunu gösteren küçük bir il etiketi (`Ankara` / `Adıyaman`) göster (Adıyaman'daki *Gölbaşı* ile Ankara'daki *Gölbaşı* karışmasın!).

### Faz 3: İlçe Rehberi (`/ilceler` ve `/ilceler/[slug]`)
1. **`/ilceler` (`src/app/ilceler/page.tsx` & `DistrictDirectory.tsx`):**
   - Üst kısma il seçici (`Ankara (25 İlçe)` / `Adıyaman (9 İlçe)`) ekle.
   - `DistrictCard.tsx` içindeki ilçe detay linkini seçili ile göre üret:
     - Ankara için `/ilceler/${district.slug}` (mevcut linkler bozulmaz!)
     - Adıyaman için `/ilceler/${district.slug}?il=adiyaman` (özellikle `/ilceler/golbasi?il=adiyaman` için şart!)
2. **`/ilceler/[slug]` (`src/app/ilceler/[slug]/page.tsx`):**
   - `searchParams.il` değerini okuyarak `readMasterDataset({ il })` çağır.
   - Üst breadcrumb metnini dinamik yap: `ANKARA / İLÇELER` yerine `{dataset.meta.province.toLocaleUpperCase("tr-TR")} / İLÇELER`.
   - "Tüm ilçelere dön" linki Adıyaman'dayken `/ilceler?il=adiyaman` adresine dönsün.

### Faz 4: İnteraktif Harita (`/harita` & `src/components/map/OutageMap.tsx`)
1. **Dinamik Harita Merkezi ve Zoom:**
   - `/api/v1/geojson?tip=hepsi&il=${selectedProvince}` ucundan seçili ilin poligonlarını çek.
   - İl değiştiğinde Leaflet haritasını yumuşak geçişle (`map.flyTo(...)` veya `fitBounds(...)`) yeni ile odakla:
     - **Ankara merkezi:** `[39.9334, 32.8597]`, zoom `9`
     - **Adıyaman merkezi:** `[37.7648, 38.2786]`, zoom `10`
     - **Tümü:** İki ilin poligon sınırlarını kapsayacak şekilde `fitBounds`
   - **Not:** Adıyaman'ın 9 ilçesinin (`Besni`, `Çelikhan`, `Gerger`, `Gölbaşı`, `Kahta`, `Merkez`, `Samsat`, `Sincik`, `Tut`) tamamı GeoJSON `Polygon` verisine sahiptir! Eğer bir kesintide nokta koordinatı (`coordinates`) yoksa bile ilçe poligonu üzerinde yoğunluk rengi gösterilmelidir.

### Faz 5: API Dokümantasyonu (`/api-docs`) & Footer
1. `src/app/api-docs/page.tsx` sayfasındaki örnek uçlara `?il=adiyaman`, `?il=hepsi` ve yeni `GET /api/v1/iller` ucunu ekle.
2. `Footer.tsx` içindeki kaynak ve kapsam bilgisini "Ankara (25 İlçe) & Adıyaman (9 İlçe)" olarak güncelle.

---

## 5. Dikkat Edilmesi Gereken Kritik Detaylar

1. **Gölbaşı Çakışması:** Hem Ankara'da (`06`) hem Adıyaman'da (`02`) `Gölbaşı` (`slug: "golbasi"`) ilçesi bulunuyor. Adıyaman verisi çekerken ve `/ilceler/golbasi` sayfasına giderken mutlaka `?il=adiyaman` query parametresini taşı.
2. **Ankara Geriye Dönük Uyumluluğu:** Hiç `?il=` parametresi verilmeden açılan `/`, `/ilceler`, `/harita`, `/ilceler/cankaya` gibi sayfalar varsayılan olarak Ankara açılmaya devam etmeli.
3. **Boş Su Kesintisi Durumu:** Adıyaman tarafında bazı dönemlerde sadece elektrik kesintileri (AKEDAŞ) gelip su kesintisi `0` olabilir; özet kartlarında `0` değerleri temiz ve tutarlı görünmeli, hata vermemeli.

---

## 6. Git Çalışma Akışı ve Test Adımları

1. Yeni bir tasarım dalı aç:
   ```bash
   git checkout -b feat/beyza-adiyaman-ui
   ```
2. Yerelde geliştirme sunucusunu başlat ve test et:
   ```bash
   npm run dev
   npm run typecheck
   npm run lint
   ```
3. Tarayıcıda kontrol listesi:
   - `http://localhost:3000` (Varsayılan Ankara — mevcut görünüm sorunsuz çalışmalı)
   - `http://localhost:3000/?il=adiyaman` (Adıyaman kesintileri ve 9 ilçe)
   - `http://localhost:3000/ilceler/golbasi` vs `http://localhost:3000/ilceler/golbasi?il=adiyaman`
   - `http://localhost:3000/harita?il=adiyaman` (Adıyaman harita odağı ve 9 ilçe poligonu)
4. Hazır olunca commit & push yapıp `main` dalına Pull Request aç:
   ```bash
   git add src/components src/app src/styles src/hooks
   git commit -m "feat(ui): adiyaman ve coklu il arayuz destegi eklendi"
   git push -u origin feat/beyza-adiyaman-ui
   ```
