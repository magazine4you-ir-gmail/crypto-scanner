import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, SlidersHorizontal, Sparkles, ListChecks } from 'lucide-react';
import { Card } from '@/components/UI';
import { Chip } from '@/components/Responsive';
import { useSettings } from '@/contexts/SettingsContext';
import {
  DAY_CLASSES,
  isValidConfig,
  type DayClass,
  type DeadPick,
  type PowerMixConfig,
  type ReversalToMode,
  type SidePick,
  reversalEnabled,
} from '@/powerMix/config';
import { dayOf } from '@/powerMix/mix';
import { autoTuneThresholds, type ThresholdTuneResult } from '@/powerMix/thresholdTune';
import { SUGGESTED_PRESET_NAMES, cleanName, loadPresets, removePreset, storePresets, upsertPreset, type MixPreset } from '@/powerMix/presets';
import { formatHHMM } from '@/powerMix/tehranTime';
import {
  ALL_TUNE_METRICS,
  DEFAULT_TUNE_METRICS,
  autoTuneSelection,
  type AutoTuneResult,
  type BucketTune,
  type TuneMetric,
} from '@/powerMix/autoTune';
import type { MixMode, MixRow } from '@/powerMix/mix';
import type { TradePair } from '@/powerMix/tradeCalc';
import { formatNumber, formatPercent } from '@/i18n/format';

interface Props {
  /** the config in effect (personal override if any, else the global default) */
  value: PowerMixConfig;
  personal: boolean;
  onSave: (cfg: PowerMixConfig) => void;
  onReset: () => void;
  /** rows in the current date range (for auto-tune) */
  rows?: MixRow[];
  tradesOf?: (row: MixRow) => TradePair;
  mixMode?: MixMode;
  /** re-classifies the rows of the current date range with another config (used by the thresholds auto-tune) */
  evaluate?: (cfg: PowerMixConfig) => MixRow[];
}

const TIMES = Array.from({ length: 49 }, (_, i) => i * 30); // 00:00 … 24:00

function TimeSelect({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <select className="input-field text-sm" value={value} onChange={(e) => onChange(Number(e.target.value))} aria-label={label}>
      {TIMES.map((m) => (
        <option key={m} value={m}>
          {formatHHMM(m)}
        </option>
      ))}
    </select>
  );
}

function pickLabel(t: (k: string) => string, p: string) {
  if (p === 'original') return t('pmSelOriginal');
  if (p === 'reverse') return t('pmSelReverse');
  if (p === 'byClass') return t('pmSelByClass');
  return t('pmSelNone');
}

function bucketTitle(t: (k: string) => string, key: BucketTune['key']) {
  return key === 'DEAD' ? t('pmSelDead') : key === 'REVERSAL' ? t('pmReversal') : t(`pmClass${key}`);
}

