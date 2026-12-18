"use client";

import { Suspense, useEffect, useState } from "react";

import Link from "next/link";
import Image from "next/image";

import { usePathname, useSearchParams } from "next/navigation";

import { LayoutDashboard, MapPin, Map, Code2, Menu, X } from "lucide-react";

import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { SyncIndicator } from "./SyncIndicator";
import { ProvinceSwitcher } from "./ProvinceSwitcher";

import {
  normalizeProvince,
  getProvinceLabel,
  getProvinceName,
  withProvince,
  type ProvinceFilter,
} from "@/utils/province";

import type { ApiEnvelope, OutageSummary, ProvinceSlug } from "@/types/outage";

interface ProvinceSummaryItem {
  slug: ProvinceSlug;
  name: string;
  plateCode: string;
  summary: OutageSummary;
}

const navigation = [
  {
    label: "Ana Panel",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "İlçeler",
    href: "/ilceler",
    icon: MapPin,
  },
  {
    label: "Harita",
    href: "/harita",
    icon: Map,
  },
  {
    label: "API Dokümantasyonu",
    href: "/api-docs",
    icon: Code2,
  },
];

function NavbarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedProvince = normalizeProvince(searchParams.get("il"));

  const provinceName = getProvinceName(selectedProvince);

  const provinceLabel = getProvinceLabel(selectedProvince);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeCounts, setActiveCounts] = useState<
    Partial<Record<ProvinceFilter, number>>
  >({});

  /* =========================================
     İL BAZLI AKTİF KESİNTİ SAYAÇLARI
  ========================================= */

  useEffect(() => {
    const controller = new AbortController();

    async function loadProvinceSummaries() {
      try {
        const response = await fetch("/api/v1/iller", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          return;
        }

        const json = (await response.json()) as ApiEnvelope<
          ProvinceSummaryItem[]
        >;

        if (!json.ok || !Array.isArray(json.data)) {
          return;
        }

        const counts: Partial<Record<ProvinceFilter, number>> = {};

        for (const province of json.data) {
          counts[province.slug] = province.summary.totalActive;
        }

        if (
          typeof counts.ankara === "number" &&
          typeof counts.adiyaman === "number"
        ) {
          counts.hepsi = counts.ankara + counts.adiyaman;
        }

        if (!controller.signal.aborted) {
          setActiveCounts(counts);
        }
      } catch {
        // Sayaçlar alınamazsa navigasyon
        // normal şekilde çalışmaya devam eder.
      }
    }

    void loadProvinceSummaries();

    return () => {
      controller.abort();
    };
  }, []);

  function isActive(href: string) {
    if (href === "/") {
      return pathname === "/";
    }

    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header
      className="
        sticky top-0 z-40
        border-b
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
        shadow-sm
      "
    >
      <div className="antikor-container">
        <div
          className="
            flex min-h-20
            items-center
            justify-between
            gap-4
          "
        >
          {/* MARKA LOGOSU */}

          <Link
            href={withProvince("/", selectedProvince)}
            className="flex shrink-0 items-center gap-3"
            onClick={() => setMobileMenuOpen(false)}
          >
            <div
              className="
                relative
                h-12 w-12
                shrink-0
                overflow-hidden
                rounded-xl
                bg-[var(--brand-primary)]
              "
            >
              <Image
                src="/branding/antikor-logo.png"
                alt="Antikor logosu"
                fill
                sizes="48px"
                className="object-contain p-1"
              />
            </div>

            <div>
              <div
                className="
                  text-lg
                  font-extrabold
                  tracking-tight
                  text-[var(--text-primary)]
                "
              >
                ANTIKOR
              </div>

              <div
                className="
                  text-[10px]
                  font-semibold
                  tracking-[0.2em]
                  text-[var(--text-muted)]
                "
              >
                KESİNTİ {provinceLabel}
              </div>
            </div>
          </Link>

          {/* MASAÜSTÜ NAVİGASYONU */}

          <nav
            aria-label="Ana navigasyon"
            className="
              hidden
              items-center
              gap-1
              lg:flex
            "
          >
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={withProvince(item.href, selectedProvince)}
                  aria-current={active ? "page" : undefined}
                  className={`
                    inline-flex
                    min-h-11
                    items-center
                    gap-2
                    rounded-xl
                    px-3.5
                    py-2.5
                    text-sm
                    font-semibold
                    transition-colors

                    ${
                      active
                        ? `
                          bg-[var(--bg-surface-elevated)]
                          text-[var(--text-primary)]
                        `
                        : `
                          text-[var(--text-muted)]
                          hover:bg-[var(--bg-surface-elevated)]
                          hover:text-[var(--text-primary)]
                        `
                    }
                  `}
                >
                  <Icon size={17} strokeWidth={1.8} />

                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* SAĞ KONTROLLER */}

          <div className="flex items-center gap-2">
            <ThemeToggle />

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Menüyü kapat" : "Menüyü aç"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="
                inline-flex
                h-11 w-11
                items-center
                justify-center
                rounded-xl
                border
                border-[var(--border-subtle)]
                bg-[var(--bg-surface)]
                text-[var(--text-primary)]
                hover:bg-[var(--bg-surface-elevated)]
                lg:hidden
              "
            >
              {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {/* İL SEÇİCİ & SENKRONİZASYON */}

        <div
          className="
            flex
            flex-wrap
            items-center
            justify-between
            gap-3
            border-t
            border-[var(--border-subtle)]
            py-3
          "
        >
          <div
            className="
              flex
              flex-wrap
              items-center
              gap-3
            "
          >
            <div
              className="
                hidden
                items-center
                gap-2
                text-xs
                font-semibold
                text-[var(--text-muted)]
                xl:flex
              "
            >
              <MapPin size={15} strokeWidth={1.8} />

              <span>Hizmet Bölgesi</span>
            </div>

            <ProvinceSwitcher activeCounts={activeCounts} />
          </div>

          <div
            className="
              flex
              flex-wrap
              items-center
              gap-3
            "
          >
            <span
              className="
                hidden
                items-center
                gap-2
                text-xs
                font-medium
                text-[var(--text-muted)]
                sm:inline-flex
              "
            >
              <span
                className="
                  h-2
                  w-2
                  rounded-full
                  bg-[var(--status-completed)]
                "
              />

              {provinceName}
            </span>

            <SyncIndicator key={selectedProvince} province={selectedProvince} />
          </div>
        </div>

        {/* MOBİL NAVİGASYON */}

        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobil navigasyon"
            className="
              flex
              flex-col
              gap-2
              border-t
              border-[var(--border-subtle)]
              py-4
              lg:hidden
            "
          >
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={withProvince(item.href, selectedProvince)}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`
                    flex
                    items-center
                    gap-3
                    rounded-xl
                    px-4
                    py-3
                    text-sm
                    font-semibold
                    transition-colors

                    ${
                      active
                        ? `
                          bg-[var(--bg-surface-elevated)]
                          text-[var(--text-primary)]
                        `
                        : `
                          text-[var(--text-muted)]
                          hover:bg-[var(--bg-surface-elevated)]
                          hover:text-[var(--text-primary)]
                        `
                    }
                  `}
                >
                  <Icon size={19} />

                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}

function NavbarFallback() {
  return (
    <header
      aria-busy="true"
      className="
        sticky top-0 z-40
        border-b
        border-[var(--border-subtle)]
        bg-[var(--bg-surface)]
      "
    >
      <div className="antikor-container">
        <div className="flex min-h-20 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="skeleton h-12 w-12" />

            <div className="space-y-2">
              <div className="skeleton h-5 w-24" />
              <div className="skeleton h-3 w-20" />
            </div>
          </div>

          <div className="skeleton h-11 w-11" />
        </div>

        <div
          className="
            flex
            items-center
            justify-between
            border-t
            border-[var(--border-subtle)]
            py-3
          "
        >
          <div className="skeleton h-11 w-64 max-w-full" />
        </div>
      </div>
    </header>
  );
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarFallback />}>
      <NavbarContent />
    </Suspense>
  );
}
