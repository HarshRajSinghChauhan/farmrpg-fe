import { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Link2,
  Minus,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type {
  ExploreConfig,
  ExploreLocationPreset,
  ExploreSlot,
} from "../types";

interface ExploreConfigFormProps {
  config: ExploreConfig;
  saving: boolean;
  onSave: (payload: Partial<ExploreConfig>) => Promise<void>;
}

const DELAY_PRESETS = [
  { label: "600ms (Default)", minMs: 600, maxMs: 600 },
  { label: "~1.0s (1 batch/sec)", minMs: 950, maxMs: 1050 },
  { label: "350–500ms (Fast)", minMs: 350, maxMs: 500 },
  { label: "200–300ms (Turbo)", minMs: 200, maxMs: 300 },
];

function ensureSlots(cfg: ExploreConfig): ExploreSlot[] {
  if (cfg.explore_plan && cfg.explore_plan.length > 0) {
    return cfg.explore_plan.map((s) => ({ ...s }));
  }
  return [
    {
      location_key: cfg.location_key,
      location_name: cfg.location_name,
      location_id: cfg.location_id,
      count: cfg.explores_per_cycle || 1,
      explore_url_template: "",
    },
  ];
}

export function ExploreConfigForm({
  config,
  saving,
  onSave,
}: ExploreConfigFormProps) {
  const [draft, setDraft] = useState<ExploreConfig>(() => ({
    ...config,
    explore_plan: ensureSlots(config),
  }));
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    setDraft({
      ...config,
      explore_plan: ensureSlots(config),
    });
  }, [config]);

  const locations: ExploreLocationPreset[] = config.locations || [];
  const slots = draft.explore_plan;

  const totalExplores = useMemo(
    () => slots.reduce((sum, s) => sum + Math.max(0, Number(s.count) || 0), 0),
    [slots]
  );

  const isDirty = useMemo(() => {
    const scalarKeys: (keyof ExploreConfig)[] = [
      "delay_min_ms",
      "delay_max_ms",
      "auto_craft",
      "craft_item_id",
      "craft_qty",
      "craft_every_cycles",
      "base_url",
      "explore_url_template",
      "craft_url_template",
    ];
    if (scalarKeys.some((k) => draft[k] !== config[k])) return true;
    return JSON.stringify(draft.explore_plan) !== JSON.stringify(ensureSlots(config));
  }, [draft, config]);

  const estimatedRate = useMemo(() => {
    const avgMs = (Number(draft.delay_min_ms) + Number(draft.delay_max_ms)) / 2;
    if (!Number.isFinite(avgMs) || avgMs <= 0) return 0;
    return Number((totalExplores / (avgMs / 1000)).toFixed(2));
  }, [totalExplores, draft.delay_min_ms, draft.delay_max_ms]);

  const previewUrls = useMemo(() => {
    const base = (draft.base_url || "https://farmrpg.com/worker.php")
      .split("?")[0]
      .trim()
      .replace(/\/+$/, "");

    const replaceVars = (tpl: string, fallback: string, slot?: ExploreSlot) => {
      let resolved = (tpl.trim() || fallback)
        .replaceAll("{base_url}", base)
        .replaceAll("{location_id}", String(slot?.location_id ?? draft.location_id))
        .replaceAll("{craft_item_id}", String(draft.craft_item_id))
        .replaceAll("{craft_qty}", String(draft.craft_qty));
      if (!/^https?:\/\//i.test(resolved)) {
        resolved = `${base}?${resolved.replace(/^\?+/, "")}`;
      }
      return resolved;
    };

    const globalTpl = draft.explore_url_template.trim();
    return {
      slots: slots.map((slot) => {
        const slotTpl = (slot.explore_url_template || "").trim();
        const effectiveTpl = slotTpl
          ? slotTpl
          : globalTpl && (slots.length === 1 || globalTpl.includes("{location_id}"))
            ? globalTpl
            : "";
        return {
          name: slot.location_name,
          count: slot.count,
          url: replaceVars(effectiveTpl, "{base_url}?go=explore&id={location_id}", slot),
        };
      }),
      craft: replaceVars(
        draft.craft_url_template,
        "{base_url}?go=craftitem&id={craft_item_id}&qty={craft_qty}"
      ),
    };
  }, [draft, slots]);

  const updateSlot = (index: number, patch: Partial<ExploreSlot>) => {
    setDraft((prev) => ({
      ...prev,
      explore_plan: prev.explore_plan.map((s, i) => (i === index ? { ...s, ...patch } : s)),
    }));
  };

  const changeSlotPreset = (index: number, key: string) => {
    if (key === "custom") {
      updateSlot(index, { location_key: "custom" });
      return;
    }
    const preset = locations.find((l) => l.key === key);
    if (!preset) return;
    updateSlot(index, {
      location_key: preset.key,
      location_name: preset.name,
      location_id: preset.location_id,
    });
  };

  const addLocationSlot = (preset?: ExploreLocationPreset) => {
    if (totalExplores >= 25) return;
    setDraft((prev) => {
      if (preset) {
        const existingIdx = prev.explore_plan.findIndex(
          (s) => s.location_key === preset.key
        );
        if (existingIdx !== -1) {
          return {
            ...prev,
            explore_plan: prev.explore_plan.map((s, i) =>
              i === existingIdx ? { ...s, count: s.count + 1 } : s
            ),
          };
        }
        return {
          ...prev,
          explore_plan: [
            ...prev.explore_plan,
            {
              location_key: preset.key,
              location_name: preset.name,
              location_id: preset.location_id,
              count: 1,
              explore_url_template: "",
            },
          ],
        };
      }
      return {
        ...prev,
        explore_plan: [
          ...prev.explore_plan,
          {
            location_key: "custom",
            location_name: "Custom Zone",
            location_id: 1,
            count: 1,
            explore_url_template: "",
          },
        ],
      };
    });
  };

  const removeSlot = (index: number) => {
    setDraft((prev) => {
      if (prev.explore_plan.length <= 1) return prev;
      return {
        ...prev,
        explore_plan: prev.explore_plan.filter((_, i) => i !== index),
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      explore_plan: slots.map((s) => ({
        location_key: s.location_key,
        location_name: s.location_name,
        location_id: Number(s.location_id),
        count: Number(s.count),
        explore_url_template: s.explore_url_template || "",
      })),
      explores_per_cycle: totalExplores,
      delay_min_ms: Number(draft.delay_min_ms),
      delay_max_ms: Number(draft.delay_max_ms),
      auto_craft: draft.auto_craft,
      craft_item_id: Number(draft.craft_item_id),
      craft_qty: Number(draft.craft_qty),
      craft_every_cycles: Number(draft.craft_every_cycles),
      base_url: draft.base_url,
      explore_url_template: draft.explore_url_template,
      craft_url_template: draft.craft_url_template,
    });
  };

  const invalidTotal = totalExplores < 1 || totalExplores > 25;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-4 sm:p-5 sm:space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">
            Exploring Zones, Rate & Optional Crafting Config
          </h3>
          <p className="text-xs text-slate-400">
            Configure one or multiple explore zones per batch (0 DB ops while exploring).
          </p>
        </div>
        {isDirty && (
          <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30">
            Unsaved changes
          </span>
        )}
      </div>

      {/* Quick-Add Location Pills */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Quick Add Zone to Batch (Click to Add / +1 Explore)
          </label>
          <span
            className={`text-xs font-semibold ${
              invalidTotal ? "text-rose-400" : "text-violet-300"
            }`}
          >
            Total Batch: {totalExplores} / 25 explores
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {locations.map((loc) => (
            <button
              key={loc.key}
              type="button"
              disabled={totalExplores >= 25}
              onClick={() => addLocationSlot(loc)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-violet-500/20 hover:text-violet-200 hover:ring-violet-500/40 disabled:opacity-40 cursor-pointer sm:min-h-0"
            >
              <Plus className="h-3 w-3 text-violet-400" />
              {loc.name} (#{loc.location_id})
            </button>
          ))}
          <button
            type="button"
            disabled={totalExplores >= 25}
            onClick={() => addLocationSlot()}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-40 cursor-pointer sm:min-h-0"
          >
            <Plus className="h-3 w-3" />
            Custom Zone
          </button>
        </div>
      </div>

      {/* Explore Slots List */}
      <div className="space-y-3">
        {slots.map((slot, idx) => (
          <div
            key={`${slot.location_key}-${idx}`}
            className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
          >
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              <span className="rounded-lg bg-violet-500/15 px-2 py-1 text-[11px] font-bold text-violet-300">
                #{idx + 1}
              </span>
              <select
                value={slot.location_key}
                onChange={(e) => changeSlotPreset(idx, e.target.value)}
                className="min-h-[40px] w-full min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:w-auto sm:text-xs"
              >
                {locations.map((loc) => (
                  <option key={loc.key} value={loc.key}>
                    {loc.name} (#{loc.location_id})
                  </option>
                ))}
                <option value="custom">Custom</option>
              </select>
              <input
                type="text"
                value={slot.location_name}
                onChange={(e) => updateSlot(idx, { location_name: e.target.value })}
                placeholder="Zone name"
                className="min-h-[40px] min-w-[120px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:text-xs"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">id</span>
                <input
                  type="number"
                  min={1}
                  value={slot.location_id}
                  onChange={(e) =>
                    updateSlot(idx, { location_id: Number(e.target.value) })
                  }
                  className="min-h-[40px] w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:w-16 sm:text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900">
                  <button
                    type="button"
                    disabled={slot.count <= 1}
                    onClick={() => updateSlot(idx, { count: Math.max(1, slot.count - 1) })}
                    aria-label="Decrease explores"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center px-2.5 py-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0 sm:px-2"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={slot.count}
                    onChange={(e) =>
                      updateSlot(idx, { count: Math.max(1, Number(e.target.value)) })
                    }
                    className="w-12 bg-transparent text-center text-base font-semibold text-white focus:outline-none sm:text-xs"
                  />
                  <button
                    type="button"
                    disabled={totalExplores >= 25}
                    onClick={() => updateSlot(idx, { count: slot.count + 1 })}
                    aria-label="Increase explores"
                    className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center px-2.5 py-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0 sm:px-2"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">explores</span>
              </div>

              <button
                type="button"
                disabled={slots.length <= 1}
                onClick={() => removeSlot(idx)}
                title="Remove zone"
                aria-label="Remove zone"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Batch Delay Window */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Batch Interval · {totalExplores} explores/batch → ~{estimatedRate} explores/sec
          </span>
          <div className="flex flex-wrap gap-1.5">
            {DELAY_PRESETS.map((dp) => (
              <button
                key={dp.label}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    delay_min_ms: dp.minMs,
                    delay_max_ms: dp.maxMs,
                  }))
                }
                className="min-h-[34px] rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700 ring-1 ring-slate-700 cursor-pointer sm:min-h-0"
              >
                {dp.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Min Delay Between Batches (ms)
            </label>
            <input
              type="number"
              min={50}
              value={draft.delay_min_ms}
              onChange={(e) => setDraft({ ...draft, delay_min_ms: Number(e.target.value) })}
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Max Delay Between Batches (ms)
            </label>
            <input
              type="number"
              min={50}
              value={draft.delay_max_ms}
              onChange={(e) => setDraft({ ...draft, delay_max_ms: Number(e.target.value) })}
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Optional Auto-Craft */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
            Optional Auto-Craft (craftitem)
          </span>
          <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.auto_craft}
              onChange={(e) => setDraft({ ...draft, auto_craft: e.target.checked })}
              className="h-4 w-4 accent-amber-500"
            />
            Enable auto-craft after exploring
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Craft Item ID
            </label>
            <input
              type="number"
              min={1}
              disabled={!draft.auto_craft}
              value={draft.craft_item_id}
              onChange={(e) => setDraft({ ...draft, craft_item_id: Number(e.target.value) })}
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Craft Qty
            </label>
            <input
              type="number"
              min={1}
              disabled={!draft.auto_craft}
              value={draft.craft_qty}
              onChange={(e) => setDraft({ ...draft, craft_qty: Number(e.target.value) })}
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Craft Every N Batches
            </label>
            <input
              type="number"
              min={1}
              disabled={!draft.auto_craft}
              value={draft.craft_every_cycles}
              onChange={(e) =>
                setDraft({ ...draft, craft_every_cycles: Number(e.target.value) })
              }
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Advanced Endpoint Templates */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer sm:min-h-0"
        >
          <span className="flex items-center gap-2">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-violet-400" />
            API Endpoint Overrides & Live URL Preview
          </span>
          {showAdvanced ? (
            <ChevronDown className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0" />
          )}
        </button>

        {showAdvanced && (
          <div className="border-t border-slate-800 p-4 space-y-3 text-xs">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-slate-300">Base URL</label>
                <input
                  type="text"
                  value={draft.base_url}
                  onChange={(e) => setDraft({ ...draft, base_url: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Explore URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=explore&id={location_id}"
                  value={draft.explore_url_template}
                  onChange={(e) =>
                    setDraft({ ...draft, explore_url_template: e.target.value })
                  }
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Craft URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=craftitem&id={craft_item_id}&qty={craft_qty}"
                  value={draft.craft_url_template}
                  onChange={(e) =>
                    setDraft({ ...draft, craft_url_template: e.target.value })
                  }
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-violet-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
            </div>

            <div className="rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-300 space-y-1 break-all">
              {previewUrls.slots.map((s, idx) => (
                <div key={`${s.name}-${idx}`}>
                  <span className="text-violet-400">
                    EXPLORE ({s.count}× {s.name}):
                  </span>{" "}
                  {s.url}
                </div>
              ))}
              <div>
                <span className="text-amber-400">CRAFT:</span> {previewUrls.craft}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Save Row */}
      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
        {isDirty && (
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...config,
                explore_plan: ensureSlots(config),
              })
            }
            className="min-h-[42px] w-full rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer sm:min-h-0 sm:w-auto"
          >
            Discard
          </button>
        )}
        <button
          type="submit"
          disabled={saving || invalidTotal}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-violet-400 disabled:opacity-50 cursor-pointer sm:min-h-0 sm:w-auto"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save Exploring Config"}
        </button>
      </div>
    </form>
  );
}
