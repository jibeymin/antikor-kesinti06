"use client";

import { useMemo, useState } from "react";

import { Search, MapPin, ArrowDownUp, SearchX, RotateCcw } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";

import { DistrictCard } from "./DistrictCard";

import {
  getDistrictKey,
  getProvinceName,
  type ProvinceFilter,
} from "@/utils/province";

import type { DistrictSummary } from "@/types/outage";

interface DistrictDirectoryProps {
  districts: DistrictSummary[];
  selectedProvince?: ProvinceFilter;
}

type SortMode = "name" | "active" | "planned" | "total";

function normalizeText(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .trim();
}

export function DistrictDirectory({
  districts,
  selectedProvince = "ankara",
}: DistrictDirectoryProps) {
  const [search, setSearch] = useState("");

  const [sort, setSort] = useState<SortMode>("name");

  const [onlyActive, setOnlyActive] = useState(false);

  const provinceName = getProvinceName(selectedProvince);

  const searchPlaceholder =
    selectedProvince === "adiyaman"
      ? "Örn. Kahta, Besni, Merkez..."
      : selectedProvince === "hepsi"
        ? "Örn. Gölbaşı, Ankara, Adıyaman..."
        : "Örn. Keçiören, Çankaya...";

  const filteredDistricts = useMemo(() => {
    const query = normalizeText(search);

    return districts
      .filter((district) => {
        const provinceSlug =
          district.provinceSlug ??
          (selectedProvince === "adiyaman" ? "adiyaman" : "ankara");

        const districtProvinceName = getProvinceName(provinceSlug);

        const searchableText = normalizeText(
          `${district.name} ${districtProvinceName}`,
        );

        const matchesSearch = query
          .split(/\s+/)
          .every((word) => searchableText.includes(word));

        const matchesActive = !onlyActive || district.activeCount > 0;

        return matchesSearch && matchesActive;
      })
      .sort((a, b) => {
        const byName =
          a.name.localeCompare(b.name, "tr-TR") ||
          (a.province ?? "").localeCompare(b.province ?? "", "tr-TR");

        switch (sort) {
          case "active":
            return b.activeCount - a.activeCount || byName;

          case "planned":
            return b.plannedCount - a.plannedCount || byName;

          case "total":
            return b.totalCount - a.totalCount || byName;

          default:
            return byName;
        }
      });
  }, [districts, search, sort, onlyActive, selectedProvince]);

  function resetFilters() {
    setSearch("");
    setSort("name");
    setOnlyActive(false);
  }

  return (
    <div className="space-y-6">
      {/* FİLTRELEME */}

      <Card padding="lg">
        <div className="mb-5">
          <h2
            className="
              text-lg font-bold
              text-[var(--text-primary)]
            "
          >
            İlçe sorgulama
          </h2>

          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {provinceName} bölgesindeki ilçeleri filtreleyin.
          </p>
        </div>

        <div
          className="
            grid grid-cols-1 gap-4
            md:grid-cols-2
          "
        >
          <Input
            label="İlçe ara"
            type="search"
            value={search}
            placeholder={searchPlaceholder}
            leftIcon={<Search size={18} />}
            onChange={(event) => setSearch(event.target.value)}
          />

          <Select
            label="Sıralama"
            value={sort}
            leftIcon={<ArrowDownUp size={18} />}
            options={[
              {
                value: "name",
                label: "İlçe adına göre (A-Z)",
              },
              {
                value: "active",
                label: "En çok aktif kesinti",
              },
              {
                value: "planned",
                label: "En çok planlı kesinti",
              },
              {
                value: "total",
                label: "En çok toplam kayıt",
              },
            ]}
            onChange={(event) => setSort(event.target.value as SortMode)}
          />
        </div>

        <div
          className="
            mt-5 flex flex-wrap
            items-center gap-3
            border-t
            border-[var(--border-subtle)]
            pt-5
          "
        >
          <Button
            variant="secondary"
            active={onlyActive}
            aria-pressed={onlyActive}
            leftIcon={<MapPin size={16} />}
            onClick={() => setOnlyActive((previous) => !previous)}
          >
            Yalnızca aktif kesintisi olanlar
          </Button>

          {(search || onlyActive || sort !== "name") && (
            <Button
              variant="danger"
              leftIcon={<RotateCcw size={16} />}
              onClick={resetFilters}
            >
              Temizle
            </Button>
          )}
        </div>
      </Card>

      {/* SONUÇ BİLGİSİ */}

      <div
        className="
          flex flex-wrap
          items-center justify-between
          gap-3
        "
      >
        <p aria-live="polite" className="text-sm text-[var(--text-muted)]">
          {filteredDistricts.length} / {districts.length} ilçe gösteriliyor.
        </p>

        <span
          className="
            rounded-lg border
            border-[var(--border-subtle)]
            bg-[var(--bg-surface)]
            px-3 py-1.5
            text-xs font-medium
            text-[var(--text-muted)]
          "
        >
          {provinceName}
        </span>
      </div>

      {/* İLÇE KARTLARI */}

      {filteredDistricts.length > 0 ? (
        <div
          className="
            grid grid-cols-1 gap-5
            sm:grid-cols-2
            xl:grid-cols-3
            2xl:grid-cols-4
          "
        >
          {filteredDistricts.map((district) => {
            const provinceSlug =
              district.provinceSlug ??
              (selectedProvince === "adiyaman" ? "adiyaman" : "ankara");

            return (
              <DistrictCard
                key={getDistrictKey(district.slug, provinceSlug)}
                district={{
                  ...district,
                  provinceSlug,
                }}
                showProvince
              />
            );
          })}
        </div>
      ) : (
        <Card padding="lg">
          <div
            className="
              flex flex-col
              items-center
              py-14 text-center
            "
          >
            <SearchX
              size={42}
              className="
                mb-4
                text-[var(--text-muted)]
              "
            />

            <h2
              className="
                text-lg font-bold
                text-[var(--text-primary)]
              "
            >
              İlçe bulunamadı
            </h2>

            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Arama kriterlerinizi veya filtrelerinizi değiştirin.
            </p>

            <Button variant="secondary" className="mt-5" onClick={resetFilters}>
              Filtreleri sıfırla
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
