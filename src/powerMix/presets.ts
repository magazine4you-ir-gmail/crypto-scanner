// Power Mix — named setting presets ("bearish market", "strong bearish", …). PURE helpers + a tiny localStorage wrapper.
// Presets live in THIS browser only (like the personal override); nothing is sent anywhere.
import { DEFAULT_POWER_MIX_CONFIG, sanitizeConfig, type PowerMixConfig } from './config';

export interface MixPreset {
  id: string;
  name: string;
  config: PowerMixConfig;
  savedAt: number;
}

export const PRESETS_KEY = 'pm_mix_presets_v1';
export const MAX_PRESETS = 30;
export const MAX_NAME = 40;

/** Ready-made names the user can tap to save the current settings under (any custom name works too). */
export const SUGGESTED_PRESET_NAMES: { fa: string; en: string }[] = [
  { fa: 'بازار صعودی', en: 'Bullish market' },
  { fa: 'بازار نزولی', en: 'Bearish market' },
  { fa: 'بازار خنثی', en: 'Neutral market' },
  { fa: 'نزولی شدید', en: 'Strong bearish' },
  { fa: 'نزولی ضعیف', en: 'Weak bearish' },
  { fa: 'صعودی شدید', en: 'Strong bullish' },
  { fa: 'صعودی ضعیف', en: 'Weak bullish' },
];

export const cleanName = (n: string): string => n.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);

/** Save (or replace the preset with the same name, ignoring case). Returns the new list, newest first. */
export function upsertPreset(list: MixPreset[], name: string, config: PowerMixConfig, now = Date.now()): MixPreset[] {
  const nm = cleanName(name);
  if (!nm) return list;
  const key = nm.toLowerCase();
  const old = list.find((p) => p.name.toLowerCase() === key);
  const next: MixPreset = { id: old?.id ?? `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: nm, config: sanitizeConfig(config), savedAt: now };
  return [next, ...list.filter((p) => p.id !== next.id)].slice(0, MAX_PRESETS);
}

export const removePreset = (list: MixPreset[], id: string): MixPreset[] => list.filter((p) => p.id !== id);

/** Parse stored JSON defensively: bad entries are dropped, configs are re-sanitised against the defaults. */
export function parsePresets(raw: string | null, base: PowerMixConfig = DEFAULT_POWER_MIX_CONFIG): MixPreset[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw) as unknown;
    if (!Array.isArray(arr)) return [];
    const out: MixPreset[] = [];
    for (const x of arr) {
      const o = x as Partial<MixPreset> | null;
      if (!o || typeof o.id !== 'string' || typeof o.name !== 'string' || !cleanName(o.name)) continue;
      out.push({ id: o.id, name: cleanName(o.name), config: sanitizeConfig(o.config, base), savedAt: typeof o.savedAt === 'number' ? o.savedAt : 0 });
    }
    return out.slice(0, MAX_PRESETS);
  } catch {
    return [];
  }
}

export function loadPresets(base?: PowerMixConfig): MixPreset[] {
  try {
    return parsePresets(localStorage.getItem(PRESETS_KEY), base);
  } catch {
    return [];
  }
}

export function storePresets(list: MixPreset[]): boolean {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}
