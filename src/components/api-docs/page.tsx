import type { Metadata } from "next";
import Link from "next/link";

import {
  ArrowLeft,
  Code2,
  Database,
  Globe,
  ExternalLink,
  ShieldCheck,
  LockKeyhole,
  Clock3,
  Terminal,
  Smartphone,
  BookOpen,
} from "lucide-react";

import { Card } from "@/components/ui/Card";

import { CopyButton } from "@/components/api-docs/CopyButton";

import { CodePanel } from "@/components/api-docs/CodePanel";

import { readMasterDataset } from "@/lib/data/outage-service";

import { formatDateTR } from "@/utils/outageFormat";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "API Dokümantasyonu | Antikor Kesinti",
  description:
    "Ankara elektrik ve su kesintileri REST API geliştirici dokümantasyonu.",
};

/* =======================================================
   API ENDPOINTLERİ
   ======================================================= */

const ENDPOINTS = [
  {
    method: "GET",
    path: "/api/v1/health",
    title: "Sistem durumu",
    description:
      "Sistem sağlık durumunu ve son senkronizasyon bilgisini döndürür.",
    example: "/api/v1/health",
    protected: false,
  },
  {
    method: "GET",
    path: "/api/v1/ozet",
    title: "Ankara genel özeti",
    description:
      "Aktif, planlı ve tamamlanan kesinti sayılarını ve ilçe dağılımlarını döndürür.",
    example: "/api/v1/ozet",
    protected: false,
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler",
    title: "Kesinti kayıtları",
    description:
      "Kesintileri ilçe, hizmet, durum, mahalle, kurum ve arama kriterlerine göre filtreler.",
    example: "/api/v1/kesintiler?ilce=cankaya&durum=aktif&limit=10",
    protected: false,
  },
  {
    method: "GET",
    path: "/api/v1/kesintiler/{id}",
    title: "Kesinti detayı",
    description:
      "Tekil kesintinin mahalle, sokak, cadde, bulvar, sebep ve koordinat bilgilerini döndürür.",
    example: null,
    protected: false,
  },
  {
    method: "GET",
    path: "/api/v1/ilceler",
    title: "İlçe listesi",
    description:
      "Ankara ilçelerini ve isteğe bağlı GeoJSON sınırlarını listeler.",
    example: "/api/v1/ilceler?geojson=true",
    protected: false,
  },
  {
    method: "GET",
    path: "/api/v1/ilceler/{slug}",
    title: "İlçe detayı",
    description:
      "Belirli bir ilçenin kesinti kayıtlarını ve mahalle bilgilerini döndürür.",
    example: "/api/v1/ilceler/cankaya",
    protected: false,
  },
  {
    method: "GET",
    path: "/api/v1/geojson",
    title: "Coğrafi veriler",
    description:
      "Leaflet ve diğer harita sistemleri için GeoJSON FeatureCollection verisi üretir.",
    example: "/api/v1/geojson?tip=hepsi",
    protected: false,
  },
  {
    method: "POST",
    path: "/api/v1/sync",
    title: "Veri senkronizasyonu",
    description:
      "Yetkili sistemler için veri senkronizasyon işlemini başlatır. Bearer token gerektirir.",
    example: null,
    protected: true,
  },
];

/* =======================================================
   SORGU PARAMETRELERİ
   ======================================================= */

