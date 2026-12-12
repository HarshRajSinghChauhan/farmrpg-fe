import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Boxes,
  ChevronDown,
  ChevronRight,
  Hammer,
  Link2,
  Plus,
  Save,
  Search,
  Trash2,
} from "lucide-react";
import type { CraftConfig, CraftRecipe, InventoryItem } from "../types";

interface CraftConfigFormProps {
  config: CraftConfig;
  inventoryItems: InventoryItem[];
  saving: boolean;
  onSave: (payload: Partial<CraftConfig>) => Promise<void>;
  onCraftSingle: (itemId: number, qty: number, name: string) => void;
}

export function CraftConfigForm({
  config,
  inventoryItems,
  saving,
  onSave,
  onCraftSingle,
}: CraftConfigFormProps) {
  const [draft, setDraft] = useState<CraftConfig>(config);
  const [showInventory, setShowInventory] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [invSearch, setInvSearch] = useState("");

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const presets: CraftRecipe[] = config.presets || [];
  const recipes = draft.recipes;

  const isDirty = useMemo(() => {
    const scalarKeys: (keyof CraftConfig)[] = [
      "check_inventory",
      "interval_seconds",
      "hold_explore_during_craft",
      "sync_on_hour",
      "base_url",
      "inventory_url",
      "buy_url_template",
      "craft_url_template",
      "sell_url_template",
    ];
    if (scalarKeys.some((k) => draft[k] !== config[k])) return true;
    return JSON.stringify(draft.recipes) !== JSON.stringify(config.recipes);
  }, [draft, config]);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return inventoryItems;
    return inventoryItems.filter(
      (i) => i.name.toLowerCase().includes(q) || String(i.item_id).includes(q)
    );
  }, [inventoryItems, invSearch]);

  const updateRecipe = (idx: number, patch: Partial<CraftRecipe>) => {
    setDraft((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    }));
  };

  const moveRecipe = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= recipes.length) return;
    setDraft((prev) => {
      const next = [...prev.recipes];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, recipes: next };
    });
  };

  const addPreset = (preset: CraftRecipe) => {
    setDraft((prev) => ({
      ...prev,
      recipes: [
        ...prev.recipes,
        {
          ...preset,
          ingredients: preset.ingredients.map((ing) => ({ ...ing })),
        },
      ],
    }));
  };

  const addCustomRecipe = () => {
    setDraft((prev) => ({
      ...prev,
      recipes: [
        ...prev.recipes,
        {
          key: `custom_${Date.now()}`,
          name: "Custom Item",
          item_id: 1,
          enabled: true,
          ingredients: [{ item_id: 35, name: "Wood", qty: 1, auto_buy: false }],
          keep_reserve: 0,
          max_per_cycle: 0,
          stop_at_owned: 0,
          auto_sell: false,
          sell_keep: 0,
        },
      ],
    }));
  };

  const removeRecipe = (idx: number) => {
    setDraft((prev) => {
      if (prev.recipes.length <= 1) return prev;
      return { ...prev, recipes: prev.recipes.filter((_, i) => i !== idx) };
    });
  };

  const addIngredient = (rIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r, i) =>
        i === rIdx
          ? {
              ...r,
              ingredients: [
                ...r.ingredients,
                { item_id: 35, name: "Ingredient", qty: 1, auto_buy: false },
              ],
            }
          : r
      ),
    }));
  };

  const updateIngredient = (
    rIdx: number,
    iIdx: number,
    patch: Partial<{ item_id: number; name: string; qty: number; auto_buy: boolean }>
  ) => {
    setDraft((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r, i) =>
        i === rIdx
          ? {
              ...r,
              ingredients: r.ingredients.map((ing, j) =>
                j === iIdx ? { ...ing, ...patch } : ing
              ),
            }
          : r
      ),
    }));
  };

  const removeIngredient = (rIdx: number, iIdx: number) => {
    setDraft((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r, i) =>
        i === rIdx && r.ingredients.length > 1
          ? { ...r, ingredients: r.ingredients.filter((_, j) => j !== iIdx) }
          : r
      ),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave({
      check_inventory: draft.check_inventory,
      interval_seconds: Number(draft.interval_seconds),
      hold_explore_during_craft: draft.hold_explore_during_craft,
      sync_on_hour: draft.sync_on_hour,
      recipes: draft.recipes.map((r) => ({
        ...r,
        item_id: Number(r.item_id),
        keep_reserve: Number(r.keep_reserve),
        max_per_cycle: Number(r.max_per_cycle),
        stop_at_owned: Number(r.stop_at_owned),
        sell_keep: Number(r.sell_keep),
        ingredients: r.ingredients.map((ing) => ({
          item_id: Number(ing.item_id),
          name: ing.name,
          qty: Number(ing.qty),
          auto_buy: Boolean(ing.auto_buy),
        })),
      })),
      base_url: draft.base_url,
      inventory_url: draft.inventory_url,
      buy_url_template: draft.buy_url_template,
      craft_url_template: draft.craft_url_template,
      sell_url_template: draft.sell_url_template,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl space-y-4 sm:p-5 sm:space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-white">
            Crafting Queue & Dependency Rules
          </h3>
          <p className="text-xs text-slate-400">
            Recipes execute top-to-bottom. Crafted outputs immediately feed later recipes in the same cycle.
          </p>
        </div>
        {isDirty && (
          <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-medium text-amber-300 ring-1 ring-amber-500/30">
            Unsaved changes
          </span>
        )}
      </div>

      {/* Global Timing & Inventory Mode */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5 sm:grid-cols-2 sm:p-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Check & Craft Interval (seconds)
          </label>
          <input
            type="number"
            min={1}
            value={draft.interval_seconds}
            onChange={(e) =>
              setDraft({ ...draft, interval_seconds: Number(e.target.value) })
            }
            className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-sm"
          />
        </div>
        <div className="flex flex-col justify-center gap-2.5">
          <label className="inline-flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.check_inventory}
              onChange={(e) =>
                setDraft({ ...draft, check_inventory: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 shrink-0 accent-amber-500"
            />
            <span>
              <strong className="block text-white">
                Sync inventory.php before crafting (Recommended)
              </strong>
              <span className="text-slate-400">
                Calculates exact craftable qty and respects your inventory cap.
              </span>
            </span>
          </label>

          <label className="inline-flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.hold_explore_during_craft}
              onChange={(e) =>
                setDraft({ ...draft, hold_explore_during_craft: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 shrink-0 accent-amber-500"
            />
            <span>
              <strong className="block text-white">
                Hold Exploring while buying, crafting & selling
              </strong>
              <span className="text-slate-400">
                Pauses Exploration for the few seconds crafting/selling runs, then resumes automatically.
              </span>
            </span>
          </label>

          <label className="inline-flex items-start gap-2.5 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.sync_on_hour}
              onChange={(e) =>
                setDraft({ ...draft, sync_on_hour: e.target.checked })
              }
              className="mt-0.5 h-4 w-4 shrink-0 accent-amber-500"
            />
            <span>
              <strong className="block text-white">
                Wake right after :00 hourly Sawmill drop
              </strong>
              <span className="text-slate-400">
                Triggers at :00:03 every hour so Sawmill boards convert to Sturdy Shields immediately.
              </span>
            </span>
          </label>
        </div>
      </div>

      {/* Preset Buttons */}
      <div>
        <label className="mb-2 block text-xs font-medium uppercase tracking-wider text-slate-400">
          Add Recipe Preset to Queue
        </label>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => addPreset(p)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-amber-500/20 hover:text-amber-200 hover:ring-amber-500/40 cursor-pointer sm:min-h-0"
            >
              <Plus className="h-3 w-3 text-amber-400" />
              {p.name} (#{p.item_id})
            </button>
          ))}
          <button
            type="button"
            onClick={addCustomRecipe}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700 hover:bg-slate-700 cursor-pointer sm:min-h-0"
          >
            <Plus className="h-3 w-3" />
            Custom Recipe
          </button>
        </div>
      </div>

      {/* Recipe Cards */}
      <div className="space-y-3">
        {recipes.map((recipe, idx) => (
          <div
            key={`${recipe.key}-${idx}`}
            className={`rounded-xl border p-3.5 space-y-3 sm:p-4 ${
              recipe.enabled
                ? "border-slate-700/80 bg-slate-950/70"
                : "border-slate-800/60 bg-slate-950/30 opacity-75"
            }`}
          >
            {/* Header Row */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <input
                  type="checkbox"
                  checked={recipe.enabled}
                  onChange={(e) => updateRecipe(idx, { enabled: e.target.checked })}
                  className="h-4 w-4 shrink-0 accent-amber-500 cursor-pointer"
                />
                <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                  #{idx + 1}
                </span>
                <input
                  type="text"
                  value={recipe.name}
                  onChange={(e) => updateRecipe(idx, { name: e.target.value })}
                  placeholder="Output Item Name"
                  className="min-h-[40px] min-w-[130px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-base font-medium text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-400">ID</span>
                  <input
                    type="number"
                    min={1}
                    value={recipe.item_id}
                    onChange={(e) =>
                      updateRecipe(idx, { item_id: Number(e.target.value) })
                    }
                    className="min-h-[40px] w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:w-16 sm:text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-1.5 sm:gap-1">
                <button
                  type="button"
                  onClick={() => onCraftSingle(recipe.item_id, 1, recipe.name)}
                  title="Craft 1 right now"
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs text-amber-300 hover:bg-slate-700 cursor-pointer sm:min-h-0 sm:px-2 sm:text-[11px]"
                >
                  <Hammer className="h-3 w-3" />
                  1×
                </button>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveRecipe(idx, -1)}
                  aria-label="Move recipe up"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === recipes.length - 1}
                  onClick={() => moveRecipe(idx, 1)}
                  aria-label="Move recipe down"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={recipes.length <= 1}
                  onClick={() => removeRecipe(idx)}
                  aria-label="Remove recipe"
                  className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-30 cursor-pointer sm:min-h-0 sm:min-w-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Ingredients */}
            <div className="space-y-2 border-l-2 border-slate-800 pl-2.5 sm:pl-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Required Ingredients per 1 Output
                </span>
                <button
                  type="button"
                  onClick={() => addIngredient(idx)}
                  className="inline-flex min-h-[32px] items-center gap-1 text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer sm:min-h-0"
                >
                  <Plus className="h-3 w-3" />
                  Add Ingredient
                </button>
              </div>
              {recipe.ingredients.map((ing, iIdx) => (
                <div
                  key={iIdx}
                  className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-900/50 p-2 text-xs sm:bg-transparent sm:p-0"
                >
                  <span className="text-[11px] text-slate-400">ID</span>
                  <input
                    type="number"
                    min={1}
                    value={ing.item_id}
                    onChange={(e) =>
                      updateIngredient(idx, iIdx, { item_id: Number(e.target.value) })
                    }
                    className="min-h-[38px] w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:w-16 sm:text-xs"
                  />
                  <input
                    type="text"
                    value={ing.name}
                    onChange={(e) =>
                      updateIngredient(idx, iIdx, { name: e.target.value })
                    }
                    placeholder="Material Name"
                    className="order-first min-h-[38px] w-full min-w-0 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-base text-white focus:border-amber-500 focus:outline-none sm:order-none sm:min-h-0 sm:w-auto sm:flex-1 sm:px-2 sm:text-xs"
                  />
                  <span className="text-[11px] text-slate-400">× Qty</span>
                  <input
                    type="number"
                    min={1}
                    value={ing.qty}
                    onChange={(e) =>
                      updateIngredient(idx, iIdx, { qty: Number(e.target.value) })
                    }
                    className="min-h-[38px] w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:w-16 sm:text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-cyan-300 ring-1 ring-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(ing.auto_buy)}
                      onChange={(e) =>
                        updateIngredient(idx, iIdx, { auto_buy: e.target.checked })
                      }
                      className="accent-cyan-400"
                    />
                    Auto-buy
                  </label>
                  <button
                    type="button"
                    disabled={recipe.ingredients.length <= 1}
                    onClick={() => removeIngredient(idx, iIdx)}
                    aria-label="Remove ingredient"
                    className="ml-auto inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded p-1 text-slate-500 hover:text-rose-300 disabled:opacity-30 cursor-pointer sm:ml-0 sm:min-h-0 sm:min-w-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Caps & Auto-sell Guards */}
            <div className="grid grid-cols-2 gap-3 pt-1 text-xs sm:grid-cols-3 lg:grid-cols-5">
              <div>
                <label className="mb-0.5 block text-[11px] text-slate-400">
                  Keep Material Reserve
                </label>
                <input
                  type="number"
                  min={0}
                  value={recipe.keep_reserve}
                  onChange={(e) =>
                    updateRecipe(idx, { keep_reserve: Number(e.target.value) })
                  }
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[11px] text-slate-400">
                  Max / Cycle (0 = all)
                </label>
                <input
                  type="number"
                  min={0}
                  value={recipe.max_per_cycle}
                  onChange={(e) =>
                    updateRecipe(idx, { max_per_cycle: Number(e.target.value) })
                  }
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div>
                <label className="mb-0.5 block text-[11px] text-slate-400">
                  Stop at Owned (0 = cap)
                </label>
                <input
                  type="number"
                  min={0}
                  value={recipe.stop_at_owned}
                  onChange={(e) =>
                    updateRecipe(idx, { stop_at_owned: Number(e.target.value) })
                  }
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={recipe.auto_sell}
                    onChange={(e) =>
                      updateRecipe(idx, { auto_sell: e.target.checked })
                    }
                    className="h-4 w-4 accent-amber-500"
                  />
                  Auto-sell output
                </label>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="mb-0.5 block text-[11px] text-slate-400">
                  Sell Keep Qty
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!recipe.auto_sell}
                  value={recipe.sell_keep}
                  onChange={(e) =>
                    updateRecipe(idx, { sell_keep: Number(e.target.value) })
                  }
                  className="min-h-[38px] w-full rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-base text-white disabled:opacity-40 focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Inventory Snapshot & Item ID Lookup */}
      <div className="rounded-xl border border-slate-800 bg-slate-950/60">
        <button
          type="button"
          onClick={() => setShowInventory((v) => !v)}
          className="flex min-h-[44px] w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300 hover:text-white cursor-pointer sm:min-h-0"
        >
          <span className="flex items-center gap-2">
            <Boxes className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            Synced Inventory & Item ID Lookup ({inventoryItems.length} items)
          </span>
          {showInventory ? (
            <ChevronDown className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0" />
          )}
        </button>

        {showInventory && (
          <div className="border-t border-slate-800 p-4 space-y-3 text-xs">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-500 sm:top-2.5" />
              <input
                type="text"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Search item name or ID..."
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 pl-8 pr-3 py-2 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
              />
            </div>

            {filteredInventory.length === 0 ? (
              <p className="text-slate-500">
                No synced inventory items yet. Click "Sync Inventory" above.
              </p>
            ) : (
              <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredInventory.map((item) => (
                  <div
                    key={item.item_id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-2 sm:py-1.5"
                  >
                    <div className="min-w-0 truncate pr-2">
                      <div className="truncate font-medium text-slate-200">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        ID #{item.item_id}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono font-semibold text-amber-300">
                      {item.qty}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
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
            <Link2 className="h-3.5 w-3.5 shrink-0 text-amber-400" />
            API Endpoint Overrides
          </span>
          {showAdvanced ? (
            <ChevronDown className="h-4 w-4 shrink-0" />
          ) : (
            <ChevronRight className="h-4 w-4 shrink-0" />
          )}
        </button>

        {showAdvanced && (
          <div className="border-t border-slate-800 p-4 grid grid-cols-1 gap-3 md:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block text-slate-300">Base Worker URL</label>
              <input
                type="text"
                value={draft.base_url}
                onChange={(e) => setDraft({ ...draft, base_url: e.target.value })}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-300">Inventory URL</label>
              <input
                type="text"
                value={draft.inventory_url}
                onChange={(e) => setDraft({ ...draft, inventory_url: e.target.value })}
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-300">Buy URL Template</label>
              <input
                type="text"
                placeholder="{base_url}?go=buyitem&id={item_id}&qty={qty}"
                value={draft.buy_url_template}
                onChange={(e) =>
                  setDraft({ ...draft, buy_url_template: e.target.value })
                }
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-300">Craft URL Template</label>
              <input
                type="text"
                placeholder="{base_url}?go=craftitem&id={item_id}&qty={qty}"
                value={draft.craft_url_template}
                onChange={(e) =>
                  setDraft({ ...draft, craft_url_template: e.target.value })
                }
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-slate-300">Sell URL Template</label>
              <input
                type="text"
                placeholder="{base_url}?go=sellitem&id={item_id}&qty={qty}"
                value={draft.sell_url_template}
                onChange={(e) =>
                  setDraft({ ...draft, sell_url_template: e.target.value })
                }
                className="min-h-[40px] w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-base text-white focus:border-amber-500 focus:outline-none sm:min-h-0 sm:text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* Save Row */}
      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-end">
        {isDirty && (
          <button
            type="button"
            onClick={() => setDraft(config)}
            className="min-h-[42px] w-full rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer sm:min-h-0 sm:w-auto"
          >
            Discard
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer sm:min-h-0 sm:w-auto"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? "Saving..." : "Save Crafting Queue"}
        </button>
      </div>
    </form>
  );
}
