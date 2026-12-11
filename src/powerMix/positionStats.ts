// Power Mix — statistics by POSITION (buy / sell) for one set of trades. PURE.
//
// "Position" = the direction of the trade that is really taken. For a reverse trade that is the direction of the reverse trade
// (original BUY -> reverse SELL), which is what `trade.outcome.signal_type` holds on both sides.
// NO_ENTRY / UNKNOWN trades are not positions (never entered / undecidable) and are not counted.
// profit / loss: WIN and LOSS follow the lab status; an EXPIRED trade follows the sign of its final net result.
import type { MixTrade } from './tradeCalc';

export interface PositionSide {
  /** positions that were really entered: open + closed */
  total: number;
  profit: number;
  loss: number;
  /** still running */
  open: number;
  /** closed with exactly zero / unknown result */
  flat: number;
  /** sum of net USDT of closed trades */
  netUsd: number;
  /** sum of net % (of position value) of closed trades */
  totalPnlPct: number;
}

export interface PositionStats { buy: PositionSide; sell: PositionSide }

export type Leader = 'BUY' | 'SELL' | 'EQUAL' | 'NONE';
export interface PositionVerdict {
  /** which direction happened more often */
  frequency: Leader;
  /** which direction has the higher profit share of its decided (profit + loss) positions */
  winRate: Leader;
  /** which direction has the higher net USDT */
  net: Leader;
}

const emptySide = (): PositionSide => ({ total: 0, profit: 0, loss: 0, open: 0, flat: 0, netUsd: 0, totalPnlPct: 0 });

function resultSign(t: MixTrade): -1 | 0 | 1 {
  const v = t.netUsd ?? t.pnlPct ?? t.r;
  if (v === null || v === 0) return 0;
  return v > 0 ? 1 : -1;
}

export function computePositionStats(trades: MixTrade[]): PositionStats {
  const out: PositionStats = { buy: emptySide(), sell: emptySide() };
  for (const t of trades) {
    const s = t.outcome.signal_type === 'BUY' ? out.buy : t.outcome.signal_type === 'SELL' ? out.sell : null;
    if (!s) continue;
    if (t.status === 'OPEN') { s.total++; s.open++; continue; }
    if (t.status !== 'WIN' && t.status !== 'LOSS' && t.status !== 'EXPIRED') continue; // NO_ENTRY / UNKNOWN
    s.total++;
    s.netUsd += t.netUsd ?? 0;
    s.totalPnlPct += t.pnlPct ?? 0;
    if (t.status === 'WIN') s.profit++;
    else if (t.status === 'LOSS') s.loss++;
    else {
      const sg = resultSign(t);
      if (sg > 0) s.profit++;
      else if (sg < 0) s.loss++;
      else s.flat++;
    }
  }
  return out;
}

function lead(a: number, b: number, eps = 1e-9): Leader {
  if (Math.abs(a - b) <= eps) return 'EQUAL';
  return a > b ? 'BUY' : 'SELL';
}

export function positionVerdict(p: PositionStats): PositionVerdict {
  if (p.buy.total + p.sell.total === 0) return { frequency: 'NONE', winRate: 'NONE', net: 'NONE' };
  const dec = (s: PositionSide) => s.profit + s.loss;
  const rate = (s: PositionSide) => (dec(s) > 0 ? s.profit / dec(s) : null);
  const rb = rate(p.buy), rs = rate(p.sell);
  const closed = (s: PositionSide) => s.total - s.open;
  return {
    frequency: lead(p.buy.total, p.sell.total),
    winRate: rb === null || rs === null ? 'NONE' : lead(rb, rs, 1e-6),
    net: closed(p.buy) + closed(p.sell) === 0 ? 'NONE' : lead(p.buy.netUsd, p.sell.netUsd, 1e-6),
  };
}
