import type { ReactNode } from "react";

import { Card } from "./Card";

export type StatVariant =
  "default" | "danger" | "warning" | "success" | "electricity" | "water";

interface StatCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: ReactNode;
  variant?: StatVariant;
  loading?: boolean;
  className?: string;
}

const variants: Record<StatVariant, { color: string; background: string }> = {
  default: {
    color: "var(--text-muted)",
    background: "var(--bg-surface-elevated)",
  },
  danger: {
    color: "var(--status-active)",
    background: "var(--status-active-bg)",
  },
  warning: {
    color: "var(--status-planned)",
    background: "var(--status-planned-bg)",
  },
  success: {
    color: "var(--status-completed)",
    background: "var(--status-completed-bg)",
  },
  electricity: {
    color: "var(--service-electricity)",
    background: "var(--service-electricity-bg)",
  },
  water: {
    color: "var(--service-water)",
    background: "var(--service-water-bg)",
  },
};

export function StatCard({
  title,
  value,
  description,
  icon,
  variant = "default",
  loading = false,
  className = "",
}: StatCardProps) {
  const colors = variants[variant];

  return (
    <Card
      hoverable
      padding="md"
      className={`
        relative
        flex
        min-h-[165px]
        flex-col
        justify-between
        overflow-hidden
        ${className}
      `}
      aria-busy={loading}
    >
      <div className="flex items-start justify-between gap-3">
        <p
          className="
            text-sm
            font-semibold
            text-[var(--text-muted)]
          "
        >
          {title}
        </p>

        {icon && (
          <div
            aria-hidden="true"
            className="
              flex
              h-11
              w-11
              shrink-0
              items-center
              justify-center
              rounded-xl
            "
            style={{
              color: colors.color,
              backgroundColor: colors.background,
            }}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="skeleton h-9 w-24" />
        ) : (
          <div
            className="
              text-3xl
              font-extrabold
              tracking-tight
              tabular-nums
              text-[var(--text-primary)]
              sm:text-4xl
            "
          >
            {typeof value === "number" ? value.toLocaleString("tr-TR") : value}
          </div>
        )}

        {description && (
          <p
            className="
              mt-2
              text-xs
              leading-relaxed
              text-[var(--text-muted)]
            "
          >
            {description}
          </p>
        )}
      </div>

      <div
        aria-hidden="true"
        className="
          absolute
          inset-x-0
          bottom-0
          h-[3px]
        "
        style={{
          backgroundColor: colors.color,
        }}
      />
    </Card>
  );
}
