alter table public.power_mix_config
  drop constraint if exists power_mix_sel_reversal_ok, drop constraint if exists power_mix_rv_mode_ok,
  drop constraint if exists power_mix_rv_peak_ok, drop constraint if exists power_mix_rv_retrace_ok;
alter table public.power_mix_config
  drop column if exists sel_reversal, drop column if exists reversal_peak_mode, drop column if exists reversal_peak_pct,
  drop column if exists reversal_retrace_pct, drop column if exists partial_windows, drop column if exists dead_uses_day_class;
