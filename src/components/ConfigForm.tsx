import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Link2, Lock, RefreshCw, Save } from "lucide-react";
import type { CropPreset, PlantConfig } from "../types";

interface ConfigFormProps {
  config: PlantConfig;
  saving: boolean;
  syncingStore?: boolean;
  onSave: (payload: Partial<PlantConfig> & { recalculate_timer?: boolean }) => Promise<void>;
  onSyncStore?: () => Promise<void>;
}

function formatFriendlySeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

function normalizePlantConfig(cfg: PlantConfig): PlantConfig {
  return {
    ...cfg,
    auto_action: cfg.auto_action ?? "sell",
    sacrifice_item: cfg.sacrifice_item ?? "",
    sacrifice_qty: cfg.sacrifice_qty ?? cfg.sell_qty,
    sacrifice_special: cfg.sacrifice_special ?? 0,
    sacrifice_url_template: cfg.sacrifice_url_template ?? "",
  };
}

export function ConfigForm({
  config,
  saving,
  syncingStore = false,
  onSave,
  onSyncStore,
}: ConfigFormProps) {
  const normalizedConfig = useMemo(() => normalizePlantConfig(config), [config]);
  const [draft, setDraft] = useState<PlantConfig>(normalizedConfig);
  const [recalcTimer, setRecalcTimer] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    setDraft(normalizedConfig);
  }, [normalizedConfig]);

  const presets: CropPreset[] = config.presets || [];
  const selectedPreset = useMemo(
    () => presets.find((p) => p.key === draft.crop_key) || null,
    [presets, draft.crop_key]
  );

  const isDirty = useMemo(() => {
    const keys: (keyof PlantConfig)[] = [
      "crop_key",
      "crop_name",
      "farm_id",
      "buy_item_id",
      "buy_qty",
      "wait_seconds",
      "auto_action",
      "sell_mode",
      "sell_item_id",
      "sell_qty",
      "sell_every_cycles",
      "sacrifice_item",
      "sacrifice_qty",
      "sacrifice_special",
      "base_url",
      "buy_url_template",
      "plant_url_template",
      "harvest_url_template",
      "sell_url_template",
      "sacrifice_url_template",
    ];
    return keys.some((k) => draft[k] !== normalizedConfig[k]);
  }, [draft, normalizedConfig]);

  const previewUrls = useMemo(() => {
    const base = (draft.base_url || "https://farmrpg.com/worker.php").trim().replace(/\/+$/, "");
    const sacrificeItemRaw = (draft.sacrifice_item || "").trim() || (draft.crop_name || "").trim();
    const sacrificeItem = encodeURIComponent(sacrificeItemRaw);
    const cropName = encodeURIComponent((draft.crop_name || "").trim());
    const sacrificeQty = String(draft.sacrifice_qty ?? draft.sell_qty);
    const sacrificeSpecial = String(draft.sacrifice_special ?? 0);

    const replaceVars = (tpl: string, fallback: string) =>
      (tpl.trim() || fallback)
        .replaceAll("{base_url}", base)
        .replaceAll("{farm_id}", draft.farm_id)
        .replaceAll("{buy_item_id}", String(draft.buy_item_id))
        .replaceAll("{buy_qty}", String(draft.buy_qty))
        .replaceAll("{sell_item_id}", String(draft.sell_item_id))
        .replaceAll("{sell_qty}", String(draft.sell_qty))
        .replaceAll("{wait_seconds}", String(draft.wait_seconds))
        .replaceAll("{crop_name}", cropName)
        .replaceAll("{sacrifice_item}", sacrificeItem)
        .replaceAll("{sacrifice_qty}", sacrificeQty)
        .replaceAll("{sacrifice_special}", sacrificeSpecial)
        .replaceAll("{item}", sacrificeItem)
        .replaceAll("{amt}", sacrificeQty)
        .replaceAll("{special}", sacrificeSpecial);

    return {
      buy: replaceVars(draft.buy_url_template, "{base_url}?go=buyitem&id={buy_item_id}&qty={buy_qty}"),
      plant: replaceVars(draft.plant_url_template, "{base_url}?id={farm_id}&go=plantall"),
      harvest: replaceVars(draft.harvest_url_template, "{base_url}?id={farm_id}&go=harvestall"),
      sell: replaceVars(
        draft.sell_url_template,
        draft.sell_mode === "all_crops"
          ? "{base_url}?go=sellallusercrops"
          : "{base_url}?go=sellitem&id={sell_item_id}&qty={sell_qty}"
      ),
      sacrifice: replaceVars(
        draft.sacrifice_url_template,
        "{base_url}?go=sacrificeitem&item={sacrifice_item}&amt={sacrifice_qty}&special={sacrifice_special}"
      ),
    };
  }, [draft]);

  const selectPreset = (preset: CropPreset) => {
    const resolvedCropId = preset.crop_id ?? preset.sell_item_id;
    setDraft((prev) => ({
      ...prev,
      crop_key: preset.key,
      crop_name: preset.name,
      buy_item_id: preset.seed_id ?? preset.buy_item_id,
      wait_seconds: preset.wait_seconds,
      ...(prev.sacrifice_item === "" || prev.sacrifice_item === prev.crop_name
        ? { sacrifice_item: preset.name }
        : {}),
      ...(resolvedCropId != null
        ? { sell_item_id: resolvedCropId }
        : { sell_mode: "all_crops" }),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      crop_key: draft.crop_key,
      crop_name: draft.crop_name,
      farm_id: draft.farm_id,
      buy_item_id: Number(draft.buy_item_id),
      buy_qty: Number(draft.buy_qty),
      wait_seconds: Number(draft.wait_seconds),
      auto_action: draft.auto_action,
      sell_mode: draft.sell_mode,
      sell_item_id: Number(draft.sell_item_id),
      sell_qty: Number(draft.sell_qty),
      sell_every_cycles: Number(draft.sell_every_cycles),
      sacrifice_item: draft.sacrifice_item,
      sacrifice_qty: Number(draft.sacrifice_qty),
      sacrifice_special: Number(draft.sacrifice_special),
      base_url: draft.base_url,
      buy_url_template: draft.buy_url_template,
      plant_url_template: draft.plant_url_template,
      harvest_url_template: draft.harvest_url_template,
      sell_url_template: draft.sell_url_template,
      sacrifice_url_template: draft.sacrifice_url_template,
      recalculate_timer: recalcTimer,
    });
    setRecalcTimer(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-4 sm:p-5 sm:space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">Crop & API Configuration</h3>
          <p className="text-xs text-slate-400">
            Changes save to Postgres and apply live without restarting Render.
          </p>
        </div>
        {isDirty && (
          <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30">
            Unsaved changes
          </span>
        )}
      </div>

      {/* Presets */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Crop Catalog ({presets.length} saved in DB)
          </label>
          {onSyncStore && (
            <button
              type="button"
              disabled={syncingStore}
              onClick={onSyncStore}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
            >
              <RefreshCw className={`h-3 w-3 ${syncingStore ? "animate-spin" : ""}`} />
              {syncingStore ? "Syncing store.php..." : "Sync Store Seeds"}
            </button>
          )}
        </div>
        <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto pr-1 sm:max-h-none sm:overflow-visible sm:pr-0">
          {presets.map((preset) => {
            const active = draft.crop_key === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => selectPreset(preset)}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer sm:min-h-0 ${
                  active
                    ? "bg-emerald-500 text-slate-950 font-semibold"
                    : preset.locked
                      ? "bg-slate-900 text-slate-400 hover:bg-slate-800 ring-1 ring-slate-800"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700 ring-1 ring-slate-700"
                }`}
              >
                {preset.locked && <Lock className="h-3 w-3 opacity-75" />}
                <span>{preset.name}</span>
                <span className={active ? "text-slate-800" : "text-slate-400"}>
                  ({formatFriendlySeconds(preset.wait_seconds)})
                </span>
                {preset.locked && preset.unlock_level && (
                  <span
                    className={`rounded px-1 text-[10px] ${
                      active ? "bg-slate-900/20 text-slate-950" : "bg-slate-800 text-amber-300"
                    }`}
                  >
                    Lv.{preset.unlock_level}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setDraft((prev) => ({ ...prev, crop_key: "custom" }))}
            className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer sm:min-h-0 ${
              draft.crop_key === "custom"
                ? "bg-emerald-500 text-slate-950 font-semibold"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700 ring-1 ring-slate-700"
            }`}
          >
            Custom
          </button>
        </div>

        {selectedPreset && (
          <div className="mt-2.5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-[11px] text-slate-300">
            <span>
              Seed ID: <strong className="text-emerald-300">#{selectedPreset.seed_id ?? selectedPreset.buy_item_id}</strong>
            </span>
            <span>
              Crop ID:{" "}
              <strong className={selectedPreset.crop_id != null ? "text-sky-300" : "text-amber-300"}>
                {selectedPreset.crop_id != null
                  ? `#${selectedPreset.crop_id}`
                  : "Unknown (use Sell All Crops)"}
              </strong>
            </span>
            {selectedPreset.base_wait_seconds != null && (
              <span>
                Base Grow: <strong className="text-slate-200">{formatFriendlySeconds(selectedPreset.base_wait_seconds)}</strong>
              </span>
            )}
            {selectedPreset.price_silver != null && selectedPreset.price_silver > 0 && (
              <span>
                Seed Cost: <strong className="text-amber-300">{selectedPreset.price_silver.toLocaleString()} Silver</strong>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Main Fields */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Crop Name</label>
          <input
            type="text"
            value={draft.crop_name}
            onChange={(e) => setDraft({ ...draft, crop_name: e.target.value })}
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">Farm ID</label>
          <input
            type="text"
            value={draft.farm_id}
            onChange={(e) => setDraft({ ...draft, farm_id: e.target.value })}
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Grow Time (seconds){" "}
            <span className="text-emerald-400">({formatFriendlySeconds(draft.wait_seconds)})</span>
          </label>
          <input
            type="number"
            min={1}
            value={draft.wait_seconds}
            onChange={(e) => setDraft({ ...draft, wait_seconds: Number(e.target.value) })}
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Seed / Buy Item ID
          </label>
          <input
            type="number"
            min={1}
            value={draft.buy_item_id}
            onChange={(e) => setDraft({ ...draft, buy_item_id: Number(e.target.value) })}
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Buy Qty (Plots)
          </label>
          <input
            type="number"
            min={1}
            value={draft.buy_qty}
            onChange={(e) => setDraft({ ...draft, buy_qty: Number(e.target.value) })}
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Auto-Action Every N Cycles (0 = off)
          </label>
          <input
            type="number"
            min={0}
            value={draft.sell_every_cycles}
            onChange={(e) => setDraft({ ...draft, sell_every_cycles: Number(e.target.value) })}
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>

        <div className="sm:col-span-2 lg:col-span-3">
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Auto-Action When Cycle Hits N (Default: Sell)
          </label>
          <div className="grid grid-cols-2 gap-2 sm:inline-flex">
            <button
              type="button"
              onClick={() => setDraft({ ...draft, auto_action: "sell" })}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer sm:min-h-0 ${
                draft.auto_action === "sell"
                  ? "bg-violet-500 text-slate-950"
                  : "bg-slate-950 text-slate-300 ring-1 ring-slate-700 hover:bg-slate-800"
              }`}
            >
              Sell Crops (Default)
            </button>
            <button
              type="button"
              onClick={() => setDraft({ ...draft, auto_action: "sacrifice" })}
              className={`min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer sm:min-h-0 ${
                draft.auto_action === "sacrifice"
                  ? "bg-fuchsia-500 text-slate-950"
                  : "bg-slate-950 text-slate-300 ring-1 ring-slate-700 hover:bg-slate-800"
              }`}
            >
              Sacrifice Item
            </button>
          </div>
        </div>

        {draft.auto_action === "sell" ? (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Sell Mode</label>
              <select
                value={draft.sell_mode}
                onChange={(e) =>
                  setDraft({ ...draft, sell_mode: e.target.value as "item" | "all_crops" })
                }
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
              >
                <option value="item">Sell Specific Crop ID (sellitem)</option>
                <option value="all_crops">Sell All User Crops (sellallusercrops)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Sell Item ID
              </label>
              <input
                type="number"
                min={1}
                disabled={draft.sell_mode === "all_crops"}
                value={draft.sell_item_id}
                onChange={(e) => setDraft({ ...draft, sell_item_id: Number(e.target.value) })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Sell Qty</label>
              <input
                type="number"
                min={1}
                disabled={draft.sell_mode === "all_crops"}
                value={draft.sell_qty}
                onChange={(e) => setDraft({ ...draft, sell_qty: Number(e.target.value) })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white disabled:opacity-40 focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Sacrifice Item Name
              </label>
              <input
                type="text"
                placeholder={`Auto (${draft.crop_name || "Crop Name"})`}
                value={draft.sacrifice_item}
                onChange={(e) => setDraft({ ...draft, sacrifice_item: e.target.value })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-fuchsia-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Sacrifice Qty (amt)
              </label>
              <input
                type="number"
                min={1}
                value={draft.sacrifice_qty}
                onChange={(e) => setDraft({ ...draft, sacrifice_qty: Number(e.target.value) })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-fuchsia-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Special Flag (special)
              </label>
              <input
                type="number"
                min={0}
                value={draft.sacrifice_special}
                onChange={(e) => setDraft({ ...draft, sacrifice_special: Number(e.target.value) })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-fuchsia-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Sacrifice API URL / Template{" "}
                <span className="text-slate-400">(optional — leave blank for any crop default)</span>
              </label>
              <input
                type="text"
                placeholder="{base_url}?go=sacrificeitem&item={sacrifice_item}&amt={sacrifice_qty}&special={sacrifice_special}"
                value={draft.sacrifice_url_template}
                onChange={(e) => setDraft({ ...draft, sacrifice_url_template: e.target.value })}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-fuchsia-500 focus:outline-none sm:min-h-0 sm:text-sm"
              />
              <p className="mt-1.5 break-all font-mono text-[11px] text-fuchsia-300">
                Resolved: {previewUrls.sacrifice}
              </p>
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
            <Link2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            API Endpoint Overrides & Live URL Preview
          </span>
          {showAdvanced ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
        </button>

        {showAdvanced && (
          <div className="border-t border-slate-800 p-4 space-y-3 text-xs">
            <p className="text-slate-400">
              Leave templates empty to use standard Farm RPG endpoints. Supported placeholders:{" "}
              <code className="break-words text-emerald-300">
                {"{base_url} {farm_id} {buy_item_id} {buy_qty} {sell_item_id} {sell_qty} {sacrifice_item} {sacrifice_qty} {sacrifice_special}"}
              </code>
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-slate-300">Base URL</label>
                <input
                  type="text"
                  value={draft.base_url}
                  onChange={(e) => setDraft({ ...draft, base_url: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Buy URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=buyitem&id={buy_item_id}&qty={buy_qty}"
                  value={draft.buy_url_template}
                  onChange={(e) => setDraft({ ...draft, buy_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Plant URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?id={farm_id}&go=plantall"
                  value={draft.plant_url_template}
                  onChange={(e) => setDraft({ ...draft, plant_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Harvest URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?id={farm_id}&go=harvestall"
                  value={draft.harvest_url_template}
                  onChange={(e) => setDraft({ ...draft, harvest_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Sell URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=sellitem&id={sell_item_id}&qty={sell_qty}"
                  value={draft.sell_url_template}
                  onChange={(e) => setDraft({ ...draft, sell_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-slate-300">Sacrifice URL Template</label>
                <input
                  type="text"
                  placeholder="{base_url}?go=sacrificeitem&item={sacrifice_item}&amt={sacrifice_qty}&special={sacrifice_special}"
                  value={draft.sacrifice_url_template}
                  onChange={(e) => setDraft({ ...draft, sacrifice_url_template: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-fuchsia-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
            </div>

            <div className="rounded-lg bg-slate-900 p-3 font-mono text-[11px] text-slate-300 space-y-1 break-all">
              <div>
                <span className="text-sky-400">BUY:</span> {previewUrls.buy}
              </div>
              <div>
                <span className="text-lime-400">PLANT:</span> {previewUrls.plant}
              </div>
              <div>
                <span className="text-amber-400">HARVEST:</span> {previewUrls.harvest}
              </div>
              <div>
                <span className="text-violet-400">
                  SELL{draft.auto_action === "sell" ? " (ACTIVE)" : ""}:
                </span>{" "}
                {previewUrls.sell}
              </div>
              <div>
                <span className="text-fuchsia-400">
                  SACRIFICE{draft.auto_action === "sacrifice" ? " (ACTIVE)" : ""}:
                </span>{" "}
                {previewUrls.sacrifice}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Save Row */}
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer sm:items-center">
          <input
            type="checkbox"
            checked={recalcTimer}
            onChange={(e) => setRecalcTimer(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-700 bg-slate-950 accent-emerald-500 sm:mt-0"
          />
          <span>Recalculate currently running grow timer using new wait time</span>
        </label>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
          {isDirty && (
            <button
              type="button"
              onClick={() => setDraft(normalizedConfig)}
              className="min-h-[42px] w-full rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer sm:min-h-0 sm:w-auto"
            >
              Discard
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer sm:min-h-0 sm:w-auto"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Saving..." : "Save Configuration"}
          </button>
        </div>
      </div>
    </form>
  );
}
