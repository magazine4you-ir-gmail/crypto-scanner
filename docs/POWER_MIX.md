# Power Mix Lab (میکس هوشمند) — `/power-mix`

صفحهٔ عمومی (برای همهٔ کاربران واردشده) که سیگنال‌های Signal Lab و Reverse Signal Lab را بر اساس **قدرت روند روزانهٔ BTCUSDT** (به وقت Asia/Tehran) ترکیب می‌کند.

## تعریف روز
**روز معاملاتی = ۰۳:۳۰ تهران تا ۰۳:۳۰ بعدی (۰۰:۰۰ تا ۰۰:۰۰ UTC)** و آمار هر روز ساعت ۰۳:۳۰ تهران ریست می‌شود. پنجره‌های لندن/آمریکا و ساعت مرده به وقت دیوار تهران و نسبت به روزی که آن روز معاملاتی در آن باز شده‌اند سنجیده می‌شوند. پس سیگنال ساعت ۰۰:۳۰ تهران هنوز مال روز قبل است و «ساعت مرده (انتهای روز)» حساب می‌شود. سیگنالی که دقیقاً ساعت ۰۳:۳۰ می‌آید (مثلاً هر سیگنال ۱ روزه) جزو روز جدید است با حرکت صفر ← Neutral + ساعت مرده.

## منطق دسته‌بندی روز
حرکت هر بازه = حرکت خالص `(close آخرین کندل − open اولین کندل) / open اولین کندل` روی کندل‌های ۳۰ دقیقه‌ای BTCUSDT.

| کلاس | شرط |
|---|---|
| Very Strong | هر دو بازهٔ لندن و آمریکا ≥ آستانه، **هم‌جهت** |
| Mixed Direction | هر دو ≥ آستانه، **خلاف جهت** |
| Power | فقط یکی از دو بازه ≥ آستانه |
| Neutral | هیچ‌کدام |

پیش‌فرض‌ها: آستانه ۲٪ · لندن ۱۱:۳۰–۱۴:۳۰ · آمریکا ۱۶:۳۰–۱۹:۳۰ · ساعت مرده تا ۱۱:۰۰ (از شروع روز ۰۳:۳۰) و از ۲۱:۳۰ تا پایان روز.

* هر سیگنال با **زمان تولید خودش** دسته‌بندی می‌شود (`candle_close_time`، در غیر این صورت `signal_at`).
* سیگنال در ساعت مرده ← بلافاصله: حرکت BTC از شروع روز معاملاتی (۰۳:۳۰ تهران) تا لحظهٔ سیگنال ≥ آستانه = Power، وگرنه Neutral، با برچسب «ساعت مرده».
* **قیمت لحظهٔ سیگنال = close آخرین کندل ۳۰ دقیقه‌ای بسته‌شده** تا آن لحظه (کندلِ در حال تشکیل هرگز استفاده نمی‌شود تا اطلاعات آینده نشت نکند).
* سیگنال خارج از ساعت مرده ← تا بسته‌شدن بازهٔ آمریکا **Pending** (با تمایل تقریبی صعودی/نزولی/خنثی)، بعد قفل می‌شود.
* برچسب «کم‌حجم / تعطیل‌مانند»: مجموع حجم لندن+آمریکای آن روز < ۵۰٪ میانهٔ ۱۴ روز قبل (قابل تنظیم، ۰ = خاموش).

## دو حالت آمار
* **آمار لحظهٔ سیگنال (قابل‌اجرا) — پیش‌فرض:** فقط با کندل‌های بسته‌شدهٔ تا لحظهٔ سیگنال؛ هرگز Pending نمی‌شود و **بعد از ثبت هرگز تغییر نمی‌کند**. تا بسته‌شدن لندن فقط حرکت روز (Power/Neutral)، بعد از لندن فقط لندن، بعد از آمریکا هر دو (Very Strong / Mixed فقط برای سیگنال‌های بعد از بسته‌شدن آمریکا ممکن است). پنجرهٔ بسته‌شدهٔ دارای کندل گمشده ← NO_DATA.
* **آمار پایان‌روز (قفل بعد از آمریکا):** کلاس با دانستن کل روز؛ مرجع مقایسه است و قابل معامله نیست. سیگنال‌های امروز تا بسته‌شدن آمریکا Pending و خارج از آمار میکس‌اند.

## میکس هوشمند
VERY_STRONG / POWER / MIXED ← سیگنال اصلی · NEUTRAL ← سیگنال معکوس (قابل تغییر برای هر کلاس).
دکمهٔ «منطق وارونه» عکس این انتخاب را برای راستی‌آزمایی نشان می‌دهد. سیگنال‌های Pending از آمار میکس خارج‌اند.

