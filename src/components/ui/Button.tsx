"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "danger";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  active?: boolean;
  fullWidth?: boolean;
  loading?: boolean;
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 py-2 text-xs gap-1.5",
  md: "min-h-10 px-4 py-2 text-sm gap-2",
  lg: "min-h-12 px-5 py-3 text-sm gap-2.5",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary: `
    bg-[var(--btn-primary)]
    text-[var(--btn-text)]
    border
    border-[var(--btn-border)]/40
    hover:bg-[var(--btn-primary-hover)]
    active:bg-[var(--btn-primary-active)]
  `,

  secondary: `
    bg-[var(--btn-secondary)]
    text-[var(--btn-secondary-text)]
    border
    border-[var(--btn-border)]
    hover:bg-[var(--btn-secondary-hover)]
    active:bg-[var(--btn-primary-active)]
    active:text-[var(--btn-secondary-active-text)]
  `,

  danger: `
    bg-[var(--btn-danger)]
    text-[var(--btn-text)]
    border
    border-transparent
    hover:bg-[var(--btn-danger-hover)]
    active:bg-[var(--btn-danger-hover)]
  `,
};

export function Button({
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  active = false,
  disabled = false,
  fullWidth = false,
  loading = false,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const base = `
    inline-flex
    items-center
    justify-center
    font-semibold
    select-none
    rounded-[var(--btn-radius)]
    transition-all
    duration-150
    focus-visible:outline-none
    focus-visible:ring-2
    focus-visible:ring-[var(--btn-focus-ring)]
    focus-visible:ring-offset-2
    focus-visible:ring-offset-[var(--bg-canvas)]
  `;

  const stateClass = isDisabled
    ? `
      bg-[var(--btn-disabled)]
      text-[var(--btn-disabled-text)]
      border
      border-transparent
      cursor-not-allowed
    `
    : active && variant === "secondary"
      ? `
        bg-[var(--btn-primary-active)]
        text-[var(--btn-secondary-active-text)]
        border
        border-[var(--btn-border)]
        hover:bg-[var(--btn-primary-hover)]
        cursor-pointer
      `
      : `
        ${variantClasses[variant]}
        cursor-pointer
        active:scale-[0.98]
      `;

  return (
    <button
      {...rest}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`
        ${base}
        ${sizeClasses[size]}
        ${stateClass}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="
            h-4
            w-4
            shrink-0
            animate-spin
            rounded-full
            border-2
            border-current
            border-t-transparent
          "
        />
      ) : leftIcon ? (
        <span className="inline-flex shrink-0">{leftIcon}</span>
      ) : null}

      {children ? <span>{children}</span> : null}

      {!loading && rightIcon ? (
        <span className="inline-flex shrink-0">{rightIcon}</span>
      ) : null}
    </button>
  );
}
