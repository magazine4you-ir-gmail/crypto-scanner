import { describe, expect, it, vi } from 'vitest';

vi.mock('@/services/supabaseClient', () => ({ supabase: {} }));

import type { SignalOutcome } from '@/services/outcomeService';
import type { ReverseOutcome } from '@/services/reverseOutcomeService';
import { FALLBACK_PUBLIC_CONFIG } from '@/reversePlus/fallbackConfig';
import { defaultPrefs } from '@/reversePlus/scenarioPrefs';
import { labTrade } from '../tradeCalc';
import { createDayAnalyzer } from '../dayPower';
import { isValidConfig, sanitizeConfig } from '../config';
import { buildMixRows, type MixPair, type MixRow } from '../mix';
import { autoTuneThresholds } from '../thresholdTune';
import { DAY0, dayWithMoves, tehran } from './helpers';

const DAY = 86_400_000;
let n = 0;
function pair(signalMs: number, win: boolean): MixPair {
  const id = `t${++n}`;
  const base = {
    symbol: 'ETHUSDT', base_asset: 'ETH', timeframe: '1h', score: 70, price_at_signal: 100, entry_low: null, entry_high: null, risk_reward: 2,
    signal_at: new Date(signalMs).toISOString(), candle_close_time: new Date(signalMs).toISOString(), exit_price: null, exit_at: null,
    pnl_gross_pct: null, bars_held: 3, source: 'auto_scan', notes: null, target2: null,
  };
  const st = win ? 'WIN' : 'LOSS';
  const rs = win ? 'LOSS' : 'WIN';
  const original = { ...base, id, signal_type: 'BUY', stop_loss: 95, target1: 110, status: st, pnl_pct: win ? 9 : -4.5, r_multiple: win ? 1.8 : -1 } as SignalOutcome;
  const reverse = { ...base, id: `r${n}`, origin_outcome_id: id, signal_type: 'SELL', origin_signal_type: 'BUY', stop_loss: 110, target1: 95, status: rs, pnl_pct: rs === 'WIN' ? 4.5 : -9, r_multiple: rs === 'WIN' ? 0.5 : -1, origin: { status: st, pnl_pct: original.pnl_pct, r_multiple: original.r_multiple } } as unknown as ReverseOutcome;
  return { original, reverse };
}

const ctx = { cfg: FALLBACK_PUBLIC_CONFIG, prefs: defaultPrefs(FALLBACK_PUBLIC_CONFIG), backtests: new Map() };
const tradesOf = (r: MixRow) => ({ original: labTrade('original', r.original, ctx), reverse: labTrade('reverse', r.reverse, ctx) });

describe('thresholds auto-tune', () => {
  // 20 days: moves of ~2.5 % (strong-ish) with winning originals in the afternoon
  const days = Array.from({ length: 20 }, (_, i) => DAY0 + i * DAY);
  const candles = days.flatMap((d) => dayWithMoves(d, 1.4, 1.2));
  const pairs = days.map((d, i) => pair(tehran(d, 20, 0), i % 5 !== 0));
  const now = tehran(DAY0, 23, 0) + 25 * DAY;
  const evaluate = (c: ReturnType<typeof sanitizeConfig>) => buildMixRows(pairs, createDayAnalyzer(candles, c, now));

  it('returns a valid config, tries many levels and reports progress', async () => {
    const seen: number[] = [];
    const res = await autoTuneThresholds({ base: sanitizeConfig({}), evaluate, tradesOf, mode: 'executable', onProgress: (d) => seen.push(d) });
    expect(res).not.toBeNull();
    expect(isValidConfig(res!.config)).toBe(true);
    expect(res!.tested).toBeGreaterThan(20);
    expect(seen.length).toBeGreaterThan(20);
    expect(res!.reliable).toBe(true);
    expect(res!.best.closed).toBeGreaterThanOrEqual(8);
  });

  it('can be cancelled', async () => {
    const res = await autoTuneThresholds({ base: sanitizeConfig({}), evaluate, tradesOf, mode: 'executable', isCancelled: () => true });
    expect(res).toBeNull();
  });

  it('keeps the old levels when there are too few closed trades', async () => {
    const few = (c: ReturnType<typeof sanitizeConfig>) => buildMixRows(pairs.slice(0, 2), createDayAnalyzer(candles, c, now));
    const base = sanitizeConfig({ thresholdPct: 1.7 });
    const res = await autoTuneThresholds({ base, evaluate: few, tradesOf, mode: 'executable' });
    expect(res!.reliable).toBe(false);
    expect(res!.config.thresholdPct).toBe(1.7);
  });
});
