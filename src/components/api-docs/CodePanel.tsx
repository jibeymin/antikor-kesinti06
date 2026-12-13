import { CopyButton } from "./CopyButton";

interface CodePanelProps {
  title: string;
  language: string;
  code: string;
}

export function CodePanel({ title, language, code }: CodePanelProps) {
  return (
    <div
      className="
      min-w-0 overflow-hidden rounded-xl
      border border-[var(--border-subtle)]
      bg-[var(--bg-surface)]
    "
    >
      <div
        className="
        flex flex-wrap items-center
        justify-between gap-3
        border-b border-[var(--border-subtle)]
        bg-[var(--bg-surface-elevated)]
        px-4 py-3
      "
      >
        <div>
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {title}
          </h3>

          <p className="mt-1 text-xs text-[var(--text-muted)]">{language}</p>
        </div>

        <CopyButton value={code} />
      </div>

      <pre
        className="
        overflow-x-auto p-5
        text-xs leading-7
        text-[var(--text-primary)]
        sm:text-sm
      "
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
