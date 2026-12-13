# Beyza İçin Tasarım ve Frontend Geliştirme Planı

Bu belge, **Ankara Elektrik & Su Kesintileri** projesinde **Beyza'nın** arayüz tasarımını ve frontend kodlamasını backend ekibinden bağımsız, hızlı ve sorunsuz şekilde yürütebilmesi için hazırlanmış adım adım tasarım planıdır.

---

## 1. Rol Paylaşımı ve Klasör Sınırları

| Katman | Sorumlu | Klasörler / Dosyalar |
| --- | --- | --- |
| **Tasarım & Frontend** | **Beyza** | `src/styles/theme.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/**/page.tsx`, `src/components/**`, `src/hooks/**` |
| **Backend & Veri & Otomasyon** | **Backend** | `src/lib/**`, `src/app/api/**`, `scripts/**`, `data/**`, `.github/workflows/**` |

> **Kural:** Tasarım ve yeni sayfa/bileşen geliştirirken `src/app/api/`, `src/lib/` ve `data/` klasörlerine müdahale etmene gerek yoktur; tüm veriler hazır API uçlarından ve hooklardan gelir.

---

## 2. Zorunlu Renk Paleti ve Buton Sistemi

Tüm butonlar, rozetler, kartlar ve etkileşimli alanlar aşağıdaki token sistemine bağlı kalmalıdır (`src/styles/theme.ts` ve `src/app/globals.css` içinde hazır tanımlıdır):

```ts
buttons: {
  primary: "#00082D",
  primaryHover: "#0D1C4D",
  primaryActive: "#00105C",

  secondary: "transparent",
  secondaryHover: "#15275A",

  text: "#F2F4FF",
  icon: "#B4B4B4",
  border: "#B4B4B4",

  disabled: "#273963",
  disabledText: "#B4B4B4",

  danger: "#E11D48",
  dangerHover: "#BE123C",

  focusRing: "#B4B4B4",
  radius: "12px",
}
```

### Görsel Hiyerarşi Tokenları
- **Ana Arka Plan (Canvas):** `#04081A`
- **Kart / Panel Yüzeyi (Surface):** `#08102E`
- **Yükseltilmiş Alan / Input / Hover Yüzeyi:** `#0D1740`
- **Ana Metin:** `#F2F4FF`
- **İkincil Metin / İkonlar / Kenarlıklar:** `#B4B4B4`
- **İnce Kenarlıklar:** `rgba(180, 180, 180, 0.22)`
- **Köşe Yuvarlaklığı:** Her bileşen ve kartta minimum `12px` (`rounded-[var(--btn-radius)]`)
- **Durum Vurguları:**
  - **Aktif Kesinti (Acil):** `#E11D48` (danger)
  - **Planlı Kesinti:** `#F59E0B` (amber)
  - **Tamamlandı:** `#10B981` (emerald)
  - **Elektrik:** `#38BDF8` · **Su:** `#60A5FA`

---

## 3. Tasarım Fazları (Adım Adım Yol Haritası)

### Faz 1: Tasarım Sistemi & Ortak Bileşenler (`src/components/ui/`)
1. **`Button.tsx` (Mevcut — Özelleştirilebilir):** `primary`, `secondary`, `danger`, `disabled` durumları tokenlara bağlı.
2. **`Badge.tsx` (Eklenecek):** Servis tipi (`Elektrik` / `Su`), kesinti durumu (`Aktif` / `Planlı` / `Tamamlandı`) ve kurum (`Başkent EDAŞ` / `ASKİ`) etiketleri.
3. **`Card.tsx` & `StatCard.tsx` (Eklenecek):** `#08102E` yüzey, `12px` radius, hafif `#B4B4B4` kenarlık.
4. **`Input.tsx` & `Select.tsx` (Eklenecek):** Arama kutusu ve ilçe seçici için tutarlı odak halkası (`focusRing: #B4B4B4`).
5. **`Navbar.tsx` & `Footer.tsx` (`src/components/layout/`):** Marka logosu, "Ana Panel", "İlçeler", "Harita", "API Dokümantasyonu" bağlantıları ve son senkronizasyon saati göstergesi.

