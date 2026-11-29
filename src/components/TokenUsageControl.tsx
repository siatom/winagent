import { useState } from "react";
import { Activity } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { TokenUsage } from "../lib/types";

export function TokenUsageControl({ usage, summary = false }: { usage: TokenUsage; summary?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative inline-flex flex-col items-end">
      {summary ? (
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-accent/5 px-3 py-1.5 text-[10.5px] text-muted">
          <span>{t("本轮 Token 消耗")}</span>
          <strong className="font-mono text-[11px] font-semibold text-accent">
            {usage.totalTokens.toLocaleString()} {t("tokens")}
          </strong>
          <button
            type="button"
            aria-label={t("查看 Token 明细")}
            aria-expanded={open}
            title={t("查看 Token 明细")}
            onClick={() => setOpen((value) => !value)}
            className="ml-0.5 rounded-full p-1 text-muted transition-colors hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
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
          onClick={() => setOpen((value) => !value)}
          className="rounded-md border border-line/70 bg-surface-2/60 p-1.5 text-dim transition-colors hover:border-accent/30 hover:bg-accent/5 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <Activity size={13} />
        </button>
      )}
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1.5 w-44 rounded-[9px] border border-line-strong bg-surface px-3 py-2.5 shadow-[var(--shadow-panel)]">
          <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-dim">{t("Token 明细")}</div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex justify-between gap-4"><span className="text-muted">{t("输入")}</span><span className="font-mono text-fg">{usage.promptTokens.toLocaleString()} {t("tokens")}</span></div>
            <div className="flex justify-between gap-4"><span className="text-muted">{t("输出")}</span><span className="font-mono text-fg">{usage.completionTokens.toLocaleString()} {t("tokens")}</span></div>
            <div className="flex justify-between gap-4 border-t border-line pt-1.5"><span className="font-medium text-muted">{t("合计")}</span><span className="font-mono font-semibold text-accent">{usage.totalTokens.toLocaleString()} {t("tokens")}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
