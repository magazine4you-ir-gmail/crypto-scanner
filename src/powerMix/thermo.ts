// Power Mix — market "thermometer" (PURE: no network, no storage).
//   * Thermometer 1 (readThermo, basis 'auto')  = MARKET POWER: London move + US move (sessions that have started count with their move so far).
//     Only while neither session has started does it fall back to the BTC move since day open (source = 'DAY').
//   * Thermometer 2 (readThermo, basis 'day')   = the plain BTC % since the crypto-day open (03:30 Tehran).
// They used to show the same number (the day move) because the value was always the day move; now they differ.

import type { PowerMixConfig } from './config';
import type { SignalDayInfo } from './dayPower';

export type ThermoZone = 'NEUTRAL' | 'MODERATE' | 'STRONG' | 'EXTREME';

export interface ThermoReading {
  /** Primary: signed % move of BTC from crypto-day open (03:30 Tehran) */
  value: number | null;
  /** Analytical: London + US net % */
  sessionSum: number | null;
  /** what `value` is: the London+US sessions, the BTC move since day open, or nothing yet */
  source: 'SESSIONS' | 'DAY' | 'NONE';
  zone: ThermoZone;
  direction: 'BULL' | 'BEAR' | 'FLAT';
  /** Both sessions strong and opposite direction */
  conflict: boolean;
}

export function thermoLevels(cfg: Pick<PowerMixConfig, 'thresholdPct' | 'strongPct'>): {
  power: number;
  strong: number;
  extreme: number;
} {
  const power = cfg.thresholdPct;
  const strong = cfg.strongPct > 0 ? cfg.strongPct : power * 2;
  return { power, strong, extreme: strong * 1.5 };
}

export function sessionSum(info: Pick<SignalDayInfo, 'londonPct' | 'usPct'>): number | null {
  const { londonPct: l, usPct: u } = info;
  if (l === null && u === null) return null;
  return (l ?? 0) + (u ?? 0);
}

export function primaryValue(info: Pick<SignalDayInfo, 'dayMovePct'>): number | null {
  return info.dayMovePct;
}

export type ThermoBasis = 'auto' | 'day';

export function readThermo(
  info: Pick<SignalDayInfo, 'londonPct' | 'usPct' | 'dayMovePct' | 'deadHours'>,
  cfg: Pick<PowerMixConfig, 'thresholdPct' | 'strongPct'>,
  basis: ThermoBasis = 'auto',
): ThermoReading {
  const sess = sessionSum(info);
  const day = primaryValue(info);
  const useSessions = basis === 'auto' && sess !== null;
  const value = useSessions ? sess : day;
  const source: ThermoReading['source'] = value === null ? 'NONE' : useSessions ? 'SESSIONS' : 'DAY';
  const lv = thermoLevels(cfg);

  const l = info.londonPct;
  const u = info.usPct;
  const conflict =
    !info.deadHours &&
    l !== null &&
    u !== null &&
    Math.abs(l) >= lv.power &&
    Math.abs(u) >= lv.power &&
    Math.sign(l) !== Math.sign(u);

  if (value === null) {
    return { value: null, sessionSum: sess, source, zone: 'NEUTRAL', direction: 'FLAT', conflict: false };
  }

  const a = Math.abs(value);
  const zone: ThermoZone =
    a >= lv.strong ? (a >= lv.extreme ? 'EXTREME' : 'STRONG') : a >= lv.power ? 'MODERATE' : 'NEUTRAL';

  const direction: ThermoReading['direction'] =
    zone === 'NEUTRAL' ? 'FLAT' : value > 0 ? 'BULL' : 'BEAR';

  return { value, sessionSum: sess, source, zone, direction, conflict };
}

export function needlePosition(
  value: number | null,
  cfg: Pick<PowerMixConfig, 'thresholdPct' | 'strongPct'>,
): number {
  if (value === null) return 0.5;
  const span = thermoLevels(cfg).extreme * 1.15;
  return Math.min(1, Math.max(0, 0.5 + value / (2 * span)));
}
