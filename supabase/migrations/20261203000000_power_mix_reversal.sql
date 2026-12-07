/*
  # Power Mix Lab — strong reversal point as a % BAND + "classify by BTC day-%" switch

  Replaces the three columns of migration 20261203000000 that described the old pullback model and adds the new ones.
  Run it AFTER 20261203000000 (or alone — every statement is idempotent). Defaults keep today's behaviour:
  sel_reversal = 'byClass' (feature OFF). day_basis = true switches Neutral / Power / Strong to the BTC day-% model;
  set it to false to get the older London + US session model back for everybody.
    reversal_from_pct  numeric  where the band starts (absolute % of day move, up or down)
    reversal_to_mode   text     'auto' (ceiling = the day's own recorded extreme) | 'manual'
    reversal_to_pct    numeric  manual ceiling (%), ignored in auto mode
    day_basis          boolean  classify Neutral / Power / Strong by the BTC day-% (very strong / mixed stay on London + US)
*/
alter table public.power_mix_config add column if not exists sel_reversal        text    not null default 'byClass';
alter table public.power_mix_config add column if not exists reversal_from_pct   numeric not null default 8;
alter table public.power_mix_config add column if not exists reversal_to_mode    text    not null default 'auto';
alter table public.power_mix_config add column if not exists reversal_to_pct     numeric not null default 12;
alter table public.power_mix_config add column if not exists day_basis           boolean not null default true;
alter table public.power_mix_config add column if not exists partial_windows     boolean not null default false;
alter table public.power_mix_config add column if not exists dead_uses_day_class boolean not null default false;

-- the old pullback model is gone
alter table public.power_mix_config drop constraint if exists power_mix_rv_peak_ok;
alter table public.power_mix_config drop constraint if exists power_mix_rv_retrace_ok;
alter table public.power_mix_config drop constraint if exists power_mix_rv_mode_ok;
alter table public.power_mix_config drop column if exists reversal_peak_mode;
alter table public.power_mix_config drop column if exists reversal_peak_pct;
alter table public.power_mix_config drop column if exists reversal_retrace_pct;

alter table public.power_mix_config drop constraint if exists power_mix_sel_reversal_ok;
alter table public.power_mix_config add constraint power_mix_sel_reversal_ok check (sel_reversal in ('original', 'reverse', 'none', 'byClass'));
alter table public.power_mix_config drop constraint if exists power_mix_rv_to_mode_ok;
alter table public.power_mix_config add constraint power_mix_rv_to_mode_ok check (reversal_to_mode in ('auto', 'manual'));
alter table public.power_mix_config drop constraint if exists power_mix_rv_from_ok;
alter table public.power_mix_config add constraint power_mix_rv_from_ok check (reversal_from_pct >= 0.1 and reversal_from_pct <= 40);
alter table public.power_mix_config drop constraint if exists power_mix_rv_to_ok;
alter table public.power_mix_config add constraint power_mix_rv_to_ok check (
  reversal_to_pct <= 60 and (reversal_to_mode = 'auto' or reversal_to_pct >= reversal_from_pct));
