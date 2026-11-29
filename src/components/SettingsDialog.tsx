import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import {
  Brain,
  Check,
  Cpu,
  Info,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  X,
  Wrench,
} from "lucide-react";
import { useApp } from "../store/app";
import { api } from "../lib/ipc";
import type { MemoryItem, Provider, SkillItem } from "../lib/types";
import { cn } from "../lib/utils";
import { Button } from "./ui/Button";

type Tab = "models" | "conversation" | "tools" | "skills" | "general" | "about";

const inputClass =
  "h-9 w-full rounded-[8px] border border-line bg-surface-2 px-2.5 text-[13px] text-fg outline-none transition-colors placeholder:text-dim focus:border-accent/60";
const labelClass = "mb-1.5 block text-[11.5px] font-medium text-muted";

export function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("models");

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay fixed inset-0 z-50 backdrop-blur-[3px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex h-[min(680px,calc(100vh-64px))] w-[min(900px,calc(100vw-64px))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[16px] border border-line-strong bg-surface shadow-[var(--shadow-panel)] outline-none animate-fade-up">
          <div className="flex w-[172px] shrink-0 flex-col border-r border-line bg-surface-2/40 p-2.5">
            <div className="px-2 pb-3 pt-1">
              <div className="text-[13px] font-semibold text-fg">{t("设置")}</div>
              <div className="text-[10.5px] text-dim">WinAgent</div>
            </div>
            {(
              [
                { id: "models", label: t("模型"), icon: Cpu },
                { id: "conversation", label: t("对话"), icon: MessageSquare },
                { id: "tools", label: t("settings.tools.nav"), icon: Wrench },
                { id: "skills", label: t("settings.skills.nav"), icon: Sparkles },
                { id: "general", label: t("通用"), icon: SlidersHorizontal },
                { id: "about", label: t("关于"), icon: Info },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  "mb-0.5 flex items-center gap-2 rounded-[7px] px-2.5 py-2 text-left text-[12.5px] transition-colors",
                  tab === id ? "selection-active" : "text-muted hover:bg-surface-2 hover:text-fg",
                )}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
            <div className="mt-auto px-2 pb-1 text-[10px] text-dim">{t("快捷键 Ctrl+,")}</div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex h-12 shrink-0 items-center justify-between border-b border-line px-5">
              <Dialog.Title className="text-[13.5px] font-medium text-fg">
                {tab === "models" ? t("模型") : tab === "conversation" ? t("对话") : tab === "tools" ? t("settings.tools.title") : tab === "skills" ? t("settings.skills.title") : tab === "general" ? t("通用设置") : t("关于")}
              </Dialog.Title>
              <Dialog.Close asChild>
                <button className="grid h-7 w-7 place-items-center rounded-md text-dim hover:bg-surface-3 hover:text-fg">
                  <X size={14} />
                </button>
              </Dialog.Close>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {tab === "models" && <ModelsTab />}
              {tab === "conversation" && <ConversationTab />}
              {tab === "tools" && <ToolsTab />}
              {tab === "skills" && <SkillsTab />}
              {tab === "general" && <GeneralTab />}
              {tab === "about" && <AboutTab />}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ModelsTab() {
  const { t } = useTranslation();
  const providers = useApp((s) => s.providers);
  const settings = useApp((s) => s.settings);
  const updateSettings = useApp((s) => s.updateSettings);
  const [editing, setEditing] = useState<string | null>(providers[0]?.id ?? "new");
  const current = providers.find((p) => p.id === editing) ?? null;

  useEffect(() => {
    if (editing !== "new" && !providers.some((p) => p.id === editing)) {
      setEditing(providers[0]?.id ?? "new");
    }
  }, [providers, editing]);

  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-line bg-surface-2/40 p-4">
        <div className="flex items-baseline justify-between">
          <label className={labelClass} htmlFor="model-temperature">Temperature</label>
          <span className="text-[12px] font-mono text-accent">{settings.temperature.toFixed(1)}</span>
        </div>
        <input
          id="model-temperature"
          type="range"
          min={0}
          max={1.5}
          step={0.1}
          value={settings.temperature}
          onChange={(e) => void updateSettings({ temperature: Number(e.target.value) })}
          className="w-full accent-[var(--accent)]"
        />
        <div className="mt-1 text-[10.5px] text-dim">{t("越低越稳定；系统管理场景建议 0.2 - 0.4。")}</div>
        <div className="mt-1 text-[10.5px] text-dim">{t("该温度对所有供应商和模型生效。")}</div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {providers.map((p) => (
          <button
            key={p.id}
            aria-pressed={editing === p.id}
            onClick={() => setEditing(p.id)}
            className={cn(
              "flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1.5 text-[12px] transition-colors",
              editing === p.id
                ? "selection-active"
                : "border-line bg-surface-2 text-muted hover:text-fg",
            )}
          >
            {p.name}
            {p.isDefault && <Star size={10} className="fill-current text-accent" />}
            {!p.hasKey && p.needsKey && <span className="h-1.5 w-1.5 rounded-full bg-warn" title={t("未配置 Key")} />}
          </button>
        ))}
        <button
          aria-pressed={editing === "new"}
          onClick={() => setEditing("new")}
          className={cn(
            "flex items-center gap-1 rounded-[8px] border border-dashed px-2.5 py-1.5 text-[12px] transition-colors",
            editing === "new" ? "selection-active" : "border-line-strong text-muted hover:text-fg",
          )}
        >
          <Plus size={12} />
          {t("添加供应商")}
        </button>
      </div>

      <ProviderForm key={editing ?? "new"} provider={current} isNew={editing === "new"} onSaved={(id) => setEditing(id)} />
    </div>
  );
}

function ConversationTab() {
  const { t } = useTranslation();
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [memoryError, setMemoryError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refreshMemories = async () => {
    try {
      setMemories(await api.listMemories());
      setMemoryError(null);
    } catch (e) {
      setMemoryError(String(e));
    }
  };
  useEffect(() => {
    void api.listMemories().then(setMemories).catch((e) => setMemoryError(String(e)));
  }, []);

  const removeMemory = async (id: string) => {
    try {
      await api.deleteMemory(id);
      await refreshMemories();
    } catch (e) {
      setMemoryError(String(e));
    }
  };
  const clearMemories = async () => {
    if (!window.confirm(t("确定清空所有长期记忆吗？此操作无法撤销。"))) return;
    setBusy(true);
    try {
      await api.clearMemories();
      await refreshMemories();
    } catch (e) {
      setMemoryError(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="space-y-4 rounded-[10px] border border-line bg-surface-2/40 p-4">
        <div className="flex items-center gap-2 text-[12px] font-medium text-fg"><MessageSquare size={14} className="text-accent" />{t("对话")}</div>
        <div>
          <label className={labelClass} htmlFor="conversation-concurrency">{t("同时运行对话上限")}</label>
          <select id="conversation-concurrency" className={cn(inputClass, "max-w-[240px]")}
            value={settings.maxConcurrentChats}
            onChange={(e) => void update({ maxConcurrentChats: Number(e.target.value) })}>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <p className="mt-1 text-[10.5px] text-dim">{t("切换会话后任务会继续运行。降低上限不会中断正在运行的对话。")}</p>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <label className={labelClass} htmlFor="conversation-max-turns">{t("单轮最多工具调用轮数")}</label>
            <span className="text-[12px] font-mono text-accent">{settings.maxTurns}</span>
          </div>
          <input id="conversation-max-turns" type="range" min={1} max={30} value={settings.maxTurns}
            onChange={(e) => void update({ maxTurns: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
          <div className="mt-1 text-[10.5px] text-dim">{t("达到上限后会停下，等待你继续发消息。")}</div>
        </div>
        <ToggleSetting checked={settings.autoTitle} onChange={(autoTitle) => void update({ autoTitle })}
          title={t("自动生成新会话标题")} description={t("首次成功回复后，使用当前模型生成会话标题。")} />
        <ToggleSetting checked={settings.showToolCallNotices} onChange={(showToolCallNotices) => void update({ showToolCallNotices })}
          title={t("显示工具调用提醒")} description={t("在对话中显示助手发起的工具调用。")} />
        <ToggleSetting checked={settings.showSkillCallNotices} onChange={(showSkillCallNotices) => void update({ showSkillCallNotices })}
          title={t("显示技能调用提醒")} description={t("在对话中显示已加载的技能。")} />
      </section>

      <section className="space-y-4 rounded-[10px] border border-line bg-surface-2/40 p-4">
        <div className="flex items-center gap-2 text-[12px] font-medium text-fg"><SlidersHorizontal size={14} className="text-accent" />{t("上下文")}</div>
        <div>
          <label className={labelClass} htmlFor="context-budget">{t("上下文预算")}</label>
          <select id="context-budget" className={cn(inputClass, "max-w-[240px]")}
            value={settings.contextBudgetTokens}
            onChange={(e) => void update({ contextBudgetTokens: Number(e.target.value) })}>
            {[4000, 8000, 12000, 16000, 24000].map((n) => <option key={n} value={n}>{n.toLocaleString()} tokens</option>)}
          </select>
          <p className="mt-1 text-[10.5px] text-dim">{t("这是供应商无关的估算值，会为工具定义和模型回复预留空间；超限时只裁剪本次请求上下文，不删除会话记录。")}</p>
        </div>
        <ToggleSetting checked={settings.autoSummarize} onChange={(autoSummarize) => void update({ autoSummarize })}
          title={t("超限时自动摘要旧对话")} description={t("开启后会调用当前模型压缩较早对话；关闭后直接裁剪较早轮次。摘要只用于模型上下文，不改写历史记录。")} />
      </section>

      <section className="space-y-4 rounded-[10px] border border-line bg-surface-2/40 p-4">
        <div className="flex items-center gap-2 text-[12px] font-medium text-fg"><Brain size={14} className="text-accent" />{t("长期记忆")}</div>
        <ToggleSetting checked={settings.longTermMemoryEnabled}
          onChange={(longTermMemoryEnabled) => void update({ longTermMemoryEnabled })}
          title={t("启用长期记忆")}
          description={t("开启后，模型会在正常对话回复时判断是否出现值得长期保留的信息；只有明确表达、稳定且对未来对话有帮助的偏好或事实才会保存，每轮最多 2 条，也可以一条不存。记忆保存在本机，并会按相关性加入后续模型请求；最多保留 500 条。关闭后停止记忆判断和注入，但不会删除已有记忆。")}
        />
        {settings.longTermMemoryEnabled && (
          <div>
            <label className={labelClass} htmlFor="memory-retrieval-limit">{t("每次注入记忆条数")}</label>
            <select id="memory-retrieval-limit" className={cn(inputClass, "max-w-[240px]")}
              value={settings.memoryRetrievalLimit}
              onChange={(e) => void update({ memoryRetrievalLimit: Number(e.target.value) })}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        )}
        <div className="rounded-[8px] border border-line bg-surface px-3 py-2.5">
          <div className="mb-2 flex items-center justify-between">
            <div className="text-[11.5px] font-medium text-fg">{t("已保存记忆（{{count}}）", { count: memories.length })}</div>
            <div className="flex items-center gap-2.5">
              <button onClick={() => void refreshMemories()} className="text-[10.5px] text-muted hover:text-fg">{t("刷新")}</button>
              <button onClick={() => void clearMemories()} disabled={busy || memories.length === 0}
                className="text-[10.5px] text-danger hover:underline disabled:opacity-40">{t("清空全部")}</button>
            </div>
          </div>
          {memoryError && <p className="mb-2 text-[10.5px] text-danger">{memoryError}</p>}
          {memories.length === 0 ? <p className="text-[10.5px] text-dim">{t("暂无已保存记忆。启用长期记忆后，会在成功完成对话时提取。")}</p> : (
            <ul className="max-h-48 space-y-1.5 overflow-y-auto">
              {memories.map((memory) => (
                <li key={memory.id} className="flex items-start gap-2 rounded-[6px] bg-surface-2 px-2.5 py-2">
                  <span className="min-w-0 flex-1 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-muted">{memory.content}</span>
                  <button aria-label={t("删除记忆")} title={t("删除记忆")} onClick={() => void removeMemory(memory.id)}
                    className="shrink-0 rounded p-1 text-dim hover:bg-danger/10 hover:text-danger"><Trash2 size={12} /></button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

const toolCopy: Record<string, { name: string; description: string }> = {
  run_powershell: { name: "settings.tools.runPowerShell.name", description: "settings.tools.runPowerShell.description" },
  process: { name: "settings.tools.process.name", description: "settings.tools.process.description" },
  env_var: { name: "settings.tools.environment.name", description: "settings.tools.environment.description" },
  registry: { name: "settings.tools.registry.name", description: "settings.tools.registry.description" },
  system_info: { name: "settings.tools.systemInfo.name", description: "settings.tools.systemInfo.description" },
};

function ToolsTab() {
  const { t } = useTranslation();
  const enabledTools = useApp((s) => s.settings.enabledTools);
  const update = useApp((s) => s.updateSettings);
  const [tools, setTools] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void api.listTools().then(setTools).catch((e) => setError(String(e)));
  }, []);

  const toggle = (name: string, enabled: boolean) => {
    const next = enabled
      ? [...new Set([...enabledTools, name])]
      : enabledTools.filter((item) => item !== name);
    void update({ enabledTools: next });
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-line bg-surface-2/40 p-4">
        <div className="flex items-center gap-2 text-[12px] font-medium text-fg"><Wrench size={14} className="text-accent" />{t("settings.tools.title")}</div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-dim">{t("settings.tools.help")}</p>
      </div>
      {error && <p className="text-[11px] text-danger">{error}</p>}
      <div className="space-y-2">
        {tools.map((tool) => {
          const copy = toolCopy[tool];
          if (!copy) return null;
          const enabled = enabledTools.includes(tool);
          return (
            <label key={tool} className="flex cursor-pointer items-start gap-3 rounded-[10px] border border-line bg-surface-2/40 p-3.5 transition-colors hover:border-line-strong">
              <input type="checkbox" checked={enabled} onChange={(e) => toggle(tool, e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-fg">
                  {t(copy.name)}<code className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[10px] text-dim">{tool}</code>
                </span>
                <span className="mt-1 block text-[10.5px] leading-relaxed text-dim">{t(copy.description)}</span>
              </span>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[9.5px]", enabled ? "bg-ok/10 text-ok" : "bg-surface-3 text-dim")}>
                {enabled ? t("settings.common.enabled") : t("settings.common.disabled")}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

const builtinSkillCopy: Record<string, { name: string; description: string }> = {
  "builtin-windows-diagnostics": { name: "settings.skills.builtin.diagnostics.name", description: "settings.skills.builtin.diagnostics.description" },
  "builtin-process-services": { name: "settings.skills.builtin.processServices.name", description: "settings.skills.builtin.processServices.description" },
  "builtin-environment-path": { name: "settings.skills.builtin.environment.name", description: "settings.skills.builtin.environment.description" },
  "builtin-registry": { name: "settings.skills.builtin.registry.name", description: "settings.skills.builtin.registry.description" },
  "builtin-network": { name: "settings.skills.builtin.network.name", description: "settings.skills.builtin.network.description" },
  "builtin-powershell": { name: "settings.skills.builtin.powerShell.name", description: "settings.skills.builtin.powerShell.description" },
};

function SkillsTab() {
  const { t } = useTranslation();
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState({ name: "", description: "", instructions: "", enabled: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const selected = skills.find((skill) => skill.id === selectedId) ?? null;
  const builtin = selected?.isBuiltin ?? false;

  const refresh = async () => {
    const items = await api.listSkills();
    setSkills(items);
    return items;
  };
  useEffect(() => {
    void refresh().catch((e) => setError(String(e)));
  }, []);

  const edit = (skill: SkillItem) => {
    setSelectedId(skill.id);
    setDraft({ name: skill.name, description: skill.description, instructions: skill.instructions, enabled: skill.enabled });
    setError(null);
  };
  const create = () => {
    setSelectedId(null);
    setDraft({ name: "", description: "", instructions: "", enabled: false });
    setError(null);
  };
  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const saved = await api.saveSkill({ ...(selectedId ? { id: selectedId } : {}), ...draft });
      await refresh();
      edit(saved);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };
  const toggle = async (skill: SkillItem) => {
    setBusy(true);
    setError(null);
    try {
      await api.setSkillEnabled(skill.id, !skill.enabled);
      const items = await refresh();
      const updated = items.find((item) => item.id === selectedId);
      if (updated) setDraft((value) => ({ ...value, enabled: updated.enabled }));
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!selectedId || !window.confirm(t("settings.skills.deleteConfirm"))) return;
    setBusy(true);
    try {
      await api.deleteSkill(selectedId);
      await refresh();
      create();
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-line bg-surface-2/40 p-4">
        <div className="flex items-center gap-2 text-[12px] font-medium text-fg"><Sparkles size={14} className="text-accent" />{t("settings.skills.title")}</div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-dim">{t("settings.skills.help")}</p>
      </div>
      <div className="grid min-h-[390px] grid-cols-[minmax(180px,0.8fr)_minmax(0,1.2fr)] gap-3 max-sm:grid-cols-1">
        <div className="min-w-0 rounded-[10px] border border-line bg-surface-2/30 p-2.5">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-[10.5px] font-medium text-dim">{t("settings.skills.listTitle", { count: skills.length })}</span>
            <button onClick={create} className="grid h-7 w-7 place-items-center rounded-md text-accent hover:bg-surface-3" title={t("settings.skills.create")} aria-label={t("settings.skills.create")}><Plus size={14} /></button>
          </div>
          <ul className="max-h-[430px] space-y-1 overflow-y-auto">
            {skills.map((skill) => {
              const copy = builtinSkillCopy[skill.id];
              return (
                <li key={skill.id} className={cn("flex items-start gap-2 rounded-[7px] px-2 py-2", selectedId === skill.id ? "bg-surface-3" : "hover:bg-surface-2")}>
                  <button onClick={() => edit(skill)} className="min-w-0 flex-1 text-left">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-fg">
                      <span className="truncate">{copy ? t(copy.name) : skill.name}</span>
                      {skill.isBuiltin && <span className="shrink-0 rounded bg-accent/10 px-1 py-0.5 text-[8.5px] text-accent">{t("settings.skills.builtinBadge")}</span>}
                    </span>
                    <span className="mt-0.5 block line-clamp-2 text-[9.5px] leading-relaxed text-dim">{copy ? t(copy.description) : skill.description}</span>
                  </button>
                  <input type="checkbox" checked={skill.enabled} disabled={busy} onChange={() => void toggle(skill)} className="mt-1 h-3.5 w-3.5 shrink-0 accent-[var(--accent)]" aria-label={t(skill.enabled ? "settings.skills.disable" : "settings.skills.enable", { name: copy ? t(copy.name) : skill.name })} />
                </li>
              );
            })}
          </ul>
        </div>
        <div className="min-w-0 space-y-3 rounded-[10px] border border-line bg-surface-2/30 p-3.5">
        <div className="flex items-center justify-between gap-3">
            <div className="text-[11.5px] font-medium text-fg">{selected ? t("settings.skills.edit") : t("settings.skills.create")}</div>
            {selected && <span className="text-[9.5px] text-dim">{t(selected.enabled ? "settings.common.enabled" : "settings.common.disabled")}</span>}
          </div>
          {error && <p className="text-[10.5px] text-danger">{error}</p>}
          <div>
            <label className={labelClass} htmlFor="skill-name">{t("settings.skills.name")}</label>
            <input id="skill-name" className={inputClass} maxLength={64} value={draft.name} disabled={builtin} onChange={(e) => setDraft((v) => ({ ...v, name: e.target.value }))} placeholder={t("settings.skills.namePlaceholder")} />
          </div>
          <div>
            <label className={labelClass} htmlFor="skill-description">{t("settings.skills.description")}</label>
            <input id="skill-description" className={inputClass} maxLength={120} value={draft.description} disabled={builtin} onChange={(e) => setDraft((v) => ({ ...v, description: e.target.value }))} placeholder={t("settings.skills.descriptionPlaceholder")} />
          </div>
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className={labelClass + " mb-0"} htmlFor="skill-instructions">{t("settings.skills.instructions")}</label>
              {!builtin && <span className="text-[9.5px] text-dim">{draft.instructions.length.toLocaleString()} / 8,000</span>}
            </div>
            <textarea id="skill-instructions" className="min-h-[170px] w-full resize-y rounded-[8px] border border-line bg-surface-2 px-2.5 py-2 text-[11px] leading-relaxed text-fg outline-none transition-colors placeholder:text-dim focus:border-accent/60 disabled:opacity-70" maxLength={4000} value={draft.instructions} disabled={builtin} onChange={(e) => setDraft((v) => ({ ...v, instructions: e.target.value }))} placeholder={t("settings.skills.instructionsPlaceholder")} />
          </div>
          {!builtin && (
            <div className="flex items-center justify-between gap-2 pt-1">
              {selected ? <Button variant="danger" disabled={busy} onClick={() => void remove()}><Trash2 size={12} />{t("settings.skills.delete")}</Button> : <label className="flex items-center gap-2 text-[10.5px] text-muted"><input type="checkbox" checked={draft.enabled} onChange={(e) => setDraft((v) => ({ ...v, enabled: e.target.checked }))} className="h-3.5 w-3.5 accent-[var(--accent)]" />{t("settings.skills.enableAfterSave")}</label>}
              <Button disabled={busy || !draft.name.trim() || !draft.description.trim() || !draft.instructions.trim()} onClick={() => void save()}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}{t("保存")}</Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ToggleSetting({ checked, onChange, title, description }: { checked: boolean; onChange: (checked: boolean) => void; title: string; description: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent)]" />
      <span className="min-w-0">
        <span className="block text-[12px] text-fg">{title}</span>
        <span className="mt-0.5 block text-[10.5px] leading-relaxed text-dim">{description}</span>
      </span>
    </label>
  );
}

function ProviderForm({
  provider,
  isNew,
  onSaved,
}: {
  provider: Provider | null;
  isNew: boolean;
  onSaved: (id: string) => void;
}) {
  const { t } = useTranslation();
  const saveProvider = useApp((s) => s.saveProvider);
  const deleteProvider = useApp((s) => s.deleteProvider);
  const setDefaultProvider = useApp((s) => s.setDefaultProvider);
  const fetchModels = useApp((s) => s.fetchModels);
  const [name, setName] = useState(provider?.name ?? "");
  const [baseUrl, setBaseUrl] = useState(provider?.baseUrl ?? "https://api.deepseek.com");
  const [defaultModel, setDefaultModel] = useState(provider?.defaultModel ?? "deepseek-flash");
  const [modelsText, setModelsText] = useState((provider?.models ?? ["deepseek-flash", "deepseek-chat"]).join("\n"));
  const [apiKey, setApiKey] = useState("");
  const [isDefault, setIsDefault] = useState(provider?.isDefault ?? false);
  const [busy, setBusy] = useState<null | "save" | "test" | "delete">(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  const models = modelsText
    .split(/[\n,]/)
    .map((m) => m.trim())
    .filter(Boolean);

  const save = async (): Promise<string | null> => {
    if (!name.trim() || !baseUrl.trim() || !defaultModel.trim()) {
      setNotice({ kind: "error", text: t("名称、Base URL、默认模型不能为空") });
      return null;
    }
    setBusy("save");
    setNotice(null);
    try {
      const saved = await saveProvider({
        id: provider?.id,
        name: name.trim(),
        baseUrl: baseUrl.trim(),
        defaultModel: defaultModel.trim(),
        models: models.includes(defaultModel.trim()) ? models : [defaultModel.trim(), ...models],
        apiKey: apiKey.trim() || undefined,
        isDefault,
      });
      setNotice({ kind: "ok", text: t("已保存") });
      setApiKey("");
      onSaved(saved.id);
      return saved.id;
    } catch (e) {
      setNotice({ kind: "error", text: String(e) });
      return null;
    } finally {
      setBusy(null);
    }
  };

  const test = async () => {
    setBusy("test");
    setNotice(null);
    try {
      let id = provider?.id;
      if (!id) {
        id = (await save()) ?? undefined;
        if (!id) return;
      }
      const list = await fetchModels(id, apiKey.trim() || undefined, baseUrl.trim() || undefined);
      if (list.length === 0) {
        setNotice({ kind: "error", text: t("连接成功，但没有返回模型列表") });
      } else {
        setModelsText(list.join("\n"));
        setNotice({ kind: "ok", text: t("连接成功，获取到 {{count}} 个模型", { count: list.length }) });
      }
    } catch (e) {
      setNotice({ kind: "error", text: String(e) });
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!provider) return;
    if (!window.confirm(t("删除供应商「{{name}}」？已保存的 API Key 也会一并删除。", { name: provider.name }))) return;
    setBusy("delete");
    try {
      await deleteProvider(provider.id);
      onSaved("new");
    } catch (e) {
      setNotice({ kind: "error", text: String(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="rounded-[10px] border border-line bg-surface-2/40 p-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={labelClass}>{t("名称")}</label>
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="DeepSeek" />
        </div>
        <div>
          <label className={labelClass}>Base URL</label>
          <input
            className={inputClass}
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="https://api.deepseek.com"
          />
        </div>
      </div>

      <div className="mt-3">
        <label className={labelClass}>
          API Key
          {provider?.hasKey && <span className="ml-1.5 text-ok">{t("已保存")}</span>}
          {provider && !provider.needsKey && <span className="ml-1.5 text-dim">{t("本地端点可留空")}</span>}
        </label>
        <input
          type="password"
          className={inputClass}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={provider?.hasKey ? t("留空则不修改已保存的 Key") : "sk-..."}
          autoComplete="off"
        />
        <div className="mt-1 text-[10.5px] text-dim">{t("Key 保存在 Windows 凭据管理器，不会写入数据库或日志。")}</div>
      </div>

      <div className="mt-3 grid grid-cols-[1fr_180px] gap-3">
        <div>
          <label className={labelClass}>{t("可用模型（每行一个）")}</label>
          <textarea
            className="h-[96px] w-full resize-none rounded-[8px] border border-line bg-surface-2 px-2.5 py-2 font-mono text-[12px] text-fg outline-none focus:border-accent/60"
            value={modelsText}
            onChange={(e) => setModelsText(e.target.value)}
            spellCheck={false}
          />
        </div>
        <div>
          <label className={labelClass}>{t("默认模型")}</label>
          <input
            className={cn(inputClass, "font-mono")}
            value={defaultModel}
            onChange={(e) => setDefaultModel(e.target.value)}
          />
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-muted">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="h-3.5 w-3.5 accent-[var(--accent)]"
            />
            {t("设为默认供应商")}
          </label>
        </div>
      </div>

      {notice && (
        <div className={cn("mt-3 rounded-[7px] px-2.5 py-1.5 text-[11.5px]", notice.kind === "ok" ? "bg-ok/10 text-ok" : "bg-danger/10 text-danger")}>
          {notice.text}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        <Button variant="primary" size="sm" onClick={() => void save()} disabled={busy !== null}>
          {busy === "save" ? <Loader2 size={12} className="spin" /> : <Check size={12} />}
          {t("保存")}
        </Button>
        <Button variant="outline" size="sm" onClick={() => void test()} disabled={busy !== null}>
          {busy === "test" ? <Loader2 size={12} className="spin" /> : <RefreshCw size={12} />}
          {t("测试连接并拉取模型")}
        </Button>
        {provider && (
          <>
            {!provider.isDefault && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void setDefaultProvider(provider.id)}
                className="ml-auto"
              >
                <Star size={12} />
                {t("设为默认")}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void remove()}
              disabled={busy !== null}
              className={cn("text-dim hover:text-critical", provider.isDefault ? "ml-auto" : "")}
            >
              <Trash2 size={12} />
              {t("删除")}
            </Button>
          </>
        )}
      </div>

      {isNew && (
        <div className="mt-3 text-[10.5px] text-dim">
          {t("支持任意 OpenAI 兼容接口，Base URL 填到域名或 /v1 即可（例如 https://api.openai.com、http://localhost:11434/v1）。")}
        </div>
      )}
    </div>
  );
}

function GeneralTab() {
  const { t } = useTranslation();
  const settings = useApp((s) => s.settings);
  const update = useApp((s) => s.updateSettings);
  const [backupDir, setBackupDir] = useState(settings.backupDir);
  const [savingBackup, setSavingBackup] = useState(false);
  useEffect(() => setBackupDir(settings.backupDir), [settings.backupDir]);

  return (
    <div className="space-y-6">
      <div>
        <label className={labelClass} htmlFor="interface-language">{t("界面语言")}</label>
        <select
          id="interface-language"
          className={cn(inputClass, "max-w-[240px]")}
          value={settings.language}
          onChange={(e) => void update({ language: e.target.value as "zh-CN" | "en" })}
        >
          <option value="zh-CN">简体中文</option>
          <option value="en">English</option>
        </select>
        <p className="mt-1 text-[10.5px] text-dim">{t("语言切换立即生效，并会自动保存。")}</p>
      </div>
      <div>
        <div className={labelClass}>{t("外观")}</div>
        <div className="flex gap-1.5">
          {(
            [
              { id: "dark", label: t("深色") },
              { id: "light", label: t("浅色") },
              { id: "system", label: t("跟随系统") },
            ] as const
          ).map(({ id, label }) => (
            <button
              key={id}
              aria-pressed={settings.theme === id}
              onClick={() => void update({ theme: id })}
              className={cn(
                "flex items-center gap-1.5 rounded-[7px] border px-3 py-1.5 text-[12px] transition-colors",
                settings.theme === id
                  ? "selection-active"
                  : "border-line bg-surface-2 text-muted hover:text-fg",
              )}
            >
              <Check size={13} aria-hidden="true" className={settings.theme === id ? "shrink-0" : "invisible shrink-0"} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className={labelClass} htmlFor="backup-directory">{t("备份文件位置")}</label>
        <div className="flex items-center gap-2">
          <input
            id="backup-directory"
            className={cn(inputClass, "min-w-0 flex-1")}
            value={backupDir}
            onChange={(e) => setBackupDir(e.target.value)}
            spellCheck={false}
          />
          <Button disabled={savingBackup || !backupDir.trim() || backupDir.trim() === settings.backupDir}
            onClick={async () => {
              setSavingBackup(true);
              try { await update({ backupDir: backupDir.trim() }); }
              finally { setSavingBackup(false); }
            }}>
            {savingBackup ? <Loader2 size={13} className="animate-spin" /> : t("保存")}
          </Button>
        </div>
        <p className="mt-1 text-[10.5px] text-dim">{t("默认使用用户家目录下的 Documents\\WinAgent。修改后用于后续备份，已有文件不会自动迁移。")}</p>
      </div>

      <div className="rounded-[10px] border border-line bg-surface-2/40 p-3">
        <div className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-fg">
          <ShieldCheck size={13} className="text-ok" />
          {t("安全模型")}
        </div>
        <p className="text-[11.5px] leading-relaxed text-muted">
          {t("当前为「提醒模式」：只读和低风险命令直接执行；危险与高危操作会暂停并等待你确认。没有硬性黑名单， 确认后的命令会以你的权限真实执行。")}
        </p>
      </div>
    </div>
  );
}

function AboutTab() {
  const { t } = useTranslation();
  const app = useApp((s) => s.app);
  return (
    <div className="space-y-4">
      <div className="rounded-[10px] border border-line bg-surface-2/40 p-4">
        <div className="text-[13px] font-medium text-fg">WinAgent</div>
        <div className="mt-1 text-[11.5px] text-muted">
          {t("本机 Windows 超级管理员智能体。Rust + Tauri 内核，命令与系统接口全部真实执行。")}
        </div>
      </div>
      <dl className="grid grid-cols-[110px_1fr] gap-y-2 text-[12px]">
        <dt className="text-dim">{t("版本")}</dt>
        <dd className="font-mono text-fg">v{app?.version ?? "0.1.0"}</dd>
        <dt className="text-dim">Shell</dt>
        <dd className="font-mono text-fg">{app?.shell ?? "-"}</dd>
        <dt className="text-dim">{t("当前权限")}</dt>
        <dd className={app?.elevated ? "text-ok" : "text-muted"}>{app?.elevated ? t("管理员") : t("标准权限（按需提权）")}</dd>
        <dt className="text-dim">{t("数据目录")}</dt>
        <dd className="break-all font-mono text-[11px] text-muted">{app?.dataDir ?? "-"}</dd>
      </dl>
      <p className="text-[11px] leading-relaxed text-dim">
        {t("所有执行记录保存在本地 SQLite 的 tool_runs 表中；API Key 保存在 Windows 凭据管理器。")}
      </p>
    </div>
  );
}
