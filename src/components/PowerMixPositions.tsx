import { Card, SectionTitle } from '@/components/UI';
import { useSettings } from '@/contexts/SettingsContext';
import { formatNumber } from '@/i18n/format';
import type { Leader, PositionSide, PositionStats } from '@/powerMix/positionStats';
import { positionVerdict } from '@/powerMix/positionStats';

export type PositionKey = 'ORIGINAL' | 'REVERSE' | 'MIX';

interface Props {
  original: PositionStats;
  reverse: PositionStats;
  mix: PositionStats;
  active: PositionKey;
  /** short human description of the page filters that produced these numbers */
  filtersText: string;
}

/** "By buy / sell positions": for original, reverse and smart mix (same page filters) — how many buy / sell positions, how many profit / loss. */
export function PowerMixPositions({ original, reverse, mix, active, filtersText }: Props) {
  const { t, lang } = useSettings();
  const n = (v: number) => formatNumber(v, lang, 0);
  const usd = (v: number) => `${v >= 0 ? '+' : ''}${formatNumber(v, lang, 2)}`;
  const tone = (v: number) => (v > 0 ? 'text-success-400' : v < 0 ? 'text-error-400' : 'text-slate-300');

  const blocks: { key: PositionKey; title: string; p: PositionStats }[] = [
    { key: 'MIX', title: t('pmViewMix'), p: mix },
    { key: 'ORIGINAL', title: t('pmViewOriginal'), p: original },
    { key: 'REVERSE', title: t('pmViewReverse'), p: reverse },
  ];

  const dirName = (d: Leader) => (d === 'BUY' ? t('pmPosBuy') : t('pmPosSell'));

  const line = (kind: 'BUY' | 'SELL', s: PositionSide) => (
    <div key={kind} className="space-y-0.5">
      <p className="text-sm text-slate-200">
        <span className="font-semibold tabular-nums">{n(s.total)}</span> {t('pmPosCount')}{' '}
        <span className={kind === 'BUY' ? 'text-success-400' : 'text-error-400'}>{kind === 'BUY' ? t('pmPosBuy') : t('pmPosSell')}</span>{' '}
        <span className="text-slate-500">—</span>{' '}
        <span className="font-semibold tabular-nums text-success-400">{n(s.profit)}</span> {t('pmPosProfit')}{' '}
        {t('pmPosAnd')} <span className="font-semibold tabular-nums text-error-400">{n(s.loss)}</span> {t('pmPosLoss')}
      </p>
      {(s.open > 0 || s.flat > 0 || s.total - s.open > 0) && (
        <p className="text-[11px] text-slate-500 tabular-nums">
          {s.total - s.open > 0 && (
            <span className={tone(s.netUsd)}>{t('pmNetUsd')}: {usd(s.netUsd)}</span>
          )}
          {s.open > 0 && <span> · {t('slOpen')}: {n(s.open)}</span>}
          {s.flat > 0 && <span> · {t('pmPosFlat')}: {n(s.flat)}</span>}
        </p>
      )}
    </div>
  );

  const sentences = (p: PositionStats): string[] => {
    const v = positionVerdict(p);
    if (v.frequency === 'NONE') return [t('pmPosNone')];
    const out: string[] = [];
    if (v.frequency === 'EQUAL') out.push(t('pmPosFreqEqual').replace('{n}', n(p.buy.total)));
    else {
      const more = v.frequency === 'BUY' ? p.buy.total : p.sell.total;
      const less = v.frequency === 'BUY' ? p.sell.total : p.buy.total;
      out.push(t('pmPosFreq').replace('{dir}', dirName(v.frequency)).replace('{a}', n(more)).replace('{b}', n(less)));
    }
    if (v.winRate !== 'NONE' && v.winRate !== 'EQUAL') out.push(t('pmPosRate').replace('{dir}', dirName(v.winRate)));
    if (v.net !== 'NONE' && v.net !== 'EQUAL') out.push(t('pmPosNet').replace('{dir}', dirName(v.net)));
    return out;
  };

  return (
    <Card className="!p-4 space-y-3">
      <div>
        <SectionTitle className="!text-base !mb-1">{t('pmPosTitle')}</SectionTitle>
        <p className="text-[11px] text-slate-500 leading-5">{filtersText}</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {blocks.map((b) => (
          <div
            key={b.key}
            className={`rounded-xl border p-3 space-y-2.5 ${active === b.key ? 'border-primary-500/50 bg-primary-600/10' : 'border-surface-200'}`}
          >
            <p className={`text-xs font-semibold ${active === b.key ? 'text-primary-400' : 'text-slate-300'}`}>{b.title}</p>
            {line('BUY', b.p.buy)}
            {line('SELL', b.p.sell)}
            <div className="border-t border-surface-200 pt-2 space-y-1">
              <p className="text-[11px] text-slate-500">{t('pmPosCalc')}</p>
              {sentences(b.p).map((s, i) => (
                <p key={i} className="text-xs text-slate-300 leading-5">{s}</p>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-slate-500 leading-5">{t('pmPosNote')}</p>
    </Card>
  );
}
