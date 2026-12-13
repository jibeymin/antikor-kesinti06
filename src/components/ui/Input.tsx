"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    error,
    helperText,
    leftIcon,
    rightIcon,
    containerClassName = "",
    className = "",
    id,
    disabled,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}-message`;

  return (
    <div
      className={`
        flex min-w-0 flex-col gap-2
        ${containerClassName}
      `}
    >
      {label && (
        <label
          htmlFor={inputId}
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
          antikor-field
          ${error ? "antikor-field-error" : ""}
          ${disabled ? "antikor-field-disabled" : ""}
        `}
      >
        {leftIcon && (
          <span
            aria-hidden="true"
            className="
              flex shrink-0 items-center
              text-[var(--text-muted)]
            "
          >
            {leftIcon}
          </span>
        )}

        <input
          {...props}
          ref={ref}
          id={inputId}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error || helperText ? messageId : undefined}
          className={`
            min-w-0 flex-1
            border-none
            bg-transparent
            py-3
            text-sm
            text-[var(--text-primary)]
            outline-none
            placeholder:text-[var(--text-muted)]
            focus:outline-none
            ${className}
          `}
        />

        {rightIcon && (
          <span
            className="
              flex shrink-0 items-center
              text-[var(--text-muted)]
            "
          >
            {rightIcon}
          </span>
        )}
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
});
