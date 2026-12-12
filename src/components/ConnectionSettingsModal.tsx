import { useEffect, useState } from "react";
import { KeyRound, Server, X } from "lucide-react";
import type { AppSettings } from "../types";

interface ConnectionSettingsModalProps {
  open: boolean;
  apiBase: string;
  secret: string;
  settings: AppSettings | null;
  onClose: () => void;
  onSaveConnection: (nextApiBase: string, nextSecret: string) => void;
  onSaveSession: (payload: { farmrpg_cookie?: string; user_agent?: string }) => Promise<void>;
}

export function ConnectionSettingsModal({
  open,
  apiBase,
  secret,
  settings,
  onClose,
  onSaveConnection,
  onSaveSession,
}: ConnectionSettingsModalProps) {
  const [urlInput, setUrlInput] = useState(apiBase);
  const [secretInput, setSecretInput] = useState(secret);
  const [cookieInput, setCookieInput] = useState("");
  const [uaInput, setUaInput] = useState(settings?.user_agent || "");
  const [savingSession, setSavingSession] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setUrlInput(apiBase);
    setSecretInput(secret);
    setUaInput(settings?.user_agent || "");
    setSessionMsg(null);
  }, [open, apiBase, secret, settings?.user_agent]);

  if (!open) return null;

  const handleConnectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConnection(urlInput, secretInput);
    onClose();
  };

  const handleSessionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSession(true);
    setSessionMsg(null);
    try {
      const payload: { farmrpg_cookie?: string; user_agent?: string } = {
        user_agent: uaInput,
      };
      if (cookieInput.trim()) {
        payload.farmrpg_cookie = cookieInput.trim();
      }
      await onSaveSession(payload);
      setCookieInput("");
      setSessionMsg("Saved to Postgres. Takes effect on next request.");
    } catch (err) {
      setSessionMsg(err instanceof Error ? err.message : "Failed to save session");
    } finally {
      setSavingSession(false);
    }
  };

  const handleClearDbCookie = async () => {
    setSavingSession(true);
    setSessionMsg(null);
    try {
      await onSaveSession({ farmrpg_cookie: "" });
      setSessionMsg("Cleared DB cookie override; using Render env FARMRPG_COOKIE.");
    } catch (err) {
      setSessionMsg(err instanceof Error ? err.message : "Failed to clear cookie");
    } finally {
      setSavingSession(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-slate-800 bg-slate-900 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl space-y-5 sm:rounded-2xl sm:p-6 sm:pb-6 sm:space-y-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white sm:text-lg">
            Connection & Session Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer sm:h-auto sm:w-auto sm:p-1.5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Backend Connection */}
        <form onSubmit={handleConnectionSubmit} className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-400">
            <Server className="h-3.5 w-3.5" />
            Backend API Connection (Local Browser)
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">Backend API Base URL</label>
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="http://localhost:10000"
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-300">
              Dashboard Secret (if DASHBOARD_SECRET is set on Render)
            </label>
            <input
              type="password"
              value={secretInput}
              onChange={(e) => setSecretInput(e.target.value)}
              placeholder="Optional"
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-emerald-500 focus:outline-none sm:min-h-0 sm:text-sm"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[42px] w-full rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer sm:min-h-0 sm:w-auto"
            >
              Apply Connection
            </button>
          </div>
        </form>

        <hr className="border-slate-800" />

        {/* Farm RPG Cookie Override */}
        <form onSubmit={handleSessionSubmit} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-400">
              <KeyRound className="h-3.5 w-3.5" />
              Farm RPG Cookie Override (DB)
            </span>
            {settings && (
              <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
                Active source: <strong className="text-white">{settings.cookie_source}</strong>
              </span>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              New Cookie String (leave blank to keep current)
            </label>
            <textarea
              rows={3}
              value={cookieInput}
              onChange={(e) => setCookieInput(e.target.value)}
              placeholder="farmrpg_token=...; pac_ocean=...; HighwindFRPG=..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-base text-white focus:border-sky-500 focus:outline-none sm:text-xs"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-300">
              User-Agent Override (optional)
            </label>
            <input
              type="text"
              value={uaInput}
              onChange={(e) => setUaInput(e.target.value)}
              placeholder="Uses default Chrome User-Agent if blank"
              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-base text-white focus:border-sky-500 focus:outline-none sm:min-h-0 sm:text-xs"
            />
          </div>

          {sessionMsg && <p className="text-xs text-emerald-300">{sessionMsg}</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
            {settings?.has_db_cookie ? (
              <button
                type="button"
                disabled={savingSession}
                onClick={handleClearDbCookie}
                className="min-h-[42px] w-full rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer sm:min-h-0 sm:w-auto"
              >
                Revert to Env Cookie
              </button>
            ) : (
              <span className="hidden sm:inline" />
            )}
            <button
              type="submit"
              disabled={savingSession}
              className="min-h-[42px] w-full rounded-xl bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 cursor-pointer sm:min-h-0 sm:w-auto"
            >
              {savingSession ? "Saving..." : "Save Session to DB"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
