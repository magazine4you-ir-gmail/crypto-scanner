import { describe, expect, it } from 'vitest';
import { DEFAULT_POWER_MIX_CONFIG, sanitizeConfig } from '../config';
import { MAX_PRESETS, parsePresets, removePreset, upsertPreset } from '../presets';

describe('mix presets', () => {
  const bear = sanitizeConfig({ thresholdPct: 1.2, strongPct: 3, selection: { NEUTRAL: 'none' } });
  it('saves under a name, replaces the same name (any case), newest first', () => {
    let l = upsertPreset([], 'نزولی شدید', bear, 1);
    l = upsertPreset(l, 'Bullish', DEFAULT_POWER_MIX_CONFIG, 2);
    expect(l.map((p) => p.name)).toEqual(['Bullish', 'نزولی شدید']);
    l = upsertPreset(l, 'bullish', bear, 3);
    expect(l).toHaveLength(2);
    expect(l[0].config.thresholdPct).toBe(1.2);
    expect(upsertPreset(l, '   ', bear)).toBe(l); // empty name -> nothing
  });
  it('removes by id and caps the list', () => {
    let l = upsertPreset([], 'a', bear, 1);
    l = removePreset(l, l[0].id);
    expect(l).toHaveLength(0);
    for (let i = 0; i < MAX_PRESETS + 5; i++) l = upsertPreset(l, `p${i}`, bear, i);
    expect(l).toHaveLength(MAX_PRESETS);
  });
  it('round-trips through JSON and survives garbage / missing new fields', () => {
    const l = upsertPreset([], 'x', bear, 5);
    expect(parsePresets(JSON.stringify(l))[0].config).toEqual(l[0].config);
    expect(parsePresets('not json')).toEqual([]);
    expect(parsePresets(JSON.stringify([{ id: 'i', name: 'old', config: { thresholdPct: 2 } }, { bad: 1 }]))).toHaveLength(1);
    expect(parsePresets(JSON.stringify([{ id: 'i', name: 'old', config: { thresholdPct: 2 } }]))[0].config.reversal.fromPct).toBeGreaterThan(0);
  });
});
