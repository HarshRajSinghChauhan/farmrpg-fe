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
  PlantAction,
  PlantConfig,
  PlantState,
} from "./types";

const STORAGE_API_KEY = "farmrpg_api_base";
const STORAGE_SECRET_KEY = "farmrpg_dashboard_secret";

export function getSavedApiBase(): string {
  const saved = localStorage.getItem(STORAGE_API_KEY);
  if (saved && saved.trim()) return saved.trim().replace(/\/+$/, "");
  const envBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
  return (envBase || "http://localhost:10000").trim().replace(/\/+$/, "");
}

export function saveApiBase(url: string): string {
  const normalized = url.trim().replace(/\/+$/, "");
  localStorage.setItem(STORAGE_API_KEY, normalized);
  return normalized;
}

export function getSavedSecret(): string {
  return localStorage.getItem(STORAGE_SECRET_KEY) || "";
}

export function saveSecret(secret: string): void {
  if (secret.trim()) {
    localStorage.setItem(STORAGE_SECRET_KEY, secret.trim());
  } else {
    localStorage.removeItem(STORAGE_SECRET_KEY);
  }
}

async function requestJson<T>(
  apiBase: string,
  path: string,
  secret: string,
  init?: RequestInit
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (secret.trim()) {
    headers["X-Dashboard-Secret"] = secret.trim();
  }

  const res = await fetch(`${apiBase}${path}`, {
    ...init,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export function fetchOverview(apiBase: string, secret: string): Promise<FullOverview> {
  return requestJson<FullOverview>(apiBase, "/api/overview", secret);
}

export function updatePlantConfig(
  apiBase: string,
  secret: string,
  payload: Partial<PlantConfig> & { recalculate_timer?: boolean }
): Promise<PlantConfig> {
  return requestJson<PlantConfig>(apiBase, "/api/plant/config", secret, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function triggerPlantAction(
  apiBase: string,
  secret: string,
  action: PlantAction
): Promise<PlantState> {
  return requestJson<PlantState>(apiBase, "/api/plant/action", secret, {
    method: "POST",
    body: JSON.stringify({ action }),
  });
}

export function updateFishConfig(
  apiBase: string,
  secret: string,
  payload: Partial<FishConfig>
): Promise<FishConfig> {
  return requestJson<FishConfig>(apiBase, "/api/fish/config", secret, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function triggerFishAction(
  apiBase: string,
  secret: string,
  action: FishAction
): Promise<FishState> {
  return requestJson<FishState>(apiBase, "/api/fish/action", secret, {
    method: "POST",
    body: JSON.stringify({ action }),
  });
}

export function updateExploreConfig(
  apiBase: string,
  secret: string,
  payload: Partial<ExploreConfig>
): Promise<ExploreConfig> {
  return requestJson<ExploreConfig>(apiBase, "/api/explore/config", secret, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function triggerExploreAction(
  apiBase: string,
  secret: string,
  action: ExploreAction
): Promise<ExploreState> {
  return requestJson<ExploreState>(apiBase, "/api/explore/action", secret, {
    method: "POST",
    body: JSON.stringify({ action }),
  });
}

export function updateCraftConfig(
  apiBase: string,
  secret: string,
  payload: Partial<CraftConfig>
): Promise<CraftConfig> {
  return requestJson<CraftConfig>(apiBase, "/api/craft/config", secret, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function triggerCraftAction(
  apiBase: string,
  secret: string,
  action: CraftAction,
  extra?: { item_id?: number; qty?: number; name?: string }
): Promise<CraftState> {
  return requestJson<CraftState>(apiBase, "/api/craft/action", secret, {
    method: "POST",
    body: JSON.stringify({ action, ...extra }),
  });
}

export function updateSettings(
  apiBase: string,
  secret: string,
  payload: {
    farmrpg_cookie?: string;
    user_agent?: string;
    maintenance_enabled?: boolean;
    maintenance_start?: string;
    maintenance_end?: string;
    maintenance_tz?: string;
  }
): Promise<AppSettings> {
  return requestJson<AppSettings>(apiBase, "/api/settings", secret, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function buildSseUrl(apiBase: string, secret: string): string {
  const url = new URL(`${apiBase}/api/events`);
  if (secret.trim()) {
    url.searchParams.set("secret", secret.trim());
  }
  return url.toString();
}
