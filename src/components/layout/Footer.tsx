"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Github, ExternalLink, Zap, Droplets } from "lucide-react";

import {
  normalizeProvince,
  getProvinceName,
  withProvince,
} from "@/utils/province";

import type { ProvinceFilter } from "@/types/outage";

const linkClassName = "transition-colors hover:text-[var(--text-primary)]";

function FooterLinks({ province }: { province: ProvinceFilter }) {
  const provinceName = getProvinceName(province);

  return (
    <div className="flex flex-col gap-3 text-sm text-[var(--text-muted)]">
      <Link href={withProvince("/", province)} className={linkClassName}>
        Ana Panel
      </Link>

      <Link href={withProvince("/ilceler", province)} className={linkClassName}>
        {provinceName} İlçeleri
      </Link>

      <Link href={withProvince("/harita", province)} className={linkClassName}>
        Kesinti Haritası
      </Link>

      <Link
        href={withProvince("/api-docs", province)}
        className={linkClassName}
      >
        API Dokümantasyonu
      </Link>
    </div>
  );
}

function ProvinceFooterLinks() {
  const searchParams = useSearchParams();

  const province = normalizeProvince(searchParams.get("il"));

  return <FooterLinks province={province} />;
}

function RestApiLink() {
  const searchParams = useSearchParams();

  const province = normalizeProvince(searchParams.get("il"));

  return (
    <Link href={withProvince("/api-docs", province)} className={linkClassName}>
      REST API
    </Link>
  );
}

export function Footer() {
  return (
    <footer
      className="
        mt-auto
        border-t
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
      "
    >
      <div className="antikor-container py-10">
        <div
          className="
            grid grid-cols-1 gap-8
            sm:grid-cols-2
            lg:grid-cols-4
          "
        >
          {/* MARKA BİLGİSİ */}

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Zap size={20} className="text-[var(--service-electricity)]" />

              <Droplets size={20} className="text-[var(--service-water)]" />

              <span
                className="
                  text-base font-extrabold
                  text-[var(--text-primary)]
                "
              >
                ANTIKOR
              </span>
            </div>

            <p
              className="
                max-w-xs
                text-sm leading-7
                text-[var(--text-muted)]
              "
            >
              Ankara ve Adıyaman&apos;ın toplam 34 ilçesindeki elektrik ve su
              kesintilerini tek noktadan takip edebileceğiniz açık veri
              platformu.
            </p>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/"
                className="
                  inline-flex items-center gap-2
                  rounded-lg border
                  border-[var(--border-subtle)]
                  bg-[var(--bg-surface-elevated)]
                  px-2.5 py-1.5
                  text-xs font-semibold
                  text-[var(--text-primary)]
                  transition-colors
                  hover:border-[var(--border-strong)]
                "
              >
                <span className="font-extrabold">06</span>
                Ankara
              </Link>

              <Link
                href="/?il=adiyaman"
                className="
                  inline-flex items-center gap-2
                  rounded-lg border
                  border-[var(--border-subtle)]
                  bg-[var(--bg-surface-elevated)]
                  px-2.5 py-1.5
                  text-xs font-semibold
                  text-[var(--text-primary)]
                  transition-colors
                  hover:border-[var(--border-strong)]
                "
              >
                <span className="font-extrabold">02</span>
                Adıyaman
              </Link>
            </div>

            <p className="text-xs text-[var(--text-muted)]">2 İl • 34 İlçe</p>
          </div>

          {/* HIZLI BAĞLANTILAR */}

          <div>
            <h3
              className="
                mb-4 text-sm font-bold
                text-[var(--text-primary)]
              "
            >
              Hızlı Bağlantılar
            </h3>

            <Suspense fallback={<FooterLinks province="ankara" />}>
              <ProvinceFooterLinks />
            </Suspense>
          </div>

          {/* VERİ KAYNAKLARI */}

          <div>
            <h3
              className="
                mb-4 text-sm font-bold
                text-[var(--text-primary)]
              "
            >
              Veri Kaynakları
            </h3>

            <div
              className="
                flex flex-col gap-4
                text-sm
                text-[var(--text-muted)]
              "
            >
              <div className="space-y-2">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  06 • Ankara
                </p>

                <p>Başkent EDAŞ</p>

                <p>ASKİ</p>

                <a
                  href="https://kesintivar.com/ankara"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    inline-flex items-center gap-2
                    hover:text-[var(--text-primary)]
                  "
                >
                  KesintiVar Ankara
                  <ExternalLink size={13} />
                </a>
              </div>

              <div
                className="
                  space-y-2
                  border-t
                  border-[var(--border-subtle)]
                  pt-3
                "
              >
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  02 • Adıyaman
                </p>

                <p>AKEDAŞ</p>

                <p>İlgili su hizmeti kurumları</p>

                <a
                  href="https://kesintivar.com/adiyaman"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="
                    inline-flex items-center gap-2
                    hover:text-[var(--text-primary)]
                  "
                >
                  KesintiVar Adıyaman
                  <ExternalLink size={13} />
                </a>
              </div>
            </div>
          </div>

          {/* GELİŞTİRİCİLER */}

          <div>
            <h3
              className="
                mb-4 text-sm font-bold
                text-[var(--text-primary)]
              "
            >
              Geliştiriciler
            </h3>

            <div
              className="
                flex flex-col gap-3
                text-sm
                text-[var(--text-muted)]
              "
            >
              <a
                href="https://github.com/jibeymin/antikor-kesinti06"
                target="_blank"
                rel="noopener noreferrer"
                className="
                  inline-flex items-center gap-2
                  hover:text-[var(--text-primary)]
                "
              >
                <Github size={17} />
                GitHub
              </a>

              <Suspense
                fallback={
                  <Link href="/api-docs" className={linkClassName}>
                    REST API
                  </Link>
                }
              >
                <RestApiLink />
              </Suspense>

              <Link
                href="/api/v1/iller"
                target="_blank"
                className="
                  inline-flex items-center gap-2
                  hover:text-[var(--text-primary)]
                "
              >
                Desteklenen İller API
                <ExternalLink size={13} />
              </Link>

              <span>Antikor Açık Veri Sistemi</span>
            </div>
          </div>
        </div>

        {/* ALT BİLGİ */}

        <div
          className="
            mt-8 flex flex-col gap-3
            border-t
            border-[var(--border-subtle)]
            pt-6
            text-xs
            text-[var(--text-muted)]
            sm:flex-row
            sm:items-center
            sm:justify-between
          "
        >
          <span>
            © {new Date().getFullYear()} Antikor Kesinti • 06 &amp; 02
          </span>

          <span>GitHub &amp; Vercel altyapısıyla geliştirilmiştir.</span>
        </div>

        <p
          className="
            mt-4 text-xs leading-6
            text-[var(--text-muted)]
          "
        >
          Bu platform bağımsız bir bilgilendirme hizmetidir. Kesin ve güncel
          bilgiler için ilgili kurumların resmi duyurularını kontrol ediniz.
        </p>
      </div>
    </footer>
  );
}
