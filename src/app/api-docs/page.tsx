import Link from "next/link";
import { ArrowLeft, Code2, Database, Globe } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { readMasterDataset } from "@/lib/data/outage-service";

export const revalidate = 300;

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/v1/ozet",
    desc: "Ankara geneli aktif/planlı/tamamlanan kesinti özetini ve 25 ilçenin sayısal dağılımını döner.",
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler?ilce=cankaya&servis=elektrik&durum=aktif&q=sokak&sayfa=1&limit=50",
    desc: "Tüm kesintileri ilçe, servis (elektrik|su), durum (aktif|planli|tamamlandi), mahalle, kurum ve tam metin aramasına göre filtreler.",
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler/{id}",
    desc: "Tekil kesintinin sokak, cadde, bulvar, mahalle, sebep ve koordinat detaylarını döner.",
  },
  {
    method: "GET",
    path: "/api/v1/ilceler?geojson=true",
    desc: "Ankara'nın 25 ilçesini ve isteğe bağlı GeoJSON sınır poligonlarını listeler.",
  },
  {
    method: "GET",
    path: "/api/v1/ilceler/{slug}",
    desc: "Belirli bir ilçenin (ör. cankaya, mamak, kecioren) tüm kesintilerini ve mahalle listesini döner.",
  },
  {
    method: "GET",
    path: "/api/v1/geojson?tip=hepsi",
    desc: "Harita bileşenleri (Leaflet, Mapbox, Google Maps) için GeoJSON FeatureCollection üretir.",
  },
  {
    method: "GET",
    path: "/api/v1/health",
    desc: "Sistem durumu ve son senkronizasyon bilgisini döner.",
  },
];

export default async function ApiDocsPage() {
  const dataset = await readMasterDataset();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-6">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Ankara Kesinti API Dokümantasyonu
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            CORS tüm domainlere açıktır. Kendi uygulamanızdan veya diğer
            sitelerden doğrudan JSON çekebilirsiniz.
          </p>
        </div>
        <Link href="/">
          <Button
            variant="secondary"
            leftIcon={<ArrowLeft className="h-4 w-4" />}
          >
            Panele Dön
          </Button>
        </Link>
      </div>

      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Globe className="h-4 w-4 text-[var(--btn-icon)]" />
            <span>CORS Politikası</span>
          </div>
          <p className="mt-2 font-semibold text-[var(--text-primary)]">
            Access-Control-Allow-Origin: *
          </p>
        </div>
        <div className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Database className="h-4 w-4 text-[var(--btn-icon)]" />
            <span>Kayıtlı Kesinti</span>
          </div>
          <p className="mt-2 font-semibold text-[var(--text-primary)]">
            {dataset.summary.totalOutages} kayıt / {dataset.summary.districtCount}{" "}
            ilçe
          </p>
        </div>
        <div className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Code2 className="h-4 w-4 text-[var(--btn-icon)]" />
            <span>Yanıt Formatı</span>
          </div>
          <p className="mt-2 font-semibold text-[var(--text-primary)]">
            UTF-8 JSON Envelope
          </p>
        </div>
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Endpoint Listesi
        </h2>
        {ENDPOINTS.map((ep) => (
          <div
            key={ep.path}
            className="rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[var(--btn-primary)] px-2 py-0.5 text-xs font-semibold text-[var(--btn-text)] border border-[var(--btn-border)]/40">
                {ep.method}
              </span>
              <code className="text-sm text-[var(--text-primary)]">
                {ep.path}
              </code>
            </div>
            <p className="mt-2 text-sm text-[var(--text-muted)]">{ep.desc}</p>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Örnek Kullanım (Diğer Siteler &amp; Mobil Uygulamalar)
        </h2>
        <pre className="overflow-x-auto rounded-[var(--btn-radius)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-primary)]">
{`// Başka bir web sitesinden veya React Native / Expo uygulamasından çekme:
const res = await fetch(
  "https://SIZIN-VERCEL-DOMAIN.vercel.app/api/v1/kesintiler?ilce=cankaya&durum=aktif"
);
const { ok, meta, data } = await res.json();

// GitHub Raw üzerinden doğrudan statik JSON çekme:
// https://raw.githubusercontent.com/<KULLANICI>/<REPO>/main/data/ankara-kesintiler.json
// https://raw.githubusercontent.com/<KULLANICI>/<REPO>/main/data/ilceler/cankaya.json`}
        </pre>
      </section>
    </main>
  );
}