### Faz 2: Ana Sayfa Deneyimi (`src/app/page.tsx` & `src/components/outages/`)
1. **Hero / Özet Şeridi:**
   - Toplam Aktif Kesinti (`#E11D48` vurgulu), Planlı Kesinti, Etkilenen İlçe (`X / 25`) ve Son Güncelleme saati.
   - Veri kaynağı: `GET /api/v1/ozet` veya SSR'dan gelen `initialSummary`.
2. **Hızlı Filtre & Arama Barı:**
   - Mahalle, sokak, cadde, bulvar veya sebep içinde canlı arama (`q`).
   - 25 ilçe seçici (`ilce`), servis filtresi (`Elektrik` / `Su`), durum filtresi (`Aktif` / `Planlı` / `Tamamlandı`).
   - Filtre temizle butonu (`variant="danger"`).
3. **Kesinti Kartları & Detay Görünümü:**
   - Her kartta: Kurum adı, ilçe + mahalleler, başlangıç / tahmini bitiş saati, tahmini süre (`durationMinutes`), kesinti sebebi (`cause`).
   - "Sokak & Detaylar" butonuyla açılan sokak/cadde/bulvar listesi, koordinat bilgisi ve kaynak linki (`sourceUrl`).

### Faz 3: İlçe Sayfaları & İnteraktif Ankara Haritası
1. **İlçe Rehberi (`/ilceler` ve `/ilceler/[slug]`):**
   - 25 ilçenin kart görünümü (aktif/planlı sayılarıyla).
   - Seçilen ilçeye ait mahalle listesi ve o ilçenin kesintileri.
   - Veri kaynağı: `GET /api/v1/ilceler` ve `GET /api/v1/ilceler/{slug}`.
2. **Ankara Harita Görünümü (`/harita` veya Ana Sayfa Sekmesi):**
   - `/api/v1/geojson?tip=hepsi` ucundan 25 ilçenin poligon sınırlarını (`Polygon`) ve kesinti noktalarını (`Point`) çeker.
   - Kesinti yoğunluğuna göre ilçe renklendirme (`#00082D` → `#15275A` → `#E11D48`).

### Faz 4: Mobil Uyumluluk & Mikro Etkileşimler
- **Responsive Breakpoint'ler:** Mobil (`<640px`) tek sütun kartlar ve yapışkan filtre butonu; Tablet (`640px–1024px`) 2 sütun; Masaüstü (`>1024px`) harita + liste bölünmüş görünüm.
- **Yükleme & Boş Durumlar:** Skeleton loading kartları, "Seçili filtrelerde aktif kesinti bulunmuyor" boş ekran tasarımı.
- **Erişilebilirlik:** Klavye navigasyonunda `#B4B4B4` `focusRing` görünürlüğü korunmalı.

---

## 4. Arayüzün Besleneceği Backend Uçları

| İhtiyaç | Endpoint / Hook | Örnek Parametreler |
| --- | --- | --- |
| Özet ve ilçe sayıları | `useAnkaraSummary()` / `GET /api/v1/ozet` | `?live=1` (opsiyonel) |
| Filtreli kesinti listesi | `useOutages(filters)` / `GET /api/v1/kesintiler` | `?ilce=cankaya&servis=elektrik&durum=aktif&q=sokak` |
| Tek kesinti detayı | `GET /api/v1/kesintiler/{id}` | — |
| 25 ilçe + GeoJSON sınır | `GET /api/v1/ilceler?geojson=true` | — |
| Tek ilçe kesintileri | `GET /api/v1/ilceler/{slug}` | `?durum=planli` |
| Harita FeatureCollection | `GET /api/v1/geojson` | `?tip=hepsi` / `ilceler` / `noktalar` |

---

## 5. Git Çalışma Akışı (Beyza & Backend)

1. Kendi tasarım geliştirme dalını aç:
   ```bash
   git checkout -b feat/beyza-tasarim
   ```
2. Tasarım değişikliklerini yap ve yerelde test et:
   ```bash
   npm run dev
   npm run typecheck
   npm run lint
   ```
3. Commit & Push yap, GitHub üzerinden `main` dalına Pull Request aç (Vercel her PR için otomatik Preview URL oluşturur, tasarımı canlı linkten kontrol edebilirsiniz):
   ```bash
   git add src/components src/app src/styles
   git commit -m "feat(ui): beyza arayüz tasarımı güncellendi"
   git push -u origin feat/beyza-tasarim
   ```
