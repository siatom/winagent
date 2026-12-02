import { useTranslation } from "react-i18next";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Sparkles } from "lucide-react";
import { useApp } from "../store/app";
import { Logo } from "./Logo";
import { MessageItem, ReasoningBlock, StreamingMessage } from "./MessageItem";
import { ToolCard } from "./ToolCard";
import { ModelPicker } from "./ModelPicker";
import { formatDuration, formatTime } from "../lib/utils";
import type { Message, PendingTool, TokenUsage } from "../lib/types";
import { TokenUsageControl } from "./TokenUsageControl";

interface InteractionBlock {
  user: Message | null;
  replies: Message[];
}

function isFinalAnswer(message: Message) {
  return message.role === "assistant"
    && Boolean(message.content.trim())
    && (message.toolCalls?.length ?? 0) === 0
    && !message.content.startsWith("skill-loaded:");
}

function InteractionProcess({
  replies,
  pending,
  streamReasoning,
  completed,
  modelCallActive,
  finalResponseStarted,
}: {
  replies: Message[];
  pending: PendingTool[];
  streamReasoning: string;
  completed: boolean;
  modelCallActive: boolean;
  finalResponseStarted: boolean;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const summaryStarted = completed || finalResponseStarted;
  useEffect(() => {
    if (summaryStarted) setExpanded(false);
  }, [summaryStarted]);

  let finalIndex = -1;
  if (summaryStarted) {
    for (let i = replies.length - 1; i >= 0; i--) {
      if (isFinalAnswer(replies[i])) {
        finalIndex = i;
        break;
      }
    }
  }
  const finalAnswer = finalIndex >= 0 ? replies[finalIndex] : null;
  const processReplies = finalIndex >= 0 ? replies.filter((_, i) => i !== finalIndex) : replies;
  const hasLiveReasoning = modelCallActive || Boolean(streamReasoning.trim());
  const hasProcess = processReplies.length > 0 || pending.length > 0 || hasLiveReasoning || Boolean(finalAnswer?.reasoning);
  const latestTool = [...processReplies].reverse().find((message) => message.role === "tool" && message.meta);
  const latestOutput = (latestTool?.meta?.stderr || latestTool?.meta?.stdout || "").trim().split(/\r?\n/, 1)[0].slice(0, 180);
  const processContent = (
    <div className="space-y-3">
      {processReplies.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          grouped
          completed={summaryStarted || message.role === "tool"}
          expandExecution={summaryStarted && expanded}
        />
      ))}
      {hasLiveReasoning && <ReasoningBlock text={streamReasoning} live={modelCallActive} />}
      {finalAnswer?.reasoning && <ReasoningBlock text={finalAnswer.reasoning} completed={summaryStarted} />}
      {pending.map((tool) => <ToolCard key={tool.toolCallId} name={tool.name} pending={tool} />)}
    </div>
  );

  return (
    <>
      {completed && !finalAnswer && latestTool?.meta && (
        <div className="rounded-[10px] border border-line bg-surface-2/50 px-3 py-2">
          <div className="mb-0.5 text-[10px] font-medium uppercase tracking-wide text-dim">{t("执行结果摘要")}</div>
          <div className="flex min-w-0 items-center gap-2 text-[12px]">
            <span className="shrink-0 text-fg">{latestTool.meta.summary}</span>
            <span className={latestTool.meta.ok ? "shrink-0 text-ok" : "shrink-0 text-danger"}>
              {t(latestTool.meta.ok ? "本次操作已完成" : "本次操作未成功")}
            </span>
            {latestOutput && <span className="min-w-0 truncate text-muted">{latestOutput}</span>}
          </div>
        </div>
      )}
      {hasProcess && !summaryStarted && processContent}
      {hasProcess && summaryStarted && (
        <div className="overflow-hidden rounded-[10px] border border-line bg-surface-2/30">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[11.5px] text-muted transition-colors hover:bg-surface-3/60 hover:text-fg"
          >
            <span className="font-medium">{t("执行过程")}</span>
            <span className="text-[10px] text-dim">{t("执行步骤数", { count: processReplies.length + pending.length + Number(hasLiveReasoning) + Number(Boolean(finalAnswer?.reasoning)) })}</span>
            <ChevronDown size={13} className={`ml-auto transition-transform ${expanded ? "rotate-180" : ""}`} />
          </button>
          {expanded && (
            <div className="border-t border-line/70 px-3 py-2.5">{processContent}</div>
          )}
        </div>
      )}
      {finalAnswer && <MessageItem message={finalAnswer} grouped completed hideReasoning />}
    </>
  );
}

