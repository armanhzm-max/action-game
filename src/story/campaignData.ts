import {
  ArmorTier,
  ArmorTierDef,
  DetectiveId,
  DetectiveProfile,
  SeasonId,
  WeaponId,
  WeaponStats,
} from '../types/game';

export const ARMOR_TIERS: ArmorTierDef[] = [
  {
    tier: 0,
    nameFa: 'پالتوی بارانی کلاسیک (سطح پایه)',
    descriptionFa: 'لباس معمولی کارآگاهی بدون صفحهٔ ضدگلوله.',
    cost: 0,
    bonusHp: 0,
    damageReduction: 0,
    speedBonus: 0,
    meleeBonus: 0,
    coatColor: '#263042',
    trimColor: '#475569',
    badgeColor: '#94a3b8',
  },
  {
    tier: 1,
    nameFa: 'پالتوی چرمی تقویت‌شده (سطح ۱)',
    descriptionFa: 'جلیقهٔ ضدگلولهٔ مخفی زیر چرم ضخیم: +۲۵ جان و ۱۵٪ کاهش آسیب.',
    cost: 90,
    bonusHp: 25,
    damageReduction: 0.15,
    speedBonus: 0.02,
    meleeBonus: 4,
    coatColor: '#3f2618',
    trimColor: '#d97706',
    badgeColor: '#f59e0b',
  },
  {
    tier: 2,
    nameFa: 'کتِ تاکتیکی کولار (سطح ۲)',
    descriptionFa: 'زره سبک پلیس ویژه با شانه‌های زرهی و یقهٔ آبی: +۵۵ جان، ۲۸٪ کاهش آسیب و +۱۰٪ سرعت.',
    cost: 190,
    bonusHp: 55,
    damageReduction: 0.28,
    speedBonus: 0.1,
    meleeBonus: 8,
    coatColor: '#132a44',
    trimColor: '#38bdf8',
    badgeColor: '#22d3ee',
  },
  {
    tier: 3,
    nameFa: 'پوشش زرهی «شبح نئون» (سطح ۳ ★)',
    descriptionFa: 'پیشرفته‌ترین زره آزمایشگاه الیزیوم با نوار طلایی-نئون: +۹۰ جان، ۴۲٪ کاهش آسیب، +۱۵٪ سرعت و +۱۴ ضربه.',
    cost: 340,
    bonusHp: 90,
    damageReduction: 0.42,
    speedBonus: 0.15,
    meleeBonus: 14,
    coatColor: '#1f162c',
    trimColor: '#facc15',
    badgeColor: '#facc15',
  },
];

export function getArmorDef(tier: ArmorTier): ArmorTierDef {
  return ARMOR_TIERS.find((a) => a.tier === tier) ?? ARMOR_TIERS[0];
}

export const WEAPON_UPGRADE_COSTS = [0, 80, 155, 250]; // index = currentLevel (1->2 is [1], 2->3 is [2], 3->4 is [3])
export const STAMINA_UPGRADE_COSTS = [75, 140, 220]; // for staminaLevel 0->1, 1->2, 2->3

