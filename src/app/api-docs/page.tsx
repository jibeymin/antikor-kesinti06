import type { Metadata } from "next";

import Link from "next/link";

import {
  ArrowLeft,
  Code2,
  Database,
  Globe,
  MapPin,
  Info,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

import { readDatasetForQuery } from "@/lib/data/outage-service";

import { normalizeProvince, withProvince } from "@/utils/province";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "API Dokümantasyonu | Antikor Kesinti",
  description:
    "Ankara ve Adıyaman elektrik ve su kesintileri için çoklu il destekli REST API dokümantasyonu.",
};

interface ApiDocsPageProps {
  searchParams: Promise<{
    il?: string | string[];
  }>;
}

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/v1/iller",
    example: "/api/v1/iller",
    desc: "Desteklenen illeri, plaka kodlarını, harita merkezlerini ve il bazlı kesinti özetlerini döner.",
  },
  {
    method: "GET",
    path: "/api/v1/ozet",
    example: "/api/v1/ozet",
    desc: "Varsayılan Ankara kesinti özeti ve 25 ilçenin sayısal dağılımı. Mevcut entegrasyonlarla geriye dönük uyumludur.",
  },
  {
    method: "GET",
    path: "/api/v1/ozet?il=adiyaman",
    example: "/api/v1/ozet?il=adiyaman",
    desc: "Adıyaman geneli aktif, planlı ve tamamlanan kesintiler ile 9 ilçenin özet bilgilerini döner.",
  },
  {
    method: "GET",
    path: "/api/v1/ozet?il=hepsi",
    example: "/api/v1/ozet?il=hepsi",
    desc: "Ankara ve Adıyaman için birleşik kesinti özeti ve il bazlı dağılımları döner.",
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler?il=ankara&ilce=cankaya&servis=elektrik&durum=aktif",
    example:
      "/api/v1/kesintiler?il=ankara&ilce=cankaya&servis=elektrik&durum=aktif",
    desc: "Kesintileri il, ilçe, hizmet türü, durum, mahalle, kurum, arama ve sayfalama parametreleriyle filtreler.",
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler?il=adiyaman&durum=planli",
    example: "/api/v1/kesintiler?il=adiyaman&durum=planli",
    desc: "Adıyaman ilindeki planlanan kesinti kayıtlarını listeler.",
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler?il=hepsi&durum=aktif",
    example: "/api/v1/kesintiler?il=hepsi&durum=aktif",
    desc: "Her iki ildeki aktif kesinti kayıtlarını birleşik olarak listeler.",
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler/{id}?il=adiyaman",
    desc: "Tekil kesinti kaydının mahalle, sokak, cadde, sebep, kurum ve koordinat detaylarını döner.",
  },
  {
    method: "GET",
    path: "/api/v1/ilceler?il=adiyaman&geojson=true",
    example: "/api/v1/ilceler?il=adiyaman&geojson=true",
    desc: "Adıyaman ilçelerini ve mevcut GeoJSON ilçe sınırlarını listeler.",
  },
  {
    method: "GET",
    path: "/api/v1/ilceler?il=hepsi",
    example: "/api/v1/ilceler?il=hepsi",
    desc: "Ankara ve Adıyaman ilçe verilerini birleşik olarak döner.",
  },
  {
    method: "GET",
    path: "/api/v1/ilceler/golbasi",
    example: "/api/v1/ilceler/golbasi",
    desc: "Varsayılan Ankara Gölbaşı ilçesinin kesintilerini ve mahalle bilgilerini döner.",
  },
  {
    method: "GET",
    path: "/api/v1/ilceler/golbasi?il=adiyaman",
    example: "/api/v1/ilceler/golbasi?il=adiyaman",
    desc: "Adıyaman Gölbaşı ilçesinin kesinti ve mahalle bilgilerini döner.",
  },
  {
    method: "GET",
    path: "/api/v1/geojson?il=adiyaman&tip=hepsi",
    example: "/api/v1/geojson?il=adiyaman&tip=hepsi",
    desc: "Adıyaman ilçe poligonları ve kesinti noktaları için GeoJSON FeatureCollection üretir.",
  },
  {
    method: "GET",
    path: "/api/v1/geojson?il=hepsi&tip=ilceler",
    example: "/api/v1/geojson?il=hepsi&tip=ilceler",
    desc: "Her iki ilin mevcut ilçe sınırlarını GeoJSON biçiminde döner.",
  },
  {
    method: "GET",
    path: "/api/v1/health",
    example: "/api/v1/health",
    desc: "Sistem durumu ve son senkronizasyon bilgilerini döner.",
  },
];

