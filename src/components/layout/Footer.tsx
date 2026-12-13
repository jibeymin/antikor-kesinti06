import Link from "next/link";

import { Github, ExternalLink, Zap, Droplets } from "lucide-react";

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
            grid grid-cols-1
            gap-8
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
              Ankara ve 25 ilçesindeki elektrik ve su kesintilerini tek noktadan
              takip edebileceğiniz açık veri platformu.
            </p>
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

            <div
              className="
                flex flex-col gap-3
                text-sm
                text-[var(--text-muted)]
              "
            >
              <Link href="/" className="hover:text-[var(--text-primary)]">
                Ana Panel
              </Link>

              <Link
                href="/ilceler"
                className="hover:text-[var(--text-primary)]"
              >
                Ankara İlçeleri
              </Link>

              <Link href="/harita" className="hover:text-[var(--text-primary)]">
                Kesinti Haritası
              </Link>

              <Link
                href="/api-docs"
                className="hover:text-[var(--text-primary)]"
              >
                API Dokümantasyonu
              </Link>
            </div>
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
                flex flex-col gap-3
                text-sm
                text-[var(--text-muted)]
              "
            >
              <span>Başkent EDAŞ</span>

              <span>ASKİ</span>

              <a
                href="https://kesintivar.com/ankara"
                target="_blank"
                rel="noopener noreferrer"
                className="
                  inline-flex items-center gap-2
                  hover:text-[var(--text-primary)]
                "
              >
                KesintiVar
                <ExternalLink size={13} />
              </a>
            </div>
          </div>

          {/* GELİŞTİRİCİ */}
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

              <Link
                href="/api-docs"
                className="hover:text-[var(--text-primary)]"
              >
                REST API
              </Link>

              <span>Antikor Açık Veri Sistemi</span>
            </div>
          </div>
        </div>

        {/* ALT BİLGİ */}
        <div
          className="
            mt-8
            flex flex-col gap-3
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
          <span>© {new Date().getFullYear()} Antikor Kesinti 06</span>

          <span>GitHub & Vercel altyapısıyla geliştirilmiştir.</span>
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
