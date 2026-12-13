import {
  AlertTriangle,
  DollarSign,
  Fish,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Zap,
} from "lucide-react";
import type { FishAction, FishConfig, FishState } from "../types";

interface FishStatusCardProps {
  config: FishConfig;
  state: FishState;
  busyAction: FishAction | null;
  onAction: (action: FishAction) => void;
}

const PHASE_STYLES: Record<FishState["phase"], string> = {
  fishing: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  buying: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  selling: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  maintenance: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  paused: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  idle: "bg-slate-700/40 text-slate-300 border-slate-600/40",
  error: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export function FishStatusCard({
  config,
  state,
  busyAction,
  onAction,
}: FishStatusCardProps) {
  const cycleTarget = state.buy_sell_every_cycles > 0 ? state.buy_sell_every_cycles : null;
  const cyclePct = cycleTarget
    ? Math.min(100, Math.round((state.cycle_count / cycleTarget) * 100))
    : 0;

  const activeSlots =
    state.active_slots && state.active_slots.length > 0
      ? state.active_slots
      : [{ name: config.location_name, casts: config.casts_per_cycle }];

  const titleText =
    activeSlots.length === 1
      ? activeSlots[0].name
      : `${activeSlots.length} Locations (${state.casts_per_cycle} casts/batch)`;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <Fish className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-white sm:text-lg">{titleText}</h2>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {activeSlots.map((slot, idx) => (
                <span
                  key={`${slot.name}-${idx}`}
                  className="rounded-md bg-slate-800/90 px-2 py-0.5 text-[11px] font-medium text-sky-300 ring-1 ring-slate-700"
                >
                  {slot.casts}× {slot.name}
                </span>
              ))}
            </div>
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

      {/* Live Metrics */}
      <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 sm:mt-5 sm:p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 sm:text-xs">
              <Gauge className="h-3.5 w-3.5 text-sky-400" />
              Throughput Rate
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
              ~{state.estimated_casts_per_sec}{" "}
              <span className="text-sm font-normal text-slate-400 sm:text-base">casts/sec</span>
            </div>
          </div>

          <div className="space-y-1 text-left text-xs text-slate-400 sm:text-right">
            <div>
              Batch Size:{" "}
              <span className="text-slate-200">{state.casts_per_cycle} concurrent</span>
            </div>
            <div>
              Delay Window:{" "}
              <span className="text-sky-300">
                {config.delay_min_ms}–{config.delay_max_ms} ms
              </span>
            </div>
          </div>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-300"
            style={{ width: `${cyclePct}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] sm:text-xs">
          <div className="min-w-0 rounded-lg bg-slate-900/90 px-1.5 py-2 sm:px-2">
            <div className="truncate text-slate-400">Buy/Sell Cycle</div>
            <div className="mt-0.5 font-semibold text-white">
              {cycleTarget ? `${state.cycle_count} / ${cycleTarget}` : `${state.cycle_count} (Off)`}
            </div>
          </div>
          <div className="min-w-0 rounded-lg bg-slate-900/90 px-1.5 py-2 sm:px-2">
            <div className="truncate text-slate-400">Total Batches</div>
            <div className="mt-0.5 font-semibold text-white">
              {state.total_cycles.toLocaleString()}
            </div>
          </div>
          <div className="min-w-0 rounded-lg bg-slate-900/90 px-1.5 py-2 sm:px-2">
            <div className="truncate text-slate-400">Total Casts</div>
            <div className="mt-0.5 font-semibold text-white">
              {state.total_casts.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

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
            Pause Fishing
          </button>
        ) : (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction("start")}
            className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-0"
          >
            <Play className="h-3.5 w-3.5" />
            Resume Fishing
          </button>
        )}

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("cast_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <Zap className="h-3.5 w-3.5 text-sky-400" />
          Cast Batch Now
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("buy_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-amber-400" />
          Buy Bait
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("sell_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <DollarSign className="h-3.5 w-3.5 text-violet-400" />
          Sell Fish
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("reset_stats")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 ring-1 ring-slate-700 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Counters
        </button>
      </div>
    </section>
  );
}