/** Global defaults come from the DB; this panel stores a PERSONAL override in this browser only (never sent anywhere). */
export function PowerMixSettingsPanel({
  value,
  personal,
  onSave,
  onReset,
  rows,
  tradesOf,
  mixMode = 'executable',
  evaluate,
}: Props) {
  const { t, lang } = useSettings();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<PowerMixConfig>(value);
  const [thr, setThr] = useState(String(value.thresholdPct));
  const [strong, setStrong] = useState(String(value.strongPct));
  const [vol, setVol] = useState(String(value.lowVolumeRatio));
  const [rvFrom, setRvFrom] = useState(String(value.reversal.fromPct));
  const [rvTo, setRvTo] = useState(String(value.reversal.toPct));
  const [presets, setPresets] = useState<MixPreset[]>(() => loadPresets());
  const [presetName, setPresetName] = useState('');
  const [thrTune, setThrTune] = useState<ThresholdTuneResult | null>(null);
  const [thrBusy, setThrBusy] = useState<{ done: number; total: number } | null>(null);
  const cancelRef = useRef(false);
  const [tune, setTune] = useState<AutoTuneResult | null>(null);
  const [tuneError, setTuneError] = useState<string | null>(null);
  const [metricsOpen, setMetricsOpen] = useState(false);
  const [metrics, setMetrics] = useState<TuneMetric[]>(() => [...DEFAULT_TUNE_METRICS]);

  useEffect(() => {
    setDraft(value);
    setThr(String(value.thresholdPct));
    setStrong(String(value.strongPct));
    setVol(String(value.lowVolumeRatio));
    setRvFrom(String(value.reversal.fromPct));
    setRvTo(String(value.reversal.toPct));
  }, [value]);

  const num = (v: string) => (v.trim() === '' ? 0 : Number(v.replace(',', '.')));
  const candidate = useMemo<PowerMixConfig>(
    () => ({
      ...draft,
      thresholdPct: Number(thr.replace(',', '.')),
      strongPct: num(strong),
      lowVolumeRatio: Number(vol.replace(',', '.')),
      reversal: { ...draft.reversal, fromPct: Number(rvFrom.replace(',', '.')), toPct: Number(rvTo.replace(',', '.')) },
    }),
    [draft, thr, strong, vol, rvFrom, rvTo],
  );
  const rvOn = reversalEnabled(candidate);

  // how many signals of the current date range / mode fall in each class (so a setting that never applies is visible)
  const counts = useMemo(() => {
    const c: Record<string, number> = { REVERSAL: 0 };
    for (const r of rows ?? []) {
      const d = dayOf(r, mixMode);
      if (d.state === 'FINAL' && d.dayClass) c[d.dayClass] = (c[d.dayClass] ?? 0) + 1;
      if (d.reversal?.active) c.REVERSAL++;
    }
    return c;
  }, [rows, mixMode]);
  const strongOn = candidate.strongPct > 0;
  const valid = isValidConfig(candidate);
  const canTune = Boolean(rows && tradesOf && rows.length > 0);

  const setWin = (key: 'london' | 'us', part: 'start' | 'end', v: number) =>
    setDraft((d) => ({ ...d, [key]: { ...d[key], [part]: v } }));
  const setDead = (part: 'start' | 'end' | 'lateStart', v: number) =>
    setDraft((d) => ({ ...d, dead: { ...d.dead, [part]: v } }));
  const setSel = (c: DayClass, v: SidePick) =>
    setDraft((d) => ({ ...d, selection: { ...d.selection, [c]: v } }));
  const setDeadPick = (v: DeadPick) =>
    setDraft((d) => ({ ...d, selection: { ...d.selection, DEAD: v } }));
  const setReversalPick = (v: DeadPick) =>
    setDraft((d) => ({ ...d, selection: { ...d.selection, REVERSAL: v } }));
  const setRvMode = (m: ReversalToMode) => setDraft((d) => ({ ...d, reversal: { ...d.reversal, toMode: m } }));

  /** put a whole config into the editor (draft + the text fields); nothing is saved until "Save" */
  const loadIntoEditor = (c: PowerMixConfig) => {
    setDraft(c);
    setThr(String(c.thresholdPct));
    setStrong(String(c.strongPct));
    setVol(String(c.lowVolumeRatio));
    setRvFrom(String(c.reversal.fromPct));
    setRvTo(String(c.reversal.toPct));
    setTune(null);
    setThrTune(null);
  };

  const savePresetAs = (name: string) => {
    const nm = cleanName(name);
    if (!nm || !valid) return;
    const next = upsertPreset(presets, nm, candidate);
    setPresets(next);
    storePresets(next);
    setPresetName('');
  };
  const deletePreset = (id: string) => {
    const next = removePreset(presets, id);
    setPresets(next);
    storePresets(next);
  };

  const runThresholdTune = async () => {
    setTuneError(null);
    if (!rows || !tradesOf || !evaluate) {
      setTuneError(t('pmAutoNoData'));
      return;
    }
    if (metrics.length === 0) {
      setTuneError(t('pmAutoNoMetrics'));
      return;
    }
    cancelRef.current = false;
    setThrBusy({ done: 0, total: 1 });
    try {
      const res = await autoTuneThresholds({
        base: candidate,
        evaluate,
        tradesOf,
        mode: mixMode,
        metrics,
        onProgress: (done, total) => setThrBusy({ done, total }),
        isCancelled: () => cancelRef.current,
      });
      if (res) {
        setThrTune(res);
        setTune(res.tune);
        loadIntoEditor(res.config);
        setThrTune(res);
        setTune(res.tune);
      }
    } catch (e) {
      setTuneError(e instanceof Error ? e.message : String(e));
    } finally {
      setThrBusy(null);
    }
  };

  const toggleMetric = (m: TuneMetric) => {
    setMetrics((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };
  const selectAllMetrics = () => setMetrics([...ALL_TUNE_METRICS]);
  const selectDefaultMetrics = () => setMetrics([...DEFAULT_TUNE_METRICS]);
  const clearMetrics = () => setMetrics([]);

  const metricLabel = (m: TuneMetric) => t(`pmMetric_${m}`);

  const runAutoTune = () => {
    setTuneError(null);
    if (!rows || !tradesOf) {
      setTuneError(t('pmAutoNoData'));
      return;
    }
    if (metrics.length === 0) {
      setTuneError(t('pmAutoNoMetrics'));
      return;
    }
    try {
      const result = autoTuneSelection(rows, tradesOf, mixMode, candidate, metrics);
      setTune(result);
      setDraft((d) => ({ ...d, selection: result.selection }));
    } catch (e) {
      setTuneError(e instanceof Error ? e.message : String(e));
    }
  };

  const applyAndSave = () => {
    if (!valid) return;
    onSave(candidate);
  };

  return (
    <Card className="!p-3 sm:!p-4 space-y-3">
      <button className="w-full flex items-center justify-between gap-2" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <SlidersHorizontal className="w-4 h-4 text-primary-400" />
          {t('pmSettings')}
          <Chip tone={personal ? 'bg-primary-500/20 text-primary-300' : 'bg-surface-200 text-slate-400'}>
            {personal ? t('pmPersonalActive') : t('pmGlobalActive')}
          </Chip>
        </span>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
      </button>

      {open && (
        <div className="space-y-4">
          <p className="text-[11px] text-slate-500 leading-relaxed">{t('pmSettingsHint')}</p>

          {/* ── پیش‌تنظیم‌ها: ذخیرهٔ تنظیم برای هر نوع بازار (فقط در این مرورگر) ── */}
          <div className="rounded-lg bg-surface-100/60 p-3 space-y-2">
            <p className="text-xs font-semibold text-slate-200">{t('pmPresets')}</p>
            <p className="text-[11px] text-slate-500 leading-4">{t('pmPresetsHint')}</p>
            {presets.length === 0 ? (
              <p className="text-[11px] text-slate-500">{t('pmPresetsEmpty')}</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {presets.map((pr) => (
                  <span key={pr.id} className="inline-flex items-center rounded-full bg-surface-200 text-xs text-slate-200">
                    <button type="button" className="ps-3 pe-2 py-1 hover:text-primary-300" onClick={() => loadIntoEditor(pr.config)} title={t('pmPresetLoad')}>
                      {pr.name}
                    </button>
                    <button
                      type="button"
                      className="pe-2.5 ps-1 py-1 text-slate-500 hover:text-danger-400"
                      onClick={() => deletePreset(pr.id)}
                      aria-label={`${t('pmPresetDelete')} ${pr.name}`}
                      title={t('pmPresetDelete')}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <input
                className="input-field text-sm !w-auto flex-1 min-w-[10rem]"
                value={presetName}
                maxLength={40}
                placeholder={t('pmPresetNamePh')}
                onChange={(e) => setPresetName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && savePresetAs(presetName)}
              />
              <button type="button" className="btn-secondary text-xs" disabled={!valid || !cleanName(presetName)} onClick={() => savePresetAs(presetName)}>
                {t('pmPresetSave')}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PRESET_NAMES.filter((n) => !presets.some((p2) => p2.name === n.fa)).map((n) => (
                <button
                  key={n.fa}
                  type="button"
                  className="rounded-full border border-surface-300 px-2.5 py-0.5 text-[11px] text-slate-400 hover:text-slate-100 disabled:opacity-40"
                  disabled={!valid}
                  onClick={() => savePresetAs(n.fa)}
                  title={t('pmPresetSaveAs')}
                >
                  + {lang === 'fa' ? n.fa : n.en}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs text-slate-400">{t('pmThreshold')}</span>
              <input className="input-field text-sm" inputMode="decimal" value={thr} onChange={(e) => setThr(e.target.value)} />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">{t('pmStrongPct')}</span>
              <input className="input-field text-sm" inputMode="decimal" value={strong} onChange={(e) => setStrong(e.target.value)} />
            </label>
            <label className="space-y-1">
              <span className="text-xs text-slate-400">{t('pmLowVolRatio')}</span>
              <input className="input-field text-sm" inputMode="decimal" value={vol} onChange={(e) => setVol(e.target.value)} />
            </label>
          </div>
          <p className="text-[11px] text-slate-500 leading-5">{t('pmStrongHint')}</p>

          <div className="rounded-lg bg-surface-100/60 p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-300">{t('pmThrAutoTitle')}</span>
              <button
                type="button"
                className="btn-secondary text-xs inline-flex items-center gap-1.5"
                disabled={!canTune || !evaluate || metrics.length === 0 || thrBusy !== null}
                onClick={() => void runThresholdTune()}
                title={!canTune ? t('pmAutoNoData') : t('pmThrAutoHint')}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {thrBusy ? `${t('pmThrAutoRunning')} ${Math.round((thrBusy.done / Math.max(1, thrBusy.total)) * 100)}٪` : t('pmThrAuto')}
              </button>
            </div>
            <p className="text-[11px] text-slate-500 leading-4">{t('pmThrAutoHint')}</p>
            {thrTune && (
              <div className="text-[11px] leading-5 text-slate-300 space-y-0.5">
                <p>
                  {t('pmThrAutoResult')
                    .replace('{thr}', formatNumber(thrTune.config.thresholdPct, lang, 1))
                    .replace('{strong}', thrTune.config.strongPct > 0 ? formatNumber(thrTune.config.strongPct, lang, 1) : t('pmOff'))
                    .replace('{n}', formatNumber(thrTune.tested, lang, 0))}
                  {thrTune.best.reversalFrom != null && ` · ${t('pmRvPeakPct')}: ${formatNumber(thrTune.best.reversalFrom, lang, 1)}`}
                </p>
                <p className="tabular-nums">
                  {thrTune.best.netUsd >= 0 ? '+' : ''}
                  {formatNumber(thrTune.best.netUsd, lang, 2)} USDT · {thrTune.best.totalR >= 0 ? '+' : ''}
                  {formatNumber(thrTune.best.totalR, lang, 2)}R · {formatPercent(thrTune.best.winRate, lang)} · {formatNumber(thrTune.best.closed, lang, 0)}
                </p>
                {!thrTune.reliable && <p className="text-warning-400">{t('pmThrAutoUnreliable')}</p>}
                <p className="text-slate-500">{t('pmThrAutoNote')}</p>
              </div>
            )}
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer rounded-lg bg-surface-100/60 px-3 py-2">
            <input
              type="checkbox"
              className="mt-0.5 rounded border-surface-300"
              checked={draft.dayBasis}
              onChange={(e) => setDraft((d) => ({ ...d, dayBasis: e.target.checked }))}
            />
            <span>
              {t('pmDayBasis')}
              <span className="block text-[10px] text-slate-500 leading-4">{t('pmDayBasisHint')}</span>
            </span>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="text-xs text-slate-400">{t('pmLondonWindow')}</span>
              <div className="grid grid-cols-2 gap-2">
                <TimeSelect label={t('pmFrom')} value={draft.london.start} onChange={(v) => setWin('london', 'start', v)} />
                <TimeSelect label={t('pmTo')} value={draft.london.end} onChange={(v) => setWin('london', 'end', v)} />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-slate-400">{t('pmUsWindow')}</span>
              <div className="grid grid-cols-2 gap-2">
                <TimeSelect label={t('pmFrom')} value={draft.us.start} onChange={(v) => setWin('us', 'start', v)} />
                <TimeSelect label={t('pmTo')} value={draft.us.end} onChange={(v) => setWin('us', 'end', v)} />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-slate-400">{t('pmDeadWindow')}</span>
              <div className="grid grid-cols-2 gap-2">
                <TimeSelect label={t('pmFrom')} value={draft.dead.start} onChange={(v) => setDead('start', v)} />
                <TimeSelect label={t('pmTo')} value={draft.dead.end} onChange={(v) => setDead('end', v)} />
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-xs text-slate-400">{t('pmDeadLate')}</span>
              <TimeSelect label={t('pmDeadLate')} value={draft.dead.lateStart} onChange={(v) => setDead('lateStart', v)} />
            </div>
          </div>

          {/* ── کدام سیگنال معتبر است؟ + تنظیم خودکار + معیارها ── */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-400">{t('pmSelection')}</span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className="btn-secondary text-xs inline-flex items-center gap-1.5"
                  onClick={() => setMetricsOpen((o) => !o)}
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  {t('pmAutoMetrics')}
                  <span className="tabular-nums opacity-80">
                    ({metrics.length}/{ALL_TUNE_METRICS.length})
                  </span>
                </button>
                <button
                  type="button"
                  className="btn-secondary text-xs inline-flex items-center gap-1.5"
                  disabled={!canTune || metrics.length === 0}
                  onClick={runAutoTune}
                  title={!canTune ? t('pmAutoNoData') : t('pmAutoHint')}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {t('pmAutoTune')}
                </button>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 leading-4">{t('pmAutoHint')}</p>

            {metricsOpen && (
              <div className="rounded-lg border border-surface-200 bg-surface-100/40 p-3 space-y-2">
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="btn-secondary text-[11px]" onClick={selectAllMetrics}>
                    {t('pmAutoAllMetrics')}
                  </button>
                  <button type="button" className="btn-secondary text-[11px]" onClick={selectDefaultMetrics}>
                    {t('pmAutoDefaultMetrics')}
                  </button>
                  <button type="button" className="btn-secondary text-[11px]" onClick={clearMetrics}>
                    {t('pmAutoClearMetrics')}
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 leading-4">{t('pmAutoMetricsHint')}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {ALL_TUNE_METRICS.map((m) => {
                    const on = metrics.includes(m);
                    return (
                      <label
                        key={m}
                        className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs cursor-pointer border ${
                          on
                            ? 'border-primary-500/40 bg-primary-500/10 text-slate-100'
                            : 'border-transparent text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="rounded border-surface-300"
                          checked={on}
                          onChange={() => toggleMetric(m)}
                        />
                        <span>{metricLabel(m)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DAY_CLASSES.map((c) => {
                const off = c === 'STRONG' && !strongOn;
                return (
                  <div
                    key={c}
                    className={`flex items-center justify-between gap-2 rounded-lg bg-surface-100/60 px-3 py-2 ${off ? 'opacity-50' : ''}`}
                  >
                    <span className="min-w-0">
                      <span className="block text-sm text-slate-200">
                        {t(`pmClass${c}`)}
                        <span className="ms-1.5 text-[10px] tabular-nums text-slate-500">
                          {formatNumber(counts[c] ?? 0, lang, 0)} {t('pmClassCount')}
                        </span>
                      </span>
                      {(c === 'VERY_STRONG' || c === 'MIXED') && (
                        <span className="block text-[10px] text-slate-500 leading-4">{t(`pmClassHint${c}`)}</span>
                      )}
                    </span>
                    <select
                      className="input-field text-sm !w-auto"
                      value={draft.selection[c]}
                      onChange={(e) => setSel(c, e.target.value as SidePick)}
                      aria-label={t(`pmClass${c}`)}
                    >
                      <option value="original">{t('pmSelOriginal')}</option>
                      <option value="reverse">{t('pmSelReverse')}</option>
                      <option value="none">{t('pmSelNone')}</option>
                    </select>
                  </div>
                );
              })}
              <div className="sm:col-span-2 flex items-center justify-between gap-2 rounded-lg bg-surface-100/60 px-3 py-2">
                <span className="min-w-0">
                  <span className="block text-sm text-slate-200">{t('pmSelDead')}</span>
                  <span className="block text-[11px] text-slate-500 leading-4">{t('pmSelDeadHint')}</span>
                </span>
                <select
                  className="input-field text-sm !w-auto shrink-0"
                  value={draft.selection.DEAD}
                  onChange={(e) => setDeadPick(e.target.value as DeadPick)}
                  aria-label={t('pmSelDead')}
                >
                  <option value="byClass">{t('pmSelByClass')}</option>
                  <option value="original">{t('pmSelOriginal')}</option>
                  <option value="reverse">{t('pmSelReverse')}</option>
                  <option value="none">{t('pmSelNone')}</option>
                </select>
              </div>

              {/* ── نقطه بازگشت قوی ── */}
              <div className="sm:col-span-2 rounded-lg bg-surface-100/60 px-3 py-2 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0">
                    <span className="block text-sm text-slate-200">
                      {t('pmReversal')}
                      <span className="ms-1.5 text-[10px] tabular-nums text-slate-500">
                        {formatNumber(counts.REVERSAL ?? 0, lang, 0)} {t('pmClassCount')}
                      </span>
                    </span>
                    <span className="block text-[11px] text-slate-500 leading-4">{t('pmReversalHint')}</span>
                  </span>
                  <select
                    className="input-field text-sm !w-auto shrink-0"
                    value={draft.selection.REVERSAL}
                    onChange={(e) => setReversalPick(e.target.value as DeadPick)}
                    aria-label={t('pmReversal')}
                  >
                    <option value="byClass">{t('pmRvOff')}</option>
                    <option value="original">{t('pmSelOriginal')}</option>
                    <option value="reverse">{t('pmSelReverse')}</option>
                    <option value="none">{t('pmSelNone')}</option>
                  </select>
                </div>
                <div className={`grid grid-cols-1 sm:grid-cols-3 gap-2 ${rvOn ? '' : 'opacity-50'}`}>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">{t('pmRvPeakPct')}</span>
                    <input className="input-field text-sm" inputMode="decimal" value={rvFrom} onChange={(e) => setRvFrom(e.target.value)} />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">{t('pmRvMode')}</span>
                    <select className="input-field text-sm" value={draft.reversal.toMode} onChange={(e) => setRvMode(e.target.value as ReversalToMode)}>
                      <option value="auto">{t('pmRvAuto')}</option>
                      <option value="manual">{t('pmRvManual')}</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-slate-400">{t('pmRvPeakPctManual')}</span>
                    <input
                      className="input-field text-sm disabled:opacity-40"
                      inputMode="decimal"
                      disabled={draft.reversal.toMode !== 'manual'}
                      value={rvTo}
                      onChange={(e) => setRvTo(e.target.value)}
                    />
                  </label>
                </div>
                {rvOn && (
                  <p className="text-[10px] text-slate-500">
                    ±{formatPercent(candidate.reversal.fromPct, lang)} →{' '}
                    {candidate.reversal.toMode === 'manual' ? `±${formatPercent(candidate.reversal.toPct, lang)}` : t('pmRvToAutoShort')}
                  </p>
                )}
              </div>
            </div>

            {/* ── تکمیل «خیلی قوی» و «جهت‌های مخالف» ── */}
            <div className="space-y-1.5 rounded-lg bg-surface-100/60 px-3 py-2">
              <label className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 rounded border-surface-300"
                  checked={draft.partialWindows}
                  onChange={(e) => setDraft((d) => ({ ...d, partialWindows: e.target.checked }))}
                />
                <span>
                  {t('pmPartialWindows')}
                  <span className="block text-[10px] text-slate-500 leading-4">{t('pmPartialWindowsHint')}</span>
                </span>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 rounded border-surface-300"
                  checked={draft.deadUsesDayClass}
                  onChange={(e) => setDraft((d) => ({ ...d, deadUsesDayClass: e.target.checked }))}
                />
                <span>
                  {t('pmDeadUsesDayClass')}
                  <span className="block text-[10px] text-slate-500 leading-4">{t('pmDeadUsesDayClassHint')}</span>
                </span>
              </label>
            </div>
          </div>

          {tuneError && <p className="text-xs text-error-400">{tuneError}</p>}

          {tune && (
            <div className="rounded-lg border border-primary-500/30 bg-primary-500/5 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-100">{t('pmAutoResult')}</p>
              <p className="text-[11px] text-slate-400 leading-4">
                {t('pmAutoOverall')
                  .replace('{n}', formatNumber(tune.totalSignals, lang, 0))
                  .replace('{usd}', `${tune.overall.netUsd >= 0 ? '+' : ''}${formatNumber(tune.overall.netUsd, lang, 2)}`)
                  .replace('{r}', `${tune.overall.totalR >= 0 ? '+' : ''}${formatNumber(tune.overall.totalR, lang, 2)}`)
                  .replace('{wr}', formatPercent(tune.overall.winRate, lang))
                  .replace('{c}', formatNumber(tune.overall.closed, lang, 0))}
              </p>
              <p className="text-[10px] text-slate-500">
                {t('pmAutoMetricsUsed')}: {tune.metricsUsed.map((m) => metricLabel(m)).join(' · ')}
              </p>
              <div className="space-y-1.5">
                {tune.buckets.map((b) => (
                  <div key={b.key} className="rounded bg-surface-100/50 px-2 py-1.5 text-[11px] leading-4">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-medium text-slate-200">{bucketTitle(t, b.key)}</span>
                      <span className="text-primary-300">→ {pickLabel(t, String(b.best))}</span>
                      <span className="text-slate-500">
                        ({formatNumber(b.signals, lang, 0)} {t('pmHistorySignals')}
                        {b.weak ? ` · ${t('pmAutoWeak')}` : ''})
                      </span>
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {b.ranked
                        .map((s) => {
                          const tag = pickLabel(t, String(s.pick));
                          if (s.pick === 'none' && s.closed === 0) {
                            return `${tag}: 0`;
                          }
                          return `${tag}: ${s.wins}/${s.losses}/${s.expired} · ${s.netUsd >= 0 ? '+' : ''}${formatNumber(s.netUsd, lang, 1)}$ · ${s.totalR >= 0 ? '+' : ''}${formatNumber(s.totalR, lang, 1)}R`;
                        })
                        .join(' | ')}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-slate-500 leading-4">{t('pmAutoNote')}</p>
            </div>
          )}

          {!valid && (
            <p className="text-xs text-error-400">
              {t('pmInvalid')} {t('pmInvalidStrong')} {t('pmRvInvalid')}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary text-sm" disabled={!valid} onClick={applyAndSave}>
              {t('pmSave')}
            </button>
            <button className="btn-secondary text-sm" onClick={onReset}>
              {t('pmResetDefaults')}
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
