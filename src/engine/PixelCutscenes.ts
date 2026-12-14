export type CutsceneId =
  | 'outbreak-prologue'
  | 'season1-intro'
  | 'season2-intro'
  | 'season3-intro'
  | 'season4-intro'
  | 'season4-outro'
  | 'season5-intro'
  | 'season5-outro';

export interface CutsceneSlide {
  id: string;
  durationSec: number;
  captionTitleFa: string;
  captionTextFa: string;
  sfxHint?: 'thunder' | 'shot' | 'reload' | 'clue' | 'cure';
  render: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void;
}

export interface CutsceneSequence {
  id: CutsceneId;
  titleFa: string;
  slides: CutsceneSlide[];
}

function drawDitherSky(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  top: string,
  mid: string,
  bot: string
): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Fine HD pixel checkerboard dither + micro scanlines
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (let y = 0; y < h; y += 2) {
    ctx.fillRect(0, y, w, 0.5);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 4; y < h * 0.6; y += 6) {
    for (let x = (y % 4) * 2; x < w; x += 6) {
      ctx.fillRect(x, y, 0.5, 0.5);
    }
  }
}

function drawRainOverlay(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, color = 'rgba(186,230,253,0.38)'): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  for (let i = 0; i < 64; i++) {
    const rx = ((i * 61 - t * 95) % (w + 40) + w + 40) % (w + 40) - 20;
    const ry = ((i * 37 + t * 250) % (h + 20)) - 10;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3.5, ry + 10);
  }
  ctx.stroke();
}

function drawCitySkylineSilhouette(ctx: CanvasRenderingContext2D, w: number, h: number, baseY: number, color: string): void {
  ctx.fillStyle = color;
  const heights = [48, 72, 36, 94, 58, 82, 44, 68, 88, 52, 76, 40];
  const bw = Math.ceil(w / heights.length);
  heights.forEach((bh, idx) => {
    const x = idx * bw;
    ctx.fillStyle = color;
    ctx.fillRect(x, baseY - bh, bw - 2, bh + (h - baseY));
    if (idx % 3 === 1) {
      ctx.fillRect(x + 6, baseY - bh - 12, 1.5, 12);
    }
    // Micro 1.5px lit skyscraper windows
    for (let wy = baseY - bh + 5; wy < baseY - 12; wy += 6) {
      for (let wx = x + 4; wx < x + bw - 6; wx += 5) {
        if ((wx * 3 + wy * 7 + idx) % 11 === 0) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.fillRect(wx, wy, 2, 2.5);
        }
      }
    }
  });
}

