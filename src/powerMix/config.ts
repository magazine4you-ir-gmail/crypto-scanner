// Power Mix — configuration model, validation and the browser-local override.
//
// GLOBAL defaults live in the table `power_mix_config` (one row, read-only for users, changed by the admin in the SQL editor).
// Any user can additionally override them for THEIR OWN view (stored in this browser only) to test other thresholds / windows /
// selection logic. Nothing a user changes here can alter shared data or the signals themselves.

/** STRONG sits between VERY_STRONG and POWER; it only exists while `strongPct` > 0 (see classifyWindows). */
export type DayClass = 'VERY_STRONG' | 'STRONG' | 'POWER' | 'MIXED' | 'NEUTRAL';
export type SidePick = 'original' | 'reverse' | 'none';
/** Dead-hours signals have their own pick; `byClass` keeps the old behaviour (use the pick of the class they fall in). */
export type DeadPick = SidePick | 'byClass';

export const DAY_CLASSES: DayClass[] = ['VERY_STRONG', 'STRONG', 'POWER', 'MIXED', 'NEUTRAL'];

/**
 * «نقطه بازگشت قوی» (strong reversal point): BTC made a strong move that day (the day's recorded extreme) and has since
 * pulled back by at least `retracePct` points. Signals issued from that moment on use their OWN pick (`selection.REVERSAL`).
 *   auto   — the extreme is recorded automatically from the day's candles; it counts as strong once it reaches `peakPct`.
 *   manual — the user fixes the peak level (`peakPct`); the pullback is measured from that level once the day has touched it.
 * `peakPct` = 0 means "follow the strong level" (strongPct, or 2 x the power threshold while the strong tier is off).
 */
export type ReversalPeakMode = 'auto' | 'manual';
export interface ReversalConfig {
  peakMode: ReversalPeakMode;
  peakPct: number;
  retracePct: number;
}

/** All times are minutes since 00:00 Tehran. */
export interface TimeWindow { start: number; end: number }

export interface PowerMixConfig {
  /** |BTC move| (%) a key window needs to count as "strong" */
  thresholdPct: number;
  /**
   * Optional upper level (%). 0 = off (the classic 4-class model). > 0 switches on the strength ladder:
   *   NEUTRAL < thresholdPct <= POWER < strongPct <= STRONG (sessions not aligned) | VERY_STRONG (London + US move the SAME way).
   * The day's magnitude is |London + US| when both sessions agree, else the larger single session.
   */
  strongPct: number;
  london: TimeWindow;
  us: TimeWindow;
  /** dead hours = [start, end) and [lateStart, 24:00) */
  dead: { start: number; end: number; lateStart: number };
  /**
   * which side counts as the valid signal for each day class (Pending / no-data days are never selected).
   * DEAD and REVERSAL are overlays: `byClass` = off (follow the day class, the behaviour before they existed).
   * Priority: REVERSAL (when its point is active) > DEAD (dead-hours signal) > day class.
   */
  selection: Record<DayClass, SidePick> & { DEAD: DeadPick; REVERSAL: DeadPick };
  /** parameters of the strong reversal point (only used while `selection.REVERSAL` is not `byClass`) */
  reversal: ReversalConfig;
  /**
   * Executable mode only. false = a window counts only once it is CLOSED (classic). true = a window that has already started
   * counts with its move SO FAR (known at signal time) — lets "very strong" / "mixed direction" show up while the US session runs.
   */
  partialWindows: boolean;
  /**
   * false (classic) = a signal in dead hours is classed by the BTC move since day open only.
   * true = once London AND US are both closed, dead-hours signals (evening / late night) take the real day class
   * (very strong, mixed direction, …) of that day, so those settings also apply to them.
   */
  deadUsesDayClass: boolean;
  /** a day whose London+US volume is below this fraction of the recent median is labelled low-volume (0 = off) */
  lowVolumeRatio: number;
}

export const CONFIG_STEP_MIN = 30; // BTC candles used for the windows are 30 minutes long

export const DEFAULT_POWER_MIX_CONFIG: PowerMixConfig = {
  thresholdPct: 2,
  strongPct: 0,
  london: { start: 11 * 60 + 30, end: 14 * 60 + 30 },
  us: { start: 16 * 60 + 30, end: 19 * 60 + 30 },
  dead: { start: 2 * 60, end: 11 * 60, lateStart: 21 * 60 + 30 },
  selection: { VERY_STRONG: 'original', STRONG: 'original', POWER: 'original', MIXED: 'original', NEUTRAL: 'reverse', DEAD: 'byClass', REVERSAL: 'byClass' },
  reversal: { peakMode: 'auto', peakPct: 0, retracePct: 1 },
  partialWindows: false,
  deadUsesDayClass: false,
  lowVolumeRatio: 0.5,
};

