import { describe, expect, it } from 'vitest';
import { sanitizeConfig, selectionFor, reversalPeakLevel } from '../config';
import { createDayAnalyzer, reversalPickOf } from '../dayPower';
import { pickSide } from '../mix';
import { MINUTE_MS, DAY_MS } from '../tehranTime';
import { DAY0, dayWithMoves, makeDay, hm, tehran } from './helpers';

const P = 100_000;
const NOW = DAY0 + 2 * DAY_MS;
/** crypto day opens 03:30 Tehran; BTC climbs to +4 % at 10:00, then pulls back to +2.5 % by 12:00 and stays there */
const peakThenPullback = () =>
  makeDay(DAY0, [[0, P], [hm(3, 30), P], [hm(10, 0), P * 1.04], [hm(12, 0), P * 1.025], [1440, P * 1.025]]);
const on = (extra: object = {}) =>
  sanitizeConfig({ thresholdPct: 2, selection: { REVERSAL: 'reverse' }, reversal: { peakMode: 'auto', peakPct: 3, retracePct: 1 }, ...extra });

describe('strong reversal point', () => {
  it('is off (null) while the pick is "by class"', () => {
    const a = createDayAnalyzer(peakThenPullback(), sanitizeConfig({}), NOW);
    expect(a.classifyExecutable(tehran(DAY0, 13, 0)).reversal).toBeNull();
  });

  it('auto: records the day high and activates after the pullback', () => {
    const cfg = on();
    const a = createDayAnalyzer(peakThenPullback(), cfg, NOW);
    const early = a.classifyExecutable(tehran(DAY0, 9, 0)); // still rising: peak recorded, no pullback yet
    expect(early.reversal?.active).toBe(false);
    const late = a.classifyExecutable(tehran(DAY0, 13, 0));
    expect(late.reversal?.peak.pct).toBeCloseTo(4, 5);
    expect(late.reversal?.peak.atMs).toBe(DAY0 + hm(9, 30) * MINUTE_MS);
    expect(late.reversal?.retracePct).toBeCloseTo(1.5, 1);
    expect(late.reversal?.active).toBe(true);
    expect(reversalPickOf(late, cfg)).toBe('reverse');
    expect(pickSide(late, cfg, false)).toBe('reverse');
    expect(pickSide(late, cfg, true)).toBe('original'); // the verification switch flips it
  });

  it('needs the peak to be strong enough, and a big enough pullback', () => {
    const a = createDayAnalyzer(peakThenPullback(), on({ reversal: { peakMode: 'auto', peakPct: 6, retracePct: 1 } }), NOW);
    expect(a.classifyExecutable(tehran(DAY0, 13, 0)).reversal).toMatchObject({ qualifies: false, active: false });
    const b = createDayAnalyzer(peakThenPullback(), on({ reversal: { peakMode: 'auto', peakPct: 3, retracePct: 2 } }), NOW);
    expect(b.classifyExecutable(tehran(DAY0, 13, 0)).reversal?.active).toBe(false);
  });

  it('manual: the pullback is measured from the level the user fixed', () => {
    const cfg = on({ reversal: { peakMode: 'manual', peakPct: 3.5, retracePct: 1 } });
    const r = createDayAnalyzer(peakThenPullback(), cfg, NOW).classifyExecutable(tehran(DAY0, 13, 0)).reversal;
    expect(r?.refPct).toBeCloseTo(3.5, 5);
    expect(r?.retracePct).toBeCloseTo(1, 1);
    expect(r?.active).toBe(true);
  });

  it('works for a down-move too (the pullback is a bounce)', () => {
    const c = makeDay(DAY0, [[0, P], [hm(3, 30), P], [hm(10, 0), P * 0.96], [hm(12, 0), P * 0.975], [1440, P * 0.975]]);
    const r = createDayAnalyzer(c, on(), NOW).classifyExecutable(tehran(DAY0, 13, 0)).reversal;
    expect(r?.peak.dir).toBe(-1);
    expect(r?.active).toBe(true);
  });

  it('uses nothing from the future', () => {
    const cfg = on();
    const a = createDayAnalyzer(peakThenPullback(), cfg, NOW);
    expect(a.classifyLocked(tehran(DAY0, 9, 0)).reversal?.active).toBe(false); // the later pullback does not leak back
  });

  it('priority: reversal > dead hours > class; peak level follows the strong level when 0', () => {
    const c = sanitizeConfig({ selection: { DEAD: 'none', REVERSAL: 'reverse', NEUTRAL: 'original' } });
    expect(selectionFor(c, 'NEUTRAL', true, true)).toBe('reverse');
    expect(selectionFor(c, 'NEUTRAL', true, false)).toBe('none');
    expect(selectionFor(c, 'NEUTRAL', false, false)).toBe('original');
    expect(reversalPeakLevel(sanitizeConfig({ thresholdPct: 1.5, strongPct: 3 }))).toBe(3);
    expect(reversalPeakLevel(sanitizeConfig({ thresholdPct: 1.5 }))).toBe(3);
    expect(sanitizeConfig({ reversal: { peakMode: 'manual', peakPct: 0 } }).reversal.peakPct).toBeGreaterThan(0);
  });
});

describe('very strong / mixed direction can now be reached', () => {
  const now = tehran(DAY0, 23, 0) + DAY_MS;
  it('partialWindows: the US move so far counts while the session runs', () => {
    const candles = dayWithMoves(DAY0, 3, 3);
    const t = tehran(DAY0, 18, 0);
    expect(createDayAnalyzer(candles, sanitizeConfig({ thresholdPct: 1.4 }), now).classifyExecutable(t).dayClass).toBe('POWER');
    expect(createDayAnalyzer(candles, sanitizeConfig({ thresholdPct: 1.4, partialWindows: true }), now).classifyExecutable(t).dayClass).toBe('VERY_STRONG');
    const mixed = dayWithMoves(DAY0, 3, -3);
    expect(createDayAnalyzer(mixed, sanitizeConfig({ thresholdPct: 1.4, partialWindows: true }), now).classifyExecutable(t).dayClass).toBe('MIXED');
  });
  it('deadUsesDayClass: evening dead-hours signals take the real day class', () => {
    const candles = dayWithMoves(DAY0, 3, 3);
    const t = tehran(DAY0, 22, 0);
    expect(createDayAnalyzer(candles, sanitizeConfig({}), now).classifyExecutable(t).dayClass).toBe('POWER');
    const info = createDayAnalyzer(candles, sanitizeConfig({ deadUsesDayClass: true }), now).classifyExecutable(t);
    expect(info).toMatchObject({ dayClass: 'VERY_STRONG', deadHours: true });
  });
});