function groupMessages(messages: Message[]): InteractionBlock[] {
  const blocks: InteractionBlock[] = [];
  let current: InteractionBlock | null = null;
  for (const message of messages) {
    if (message.role === "user") {
      current = { user: message, replies: [] };
      blocks.push(current);
    } else {
      if (!current) {
        current = { user: null, replies: [] };
        blocks.push(current);
      }
      current.replies.push(message);
    }
  }
  return blocks;
}

export function ChatView({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useTranslation();
  const suggestions = [
    { label: t("看看这台电脑的配置"), prompt: t("查看这台电脑的系统信息，包括 CPU、内存和磁盘使用情况。") },
    { label: t("哪些进程最占内存？"), prompt: t("列出当前占用内存最多的 15 个进程。") },
    { label: t("检查开机自启动项"), prompt: t("检查当前有哪些开机自启动项，说明哪些可能是多余的。") },
    { label: t("用户 PATH 里有什么？"), prompt: t("列出当前用户环境变量 PATH 的每一项目录，并标注哪些路径不存在。") },
  ];
  const sessions = useApp((s) => s.sessions);
  const activeId = useApp((s) => s.activeSessionId);
  const messages = useApp((s) => s.messages);
  const streaming = useApp((s) => s.streaming);
  const streamText = useApp((s) => s.streamText);
  const streamReasoning = useApp((s) => s.streamReasoning);
  const streamModelCall = useApp((s) => s.streamModelCall);
  const modelCallActive = useApp((s) => s.modelCallActive);
  const pendingTools = useApp((s) => s.pendingTools);
  const send = useApp((s) => s.send);
  const providers = useApp((s) => s.providers);
  const hasKey = providers.some((p) => p.hasKey || !p.needsKey);

  const session = sessions.find((s) => s.id === activeId);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pinned, setPinned] = useState(true);
  const pending = Object.values(pendingTools);
  const interactions = useMemo(() => groupMessages(messages), [messages]);

  useEffect(() => {
    if (!pinned) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, streamText, streamReasoning, pending.length, pinned]);

  useEffect(() => {
    setPinned(true);
  }, [activeId]);

  const empty = messages.length === 0 && !streaming;

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-canvas">
      <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-5">
        <h2 className="truncate text-[13.5px] font-medium text-fg">{session && !session.id.startsWith("draft-") ? session.title : t("新会话")}</h2>
        <span className="hidden text-[11px] text-dim md:inline">
          {t("消息数量", { count: messages.filter((m) => m.role !== "tool").length })}</span>
        <div className="ml-auto flex items-center gap-1">
          <ModelPicker onOpenSettings={onOpenSettings} />
        </div>
      </header>

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setPinned(el.scrollHeight - el.scrollTop - el.clientHeight < 90);
        }}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto w-full max-w-[820px] px-6 py-6">
          {empty ? (
            <div className="flex flex-col items-center justify-center pt-[12vh] text-center">
              <Logo size={54} className="rounded-[14px]" />
              <h1 className="mt-5 text-[22px] font-semibold tracking-tight text-fg">{t("需要我做什么？")}</h1>
              <p className="mt-2 max-w-[420px] text-[13px] leading-relaxed text-muted">
                {t("我可以直接操作这台 Windows：执行 PowerShell、读写注册表、管理环境变量、查询和结束进程。")}
              </p>
              <div className="mt-7 grid w-full max-w-[560px] grid-cols-1 gap-2 sm:grid-cols-2">
                {suggestions.map((item) => (
                  <button
                    key={item.label}
                    onClick={() => {
                      if (!hasKey) {
                        onOpenSettings();
                        return;
                      }
                      void send(item.prompt);
                    }}
                    className="group flex items-center gap-2 rounded-[10px] border border-line bg-surface-2/60 px-3.5 py-2.5 text-left text-[12.5px] text-muted transition-all hover:border-accent/40 hover:bg-surface-3 hover:text-fg"
                  >
                    <Sparkles size={13} className="shrink-0 text-dim group-hover:text-accent" />
                    <span className="truncate">{item.label}</span>
                    <ArrowUpRight size={12} className="ml-auto shrink-0 text-dim opacity-0 transition-opacity group-hover:opacity-100" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {interactions.map((interaction, index) => {
                const isCurrent = index === interactions.length - 1;
                const hasLiveContent = isCurrent && (streaming || pending.length > 0);
                const firstReply = interaction.replies.find((message) => message.role === "assistant");
                const totalUsage = interaction.replies.reduce<TokenUsage>((total, message) => ({
                  promptTokens: total.promptTokens + (message.tokenUsage?.promptTokens ?? 0),
                  completionTokens: total.completionTokens + (message.tokenUsage?.completionTokens ?? 0),
                  totalTokens: total.totalTokens + (message.tokenUsage?.totalTokens ?? 0),
                }), { promptTokens: 0, completionTokens: 0, totalTokens: 0 });
                const modelCalls = isCurrent && streaming
                  ? streamModelCall
                  : Math.max(0, ...interaction.replies.map((message) => message.modelCall ?? 0));
                const toolCalls = interaction.replies.reduce((total, message) => total + (message.toolCalls?.length ?? 0), 0);
                const skillCalls = interaction.replies.filter((message) => message.content.startsWith("skill-loaded:")).length;
                const completed = !hasLiveContent;
                const hasToolActivity = interaction.replies.some((message) => message.role === "tool" || (message.toolCalls?.length ?? 0) > 0);
                const finalResponseStarted = isCurrent && hasToolActivity && (
                  (streaming && pending.length === 0 && streamText.trim().length > 0)
                  || interaction.replies.some(isFinalAnswer)
                );
                const completedAt = interaction.replies.reduce((latest, message) => Math.max(latest, message.createdAt), interaction.user?.createdAt ?? 0);
                const durationMs = interaction.user && interaction.replies.length > 0
                  ? Math.max(0, completedAt - interaction.user.createdAt)
                  : null;
                const showSummary = completed && (totalUsage.totalTokens > 0 || modelCalls > 0 || toolCalls > 0 || skillCalls > 0 || durationMs != null);
                return (
                  <div key={interaction.user?.id ?? interaction.replies[0]?.id ?? index} className="space-y-3">
                    {interaction.user && <MessageItem message={interaction.user} />}
                    {(interaction.replies.length > 0 || hasLiveContent) && (
                      <div className="animate-fade-up flex gap-3">
                        <Logo size={22} className="mt-0.5" />
                        <div className="min-w-0 flex-1 space-y-3">
                          <div className="flex items-center gap-2 text-[11.5px] text-dim">
                            <span className="font-medium text-fg">WinAgent</span>
                            <span>{firstReply ? formatTime(firstReply.createdAt) : t("正在处理")}</span>
                            {modelCalls > 0 && <span>{t("模型调用次数", { count: modelCalls })}</span>}
                          </div>
                          <InteractionProcess
                            replies={interaction.replies}
                            pending={isCurrent ? pending : []}
                            streamReasoning={isCurrent ? streamReasoning : ""}
                            completed={completed}
                            modelCallActive={isCurrent && modelCallActive}
                            finalResponseStarted={finalResponseStarted}
                          />
                          {isCurrent && streaming && <StreamingMessage text={streamText} reasoning="" modelCall={streamModelCall} grouped />}
                          {showSummary && (
                            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/50 pt-2 text-[10.5px] text-dim">
                              {durationMs != null && <span>{t("执行耗时")} <strong className="font-mono font-medium text-muted">{formatDuration(durationMs)}</strong></span>}
                              {modelCalls > 0 && <span>{t("模型调用次数", { count: modelCalls })}</span>}
                              {toolCalls > 0 && <span>{t("工具调用次数", { count: toolCalls })}</span>}
                              {skillCalls > 0 && <span>{t("技能调用次数", { count: skillCalls })}</span>}
                              {totalUsage.totalTokens > 0 && <TokenUsageControl usage={totalUsage} summary />}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