export const CUTSCENES: Record<CutsceneId, CutsceneSequence> = {
  'outbreak-prologue': {
    id: 'outbreak-prologue',
    titleFa: 'پیش‌درآمد: شبِ شیوع «نیلوفر سیاه»',
    slides: [
      {
        id: 'ob-1',
        durationSec: 4.4,
        sfxHint: 'thunder',
        captionTitleFa: 'شبِ صفر — پشت‌بام فاضلاب شرقی ریون‌پورت',
        captionTextFa: 'سه سال پیش، افراد خاندان مافیایی مورو برای نابودی محمولهٔ رقیب، بشکه‌های مادهٔ آزمایشی «نیلوفر سیاه» را در شبکهٔ آب ریختند…',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#070a12', '#101829', '#192234');
          drawCitySkylineSilhouette(ctx, w, h, 118, '#0c111d');
          // Wet street & storm drain
          ctx.fillStyle = '#181e2c';
          ctx.fillRect(0, 120, w, 60);
          ctx.fillStyle = '#090c12';
          ctx.fillRect(145, 134, 42, 10);
          for (let x = 148; x < 185; x += 5) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(x, 135, 2, 8);
          }

          // Mafia truck silhouette
          ctx.fillStyle = '#0a0d14';
          ctx.fillRect(20, 74, 96, 52);
          ctx.fillRect(92, 88, 34, 38);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(123, 106, 3, 4); // tail/headlight
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(36, 120, 14, 14);
          ctx.fillRect(96, 120, 14, 14);

          // Tipped glowing BX-9 chemical drums
          ctx.fillStyle = '#581c87';
          ctx.fillRect(118, 114, 22, 13);
          ctx.fillStyle = '#a855f7';
          ctx.fillRect(122, 116, 14, 3);
          ctx.fillStyle = '#84cc16';
          ctx.fillRect(138, 122, 10, 4);

          // Animated pouring glowing sludge into grate
          for (let i = 0; i < 16; i++) {
            const dropY = 123 + ((t * 50 + i * 7) % 16);
            const dropX = 144 + (i % 5) * 4 + Math.sin(t * 6 + i) * 1.5;
            ctx.fillStyle = i % 2 === 0 ? '#a3e635' : '#c084fc';
            ctx.fillRect(Math.round(dropX), Math.round(dropY), 2, 3);
          }

          // Mafia silhouette watching
          ctx.fillStyle = '#090b10';
          ctx.fillRect(210, 88, 14, 36);
          ctx.fillRect(206, 84, 22, 3);
          ctx.fillRect(212, 79, 10, 5);
          // Cigarette glow
          ctx.fillStyle = Math.sin(t * 8) > 0 ? '#f97316' : '#fbbf24';
          ctx.fillRect(204, 92, 2, 2);

          drawRainOverlay(ctx, t, w, h);
        },
      },
      {
        id: 'ob-2',
        durationSec: 4.3,
        sfxHint: 'clue',
        captionTitleFa: 'جهش زیرزمینی — ترکیب با قارچ‌های تونل',
        captionTextFa: 'مادهٔ شیمیایی با هاگ‌های قارچی لوله‌های فرسوده ترکیب شد و از دریچه‌های بخار، ابرهای سمی به آسمان و آب شهر هجوم آوردند.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#0b0714', '#1b1130', '#112219');
          // Street level divider
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(0, 74, w, 6);
          // Subterranean sewer cross-section
          ctx.fillStyle = '#070b0e';
          ctx.fillRect(0, 80, w, 100);
          // Sewer brick arches
          ctx.fillStyle = '#18242b';
          for (let x = 20; x < w; x += 80) {
            ctx.fillRect(x, 86, 12, 94);
          }
          // Glowing green/violet river at bottom
          ctx.fillStyle = '#365314';
          ctx.fillRect(0, 146, w, 34);
          for (let x = 0; x < w; x += 6) {
            const wave = Math.sin(t * 4 + x * 0.2) * 2;
            ctx.fillStyle = x % 12 === 0 ? '#a855f7' : '#a3e635';
            ctx.fillRect(x, Math.round(146 + wave), 4, 3);
          }

          // Manhole erupting spores upward into sky
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(148, 72, 26, 8);
          for (let i = 0; i < 36; i++) {
            const prog = ((t * 0.45 + i * 0.09) % 1);
            const py = 148 - prog * 145;
            const px = 160 + Math.sin(prog * 9 + i) * (10 + prog * 55);
            ctx.fillStyle = i % 3 === 0 ? '#c084fc' : '#bef264';
            ctx.globalAlpha = 1 - prog * 0.65;
            ctx.fillRect(Math.round(px), Math.round(py), i % 4 === 0 ? 3 : 2, 2);
          }
          ctx.globalAlpha = 1;

          // Infected storm clouds above street
          ctx.fillStyle = 'rgba(132, 204, 22, 0.22)';
          ctx.fillRect(0, 0, w, 32);
          ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
          ctx.fillRect(40, 14, 240, 24);
        },
      },
      {
        id: 'ob-3',
        durationSec: 4.5,
        sfxHint: 'thunder',
        captionTitleFa: '۷۲ ساعت بعد — سقوط ریون‌پورت',
        captionTextFa: 'نود درصد جمعیت به موجوداتی خون‌خوار و حساس به صدا تبدیل شدند. هلیکوپترهای قرنطینه فقط توانستند دیوارهای شهر را ببندند.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#17070c', '#2b0d14', '#16141e');
          drawCitySkylineSilhouette(ctx, w, h, 118, '#0c0910');

          // Sweeping chopper searchlight
          const angle = Math.sin(t * 2.2) * 0.5;
          ctx.save();
          ctx.fillStyle = 'rgba(254, 249, 195, 0.22)';
          ctx.beginPath();
          ctx.moveTo(230, 28);
          ctx.lineTo(150 + angle * 160, 180);
          ctx.lineTo(250 + angle * 160, 180);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Helicopter silhouette
          ctx.fillStyle = '#050608';
          ctx.fillRect(218, 22, 24, 10);
          ctx.fillRect(242, 25, 16, 3);
          const rotorW = 14 + Math.abs(Math.sin(t * 28)) * 30;
          ctx.fillRect(230 - rotorW / 2, 19, rotorW, 2);

          // Flashing red/blue sirens on street
          ctx.fillStyle = Math.floor(t * 7) % 2 === 0 ? 'rgba(239,68,68,0.35)' : 'rgba(56,189,248,0.35)';
          ctx.fillRect(10, 118, 80, 62);

          // Crowd of zombie silhouettes with glowing lime eyes!
          ctx.fillStyle = '#090b10';
          ctx.fillRect(0, 130, w, 50);
          const zPositions = [34, 62, 95, 128, 165, 198, 232, 268, 290];
          zPositions.forEach((zx, idx) => {
            const sway = Math.sin(t * 4 + idx) * 2;
            const zy = 104 + (idx % 3) * 6;
            ctx.fillStyle = '#11161d';
            ctx.fillRect(zx + sway, zy, 12, 34);
            ctx.fillRect(zx + sway + 2, zy - 7, 8, 7);
            ctx.fillRect(zx + sway + 10, zy + 5, 9, 3);
            // Glowing eyes!
            ctx.fillStyle = idx % 2 === 0 ? '#bef264' : '#f87171';
            ctx.fillRect(Math.round(zx + sway + 7), zy - 5, 2, 2);
          });

          drawRainOverlay(ctx, t, w, h, 'rgba(254, 202, 202, 0.3)');
        },
      },
      {
        id: 'ob-4',
        durationSec: 4.5,
        sfxHint: 'shot',
        captionTitleFa: 'بیمارستان در حال سوختن — خیانت از پشت',
        captionTextFa: 'کارآگاه کُل ونس در تعقیب محمولهٔ مافیا از پشت هدف گلولهٔ یک خائن قرار گرفت؛ و به او دروغ گفتند که دخترش النا در آتش سوخته است.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#190807', '#3b110c', '#181014');
          // Burning hospital wall in background
          ctx.fillStyle = '#1f161a';
          ctx.fillRect(18, 36, 125, 108);
          for (let i = 0; i < 18; i++) {
            const fh = 12 + Math.abs(Math.sin(t * 9 + i)) * 18;
            ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#facc15';
            ctx.fillRect(24 + i * 6, 44 - fh * 0.5, 4, fh);
          }
          // Ground asphalt
          ctx.fillStyle = '#11141c';
          ctx.fillRect(0, 140, w, 40);

          // Cole reaching forward toward ambulance silhouette
          ctx.fillStyle = '#263042';
          ctx.fillRect(128, 104, 15, 36);
          ctx.fillRect(142, 108, 10, 3);
          ctx.fillStyle = '#1e2430';
          ctx.fillRect(126, 96, 18, 3);

          // Traitor silhouette behind Cole firing!
          ctx.fillStyle = '#090a0f';
          ctx.fillRect(236, 98, 16, 42);
          ctx.fillRect(216, 106, 22, 3);
          // Muzzle flash pulsing at midpoint of slide
          const flashWindow = Math.sin(t * 10) > 0.3;
          if (flashWindow) {
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(200, 104, 16, 6);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(150, 107, 50, 1);
          }

          // Distant silhouette of young Elena being carried away
          ctx.fillStyle = '#0c131d';
          ctx.fillRect(46, 114, 8, 24);
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(49, 125, 2, 2); // silver bracelet glint!

          drawRainOverlay(ctx, t, w, h, 'rgba(253, 186, 116, 0.35)');
        },
      },
      {
        id: 'ob-5',
        durationSec: 4.3,
        sfxHint: 'clue',
        captionTitleFa: 'امشب — سه سال پس از شیوع',
        captionTextFa: 'روی میز کارآگاه، یک پوکهٔ طلایی مافیا و عکس پولاروید تازه‌ای از النا افتاده: «بابا، من نمردم. از صفر نترس…»',
        render: (ctx, t, w, h) => {
          // Noir desk inside dark rainy office
          ctx.fillStyle = '#090c14';
          ctx.fillRect(0, 0, w, h);
          // Rainy window with venetian blinds shadow
          ctx.fillStyle = '#162238';
          ctx.fillRect(22, 14, 110, 88);
          for (let y = 18; y < 98; y += 8) {
            ctx.fillStyle = '#07090f';
            ctx.fillRect(22, y, 110, 3);
          }
          // Warm amber desk lamp light pool
          const g = ctx.createRadialGradient(210, 95, 8, 210, 115, 110);
          g.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);

          // Wooden desk surface
          ctx.fillStyle = '#3f2614';
          ctx.fillRect(0, 112, w, 68);
          ctx.fillStyle = '#5c381e';
          ctx.fillRect(0, 112, w, 4);

          // Polaroid photo of Elena
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(148, 120, 44, 50);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(152, 124, 36, 32);
          // Elena silhouette inside photo
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(166, 132, 8, 18);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(168, 128, 5, 5);

          // Golden engraved casing gleaming
          const gleam = Math.sin(t * 6) > 0.4 ? '#fef08a' : '#eab308';
          ctx.fillStyle = '#ca8a04';
          ctx.fillRect(208, 138, 14, 6);
          ctx.fillStyle = gleam;
          ctx.fillRect(210, 139, 10, 2);

          // Cole's .38 Revolver resting on desk
          ctx.fillStyle = '#78350f';
          ctx.fillRect(92, 136, 12, 18);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(98, 130, 32, 8);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(114, 131, 18, 4);
        },
      },
    ],
  },

  'season1-intro': {
    id: 'season1-intro',
    titleFa: 'فصل ۱ — آغاز پروندهٔ «پوکهٔ طلایی»',
    slides: [
      {
        id: 's1-1',
        durationSec: 3.8,
        sfxHint: 'reload',
        captionTitleFa: 'آماده‌سازی شش‌لول',
        captionTextFa: 'در ریون‌پورت گلوله واحد پول است. کُل شش تیرِ رولورش را پر می‌کند و به سمت قلمرو گنگ کفتارها راه می‌افتد.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#080b14', '#141c2e', '#1a2338');
          // Large close-up pixel Revolver cylinder spinning/loading
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(0, 120, w, 60);
          const cx = 160;
          const cy = 86;
          ctx.fillStyle = '#475569';
          ctx.beginPath();
          ctx.arc(cx, cy, 44, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#94a3b8';
          ctx.beginPath();
          ctx.arc(cx, cy, 38, 0, Math.PI * 2);
          ctx.fill();

          const loadedCount = Math.min(6, Math.floor(t * 2) + 1);
          for (let i = 0; i < 6; i++) {
            const ang = (i / 6) * Math.PI * 2 + t * 0.4;
            const bx = cx + Math.cos(ang) * 22;
            const by = cy + Math.sin(ang) * 22;
            ctx.fillStyle = i < loadedCount ? '#eab308' : '#0f172a';
            ctx.beginPath();
            ctx.arc(bx, by, 9, 0, Math.PI * 2);
            ctx.fill();
            if (i < loadedCount) {
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(Math.round(bx - 2), Math.round(by - 2), 4, 4);
            }
          }
          drawRainOverlay(ctx, t, w, h);
        },
      },
      {
        id: 's1-2',
        durationSec: 4.0,
        sfxHint: 'thunder',
        captionTitleFa: 'کوچه‌های غرق‌شده — محلهٔ کفتارها',
        captionTextFa: 'پشت دیوارهای خیسِ نئونی، زامبی‌ها در مه پرسه می‌زنند و تفنگداران کفتارها برای چند گلوله کمین گرفته‌اند.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#090d1a', '#1b2742', '#101522');
          drawCitySkylineSilhouette(ctx, w, h, 130, '#0c1220');
          // Neon sign HYENA
          ctx.fillStyle = '#090b10';
          ctx.fillRect(195, 44, 72, 22);
          ctx.strokeStyle = Math.sin(t * 14) > -0.7 ? '#f59e0b' : '#78350f';
          ctx.strokeRect(196, 45, 70, 20);
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 10px monospace';
          ctx.fillText('HYENAS', 212, 59);

          // Wet street + Cole silhouette entering from left
          ctx.fillStyle = '#182030';
          ctx.fillRect(0, 130, w, 50);
          const walkX = 38 + t * 14;
          ctx.fillStyle = '#263042';
          ctx.fillRect(Math.round(walkX), 98, 12, 32);
          ctx.fillStyle = '#1e2430';
          ctx.fillRect(Math.round(walkX - 3), 94, 18, 3);
          // Flashlight beam
          ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
          ctx.beginPath();
          ctx.moveTo(walkX + 12, 108);
          ctx.lineTo(walkX + 160, 86);
          ctx.lineTo(walkX + 160, 134);
          ctx.closePath();
          ctx.fill();

          drawRainOverlay(ctx, t, w, h);
        },
      },
    ],
  },

  'season2-intro': {
    id: 'season2-intro',
    titleFa: 'فصل ۲ — اعماق خط خاموش',
    slides: [
      {
        id: 's2-1',
        durationSec: 4.0,
        sfxHint: 'clue',
        captionTitleFa: 'تونل‌های مترو خط ۴',
        captionTextFa: 'قطار زرهی مافیا نیمه‌شب وارد کلینیک زیرزمینی وکتور می‌شود. این پایین هیچ برقی نیست—فقط نور چراغ‌قوه‌ات راه را می‌بیند.',
        render: (ctx, t, w, h) => {
          ctx.fillStyle = '#04080d';
          ctx.fillRect(0, 0, w, h);
          // Subway arches
          ctx.fillStyle = '#0e1a21';
          for (let x = 20; x < w; x += 68) {
            ctx.fillRect(x, 12, 14, 130);
          }
          // Armored train rushing through tunnel!
          const trainX = ((t * 120) % (w + 180)) - 140;
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(Math.round(trainX), 76, 135, 58);
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(Math.round(trainX + 125), 96, 12, 8);
          // Bio-containment window glowing green inside train
          ctx.fillStyle = '#10b981';
          ctx.fillRect(Math.round(trainX + 42), 90, 24, 18);
          ctx.fillRect(Math.round(trainX + 80), 90, 24, 18);

          // Rails
          ctx.fillStyle = '#334155';
          ctx.fillRect(0, 136, w, 4);
        },
      },
      {
        id: 's2-2',
        durationSec: 3.8,
        sfxHint: 'reload',
        captionTitleFa: 'تپانچهٔ صداخفه‌کن‌دار',
        captionTextFa: 'برای بیدار نکردن زامبی‌های جهش‌یافتهٔ تونل، کُل سلاح جدیدش را آماده می‌کند تا خاموش اما مرگبار شلیک کند.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#03080d', '#0b1922', '#091117');
          // Silhouette of Cole screwing silencer onto pistol
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(88, 66, 34, 48);
          ctx.fillStyle = '#334155';
          ctx.fillRect(118, 72, 46, 14);
          // Animated silencer sliding into place
          const slide = Math.max(0, 22 - t * 14);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(Math.round(166 + slide), 73, 52, 12);
          ctx.fillStyle = '#22d3ee';
          ctx.fillRect(Math.round(168 + slide), 75, 48, 2);

          // Stalker eyes blinking in dark right side
          if (Math.sin(t * 7) > -0.4) {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(268, 86, 3, 2);
            ctx.fillRect(275, 86, 3, 2);
          }
        },
      },
      {
        id: 's2-3',
        durationSec: 4.0,
        sfxHint: 'clue',
        captionTitleFa: 'راز کلینیک وکتور — سرم خون النا',
        captionTextFa: 'پشت درهای قرنطینه، مانیتورهای آزمایشگاه یک حقیقت تلخ را نشان می‌دهند: مافیا از خون النا برای ثروتمندان سرم مصونیت می‌سازد.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#050b0e', '#0c1f24', '#081216');
          // Lab glowing monitor
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(70, 28, 180, 96);
          ctx.fillStyle = '#042f2e';
          ctx.fillRect(78, 36, 164, 78);
          // ECG heartbeat pulse line
          ctx.strokeStyle = '#2dd4bf';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let x = 84; x < 236; x += 4) {
            const wave = Math.abs(Math.sin((x + t * 50) * 0.08)) > 0.92 ? -18 : Math.sin(x * 0.2) * 3;
            const py = 74 + wave;
            if (x === 84) ctx.moveTo(x, py);
            else ctx.lineTo(x, py);
          }
          ctx.stroke();
          // Serum vials glowing on lab table
          for (let v = 0; v < 4; v++) {
            ctx.fillStyle = '#10b981';
            ctx.fillRect(102 + v * 32, 134, 10, 22);
            ctx.fillStyle = '#a7f3d0';
            ctx.fillRect(104 + v * 32, 138, 3, 14);
          }
        },
      },
    ],
  },

  'season3-intro': {
    id: 'season3-intro',
    titleFa: 'فصل ۳ — کارخانهٔ باروت و اسکلهٔ آهنین',
    slides: [
      {
        id: 's3-1',
        durationSec: 3.8,
        sfxHint: 'thunder',
        captionTitleFa: 'اسکلهٔ صنعتی ریون‌پورت',
        captionTextFa: 'اینجا کارخانهٔ گلوله و کاتالیزور وکتور است. مافیا و گنگ‌ها اسکله را محاصره کرده‌اند و جایزهٔ سنگینی روی سر توست.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#0e0707', '#2b1612', '#1b1110');
          ctx.fillStyle = '#160f0e';
          ctx.fillRect(36, 32, 14, 110);
          ctx.fillRect(36, 32, 95, 6);
          ctx.fillRect(220, 24, 18, 120);
          for (let i = 0; i < 20; i++) {
            const sy = 24 - ((t * 35 + i * 6) % 28);
            const sx = 228 + Math.sin(t * 4 + i) * 10;
            ctx.fillStyle = i % 2 === 0 ? '#fb923c' : '#fde047';
            ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
          }
          ctx.fillStyle = '#1c1513';
          ctx.fillRect(0, 134, w, 46);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(148, 108, 18, 26);
          ctx.fillStyle = '#facc15';
          ctx.fillRect(148, 118, 18, 4);
          drawRainOverlay(ctx, t, w, h, 'rgba(253, 186, 116, 0.28)');
        },
      },
      {
        id: 's3-2',
        durationSec: 3.9,
        sfxHint: 'reload',
        captionTitleFa: 'جایزه برای سرِ کارآگاه — پاسخ با شات‌گان',
        captionTextFa: 'پوستر تحت تعقیبِ تو روی جعبه‌های مهمات اسکله چسبیده است؛ اما یک شات‌گان ضدشورش در داربست بالا انتظار می‌کشد.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#140908', '#291512', '#17100e');
          // Wooden ammo crate with WANTED poster
          ctx.fillStyle = '#5c3a1e';
          ctx.fillRect(46, 72, 86, 74);
          ctx.fillStyle = '#f3ead7';
          ctx.fillRect(66, 84, 44, 52);
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(72, 88, 32, 6);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(78, 98, 20, 22);

          // Shotgun silhouette gleaming on right
          const pumpShift = Math.abs(Math.sin(t * 4)) * 10;
          ctx.fillStyle = '#78350f';
          ctx.fillRect(156, 98, 36, 14);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(190, 92, 92, 10);
          ctx.fillStyle = '#9a3412';
          ctx.fillRect(Math.round(216 + pumpShift), 102, 26, 8);
        },
      },
    ],
  },

  'season4-intro': {
    id: 'season4-intro',
    titleFa: 'فصل ۴ (فینال) — طوفان بر فراز برج الیزه',
    slides: [
      {
        id: 's4-1',
        durationSec: 3.8,
        sfxHint: 'thunder',
        captionTitleFa: 'قلعهٔ نئونی مافیای مورو',
        captionTextFa: 'النا در بالاترین طبقهٔ برج الیزه است، کنار دکل اتمسفری شهر. امشب سرنوشت تمام ریون‌پورت یک‌بار برای همیشه رقم می‌خورد.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#0b0412', '#261036', '#160b22');
          if (Math.sin(t * 9) > 0.78) {
            ctx.strokeStyle = '#fef08a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(64, 0);
            ctx.lineTo(52, 42);
            ctx.lineTo(74, 64);
            ctx.lineTo(56, 110);
            ctx.stroke();
          }
          ctx.fillStyle = '#140c1f';
          ctx.fillRect(122, 34, 76, 146);
          ctx.fillRect(146, 16, 28, 18);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(158, 2, 4, 16);
          for (let y = 46; y < 160; y += 14) {
            for (let x = 132; x < 190; x += 14) {
              ctx.fillStyle = (x + y) % 28 === 0 ? '#eab308' : '#c084fc';
              ctx.fillRect(x, y, 6, 8);
            }
          }
          drawRainOverlay(ctx, t, w, h, 'rgba(233, 213, 255, 0.35)');
        },
      },
      {
        id: 's4-2',
        durationSec: 4.1,
        sfxHint: 'shot',
        captionTitleFa: 'شریکِ خائن و محفظه‌های آزمایش',
        captionTextFa: 'در تالار پنت‌هاوس میان محفظه‌های شیشه‌ای زامبی‌ها، «مارکوس ویل»—شریک قدیمی پلیسی که سه سال پیش به تو شلیک کرد—منتظرت ایستاده است.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#140618', '#29102e', '#170a1c');
          // Two glowing green bio-containment tubes with zombie silhouettes inside!
          for (const tx of [36, 242]) {
            ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
            ctx.fillRect(tx, 30, 38, 108);
            ctx.strokeStyle = '#34d399';
            ctx.strokeRect(tx, 30, 38, 108);
            ctx.fillStyle = '#064e3b';
            ctx.fillRect(tx + 12, 54 + Math.sin(t * 3) * 2, 14, 52);
            ctx.fillStyle = '#bef264';
            ctx.fillRect(tx + 16, 62, 3, 2);
            ctx.fillRect(tx + 21, 62, 3, 2);
          }
          // Floor
          ctx.fillStyle = '#241430';
          ctx.fillRect(0, 138, w, 42);
          // Marcus silhouette in crimson coat in center
          ctx.fillStyle = '#4c0519';
          ctx.fillRect(150, 82, 20, 56);
          ctx.fillStyle = '#18181b';
          ctx.fillRect(146, 76, 28, 4);
          ctx.fillRect(152, 70, 16, 6);
          // Red laser sight sweeping
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
          ctx.beginPath();
          ctx.moveTo(150, 96);
          ctx.lineTo(80, 102 + Math.sin(t * 5) * 14);
          ctx.stroke();
        },
      },
    ],
  },

  'season4-outro': {
    id: 'season4-outro',
    titleFa: 'پایان داستان — بارانِ درمان و سقوط مافیا',
    slides: [
      {
        id: 'end-1',
        durationSec: 4.2,
        sfxHint: 'cure',
        captionTitleFa: 'شلیک فرمول خاموشی به ابرهای طوفانی',
        captionTextFa: 'ترکیب پادتن النا، کاتالیزور وکتور و امواج UV از دکل برج الیزه به قلب طوفان شلیک شد تا هاگ‌های نیلوفر سیاه در کل شهر نابود شوند.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#04141c', '#0e3645', '#102430');
          drawCitySkylineSilhouette(ctx, w, h, 142, '#08151d');
          // Rooftop spire shooting huge cyan cure beam upward!
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(148, 92, 24, 52);
          const beamW = 10 + Math.sin(t * 14) * 3;
          ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
          ctx.fillRect(Math.round(160 - beamW / 2), 0, Math.round(beamW), 94);
          ctx.fillStyle = '#ecfeff';
          ctx.fillRect(158, 0, 4, 94);

          // Expanding shockwave ring in storm clouds
          const ringR = 14 + ((t * 55) % 130);
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(160, 22, ringR, ringR * 0.25, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Luminous cyan healing rain!
          drawRainOverlay(ctx, t, w, h, 'rgba(103, 232, 249, 0.65)');
        },
      },
      {
        id: 'end-2-heal',
        durationSec: 4.1,
        sfxHint: 'clue',
        captionTitleFa: 'خنثی‌سازی انگل در خیابان‌های شهر',
        captionTextFa: 'باران فیروزه‌ایِ پادتن، هاگ‌های نیلوفر سیاه را در هوا و آب متلاشی کرد و مبتلایانِ خیابان یکی پس از دیگری از چنگال ویروس آزاد شدند.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#061a24', '#0e3746', '#164654');
          // Street & neon
          ctx.fillStyle = '#12222c';
          ctx.fillRect(0, 128, w, 52);
          // Silhouettes kneeling/recovering as toxic green spores turn cyan and fade upward!
          const xs = [64, 124, 194, 246];
          xs.forEach((px, idx) => {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(px, 102 + (idx % 2) * 4, 12, 26);
            ctx.fillRect(px + 2, 95 + (idx % 2) * 4, 8, 7);
            // Dissolving green virus mist turning cyan upward
            const rise = (t * 28 + idx * 14) % 42;
            ctx.fillStyle = rise < 20 ? 'rgba(163, 230, 53, 0.6)' : 'rgba(103, 232, 249, 0.6)';
            ctx.fillRect(px + 3, Math.round(92 - rise), 5, 4);
          });
          drawRainOverlay(ctx, t, w, h, 'rgba(103, 232, 249, 0.55)');
        },
      },
      {
        id: 'end-3',
        durationSec: 4.8,
        sfxHint: 'clue',
        captionTitleFa: 'طلوع تازه بر فراز ریون‌پورت',
        captionTextFa: 'باران درمان شهر را شست و امپراتوری باروت فرو ریخت. کُل و النا کنار هم ایستاده‌اند: «از فردا، نوبت پس گرفتن شهره.»',
        render: (ctx, t, w, h) => {
          // Warm golden-cyan dawn sky breaking over Ravenport!
          drawDitherSky(ctx, w, h, '#0c2438', '#1f4e5f', '#d97706');
          // Rising sun disk
          ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
          ctx.beginPath();
          ctx.arc(245, 118, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(245, 118, 17, 0, Math.PI * 2);
          ctx.fill();

          drawCitySkylineSilhouette(ctx, w, h, 134, '#0d1926');

          // Foreground rooftop ledge with Cole & Elena standing together
          ctx.fillStyle = '#070b12';
          ctx.fillRect(0, 146, w, 34);
          // Cole
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(88, 112, 12, 34);
          ctx.fillRect(85, 108, 18, 3);
          ctx.fillRect(89, 103, 10, 5);
          // Elena beside him
          ctx.fillStyle = '#0891b2';
          ctx.fillRect(104, 120, 9, 26);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(106, 114, 5, 6);

          // Gentle healing mist particles rising
          for (let i = 0; i < 18; i++) {
            const px = (i * 29 + t * 12) % w;
            const py = 144 - ((t * 18 + i * 11) % 60);
            ctx.fillStyle = 'rgba(165, 243, 252, 0.55)';
            ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
          }
        },
      },
    ],
  },

  'season5-intro': {
    id: 'season5-intro',
    titleFa: 'فصل ۵ — بندر مه‌آلود نیو-آرکم',
    slides: [
      {
        id: 's5-1',
        durationSec: 4.0,
        sfxHint: 'thunder',
        captionTitleFa: 'فراسوی دیوار قرنطینه — کشتی نفت‌کش سالازار',
        captionTextFa: 'فانوس دریایی سرخ بر فراز بندر نیو-آرکم می‌چرخد. کارتل دریایی بارون سالازار آمادهٔ انتقال مخازن «نیلوفر سرخ» به دریاست.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#0b0306', '#260b14', '#16090d');
          // Sweeping crimson lighthouse beam
          const sweep = Math.sin(t * 2) * 0.45;
          ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
          ctx.beginPath();
          ctx.moveTo(46, 36);
          ctx.lineTo(180 + sweep * 140, 140);
          ctx.lineTo(250 + sweep * 140, 140);
          ctx.closePath();
          ctx.fill();
          // Lighthouse silhouette
          ctx.fillStyle = '#09070a';
          ctx.fillRect(36, 34, 18, 96);
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(39, 36, 12, 6);
          // Tanker ship in fog
          ctx.fillStyle = '#180d12';
          ctx.fillRect(148, 86, 145, 42);
          ctx.fillRect(210, 56, 36, 30);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(172, 94, 18, 12);
          ctx.fillRect(256, 94, 18, 12);
          // Dark harbor waves
          ctx.fillStyle = '#090b10';
          ctx.fillRect(0, 128, w, 52);
          for (let x = 0; x < w; x += 18) {
            ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
            ctx.fillRect(Math.round(x + Math.sin(t * 3 + x) * 3), 138, 10, 2);
          }
          drawRainOverlay(ctx, t, w, h, 'rgba(254, 205, 211, 0.3)');
        },
      },
      {
        id: 's5-2',
        durationSec: 4.0,
        sfxHint: 'reload',
        captionTitleFa: 'آخرین نبرد — گونهٔ جهش‌یافتهٔ نیلوفر سرخ',
        captionTextFa: 'تمام سلاح‌هایت آماده است. پیش از اینکه بارون سالازار لنگر بکشد، مخازن بندر را خنثی کن و ریشهٔ طاعون را برای همیشه نابود ساز.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#0d0407', '#2b0d14', '#16070a');
          // Glowing crimson bio-tank inside cargo bay
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(190, 34, 52, 106);
          ctx.fillStyle = 'rgba(225, 29, 72, 0.42)';
          ctx.fillRect(198, 44, 36, 86);
          ctx.fillStyle = '#fb7185';
          const bob = Math.sin(t * 4) * 4;
          ctx.fillRect(208, Math.round(70 + bob), 16, 24);
          // Detective silhouette loading heavy magnum on left
          ctx.fillStyle = '#18202c';
          ctx.fillRect(58, 72, 22, 72);
          ctx.fillRect(78, 86, 26, 7);
          ctx.fillStyle = '#eab308';
          ctx.fillRect(102, 85, 8, 5);
          ctx.fillStyle = '#090b10';
          ctx.fillRect(0, 140, w, 40);
        },
      },
    ],
  },

  'season5-outro': {
    id: 'season5-outro',
    titleFa: 'پایان حماسه — خاموشی ابدی طاعون',
    slides: [
      {
        id: 's5-end-1',
        durationSec: 4.2,
        sfxHint: 'cure',
        captionTitleFa: 'انهدام محمولهٔ نیلوفر سرخ در نیو-آرکم',
        captionTextFa: 'با سقوط بارون سالازار، مخازن نیلوفر سرخ خنثی شد و کشتی قاچاق در مهِ آبی اقیانوس سوخت.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#081b26', '#163c4f', '#1c2b33');
          ctx.fillStyle = '#0e1721';
          ctx.fillRect(130, 86, 130, 40);
          // Cyan & gold neutralization fire on ship
          for (let i = 0; i < 16; i++) {
            const fh = 18 + Math.abs(Math.sin(t * 8 + i)) * 22;
            ctx.fillStyle = i % 2 === 0 ? '#22d3ee' : '#facc15';
            ctx.fillRect(144 + i * 7, 86 - fh * 0.6, 5, fh);
          }
          ctx.fillStyle = '#091118';
          ctx.fillRect(0, 126, w, 54);
        },
      },
      {
        id: 's5-end-2',
        durationSec: 4.6,
        sfxHint: 'clue',
        captionTitleFa: 'پایان شبِ سربی — بازگشت آرامش به سواحل',
        captionTextFa: 'دیگر نه ردی از نیلوفر سیاه مانده، نه مافیا و نه زامبی. پروندهٔ پنج‌گانه با موفقیت و برای همیشه بسته شد.',
        render: (ctx, t, w, h) => {
          drawDitherSky(ctx, w, h, '#0f2d45', '#2a6278', '#f59e0b');
          ctx.fillStyle = '#fef08a';
          ctx.beginPath();
          ctx.arc(236, 114, 20, 0, Math.PI * 2);
          ctx.fill();
          drawCitySkylineSilhouette(ctx, w, h, 134, '#0c1b29');
          ctx.fillStyle = '#070b12';
          ctx.fillRect(0, 142, w, 38);
          for (let i = 0; i < 16; i++) {
            const sx = (i * 33 + t * 14) % w;
            const sy = 140 - ((t * 16 + i * 10) % 55);
            ctx.fillStyle = 'rgba(253, 224, 71, 0.5)';
            ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
          }
        },
      },
    ],
  },
};
