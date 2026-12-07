alter table public.power_mix_config
  drop constraint if exists power_mix_sel_reversal_ok, drop constraint if exists power_mix_rv_to_mode_ok,
  drop constraint if exists power_mix_rv_from_ok, drop constraint if exists power_mix_rv_to_ok;
alter table public.power_mix_config
  drop column if exists sel_reversal, drop column if exists reversal_from_pct, drop column if exists reversal_to_mode,
  drop column if exists reversal_to_pct, drop column if exists day_basis, drop column if exists partial_windows,
  drop column if exists dead_uses_day_class;
