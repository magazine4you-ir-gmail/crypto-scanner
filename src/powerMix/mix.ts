// Power Mix — pairing, side selection and the three statistic sets (original only | reverse only | smart mix). PURE.
//
// Every Signal Lab trade has exactly ONE mirrored Reverse Lab trade (1:1), so a signal is a PAIR. The smart mix keeps, per signal,
// the side that the day class of ITS generation time selects. Nothing here changes how signals are generated or resolved.
//
// MixMode:
//   locked      — day class after US window closes (may use end-of-day knowledge for earlier signals)
//   executable  — day class using only data known at signal time
import type { SignalOutcome } from '@/services/outcomeService';
import type { ReverseOutcome } from '@/services/reverseOutcomeService';
import { selectionFor, type DayClass, type PowerMixConfig, type SidePick } from './config';
import { reversalPickOf, type DayAnalyzer, type SignalDayInfo } from './dayPower';
import type { MixTrade, TradePair } from './tradeCalc';

export interface MixPair { reverse: ReverseOutcome; original: SignalOutcome }

export interface MixRow extends MixPair {
  id: string;
  signalMs: number;
  /** end-of-day / locked classification (may be PENDING while the day is open) */
  day: SignalDayInfo;
  /** classification using only info available at signalMs — always FINAL or NO_DATA, never PENDING */
  dayExec: SignalDayInfo;
}

export type DayFilter = 'ALL' | DayClass | 'DEAD' | 'PENDING' | 'REVERSAL';
export type MixView = 'MIX' | 'ORIGINAL' | 'REVERSE';
export type MixMode = 'locked' | 'executable';
export type Side = 'original' | 'reverse';

/** The moment the signal was generated: its candle close, falling back to the registration time. */
export function signalTimeMs(r: { candle_close_time: string | null; signal_at: string }): number {
  return Date.parse(r.candle_close_time ?? r.signal_at);
}

export function buildMixRows(pairs: MixPair[], analyzer: DayAnalyzer): MixRow[] {
  const out: MixRow[] = [];
  for (const p of pairs) {
    const ms = signalTimeMs(p.original);
    if (!Number.isFinite(ms)) continue;
    out.push({
      ...p,
      id: p.reverse.id,
      signalMs: ms,
      day: analyzer.classifyLocked(ms),
      dayExec: analyzer.classifyExecutable(ms),
    });
  }
  return out;
}

export function dayOf(row: MixRow, mode: MixMode): SignalDayInfo {
  return mode === 'executable' ? row.dayExec : row.day;
}

/**
 * Side chosen by the day class (dead-hours signals use their own setting unless it is "by class");
 * the "verification" switch flips original <-> reverse. Pending / no-data days pick nothing.
 */
export function pickSide(day: SignalDayInfo, cfg: PowerMixConfig, invert: boolean): SidePick {
  // an active strong reversal point decides on its own (it needs no final day class)
  const rv = reversalPickOf(day, cfg);
  if (rv === null && (day.state !== 'FINAL' || !day.dayClass)) return 'none';
  const p = rv ?? selectionFor(cfg, day.dayClass as DayClass, day.deadHours);
  if (!invert) return p;
  return p === 'original' ? 'reverse' : p === 'reverse' ? 'original' : 'none';
}

export function matchesDayFilter(row: MixRow, f: DayFilter, mode: MixMode = 'locked'): boolean {
  const d = dayOf(row, mode);
  switch (f) {
    case 'ALL': return true;
    case 'DEAD': return d.deadHours;
    case 'PENDING': return d.state !== 'FINAL';
    case 'REVERSAL': return d.reversal?.active === true;
    default: return d.state === 'FINAL' && d.dayClass === f;
  }
}

export function outcomeOf(row: MixRow, side: Side): SignalOutcome {
  return side === 'original' ? row.original : row.reverse;
}

export interface MixViews {
  original: MixTrade[];
  reverse: MixTrade[];
  /** only signals whose day is final and whose class selects a side */
  mix: MixTrade[];
  /** signals left out of the mix: still pending / no BTC data / the class selects nothing */
  excluded: { pending: number; noData: number; none: number };
}

/** `trades` gives the trade model of a row (see tradeCalc.buildTradeBook); every row must have an entry. */
export function buildViews(rows: MixRow[], cfg: PowerMixConfig, invert: boolean, mode: MixMode, trades: (row: MixRow) => TradePair): MixViews {
  const v: MixViews = { original: [], reverse: [], mix: [], excluded: { pending: 0, noData: 0, none: 0 } };
  for (const r of rows) {
    const t = trades(r);
    v.original.push(t.original);
    v.reverse.push(t.reverse);
    const day = dayOf(r, mode);
    const p = pickSide(day, cfg, invert);
    if (p === 'original') v.mix.push(t.original);
    else if (p === 'reverse') v.mix.push(t.reverse);
    else if (reversalPickOf(day, cfg) !== null) v.excluded.none++; // the reversal point governs and selected nothing
    else if (day.state === 'PENDING') v.excluded.pending++;
    else if (day.state === 'NO_DATA') v.excluded.noData++;
    else v.excluded.none++;
  }
  return v;
}

/** Which side a row shows for the chosen view. Pending rows have no pick: they show the original so the card is never empty. */
export function displaySide(row: MixRow, view: MixView, cfg: PowerMixConfig, invert: boolean, mode: MixMode = 'locked'): Side | null {
  if (view === 'ORIGINAL') return 'original';
  if (view === 'REVERSE') return 'reverse';
  const day = dayOf(row, mode);
  const p = pickSide(day, cfg, invert);
  if (p !== 'none') return p;
  if (reversalPickOf(day, cfg) !== null) return null; // the reversal point selected nothing -> hidden
  return day.state === 'FINAL' ? null : 'original'; // class selects nothing -> hidden; pending / no data -> listed, clearly labelled
}
