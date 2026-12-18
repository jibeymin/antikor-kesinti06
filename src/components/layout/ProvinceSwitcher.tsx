"use client";

import Link from "next/link";
import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";

import {
  PROVINCE_OPTIONS,
  normalizeProvince,
  type ProvinceFilter,
} from "@/utils/province";

interface ProvinceSwitcherProps {
  className?: string;
  showAll?: boolean;
  activeCounts?: Partial<Record<ProvinceFilter, number>>;
}

function ProvinceSwitcherContent({
  className = "",
  showAll = true,
  activeCounts,
}: ProvinceSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedProvince = normalizeProvince(searchParams.get("il"));

  const provinces = PROVINCE_OPTIONS.filter(
    (province) => showAll || province.slug !== "hepsi",
  );

  function createProvinceHref(province: ProvinceFilter): string {
    const params = new URLSearchParams(searchParams.toString());

    let targetPath = pathname;

    if (province !== selectedProvince) {
      params.delete("ilce");
      params.delete("mahalle");
      params.delete("kurum");
      params.delete("sayfa");

      if (pathname.startsWith("/ilceler/")) {
        targetPath = "/ilceler";
      }
    }

    if (province === "ankara") {
      params.delete("il");
    } else {
      params.set("il", province);
    }

    const query = params.toString();

    return query ? `${targetPath}?${query}` : targetPath;
  }

  return (
    <div
      role="group"
      aria-label="İl seçimi"
      className={`
        inline-flex
        max-w-full
        flex-wrap
        items-center
        gap-1
        rounded-xl
        border
        border-[var(--border-subtle)]
        bg-[var(--bg-canvas)]
        p-1
        ${className}
      `}
    >
      {provinces.map((province) => {
        const isActive = selectedProvince === province.slug;

        const activeCount = activeCounts?.[province.slug];

        return (
          <Link
            key={province.slug}
            href={createProvinceHref(province.slug)}
            scroll={false}
            aria-current={isActive ? "true" : undefined}
            className={`
              inline-flex
              min-h-9
              items-center
              justify-center
              gap-2
              whitespace-nowrap
              rounded-lg
              border
              px-2.5
              py-2
              text-xs
              font-semibold
              transition-all
              duration-200
              sm:px-3
              sm:text-sm

              ${
                isActive
                  ? `
                    border-[var(--border-strong)]
                    bg-[var(--btn-primary)]
                    text-[var(--btn-text)]
                    shadow-sm
                  `
                  : `
                    border-transparent
                    text-[var(--text-muted)]
                    hover:bg-[var(--bg-surface-elevated)]
                    hover:text-[var(--text-primary)]
                  `
              }
            `}
          >
            {province.plateCode && (
              <span
                className={`
                  inline-flex
                  min-w-6
                  items-center
                  justify-center
                  rounded-md
                  border
                  px-1.5
                  py-0.5
                  text-[10px]
                  font-bold

                  ${
                    isActive
                      ? "border-white/20 bg-white/10"
                      : "border-[var(--border-subtle)]"
                  }
                `}
              >
                {province.plateCode}
              </span>
            )}

            <span>{province.name}</span>

            {typeof activeCount === "number" && activeCount > 0 && (
              <span
                aria-label={`${activeCount} aktif kesinti`}
                className="
                    inline-flex
                    min-w-5
                    items-center
                    justify-center
                    rounded-full
                    bg-[var(--status-active)]
                    px-1.5
                    py-0.5
                    text-[10px]
                    font-bold
                    text-white
                  "
              >
                {activeCount}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function ProvinceSwitcher(props: ProvinceSwitcherProps) {
  return (
    <Suspense
      fallback={
        <div
          aria-hidden="true"
          className="
            skeleton
            h-11
            w-72
            max-w-full
            rounded-xl
          "
        />
      }
    >
      <ProvinceSwitcherContent {...props} />
    </Suspense>
  );
}

export default ProvinceSwitcher;
