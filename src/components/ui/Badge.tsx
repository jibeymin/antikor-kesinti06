import {
  Zap,
  Droplets,
  CircleAlert,
  Clock3,
  CircleCheck,
  Building2,
} from "lucide-react";

import type { ReactNode } from "react";

export type BadgeVariant =
  "elektrik" | "su" | "aktif" | "planli" | "tamamlandi" | "kurum" | "neutral";

interface BadgeProps {
  variant?: BadgeVariant;
  children?: ReactNode;
  showIcon?: boolean;
  className?: string;
}

const badgeConfig = {
  elektrik: {
    label: "Elektrik",
    icon: Zap,
    className: "badge-electricity",
  },
  su: {
    label: "Su",
    icon: Droplets,
    className: "badge-water",
  },
  aktif: {
    label: "Aktif",
    icon: CircleAlert,
    className: "badge-active",
  },
  planli: {
    label: "Planlı",
    icon: Clock3,
    className: "badge-planned",
  },
  tamamlandi: {
    label: "Tamamlandı",
    icon: CircleCheck,
    className: "badge-completed",
  },
  kurum: {
    label: "Kurum",
    icon: Building2,
    className: "badge-neutral",
  },
  neutral: {
    label: "",
    icon: null,
    className: "badge-neutral",
  },
};

export function Badge({
  variant = "neutral",
  children,
  showIcon = true,
  className = "",
}: BadgeProps) {
  const config = badgeConfig[variant];
  const Icon = config.icon;

  return (
    <span
      className={`
        inline-flex
        w-fit
        max-w-full
        items-center
        gap-1.5
        rounded-full
        border
        px-2.5
        py-1
        text-xs
        font-semibold
        leading-5
        ${config.className}
        ${className}
      `}
    >
      {showIcon && Icon && (
        <Icon
          size={13}
          strokeWidth={2}
          className="shrink-0"
          aria-hidden="true"
        />
      )}

      {children ?? config.label}
    </span>
  );
}
