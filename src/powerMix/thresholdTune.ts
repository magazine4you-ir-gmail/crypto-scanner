// Power Mix — auto-tune of the BTC day-% LEVELS (power threshold, strong threshold, reversal-band start) from closed trades.
// For every candidate the day classes are re-computed (the caller provides `evaluate`), the per-class picks are tuned with
// autoTuneSelection and the resulting mix is scored. Highest net USDT wins; ties: total R, then win rate.
// A fit on the past only — it does not promise anything about the future.
import { reversalEnabled, sanitizeConfig, type PowerMixConfig } from './config';
import { autoTuneSelection, DEFAULT_TUNE_METRICS, type AutoTuneResult, type TuneMetric } from './autoTune';
import type { MixMode, MixRow } from './mix';
import type { TradePair } from './tradeCalc';

export const THRESHOLD_GRID = [0.8, 1.0, 1.2, 1.4, 1.6, 1.8, 2.0, 2.4, 2.8];
export const STRONG_GRID = [2.0, 2.4, 2.8, 3.2, 3.6, 4.0, 5.0, 6.0];
export const REVERSAL_FROM_GRID = [4, 5, 6, 7, 8, 9, 10, 12];
/** a candidate needs at least this many closed mix trades to be eligible (smaller samples are noise) */
export const MIN_TUNE_CLOSED = 8;

export interface ThresholdCandidate {
  thresholdPct: number;
  strongPct: number;
  reversalFrom: number | null;
  netUsd: number;
  totalR: number;
  winRate: number;
  closed: number;
}

export interface ThresholdTuneResult {
  /** the base config with the winning levels AND the per-class picks tuned for them */
  config: PowerMixConfig;
  tune: AutoTuneResult;
  best: ThresholdCandidate;
  tested: number;
  /** false = no candidate reached MIN_TUNE_CLOSED trades; the base levels are returned unchanged */
  reliable: boolean;
  top: ThresholdCandidate[];
}

const better = (a: ThresholdCandidate, b: ThresholdCandidate): boolean =>
  a.netUsd !== b.netUsd ? a.netUsd > b.netUsd : a.totalR !== b.totalR ? a.totalR > b.totalR : a.winRate > b.winRate;

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

export async function autoTuneThresholds(args: {
  base: PowerMixConfig;
  evaluate: (cfg: PowerMixConfig) => MixRow[];
  tradesOf: (row: MixRow) => TradePair;
  mode: MixMode;
  metrics?: TuneMetric[];
  onProgress?: (done: number, total: number) => void;
  isCancelled?: () => boolean;
}): Promise<ThresholdTuneResult | null> {
  const { base, evaluate, tradesOf, mode, onProgress, isCancelled } = args;
  const metrics = args.metrics?.length ? args.metrics : DEFAULT_TUNE_METRICS;
  const rvOn = reversalEnabled(base);

  const pairs: { thr: number; strong: number }[] = [];
  for (const thr of THRESHOLD_GRID) {
    for (const strong of [0, ...STRONG_GRID]) if (strong === 0 || strong >= thr * 1.25) pairs.push({ thr, strong });
  }
  const total = pairs.length + (rvOn ? REVERSAL_FROM_GRID.length : 0);
  let done = 0;
  const all: ThresholdCandidate[] = [];
  const runs = new Map<string, { cfg: PowerMixConfig; tune: AutoTuneResult }>();
  const keyOf = (c: ThresholdCandidate) => `${c.thresholdPct}|${c.strongPct}|${c.reversalFrom ?? ''}`;

  const run = (cfg: PowerMixConfig, reversalFrom: number | null): ThresholdCandidate => {
    const rows = evaluate(cfg);
    const tune = autoTuneSelection(rows, tradesOf, mode, cfg, metrics);
    const cand: ThresholdCandidate = {
      thresholdPct: cfg.thresholdPct,
      strongPct: cfg.strongPct,
      reversalFrom,
      netUsd: tune.overall.netUsd,
      totalR: tune.overall.totalR,
      winRate: tune.overall.winRate,
      closed: tune.overall.closed,
    };
    all.push(cand);
    runs.set(keyOf(cand), { cfg, tune });
    return cand;
  };

  const state: { best: ThresholdCandidate | null } = { best: null };
  const consider = (c: ThresholdCandidate) => {
    if (c.closed >= MIN_TUNE_CLOSED && (!state.best || better(c, state.best))) state.best = c;
  };

  for (const p of pairs) {
    if (isCancelled?.()) return null;
    const cfg = sanitizeConfig({ ...base, thresholdPct: p.thr, strongPct: p.strong }, base);
    if (cfg.thresholdPct === p.thr && cfg.strongPct === p.strong) consider(run(cfg, null));
    onProgress?.(++done, total);
    await tick();
  }

  // stage 2 — only while the reversal band is on: where it should start (it must sit above the strong level)
  const b0 = state.best;
  if (rvOn && b0) {
    const strongLevel = b0.strongPct > 0 ? b0.strongPct : b0.thresholdPct * 2;
    for (const from of REVERSAL_FROM_GRID) {
      if (isCancelled?.()) return null;
      if (from > strongLevel) {
        const rv = { ...base.reversal, fromPct: from, toPct: Math.max(base.reversal.toPct, from) };
        const cfg = sanitizeConfig({ ...base, thresholdPct: b0.thresholdPct, strongPct: b0.strongPct, reversal: rv }, base);
        consider(run(cfg, from));
      }
      onProgress?.(++done, total);
      await tick();
    }
  }

  const winner = state.best;
  if (!winner) {
    const tune = autoTuneSelection(evaluate(base), tradesOf, mode, base, metrics);
    const o = tune.overall;
    const cand: ThresholdCandidate = {
      thresholdPct: base.thresholdPct,
      strongPct: base.strongPct,
      reversalFrom: rvOn ? base.reversal.fromPct : null,
      netUsd: o.netUsd,
      totalR: o.totalR,
      winRate: o.winRate,
      closed: o.closed,
    };
    return { config: { ...base, selection: tune.selection }, tune, best: cand, tested: all.length, reliable: false, top: [] };
  }
  const chosen = runs.get(keyOf(winner));
  if (!chosen) return null;
  const top = all
    .filter((c) => c.closed >= MIN_TUNE_CLOSED)
    .sort((a, b) => (better(a, b) ? -1 : 1))
    .slice(0, 5);
  return { config: { ...chosen.cfg, selection: chosen.tune.selection }, tune: chosen.tune, best: winner, tested: all.length, reliable: true, top };
}
