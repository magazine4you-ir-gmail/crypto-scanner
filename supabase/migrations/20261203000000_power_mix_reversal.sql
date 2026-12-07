/*
  NOTE: superseded by 20261204000000_power_mix_reversal_band.sql (the pullback columns below are replaced there). Running both is fine.

  # Power Mix Lab — "Strong reversal point" (نقطه بازگشت قوی) + completed day-class options

  Adds columns to the single-row table `power_mix_config`. Every column has a default that keeps today's behaviour
  (sel_reversal = 'byClass' = feature OFF), so nothing changes until you choose to switch it on.
    sel_reversal          text     'byClass' (off) | 'original' | 'reverse' | 'none'  — which side counts at a strong reversal point
    reversal_peak_mode    text     'auto' (day's highest % recorded automatically) | 'manual' (fixed level)
    reversal_peak_pct     numeric  min strong move (auto) / fixed peak level (manual), in %. 0 = same as the Strong level
    reversal_retrace_pct  numeric  pullback from the peak, in % points, that activates the point
    partial_windows       boolean  executable mode: a running London/US window counts with its move so far
    dead_uses_day_class   boolean  dead-hours signals take the real day class once London and US are closed
  Nothing else is touched: no signal tables, Edge Functions or cron jobs. The day's peak is NOT stored (computed from BTC candles).
*/
alter table public.power_mix_config add column if not exists sel_reversal         text    not null default 'byClass';
alter table public.power_mix_config add column if not exists reversal_peak_mode   text    not null default 'auto';
alter table public.power_mix_config add column if not exists reversal_peak_pct    numeric not null default 0;
alter table public.power_mix_config add column if not exists reversal_retrace_pct numeric not null default 1;
alter table public.power_mix_config add column if not exists partial_windows      boolean not null default false;
alter table public.power_mix_config add column if not exists dead_uses_day_class  boolean not null default false;

alter table public.power_mix_config drop constraint if exists power_mix_sel_reversal_ok;
alter table public.power_mix_config add constraint power_mix_sel_reversal_ok check (sel_reversal in ('original', 'reverse', 'none', 'byClass'));
alter table public.power_mix_config drop constraint if exists power_mix_rv_mode_ok;
alter table public.power_mix_config add constraint power_mix_rv_mode_ok check (reversal_peak_mode in ('auto', 'manual'));
alter table public.power_mix_config drop constraint if exists power_mix_rv_peak_ok;
alter table public.power_mix_config add constraint power_mix_rv_peak_ok check (
  (reversal_peak_pct = 0 and reversal_peak_mode = 'auto') or (reversal_peak_pct >= 0.1 and reversal_peak_pct <= 40));
alter table public.power_mix_config drop constraint if exists power_mix_rv_retrace_ok;
alter table public.power_mix_config add constraint power_mix_rv_retrace_ok check (reversal_retrace_pct >= 0.1 and reversal_retrace_pct <= 20);
