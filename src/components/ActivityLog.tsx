import { Terminal } from "lucide-react";
import type { LogEntry } from "../types";

interface ActivityLogProps {
  logs: LogEntry[];
  title?: string;
}

const LEVEL_STYLES: Record<LogEntry["level"], string> = {
  info: "text-emerald-300 bg-emerald-500/10 border-emerald-500/20",
  warn: "text-amber-300 bg-amber-500/10 border-amber-500/20",
  error: "text-rose-300 bg-rose-500/10 border-rose-500/20",
};

export function ActivityLog({ logs, title = "Live Worker Activity" }: ActivityLogProps) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-xl sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 shrink-0 text-emerald-400" />
          <h3 className="text-sm font-semibold text-white sm:text-base">{title}</h3>
        </div>
        <span className="text-[11px] text-slate-400 sm:text-xs">
          In-memory SSE stream (0 DB ops)
        </span>
      </div>

      <div className="max-h-80 space-y-2 overflow-y-auto pr-1 sm:max-h-96">
        {logs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
            Waiting for worker events...
          </div>
        ) : (
          logs.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-wrap items-start gap-x-2 gap-y-1 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs"
            >
              <span className="shrink-0 font-mono text-[11px] text-slate-500">
                {new Date(entry.timestamp).toLocaleTimeString()}
              </span>
              <span
                className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                  LEVEL_STYLES[entry.level]
                }`}
              >
                {entry.action}
              </span>
              {entry.status !== null && (
                <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                  {entry.status}
                </span>
              )}
              <span className="min-w-0 w-full break-words text-slate-200 sm:w-auto sm:flex-1">
                {entry.message}
              </span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