/** The peak level (%) a day must reach to count as "strong" for the reversal point (0 in the config = follow the strong level). */
export function reversalPeakLevel(cfg: Pick<PowerMixConfig, 'thresholdPct' | 'strongPct' | 'reversal'>): number {
  if (cfg.reversal.peakPct > 0) return cfg.reversal.peakPct;
  return cfg.strongPct > 0 ? cfg.strongPct : cfg.thresholdPct * 2;
}

/** true while the strong-reversal-point pick is switched on (anything but `byClass`). */
export const reversalEnabled = (cfg: Pick<PowerMixConfig, 'selection'>): boolean => cfg.selection.REVERSAL !== 'byClass';

const snap = (n: number) => Math.round(n / CONFIG_STEP_MIN) * CONFIG_STEP_MIN;
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const PICKS: SidePick[] = ['original', 'reverse', 'none'];
const DEAD_PICKS: DeadPick[] = ['original', 'reverse', 'none', 'byClass'];

function readWindow(raw: unknown, base: TimeWindow): TimeWindow {
  const o = (raw ?? {}) as Partial<TimeWindow>;
  if (!isNum(o.start) || !isNum(o.end)) return base;
  const start = snap(clamp(o.start, 0, 1410));
  const end = snap(clamp(o.end, 30, 1440));
  return end > start ? { start, end } : base;
}

/**
 * Turns anything (a DB row, a stored override, garbage) into a VALID config. Invalid parts fall back to `base`; this never throws.
 * Rules: times snap to 30 minutes; London ends before US starts; dead.start < dead.end <= dead.lateStart <= 24:00.
 */
export function sanitizeConfig(raw: unknown, base: PowerMixConfig = DEFAULT_POWER_MIX_CONFIG): PowerMixConfig {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const thresholdPct = isNum(o.thresholdPct) ? clamp(o.thresholdPct, 0.1, 20) : base.thresholdPct;
  // strongPct: 0 = off; otherwise it must be above the power level (an invalid value falls back to `base`, never to a broken ladder)
  let strongPct = base.strongPct;
  if (isNum(o.strongPct)) strongPct = o.strongPct <= 0 ? 0 : clamp(o.strongPct, 0.1, 40);
  if (strongPct > 0 && strongPct <= thresholdPct) strongPct = base.strongPct > thresholdPct ? base.strongPct : 0;

  let london = readWindow(o.london, base.london);
  let us = readWindow(o.us, base.us);
  if (london.end > us.start) { london = base.london; us = base.us; }

  const d = (o.dead ?? {}) as Partial<PowerMixConfig['dead']>;
  let dead = base.dead;
  if (isNum(d.start) && isNum(d.end) && isNum(d.lateStart)) {
    const cand = { start: snap(clamp(d.start, 0, 1410)), end: snap(clamp(d.end, 30, 1440)), lateStart: snap(clamp(d.lateStart, 30, 1440)) };
    if (cand.start < cand.end && cand.end <= cand.lateStart) dead = cand;
  }

  const sel = (o.selection ?? {}) as Partial<Record<DayClass, unknown>>;
  const selection = { ...base.selection };
  for (const c of DAY_CLASSES) {
    const v = sel[c];
    if (typeof v === 'string' && (PICKS as string[]).includes(v)) selection[c] = v as SidePick;
  }
  const dv = (sel as Record<string, unknown>).DEAD;
  if (typeof dv === 'string' && (DEAD_PICKS as string[]).includes(dv)) selection.DEAD = dv as DeadPick;
  const rv = (sel as Record<string, unknown>).REVERSAL;
  if (typeof rv === 'string' && (DEAD_PICKS as string[]).includes(rv)) selection.REVERSAL = rv as DeadPick;

  const r = (o.reversal ?? {}) as Partial<ReversalConfig>;
  const peakMode: ReversalPeakMode = r.peakMode === 'manual' || r.peakMode === 'auto' ? r.peakMode : base.reversal.peakMode;
  let peakPct = isNum(r.peakPct) ? (r.peakPct <= 0 ? 0 : clamp(r.peakPct, 0.1, 40)) : base.reversal.peakPct;
  if (peakMode === 'manual' && peakPct <= 0) peakPct = base.reversal.peakPct > 0 ? base.reversal.peakPct : 3; // a manual level needs a value
  const retracePct = isNum(r.retracePct) ? clamp(r.retracePct, 0.1, 20) : base.reversal.retracePct;
  const reversal: ReversalConfig = { peakMode, peakPct, retracePct };
  const partialWindows = typeof o.partialWindows === 'boolean' ? o.partialWindows : base.partialWindows;
  const deadUsesDayClass = typeof o.deadUsesDayClass === 'boolean' ? o.deadUsesDayClass : base.deadUsesDayClass;

  const lowVolumeRatio = isNum(o.lowVolumeRatio) ? clamp(o.lowVolumeRatio, 0, 1) : base.lowVolumeRatio;
  return { thresholdPct, strongPct, london, us, dead, selection, reversal, partialWindows, deadUsesDayClass, lowVolumeRatio };
}

