// Power Mix — BTC day-power classification (PURE: candles + config + "now" in, labels out; no network, no storage).
//
// Reference asset: BTCUSDT, 30-minute candles. Every window move is the NET move: (close of the window's last candle − open of
// its first candle) / open of its first candle, in %.
//
//   Very Strong : London and US both |move| >= threshold, SAME direction
//   Mixed       : London and US both |move| >= threshold, OPPOSITE directions
//   Power       : exactly one of the two windows reaches the threshold
//   Neutral     : neither reaches it
//
// THE DAY: one trading day = one crypto day = 03:30 Tehran -> 03:30 Tehran (00:00 UTC -> 00:00 UTC). The statistics reset at 03:30 Tehran.
//   * London / US windows and dead hours are Tehran wall-clock minutes of the Tehran date on which that crypto day opened.
//     A signal at 01:00 Tehran therefore belongs to the PREVIOUS crypto day (minutes = 25:00) and is a late / dead-hours signal.
//   * "move since day start" is measured from the crypto-day open (03:30 Tehran).
//
// Two classification modes for a signal at time T:
//   * locked      — waits until the US window is closed (relative to "now"), then uses the full calendar windows.
//   * executable  — uses ONLY information available at T. Never waits for the future.
import {
  DAY_MS, MINUTE_MS, roundToSecond,
  cryptoDayStart, cryptoDayKey, cryptoCalendarStart,
} from './tehranTime';
import { reversalEnabled, selectionFor, type DayClass, type PowerMixConfig, type SidePick } from './config';