const PARAMETERS = [
  {
    name: "il",
    values: "ankara | adiyaman | hepsi",
    description: "İl seçimi. Varsayılan: ankara.",
  },
  {
    name: "ilce",
    values: "cankaya, golbasi, kahta...",
    description: "İlçe slug değeri.",
  },
  {
    name: "servis",
    values: "elektrik | su",
    description: "Hizmet türü.",
  },
  {
    name: "durum",
    values: "aktif | planli | tamamlandi",
    description: "Kesinti durumu.",
  },
  {
    name: "mahalle",
    values: "string",
    description: "Mahalle filtresi.",
  },
  {
    name: "kurum",
    values: "string",
    description: "Kurum adı filtresi.",
  },
  {
    name: "q",
    values: "string",
    description: "Tam metin araması.",
  },
  {
    name: "sayfa",
    values: "number",
    description: "Sayfa numarası.",
  },
  {
    name: "limit",
    values: "number",
    description: "Sayfa başına kayıt sayısı.",
  },
  {
    name: "sirala",
    values: "yeni | eski | bitis",
    description: "Kayıt sıralaması.",
  },
  {
    name: "tip",
    values: "hepsi | ilceler | noktalar",
    description: "GeoJSON katman türü.",
  },
  {
    name: "geojson",
    values: "true",
    description: "İlçe sınır verilerini dahil eder.",
  },
];

const CODE_EXAMPLE = `// Varsayılan Ankara sorgusu
const ankara = await fetch(
  "/api/v1/kesintiler"
).then(res => res.json());

// Adıyaman kesintileri
const adiyaman = await fetch(
  "/api/v1/kesintiler?il=adiyaman"
).then(res => res.json());

// Tüm illerdeki aktif kesintiler
const all = await fetch(
  "/api/v1/kesintiler?il=hepsi&durum=aktif"
).then(res => res.json());

// Adıyaman Gölbaşı
const golbasi = await fetch(
  "/api/v1/ilceler/golbasi?il=adiyaman"
).then(res => res.json());

// Adıyaman ilçe poligonları
const geojson = await fetch(
  "/api/v1/geojson?il=adiyaman&tip=ilceler"
).then(res => res.json());

// API yanıtını kontrol etme
if (adiyaman.ok) {
  console.log(adiyaman.meta);
  console.log(adiyaman.data);
}`;

const MOBILE_EXAMPLE = `// React Native / Expo veya harici web uygulaması
const API_BASE =
  "https://SIZIN-VERCEL-DOMAIN.vercel.app";

async function getOutages(il = "ankara") {
  const params = new URLSearchParams({
    il,
    durum: "aktif",
    sayfa: "1",
    limit: "50",
  });

  const res = await fetch(
    API_BASE + "/api/v1/kesintiler?" + params
  );

  const json = await res.json();

  if (!res.ok || !json.ok) {
    throw new Error(
      json.error || "Kesinti verileri alınamadı."
    );
  }

  return json.data;
}

const ankaraOutages = await getOutages();
const adiyamanOutages = await getOutages("adiyaman");`;