const PARAMETERS = [
  {
    name: "ilce",
    type: "string",
    description: "İlçe adı veya slug. Çoklu seçim desteklenir.",
    example: "cankaya,mamak",
  },
  {
    name: "servis",
    type: "string",
    description: "Elektrik veya su hizmeti.",
    example: "elektrik | su",
  },
  {
    name: "durum",
    type: "string",
    description: "Kesintinin mevcut durumu.",
    example: "aktif | planli | tamamlandi",
  },
  {
    name: "mahalle",
    type: "string",
    description: "Mahalle adı üzerinden filtreleme.",
    example: "Etlik",
  },
  {
    name: "kurum",
    type: "string",
    description: "Kesintiden sorumlu kurum.",
    example: "ASKİ",
  },
  {
    name: "q",
    type: "string",
    description: "Tam metin araması.",
    example: "bakım",
  },
  {
    name: "sirala",
    type: "string",
    description: "Kesinti kayıtlarının sıralanması.",
    example: "yeni | eski | bitis",
  },
  {
    name: "sayfa",
    type: "number",
    description: "Sayfa numarası. Varsayılan: 1.",
    example: "1",
  },
  {
    name: "limit",
    type: "number",
    description: "Sayfa başına kayıt. Varsayılan 50, maksimum 250.",
    example: "50",
  },
];

/* =======================================================
   ENTEGRASYON ÖRNEKLERİ
   ======================================================= */

const JAVASCRIPT_EXAMPLE = `const BASE_URL = "https://SIZIN-VERCEL-DOMAIN.vercel.app";

async function getOutages() {
  const params = new URLSearchParams({
    ilce: "cankaya",
    durum: "aktif",
    limit: "50"
  });

  const response = await fetch(
    \`\${BASE_URL}/api/v1/kesintiler?\${params}\`
  );

  const result = await response.json();

  if (!response.ok || !result.ok) {
    throw new Error(
      result.error || "Veriler yüklenemedi."
    );
  }

  return result.data;
}

getOutages()
  .then(console.log)
  .catch(console.error);`;

const KOTLIN_EXAMPLE = `import retrofit2.Response
import retrofit2.http.GET
import retrofit2.http.Query
import okhttp3.ResponseBody

interface AntikorKesintiApi {

    @GET("api/v1/kesintiler")
    suspend fun getOutages(
        @Query("ilce") district: String? = null,
        @Query("servis") service: String? = null,
        @Query("durum") status: String? = null,
        @Query("sayfa") page: Int = 1,
        @Query("limit") limit: Int = 50
    ): Response<ResponseBody>

    @GET("api/v1/ozet")
    suspend fun getSummary(): Response<ResponseBody>
}`;

const JSON_EXAMPLE = JSON.stringify(
  {
    ok: true,
    meta: {
      syncedAt: null,
      source: "https://kesintivar.com/ankara",
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 1,
    },
    data: [],
  },
  null,
  2,
);

const GITHUB_EXAMPLE = `https://raw.githubusercontent.com/jibeymin/antikor-kesinti06/main/data/ankara-kesintiler.json

https://raw.githubusercontent.com/jibeymin/antikor-kesinti06/main/data/ilceler/cankaya.json`;

/* =======================================================
   API DOCS PAGE
   ======================================================= */

