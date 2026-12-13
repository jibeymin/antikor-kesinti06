# Beyza İçin Arayüz (Frontend) Çalışma Rehberi

Bu proje **Backend + Veri Senkronizasyonu** ve **Tasarım + Frontend** katmanları birbirinden tamamen ayrılacak şekilde düzenlenmiştir.

## 1. Kimin Hangi Klasörle Çalışacağı

### Beyza'nın Alanı (Tasarım & Arayüz)
- `src/styles/theme.ts` — Renk paleti ve buton tokenları
- `src/app/globals.css` — CSS değişkenleri (`--btn-*`, `--bg-*`, `--text-*`)
- `src/app/layout.tsx` ve `src/app/**/page.tsx` — Sayfa tasarımları
- `src/components/**` — UI bileşenleri (`Button.tsx`, `OutageExplorer.tsx` vb.)
- `src/hooks/useOutages.ts` — Hazır veri çekme hookları

### Backend Alanı (Dokunmana Gerek Yok)
- `src/lib/scraper/kesintivar.ts` — `kesintivar.com/ankara` veri çekici
- `src/lib/data/outage-service.ts` — Filtreleme, arama, sayfalama servisi
- `src/app/api/v1/**` — CORS açık REST API uçları
- `scripts/sync-ankara.ts` & `.github/workflows/sync-ankara.yml` — Otomatik veri çekimi
- `data/**` — GitHub Actions tarafından güncellenen JSON veri dosyaları

---

## 2. Tanımlı Renk Paleti ve Buton Tokenları

`src/styles/theme.ts` ve `src/app/globals.css` içerisinde birebir tanımlıdır:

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

### Hazır `Button` Kullanımı
```tsx
import { Button } from "@/components/ui/Button";

<Button variant="primary">Kaydet</Button>
<Button variant="secondary" active>Filtre</Button>
<Button variant="danger">Temizle</Button>
<Button disabled>Pasif</Button>
```

---

## 3. Arayüzde Kullanabileceğin Hazır Hooklar & Tipler

- `useOutages(filters)` — `/api/v1/kesintiler` ucundan filtreli kesinti listesi çeker.
- `useAnkaraSummary()` — `/api/v1/ozet` ucundan toplam aktif/planlı ve ilçe sayılarını çeker.
- Tüm tipler `src/types/outage.ts` içindedir (`OutageRecord`, `DistrictSummary`, `OutageSummary`).

---

## 4. Yerel Çalıştırma

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresinden tasarımı canlı görebilirsin.
