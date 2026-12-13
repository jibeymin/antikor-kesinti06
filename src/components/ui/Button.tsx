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
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2.5",
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--btn-primary)] text-[var(--btn-text)] border border-[var(--btn-border)]/40 hover:bg-[var(--btn-primary-hover)] active:bg-[var(--btn-primary-active)]",
  secondary:
    "bg-[var(--btn-secondary)] text-[var(--btn-text)] border border-[var(--btn-border)] hover:bg-[var(--btn-secondary-hover)] active:bg-[var(--btn-primary-active)]",
  danger:
    "bg-[var(--btn-danger)] text-[var(--btn-text)] border border-transparent hover:bg-[var(--btn-danger-hover)] active:bg-[var(--btn-danger-hover)]",
};

/**
 * Kullanıcının tanımladığı tasarım tokenlarına birebir bağlı ortak Button bileşeni.
 * Beyza arayüzü geliştirirken tüm butonlarda bu bileşeni kullanabilir veya varyant ekleyebilir.
 */
export function Button({
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  active = false,
  disabled = false,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center font-medium transition-colors duration-150 select-none cursor-pointer " +
    "rounded-[var(--btn-radius)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--btn-focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#04081A]";

  const stateClass = disabled
    ? "!bg-[var(--btn-disabled)] !text-[var(--btn-disabled-text)] !border-transparent cursor-not-allowed opacity-90"
    : active && variant === "secondary"
      ? "bg-[var(--btn-primary-active)] text-[var(--btn-text)] border border-[var(--btn-border)]"
      : variantClasses[variant];

  return (
    <button
      type={type}
      disabled={disabled}
      className={`${base} ${sizeClasses[size]} ${stateClass} ${className}`}
      {...rest}
    >
      {leftIcon ? (
        <span className="inline-flex shrink-0 text-[var(--btn-icon)]">
          {leftIcon}
        </span>
      ) : null}
      <span>{children}</span>
      {rightIcon ? (
        <span className="inline-flex shrink-0 text-[var(--btn-icon)]">
          {rightIcon}
        </span>
      ) : null}
    </button>
  );
}