export default async function ApiDocsPage() {
  const dataset = await readMasterDataset();

  return (
    <main className="antikor-container py-8 sm:py-10">
      {/* GERİ DÖN */}

      <Link
        href="/"
        className="
          mb-6 inline-flex items-center gap-2
          text-sm font-semibold
          text-[var(--text-muted)]
          hover:text-[var(--text-primary)]
        "
      >
        <ArrowLeft size={17} />
        Ana panele dön
      </Link>

      {/* HERO */}

      <section
        className="
        relative mb-8 overflow-hidden
        rounded-[24px] border
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
        p-6 sm:p-10
      "
      >
        <div
          aria-hidden="true"
          className="
            pointer-events-none absolute
            -right-20 -top-20 h-72 w-72
            rounded-full bg-blue-500/10
            blur-[100px]
          "
        />

        <div className="relative">
          <div
            className="
            mb-5 flex h-14 w-14
            items-center justify-center
            rounded-2xl
            bg-[var(--bg-surface-elevated)]
            text-[var(--text-primary)]
          "
          >
            <Code2 size={29} />
          </div>

          <p
            className="
            mb-3 text-xs font-bold
            tracking-widest
            text-[var(--text-muted)]
          "
          >
            ANTIKOR / DEVELOPER PORTAL
          </p>

          <h1
            className="
            text-3xl font-extrabold
            tracking-tight
            text-[var(--text-primary)]
            sm:text-4xl lg:text-5xl
          "
          >
            API Dokümantasyonu
          </h1>

          <p
            className="
            mt-4 max-w-3xl
            text-sm leading-7
            text-[var(--text-muted)]
            sm:text-base
          "
          >
            Ankara elektrik ve su kesintisi verilerini web sitelerinize, mobil
            uygulamalarınıza ve diğer yazılım sistemlerinize entegre edin.
          </p>

          <div
            className="
            mt-6 flex flex-wrap gap-3
          "
          >
            <span className="badge-completed rounded-full border px-3 py-1.5 text-xs font-bold">
              REST API v1
            </span>

            <span className="badge-neutral rounded-full border px-3 py-1.5 text-xs font-semibold">
              JSON
            </span>

            <span className="badge-neutral rounded-full border px-3 py-1.5 text-xs font-semibold">
              CORS Açık
            </span>
          </div>

          <div
            className="
            mt-5 flex flex-wrap items-center gap-2
            text-xs text-[var(--text-muted)]
          "
          >
            <Clock3 size={15} />
            Son veri senkronizasyonu:
            {formatDateTR(dataset.meta.syncedAt)}
          </div>
        </div>
      </section>

      {/* TEKNİK ÖZET */}

      <section
        className="
        mb-8 grid grid-cols-1 gap-4
        sm:grid-cols-2 xl:grid-cols-4
      "
      >
        <InfoCard
          icon={<Globe size={21} />}
          label="CORS Politikası"
          value="Tüm origin'ler"
          description="Access-Control-Allow-Origin: *"
        />

        <InfoCard
          icon={<Database size={21} />}
          label="Kayıtlı Kesinti"
          value={dataset.summary.totalOutages.toLocaleString("tr-TR")}
          description="Mevcut veri kümesindeki kayıtlar"
        />

        <InfoCard
          icon={<Code2 size={21} />}
          label="Yanıt Formatı"
          value="JSON"
          description="UTF-8 JSON Envelope"
        />

        <InfoCard
          icon={<ShieldCheck size={21} />}
          label="Yetkilendirme"
          value="GET: Açık"
          description="Senkronizasyon için Bearer token"
        />
      </section>

      {/* SAYFA İÇİ NAVİGASYON */}

      <Card className="mb-8" padding="sm">
        <nav
          aria-label="Dokümantasyon bölümleri"
          className="flex flex-wrap gap-2"
        >
          {[
            ["endpointler", "Endpointler"],
            ["parametreler", "Parametreler"],
            ["ornekler", "Kod örnekleri"],
            ["guvenlik", "Yetkilendirme"],
          ].map(([id, label]) => (
            <a
              key={id}
              href={`#${id}`}
              className="
                rounded-xl px-4 py-3
                text-sm font-semibold
                text-[var(--text-muted)]
                hover:bg-[var(--bg-surface-elevated)]
                hover:text-[var(--text-primary)]
              "
            >
              {label}
            </a>
          ))}
        </nav>
      </Card>

      {/* ENDPOINTLER */}

      <section id="endpointler" className="mb-10 scroll-mt-28">
        <SectionTitle
          icon={<Terminal size={23} />}
          title="API endpointleri"
          description="Sistemde kullanılabilen REST API uçları."
        />

        <div className="space-y-4">
          {ENDPOINTS.map((endpoint) => (
            <Card key={endpoint.path} hoverable>
              <div
                className="
                flex flex-wrap items-center
                justify-between gap-3
              "
              >
                <div
                  className="
                  flex min-w-0 flex-wrap
                  items-center gap-3
                "
                >
                  <span
                    className={`
                      rounded-lg border
                      px-3 py-1.5
                      text-xs font-extrabold
                      ${
                        endpoint.method === "GET"
                          ? "badge-completed"
                          : "badge-planned"
                      }
                    `}
                  >
                    {endpoint.method}
                  </span>

                  <code
                    className="
                    break-all text-sm font-semibold
                    text-[var(--text-primary)]
                  "
                  >
                    {endpoint.path}
                  </code>
                </div>

                <CopyButton value={endpoint.path} />
              </div>

              <h3
                className="
                mt-4 text-base font-bold
                text-[var(--text-primary)]
              "
              >
                {endpoint.title}
              </h3>

              <p
                className="
                mt-2 text-sm leading-7
                text-[var(--text-muted)]
              "
              >
                {endpoint.description}
              </p>

              {endpoint.example && (
                <div
                  className="
                  mt-4 flex flex-wrap
                  items-center gap-3
                  border-t
                  border-[var(--border-subtle)]
                  pt-4
                "
                >
                  <a
                    href={endpoint.example}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                      inline-flex items-center gap-2
                      text-xs font-semibold
                      text-[var(--text-primary)]
                      hover:underline
                    "
                  >
                    JSON yanıtını aç
                    <ExternalLink size={14} />
                  </a>

                  <CopyButton value={endpoint.example} />
                </div>
              )}

              {endpoint.protected && (
                <div
                  className="
                  badge-planned mt-4
                  flex w-fit items-center gap-2
                  rounded-xl border px-3 py-2
                  text-xs font-semibold
                "
                >
                  <LockKeyhole size={15} />
                  Yetkilendirme gerekli
                </div>
              )}
            </Card>
          ))}
        </div>
      </section>

      {/* PARAMETRELER */}

      <section id="parametreler" className="mb-10 scroll-mt-28">
        <SectionTitle
          icon={<BookOpen size={23} />}
          title="Sorgu parametreleri"
          description="GET /api/v1/kesintiler için filtreleme seçenekleri."
        />

        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table
              className="
              w-full min-w-[650px]
              border-collapse text-left
              text-sm
            "
            >
              <thead
                className="
                bg-[var(--bg-surface-elevated)]
                text-[var(--text-primary)]
              "
              >
                <tr>
                  <th className="px-4 py-4">Parametre</th>
                  <th className="px-4 py-4">Tip</th>
                  <th className="px-4 py-4">Açıklama</th>
                  <th className="px-4 py-4">Örnek</th>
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
                    <td className="px-4 py-4">
                      <code className="font-semibold text-[var(--text-primary)]">
                        {parameter.name}
                      </code>
                    </td>

                    <td className="px-4 py-4 text-[var(--text-muted)]">
                      {parameter.type}
                    </td>

                    <td className="px-4 py-4 text-[var(--text-muted)]">
                      {parameter.description}
                    </td>

                    <td className="px-4 py-4">
                      <code className="text-xs text-[var(--text-primary)]">
                        {parameter.example}
                      </code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="mt-4">
          <h3 className="font-bold text-[var(--text-primary)]">
            GeoJSON parametreleri
          </h3>

          <div className="mt-4 space-y-3 text-sm text-[var(--text-muted)]">
            <p>
              <code>tip=hepsi</code> — İlçe sınırları ve kesinti noktaları.
            </p>

            <p>
              <code>tip=ilceler</code> — Yalnızca ilçe sınırları.
            </p>

            <p>
              <code>tip=noktalar</code> — Yalnızca kesinti noktaları.
            </p>

            <p>
              <code>geojson=true</code> — İlçe listesine coğrafi sınır bilgisi
              ekler.
            </p>

            <p className="text-xs leading-6">
              GeoJSON servisinde kesinti noktaları, sorgu başına en fazla 250
              kesinti kaydından oluşturulur.
            </p>
          </div>
        </Card>
      </section>

      {/* KOD ÖRNEKLERİ */}

      <section id="ornekler" className="mb-10 scroll-mt-28">
        <SectionTitle
          icon={<Smartphone size={23} />}
          title="Entegrasyon örnekleri"
          description="Web ve Android uygulamaları için kullanım örnekleri."
        />

        <div className="space-y-5">
          <CodePanel
            title="Web uygulaması"
            language="JavaScript / Fetch API"
            code={JAVASCRIPT_EXAMPLE}
          />

          <CodePanel
            title="Android API arayüzü"
            language="Kotlin / Retrofit"
            code={KOTLIN_EXAMPLE}
          />

          <CodePanel
            title="Örnek API yanıt yapısı"
            language="JSON — temsili boş sonuç"
            code={JSON_EXAMPLE}
          />

          <CodePanel
            title="Statik veri adresleri"
            language="GitHub Raw"
            code={GITHUB_EXAMPLE}
          />
        </div>

        <p
          className="
          mt-4 text-xs leading-6
          text-[var(--text-muted)]
        "
        >
          JavaScript örneğindeki Vercel adresini yayınlanan projenin gerçek
          domain adresiyle değiştirin. Kotlin örneği temel Retrofit arayüzüdür;
          uygulamanızda veri modelleriyle genişletilebilir.
        </p>
      </section>

      {/* GÜVENLİK */}

      <section id="guvenlik" className="scroll-mt-28">
        <SectionTitle
          icon={<ShieldCheck size={23} />}
          title="Yetkilendirme ve güvenlik"
          description="API erişim politikaları."
        />

        <Card padding="lg">
          <div className="flex items-start gap-4">
            <div
              className="
              flex h-12 w-12 shrink-0
              items-center justify-center
              rounded-xl
              bg-[var(--bg-surface-elevated)]
              text-[var(--text-primary)]
            "
            >
              <LockKeyhole size={23} />
            </div>

            <div className="min-w-0">
              <h3 className="font-bold text-[var(--text-primary)]">
                Açık veri erişimi
              </h3>

              <p
                className="
                mt-2 text-sm leading-7
                text-[var(--text-muted)]
              "
              >
                Herkese açık GET endpointleri üzerinden kesinti verilerine
                erişilebilir. Veri senkronizasyonu başlatmak için yetkilendirme
                gereklidir.
              </p>
            </div>
          </div>

          <div
            className="
            mt-5 rounded-xl border
            border-[var(--border-subtle)]
            bg-[var(--bg-surface-elevated)]
            p-4
          "
          >
            <code className="break-all text-sm text-[var(--text-primary)]">
              Authorization: Bearer &lt;SYNC_SECRET&gt;
            </code>
          </div>

          <p
            className="
            mt-4 text-xs leading-6
            text-[var(--text-muted)]
          "
          >
            SYNC_SECRET yalnızca güvenli sunucu ortamlarında kullanılmalıdır.
            Frontend kodlarında, mobil uygulamalarda veya herkese açık GitHub
            dosyalarında paylaşılmamalıdır.
          </p>
        </Card>
      </section>
    </main>
  );
}

/* =======================================================
   YARDIMCI BİLEŞENLER
   ======================================================= */

function InfoCard({
  icon,
  label,
  value,
  description,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  description: string;
}) {
  return (
    <Card hoverable>
      <div
        className="
        mb-4 flex items-center gap-3
        text-[var(--text-muted)]
      "
      >
        {icon}

        <span className="text-xs font-semibold">{label}</span>
      </div>

      <p
        className="
        break-words text-xl font-extrabold
        text-[var(--text-primary)]
      "
      >
        {value}
      </p>

      <p
        className="
        mt-2 break-words text-xs
        leading-6 text-[var(--text-muted)]
      "
      >
        {description}
      </p>
    </Card>
  );
}

function SectionTitle({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <div
        className="
        flex h-12 w-12 shrink-0
        items-center justify-center
        rounded-xl border
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
        text-[var(--text-primary)]
      "
      >
        {icon}
      </div>

      <div>
        <h2
          className="
          text-xl font-extrabold
          text-[var(--text-primary)]
        "
        >
          {title}
        </h2>

        <p
          className="
          mt-1 text-sm
          text-[var(--text-muted)]
        "
        >
          {description}
        </p>
      </div>
    </div>
  );
}