export default async function ApiDocsPage({ searchParams }: ApiDocsPageProps) {
  const query = await searchParams;

  const selectedProvince = normalizeProvince(
    Array.isArray(query.il) ? query.il[0] : query.il,
  );

  const { dataset, provinceDatasets } = await readDatasetForQuery({
    il: "hepsi",
  });

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* SAYFA BAŞLIĞI */}

      <div
        className="
          mb-8 flex flex-wrap
          items-center justify-between gap-4
          border-b
          border-[var(--border-subtle)]
          pb-6
        "
      >
        <div>
          <div
            className="
              mb-3 inline-flex items-center gap-2
              rounded-lg border
              border-[var(--border-subtle)]
              bg-[var(--bg-surface-elevated)]
              px-3 py-1.5
              text-xs font-semibold
              text-[var(--text-muted)]
            "
          >
            <Code2 size={15} />
            REST API v1
            <span className="opacity-50">•</span>
            Multi-Province
          </div>

          <h1
            className="
              text-2xl font-extrabold
              text-[var(--text-primary)]
              sm:text-3xl
            "
          >
            Antikor Kesinti API Dokümantasyonu
          </h1>

          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
            Ankara ve Adıyaman elektrik ve su kesintileri için açık veri
            API&apos;si. Web ve mobil uygulamalardan JSON verilerine
            erişebilirsiniz.
          </p>
        </div>

        <Link
          href={withProvince("/", selectedProvince)}
          className="
            inline-flex items-center gap-2
            rounded-xl border
            border-[var(--border-subtle)]
            bg-[var(--bg-surface)]
            px-4 py-3
            text-sm font-semibold
            text-[var(--text-primary)]
            hover:bg-[var(--bg-surface-elevated)]
          "
        >
          <ArrowLeft size={17} />
          Panele Dön
        </Link>
      </div>

      {/* API ÖZETİ */}

      <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoCard
          icon={<Globe size={18} />}
          title="CORS Politikası"
          value="Access-Control-Allow-Origin: *"
        />

        <InfoCard
          icon={<Database size={18} />}
          title="Kayıtlı Kesinti"
          value={`${dataset.summary.totalOutages.toLocaleString("tr-TR")} kayıt`}
        />

        <InfoCard
          icon={<MapPin size={18} />}
          title="Hizmet Kapsamı"
          value={`${provinceDatasets.length} İl / ${dataset.summary.districtCount} İlçe`}
        />

        <InfoCard
          icon={<Code2 size={18} />}
          title="Yanıt Formatı"
          value="UTF-8 JSON Envelope"
        />
      </section>

      {/* DESTEKLENEN İLLER */}

      <section className="mb-8">
        <h2 className="mb-4 text-lg font-bold text-[var(--text-primary)]">
          Desteklenen İller
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {provinceDatasets.map((item) => (
            <div
              key={item.meta.provinceSlug}
              className="
                rounded-2xl border
                border-[var(--border-subtle)]
                bg-[var(--bg-surface)]
                p-5
              "
            >
              <div className="flex items-center gap-3">
                <span
                  className="
                    flex h-11 w-11
                    items-center justify-center
                    rounded-xl
                    bg-[var(--btn-primary)]
                    text-sm font-extrabold
                    text-[var(--btn-text)]
                  "
                >
                  {item.meta.provinceSlug === "ankara" ? "06" : "02"}
                </span>

                <div>
                  <h3 className="font-bold text-[var(--text-primary)]">
                    {item.meta.province}
                  </h3>

                  <p className="text-xs text-[var(--text-muted)]">
                    {item.summary.districtCount} ilçe
                  </p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-[var(--text-muted)]">Aktif</p>

                  <strong className="mt-1 block text-lg text-[var(--status-active)]">
                    {item.summary.totalActive}
                  </strong>
                </div>

                <div>
                  <p className="text-[var(--text-muted)]">Planlı</p>

                  <strong className="mt-1 block text-lg text-[var(--status-planned)]">
                    {item.summary.totalPlanned}
                  </strong>
                </div>

                <div>
                  <p className="text-[var(--text-muted)]">Toplam</p>

                  <strong className="mt-1 block text-lg text-[var(--text-primary)]">
                    {item.summary.totalOutages}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* GERİYE DÖNÜK UYUMLULUK */}

      <section
        className="
          mb-5 flex items-start gap-3
          rounded-xl border
          border-[var(--border-subtle)]
          bg-[var(--bg-surface)]
          p-5
        "
      >
        <Info
          size={21}
          className="mt-0.5 shrink-0 text-[var(--service-electricity)]"
        />

        <div>
          <h2 className="font-bold text-[var(--text-primary)]">
            Geriye Dönük Uyumluluk
          </h2>

          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
            İl parametresi gönderilmediğinde API varsayılan olarak Ankara
            verisini döndürmeye devam eder. Mevcut web ve mobil uygulama
            entegrasyonlarının değiştirilmesi gerekmez.
          </p>
        </div>
      </section>

      {/* GÖLBAŞI UYARISI */}

      <section
        className="
          mb-8 flex items-start gap-3
          rounded-xl border
          border-[var(--status-planned)]
          bg-[var(--status-planned-bg)]
          p-5
        "
      >
        <AlertTriangle
          size={21}
          className="mt-0.5 shrink-0 text-[var(--status-planned)]"
        />

        <div className="min-w-0">
          <h2 className="font-bold text-[var(--text-primary)]">
            Aynı İsimli İlçeler
          </h2>

          <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">
            Ankara ve Adıyaman illerinde Gölbaşı ilçesi bulunmaktadır. Adıyaman
            Gölbaşı sorgularında il parametresini mutlaka belirtiniz.
          </p>

          <div className="mt-3 space-y-2 text-xs">
            <code className="block break-all text-[var(--text-primary)]">
              /api/v1/ilceler/golbasi
            </code>

            <code className="block break-all text-[var(--text-primary)]">
              /api/v1/ilceler/golbasi?il=adiyaman
            </code>
          </div>
        </div>
      </section>

      {/* ENDPOINT LİSTESİ */}

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          Endpoint Listesi
        </h2>

        {ENDPOINTS.map((endpoint) => (
          <div
            key={endpoint.path}
            className="
              rounded-xl border
              border-[var(--border-subtle)]
              bg-[var(--bg-surface)]
              p-4
            "
          >
            <div className="flex flex-wrap items-center gap-3">
              <span
                className="
                  shrink-0 rounded-md
                  border border-[var(--btn-border)]
                  bg-[var(--btn-primary)]
                  px-2 py-1
                  text-xs font-bold
                  text-[var(--btn-text)]
                "
              >
                {endpoint.method}
              </span>

              <code
                className="
                  min-w-0 flex-1
                  break-all text-sm
                  text-[var(--text-primary)]
                "
              >
                {endpoint.path}
              </code>

              {endpoint.example && (
                <Link
                  href={endpoint.example}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    inline-flex items-center gap-1
                    rounded-lg border
                    border-[var(--border-subtle)]
                    px-2.5 py-1.5
                    text-xs font-semibold
                    text-[var(--text-muted)]
                    hover:bg-[var(--bg-surface-elevated)]
                  "
                >
                  Dene
                  <ExternalLink size={13} />
                </Link>
              )}
            </div>

            <p className="mt-3 text-sm leading-6 text-[var(--text-muted)]">
              {endpoint.desc}
            </p>
          </div>
        ))}
      </section>

      {/* API PARAMETRELERİ */}

      <section className="mb-10">
        <h2 className="mb-4 text-lg font-bold text-[var(--text-primary)]">
          Sorgu Parametreleri
        </h2>

        <p className="mb-4 text-sm text-[var(--text-muted)]">
          Parametre desteği ilgili endpoint&apos;e göre değişiklik gösterebilir.
        </p>

        <div
          className="
            overflow-x-auto
            rounded-xl border
            border-[var(--border-subtle)]
            bg-[var(--bg-surface)]
          "
        >
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-[var(--bg-surface-elevated)]">
              <tr className="text-[var(--text-primary)]">
                <th className="px-4 py-4">Parametre</th>

                <th className="px-4 py-4">Değerler</th>

                <th className="px-4 py-4">Açıklama</th>
              </tr>
            </thead>

            <tbody>
              {PARAMETERS.map((parameter) => (
                <tr
                  key={parameter.name}
                  className="
                    border-t
                    border-[var(--border-subtle)]
                  "
                >
                  <td className="px-4 py-3">
                    <code className="font-semibold text-[var(--text-primary)]">
                      {parameter.name}
                    </code>
                  </td>

                  <td className="px-4 py-3 text-xs text-[var(--text-muted)]">
                    {parameter.values}
                  </td>

                  <td className="px-4 py-3 text-[var(--text-muted)]">
                    {parameter.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* KOD ÖRNEKLERİ */}

      <section className="space-y-5">
        <h2 className="text-lg font-bold text-[var(--text-primary)]">
          Örnek Kullanımlar
        </h2>

        <CodeExample
          title="JavaScript — Çoklu İl Sorguları"
          code={CODE_EXAMPLE}
        />

        <CodeExample
          title="Mobil Uygulama ve Harici Web Entegrasyonu"
          code={MOBILE_EXAMPLE}
        />

        <div
          className="
            rounded-xl border
            border-[var(--border-subtle)]
            bg-[var(--bg-surface)]
            p-4 text-sm leading-6
            text-[var(--text-muted)]
          "
        >
          Harici uygulamalarda örnek domain yerine projenizin gerçek Vercel
          adresini kullanınız.
        </div>
      </section>
    </main>
  );
}

function InfoCard({
  icon,
  title,
  value,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
}) {
  return (
    <div
      className="
        rounded-xl border
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
        p-4
      "
    >
      <div
        className="
          flex items-center gap-2
          text-xs text-[var(--text-muted)]
        "
      >
        {icon}

        {title}
      </div>

      <p className="mt-3 break-words font-bold text-[var(--text-primary)]">
        {value}
      </p>
    </div>
  );
}

function CodeExample({ title, code }: { title: string; code: string }) {
  return (
    <div
      className="
        overflow-hidden rounded-xl
        border
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
      "
    >
      <div
        className="
          flex items-center gap-2
          border-b
          border-[var(--border-subtle)]
          bg-[var(--bg-surface-elevated)]
          px-4 py-3
          text-sm font-semibold
          text-[var(--text-primary)]
        "
      >
        <Code2 size={16} />

        {title}
      </div>

      <pre
        className="
          overflow-x-auto
          p-5 text-xs leading-7
          text-[var(--text-primary)]
        "
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
