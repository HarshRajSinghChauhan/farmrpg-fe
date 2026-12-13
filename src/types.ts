export interface CropPreset {
  key: string;
  name: string;
  buy_item_id: number;
  seed_id?: number;
  wait_seconds: number;
  base_wait_seconds?: number;
  sell_item_id: number | null;
  crop_id?: number | null;
  price_silver?: number;
  unlock_level?: number | null;
  locked?: boolean;
}

export interface ResolvedUrls {
  buy_url: string;
  plant_url: string;
  harvest_url: string;
  sell_url: string;
  sacrifice_url?: string;
}

export interface PlantConfig {
  enabled: boolean;
  crop_key: string;
  crop_name: string;
  farm_id: string;
  buy_item_id: number;
  buy_qty: number;
  wait_seconds: number;
  auto_action: "sell" | "sacrifice";
  sell_mode: "item" | "all_crops";
  sell_item_id: number;
  sell_qty: number;
  sell_every_cycles: number;
  sacrifice_item: string;
  sacrifice_qty: number;
  sacrifice_special: number;
  base_url: string;
  buy_url_template: string;
  plant_url_template: string;
  harvest_url_template: string;
  sell_url_template: string;
  sacrifice_url_template: string;
  updated_at?: string | null;
  resolved_urls?: ResolvedUrls;
  presets?: CropPreset[];
}

export interface DbStats {
  connected: boolean;
  reads: number;
  writes: number;
  last_error: string | null;
}

export interface PlantState {
  phase:
    | "idle"
    | "buying"
    | "planting"
    | "growing"
    | "harvesting"
    | "selling"
    | "sacrificing"
    | "maintenance"
    | "paused"
    | "error";
  enabled: boolean;
  auto_action?: "sell" | "sacrifice";
  cycle_count: number;
  total_cycles: number;
  sell_every_cycles: number;
  wait_seconds: number;
  remaining_seconds: number;
  planted_at: string | null;
  harvest_at: string | null;
  last_status: number | null;
  last_run_at: string | null;
  last_error: string | null;
  updated_at: string | null;
  server_time: string;
  db_stats: DbStats;
}

export interface FishLocationPreset {
  key: string;
  name: string;
  location_id: number;
  r_param: number;
  bamt: number;
  p_param: number;
  q_param: number;
}

export interface FishCastSlot {
  location_key: string;
  location_name: string;
  location_id: number;
  r_param: number;
  bamt: number;
  p_param: number;
  q_param: number;
  casts: number;
  fish_url_template?: string;
}

export interface FishResolvedSlot {
  location_name: string;
  casts: number;
  url: string;
}

export interface FishResolvedUrls {
  fish_url: string;
  fish_slots?: FishResolvedSlot[];
  buy_url: string;
  sell_url: string;
}

export interface FishConfig {
  enabled: boolean;
  location_key: string;
  location_name: string;
  location_id: number;
  r_param: number;
  bamt: number;
  p_param: number;
  q_param: number;
  casts_per_cycle: number;
  cast_plan: FishCastSlot[];
  delay_min_ms: number;
  delay_max_ms: number;
  auto_buy_bait: boolean;
  buy_item_id: number;
  buy_qty: number;
  auto_sell: boolean;
  sell_mode: "all_fish" | "all_items" | "item";
  sell_item_id: number;
  sell_qty: number;
  buy_sell_every_cycles: number;
  base_url: string;
  fish_url_template: string;
  buy_url_template: string;
  sell_url_template: string;
  updated_at?: string | null;
  estimated_casts_per_sec?: number;
  resolved_urls?: FishResolvedUrls;
  locations?: FishLocationPreset[];
}

export interface FishState {
  phase: "idle" | "fishing" | "buying" | "selling" | "maintenance" | "paused" | "error";
  enabled: boolean;
  cycle_count: number;
  total_cycles: number;
  total_casts: number;
  casts_per_cycle: number;
  active_slots: { name: string; casts: number }[];
  buy_sell_every_cycles: number;
  estimated_casts_per_sec: number;
  last_status: number | null;
  last_run_at: string | null;
  last_error: string | null;
  updated_at: string | null;
  db_stats: DbStats;
}

export interface ExploreLocationPreset {
  key: string;
  name: string;
  location_id: number;
}

export interface ExploreSlot {
  location_key: string;
  location_name: string;
  location_id: number;
  count: number;
  explore_url_template?: string;
}

export interface ExploreResolvedSlot {
  location_name: string;
  count: number;
  url: string;
}

export interface ExploreResolvedUrls {
  explore_url: string;
  explore_slots?: ExploreResolvedSlot[];
  craft_url: string;
}