## داده و معماری
* سیگنال‌ها: `reverse_signal_outcomes` + join یک‌به‌یک به `signal_outcomes` (فقط خواندن، CANCELLED حذف) — هیچ منطق تولید/تعیین نتیجهٔ سیگنال تغییر نکرده است.
* قیمت BTC: همان Edge Function موجود `market-data` (`fetchKlinesRange`) — **نیازی به Edge Function یا cron جدید نیست**. قدرت روز در مرورگر محاسبه می‌شود، پس با هر تغییر آستانه/بازه فوراً بازمحاسبه می‌شود.
* تنظیمات عمومی: جدول تک‌ردیفه `power_mix_config` (کاربران فقط SELECT؛ مدیر با `supabase/admin/power_mix_config.sql` تغییر می‌دهد).
* تنظیمات شخصی: هر کاربر می‌تواند در همان صفحه مقادیر را فقط برای نمای خودش (localStorage مرورگر) عوض کند.
* کارت سیگنال معکوس = `ReversePlusSignalCard` (جزئیات ← `/reverse-plus/signal/:id`). کارت سیگنال اصلی = همان قالب با همان محاسبهٔ ماشین‌حساب محلی (`computeSignalSummary`)، جزئیات ← صفحهٔ دارایی Signal Lab.

## فایل‌ها
جدید: `src/powerMix/*` (tehranTime, config, dayPower, mix + تست‌ها) · `src/services/powerMixService.ts` · `src/pages/PowerMixPage.tsx` · `src/components/PowerMix{Chips,LiveCard,OriginalCard,Compare,SettingsPanel}.tsx` · `src/components/LabStats.tsx` · `src/i18n/powerMixTranslations.ts` · `supabase/migrations/20261115000000_power_mix_config.sql` · `supabase/admin/power_mix_config.sql` · `supabase/rollback/power_mix_down.sql` · `supabase/tests/power_mix_rls.sql`
ویرایش‌شده: `src/App.tsx` (۱ مسیر) · `src/components/Layout.tsx` (۱ آیتم منو) · `src/i18n/translations.ts` (merge ترجمه‌ها)

## برگشت
حذف جدول: `supabase/rollback/power_mix_down.sql`. صفحه بدون جدول هم با پیش‌فرض‌های داخلی کار می‌کند.

## به‌روزرسانی ۲۰۲۶-۱۱-۲۰
* **کارت یکسان** (`PowerMixSignalCard`) برای اصلی و معکوس: امتیاز + درصد و USDT سود/زیان خالص + همان شبکهٔ معیارها.
* **محاسبهٔ معکوس = معکوس پلاس** (`powerMix/tradeCalc.ts`): بک‌تست مرکزی `reverse_plus_backtests` + اهرم/مبلغ محلی + کارمزد/لغزش؛ اصلی با همان سناریو به USDT تبدیل می‌شود. بدون بک‌تست ← نتیجهٔ آزمایشگاه (برچسب «نتیجهٔ آزمایشگاه»). «ورود فعال نشد» معامله حساب نمی‌شود.
* **پلهٔ «قوی»** (`strongPct`، ۰ = خاموش) و **انتخاب جدا برای ساعت مرده** (`selection.DEAD`، پیش‌فرض «طبق نوع روز»).
* **دماسنج بازار** (`thermo.ts`، `MarketThermometer`) در کارت وضعیت، سابقهٔ روزها و کارت هر سیگنال.
* **سابقهٔ روزها** (`history.ts`) و **تقویم شمسی/میلادی** (`dateRange.ts`, `jalali.ts`) روی روز معاملاتی.
* سقف بارگذاری ۵۰۰۰ سیگنال (با هشدار)، به‌روزرسانی دقیقه‌ای سیگنال‌های جدید و بک‌تست‌ها.
* مایگریشن: `20261120000000_power_mix_strong_dead.sql` (rollback: `power_mix_strong_dead_down.sql`).

## Day-% model · strong reversal band · presets · levels auto-tune (Dec 2026)

- **Class by BTC day-%** (`day_basis`, default on): NEUTRAL < power threshold <= POWER < strong threshold <= STRONG, measured on the BTC move from the 03:30 Tehran
  day open up to the signal time (the "BTC day-%" thermometer, either direction). VERY_STRONG / MIXED still come from London + US (market thermometer). Off = old session model.
- **Strong reversal point (نقطه بازگشت قوی)** — a band at the top of that scale: |move| from `reversal_from_pct` up to a ceiling that is either the day's own
  recorded extreme (`auto`) or a fixed `reversal_to_pct` (`manual`, e.g. 9→10). Its pick (original / reverse / none) wins over dead hours and the day class.
  "Off" (`byClass`) changes nothing: the Strong tier just continues upwards.
- **Very strong / mixed direction** options: `partial_windows`, `dead_uses_day_class` (both off by default).
- **Presets**: named settings saved in this browser (`pm_mix_presets_v1`), reloadable into the editor.
- **Levels auto-tune** (button next to the thresholds): grid search over power / strong (and the band start when on) on the closed trades of the current date range;
  highest net USDT wins (min 8 closed trades). Only fills the editor.
- **Thermometers** — #1 = market power (London + US, partial windows included), #2 = plain BTC % since day open. **Signal cards** are real links (open in a new tab).
