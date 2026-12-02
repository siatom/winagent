import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import hljs from "highlight.js/lib/core";
import powershell from "highlight.js/lib/languages/powershell";
import {
  Activity,
  CheckCircle2,
  Check,
  ChevronDown,
  Copy,
  Database,
  Loader2,
  MonitorSmartphone,
  ShieldAlert,
  Terminal,
  Variable,
  XCircle,
} from "lucide-react";
import type { PendingTool, RiskLevel, ToolMeta } from "../lib/types";
import { DECISION_LABELS, RISK_LABELS, TOOL_LABELS } from "../lib/types";
import { cn, formatDuration, riskTone } from "../lib/utils";

hljs.registerLanguage("powershell", powershell);

const ansiColors = ["#000000", "#cd3131", "#0dbc79", "#e5e510", "#2472c8", "#bc3fbc", "#11a8cd", "#e5e5e5"];
const ansiBrightColors = ["#666666", "#f14c4c", "#23d18b", "#f5f543", "#3b8eea", "#d670d6", "#29b8db", "#ffffff"];

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&#39;");
}

function renderAnsi(text: string) {
  const sgr = /\u001b\[([0-9;]*)m/g;
  let style: { color?: string; background?: string; bold?: boolean; underline?: boolean } = {};
  let cursor = 0;
  let html = "";
  let match: RegExpExecArray | null;

  const append = (value: string) => {
    if (!value) return;
    const css = [
      style.color && `color:${style.color}`,
      style.background && `background-color:${style.background}`,
      style.bold && "font-weight:700",
      style.underline && "text-decoration:underline",
    ].filter(Boolean).join(";");
    html += css ? `<span style="${css}">${escapeHtml(value)}</span>` : escapeHtml(value);
  };

  while ((match = sgr.exec(text))) {
    append(text.slice(cursor, match.index));
    const codes = (match[1] || "0").split(";").map((code) => Number(code || 0));
    for (let i = 0; i < codes.length; i++) {
      const code = codes[i];
      if (code === 0) style = {};
      else if (code === 1) style.bold = true;
      else if (code === 22) style.bold = false;
      else if (code === 4) style.underline = true;
      else if (code === 24) style.underline = false;
      else if (code === 39) delete style.color;
      else if (code === 49) delete style.background;
      else if (code >= 30 && code <= 37) style.color = ansiColors[code - 30];
      else if (code >= 90 && code <= 97) style.color = ansiBrightColors[code - 90];
      else if (code >= 40 && code <= 47) style.background = ansiColors[code - 40];
      else if (code >= 100 && code <= 107) style.background = ansiBrightColors[code - 100];
      else if ((code === 38 || code === 48) && codes[i + 1] === 2 && codes.length > i + 4) {
        const color = `rgb(${codes[i + 2]},${codes[i + 3]},${codes[i + 4]})`;
        if (code === 38) style.color = color;
        else style.background = color;
        i += 4;
      } else if ((code === 38 || code === 48) && codes[i + 1] === 5 && codes.length > i + 2) {
        const n = Math.max(0, Math.min(255, codes[i + 2]));
        const color = n < 8 ? ansiColors[n] : n < 16 ? ansiBrightColors[n - 8] : n < 232
          ? (() => { const v = n - 16; const channel = (x: number) => x === 0 ? 0 : 55 + x * 40; return `rgb(${channel(Math.floor(v / 36))},${channel(Math.floor(v / 6) % 6)},${channel(v % 6)})`; })()
          : `rgb(${(n - 232) * 10 + 8},${(n - 232) * 10 + 8},${(n - 232) * 10 + 8})`;
        if (code === 38) style.color = color;
        else style.background = color;
        i += 2;
      }
    }
    cursor = sgr.lastIndex;
  }
  append(text.slice(cursor).replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, ""));
  return html;
}

const icons: Record<string, typeof Terminal> = {
  run_powershell: Terminal,
  process: Activity,
  env_var: Variable,
  registry: Database,
  system_info: MonitorSmartphone,
};

export function RiskBadge({ level, className }: { level: RiskLevel; className?: string }) {
  const { t } = useTranslation();
  const tone = riskTone[level];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-1.5 py-[1px] text-[10.5px] font-medium",
        tone.bg,
        tone.border,
        tone.text,
        className,
      )}
    >
      <span className={cn("h-1 w-1 rounded-full", tone.dot)} />
      {t(RISK_LABELS[level])}
    </span>
  );
}

type HighlightMode = "powershell" | "auto";