/** Row of the `power_mix_config` table -> config. */
export function configFromRow(row: Record<string, unknown> | null | undefined): PowerMixConfig {
  if (!row) return DEFAULT_POWER_MIX_CONFIG;
  const n = (v: unknown) => (v == null ? undefined : Number(v));
  return sanitizeConfig({
    thresholdPct: n(row.threshold_pct),
    strongPct: n(row.strong_pct),
    london: { start: n(row.london_start_min), end: n(row.london_end_min) },
    us: { start: n(row.us_start_min), end: n(row.us_end_min) },
    dead: { start: n(row.dead_start_min), end: n(row.dead_end_min), lateStart: n(row.dead_late_start_min) },
    selection: { VERY_STRONG: row.sel_very_strong, STRONG: row.sel_strong, POWER: row.sel_power, MIXED: row.sel_mixed, NEUTRAL: row.sel_neutral, DEAD: row.sel_dead, REVERSAL: row.sel_reversal },
    reversal: { peakMode: row.reversal_peak_mode, peakPct: n(row.reversal_peak_pct), retracePct: n(row.reversal_retrace_pct) },
    partialWindows: typeof row.partial_windows === 'boolean' ? row.partial_windows : undefined,
    deadUsesDayClass: typeof row.dead_uses_day_class === 'boolean' ? row.dead_uses_day_class : undefined,
    lowVolumeRatio: n(row.low_volume_ratio),
  });
}

export function sameConfig(a: PowerMixConfig, b: PowerMixConfig): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

// ---- browser-local override (never sent anywhere) ------------------------------------------------------------------
export const POWER_MIX_STORAGE_KEY = 'powerMix.config.v1';

export function loadLocalOverride(): PowerMixConfig | null {
  try {
    const raw = localStorage.getItem(POWER_MIX_STORAGE_KEY);
    return raw ? sanitizeConfig(JSON.parse(raw)) : null;
  } catch {
    return null; // storage blocked / corrupted JSON
  }
}

export function saveLocalOverride(cfg: PowerMixConfig): void {
  try { localStorage.setItem(POWER_MIX_STORAGE_KEY, JSON.stringify(cfg)); } catch { /* private mode / quota */ }
}

export function clearLocalOverride(): void {
  try { localStorage.removeItem(POWER_MIX_STORAGE_KEY); } catch { /* ignore */ }
}

/** Strict check used by the settings form (sanitizeConfig silently repairs; the form must tell the user instead). */
export function isValidConfig(c: PowerMixConfig): boolean {
  const ok = (n: number) => Number.isFinite(n);
  return (
    ok(c.thresholdPct) && c.thresholdPct >= 0.1 && c.thresholdPct <= 20 &&
    ok(c.strongPct) && (c.strongPct === 0 || (c.strongPct > c.thresholdPct && c.strongPct <= 40)) &&
    ok(c.lowVolumeRatio) && c.lowVolumeRatio >= 0 && c.lowVolumeRatio <= 1 &&
    ok(c.reversal.retracePct) && c.reversal.retracePct >= 0.1 && c.reversal.retracePct <= 20 &&
    ok(c.reversal.peakPct) && (c.reversal.peakPct === 0 ? c.reversal.peakMode === 'auto' : c.reversal.peakPct >= 0.1 && c.reversal.peakPct <= 40) &&
    0 <= c.london.start && c.london.start < c.london.end &&
    c.london.end <= c.us.start && c.us.start < c.us.end && c.us.end <= 1440 &&
    0 <= c.dead.start && c.dead.start < c.dead.end && c.dead.end <= c.dead.lateStart && c.dead.lateStart <= 1440
  );
}

/**
 * The pick that applies to a signal's day. A signal at an ACTIVE strong reversal point uses `selection.REVERSAL`; a dead-hours
 * signal uses its OWN setting; each unless it is `byClass` (then the signal follows the class it falls in, exactly like before).
 */
export function selectionFor(cfg: PowerMixConfig, dayClass: DayClass, deadHours: boolean, reversalActive = false): SidePick {
  if (reversalActive && cfg.selection.REVERSAL !== 'byClass') return cfg.selection.REVERSAL;
  if (deadHours && cfg.selection.DEAD !== 'byClass') return cfg.selection.DEAD;
  return cfg.selection[dayClass];
}