export const DETECTIVES: Record<DetectiveId, DetectiveProfile> = {
  cole: {
    id: 'cole',
    nameFa: 'کُل ونس',
    codenameFa: 'گرگِ بارانی',
    titleFa: 'بازرس سابق دایرهٔ جنایی',
    bioFa:
      'کارآگاه کهنه‌کار ریون‌پورت با بارانی ذغالی و کلاه فدورا. سه سال پیش در تعقیب پروندهٔ «نیلوفر سیاه» از پشت تیر خورد و دخترش النا ناپدید شد. دنبال انتقام و حقیقت است.',
    perkSummaryFa: 'اسلحهٔ آغازین: رولور .۳۸ | مهارت ویژه: +۲۰٪ خسارت هدشات دقیق',
    starterWeapon: 'revolver',
    maxHp: 100,
    maxStamina: 100,
    speedMult: 1.0,
    headshotMult: 2.2,
    meleeDamage: 24,
    noiseMult: 1.0,
    coatColor: '#263042',
    accentColor: '#f59e0b',
  },
  dante: {
    id: 'dante',
    nameFa: 'دانته کرُز',
    codenameFa: 'سایهٔ خاموش',
    titleFa: 'مأمور مخفی و شکارچی جایزه‌بگیر',
    bioFa:
      'افسر سابق اطلاعات شهری که پس از شیوع طاعون در سایه‌ها برای خودش کار می‌کند. سریع، بی‌صدا و مرگبار در نبرد نزدیک؛ از صدای بلند گلوله و گلهٔ زامبی‌ها پرهیز می‌کند.',
    perkSummaryFa: 'اسلحهٔ آغازین: تپانچه صداخفه‌کن | مهارت ویژه: سرعت بالا، ۳۰٪ صدای کمتر و قنداق/چاقوی قوی‌تر',
    starterWeapon: 'silenced',
    maxHp: 90,
    maxStamina: 125,
    speedMult: 1.16,
    headshotMult: 1.95,
    meleeDamage: 34,
    noiseMult: 0.68,
    coatColor: '#162436',
    accentColor: '#22d3ee',
  },
  marlowe: {
    id: 'marlowe',
    nameFa: 'جکسون «تانک» مارلو',
    codenameFa: 'مزدورِ سنگین',
    titleFa: 'بادیگارد سابق و کهنه‌سرباز خیابانی',
    bioFa:
      'مردی سرسخت با پالتوی چرمی زرهی و سیگار برگ خاموش‌نشده. برادر کوچکش در شب اول شیوع ناپدید شد و حالا با کلت سنگین مگنوم حساب مافیا را کف دستشان می‌گذارد.',
    perkSummaryFa: 'اسلحهٔ آغازین: مگنوم سنگین .۴۴ (سوراخ‌کننده ۲ هدف) | جان ۱۲۵ و ضربهٔ سنگین',
    starterWeapon: 'magnum',
    maxHp: 125,
    maxStamina: 90,
    speedMult: 0.94,
    headshotMult: 1.9,
    meleeDamage: 38,
    noiseMult: 1.1,
    coatColor: '#3b3324',
    accentColor: '#ef4444',
  },
};

export const WEAPONS: Record<WeaponId, WeaponStats> = {
  revolver: {
    id: 'revolver',
    nameFa: 'رولور کارآگاهی .۳۸',
    shortNameFa: 'رولور .۳۸',
    caliberCode: '.38 SPL',
    caliberNameFa: 'فشنگ برنجی .۳۸ اسپشال',
    magSize: 6,
    damage: 34,
    pellets: 1,
    spreadRad: 0.016,
    fireCooldown: 0.34,
    reloadTime: 1.15,
    noiseRadius: 265,
    projectileSpeed: 575,
    gravityScale: 0.06,
    recoilKick: 1.6,
    bloomPerShot: 0.022,
    knockback: 120,
    pierce: 1,
    color: '#ffcf6b',
    shopPrice: 0,
    ammoPackAmount: 12,
    ammoPackPrice: 22,
  },
  silenced: {
    id: 'silenced',
    nameFa: 'تپانچه صداخفه‌کن‌دار تاکتیکی',
    shortNameFa: 'صداخفه‌کن',
    caliberCode: '9mm SUB',
    caliberNameFa: 'فشنگ ساب‌سونیک ۹ میلی‌متری',
    magSize: 10,
    damage: 25,
    pellets: 1,
    spreadRad: 0.01,
    fireCooldown: 0.22,
    reloadTime: 0.95,
    noiseRadius: 68,
    projectileSpeed: 620,
    gravityScale: 0.03,
    recoilKick: 0.9,
    bloomPerShot: 0.012,
    knockback: 65,
    pierce: 1,
    color: '#7ee8fa',
    shopPrice: 105,
    ammoPackAmount: 16,
    ammoPackPrice: 24,
  },
  magnum: {
    id: 'magnum',
    nameFa: 'مگنوم سنگین .۴۴',
    shortNameFa: 'مگنوم .۴۴',
    caliberCode: '.44 MAG',
    caliberNameFa: 'فشنگ ضدزره .۴۴ مگنوم AP',
    magSize: 5,
    damage: 52,
    pellets: 1,
    spreadRad: 0.008,
    fireCooldown: 0.48,
    reloadTime: 1.35,
    noiseRadius: 315,
    projectileSpeed: 740,
    gravityScale: 0.01,
    recoilKick: 3.4,
    bloomPerShot: 0.04,
    knockback: 185,
    pierce: 2,
    color: '#fca5a5',
    shopPrice: 185,
    ammoPackAmount: 10,
    ammoPackPrice: 36,
  },
  smg: {
    id: 'smg',
    nameFa: 'مسلسل دستی تامپسون',
    shortNameFa: 'تامپسون SMG',
    caliberCode: '.45 ACP',
    caliberNameFa: 'فشنگ رگبار .۴۵ ACP',
    magSize: 24,
    damage: 15,
    pellets: 1,
    spreadRad: 0.042,
    fireCooldown: 0.11,
    reloadTime: 1.3,
    noiseRadius: 245,
    projectileSpeed: 590,
    gravityScale: 0.05,
    recoilKick: 1.1,
    bloomPerShot: 0.019,
    knockback: 45,
    pierce: 1,
    color: '#fde047',
    autoFire: true,
    shopPrice: 210,
    ammoPackAmount: 36,
    ammoPackPrice: 32,
  },
  shotgun: {
    id: 'shotgun',
    nameFa: 'شات‌گان پمپی ضدشورش',
    shortNameFa: 'شات‌گان',
    caliberCode: '12G BUCK',
    caliberNameFa: 'فشنگ ساچمه‌زنی ۱۲ گِیج',
    magSize: 4,
    damage: 19,
    pellets: 6,
    spreadRad: 0.16,
    fireCooldown: 0.66,
    reloadTime: 1.45,
    noiseRadius: 340,
    projectileSpeed: 515,
    gravityScale: 0.14,
    recoilKick: 4.0,
    bloomPerShot: 0.05,
    knockback: 215,
    pierce: 1,
    color: '#ff8a4c',
    shopPrice: 235,
    ammoPackAmount: 8,
    ammoPackPrice: 34,
  },
};

