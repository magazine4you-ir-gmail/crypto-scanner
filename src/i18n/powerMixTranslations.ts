// Power Mix Lab (میکس هوشمند) — translations. Additive: merged into the main dictionary, existing keys are never overwritten.
// Prefix "pm"; the single navigation key is "powerMix".
type Dict = Record<string, { fa: string; en: string }>;

export const powerMixTranslations: Dict = {
  // ---- navigation / page -------------------------------------------------------------------------
  powerMix: { fa: 'میکس هوشمند', en: 'Power Mix Lab' },
  pmDescription: {
    fa: 'سیگنال‌های عادی و معکوس بر اساس قدرت روند روزانهٔ بیت‌کوین (به وقت ایران) ترکیب می‌شوند: در روزهای پرقدرت سیگنال اصلی، در روزهای خنثی سیگنال معکوس معتبر است.',
    en: "Normal and reverse signals are mixed by Bitcoin's daily trend power (Tehran time): the original signal counts on strong days, the reverse one on neutral days.",
  },
  pmLoadFailed: { fa: 'بارگذاری داده‌ها ممکن نشد', en: 'Could not load the data' },
  pmNoCandles: {
    fa: 'قیمت‌های بیت‌کوین در دسترس نیست؛ دسته‌بندی روز انجام نشد.',
    en: 'Bitcoin prices are unavailable, so days could not be classified.',
  },
  pmNoData: { fa: 'هنوز سیگنالی برای میکس وجود ندارد.', en: 'There are no signals to mix yet.' },

  // ---- live status ---------------------------------------------------------------------------------
  pmLiveTitle: { fa: 'وضعیت امروز', en: "Today's status" },
  pmBtcNow: { fa: 'قیمت BTC', en: 'BTC price' },
  pmLondon: { fa: 'لندن', en: 'London' },
  pmUs: { fa: 'آمریکا', en: 'US' },
  pmDayMove: { fa: 'حرکت از ابتدای روز', en: 'Move since day start' },
  pmWindowPending: { fa: 'در حال شکل‌گیری', en: 'In progress' },
  pmWindowWaiting: { fa: 'شروع نشده', en: 'Not started' },
  pmUseOriginal: { fa: 'از سیگنال اصلی استفاده کن', en: 'Use the original signal' },
  pmUseReverse: { fa: 'از سیگنال معکوس استفاده کن', en: 'Use the reverse signal' },
  pmUseNone: { fa: 'طبق تنظیمات فعلی هیچ‌کدام انتخاب نمی‌شود', en: 'Neither side is selected by the current settings' },
  pmUseWait: { fa: 'هنوز نمی‌شود تصمیم گرفت', en: 'Too early to decide' },
  pmApprox: {
    fa: 'تقریبی است و تا بسته شدن بازهٔ آمریکا ممکن است تغییر کند.',
    en: 'Approximate — it can change until the US window closes.',
  },
  pmBasedOnDead: {
    fa: 'ساعت مرده است: طبقه‌بندی بر اساس حرکت BTC از ابتدای روز تا همین لحظه است.',
    en: 'Dead hours: classified by the BTC move from day start until now.',
  },

  // ---- day classes ---------------------------------------------------------------------------------
  pmClassVERY_STRONG: { fa: 'خیلی قوی', en: 'Very strong' },
  pmClassPOWER: { fa: 'پرقدرت', en: 'Power' },
  pmClassMIXED: { fa: 'جهت‌های مخالف', en: 'Mixed direction' },
  pmClassNEUTRAL: { fa: 'خنثی', en: 'Neutral' },
  pmPending: { fa: 'در حال تعیین', en: 'Pending' },
  pmNoDay: { fa: 'بدون داده BTC', en: 'No BTC data' },
  pmDead: { fa: 'ساعت مرده', en: 'Dead hours' },
  pmLowVolume: { fa: 'بازار کم‌حجم / تعطیل‌مانند', en: 'Low-volume / holiday-like' },
  pmTendUP: { fa: 'تمایل: صعودی', en: 'Leaning: up' },
  pmTendDOWN: { fa: 'تمایل: نزولی', en: 'Leaning: down' },
  pmTendFLAT: { fa: 'تمایل: خنثی', en: 'Leaning: flat' },
  pmPickOriginal: { fa: 'اصلی', en: 'Original' },
  pmPickReverse: { fa: 'معکوس', en: 'Reverse' },

  // ---- views / comparison ---------------------------------------------------------------------------
  pmViewMix: { fa: 'میکس هوشمند', en: 'Smart mix' },
  pmViewOriginal: { fa: 'فقط عادی', en: 'Original only' },
  pmViewReverse: { fa: 'فقط معکوس', en: 'Reverse only' },
  pmInvert: { fa: 'منطق وارونه (راستی‌آزمایی)', en: 'Inverted logic (verification)' },
  pmInvertOn: {
    fa: 'منطق میکس وارونه شده است: روزهای پرقدرت ← معکوس، روزهای خنثی ← اصلی.',
    en: 'The mix logic is inverted: strong days ← reverse, neutral days ← original.',
  },
  pmCompareTitle: { fa: 'مقایسه سه حالت', en: 'Three-way comparison' },
  pmClosed: { fa: 'بسته‌شده', en: 'Closed' },
  pmExcluded: { fa: 'خارج از میکس', en: 'Left out of the mix' },
  pmExcludedDetail: {
    fa: 'در حال تعیین: {p} · بدون داده BTC: {d} · انتخاب‌نشده توسط تنظیمات: {n}',
    en: 'Pending: {p} · no BTC data: {d} · not selected by settings: {n}',
  },

  // ---- filters / list --------------------------------------------------------------------------------
  pmDayType: { fa: 'نوع روز', en: 'Day type' },
  pmAllDays: { fa: 'همه روزها', en: 'All days' },
  pmOriginDirection: { fa: 'جهت سیگنال اصلی', en: 'Original direction' },
  pmShowMore: { fa: 'نمایش بیشتر', en: 'Show more' },
  pmShown: { fa: 'نمایش', en: 'Showing' },
  pmOf: { fa: 'از', en: 'of' },
  pmResult: { fa: 'نتیجه', en: 'Result' },
  pmSmallSample: {
    fa: 'نمونه هنوز کوچک است (کمتر از ۳۰ معامله بسته‌شده)؛ به این آمار تکیه نکنید.',
    en: 'Sample is still small (< 30 closed trades); do not rely on these numbers yet.',
  },
  pmHindsightNote: {
    fa: 'دسته‌بندی هر روز پس از بسته شدن بازهٔ آمریکا قفل می‌شود؛ پس برای سیگنالی که قبل از آن صادر شده، آمار با دانستنِ حرکت کامل روز محاسبه شده است (نه آنچه لحظهٔ صدور معلوم بود).',
    en: "Each day's class locks once the US window closes, so for signals issued earlier the stats use the full day's move (not what was known at issue time).",
  },

  // ---- settings --------------------------------------------------------------------------------------
  pmSettings: { fa: 'تنظیمات میکس', en: 'Mix settings' },
  pmSettingsHint: {
    fa: 'مقادیر پیش‌فرض عمومی توسط مدیر تعیین می‌شود. تغییرهای شما فقط در همین مرورگر و فقط برای نمای خودتان اعمال می‌شود و روی سیگنال‌ها و آمار دیگران اثری ندارد.',
    en: 'Global defaults are set by the admin. Your changes apply only in this browser, only to your own view, and never affect signals or anyone else.',
  },
  pmThreshold: { fa: 'آستانهٔ «پرقدرت» — حرکت BTC (٪)', en: 'Power threshold — BTC move (%)' },
  pmLondonWindow: { fa: 'بازهٔ لندن (وقت ایران)', en: 'London window (Tehran)' },
  pmUsWindow: { fa: 'بازهٔ آمریکا (وقت ایران)', en: 'US window (Tehran)' },
  pmDeadWindow: { fa: 'ساعت مرده: از – تا', en: 'Dead hours: from – to' },
  pmDeadLate: { fa: 'ساعت مرده: از این ساعت تا پایان روز', en: 'Dead hours: from this time to end of day' },
  pmFrom: { fa: 'از', en: 'From' },
  pmTo: { fa: 'تا', en: 'To' },
  pmSelection: { fa: 'کدام سیگنال معتبر است؟', en: 'Which signal counts?' },
  pmSelOriginal: { fa: 'اصلی', en: 'Original' },
  pmSelReverse: { fa: 'معکوس', en: 'Reverse' },
  pmSelNone: { fa: 'هیچ‌کدام', en: 'Neither' },
  pmLowVolRatio: { fa: 'آستانهٔ کم‌حجم (نسبت به میانهٔ ۱۴ روز؛ ۰ = خاموش)', en: 'Low-volume ratio (vs 14-day median; 0 = off)' },
  pmSave: { fa: 'ذخیره برای من', en: 'Save for me' },
  pmResetDefaults: { fa: 'بازگشت به پیش‌فرض عمومی', en: 'Back to global defaults' },
  pmPersonalActive: { fa: 'تنظیمات شخصی فعال است', en: 'Personal settings active' },
  pmGlobalActive: { fa: 'پیش‌فرض عمومی', en: 'Global defaults' },
  pmMixModeLocked: { fa: 'آمار پایان‌روز (قفل بعد از آمریکا)', en: 'End-of-day stats (locks after US)' },
  pmMixModeExecutable: { fa: 'آمار لحظهٔ سیگنال (قابل‌اجرا)', en: 'At-signal stats (executable)' },
  pmMixModeHintLocked: {
    fa: 'روز معاملاتی از ۰۳:۳۰ تهران تا ۰۳:۳۰ بعدی است. کلاس روز بعد از بسته‌شدن بازهٔ آمریکا قفل می‌شود و سیگنال‌های زودتر با دانستن کل روز دسته‌بندی می‌شوند (مرجع مقایسه؛ قابل معامله نیست). سیگنال‌های ساعت مرده همان لحظه دسته‌بندی می‌شوند.',
    en: "The trading day runs 03:30 Tehran to 03:30. The class locks after the US window and earlier signals are classified with hindsight (a reference, not tradable). Dead-hours signals are classified at signal time.",
  },
  pmMixModeHintExecutable: {
    fa: 'فقط با کندل‌های بسته‌شدهٔ تا لحظهٔ صدور سیگنال دسته‌بندی می‌شود و بعد از آن هرگز تغییر نمی‌کند. آمار هر روز ساعت ۰۳:۳۰ تهران ریست می‌شود — مناسب برای ارزیابی لبهٔ واقعی ترید.',
    en: 'Uses only candles closed by signal time and never changes afterwards. The day resets at 03:30 Tehran — suitable for measuring a tradable edge.',
  },
  pmTimeRange: { fa: 'بازهٔ زمانی', en: 'Time range' },
  pmRange1d: { fa: 'امروز', en: 'Today' },
  pmRange7d: { fa: '۱ هفته', en: '1 week' },
  pmRange30d: { fa: '۱ ماه', en: '1 month' },
  pmRange90d: { fa: '۳ ماه', en: '3 months' },
  pmRangeAll: { fa: 'همه', en: 'All time' },

  pmInvalid: { fa: 'بازه‌ها معتبر نیستند (لندن باید قبل از آمریکا تمام شود و ساعت‌ها ترتیب درست داشته باشند).', en: 'The windows are not valid (London must end before US starts and times must be in order).' },

  // ---- strength ladder / dead-hours pick --------------------------------------------------------------
  pmClassSTRONG: { fa: 'قوی', en: 'Strong' },
  pmStrongPct: { fa: 'آستانهٔ «قوی» (٪) — ۰ = خاموش', en: 'Strong threshold (%) — 0 = off' },
  pmStrongHint: {
    fa: 'پله‌ها: زیر آستانهٔ پرقدرت = خنثی ← از آستانهٔ پرقدرت تا آستانهٔ قوی = پرقدرت ← از آستانهٔ قوی به بالا = قوی (جهت‌ها هم‌سو نیست) یا خیلی قوی (لندن و آمریکا هم‌جهت‌اند). قدرت روز = |لندن + آمریکا| وقتی هم‌جهت‌اند، وگرنه بزرگ‌ترین بازه. روز با دو بازهٔ بزرگِ مخالف همیشه «جهت‌های مخالف» می‌ماند.',
    en: 'Ladder: below the power threshold = neutral → power threshold up to the strong threshold = power → at/above the strong threshold = strong (sessions not aligned) or very strong (London and US move the same way). Day strength = |London + US| when aligned, otherwise the larger session. A day with two big opposite sessions stays "mixed direction".',
  },
  pmSelDead: { fa: 'ساعت مرده', en: 'Dead hours' },
  pmSelByClass: { fa: 'طبق نوع روز (پیش‌فرض)', en: 'By day class (default)' },
  pmSelDeadHint: {
    fa: 'سیگنال‌هایی که در ساعت مرده صادر شده‌اند جدا از نوع روز تنظیم می‌شوند.',
    en: 'Signals issued in dead hours get their own pick, separate from the day class.',
  },
  pmInvalidStrong: { fa: 'آستانهٔ «قوی» باید ۰ (خاموش) یا بزرگ‌تر از آستانهٔ پرقدرت باشد.', en: 'The strong threshold must be 0 (off) or above the power threshold.' },

  // ---- thermometer -----------------------------------------------------------------------------------
  pmThermoTitle: { fa: 'دماسنج بازار', en: 'Market thermometer' },
  pmThermoValue: { fa: 'قدرت ترکیبی', en: 'Combined strength' },
  pmThermoBear: { fa: 'نزولی', en: 'Bearish' },
  pmThermoBull: { fa: 'صعودی', en: 'Bullish' },
  pmThermoNeutral: { fa: 'خنثی', en: 'Neutral' },
  pmThermoNoData: { fa: 'داده‌ای نیست', en: 'No data' },
  pmZoneNEUTRAL: { fa: 'خنثی', en: 'Neutral' },
  pmZoneMODERATE: { fa: 'پرقدرت', en: 'Power' },
  pmZoneSTRONG: { fa: 'قوی', en: 'Strong' },
  pmZoneEXTREME: { fa: 'خیلی قوی', en: 'Very strong' },
  pmThermoConflict: { fa: 'لندن و آمریکا خلاف هم‌اند؛ دما صفر می‌شود ولی بازار آرام نیست.', en: 'London and US oppose each other: the value cancels out but the market is not quiet.' },
  pmThermoHint: {
    fa: 'عدد = حرکت لندن + حرکت آمریکا (تا قبل از شروع پنجره‌ها: حرکت از شروع روز). قرمز = نزولی، سبز = صعودی، وسط = خنثی؛ خط‌ها آستانه‌های تنظیمات هستند.',
    en: 'Value = London move + US move (before the windows start: move since day start). Red = bearish, green = bullish, middle = neutral; ticks are your threshold settings.',
  },

  // ---- calendar range --------------------------------------------------------------------------------
  pmDateRange: { fa: 'بازهٔ تاریخ (تقویم)', en: 'Date range (calendar)' },
  pmRangeCustom: { fa: 'بازهٔ دلخواه', en: 'Custom range' },
  pmDateFrom: { fa: 'از تاریخ', en: 'From' },
  pmDateTo: { fa: 'تا تاریخ', en: 'To' },
  pmCalJalali: { fa: 'شمسی', en: 'Jalali' },
  pmCalGregorian: { fa: 'میلادی', en: 'Gregorian' },
  pmDateClear: { fa: 'پاک کردن تاریخ', en: 'Clear dates' },
  pmDateInvalid: { fa: 'تاریخ شروع باید قبل از تاریخ پایان باشد.', en: 'The start date must be before the end date.' },
  pmDateHint: {
    fa: 'روز بر اساس تقویم تهران (۰۰:۰۰ تا ۲۴:۰۰) و روی زمان صدور سیگنال اعمال می‌شود؛ هر دو سر بازه شامل می‌شوند.',
    en: 'Days follow the Tehran calendar (00:00–24:00) and apply to the signal time; both ends are included.',
  },
  pmDateYear: { fa: 'سال', en: 'Year' },
  pmDateMonth: { fa: 'ماه', en: 'Month' },
  pmDateDay: { fa: 'روز', en: 'Day' },

  // ---- unified signal card ----------------------------------------------------------------------------
  pmScore: { fa: 'امتیاز', en: 'Score' },
  pmQuality: { fa: 'کیفیت ورود', en: 'Entry quality' },
  pmNetPnl: { fa: 'سود/زیان خالص', en: 'Net P&L' },
  pmNetPnlUsd: { fa: 'سود/زیان (USDT)', en: 'P&L (USDT)' },
  pmRoi: { fa: 'بازده روی مارجین', en: 'ROI on margin' },
  pmEntryUsed: { fa: 'ورود', en: 'Entry' },
  pmExit: { fa: 'خروج', en: 'Exit' },
  pmSourcePLUS: { fa: 'محاسبه: معکوس پلاس', en: 'Calc: Reverse Plus' },
  pmSourceLAB: { fa: 'نتیجهٔ آزمایشگاه', en: 'Lab result' },
  pmStOPEN: { fa: 'باز', en: 'Open' },
  pmStWIN: { fa: 'سود', en: 'Win' },
  pmStLOSS: { fa: 'ضرر', en: 'Loss' },
  pmStEXPIRED: { fa: 'منقضی', en: 'Expired' },
  pmStNO_ENTRY: { fa: 'ورود فعال نشد', en: 'Entry not reached' },
  pmStUNKNOWN: { fa: 'نامشخص', en: 'Undecided' },
  pmLiquidated: { fa: 'لیکویید', en: 'Liquidated' },

  // ---- extra statistics --------------------------------------------------------------------------------
  pmNetUsd: { fa: 'سود خالص (USDT)', en: 'Net profit (USDT)' },
  pmMaxDd: { fa: 'بیشینهٔ افت (USDT)', en: 'Max drawdown (USDT)' },
  pmNoEntry: { fa: 'بدون ورود', en: 'No entry' },
  pmTotalR: { fa: 'مجموع R', en: 'Total R' },
  pmLiqCount: { fa: 'لیکوید شده', en: 'Liquidated' },
  pmBestWorst: { fa: 'بهترین / بدترین (USDT)', en: 'Best / worst (USDT)' },
  pmCountedClosed: { fa: 'بسته‌شده', en: 'Closed' },

  // ---- scenario bar (shared with the Reverse Plus pages) -------------------------------------------------
  pmScenario: { fa: 'سناریوی محاسبه — همان تنظیمات معکوس پلاس', en: 'Calculation scenario — same as Reverse Plus' },
  pmLeverage: { fa: 'اهرم', en: 'Leverage' },
  pmSizing: { fa: 'اندازهٔ پوزیشن', en: 'Position sizing' },
  pmFixedRisk: { fa: 'ریسک ثابت', en: 'Fixed risk' },
  pmFixedNotional: { fa: 'حجم ثابت', en: 'Fixed notional' },
  pmAmount: { fa: 'مبلغ (USDT)', en: 'Amount (USDT)' },
  pmScenarioHint: {
    fa: 'سود و زیان معکوس‌ها از بک‌تست معکوس پلاس (ورود پیشنهادی، حد ضرر و هدف معکوس، کارمزد و لغزش) با همین اهرم و مبلغ محاسبه می‌شود؛ اصلی هم با همین سناریو به USDT تبدیل می‌شود. این مقادیر با صفحات معکوس پلاس مشترک و فقط در همین مرورگر ذخیره می‌شوند.',
    en: 'Reverse P&L comes from the Reverse Plus backtest (recommended entry, reverse stop / target, fees and slippage) with this leverage and amount; the original is converted to USDT with the same scenario. Values are shared with the Reverse Plus pages and stored in this browser only.',
  },
  pmScenarioSave: { fa: 'ذخیره', en: 'Save' },

  // ---- day history ---------------------------------------------------------------------------------------
  pmHistoryTitle: { fa: 'سابقهٔ روزها', en: 'Day history' },
  pmHistoryHint: {
    fa: 'هر ردیف یک روز معاملاتی (۰۳:۳۰ تا ۰۳:۳۰ تهران) است: دما، نوع روز، تعداد سیگنال‌ها و نتیجهٔ میکس. روی یک روز بزنید تا آمار و فهرست فقط همان روز نشان داده شود.',
    en: 'Each row is one trading day (03:30 → 03:30 Tehran): temperature, day class, signal count and the mix result. Tap a day to see the stats and list for that day only.',
  },
  pmHistoryDay: { fa: 'روز', en: 'Day' },
  pmHistorySignals: { fa: 'سیگنال', en: 'Signals' },
  pmHistoryMix: { fa: 'میکس', en: 'Mix' },
  pmHistoryPick: { fa: 'فیلتر همین روز', en: 'Filter to this day' },
  pmHistoryEmpty: { fa: 'روزی در این بازه نیست.', en: 'No days in this range.' },
  pmHistoryMore: { fa: 'نمایش روزهای بیشتر', en: 'Show more days' },
  pmDayPending: { fa: 'در حال تعیین', en: 'Pending' },

  // ---- notices ---------------------------------------------------------------------------------------
  pmTruncated: { fa: 'فقط {n} سیگنال آخر بارگذاری شد؛ سابقهٔ قدیمی‌تر ناقص است.', en: 'Only the latest {n} signals were loaded; older history is incomplete.' },
  pmNoBacktest: {
    fa: 'برای {n} سیگنال معکوس هنوز بک‌تست معکوس پلاس وجود ندارد؛ برای آن‌ها نتیجهٔ آزمایشگاه معکوس استفاده شد.',
    en: '{n} reverse signals have no Reverse Plus backtest yet; their Reverse Lab result is used instead.',
  },
  pmBtFailed: { fa: 'خواندن بک‌تست معکوس پلاس ممکن نشد؛ همهٔ معکوس‌ها با نتیجهٔ آزمایشگاه نمایش داده شدند.', en: 'Could not read the Reverse Plus backtests; all reverse results use the Reverse Lab outcome.' },
    pmAutoTune: { fa: 'تنظیم خودکار', en: 'Auto-tune' },
  pmAutoHint: {
    fa: 'بر اساس سیگنال‌های بسته‌شده (سود / زیان / منقضی) در بازهٔ تاریخ فعلی، برای هر نوع روز بهترین انتخاب «اصلی / معکوس / هیچ‌کدام» را پیشنهاد می‌دهد. آستانه‌ها و بازه‌های زمانی عوض نمی‌شوند. نتیجه فقط روی پیش‌نویس تنظیمات شما اعمال می‌شود تا «ذخیره برای من» را بزنید.',
    en: 'Using closed signals (win / loss / expired) in the current date range, suggests the best original / reverse / neither pick per day class. Thresholds and time windows are not changed. Applies only to your draft until you press Save for me.',
  },
  pmAutoNoData: {
    fa: 'سیگنالی برای محاسبه نیست؛ اول صفحه را بارگذاری کنید.',
    en: 'No signals to analyse — load the page first.',
  },
  pmAutoResult: { fa: 'پیشنهاد تنظیم خودکار', en: 'Auto-tune suggestion' },
  pmAutoOverall: {
    fa: 'روی {n} سیگنال نهایی · میکس پیشنهادی: {usd} USDT · {r}R · نرخ برد {wr} · {c} معاملهٔ بسته',
    en: 'On {n} final signals · suggested mix: {usd} USDT · {r}R · win rate {wr} · {c} closed trades',
  },
  pmAutoWeak: { fa: 'نمونه کوچک', en: 'small sample' },
  pmAutoNote: {
    fa: 'معیار اصلی: بیشترین سود خالص USDT؛ در صورت تساوی مجموع R و بعد نرخ برد. اگر هر دو طرف منفی باشند «هیچ‌کدام» انتخاب می‌شود. این بهینه‌سازی روی گذشته است و آینده را تضمین نمی‌کند.',
    en: 'Primary metric: highest net USDT; ties broken by total R then win rate. If both sides are negative, “neither” is chosen. This fits the past only and does not guarantee the future.',
  },
    pmAutoTune: { fa: 'تنظیم خودکار', en: 'Auto-tune' },
  pmAutoMetrics: { fa: 'معیارها', en: 'Metrics' },
  pmAutoAllMetrics: { fa: 'همه', en: 'All' },
  pmAutoDefaultMetrics: { fa: 'پیش‌فرض پیشنهادی', en: 'Suggested defaults' },
  pmAutoClearMetrics: { fa: 'هیچکدام', en: 'None' },
  pmAutoNoMetrics: {
    fa: 'حداقل یک معیار را از چک‌لیست روشن کنید.',
    en: 'Turn on at least one metric in the checklist.',
  },
  pmAutoMetricsHint: {
    fa: 'معیارهای روشن‌شده با هم در رتبه‌بندی اصلی / معکوس / هیچ‌کدام دخیل‌اند. «همه» = تمام آمار جدول مقایسه. معیارهای منفی (زیان، منقضی، افت، بدون ورود) هرچه کمتر بهتر.',
    en: 'Enabled metrics jointly rank original / reverse / neither. “All” uses every comparison-table stat. For negative metrics (loss, expired, drawdown, no entry), lower is better.',
  },
  pmAutoMetricsUsed: { fa: 'معیارهای استفاده‌شده', en: 'Metrics used' },
  pmAutoHint: {
    fa: 'بر اساس سیگنال‌های بسته‌شده در بازهٔ تاریخ فعلی و معیارهای انتخاب‌شده، برای هر نوع روز بهترین انتخاب را پیشنهاد می‌دهد. فقط جدول «کدام سیگنال معتبر است» عوض می‌شود.',
    en: 'Using closed signals in the current date range and the selected metrics, suggests the best pick per day class. Only the “which signal counts” table is changed.',
  },
  pmAutoNoData: {
    fa: 'سیگنالی برای محاسبه نیست؛ اول صفحه را بارگذاری کنید.',
    en: 'No signals to analyse — load the page first.',
  },
  pmAutoResult: { fa: 'پیشنهاد تنظیم خودکار', en: 'Auto-tune suggestion' },
  pmAutoOverall: {
    fa: 'روی {n} سیگنال نهایی · میکس پیشنهادی: {usd} USDT · {r}R · نرخ برد {wr} · {c} معاملهٔ بسته',
    en: 'On {n} final signals · suggested mix: {usd} USDT · {r}R · win rate {wr} · {c} closed trades',
  },
  pmAutoWeak: { fa: 'نمونه کوچک', en: 'small sample' },
  pmAutoNote: {
    fa: 'هر معیار روشن یک رتبه به هر گزینه می‌دهد؛ مجموع رتبه کمتر برنده است. اگر برنده هنوز netUsd و امید ریاضی منفی باشد، «هیچ‌کدام» ترجیح داده می‌شود. این برازش گذشته است نه تضمین آینده.',
    en: 'Each enabled metric ranks the options; the lowest rank-sum wins. If the winner still has negative netUsd and expectancy, “neither” is preferred. Past fit only — not a future guarantee.',
  },

  pmMetric_closed: { fa: 'بسته‌شده', en: 'Closed' },
  pmMetric_winRate: { fa: 'نرخ برد', en: 'Win rate' },
  pmMetric_wins: { fa: 'سود (تعداد)', en: 'Wins (count)' },
  pmMetric_losses: { fa: 'زیان (تعداد)', en: 'Losses (count)' },
  pmMetric_expired: { fa: 'منقضی (تعداد)', en: 'Expired (count)' },
  pmMetric_expectancyR: { fa: 'امید ریاضی (R)', en: 'Expectancy (R)' },
  pmMetric_profitFactor: { fa: 'ضریب سود', en: 'Profit factor' },
  pmMetric_totalPnl: { fa: 'مجموع PnL ٪', en: 'Total PnL %' },
  pmMetric_netUsd: { fa: 'سود خالص (USDT)', en: 'Net profit (USDT)' },
  pmMetric_totalR: { fa: 'مجموع R', en: 'Total R' },
  pmMetric_maxDrawdown: { fa: 'بیشینهٔ افت (USDT)', en: 'Max drawdown (USDT)' },
  pmMetric_noEntry: { fa: 'بدون ورود', en: 'No entry' },

  // ---- strong reversal point («نقطه بازگشت قوی») + completed day-class settings ------------------------------------
  pmReversal: { fa: 'نقطه بازگشت قوی', en: 'Strong reversal point' },
  pmReversalHint: {
    fa: 'بالاترین بخش دماسنج درصد روز BTC: از «شروع» تا «سقف» (مثبت یا منفی). سقف می‌تواند خودکار (بیشترین درصد همان روز که برنامه ثبت می‌کند) یا دستی باشد؛ مثلاً از ۹ تا ۱۰. سیگنال‌هایی که در این بازه صادر شوند با این انتخاب سنجیده می‌شوند. «غیرفعال» = بخش «قوی» مثل قبل ادامه دارد و چیز دیگری عوض نمی‌شود. اولویت: نقطه بازگشت ← ساعت مرده ← نوع روز.',
    en: 'The top part of the BTC day-% thermometer: from "start" up to the "ceiling" (up or down). The ceiling is automatic (the day\'s highest % that the app records) or manual, e.g. 9 to 10. Signals issued inside the band use this pick. "Off" = the Strong tier simply continues and nothing else changes. Priority: reversal band > dead hours > day class.',
  },
  pmRvMode: {
    fa: 'سقف بازه',
    en: 'Band ceiling',
  },
  pmRvAuto: {
    fa: 'خودکار (بیشترین درصد روز)',
    en: 'Automatic (day\'s highest %)',
  },
  pmRvManual: {
    fa: 'دستی (عدد ثابت)',
    en: 'Manual (fixed value)',
  },
  pmRvPeakPct: {
    fa: 'شروع بازه (٪ حرکت روز)',
    en: 'Band start (% day move)',
  },
  pmRvPeakPctManual: {
    fa: 'سقف دستی (٪ حرکت روز)',
    en: 'Manual ceiling (% day move)',
  },
  pmRvRetrace: {
    fa: 'سقف دستی (٪) — فقط در حالت دستی',
    en: 'Manual ceiling (%) — manual mode only',
  },
  pmRvInvalid: {
    fa: 'شروع بازه باید بین ۰٫۱ تا ۴۰ باشد و سقف دستی کمتر از شروع نباشد.',
    en: 'The band start must be 0.1–40 and a manual ceiling cannot be below it.',
  },
  pmRvChip: { fa: 'نقطه بازگشت قوی', en: 'Strong reversal point' },
  pmRvPeak: { fa: 'بیشترین درصد امروز', en: 'Day\'s highest %' },
  pmRvPeakAt: { fa: 'ساعت ثبت', en: 'Recorded at' },
  pmRvRetraceNow: { fa: 'برگشت فعلی', en: 'Pullback now' },
  pmRvNeeded: { fa: 'لازم', en: 'needed' },
  pmRvActive: {
    fa: 'فعال — سیگنال‌های الان با انتخاب «نقطه بازگشت قوی» سنجیده می‌شوند',
    en: 'Active — signals now follow the "strong reversal point" pick',
  },
  pmRvWaiting: { fa: 'هنوز فعال نشده', en: 'Not active yet' },
  pmRvNotStrong: { fa: 'حرکت امروز هنوز به سطح «قوی» نرسیده', en: 'Today\'s move has not reached the strong level yet' },
  pmRvOff: { fa: 'غیرفعال (انتخاب: طبق نوع روز)', en: 'Off (pick: by day class)' },
  pmPartialWindows: { fa: 'پنجره‌های در حال اجرا هم حساب شوند (حرکتِ تا لحظهٔ سیگنال)', en: 'Count windows still running (move up to the signal)' },
  pmPartialWindowsHint: {
    fa: 'در حالت «قابل اجرا»، «خیلی قوی» و «جهت‌های مخالف» فقط وقتی دیده می‌شدند که هر دو پنجره بسته شده بود. با این گزینه، حرکتِ آمریکا تا همان لحظه هم حساب می‌شود (بدون استفاده از آینده).',
    en: 'In "executable" mode, "very strong" and "mixed direction" only appeared once BOTH windows had closed. With this on, the US move so far counts too (no future data used).',
  },
  pmDeadUsesDayClass: { fa: 'ساعت مرده بعد از بسته‌شدن لندن و آمریکا، نوع واقعی روز را بگیرد', en: 'Dead hours take the real day class once London and US are closed' },
  pmDeadUsesDayClassHint: {
    fa: 'قبلاً سیگنال‌های ساعت مرده (بعد از ۲۱:۳۰ تا ۰۳:۳۰) فقط با حرکت از ابتدای روز طبقه‌بندی می‌شدند و هرگز «خیلی قوی / جهت‌های مخالف» نمی‌شدند.',
    en: 'Dead-hours signals (21:30–03:30) used to be classed by the move since day open only, so they were never "very strong / mixed direction".',
  },
  pmClassHintVERY_STRONG: { fa: 'لندن و آمریکا هر دو قوی و هم‌جهت (در حالت «قوی» فعال: مجموعشان به سطح قوی برسد).', en: 'London and US both strong in the SAME direction (with the Strong tier on: their sum reaches the strong level).' },
  pmClassHintMIXED: { fa: 'لندن و آمریکا هر دو قوی ولی خلاف جهت هم.', en: 'London and US both strong but in OPPOSITE directions.' },
  pmClassCount: { fa: 'سیگنال در این بازه', en: 'signals in range' },
  pmOpenNewTabHint: { fa: 'کلیک راست / Ctrl+کلیک: باز شدن در تب جدید', en: 'Right-click / Ctrl+click: open in a new tab' },
  pmThermoDayNote: { fa: 'هنوز لندن/آمریکا شروع نشده؛ فعلاً عدد = حرکت از ابتدای روز.', en: 'London/US have not started; for now the value = move since day open.' },
  pmThermoDayTitle: { fa: 'دماسنج درصد روز BTC', en: 'BTC day-% thermometer' },
  pmRvBand: {
    fa: 'بازه',
    en: 'Band',
  },
  pmRvMoveNow: {
    fa: 'حرکت الان',
    en: 'Move now',
  },
  pmRvToAutoShort: {
    fa: 'سقف روز',
    en: 'day high',
  },
  pmDayBasis: {
    fa: 'طبقه‌بندی «خنثی / پرقدرت / قوی» از روی درصد روز BTC',
    en: 'Classify Neutral / Power / Strong by the BTC day-%',
  },
  pmDayBasisHint: {
    fa: 'روشن: خنثی، پرقدرت و قوی از حرکت BTC از ابتدای روز تا لحظهٔ سیگنال (همان دماسنج درصد روز) و با دو آستانهٔ بالا تعیین می‌شود و در طول روز تغییر می‌کند. «خیلی قوی» و «جهت‌های مخالف» همچنان از دماسنج بازار (لندن + آمریکا) می‌آیند. خاموش: مدل قدیمی (همه از لندن و آمریکا).',
    en: 'On: Neutral, Power and Strong come from the BTC move since the day open up to the signal (the day-% thermometer) with the two thresholds above and can change during the day. Very strong and mixed direction still come from the market thermometer (London + US). Off: the older model (all from London and US).',
  },

  // ---- by buy / sell positions ---------------------------------------------------------------------
  pmPosTitle: { fa: 'بر اساس موقعیت‌های خرید و فروش', en: 'By buy and sell positions' },
  pmPosFilters: { fa: 'فیلترهای فعال', en: 'Active filters' },
  pmPosCount: { fa: 'عدد موقعیت', en: 'positions' },
  pmPosBuy: { fa: 'خرید', en: 'buy' },
  pmPosSell: { fa: 'فروش', en: 'sell' },
  pmPosProfit: { fa: 'عدد سود', en: 'profit' },
  pmPosLoss: { fa: 'عدد زیان', en: 'loss' },
  pmPosAnd: { fa: 'و', en: 'and' },
  pmPosFlat: { fa: 'بدون نتیجه', en: 'flat' },
  pmPosCalc: { fa: 'محاسبه‌گر', en: 'Calculator' },
  pmPosNone: { fa: 'با این تنظیمات هنوز موقعیتی وجود ندارد.', en: 'There are no positions with these settings yet.' },
  pmPosFreq: { fa: 'موقعیت‌های {dir} در این تنظیمات بیشتر اتفاق افتاده ({a} در برابر {b}).', en: '{dir} positions happened more often with these settings ({a} vs {b}).' },
  pmPosFreqEqual: { fa: 'موقعیت‌های خرید و فروش در این تنظیمات برابر بوده‌اند ({n} به {n}).', en: 'Buy and sell positions are equal with these settings ({n} each).' },
  pmPosRate: { fa: 'درصد سودِ موقعیت‌های {dir} بالاتر است.', en: 'The profit share of {dir} positions is higher.' },
  pmPosNet: { fa: 'سود خالص موقعیت‌های {dir} بیشتر است.', en: 'Net profit is higher for {dir} positions.' },
  pmPosNote: {
    fa: 'موقعیت یعنی جهت معاملهٔ واقعی (در سیگنال معکوس، جهتِ معکوس). فقط معاملاتی که وارد شده‌اند شمرده می‌شوند (بدون ورود حذف است). «منقضی» بر اساس نتیجهٔ نهایی در سود یا زیان حساب می‌شود. همهٔ فیلترهای صفحه (بازهٔ تاریخ، نوع روز، تایم‌فریم، جهت و جستجو، حالت آمار و منطق وارونه) اعمال شده؛ تب وضعیت اعمال نمی‌شود.',
    en: 'A position is the direction of the trade really taken (for reverse signals, the reversed direction). Only entered trades count (no-entry is excluded). An expired trade counts as profit or loss by its final result. All page filters apply (date range, day type, timeframe, direction and search, stats mode and inverted logic); the status tab does not.',
  },

  pmPresets: { fa: 'پیش‌تنظیم‌های من', en: 'My presets' },
  pmPresetsHint: {
    fa: 'تنظیم فعلی را برای هر نوع بازار (صعودی، نزولی، خنثی، نزولی شدید، نزولی ضعیف، …) با نام دلخواه ذخیره کنید و هر وقت لازم شد با یک کلیک به ویرایشگر برگردانید. ذخیره‌شده‌ها فقط در همین مرورگر می‌مانند؛ بعد از بارگذاری باید «ذخیره» را بزنید تا اعمال شود.',
    en: 'Save the current settings under any name for each market type (bullish, bearish, neutral, strong bearish, weak bearish, …) and reload them with one tap. They stay in this browser only; after loading one, press "Save" to apply it.',
  },
  pmPresetsEmpty: { fa: 'هنوز پیش‌تنظیمی ذخیره نکرده‌اید.', en: 'No presets saved yet.' },
  pmPresetLoad: { fa: 'بارگذاری در ویرایشگر', en: 'Load into the editor' },
  pmPresetDelete: { fa: 'حذف', en: 'Delete' },
  pmPresetNamePh: { fa: 'نام پیش‌تنظیم، مثلاً نزولی شدید', en: 'Preset name, e.g. strong bearish' },
  pmPresetSave: { fa: 'ذخیرهٔ تنظیم فعلی', en: 'Save current settings' },
  pmPresetSaveAs: { fa: 'ذخیرهٔ تنظیم فعلی با این نام', en: 'Save the current settings under this name' },
  pmThrAutoTitle: { fa: 'تنظیم خودکار آستانه‌ها (بر اساس درصد روز BTC)', en: 'Auto-tune the levels (by BTC day-%)' },
  pmThrAuto: { fa: 'تنظیم خودکار آستانه‌ها', en: 'Auto-tune levels' },
  pmThrAutoRunning: { fa: 'در حال محاسبه', en: 'Working' },
  pmThrAutoHint: {
    fa: 'آستانهٔ «پرقدرت» و «قوی» (و اگر نقطه بازگشت روشن باشد شروع بازهٔ آن) را روی سیگنال‌های بستهٔ بازهٔ تاریخ فعلی امتحان می‌کند و انتخاب هر نوع روز را هم برای آن‌ها بهینه می‌کند. فقط ویرایشگر پر می‌شود؛ تا «ذخیره» نزنید چیزی عوض نمی‌شود.',
    en: 'Tries the Power and Strong levels (and the reversal-band start when it is on) on the closed signals of the current date range and tunes the per-class picks for each. It only fills the editor; nothing changes until you press "Save".',
  },
  pmThrAutoResult: { fa: 'پیشنهاد: پرقدرت {thr}٪ · قوی {strong} · {n} حالت آزمایش شد', en: 'Suggested: Power {thr}% · Strong {strong} · {n} combinations tried' },
  pmThrAutoUnreliable: { fa: 'هیچ حالتی به حداقل معاملهٔ بستهٔ لازم نرسید؛ مقادیر قبلی نگه داشته شد.', en: 'No combination reached the minimum number of closed trades; the previous levels were kept.' },
  pmThrAutoNote: { fa: 'برازش روی گذشته است و آینده را تضمین نمی‌کند؛ بازهٔ تاریخ را بزرگ‌تر بگیرید تا نمونه بیشتر شود.', en: 'A fit on the past only, not a promise; widen the date range for a bigger sample.' },
  pmOff: { fa: 'خاموش', en: 'off' },
};
