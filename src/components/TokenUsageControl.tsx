import { useState } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";
import { Activity } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TokenUsage } from "../lib/types";

export function TokenUsageControl({ usage, summary = false }: { usage: TokenUsage; summary?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);

  const toggle = (event: MouseEvent<HTMLButtonElement>) => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition({ top: rect.bottom + 6, right: window.innerWidth - rect.right });
    setOpen(true);
  };

  return (
    <div className="relative inline-flex flex-col items-end">
      {summary ? (
        <div className="inline-flex items-center gap-1.5 text-[10.5px] text-dim">
          <span>{t("本轮 Token 消耗")}</span>
          <strong className="font-mono font-medium text-muted">
            {usage.totalTokens.toLocaleString()} {t("tokens")}
          </strong>
          <button
            type="button"
            aria-label={t("查看 Token 明细")}
            aria-expanded={open}
            title={t("查看 Token 明细")}
            onClick={toggle}
            className="ml-0.5 rounded-full p-1 text-dim transition-colors hover:bg-surface-3 hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
          >
            <Activity size={12} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-label={t("查看 Token 明细")}
          aria-expanded={open}
          title={t("查看 Token 明细")}
          onClick={toggle}
          className="rounded-md border border-line/70 bg-surface-2/60 p-1.5 text-dim transition-colors hover:border-accent/30 hover:bg-accent/5 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <Activity size={13} />
        </button>
      )}
      {open && position && createPortal(
        <div style={{ top: position.top, right: position.right }} className="fixed z-[9999] w-44 rounded-[9px] border border-line-strong bg-surface px-3 py-2.5 shadow-[var(--shadow-panel)]">
          <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-dim">{t("Token 明细")}</div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between gap-4"><span className="text-muted">{t("输入")}</span><span className="font-mono text-fg">{usage.promptTokens.toLocaleString()} {t("tokens")}</span></div>
            <div className="flex justify-between gap-4"><span className="text-muted">{t("输出")}</span><span className="font-mono text-fg">{usage.completionTokens.toLocaleString()} {t("tokens")}</span></div>
            <div className="flex justify-between gap-4 border-t border-line pt-1.5"><span className="font-medium text-muted">{t("合计")}</span><span className="font-mono font-semibold text-accent">{usage.totalTokens.toLocaleString()} {t("tokens")}</span></div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
