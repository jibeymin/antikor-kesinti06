"use client";

import {
  forwardRef,
  useId,
  type SelectHTMLAttributes,
  type ReactNode,
} from "react";

import { ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  function Select(
    {
      label,
      options,
      placeholder,
      error,
      helperText,
      leftIcon,
      containerClassName = "",
      className = "",
      id,
      disabled,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const messageId = `${selectId}-message`;

    return (
      <div
        className={`
        flex min-w-0 flex-col gap-2
        ${containerClassName}
      `}
      >
        {label && (
          <label
            htmlFor={selectId}
            className="
            text-sm font-semibold
            text-[var(--text-primary)]
          "
          >
            {label}

            {props.required && (
              <span className="ml-1 text-[var(--status-active)]">*</span>
            )}
          </label>
        )}

        <div
          className={`
          antikor-field relative
          ${error ? "antikor-field-error" : ""}
          ${disabled ? "antikor-field-disabled" : ""}
        `}
        >
          {leftIcon && (
            <span
              aria-hidden="true"
              className="
              pointer-events-none
              flex shrink-0 items-center
              text-[var(--text-muted)]
            "
            >
              {leftIcon}
            </span>
          )}

          <select
            {...props}
            ref={ref}
            id={selectId}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            aria-describedby={error || helperText ? messageId : undefined}
            className={`
            min-w-0 flex-1
            appearance-none
            border-none
            bg-transparent
            py-3 pr-7
            text-sm
            font-medium
            text-[var(--text-primary)]
            outline-none
            disabled:cursor-not-allowed
            ${className}
          `}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}

            {options.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
              >
                {option.label}
              </option>
            ))}
          </select>

          <ChevronDown
            size={17}
            strokeWidth={1.8}
            aria-hidden="true"
            className="
            pointer-events-none
            absolute right-3
            top-1/2 -translate-y-1/2
            text-[var(--text-muted)]
          "
          />
        </div>

        {error ? (
          <p
            id={messageId}
            role="alert"
            className="text-xs text-[var(--status-active)]"
          >
            {error}
          </p>
        ) : helperText ? (
          <p id={messageId} className="text-xs text-[var(--text-muted)]">
            {helperText}
          </p>
        ) : null}
      </div>
    );
  },
);
