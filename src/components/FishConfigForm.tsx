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
import type { FishCastSlot, FishConfig, FishLocationPreset } from "../types";

interface FishConfigFormProps {
  config: FishConfig;
  saving: boolean;
  onSave: (payload: Partial<FishConfig>) => Promise<void>;
}

const DELAY_PRESETS = [
  { label: "~1.0s (1 batch/sec)", minMs: 950, maxMs: 1050 },
  { label: "500–800ms (Default)", minMs: 500, maxMs: 800 },
  { label: "350–500ms (Fast)", minMs: 350, maxMs: 500 },
  { label: "200–300ms (Turbo)", minMs: 200, maxMs: 300 },
];

function ensureSlots(cfg: FishConfig): FishCastSlot[] {
  if (cfg.cast_plan && cfg.cast_plan.length > 0) {
    return cfg.cast_plan.map((s) => ({ ...s }));
  }
  return [
    {
      location_key: cfg.location_key,
      location_name: cfg.location_name,
      location_id: cfg.location_id,
      r_param: cfg.r_param,
      bamt: cfg.bamt,
      p_param: cfg.p_param,
      q_param: cfg.q_param,
      casts: cfg.casts_per_cycle || 4,
      fish_url_template: "",
    },
  ];
}

export function FishConfigForm({ config, saving, onSave }: FishConfigFormProps) {
  const [draft, setDraft] = useState<FishConfig>(() => ({
    ...config,
    cast_plan: ensureSlots(config),
  }));
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    setDraft({
      ...config,
      cast_plan: ensureSlots(config),
    });
  }, [config]);

  const locations: FishLocationPreset[] = config.locations || [];
  const slots = draft.cast_plan;

  const totalCasts = useMemo(
    () => slots.reduce((sum, s) => sum + Math.max(0, Number(s.casts) || 0), 0),
    [slots]
  );

  const isDirty = useMemo(() => {
    const scalarKeys: (keyof FishConfig)[] = [
      "delay_min_ms",
      "delay_max_ms",
      "auto_buy_bait",
      "buy_item_id",
      "buy_qty",
      "auto_sell",
      "sell_mode",
      "sell_item_id",
      "sell_qty",
      "buy_sell_every_cycles",
      "base_url",
      "fish_url_template",
      "buy_url_template",
      "sell_url_template",
    ];
    if (scalarKeys.some((k) => draft[k] !== config[k])) return true;
    return JSON.stringify(draft.cast_plan) !== JSON.stringify(ensureSlots(config));
  }, [draft, config]);

  const estimatedRate = useMemo(() => {
    const avgMs = (Number(draft.delay_min_ms) + Number(draft.delay_max_ms)) / 2;
    if (!Number.isFinite(avgMs) || avgMs <= 0) return 0;
    return Number((totalCasts / (avgMs / 1000)).toFixed(2));
  }, [totalCasts, draft.delay_min_ms, draft.delay_max_ms]);

  const previewUrls = useMemo(() => {
    const base = (draft.base_url || "https://farmrpg.com/worker.php").split("?")[0].trim().replace(/\/+$/, "");
    const replaceVars = (tpl: string, fallback: string, slot?: FishCastSlot) => {
      let resolved = (tpl.trim() || fallback)
        .replaceAll("{base_url}", base)
        .replaceAll("{location_id}", String(slot?.location_id ?? draft.location_id))
        .replaceAll("{r_param}", String(slot?.r_param ?? draft.r_param))
        .replaceAll("{bamt}", String(slot?.bamt ?? draft.bamt))
        .replaceAll("{p_param}", String(slot?.p_param ?? draft.p_param))
        .replaceAll("{q_param}", String(slot?.q_param ?? draft.q_param))
        .replaceAll("{buy_item_id}", String(draft.buy_item_id))
        .replaceAll("{buy_qty}", String(draft.buy_qty))
        .replaceAll("{sell_item_id}", String(draft.sell_item_id))
        .replaceAll("{sell_qty}", String(draft.sell_qty));
      if (!/^https?:\/\//i.test(resolved)) {
        resolved = `${base}?${resolved.replace(/^\?+/, "")}`;
      }
      return resolved;
    };

    const sellFallback =
      draft.sell_mode === "all_items"
        ? "{base_url}?go=sellalluseritems"
        : draft.sell_mode === "item"
          ? "{base_url}?go=sellitem&id={sell_item_id}&qty={sell_qty}"
          : "{base_url}?go=sellalluserfish";

    const globalTpl = draft.fish_url_template.trim();

    return {
      slots: slots.map((slot) => {
        const slotTpl = (slot.fish_url_template || "").trim();
        const effectiveTpl = slotTpl
          ? slotTpl
          : globalTpl && (slots.length === 1 || globalTpl.includes("{location_id}"))
            ? globalTpl
            : "";
        return {
          name: slot.location_name,
          casts: slot.casts,
          url: replaceVars(
            effectiveTpl,
            "{base_url}?go=fishcaught&id={location_id}&r={r_param}&bamt={bamt}&p={p_param}&q={q_param}",
            slot
          ),
        };
      }),
      buy: replaceVars(
        draft.buy_url_template,
        "{base_url}?go=buyitem&id={buy_item_id}&qty={buy_qty}"
      ),
      sell: replaceVars(draft.sell_url_template, sellFallback),
    };
  }, [draft, slots]);

  const updateSlot = (index: number, patch: Partial<FishCastSlot>) => {
    setDraft((prev) => {
      const next = prev.cast_plan.map((slot, i) =>
        i === index ? { ...slot, ...patch } : slot
      );
      return { ...prev, cast_plan: next };
    });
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
      r_param: preset.r_param,
      bamt: preset.bamt,
      p_param: preset.p_param,
      q_param: preset.q_param,
    });
  };

  const addLocationSlot = (preset?: FishLocationPreset) => {
    if (totalCasts >= 25) return;
    setDraft((prev) => {
      if (preset) {
        const existingIdx = prev.cast_plan.findIndex(
          (s) => s.location_key === preset.key
        );
        if (existingIdx !== -1) {
          const next = prev.cast_plan.map((s, i) =>
            i === existingIdx ? { ...s, casts: s.casts + 1 } : s
          );
          return { ...prev, cast_plan: next };
        }
        return {
          ...prev,
          cast_plan: [
            ...prev.cast_plan,
            {
              location_key: preset.key,
              location_name: preset.name,
              location_id: preset.location_id,
              r_param: preset.r_param,
              bamt: preset.bamt,
              p_param: preset.p_param,
              q_param: preset.q_param,
              casts: 1,
              fish_url_template: "",
            },
          ],
        };
      }
      return {
        ...prev,
        cast_plan: [
          ...prev.cast_plan,
          {
            location_key: "custom",
            location_name: "Custom Spot",
            location_id: 1,
            r_param: 100000,
            bamt: 1,
            p_param: 100,
            q_param: 100,
            casts: 1,
            fish_url_template: "",
          },
        ],
      };
    });
  };

  const removeSlot = (index: number) => {
    setDraft((prev) => {
      if (prev.cast_plan.length <= 1) return prev;
      return {
        ...prev,
        cast_plan: prev.cast_plan.filter((_, i) => i !== index),
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      cast_plan: slots.map((s) => ({
        location_key: s.location_key,
        location_name: s.location_name,
        location_id: Number(s.location_id),
        r_param: Number(s.r_param),
        bamt: Number(s.bamt),
        p_param: Number(s.p_param),
        q_param: Number(s.q_param),
        casts: Number(s.casts),
        fish_url_template: s.fish_url_template || "",
      })),
      casts_per_cycle: totalCasts,
      delay_min_ms: Number(draft.delay_min_ms),
      delay_max_ms: Number(draft.delay_max_ms),
      auto_buy_bait: draft.auto_buy_bait,
      buy_item_id: Number(draft.buy_item_id),
      buy_qty: Number(draft.buy_qty),
      auto_sell: draft.auto_sell,
      sell_mode: draft.sell_mode,
      sell_item_id: Number(draft.sell_item_id),
      sell_qty: Number(draft.sell_qty),
      buy_sell_every_cycles: Number(draft.buy_sell_every_cycles),
      base_url: draft.base_url,
      fish_url_template: draft.fish_url_template,
      buy_url_template: draft.buy_url_template,
      sell_url_template: draft.sell_url_template,
    });
  };

  const invalidTotal = totalCasts < 1 || totalCasts > 25;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-4 sm:p-5 sm:space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">
            Multi-Location Cast Plan, Rate & Bait Config
          </h3>
          <p className="text-xs text-slate-400">
            Mix multiple locations in one concurrent batch (e.g. 3× Vast Ocean + 1× Farm Pond).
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
            Quick Add Location to Batch (Click to Add / +1 Cast)
          </label>
          <span
            className={`text-xs font-semibold ${
              invalidTotal ? "text-rose-400" : "text-sky-300"
            }`}
          >
            Total Batch: {totalCasts} / 25 casts
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {locations.map((loc) => (
            <button
              key={loc.key}
              type="button"
              disabled={totalCasts >= 25}
              onClick={() => addLocationSlot(loc)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-sky-500/20 hover:text-sky-200 hover:ring-sky-500/40 disabled:opacity-40 cursor-pointer sm:min-h-0"
            >
              <Plus className="h-3 w-3 text-sky-400" />
              {loc.name}
            </button>
          ))}
          <button
            type="button"
            disabled={totalCasts >= 25}
            onClick={() => addLocationSlot()}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-40 cursor-pointer sm:min-h-0"
          >
            <Plus className="h-3 w-3" />
            Custom Spot
          </button>
        </div>
      </div>

      {/* Location Slots List */}
      <div className="space-y-3">
        {slots.map((slot, idx) => (
          <div
            key={`${slot.location_key}-${idx}`}
            className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 space-y-3"
          >
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <span className="rounded-lg bg-sky-500/15 px-2 py-1 text-[11px] font-bold text-sky-300">
                  #{idx + 1}
                </span>
                <select
                  value={slot.location_key}
                  onChange={(e) => changeSlotPreset(idx, e.target.value)}
                  className="min-h-[40px] w-full min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:w-auto sm:text-xs"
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
                  placeholder="Label"
                  className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:min-w-[140px] sm:text-xs"
                />
              </div>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <div className="flex items-center gap-2">
                  <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-900">
                    <button
                      type="button"
                      disabled={slot.casts <= 1}
                      onClick={() =>
                        updateSlot(idx, { casts: Math.max(1, slot.casts - 1) })
                      }
                      aria-label="Decrease casts"
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center px-2.5 py-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0 sm:px-2"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={25}
                      value={slot.casts}
                      onChange={(e) =>
                        updateSlot(idx, { casts: Math.max(1, Number(e.target.value)) })
                      }
                      className="w-12 bg-transparent text-center text-base font-semibold text-white focus:outline-none sm:text-xs"
                    />
                    <button
                      type="button"
                      disabled={totalCasts >= 25}
                      onClick={() => updateSlot(idx, { casts: slot.casts + 1 })}
                      aria-label="Increase casts"
                      className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center px-2.5 py-1.5 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0 sm:px-2"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400">casts</span>
                </div>

                <button
                  type="button"
                  disabled={slots.length <= 1}
                  onClick={() => removeSlot(idx)}
                  title="Remove slot"
                  aria-label="Remove slot"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3 md:grid-cols-5">
              <div>
                <label className="mb-0.5 block text-[11px] text-slate-400">id</label>
                <input
                  type="number"
                  min={1}
                  value={slot.location_id}
                  onChange={(e) =>
                    updateSlot(idx, { location_id: Number(e.target.value) })
                  }
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:px-2 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[11px] text-slate-400">r</label>
                <input
                  type="number"
                  value={slot.r_param}
                  onChange={(e) => updateSlot(idx, { r_param: Number(e.target.value) })}
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:px-2 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[11px] text-slate-400">bamt</label>
                <input
                  type="number"
                  min={1}
                  value={slot.bamt}
                  onChange={(e) => updateSlot(idx, { bamt: Number(e.target.value) })}
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:px-2 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[11px] text-slate-400">p</label>
                <input
                  type="number"
                  value={slot.p_param}
                  onChange={(e) => updateSlot(idx, { p_param: Number(e.target.value) })}
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:px-2 sm:text-xs"
                />
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="mb-0.5 block text-[11px] text-slate-400">q</label>
                <input
                  type="number"
                  value={slot.q_param}
                  onChange={(e) => updateSlot(idx, { q_param: Number(e.target.value) })}
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:px-2 sm:text-xs"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Batch Delay Window */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 space-y-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
            Batch Interval · {totalCasts} casts/batch → ~{estimatedRate} casts/sec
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
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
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
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
        </div>
      </div>

      {/* Bait & Sell Settings */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Buy/Sell Every N Batches (0 = off)
          </label>
          <input
            type="number"
            min={0}
            value={draft.buy_sell_every_cycles}
            onChange={(e) =>
              setDraft({ ...draft, buy_sell_every_cycles: Number(e.target.value) })
            }
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="text-xs font-medium text-slate-300">Bait Item ID & Qty</label>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.auto_buy_bait}
                onChange={(e) => setDraft({ ...draft, auto_buy_bait: e.target.checked })}
                className="h-4 w-4 accent-sky-500"
              />
              Auto-buy
            </label>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              disabled={!draft.auto_buy_bait}
              value={draft.buy_item_id}
              onChange={(e) => setDraft({ ...draft, buy_item_id: Number(e.target.value) })}
              className="min-h-[42px] w-1/2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
            <input
              type="number"
              min={1}
              disabled={!draft.auto_buy_bait}
              value={draft.buy_qty}
              onChange={(e) => setDraft({ ...draft, buy_qty: Number(e.target.value) })}
              className="min-h-[42px] w-1/2 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <label className="text-xs font-medium text-slate-300">Sell Mode</label>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.auto_sell}
                onChange={(e) => setDraft({ ...draft, auto_sell: e.target.checked })}
                className="h-4 w-4 accent-sky-500"
              />
              Auto-sell
            </label>
          </div>
          <select
            disabled={!draft.auto_sell}
            value={draft.sell_mode}
            onChange={(e) =>
              setDraft({
                ...draft,
                sell_mode: e.target.value as FishConfig["sell_mode"],
              })
            }
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
          >
            <option value="all_fish">Sell All Fish (sellalluserfish)</option>
            <option value="all_items">Sell All Items (sellalluseritems)</option>
            <option value="item">Sell Specific Item ID (sellitem)</option>
          </select>
        </div>

        {draft.sell_mode === "item" && (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Sell Item ID
              </label>
              <input
                type="number"
                min={1}
                value={draft.sell_item_id}
                onChange={(e) => setDraft({ ...draft, sell_item_id: Number(e.target.value) })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Sell Qty</label>
              <input
                type="number"
                min={1}
                value={draft.sell_qty}
                onChange={(e) => setDraft({ ...draft, sell_qty: Number(e.target.value) })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
            </div>
          </>
        )}
      </div>

      {/* Advanced Endpoint Templates */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer sm:min-h-0"
        >
          <span className="flex items-center gap-2">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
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
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-slate-300">Base URL</label>
                <input
                  type="text"
                  value={draft.base_url}
                  onChange={(e) => setDraft({ ...draft, base_url: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Default Fish URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=fishcaught&id={location_id}&r={r_param}&bamt={bamt}&p={p_param}&q={q_param}"
                  value={draft.fish_url_template}
                  onChange={(e) => setDraft({ ...draft, fish_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Buy Bait URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=buyitem&id={buy_item_id}&qty={buy_qty}"
                  value={draft.buy_url_template}
                  onChange={(e) => setDraft({ ...draft, buy_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Sell URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=sellalluserfish"
                  value={draft.sell_url_template}
                  onChange={(e) => setDraft({ ...draft, sell_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
            </div>

            <div className="rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-300 space-y-1 break-all">
              {previewUrls.slots.map((s, idx) => (
                <div key={`${s.name}-${idx}`}>
                  <span className="text-sky-400">
                    FISH ({s.casts}× {s.name}):
                  </span>{" "}
                  {s.url}
                </div>
              ))}
              <div>
                <span className="text-amber-400">BUY:</span> {previewUrls.buy}
              </div>
              <div>
                <span className="text-violet-400">SELL:</span> {previewUrls.sell}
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
                cast_plan: ensureSlots(config),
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
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 cursor-pointer sm:min-h-0 sm:w-auto"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save Fishing Config"}
        </button>
      </div>
    </form>
  );
}
