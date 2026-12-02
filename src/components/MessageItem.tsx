import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { BrainCircuit, ChevronRight } from "lucide-react";
import type { Message } from "../lib/types";
import { cn, formatTime } from "../lib/utils";
import { Logo } from "./Logo";
import { Markdown } from "./Markdown";
import { ToolCard } from "./ToolCard";
import { TOOL_LABELS } from "../lib/types";
import { useApp } from "../store/app";
import { TokenUsageControl } from "./TokenUsageControl";

export function ReasoningBlock({ text, live, completed }: { text: string; live?: boolean; completed?: boolean }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (completed) setOpen(false);
  }, [completed]);
  return (
    <div className="mb-2 overflow-hidden rounded-[10px] border border-line bg-surface-2/40">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-1.5 px-2.5 py-1.5 text-[11.5px] text-dim transition-colors hover:text-muted"
      >
        <BrainCircuit size={12} className={cn(live && "text-accent")} />
        {t(live ? "思考中…" : "思考过程")}{live && <span className="pulse-dot h-1 w-1 rounded-full bg-accent" />}
        <ChevronRight size={12} className={cn("ml-auto transition-transform", open && "rotate-90")} />
      </button>
      {open && (
        <div className="max-h-[320px] overflow-auto whitespace-pre-wrap border-t border-line/60 px-3 py-2 text-[12px] leading-relaxed text-muted">
          {text}
        </div>
      )}
    </div>
  );
}

function TypingDots() {
  return (
    <div className="flex items-center gap-1 py-1.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="pulse-dot h-1.5 w-1.5 rounded-full bg-accent"
          style={{ animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </div>
  );
}

export function StreamingMessage({ text, reasoning, modelCall, grouped = false }: { text: string; reasoning: string; modelCall: number; grouped?: boolean }) {
  const { t } = useTranslation();
  return (
    <div className={grouped ? "min-w-0" : "animate-fade-up flex gap-3"}>
      {!grouped && <Logo size={22} className="mt-0.5" />}
      <div className="min-w-0 flex-1">
        {!grouped && (
          <div className="mb-1 flex items-center gap-2 text-[11.5px] text-dim">
            <span className="font-medium text-fg">WinAgent</span>
            <span>{t("正在处理")}</span>
            {modelCall > 0 && <span>{t("模型调用次数", { count: modelCall })}</span>}
          </div>
        )}
        {reasoning && <ReasoningBlock text={reasoning} live />}
        {text ? <Markdown>{text}</Markdown> : <TypingDots />}
      </div>
    </div>
  );
}

export function MessageItem({ message, grouped = false, completed = false, expandExecution = false, hideReasoning = false }: { message: Message; grouped?: boolean; completed?: boolean; expandExecution?: boolean; hideReasoning?: boolean }) {
  const { t } = useTranslation();
  const showToolCallNotices = useApp((s) => s.settings.showToolCallNotices);
  const showSkillCallNotices = useApp((s) => s.settings.showSkillCallNotices);
  if (message.role === "user") {
    return (
      <div className="animate-fade-up flex justify-end">
        <div className="max-w-[82%] rounded-[14px] rounded-tr-[4px] border border-line-strong bg-surface-3 px-3.5 py-2 text-[14px] leading-relaxed text-fg whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  if (message.role === "tool") {
    return (
      <div className={grouped ? "" : "pl-[34px]"}>
        <ToolCard name={message.name ?? "tool"} meta={message.meta ?? undefined} completed={completed} forceOpen={expandExecution} />
      </div>
    );
  }

  const hasContent = message.content.trim().length > 0;

  const content = (
    <>
      {!hideReasoning && message.reasoning && <ReasoningBlock text={message.reasoning} completed={completed} />}
      {showToolCallNotices && message.toolCalls && message.toolCalls.length > 0 && (
        <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted">
          <span>{t("调用工具")}</span>
          {message.toolCalls.map((call) => (
            <span key={call.id} className="rounded-md border border-line bg-surface-2 px-2 py-1 font-medium text-fg">
              {t(TOOL_LABELS[call.name] ?? call.name)}
            </span>
          ))}
        </div>
      )}
      {hasContent ? (
        message.content.startsWith("skill-loaded:") ? (
          showSkillCallNotices ? (
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-md border border-accent/20 bg-accent/5 px-2 py-1 text-[12px] text-muted">
              <span className="font-medium text-accent">{t("已加载技能")}</span>
              <span>{message.content.slice("skill-loaded:".length)}</span>
            </div>
          ) : null
        ) : <Markdown>{message.content}</Markdown>
      ) : (!message.toolCalls || message.toolCalls.length === 0) && (
        <div className="text-[12.5px] text-dim">{t("（正在调用工具…）")}</div>
      )}
      {message.tokenUsage && (
        <div className="flex justify-end">
          <TokenUsageControl usage={message.tokenUsage} />
        </div>
      )}
    </>
  );

  if (grouped) return <div className="min-w-0">{content}</div>;

  return (
    <div className="animate-fade-up flex gap-3">
      <Logo size={22} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex items-center gap-2 text-[11.5px] text-dim">
          <span className="font-medium text-fg">WinAgent</span>
          <span>{formatTime(message.createdAt)}</span>
        </div>
        {content}
      </div>
    </div>
  );
}
