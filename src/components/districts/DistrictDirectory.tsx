"use client";

import { useMemo, useState } from "react";

import { Search, MapPin, ArrowDownUp, SearchX, RotateCcw } from "lucide-react";

import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";

import { DistrictCard } from "./DistrictCard";

import type { DistrictSummary } from "@/types/outage";

interface DistrictDirectoryProps {
  districts: DistrictSummary[];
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

export function DistrictDirectory({ districts }: DistrictDirectoryProps) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortMode>("name");

  const [onlyActive, setOnlyActive] = useState(false);

  const filteredDistricts = useMemo(() => {
    const query = normalizeText(search);

    return districts
      .filter((district) => {
        const matchesSearch = normalizeText(district.name).includes(query);

        const matchesActive = !onlyActive || district.activeCount > 0;

        return matchesSearch && matchesActive;
      })
      .sort((a, b) => {
        const byName = a.name.localeCompare(b.name, "tr-TR");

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
  }, [districts, search, sort, onlyActive]);

  function resetFilters() {
    setSearch("");
    setSort("name");
    setOnlyActive(false);
  }

  return (
    <div className="space-y-6">
      {/* FİLTRELEME */}

      <Card padding="lg">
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
            placeholder="Örn. Keçiören, Çankaya..."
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
          mt-5 flex flex-wrap items-center gap-3
          border-t border-[var(--border-subtle)]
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

      <p aria-live="polite" className="text-sm text-[var(--text-muted)]">
        {filteredDistricts.length} / {districts.length} ilçe gösteriliyor.
      </p>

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
          {filteredDistricts.map((district) => (
            <DistrictCard key={district.slug} district={district} />
          ))}
        </div>
      ) : (
        <Card padding="lg">
          <div
            className="
            flex flex-col items-center
            py-14 text-center
          "
          >
            <SearchX size={42} className="mb-4 text-[var(--text-muted)]" />

            <h2 className="text-lg font-bold text-[var(--text-primary)]">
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