function Section({ label, value, tone, highlight, copyAsPowerShellMarkdown }: { label: string; value: string; tone?: "error"; highlight?: HighlightMode; copyAsPowerShellMarkdown?: boolean }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (format: "plain" | "powershell-markdown" = "plain") => {
    const isMultilinePowerShell = copyAsPowerShellMarkdown && value.includes("\n");
    const executableValue = isMultilinePowerShell ? `& {\n${value}\n}` : value;
    const copiedValue = format === "powershell-markdown"
      ? `\`\`\`powershell\n${value}\n\`\`\``
      : copyAsPowerShellMarkdown ? executableValue : value;
    void navigator.clipboard.writeText(copiedValue).then(() => {
      setCopied(format);
      window.setTimeout(() => setCopied(null), 1400);
    });
  };

  const copyButton = (format: "plain" | "powershell-markdown", label: string) => (
    <button
      key={format}
      type="button"
      onClick={() => copy(format)}
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-dim transition-colors hover:bg-surface-3 hover:text-fg"
      title={t(label)}
      aria-label={`${t(label)} ${label === "复制" ? label : t("命令")}`}
    >
      {copied === format ? <Check size={11} className="text-ok" /> : <Copy size={11} />}
      {t(label)}
    </button>
  );

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <div className="text-[10.5px] font-medium uppercase tracking-wider text-dim">{label}</div>
        <div className="flex items-center">
          {copyAsPowerShellMarkdown ? (
            <>
              {copyButton("plain", "复制代码")}
              {copyButton("powershell-markdown", "复制 Markdown")}
            </>
          ) : copyButton("plain", "复制")}
        </div>
      </div>
      <pre
        className={cn(
          "max-h-[240px] overflow-auto whitespace-pre-wrap break-all rounded-[8px] border border-line bg-[var(--code-bg)] px-2.5 py-2 font-mono text-[12px] leading-relaxed",
          tone === "error" ? "text-[var(--code-error)]" : "text-[var(--code-fg)]",
        )}
      >
        {highlight ? (
          <code
            className={cn("hljs", highlight === "powershell" && "language-powershell")}
            dangerouslySetInnerHTML={{
              __html: (() => {
                const hasAnsiColors = /\u001b\[[0-9;]*m/.test(value);
                if (hasAnsiColors && highlight === "auto") return renderAnsi(value);
                const cleanValue = value.replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, "");
                return highlight === "auto"
                  ? hljs.highlightAuto(cleanValue, ["powershell", "json", "xml", "yaml", "ini", "diff", "bash"]).value
                  : hljs.highlight(cleanValue, { language: highlight, ignoreIllegals: true }).value;
              })(),
            }}
          />
        ) : value}
      </pre>
    </div>
  );
}

export function ToolCard({
  name,
  meta,
  pending,
  completed = false,
  forceOpen = false,
}: {
  name: string;
  meta?: ToolMeta;
  pending?: PendingTool;
  completed?: boolean;
  forceOpen?: boolean;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(Boolean(pending) && !meta);
  useEffect(() => {
    if (forceOpen) setOpen(true);
    else if (completed) setOpen(false);
  }, [completed, forceOpen]);
  const Icon = icons[name] ?? Terminal;
  const level = meta?.level ?? pending?.level ?? "info";
  const tone = riskTone[level];
  const command = meta?.command ?? pending?.command ?? "";
  const summary = meta?.summary ?? pending?.summary ?? name;
  const reasons = meta?.reasons ?? pending?.reasons ?? [];
  const elevated = pending?.elevated ?? false;
  const highlightPowerShell = Boolean(command);

  return (
    <div className={cn("overflow-hidden rounded-[11px] border bg-surface-2/50", tone.border)}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors hover:bg-surface-3/50"
      >
        <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-[6px] border", tone.bg, tone.border)}>
          <Icon size={12.5} className={tone.text} />
        </span>
        <span className="shrink-0 text-[11.5px] font-medium text-fg">{t(TOOL_LABELS[name] ?? name)}</span>
        <span className="min-w-0 flex-1 truncate text-[12px] text-muted">{summary}</span>
        <span className="flex shrink-0 items-center gap-2 text-[10.5px] text-dim">
          {elevated && (
            <span className="inline-flex items-center gap-0.5 text-warn" title={t("以管理员权限运行")}>
              <ShieldAlert size={11} /> {t("提权")}</span>
          )}
          {meta?.durationMs != null && <span className="font-mono">{formatDuration(meta.durationMs)}</span>}
          {!pending && <RiskBadge level={level} />}
          {pending ? (
            <Loader2 size={13} className="spin text-accent" />
          ) : meta?.ok ? (
            <CheckCircle2 size={13} className="text-ok" />
          ) : (
            <XCircle size={13} className="text-danger" />
          )}
          <ChevronDown size={13} className={cn("transition-transform", open && "rotate-180")} />
        </span>
      </button>

      {open && (
        <div className="space-y-2.5 border-t border-line/70 px-3 py-2.5">
          {command && <Section label={t("命令")} value={command} highlight={highlightPowerShell ? "powershell" : undefined} copyAsPowerShellMarkdown={highlightPowerShell} />}
          {meta?.stdout ? <Section label={t("输出")} value={meta.stdout} highlight={highlightPowerShell ? "auto" : undefined} /> : null}
          {meta?.stderr ? <Section label={t("错误")} value={meta.stderr} tone="error" highlight={highlightPowerShell ? "auto" : undefined} /> : null}
          {!meta && pending && (
            <div className="flex items-center gap-2 text-[12px] text-muted">
              <Loader2 size={12} className="spin" />
              {pending.requiresApproval ? t("等待确认…") : t("正在执行…")}
            </div>
          )}
          {meta && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-dim">
              <span className="rounded bg-surface-3 px-1.5 py-0.5 font-mono">
                exit {meta.exitCode ?? "null"}
              </span>
              <span className="rounded bg-surface-3 px-1.5 py-0.5">
                {t(DECISION_LABELS[meta.decision] ?? meta.decision)}
              </span>
              {meta.timedOut && <span className="rounded bg-danger/15 px-1.5 py-0.5 text-danger">{t("已超时")}</span>}
            </div>
          )}
          {reasons.length > 0 && (
            <ul className="space-y-1">
              {reasons.map((reason) => (
                <li key={reason} className={cn("flex gap-1.5 text-[11.5px]", tone.text)}>
                  <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-current opacity-70" />
                  {reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