export function getEffectiveWeaponStats(weaponId: WeaponId, level: number): WeaponStats {
  const base = WEAPONS[weaponId];
  const lv = Math.max(1, Math.min(4, level));
  if (lv === 1) return base;
  const dmgMult = 1 + (lv - 1) * 0.22;
  const magBonus =
    weaponId === 'smg' ? (lv - 1) * 6 : weaponId === 'silenced' ? (lv - 1) * 2 : lv - 1;
  const reloadMult = Math.max(0.6, 1 - (lv - 1) * 0.12);
  const cdMult = Math.max(0.75, 1 - (lv - 1) * 0.08);
  return {
    ...base,
    damage: Math.round(base.damage * dmgMult),
    magSize: base.magSize + magBonus,
    reloadTime: Number((base.reloadTime * reloadMult).toFixed(2)),
    fireCooldown: Number((base.fireCooldown * cdMult).toFixed(2)),
    pierce: weaponId === 'magnum' && lv >= 4 ? 3 : base.pierce,
    color: lv >= 3 ? '#38bdf8' : base.color,
  };
}

export interface CodexEntry {
  id: string;
  seasonRequired?: SeasonId;
  categoryFa: string;
  titleFa: string;
  bodyFa: string;
}

export const STORY_CODEX: CodexEntry[] = [
  {
    id: 'codex-cole',
    categoryFa: 'پروندهٔ کارآگاهان',
    titleFa: 'کارآگاه کُل ونس، دانته کرُز و جکسون مارلو',
    bodyFa:
      'هر خط داستانی در ریون‌پورت با یکی از این سه بازرس یا مزدور گره خورده است: کُل ونس دنبال دخترش النا و ریشهٔ خیانت می‌گردد؛ دانته کرُز با تاکتیک سایه در تاریکی نفوذ می‌کند؛ و جکسون مارلو با مگنوم سنگین حساب گنگ‌ها را کف دستشان می‌گذارد.',
  },
  {
    id: 'codex-lotus',
    categoryFa: 'پروندهٔ بیماری',
    titleFa: 'پاتوژن BX-9 («نیلوفر سیاه»)',
    bodyFa:
      'در ظاهر یک مخدر صنعتی آزمایشی بود، اما وقتی خاندان مافیایی مورو برای نابود کردن آزمایشگاه رقیب بشکه‌ها را در شبکهٔ آب فاضلاب ریختند، ماده با قارچ‌های مرطوب تونل‌ها ترکیب شد و یک انگل عصبی-صوتی ساخت. قربانیان ظرف ۷۲ ساعت عقل خود را از دست می‌دهند و به منبع صدا و خون یورش می‌برند.',
  },
  {
    id: 'codex-ballistics-strains',
    categoryFa: 'آزمایشگاه و بالستیک',
    titleFa: 'گونه‌های زامبی خاص و کالیبر تفکیک‌شدهٔ سلاح‌ها',
    bodyFa:
      'افسران آلودهٔ ضدشورش (سپر ضدگلوله از روبرو را فقط هدشات یا گلولهٔ ضدزره ۴۴ مگنوم سوراخ می‌کند)، زامبی‌های متورم منفجرشونده (هنگام مرگ یا نزدیکی منفجر شده و حوضچهٔ اسید به جا می‌گذارند) و تف‌اندازهای اسید، مهم‌ترین تهدیدهای خیابان هستند. مهمات هر ۵ سلاح (۳۸ اسپشال، ساب‌سونیک ۹ میلی‌متری، ۴۴ مگنوم، ۴۵ ACP و ۱۲ گیج ساچمه) کاملاً مستقل و غیرقابل اشتراک است.',
  },
  {
    id: 'codex-hyenas',
    seasonRequired: 'season1',
    categoryFa: 'گروه جنایی',
    titleFa: 'گنگ «کفتارها» (The Hyenas)',
    bodyFa:
      'یک باند خیابانی وحشی در محله‌های غرق‌شدهٔ جنوب شهر. آن‌ها کنترل پمپ‌های آب و کارگاه‌های کوچک پر کردن پوکهٔ گلوله را دارند. برای چند تیر، جنازه می‌دزدند و طعمهٔ زنده به مافیا می‌فروشند.',
  },
  {
    id: 'codex-reverse-zero',
    seasonRequired: 'season2',
    categoryFa: 'کشف علمی',
    titleFa: 'بیمار صفرِ معکوس (النا ونس)',
    bodyFa:
      'النا در آتش‌سوزی نمرد؛ خون او به صورت طبیعی پادتن پایدار «ضد نیلوفر» تولید می‌کند. مافیای مورو به جای ساخت واکسن عمومی، از خون او سرم‌های مصونیت ۲۴ ساعته می‌سازد و به قیمت سرسام‌آور به ثروتمندان می‌فروشد.',
  },
  {
    id: 'codex-moro-cartel',
    seasonRequired: 'season3',
    categoryFa: 'سازمان مافیایی',
    titleFa: 'سندیکای خاندان مورو و کارخانهٔ باروت',
    bodyFa:
      'قدیمی‌ترین خانوادهٔ تبهکار ریون‌پورت. با تصرف کارخانهٔ مهمات اسکله و آزمایشگاه وکتور، هم اسلحه تولید می‌کنند و هم سرم. هر کس در ریون‌پورت گلوله می‌خواهد، مستقیم یا غیرمستقیم برای مورو کار می‌کند.',
  },
  {
    id: 'codex-cure-protocol',
    seasonRequired: 'season4',
    categoryFa: 'پروتکل درمان شهر',
    titleFa: 'فرمول خاموشی و نجات ریون‌پورت',
    bodyFa:
      'ترکیب پادتن خالص النا + کاتالیزور حرارتی وکتور + امواج تشدید ماوراءبنفش در دکل اتمسفری برج الیزه، یک آئروسل پادتن خودتکثیر ساخت که بارانِ اسیدی ریون‌پورت را به بارانِ درمان تبدیل کرد.',
  },
  {
    id: 'codex-crimson-lotus',
    seasonRequired: 'season5',
    categoryFa: 'پروندهٔ فراسوی قرنطینه',
    titleFa: 'بندر نیو-آرکم و گونهٔ «نیلوفر سرخ»',
    bodyFa:
      'با سقوط خاندان مورو، یک کارتل دریایی به رهبری «بارون سالازار» در بندر مه‌آلود نیو-آرکم قصد داشت نمونهٔ جهش‌یافته و مقاوم‌تر «نیلوفر سرخ» را با کشتی نفت‌کش به سواحل دیگر صادر کند. نابودی مخازن سالازار، آخرین ریشهٔ طاعون جهانی را خشک می‌کند.',
  },
];

