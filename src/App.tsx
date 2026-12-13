import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  Compass,
  Database,
  Fish,
  Hammer,
  RefreshCw,
  Settings,
  Sprout,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  buildSseUrl,
  fetchOverview,
  getSavedApiBase,
  getSavedSecret,
  saveApiBase,
  saveSecret,
  triggerCraftAction,
  triggerExploreAction,
  triggerFishAction,
  triggerPlantAction,
  updateCraftConfig,
  updateExploreConfig,
  updateFishConfig,
  updatePlantConfig,
  updateSettings,
} from "./api";
import { ActivityLog } from "./components/ActivityLog";
import { ConfigForm } from "./components/ConfigForm";
import { ConnectionSettingsModal } from "./components/ConnectionSettingsModal";
import { CraftConfigForm } from "./components/CraftConfigForm";
import { CraftStatusCard } from "./components/CraftStatusCard";
import { ExploreConfigForm } from "./components/ExploreConfigForm";
import { ExploreStatusCard } from "./components/ExploreStatusCard";
import { FishConfigForm } from "./components/FishConfigForm";
import { FishStatusCard } from "./components/FishStatusCard";
import { TimerCard } from "./components/TimerCard";
import type {
  AppSettings,
  CraftAction,
  CraftConfig,
  CraftState,
  ExploreAction,
  ExploreConfig,
  ExploreState,
  FishAction,
  FishConfig,
  FishState,
  FullOverview,
  LogEntry,
  MaintenanceStatus,
  PlantAction,
  PlantConfig,
  PlantState,
} from "./types";