export interface ExploreConfig {
  enabled: boolean;
  location_key: string;
  location_name: string;
  location_id: number;
  explores_per_cycle: number;
  explore_plan: ExploreSlot[];
  delay_min_ms: number;
  delay_max_ms: number;
  auto_craft: boolean;
  craft_item_id: number;
  craft_qty: number;
  craft_every_cycles: number;
  base_url: string;
  explore_url_template: string;
  craft_url_template: string;
  updated_at?: string | null;
  estimated_explores_per_sec?: number;
  resolved_urls?: ExploreResolvedUrls;
  locations?: ExploreLocationPreset[];
}

export interface ExploreState {
  phase: "idle" | "exploring" | "crafting" | "held" | "maintenance" | "paused" | "error";
  enabled: boolean;
  cycle_count: number;
  total_cycles: number;
  total_explores: number;
  explores_per_cycle: number;
  active_slots: { name: string; count: number }[];
  craft_every_cycles: number;
  estimated_explores_per_sec: number;
  last_status: number | null;
  last_run_at: string | null;
  last_error: string | null;
  updated_at: string | null;
  db_stats: DbStats;
}

export interface CraftIngredient {
  item_id: number;
  name: string;
  qty: number;
  auto_buy?: boolean;
}

export interface CraftRecipe {
  key: string;
  name: string;
  item_id: number;
  enabled: boolean;
  ingredients: CraftIngredient[];
  keep_reserve: number;
  max_per_cycle: number;
  stop_at_owned: number;
  auto_sell: boolean;
  sell_keep: number;
}

export interface CraftResolvedUrls {
  inventory_url: string;
  sample_buy_url?: string;
  sample_craft_url: string;
  sample_sell_url: string;
}

export interface CraftConfig {
  enabled: boolean;
  check_inventory: boolean;
  interval_seconds: number;
  hold_explore_during_craft: boolean;
  sync_on_hour: boolean;
  recipes: CraftRecipe[];
  presets?: CraftRecipe[];
  base_url: string;
  inventory_url: string;
  buy_url_template: string;
  craft_url_template: string;
  sell_url_template: string;
  updated_at?: string | null;
  resolved_urls?: CraftResolvedUrls;
}

export interface InventoryItem {
  item_id: number;
  name: string;
  qty: number;
}

export interface CraftState {
  phase: "idle" | "scanning" | "buying" | "crafting" | "selling" | "waiting" | "maintenance" | "paused" | "error";
  enabled: boolean;
  total_cycles: number;
  total_crafted: number;
  inventory_cap: number | null;
  inventory_synced_at: string | null;
  inventory_items: InventoryItem[];
  last_status: number | null;
  last_run_at: string | null;
  last_error: string | null;
  updated_at: string | null;
  db_stats: DbStats;
}

export interface MaintenanceStatus {
  enabled: boolean;
  active: boolean;
  start: string;
  end: string;
  timezone: string;
  tz_abbr: string;
  window_label: string;
  server_time_str: string;
  ends_at: string | null;
  next_start_at: string | null;
  next_end_at: string | null;
  seconds_until_change: number | null;
}

export interface AppSettings {
  has_db_cookie: boolean;
  has_env_cookie: boolean;
  cookie_source: "database" | "env" | "missing";
  user_agent: string;
  maintenance_enabled?: boolean;
  maintenance_start?: string;
  maintenance_end?: string;
  maintenance_tz?: string;
  maintenance_status?: MaintenanceStatus;
  updated_at: string | null;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  level: "info" | "warn" | "error";
  action: string;
  message: string;
  status: number | null;
}

export interface FullOverview {
  plant: {
    config: PlantConfig;
    state: PlantState;
    logs: LogEntry[];
  };
  fish: {
    config: FishConfig;
    state: FishState;
    logs: LogEntry[];
  };
  explore: {
    config: ExploreConfig;
    state: ExploreState;
    logs: LogEntry[];
  };
  craft: {
    config: CraftConfig;
    state: CraftState;
    logs: LogEntry[];
  };
  settings: AppSettings;
}

export type PlantAction =
  | "start"
  | "pause"
  | "harvest_now"
  | "sell_now"
  | "sacrifice_now"
  | "buy_now"
  | "plant_now"
  | "reset_timer"
  | "recalculate_timer"
  | "sync_store";

export type FishAction =
  | "start"
  | "pause"
  | "cast_now"
  | "buy_now"
  | "sell_now"
  | "reset_stats";

export type ExploreAction =
  | "start"
  | "pause"
  | "explore_now"
  | "craft_now"
  | "reset_stats";

export type CraftAction =
  | "start"
  | "pause"
  | "sync_inventory"
  | "craft_cycle_now"
  | "craft_item_now"
  | "reset_stats";
