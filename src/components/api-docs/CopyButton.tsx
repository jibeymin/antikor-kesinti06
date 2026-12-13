"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, CircleAlert } from "lucide-react";

interface CopyButtonProps {
  value: string;
}

export function CopyButton({ value }: CopyButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function copyText() {
    if (timer.current) clearTimeout(timer.current);

    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("error");
    }

    timer.current = setTimeout(() => {
      setStatus("idle");
    }, 2000);
  }

  return (
    <button
      type="button"
      onClick={() => void copyText()}
      className="
        inline-flex min-h-9 shrink-0
        items-center justify-center gap-2
        rounded-xl border
        border-[var(--border-subtle)]
        bg-[var(--bg-surface-elevated)]
        px-3 py-2 text-xs font-semibold
        text-[var(--text-primary)]
        hover:border-[var(--border-strong)]
        transition-colors
      "
      aria-label="İçeriği kopyala"
    >
      {status === "copied" ? (
        <Check size={15} className="text-[var(--status-completed)]" />
      ) : status === "error" ? (
        <CircleAlert size={15} />
      ) : (
        <Copy size={15} />
      )}

      <span aria-live="polite">
        {status === "copied"
          ? "Kopyalandı"
          : status === "error"
            ? "Kopyalanamadı"
            : "Kopyala"}
      </span>
    </button>
  );
}
