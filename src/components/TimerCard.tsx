import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Clock,
  DollarSign,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sprout,
  Wheat,
} from "lucide-react";
import type { PlantAction, PlantConfig, PlantState } from "../types";

interface TimerCardProps {
  config: PlantConfig;
  state: PlantState;
  serverClockOffsetMs: number;
  busyAction: PlantAction | null;
  onAction: (action: PlantAction) => void;
}

function formatDuration(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(rem)}`;
  }
  return `${pad(mins)}:${pad(rem)}`;
}

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const PHASE_STYLES: Record<PlantState["phase"], string> = {
  growing: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  buying: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  planting: "bg-lime-500/15 text-lime-300 border-lime-500/30",
  harvesting: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  selling: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  sacrificing: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
  maintenance: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  paused: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  idle: "bg-slate-700/40 text-slate-300 border-slate-600/40",
  error: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export function TimerCard({
  config,
  state,
  serverClockOffsetMs,
  busyAction,
  onAction,
}: TimerCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!state.harvest_at) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.harvest_at]);

  const harvestMs = state.harvest_at ? new Date(state.harvest_at).getTime() : null;
  const plantedMs = state.planted_at ? new Date(state.planted_at).getTime() : null;

  const adjustedNowMs = nowMs + serverClockOffsetMs;
  const remainingSec =
    harvestMs !== null ? Math.max(0, (harvestMs - adjustedNowMs) / 1000) : 0;

  let progressPct = 0;
  if (harvestMs !== null && plantedMs !== null && harvestMs > plantedMs) {
    const total = harvestMs - plantedMs;
    const elapsed = Math.min(total, Math.max(0, adjustedNowMs - plantedMs));
    progressPct = Math.round((elapsed / total) * 100);
  }

  const sellTarget = state.sell_every_cycles > 0 ? state.sell_every_cycles : null;
  const activeAutoAction = config.auto_action ?? state.auto_action ?? "sell";

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Sprout className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-white sm:text-lg">
                {config.crop_name || "Custom Crop"}
              </h2>
              <p className="text-xs text-slate-400">
                Farm #{config.farm_id} · Seed ID #{config.buy_item_id} × {config.buy_qty}
              </p>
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

      {/* Countdown & Progress */}
      <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 sm:mt-5 sm:p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400 sm:text-xs">
              <Clock className="h-3.5 w-3.5 text-emerald-400" />
              Time Left To Harvest
            </div>
            <div className="mt-1 font-mono text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
              {state.harvest_at ? formatDuration(remainingSec) : "--:--"}
            </div>
          </div>

          <div className="space-y-1 text-left text-xs text-slate-400 sm:text-right">
            <div>
              Planted: <span className="text-slate-200">{formatTime(state.planted_at)}</span>
            </div>
            <div>
              Harvest: <span className="text-emerald-300">{formatTime(state.harvest_at)}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px] sm:text-xs">
          <div className="min-w-0 rounded-lg bg-slate-900/90 px-1.5 py-2 sm:px-2">
            <div className="truncate text-slate-400">
              {activeAutoAction === "sacrifice" ? "Sacrifice Progress" : "Sell Progress"}
            </div>
            <div className="mt-0.5 font-semibold text-white">
              {sellTarget ? `${state.cycle_count} / ${sellTarget}` : `${state.cycle_count} (Off)`}
            </div>
          </div>
          <div className="min-w-0 rounded-lg bg-slate-900/90 px-1.5 py-2 sm:px-2">
            <div className="truncate text-slate-400">Total Harvests</div>
            <div className="mt-0.5 font-semibold text-white">{state.total_cycles}</div>
          </div>
          <div className="min-w-0 rounded-lg bg-slate-900/90 px-1.5 py-2 sm:px-2">
            <div className="truncate text-slate-400">Grow Time</div>
            <div className="mt-0.5 font-semibold text-white">{state.wait_seconds}s</div>
          </div>
        </div>
      </div>

      {state.last_error && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div className="min-w-0 break-words">{state.last_error}</div>
        </div>
      )}

      {/* Quick Action Buttons */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {state.enabled ? (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction("pause")}
            className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/30 hover:bg-amber-500/25 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-0"
          >
            <Pause className="h-3.5 w-3.5" />
            Pause Worker
          </button>
        ) : (
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => onAction("start")}
            className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-0"
          >
            <Play className="h-3.5 w-3.5" />
            Resume Worker
          </button>
        )}

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("harvest_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <Wheat className="h-3.5 w-3.5 text-amber-400" />
          Harvest Now
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("sell_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <DollarSign className="h-3.5 w-3.5 text-violet-400" />
          Sell Now
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("sacrifice_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <Flame className="h-3.5 w-3.5 text-fuchsia-400" />
          Sacrifice Now
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("buy_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <ShoppingBag className="h-3.5 w-3.5 text-sky-400" />
          Buy Seeds
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("plant_now")}
          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 ring-1 ring-slate-700 hover:bg-slate-700 disabled:opacity-50 cursor-pointer sm:min-h-0"
        >
          <Sprout className="h-3.5 w-3.5 text-lime-400" />
          Plant All
        </button>

        <button
          type="button"
          disabled={busyAction !== null}
          onClick={() => onAction("reset_timer")}
          className="col-span-2 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-slate-800 px-3 py-2 text-xs font-medium text-slate-300 ring-1 ring-slate-700 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-50 cursor-pointer sm:col-span-1 sm:min-h-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Timer
        </button>
      </div>
    </section>
  );
}
