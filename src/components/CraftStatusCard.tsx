import { useMemo } from "react";
import {
  AlertTriangle,
  Boxes,
  Hammer,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Zap,
} from "lucide-react";
import type { CraftAction, CraftConfig, CraftState } from "../types";

interface CraftStatusCardProps {
  config: CraftConfig;
  state: CraftState;
  busyAction: CraftAction | null;
  onAction: (action: CraftAction) => void;
}

const PHASE_STYLES: Record<CraftState["phase"], string> = {
  scanning: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  buying: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  crafting: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  selling: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  waiting: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  maintenance: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  paused: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  idle: "bg-slate-700/40 text-slate-300 border-slate-600/40",
  error: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export function CraftStatusCard({
  config,
  state,
  busyAction,
  onAction,
}: CraftStatusCardProps) {
  const enabledRecipes = config.recipes.filter((r) => r.enabled);

  const ownedMap = useMemo(() => {
    const map = new Map<number, number>();
    for (const item of state.inventory_items || []) {
      map.set(item.item_id, item.qty);
    }
    return map;
  }, [state.inventory_items]);

  const readiness = useMemo(() => {
    if (!state.inventory_synced_at) return [];
    return enabledRecipes.map((r) => {
      const nonBuyable = r.ingredients.filter((ing) => !ing.auto_buy);
      const fromMats =
        nonBuyable.length > 0
          ? Math.min(
              ...nonBuyable.map((ing) => {
                const have = ownedMap.get(ing.item_id) || 0;
                return Math.floor(Math.max(0, have - r.keep_reserve) / ing.qty);
              })
            )
          : r.max_per_cycle || 1;
      const ownedOut = ownedMap.get(r.item_id) || 0;
      const cap =
        r.stop_at_owned > 0 && state.inventory_cap
          ? Math.min(r.stop_at_owned, state.inventory_cap)
          : r.stop_at_owned > 0
            ? r.stop_at_owned
            : state.inventory_cap;
      const room = cap && !r.auto_sell ? Math.max(0, cap - ownedOut) : fromMats;
      const craftable = Math.max(
        0,
        r.max_per_cycle > 0 ? Math.min(fromMats, room, r.max_per_cycle) : Math.min(fromMats, room)
      );
      return { name: r.name, item_id: r.item_id, craftable, ownedOut };
    });
  }, [enabledRecipes, ownedMap, state.inventory_cap, state.inventory_synced_at]);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Hammer className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white sm:text-lg">
              Crafting Queue ({enabledRecipes.length} active recipe
              {enabledRecipes.length === 1 ? "" : "s"})
            </h2>
            <p className="text-xs text-slate-400">
              {config.check_inventory
                ? `Inventory-aware every ${config.interval_seconds}s`
                : `Blind craft every ${config.interval_seconds}s`}
              {state.inventory_cap ? ` · Cap ${state.inventory_cap}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider sm:px-3 sm:text-xs ${
              PHASE_STYLES[state.phase]
            }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {state.phase}
          </span>
          {state.last_status !== null && (
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 sm:text-xs">
              HTTP {state.last_status}
            </span>
          )}
        </div>
      </div>

      {/* Metrics */}
      <div className="mt-4 grid grid-cols-2 gap-2.5 text-center text-xs sm:mt-5 sm:grid-cols-4 sm:gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 sm:py-3">
          <div className="text-[11px] text-slate-400 sm:text-xs">Total Crafted</div>
          <div className="mt-1 font-mono text-lg font-bold text-white sm:text-xl">
            {state.total_crafted.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 sm:py-3">
          <div className="text-[11px] text-slate-400 sm:text-xs">Craft Cycles</div>
          <div className="mt-1 font-mono text-lg font-bold text-white sm:text-xl">
            {state.total_cycles.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 sm:py-3">
          <div className="text-[11px] text-slate-400 sm:text-xs">Inventory Cap</div>
          <div className="mt-1 font-mono text-lg font-bold text-amber-300 sm:text-xl">
            {state.inventory_cap ?? "—"}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 sm:py-3">
          <div className="text-[11px] text-slate-400 sm:text-xs">Tracked Items</div>
          <div className="mt-1 font-mono text-lg font-bold text-white sm:text-xl">
            {state.inventory_items?.length || 0}
          </div>
        </div>
      </div>

      {/* Material Readiness Pills */}
      {readiness.length > 0 && (
        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Boxes className="h-3.5 w-3.5 text-amber-400" />
            Ready to Craft (from last inventory sync)
          </div>
          <div className="flex flex-wrap gap-2">
            {readiness.map((r) => (
              <span
                key={r.item_id}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium ring-1 ${
                  r.craftable > 0
                    ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                    : "bg-slate-900 text-slate-400 ring-slate-800"
                }`}
              >
                {r.name}: <strong>{r.craftable}</strong> ready (own {r.ownedOut})
              </span>
            ))}
          </div>
        </div>
      )}

      {state.last_error && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="min-w-0 break-words">{state.last_error}</div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {state.enabled ? (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction("pause")}
            className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/30 hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-0"
          >
            <Pause className="h-3.5 w-3.5" />
            Pause Crafting
          </button>
        ) : (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction("start")}
            className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-0"
          >
            <Play className="h-3.5 w-3.5" />
            Start Crafting
          </button>
        )}

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("craft_cycle_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          Run Cycle Now
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("sync_inventory")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <RefreshCw className="h-3.5 w-3.5 text-sky-400" />
          Sync Inventory
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("reset_stats")}
          className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 ring-1 ring-slate-700 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Counters
        </button>
      </div>
    </section>
  );
}