export interface BtcCandle {
  openTime: number;
  closeTime: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export const STEP_MS = 30 * MINUTE_MS;
const EPS = 1e-9;
const BASELINE_DAYS = 14;
const MIN_BASELINE_DAYS = 5;

export type DayState = 'FINAL' | 'PENDING' | 'NO_DATA';
export type Tendency = 'UP' | 'DOWN' | 'FLAT';
export type ClassifyMode = 'locked' | 'executable';

/** The day's recorded extreme (BTC high / low versus the crypto-day open) as known at a moment. */
export interface DayPeak {
  /** signed % of the larger excursion: > 0 = the day's high, < 0 = the day's low */
  pct: number;
  /** open time (UTC ms) of the candle that made it */
  atMs: number;
  /** +1 up-move, -1 down-move */
  dir: 1 | -1;
}

/** State of the strong reversal band for a signal's day, as known at the signal's time. */
export interface ReversalInfo {
  /** the day's recorded extreme so far (always recorded automatically) */
  peak: DayPeak;
  /** BTC move since the day open at the signal time (signed %) */
  movePct: number | null;
  /** band start (abs %) and ceiling (abs %; auto = the recorded extreme, manual = the configured value) */
  fromPct: number;
  toPct: number;
  /** |move| lies inside [from, to] */
  active: boolean;
}

export interface SignalDayInfo {
  dayKey: string;
  /** UTC ms of crypto-day open (00:00 UTC / 03:30 Tehran) */
  dayStart: number;
  state: DayState;
  /** null while PENDING / NO_DATA */
  dayClass: DayClass | null;
  deadHours: boolean;
  lowVolume: boolean;
  /** net BTC move of the London / US window in %, null when the window has no data yet */
  londonPct: number | null;
  usPct: number | null;
  /** move from crypto-day open (03:30 Tehran) to signal/now, when relevant */
  dayMovePct: number | null;
  /** PENDING only: where the day is heading right now */
  tendency: Tendency | null;
  /** strong reversal point at the signal's time; null while the feature is off or the day has no open candle */
  reversal: ReversalInfo | null;
}

export interface DayReport {
  dayKey: string;
  /** UTC ms of the crypto-day open (00:00 UTC / 03:30 Tehran) */
  dayStart: number;
  londonPct: number | null;
  usPct: number | null;
  state: DayState;
  /** only once both windows are closed */
  dayClass: DayClass | null;
  /** open -> close (or -> now) move of the crypto day, % */
  dayMovePct: number | null;
  lowVolume: boolean;
}

export interface LiveStatus {
  nowMs: number;
  info: SignalDayInfo;
  /** last known BTC price */
  price: number | null;
  londonComplete: boolean;
  usComplete: boolean;
  /** what to use right now: a side, or WAIT when nothing can be said yet */
  pick: SidePick | 'WAIT';
  /** true when the pick can still change before the US window locks (locked mode still pending) */
  approximate: boolean;
  /** the day's recorded extreme so far (always recorded, whether or not the reversal pick is on) */
  dayPeak: DayPeak | null;
  /** strong reversal point right now (null while the feature is off) */
  reversal: ReversalInfo | null;
}

/**
 * When the strong reversal point governs this signal, the side it picks; otherwise null (the day class / dead hours decide).
 * Needs no final day class: the point depends only on the day's candles up to the signal.
 */
export function reversalPickOf(info: Pick<SignalDayInfo, 'reversal'>, cfg: PowerMixConfig): SidePick | null {
  if (!reversalEnabled(cfg) || !info.reversal?.active) return null;
  const p = cfg.selection.REVERSAL;
  return p === 'byClass' ? null : p;
}

interface WindowStats { movePct: number | null; complete: boolean; missing: boolean; volume: number }

export function buildIndex(candles: BtcCandle[]): Map<number, BtcCandle> {
  const m = new Map<number, BtcCandle>();
  for (const c of candles) if (Number.isFinite(c.openTime) && Number.isFinite(c.open) && Number.isFinite(c.close)) m.set(c.openTime, c);
  return m;
}

/**
 * The day's strength from its two sessions: |London + US| when both moved the SAME way, otherwise the larger single session.
 * (A conflicting day is never summed — the two moves would cancel.)
 */
export function sessionMagnitude(londonPct: number | null, usPct: number | null): { magnitude: number; aligned: boolean } {
  const both = londonPct !== null && usPct !== null && londonPct !== 0 && usPct !== 0;
  const aligned = both && Math.sign(londonPct as number) === Math.sign(usPct as number);
  const magnitude = aligned ? Math.abs((londonPct as number) + (usPct as number)) : Math.max(Math.abs(londonPct ?? 0), Math.abs(usPct ?? 0));
  return { magnitude, aligned };
}

/**
 * Classic model (strongPct = 0):  VERY_STRONG = both windows >= threshold, same direction · MIXED = both >= threshold, opposite ·
 * POWER = exactly one window >= threshold · NEUTRAL = none.
 *
 * Strength ladder (strongPct > 0):  NEUTRAL < threshold <= POWER < strongPct <= STRONG | VERY_STRONG, where the day's magnitude is
 * |London + US| when both sessions moved the SAME way and the larger single session otherwise.
 *   VERY_STRONG = magnitude >= strongPct AND both sessions agree (market aligned) · STRONG = magnitude >= strongPct without that alignment.
 *   MIXED (both sessions >= threshold, opposite directions) keeps priority: a conflicting day is never "strong".
 */
export function classifyWindows(londonPct: number | null, usPct: number | null, thresholdPct: number, strongPct = 0): DayClass {
  const l = londonPct !== null && Math.abs(londonPct) >= thresholdPct - EPS;
  const u = usPct !== null && Math.abs(usPct) >= thresholdPct - EPS;
  const { magnitude, aligned } = sessionMagnitude(londonPct, usPct);
  if (l && u && !aligned) return 'MIXED';
  if (strongPct > 0) {
    if (magnitude >= strongPct - EPS) return aligned ? 'VERY_STRONG' : 'STRONG';
    return l || u ? 'POWER' : 'NEUTRAL';
  }
  if (l && u) return 'VERY_STRONG';
  if (l || u) return 'POWER';
  return 'NEUTRAL';
}

/** Class of a move measured from the day open only (dead hours / before any window closed). */
export function classifyMove(movePct: number, thresholdPct: number, strongPct = 0): DayClass {
  const a = Math.abs(movePct);
  if (strongPct > 0 && a >= strongPct - EPS) return 'STRONG';
  return a >= thresholdPct - EPS ? 'POWER' : 'NEUTRAL';
}

export function tendencyOf(movePct: number | null, thresholdPct: number): Tendency | null {
  if (movePct === null) return null;
  if (movePct >= thresholdPct - EPS) return 'UP';
  if (movePct <= -thresholdPct + EPS) return 'DOWN';
  return 'FLAT';
}

export function createDayAnalyzer(candles: BtcCandle[], cfg: PowerMixConfig, nowMs: number) {
  const idx = buildIndex(candles);
  const winCache = new Map<string, WindowStats>();

  /** Window stats as of `asOfMs`. */
  const windowStats = (startMs: number, endMs: number, asOfMs: number): WindowStats => {
    const key = `${startMs}:${endMs}:${asOfMs}`;
    const hit = winCache.get(key);
    if (hit) return hit;
    let missing = false;
    let volume = 0;
    let last: BtcCandle | null = null;
    const first = idx.get(startMs) ?? null;
    for (let t = startMs; t < endMs && t < asOfMs; t += STEP_MS) {
      // a candle still forming at a PAST moment carries its future close -> never use it. (At "now" the forming candle is the live price.)
      if (t + STEP_MS > asOfMs && asOfMs < nowMs) break;
      const c = idx.get(t);
      if (!c) { missing = true; continue; }
      volume += c.volume || 0;
      last = c;
    }
    const closed = asOfMs >= endMs;
    const movePct = first && last && first.open > 0 ? ((last.close - first.open) / first.open) * 100 : null;
    const out: WindowStats = { movePct, complete: closed && !missing && movePct !== null, missing: closed && missing, volume };
    winCache.set(key, out);
    return out;
  };

  /**
   * London / US windows are Tehran WALL CLOCK times in config (minutes since 00:00 Tehran).
   * `calDayStart` must be cryptoCalendarStart(...): 00:00 Tehran of the date on which the signal's crypto day opened.
   */
  const dayWindows = (calDayStart: number, asOfMs: number) => ({
    london: windowStats(calDayStart + cfg.london.start * MINUTE_MS, calDayStart + cfg.london.end * MINUTE_MS, asOfMs),
    us: windowStats(calDayStart + cfg.us.start * MINUTE_MS, calDayStart + cfg.us.end * MINUTE_MS, asOfMs),
  });

  /**
   * Last price KNOWN at moment `ms`: the close of the last 30m candle that had already CLOSED by `ms`.
   * (Using the candle that contains `ms` would leak up to 30 minutes of the future into the class.)
   * Exception: at "now" the forming candle is the live price. `anchorStart` limits how far back we search.
   */
  const priceAt = (anchorStart: number, ms: number): number | null => {
    const at = Math.min(ms, nowMs);
    const base = Math.floor(at / STEP_MS) * STEP_MS;
    let t = at >= nowMs ? base : base - STEP_MS;
    for (let i = 0; i < 12 && t >= anchorStart; i++, t -= STEP_MS) {
      const c = idx.get(t);
      if (c) return c.close;
    }
    return null;
  };

  /** Net move from the crypto-day open (03:30 Tehran / 00:00 UTC) to `ms`. In the first 30 minutes of the day nothing has closed yet -> 0. */
  const dayMovePct = (cryptoStart: number, ms: number): number | null => {
    const open = idx.get(cryptoStart)?.open;
    if (!open || !(open > 0)) return null;
    const p = priceAt(cryptoStart, ms);
    if (p !== null) return ((p - open) / open) * 100;
    return ms - cryptoStart < STEP_MS ? 0 : null;
  };

  /**
   * The day's recorded extreme: the highest high / lowest low of the crypto day versus its open, over the candles known at `ms`
   * (same visibility rule as the window stats: a candle still forming at a PAST moment is never used; at "now" it is the live candle).
   * The larger of the two excursions is "the day's peak". Recorded automatically from the candles — nothing is stored.
   */
  const dayPeakAt = (cryptoStart: number, ms: number): DayPeak | null => {
    const open = idx.get(cryptoStart)?.open;
    if (!open || !(open > 0)) return null;
    const asOf = Math.min(ms, nowMs);
    let hi = 0, lo = 0, hiAt = cryptoStart, loAt = cryptoStart;
    for (let t = cryptoStart; t < asOf && t < cryptoStart + DAY_MS; t += STEP_MS) {
      if (t + STEP_MS > asOf && asOf < nowMs) break;
      const c = idx.get(t);
      if (!c) continue;
      const up = ((c.high - open) / open) * 100;
      const down = ((c.low - open) / open) * 100;
      if (up > hi) { hi = up; hiAt = t; }
      if (down < lo) { lo = down; loAt = t; }
    }
    return hi >= -lo ? { pct: hi, atMs: hiAt, dir: 1 } : { pct: lo, atMs: loAt, dir: -1 };
  };

  /** Strong reversal band at `ms` (null while the feature is off or there is no open candle). Uses only what is known at `ms`. */
  const reversalAt = (cryptoStart: number, ms: number): ReversalInfo | null => {
    if (!reversalEnabled(cfg)) return null;
    const peak = dayPeakAt(cryptoStart, ms);
    if (!peak) return null;
    const mv = dayMovePct(cryptoStart, ms);
    const fromPct = cfg.reversal.fromPct;
    const toPct = cfg.reversal.toMode === 'manual' ? cfg.reversal.toPct : Math.max(Math.abs(peak.pct), fromPct);
    const a = mv === null ? null : Math.abs(mv);
    return { peak, movePct: mv, fromPct, toPct, active: a !== null && a >= fromPct - EPS && a <= toPct + EPS };
  };

  const volumeBaseline = (calDayStart: number): number | null => {
    const vols: number[] = [];
    for (let k = 1; k <= BASELINE_DAYS; k++) {
      const w = dayWindows(calDayStart - k * DAY_MS, nowMs);
      if (w.london.complete && w.us.complete) vols.push(w.london.volume + w.us.volume);
    }
    if (vols.length < MIN_BASELINE_DAYS) return null;
    vols.sort((a, b) => a - b);
    const mid = Math.floor(vols.length / 2);
    return vols.length % 2 ? vols[mid] : (vols[mid - 1] + vols[mid]) / 2;
  };

  const isLowVolume = (calDayStart: number, asOfMs: number): boolean => {
    if (cfg.lowVolumeRatio <= 0) return false;
    const w = dayWindows(calDayStart, asOfMs);
    if (!w.london.complete || !w.us.complete) return false;
    const base = volumeBaseline(calDayStart);
    return base !== null && base > 0 && w.london.volume + w.us.volume < base * cfg.lowVolumeRatio;
  };

  /**
   * `tod` = Tehran wall-clock minutes counted from 00:00 of the date the crypto day opened: 210 (03:30) ... 1650 (27:30).
   * Everything from 24:00 to 27:30 (00:00-03:30 Tehran) is the tail of the previous day and is always >= lateStart -> dead.
   */
  const isDead = (tod: number) => (tod >= cfg.dead.start && tod < cfg.dead.end) || tod >= cfg.dead.lateStart;

  function classifyDeadOrNoData(
    base: Omit<SignalDayInfo, 'state' | 'dayClass' | 'dayMovePct' | 'tendency'>,
    cryptoStart: number,
    T: number,
  ): SignalDayInfo {
    const mv = dayMovePct(cryptoStart, T);
    if (mv === null) return { ...base, state: 'NO_DATA', dayClass: null, dayMovePct: null, tendency: null };
    return {
      ...base,
      state: 'FINAL',
      dayClass: classifyMove(mv, cfg.thresholdPct, cfg.strongPct),
      dayMovePct: mv,
      tendency: null,
    };
  }

  /**
   * `dayBasis`: NEUTRAL / POWER / STRONG follow the BTC move since the day open at the signal time (the day-% thermometer).
   * VERY_STRONG / MIXED keep coming from the London + US sessions (market thermometer) and are never overridden.
   */
  const withDayBasis = (info: SignalDayInfo, cryptoStart: number, T: number): SignalDayInfo => {
    if (!cfg.dayBasis || info.state !== 'FINAL' || !info.dayClass) return info;
    if (info.dayClass === 'VERY_STRONG' || info.dayClass === 'MIXED') return info;
    const mv = dayMovePct(cryptoStart, T);
    if (mv === null) return info;
    return { ...info, dayClass: classifyMove(mv, cfg.thresholdPct, cfg.strongPct), dayMovePct: mv };
  };

  /**
   * Locked mode: windows measured against global nowMs so past days become FINAL with full London+US.
   * Day power / day-move open = crypto day (03:30 Tehran).
   */
  function classifyLockedRaw(signalMs: number): SignalDayInfo {
    const T = roundToSecond(signalMs);
    const cryptoStart = cryptoDayStart(T);
    const calDayStart = cryptoCalendarStart(T);
    const tod = (T - calDayStart) / MINUTE_MS;
    const dead = isDead(tod);
    const w = dayWindows(calDayStart, nowMs);
    const base = {
      dayKey: cryptoDayKey(T),
      dayStart: cryptoStart,
      deadHours: dead,
      lowVolume: isLowVolume(calDayStart, nowMs),
      londonPct: w.london.movePct,
      usPct: w.us.movePct,
      reversal: reversalAt(cryptoStart, T),
    };

    // dead hours: classic = class from the move since day open; with `deadUsesDayClass` and both sessions closed = the real day class
    if (dead && !(cfg.deadUsesDayClass && w.london.complete && w.us.complete)) return classifyDeadOrNoData(base, cryptoStart, T);

    if (w.london.complete && w.us.complete) {
      return {
        ...base,
        state: 'FINAL',
        dayClass: classifyWindows(w.london.movePct, w.us.movePct, cfg.thresholdPct, cfg.strongPct),
        dayMovePct: dayMovePct(cryptoStart, T),
        tendency: null,
      };
    }
    if (w.london.missing || w.us.missing) {
      return { ...base, state: 'NO_DATA', dayClass: null, dayMovePct: null, tendency: null };
    }

    const mv = dayMovePct(cryptoStart, nowMs);
    return {
      ...base,
      state: 'PENDING',
      dayClass: null,
      dayMovePct: mv,
      tendency: tendencyOf(mv, cfg.thresholdPct),
    };
  }

  /**
   * Executable mode: only info known at signal time T.
   * - dead hours → move from crypto open to T
   * - both windows closed by T → full classifyWindows
   * - only some windows closed by T → classifyWindows on completed ones only
   * - none closed yet → move crypto open → T → POWER / NEUTRAL
   * Never PENDING when price data exists.
   */
  function classifyExecutableRaw(signalMs: number): SignalDayInfo {
    const T = roundToSecond(signalMs);
    const asOf = Math.min(T, nowMs);
    const cryptoStart = cryptoDayStart(T);
    const calDayStart = cryptoCalendarStart(T);
    const tod = (T - calDayStart) / MINUTE_MS;
    const dead = isDead(tod);
    const w = dayWindows(calDayStart, asOf);
    const base = {
      dayKey: cryptoDayKey(T),
      dayStart: cryptoStart,
      deadHours: dead,
      lowVolume: isLowVolume(calDayStart, asOf),
      londonPct: w.london.movePct,
      usPct: w.us.movePct,
      reversal: reversalAt(cryptoStart, T),
    };

    if (dead && !(cfg.deadUsesDayClass && w.london.complete && w.us.complete)) return classifyDeadOrNoData(base, cryptoStart, T);

    // a window that is already closed at T but has a gap in its candles can never be guessed -> NO_DATA (same rule as locked mode)
    if (w.london.missing || w.us.missing) {
      return { ...base, state: 'NO_DATA', dayClass: null, dayMovePct: null, tendency: null };
    }

    // `partialWindows`: a window that has started counts with its move SO FAR (known at T) — otherwise only closed windows count
    const londonDone = w.london.complete || (cfg.partialWindows && !dead) ? w.london.movePct : null;
    const usDone = w.us.complete || (cfg.partialWindows && !dead) ? w.us.movePct : null;

    // at least one window counts at T: classify with it (US still open / not started -> only London counts)
    if (londonDone !== null || usDone !== null) {
      return {
        ...base,
        state: 'FINAL',
        dayClass: classifyWindows(londonDone, usDone, cfg.thresholdPct, cfg.strongPct),
        dayMovePct: dayMovePct(cryptoStart, T),
        tendency: null,
      };
    }

    // no window closed yet: only the move since the crypto-day open is known
    return classifyDeadOrNoData(base, cryptoStart, T);
  }

  /**
   * Whole-day record for the history table / thermometer: London + US moves of the crypto day that opened at `cryptoStart`
   * (00:00 UTC), its locked class once both windows are closed, and the day's net move from open to close.
   */
  function dayReport(cryptoStart: number): DayReport {
    const calDayStart = cryptoCalendarStart(cryptoStart);
    const w = dayWindows(calDayStart, nowMs);
    const complete = w.london.complete && w.us.complete;
    const endMs = Math.min(cryptoStart + DAY_MS - 1, nowMs);
    return {
      dayKey: cryptoDayKey(cryptoStart),
      dayStart: cryptoStart,
      londonPct: w.london.movePct,
      usPct: w.us.movePct,
      state: w.london.missing || w.us.missing ? 'NO_DATA' : complete ? 'FINAL' : 'PENDING',
      dayClass: complete ? classifyWindows(w.london.movePct, w.us.movePct, cfg.thresholdPct, cfg.strongPct) : null,
      dayMovePct: dayMovePct(cryptoStart, endMs),
      lowVolume: isLowVolume(calDayStart, nowMs),
    };
  }

  function classifyLocked(signalMs: number): SignalDayInfo {
    const T = roundToSecond(signalMs);
    return withDayBasis(classifyLockedRaw(signalMs), cryptoDayStart(T), T);
  }

  function classifyExecutable(signalMs: number): SignalDayInfo {
    const T = roundToSecond(signalMs);
    return withDayBasis(classifyExecutableRaw(signalMs), cryptoDayStart(T), T);
  }

  function classify(signalMs: number, mode: ClassifyMode = 'locked'): SignalDayInfo {
    return mode === 'executable' ? classifyExecutable(signalMs) : classifyLocked(signalMs);
  }

  function live(): LiveStatus {
    const infoExec = classifyExecutable(nowMs);
    const infoLocked = classifyLocked(nowMs);
    const calDayStart = cryptoCalendarStart(nowMs);
    const w = dayWindows(calDayStart, nowMs);

    let price: number | null = null;
    for (let t = Math.floor(nowMs / STEP_MS) * STEP_MS, i = 0; i < 6; i++, t -= STEP_MS) {
      const c = idx.get(t);
      if (c) { price = c.close; break; }
    }

    let pick: LiveStatus['pick'] = 'WAIT';
    let approximate = false;

    const rvPick = reversalPickOf(infoExec, cfg);
    if (rvPick !== null) {
      pick = rvPick; // a strong reversal point is known right now: nothing to wait for
    } else if (infoExec.state === 'FINAL' && infoExec.dayClass) {
      pick = selectionFor(cfg, infoExec.dayClass, infoExec.deadHours);
      approximate = infoLocked.state === 'PENDING';
    } else if (infoLocked.state === 'PENDING' && infoLocked.tendency) {
      approximate = true;
      pick = selectionFor(cfg, infoLocked.tendency === 'FLAT' ? 'NEUTRAL' : 'POWER', infoLocked.deadHours);
    }

    // Card: show locked progress of windows while day is open; otherwise executable final info.
    const info = infoLocked.state === 'PENDING' ? infoLocked : infoExec;

    return {
      nowMs,
      info,
      price,
      londonComplete: w.london.complete,
      usComplete: w.us.complete,
      pick,
      approximate,
      dayPeak: dayPeakAt(cryptoDayStart(nowMs), nowMs),
      reversal: infoExec.reversal,
    };
  }

  return { classify, classifyLocked, classifyExecutable, dayReport, dayPeakAt, live, candleCount: idx.size };
}

export type DayAnalyzer = ReturnType<typeof createDayAnalyzer>;
