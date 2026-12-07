-- Power Mix Lab global defaults — ADMIN ONLY (run in the Supabase SQL editor as the project owner / service_role).
-- Normal app users have SELECT only (RLS). Every user can still override these values for their OWN view in the browser.
select * from public.power_mix_config;

-- threshold (%) a London / US window needs to count as "strong":
-- update public.power_mix_config set threshold_pct = 2, updated_at = now() where id;

-- windows, minutes since 00:00 Tehran (multiples of 30): London 11:30-14:30 = 690..870, US 16:30-19:30 = 990..1170
-- update public.power_mix_config set london_start_min = 690, london_end_min = 870, us_start_min = 990, us_end_min = 1170, updated_at = now() where id;

-- dead hours = [02:00, 11:00) and from 21:30:  120 / 660 / 1290
-- update public.power_mix_config set dead_start_min = 120, dead_end_min = 660, dead_late_start_min = 1290, updated_at = now() where id;

-- which side is the valid signal per day class ('original' | 'reverse' | 'none'):
-- update public.power_mix_config set sel_very_strong = 'original', sel_power = 'original', sel_mixed = 'original', sel_neutral = 'reverse', updated_at = now() where id;

-- low-volume label: day's London+US volume below this fraction of the 14-day median (0 = off):
-- update public.power_mix_config set low_volume_ratio = 0.5, updated_at = now() where id;

-- (needs migration 20261120000000) Strong tier: 0 = off; otherwise above threshold_pct. Example: power 1.5 %, strong 3 %:
-- update public.power_mix_config set threshold_pct = 1.5, strong_pct = 3, sel_strong = 'original', updated_at = now() where id;
-- dead-hours signals get their own pick ('original' | 'reverse' | 'none' | 'byClass' = follow the day class):
-- update public.power_mix_config set sel_dead = 'none', updated_at = now() where id;

-- (needs migration 20261204000000) Strong reversal band ('byClass' = off). Example: reverse every signal while the day move is 9-10 % (up or down):
-- update public.power_mix_config set sel_reversal = 'reverse', reversal_from_pct = 9, reversal_to_mode = 'manual', reversal_to_pct = 10, updated_at = now() where id;
-- auto ceiling (the day's own recorded extreme):  reversal_to_mode = 'auto'
-- classify Neutral / Power / Strong by the BTC day-% (true) or by London + US (false):
-- update public.power_mix_config set day_basis = true, updated_at = now() where id;
-- complete "very strong" / "mixed direction":
-- update public.power_mix_config set partial_windows = true, dead_uses_day_class = true, updated_at = now() where id;
