import { describe, expect, it } from 'vitest';
import { computePositionStats, positionVerdict } from '../positionStats';
import type { MixTrade, TradeStatus } from '../tradeCalc';

const trade = (dir: 'BUY' | 'SELL', status: TradeStatus, netUsd: number | null = null): MixTrade =>
  ({ side: 'original', outcome: { signal_type: dir } as MixTrade['outcome'], status, pnlPct: netUsd, r: null, netUsd, roiPct: null,
     entry: 1, exit: 1, liquidated: false, source: 'LAB', atMs: 0, stat: {} as MixTrade['stat'] }) as MixTrade;

describe('computePositionStats', () => {
  it('counts positions, profit and loss per direction', () => {
    const p = computePositionStats([
      trade('BUY', 'WIN', 5), trade('BUY', 'LOSS', -2), trade('BUY', 'LOSS', -2),
      trade('SELL', 'WIN', 4), trade('SELL', 'WIN', 3), trade('SELL', 'LOSS', -1), trade('SELL', 'OPEN'),
    ]);
    expect(p.buy).toMatchObject({ total: 3, profit: 1, loss: 2, open: 0, netUsd: 1 });
    expect(p.sell).toMatchObject({ total: 4, profit: 2, loss: 1, open: 1, netUsd: 6 });
  });

  it('ignores NO_ENTRY / UNKNOWN and classifies EXPIRED by its sign', () => {
    const p = computePositionStats([
      trade('BUY', 'NO_ENTRY'), trade('BUY', 'UNKNOWN'),
      trade('BUY', 'EXPIRED', 1.5), trade('BUY', 'EXPIRED', -0.5), trade('BUY', 'EXPIRED', 0), trade('BUY', 'EXPIRED', null),
    ]);
    expect(p.buy).toMatchObject({ total: 4, profit: 1, loss: 1, flat: 2 });
    expect(p.sell.total).toBe(0);
  });
});

describe('positionVerdict', () => {
  it('reports which direction is more frequent / better', () => {
    const p = computePositionStats([
      trade('BUY', 'WIN', 1), trade('SELL', 'WIN', 3), trade('SELL', 'LOSS', -1), trade('SELL', 'WIN', 2),
    ]);
    expect(positionVerdict(p)).toEqual({ frequency: 'SELL', winRate: 'BUY', net: 'SELL' });
  });
  it('handles empty and equal inputs', () => {
    expect(positionVerdict(computePositionStats([])).frequency).toBe('NONE');
    expect(positionVerdict(computePositionStats([trade('BUY', 'WIN', 1), trade('SELL', 'WIN', 1)])).frequency).toBe('EQUAL');
  });
});
