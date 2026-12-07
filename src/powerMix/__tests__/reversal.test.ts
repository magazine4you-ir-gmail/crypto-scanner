import { describe, expect, it } from 'vitest';
import { sanitizeConfig, selectionFor, DEFAULT_POWER_MIX_CONFIG } from '../config';
import { createDayAnalyzer, reversalPickOf } from '../dayPower';
import { pickSide } from '../mix';
import { DAY_MS } from '../tehranTime';
import { DAY0, dayWithMoves, makeDay, hm, tehran } from './helpers';

const P = 100_000;
const NOW = DAY0 + 2 * DAY_MS;
/** crypto day opens 03:30 Tehran; BTC falls to -10 % by 10:00, bounces to -9.2 % by 12:00 and stays there */
const crash = () => makeDay(DAY0, [[0, P], [hm(3, 30), P], [hm(10, 0), P * 0.9], [hm(12, 0), P * 0.908], [1440, P * 0.908]]);
const on = (extra: object = {}) =>
  sanitizeConfig({ thresholdPct: 1.6, strongPct: 3.2, selection: { REVERSAL: 'reverse' }, reversal: { fromPct: 9, toMode: 'auto', toPct: 12 }, ...extra });

describe('strong reversal band (top of the BTC day-% thermometer)', () => {
  it('is off (null) while the pick is "by class", and then changes nothing', () => {
    const a = createDayAnalyzer(crash(), sanitizeConfig({ thresholdPct: 1.6, strongPct: 3.2 }), NOW);
    const info = a.classifyExecutable(tehran(DAY0, 13, 0));
    expect(info.reversal).toBeNull();
    expect(info.dayClass).toBe('STRONG');
  });

  it('auto ceiling: active from the start of the band up to the recorded extreme (up OR down)', () => {
    const cfg = on();
    const a = createDayAnalyzer(crash(), cfg, NOW);
    expect(a.classifyExecutable(tehran(DAY0, 7, 0)).reversal?.active).toBe(false); // about -5 %: still plain "strong"
    const late = a.classifyExecutable(tehran(DAY0, 13, 0)); // -9.2 %
    expect(late.reversal?.peak.pct).toBeLessThan(-9.9);
    expect(late.reversal?.active).toBe(true);
    expect(reversalPickOf(late, cfg)).toBe('reverse');
    expect(pickSide(late, cfg, false)).toBe('reverse');
    expect(pickSide(late, cfg, true)).toBe('original'); // the verification switch flips it
  });

  it('manual ceiling: only the chosen band (e.g. 9 to 10 %)', () => {
    const band = on({ reversal: { fromPct: 9, toMode: 'manual', toPct: 9.5 } });
    const a = createDayAnalyzer(crash(), band, NOW);
    expect(a.classifyExecutable(tehran(DAY0, 13, 0)).reversal?.active).toBe(true); // -9.2 inside 9..9.5
    const tight = on({ reversal: { fromPct: 9, toMode: 'manual', toPct: 9.1 } });
    expect(createDayAnalyzer(crash(), tight, NOW).classifyExecutable(tehran(DAY0, 13, 0)).reversal?.active).toBe(false); // above the ceiling
  });

  it('uses nothing from the future', () => {
    const a = createDayAnalyzer(crash(), on(), NOW);
    expect(a.classifyLocked(tehran(DAY0, 5, 0)).reversal?.active).toBe(false);
  });

  it('priority: reversal > dead hours > class; a manual ceiling never sits below the start', () => {
    const c = sanitizeConfig({ selection: { DEAD: 'none', REVERSAL: 'reverse', NEUTRAL: 'original' } });
    expect(selectionFor(c, 'NEUTRAL', true, true)).toBe('reverse');
    expect(selectionFor(c, 'NEUTRAL', true, false)).toBe('none');
    expect(selectionFor(c, 'NEUTRAL', false, false)).toBe('original');
    expect(sanitizeConfig({ reversal: { fromPct: 9, toMode: 'manual', toPct: 4 } }).reversal.toPct).toBe(9);
  });
});

describe('class by BTC day-% (dayBasis)', () => {
  const calm = makeDay(DAY0, [[0, P], [hm(3, 30), P], [hm(10, 0), P * 1.01], [hm(13, 0), P * 1.02], [hm(17, 0), P * 1.05], [1440, P * 1.05]]);
  const cfg = (extra: object = {}) => sanitizeConfig({ thresholdPct: 1.6, strongPct: 3.2, ...extra });
  it('neutral -> power -> strong follows the move at the signal time', () => {
    const a = createDayAnalyzer(calm, cfg(), NOW);
    expect(a.classifyExecutable(tehran(DAY0, 9, 0)).dayClass).toBe('NEUTRAL'); // < 1.6 %
    expect(a.classifyExecutable(tehran(DAY0, 14, 0)).dayClass).toBe('POWER'); // between 1.6 and 3.2
    expect(a.classifyExecutable(tehran(DAY0, 20, 0)).dayClass).toBe('STRONG'); // >= 3.2
  });
  it('very strong / mixed direction still come from London + US', () => {
    const aligned = dayWithMoves(DAY0, 3, 3);
    expect(createDayAnalyzer(aligned, cfg(), NOW).classifyExecutable(tehran(DAY0, 20, 0)).dayClass).toBe('VERY_STRONG');
    const mixed = dayWithMoves(DAY0, 3, -3);
    expect(createDayAnalyzer(mixed, cfg(), NOW).classifyExecutable(tehran(DAY0, 20, 0)).dayClass).toBe('MIXED');
  });
  it('dayBasis off = the older session model', () => {
    const a = createDayAnalyzer(calm, cfg({ dayBasis: false }), NOW);
    expect(DEFAULT_POWER_MIX_CONFIG.dayBasis).toBe(true);
    expect(a.classifyExecutable(tehran(DAY0, 20, 0)).dayClass).not.toBeNull();
  });
});

describe('very strong / mixed direction can be reached', () => {
  const now = tehran(DAY0, 23, 0) + DAY_MS;
  it('partialWindows: the US move so far counts while the session runs', () => {
    const candles = dayWithMoves(DAY0, 3, 3);
    const t = tehran(DAY0, 18, 0);
    const base = { thresholdPct: 1.4, dayBasis: false };
    expect(createDayAnalyzer(candles, sanitizeConfig(base), now).classifyExecutable(t).dayClass).toBe('POWER');
    expect(createDayAnalyzer(candles, sanitizeConfig({ ...base, partialWindows: true }), now).classifyExecutable(t).dayClass).toBe('VERY_STRONG');
    const mixed = dayWithMoves(DAY0, 3, -3);
    expect(createDayAnalyzer(mixed, sanitizeConfig({ ...base, partialWindows: true }), now).classifyExecutable(t).dayClass).toBe('MIXED');
  });
  it('deadUsesDayClass: evening dead-hours signals take the real day class', () => {
    const candles = dayWithMoves(DAY0, 3, 3);
    const t = tehran(DAY0, 22, 0);
    expect(createDayAnalyzer(candles, sanitizeConfig({}), now).classifyExecutable(t).dayClass).not.toBe('VERY_STRONG');
    const info = createDayAnalyzer(candles, sanitizeConfig({ deadUsesDayClass: true }), now).classifyExecutable(t);
    expect(info).toMatchObject({ dayClass: 'VERY_STRONG', deadHours: true });
  });
});