export const SEASON_METADATA: Array<{
  id: SeasonId;
  seasonNumber: number;
  caseCode: string;
  titleFa: string;
  subtitleFa: string;
  locationFa: string;
  teaserFa: string;
}> = [
  {
    id: 'season1',
    seasonNumber: 1,
    caseCode: 'CASE-01',
    titleFa: 'فصل ۱: بارانِ سربی',
    subtitleFa: 'پروندهٔ پوکهٔ طلایی',
    locationFa: 'کوچه‌های غرق‌شده (قلمرو گنگ کفتارها)',
    teaserFa:
      'پیک زخمی با عکس النا و پوکهٔ طلایی جان می‌دهد. رد خون و سرنخ‌ها را در کوچه دنبال کن، زامبی‌ها را با صدای تیر به جان گنگ کفتارها بینداز و مخفیگاه ورن را فتح کن.',
  },
  {
    id: 'season2',
    seasonNumber: 2,
    caseCode: 'CASE-02',
    titleFa: 'فصل ۲: خطِ خاموش',
    subtitleFa: 'پروندهٔ بیمارِ صفرِ معکوس',
    locationFa: 'تونل‌های مترو و کلینیک زیرزمینی وکتور',
    teaserFa:
      'در تاریکی مترو با چراغ‌قوه و صداخفه‌کن حرکت کن، مدار برق اضطراری را وصل کن و راز هولناک سرم‌های خونی مافیا را فاش کن.',
  },
  {
    id: 'season3',
    seasonNumber: 3,
    caseCode: 'CASE-03',
    titleFa: 'فصل ۳: شهرِ باروت',
    subtitleFa: 'پروندهٔ کاروانِ آهنین',
    locationFa: 'اسکلهٔ صنعتی و کارخانهٔ مهمات مافیا',
    teaserFa:
      'مسلسل تامپسون و شات‌گان را به دست بگیر، فرکانس رادیویی قاچاقچیان را ردیابی کن و کلید کاتالیزور درمان را از کاپیتان ریکو پس بگیر.',
  },
  {
    id: 'season4',
    seasonNumber: 4,
    caseCode: 'CASE-04',
    titleFa: 'فصل ۴: طلوعِ پادتن',
    subtitleFa: 'پروندهٔ فرمولِ خاموشی',
    locationFa: 'برج نئونی الیزه و دکل پخش اتمسفری',
    teaserFa:
      'رویارویی با شریک خائن «مارکوس ویل». ترکیب سه‌مرحله‌ای پادتن را در دکل الیزه فعال کن تا بارانِ درمان بیماری ریون‌پورت را متوقف کند.',
  },
  {
    id: 'season5',
    seasonNumber: 5,
    caseCode: 'CASE-05 [FINAL ARC]',
    titleFa: 'فصل ۵: بندرِ نیلوفرِ سرخ',
    subtitleFa: 'پروندهٔ کارتلِ نیو-آرکم',
    locationFa: 'اسکلهٔ مه‌آلود نیو-آرکم و نفت‌کش قرنطینه',
    teaserFa:
      'آخرین ریشهٔ طاعون فراسوی دیوار قرنطینه! «بارون سالازار» محمولهٔ جهش‌یافتهٔ نیلوفر سرخ را آمادهٔ بارگیری کرده. با مگنوم و تمام زرادخانه‌ات قبل از حرکت کشتی او را متوقف کن.',
  },
];

export const FUTURE_CASE_HOOK_FA =
  'گزارش نهایی پروندهٔ ریون‌پورت و نیو-آرکم: با نابودی محمولهٔ نیلوفر سرخ و بارش پادتن، دیگر هیچ گونهٔ فعالی از ویروس باقی نمانده و شهرهای ساحلی روند بازسازی را آغاز کرده‌اند.';