type ActiveTab = "crops" | "fishing" | "exploring" | "crafting";

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("crops");
  const [apiBase, setApiBase] = useState<string>(() => getSavedApiBase());
  const [secret, setSecret] = useState<string>(() => getSavedSecret());

  const [plantConfig, setPlantConfig] = useState<PlantConfig | null>(null);
  const [plantState, setPlantState] = useState<PlantState | null>(null);
  const [plantLogs, setPlantLogs] = useState<LogEntry[]>([]);

  const [fishConfig, setFishConfig] = useState<FishConfig | null>(null);
  const [fishState, setFishState] = useState<FishState | null>(null);
  const [fishLogs, setFishLogs] = useState<LogEntry[]>([]);

  const [exploreConfig, setExploreConfig] = useState<ExploreConfig | null>(null);
  const [exploreState, setExploreState] = useState<ExploreState | null>(null);
  const [exploreLogs, setExploreLogs] = useState<LogEntry[]>([]);

  const [craftConfig, setCraftConfig] = useState<CraftConfig | null>(null);
  const [craftState, setCraftState] = useState<CraftState | null>(null);
  const [craftLogs, setCraftLogs] = useState<LogEntry[]>([]);

  const [settings, setSettings] = useState<AppSettings | null>(null);

  const [sseStatus, setSseStatus] = useState<"connecting" | "live" | "error">("connecting");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [savingPlant, setSavingPlant] = useState(false);
  const [savingFish, setSavingFish] = useState(false);
  const [savingExplore, setSavingExplore] = useState(false);
  const [savingCraft, setSavingCraft] = useState(false);
  const [busyPlantAction, setBusyPlantAction] = useState<PlantAction | null>(null);
  const [busyFishAction, setBusyFishAction] = useState<FishAction | null>(null);
  const [busyExploreAction, setBusyExploreAction] = useState<ExploreAction | null>(null);
  const [busyCraftAction, setBusyCraftAction] = useState<CraftAction | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const applyPlantState = useCallback((nextState: PlantState) => {
    if (nextState.server_time) {
      const serverMs = new Date(nextState.server_time).getTime();
      if (!Number.isNaN(serverMs)) {
        setClockOffsetMs(serverMs - Date.now());
      }
    }
    setPlantState(nextState);
  }, []);

  const applyOverview = useCallback(
    (data: FullOverview) => {
      setPlantConfig(data.plant.config);
      applyPlantState(data.plant.state);
      setPlantLogs(data.plant.logs || []);

      setFishConfig(data.fish.config);
      setFishState(data.fish.state);
      setFishLogs(data.fish.logs || []);

      setExploreConfig(data.explore.config);
      setExploreState(data.explore.state);
      setExploreLogs(data.explore.logs || []);

      setCraftConfig(data.craft.config);
      setCraftState(data.craft.state);
      setCraftLogs(data.craft.logs || []);

      setSettings(data.settings);
      setErrorBanner(null);
    },
    [applyPlantState]
  );

  const manualRefresh = useCallback(async () => {
    try {
      const overview = await fetchOverview(apiBase, secret);
      applyOverview(overview);
      showToast("Refreshed state from backend memory.");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to connect to backend.");
    }
  }, [apiBase, secret, applyOverview, showToast]);

  useEffect(() => {
    setSseStatus("connecting");
    setErrorBanner(null);

    const sseUrl = buildSseUrl(apiBase, secret);
    const source = new EventSource(sseUrl);

    source.addEventListener("init", (evt) => {
      try {
        const data = JSON.parse((evt as MessageEvent).data) as FullOverview;
        applyOverview(data);
        setSseStatus("live");
      } catch {
        setSseStatus("error");
      }
    });

    source.addEventListener("plant_state", (evt) => {
      try {
        applyPlantState(JSON.parse((evt as MessageEvent).data) as PlantState);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("plant_config", (evt) => {
      try {
        setPlantConfig(JSON.parse((evt as MessageEvent).data) as PlantConfig);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("plant_log", (evt) => {
      try {
        const entry = JSON.parse((evt as MessageEvent).data) as LogEntry;
        setPlantLogs((prev) => [entry, ...prev].slice(0, 120));
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("fish_state", (evt) => {
      try {
        setFishState(JSON.parse((evt as MessageEvent).data) as FishState);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("fish_config", (evt) => {
      try {
        setFishConfig(JSON.parse((evt as MessageEvent).data) as FishConfig);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("fish_log", (evt) => {
      try {
        const entry = JSON.parse((evt as MessageEvent).data) as LogEntry;
        setFishLogs((prev) => [entry, ...prev].slice(0, 120));
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("explore_state", (evt) => {
      try {
        setExploreState(JSON.parse((evt as MessageEvent).data) as ExploreState);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("explore_config", (evt) => {
      try {
        setExploreConfig(JSON.parse((evt as MessageEvent).data) as ExploreConfig);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("explore_log", (evt) => {
      try {
        const entry = JSON.parse((evt as MessageEvent).data) as LogEntry;
        setExploreLogs((prev) => [entry, ...prev].slice(0, 120));
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("craft_state", (evt) => {
      try {
        setCraftState(JSON.parse((evt as MessageEvent).data) as CraftState);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("craft_config", (evt) => {
      try {
        setCraftConfig(JSON.parse((evt as MessageEvent).data) as CraftConfig);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("craft_log", (evt) => {
      try {
        const entry = JSON.parse((evt as MessageEvent).data) as LogEntry;
        setCraftLogs((prev) => [entry, ...prev].slice(0, 120));
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("settings", (evt) => {
      try {
        setSettings(JSON.parse((evt as MessageEvent).data) as AppSettings);
      } catch {
        // ignore malformed event
      }
    });

    source.addEventListener("maintenance", (evt) => {
      try {
        const status = JSON.parse((evt as MessageEvent).data) as MaintenanceStatus;
        setSettings((prev) => (prev ? { ...prev, maintenance_status: status } : prev));
      } catch {
        // ignore malformed event
      }
    });

    source.onopen = () => {
      setSseStatus("live");
      setErrorBanner(null);
    };

    source.onerror = () => {
      setSseStatus("error");
      fetchOverview(apiBase, secret)
        .then((overview) => applyOverview(overview))
        .catch((err) => {
          setErrorBanner(
            err instanceof Error
              ? err.message
              : `Unable to reach backend at ${apiBase}`
          );
        });
    };

    return () => {
      source.close();
    };
  }, [apiBase, secret, applyOverview, applyPlantState]);

  const handleSavePlantConfig = async (
    payload: Partial<PlantConfig> & { recalculate_timer?: boolean }
  ) => {
    setSavingPlant(true);
    setErrorBanner(null);
    try {
      const updated = await updatePlantConfig(apiBase, secret, payload);
      setPlantConfig(updated);
      showToast("Crop configuration saved & applied.");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to save crop configuration.");
    } finally {
      setSavingPlant(false);
    }
  };

  const handlePlantAction = async (action: PlantAction) => {
    setBusyPlantAction(action);
    setErrorBanner(null);
    try {
      const nextState = await triggerPlantAction(apiBase, secret, action);
      applyPlantState(nextState);
      showToast(`Crop action "${action.replace("_", " ")}" triggered.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Crop action failed.");
    } finally {
      setBusyPlantAction(null);
    }
  };

  const handleSaveFishConfig = async (payload: Partial<FishConfig>) => {
    setSavingFish(true);
    setErrorBanner(null);
    try {
      const updated = await updateFishConfig(apiBase, secret, payload);
      setFishConfig(updated);
      showToast("Fishing configuration saved & applied.");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to save fishing configuration.");
    } finally {
      setSavingFish(false);
    }
  };

  const handleFishAction = async (action: FishAction) => {
    setBusyFishAction(action);
    setErrorBanner(null);
    try {
      const nextState = await triggerFishAction(apiBase, secret, action);
      setFishState(nextState);
      showToast(`Fishing action "${action.replace("_", " ")}" triggered.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Fishing action failed.");
    } finally {
      setBusyFishAction(null);
    }
  };

  const handleSaveExploreConfig = async (payload: Partial<ExploreConfig>) => {
    setSavingExplore(true);
    setErrorBanner(null);
    try {
      const updated = await updateExploreConfig(apiBase, secret, payload);
      setExploreConfig(updated);
      showToast("Exploring configuration saved & applied.");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to save exploring configuration.");
    } finally {
      setSavingExplore(false);
    }
  };

  const handleExploreAction = async (action: ExploreAction) => {
    setBusyExploreAction(action);
    setErrorBanner(null);
    try {
      const nextState = await triggerExploreAction(apiBase, secret, action);
      setExploreState(nextState);
      showToast(`Explore action "${action.replace("_", " ")}" triggered.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Explore action failed.");
    } finally {
      setBusyExploreAction(null);
    }
  };

  const handleSaveCraftConfig = async (payload: Partial<CraftConfig>) => {
    setSavingCraft(true);
    setErrorBanner(null);
    try {
      const updated = await updateCraftConfig(apiBase, secret, payload);
      setCraftConfig(updated);
      showToast("Crafting queue saved & applied.");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Failed to save crafting queue.");
    } finally {
      setSavingCraft(false);
    }
  };

  const handleCraftAction = async (
    action: CraftAction,
    extra?: { item_id?: number; qty?: number; name?: string }
  ) => {
    setBusyCraftAction(action);
    setErrorBanner(null);
    try {
      const nextState = await triggerCraftAction(apiBase, secret, action, extra);
      setCraftState(nextState);
      showToast(`Craft action "${action.replaceAll("_", " ")}" triggered.`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : "Craft action failed.");
    } finally {
      setBusyCraftAction(null);
    }
  };

  const handleSaveConnection = (nextApiBase: string, nextSecret: string) => {
    const savedUrl = saveApiBase(nextApiBase);
    saveSecret(nextSecret);
    setApiBase(savedUrl);
    setSecret(nextSecret.trim());
  };

  const handleSaveSession = async (payload: {
    farmrpg_cookie?: string;
    user_agent?: string;
    maintenance_enabled?: boolean;
    maintenance_start?: string;
    maintenance_end?: string;
    maintenance_tz?: string;
  }) => {
    const updated = await updateSettings(apiBase, secret, payload);
    setSettings(updated);
  };

  const dbStats =
    plantState?.db_stats ||
    fishState?.db_stats ||
    exploreState?.db_stats ||
    craftState?.db_stats;

  const ready =
    plantConfig &&
    plantState &&
    fishConfig &&
    fishState &&
    exploreConfig &&
    exploreState &&
    craftConfig &&
    craftState;

  const tabs: {
    id: ActiveTab;
    label: string;
    Icon: typeof Sprout;
    enabled?: boolean;
    activeClass: string;
    mobileActiveClass: string;
    dotClass: string;
  }[] = [
    {
      id: "crops",
      label: "Crops",
      Icon: Sprout,
      enabled: plantState?.enabled,
      activeClass: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
      mobileActiveClass: "text-emerald-300 bg-emerald-500/10",
      dotClass: "bg-emerald-400",
    },
    {
      id: "fishing",
      label: "Fishing",
      Icon: Fish,
      enabled: fishState?.enabled,
      activeClass: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
      mobileActiveClass: "text-sky-300 bg-sky-500/10",
      dotClass: "bg-sky-400",
    },
    {
      id: "exploring",
      label: "Exploring",
      Icon: Compass,
      enabled: exploreState?.enabled,
      activeClass: "bg-violet-500/15 text-violet-300 ring-1 ring-violet-500/30",
      mobileActiveClass: "text-violet-300 bg-violet-500/10",
      dotClass: "bg-violet-400",
    },
    {
      id: "crafting",
      label: "Crafting",
      Icon: Hammer,
      enabled: craftState?.enabled,
      activeClass: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
      mobileActiveClass: "text-amber-300 bg-amber-500/10",
      dotClass: "bg-amber-400",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3.5 md:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3 lg:flex-initial">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30 sm:h-9 sm:w-9">
              <Sprout className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-white sm:text-base">
                Farm RPG Control Center
              </h1>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 sm:gap-2">
                <span className="hidden max-w-[200px] truncate sm:inline">{apiBase}</span>
                {dbStats && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300 ring-1 ring-slate-800 sm:text-[11px]">
                    <Database className="h-3 w-3 text-sky-400" />
                    DB R:{dbStats.reads} / W:{dbStats.writes}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Tablet & Desktop Module Tabs */}
          <nav
            aria-label="Worker modules"
            className="hidden md:order-3 md:flex md:w-full md:items-center md:gap-2 md:border-t md:border-slate-800/70 md:pt-2.5 lg:order-2 lg:w-auto lg:border-t-0 lg:pt-0"
          >
            {tabs.map(({ id, label, Icon, enabled, activeClass, dotClass }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  activeTab === id
                    ? activeClass
                    : "bg-slate-900 text-slate-400 ring-1 ring-slate-800 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
                {enabled !== undefined && (
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      enabled ? dotClass : "bg-slate-500"
                    }`}
                  />
                )}
              </button>
            ))}
          </nav>

          {/* Status & Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 md:order-2 lg:order-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] font-medium ring-1 sm:px-2.5 sm:text-xs ${
                sseStatus === "live"
                  ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                  : sseStatus === "connecting"
                    ? "bg-amber-500/10 text-amber-300 ring-amber-500/30"
                    : "bg-rose-500/10 text-rose-300 ring-rose-500/30"
              }`}
            >
              {sseStatus === "live" ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
              <span className="sm:hidden">
                {sseStatus === "live"
                  ? "Live"
                  : sseStatus === "connecting"
                    ? "Sync"
                    : "Off"}
              </span>
              <span className="hidden sm:inline">
                {sseStatus === "live"
                  ? "SSE Live"
                  : sseStatus === "connecting"
                    ? "Connecting"
                    : "Disconnected"}
              </span>
            </span>

            <button
              type="button"
              onClick={manualRefresh}
              title="Refresh from memory"
              aria-label="Refresh from memory"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer sm:h-auto sm:w-auto sm:p-2"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Settings"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer sm:h-auto sm:px-3 sm:py-2"
            >
              <Settings className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-4 px-3 py-4 pb-24 sm:space-y-6 sm:px-4 sm:py-6 md:px-6 md:pb-8">
        {settings?.maintenance_status?.active && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200 sm:px-4">
            <span className="flex min-w-0 flex-1 items-center gap-2 break-words">
              <Clock className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong>Maintenance Break Active ({settings.maintenance_status.window_label}):</strong>{" "}
                All workers are paused and will automatically resume from saved state at{" "}
                <strong>
                  {settings.maintenance_status.end} {settings.maintenance_status.tz_abbr}
                </strong>
                .
              </span>
            </span>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full rounded-lg bg-amber-500/20 px-3 py-2 text-center font-semibold text-amber-100 hover:bg-amber-500/30 cursor-pointer sm:w-auto sm:px-2.5 sm:py-1"
            >
              Schedule
            </button>
          </div>
        )}

        {errorBanner && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-xs text-rose-200 sm:px-4">
            <span className="min-w-0 flex-1 break-words">{errorBanner}</span>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full rounded-lg bg-rose-500/20 px-3 py-2 text-center font-semibold text-rose-100 hover:bg-rose-500/30 cursor-pointer sm:w-auto sm:px-2.5 sm:py-1"
            >
              Check Connection / Secret
            </button>
          </div>
        )}

        {toast && (
          <div className="fixed bottom-20 left-3 right-3 z-40 rounded-xl border border-emerald-500/30 bg-slate-900/95 px-4 py-2.5 text-center text-xs font-medium text-emerald-300 shadow-2xl backdrop-blur-md sm:left-auto sm:right-5 sm:max-w-sm sm:text-left md:bottom-5">
            {toast}
          </div>
        )}

        {!ready ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400 sm:p-10">
            Connecting to Farm RPG backend at{" "}
            <code className="break-all text-slate-200">{apiBase}</code>...
          </div>
        ) : activeTab === "crops" ? (
          <>
            <TimerCard
              config={plantConfig}
              state={plantState}
              serverClockOffsetMs={clockOffsetMs}
              busyAction={busyPlantAction}
              onAction={handlePlantAction}
            />
            <ConfigForm
              config={plantConfig}
              saving={savingPlant}
              syncingStore={busyPlantAction === "sync_store"}
              onSave={handleSavePlantConfig}
              onSyncStore={() => handlePlantAction("sync_store").then(() => undefined)}
            />
            <ActivityLog logs={plantLogs} title="Live Crop Worker Activity" />
          </>
        ) : activeTab === "fishing" ? (
          <>
            <FishStatusCard
              config={fishConfig}
              state={fishState}
              busyAction={busyFishAction}
              onAction={handleFishAction}
            />
            <FishConfigForm
              config={fishConfig}
              saving={savingFish}
              onSave={handleSaveFishConfig}
            />
            <ActivityLog logs={fishLogs} title="Live Fishing Worker Activity" />
          </>
        ) : activeTab === "exploring" ? (
          <>
            <ExploreStatusCard
              config={exploreConfig}
              state={exploreState}
              busyAction={busyExploreAction}
              onAction={handleExploreAction}
            />
            <ExploreConfigForm
              config={exploreConfig}
              saving={savingExplore}
              onSave={handleSaveExploreConfig}
            />
            <ActivityLog logs={exploreLogs} title="Live Exploring Worker Activity" />
          </>
        ) : (
          <>
            <CraftStatusCard
              config={craftConfig}
              state={craftState}
              busyAction={busyCraftAction}
              onAction={(action) => handleCraftAction(action)}
            />
            <CraftConfigForm
              config={craftConfig}
              inventoryItems={craftState.inventory_items || []}
              saving={savingCraft}
              onSave={handleSaveCraftConfig}
              onCraftSingle={(itemId, qty, name) =>
                handleCraftAction("craft_item_now", { item_id: itemId, qty, name })
              }
            />
            <ActivityLog logs={craftLogs} title="Live Crafting Worker Activity" />
          </>
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-lg md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
          {tabs.map(({ id, label, Icon, enabled, mobileActiveClass, dotClass }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? mobileActiveClass
                    : "text-slate-400 active:bg-slate-900"
                }`}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" />
                  {enabled !== undefined && (
                    <span
                      className={`absolute -right-1.5 -top-1 h-2 w-2 rounded-full ring-2 ring-slate-950 ${
                        enabled ? dotClass : "bg-slate-600"
                      }`}
                    />
                  )}
                </div>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <ConnectionSettingsModal
        open={settingsOpen}
        apiBase={apiBase}
        secret={secret}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onSaveConnection={handleSaveConnection}
        onSaveSession={handleSaveSession}
      />
    </div>
  );
}

export default App;
