import { EnemyEntity, PlayerState } from '../types/game';
import { drawDetectiveHD, drawEnemyHD, getPoliceCarSpriteHD } from './PixelSpritesHD';

const MENU_DETECTIVE: PlayerState = {
  detectiveId: 'cole',
  x: 205,
  y: 184,
  vx: 0,
  vy: 0,
  w: 14,
  h: 28,
  normalH: 28,
  crouchH: 18,
  facing: 1,
  aimAngle: -0.08,
  grounded: true,
  crouching: false,
  coyoteTimer: 0,
  jumpBufferTimer: 0,
  hp: 100,
  maxHp: 100,
  stamina: 100,
  maxStamina: 100,
  armorTier: 1,
  staminaLevel: 0,
  cash: 100,
  medkits: 1,
  recoilBloom: 0,
  rollTimer: 0,
  rollCooldown: 0,
  invulnTimer: 0,
  meleeTimer: 0,
  meleeCooldown: 0,
  fireCooldown: 0,
  reloadTimer: 0,
  flashlightOn: true,
  activeWeapon: 'revolver',
  unlockedWeapons: ['revolver'],
  weaponLevels: { revolver: 2, silenced: 1, magnum: 1, smg: 1, shotgun: 1 },
  magAmmo: { revolver: 6, silenced: 10, magnum: 6, smg: 30, shotgun: 6 },
  reserveAmmo: { revolver: 18, silenced: 0, magnum: 0, smg: 0, shotgun: 0 },
  animTime: 0,
  hitFlashTimer: 0,
  muzzleFlashTimer: 0,
  noiseLevel: 0,
  killsZombies: 0,
  killsSyndicate: 0,
  headshots: 0,
};

const MENU_ZOMBIE: EnemyEntity = {
  id: 'menu-z',
  type: 'zombie-shambler',
  faction: 'zombie',
  nameFa: 'زامبی',
  isBoss: false,
  x: 72,
  y: 184,
  vx: 14,
  vy: 0,
  w: 14,
  h: 28,
  hp: 40,
  maxHp: 40,
  facing: 1,
  state: 'patrol',
  stateTimer: 0,
  attackCooldown: 0,
  aimAngle: 0,
  alertTargetX: null,
  patrolMinX: 0,
  patrolMaxX: 300,
  animTime: 0,
  flashTimer: 0,
  deathTimer: 0,
};

export interface MainMenuSceneDef {
  id: string;
  titleFa: string;
  subtitleFa: string;
  accentColor: string;
  render: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number) => void;
}

function drawSkyGrad(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  top: string,
  mid: string,
  bot: string
): void {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(0.58, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawMovingClouds(ctx: CanvasRenderingContext2D, t: number, w: number, color: string): void {
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 110 + t * (6 + (i % 3) * 2)) % (w + 140)) - 90;
    const cy = 18 + (i % 3) * 16;
    const cw = 64 + (i % 2) * 32;
    ctx.fillRect(Math.round(cx), cy, cw, 12);
    ctx.fillRect(Math.round(cx + 10), cy - 5, cw - 20, 6);
  }
}

function drawRain(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, color: string, count = 105): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const rx = ((i * 53 + t * (65 + (i % 4) * 15)) % (w + 40)) - 20;
    const ry = ((i * 41 + t * (290 + (i % 3) * 40)) % (h + 20)) - 10;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 3.5, ry + 10);
  }
  ctx.stroke();
}

export const MAIN_MENU_SCENES: MainMenuSceneDef[] = [
  {
    id: 'rainy-alley',
    titleFa: 'کوچهٔ بارانی ریون‌پورت',
    subtitleFa: 'چراغ‌های گشت پلیس و شبح کارآگاه در باران نیمه‌شب',
    accentColor: '#f59e0b',
    render: (ctx, t, w, h) => {
      const lightning = Math.sin(t * 0.7) > 0.96 ? 0.35 : 0;
      drawSkyGrad(ctx, w, h, '#060812', '#11192e', '#1a2438');

      // Moon
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.beginPath();
      ctx.arc(380, 44, 16, 0, Math.PI * 2);
      ctx.fill();
      drawMovingClouds(ctx, t, w, 'rgba(15, 23, 42, 0.7)');

      // Distant city skyline
      const buildings = [
        { x: 10, bw: 44, bh: 118 },
        { x: 58, bw: 56, bh: 145 },
        { x: 118, bw: 38, bh: 102 },
        { x: 162, bw: 62, bh: 156 },
        { x: 230, bw: 48, bh: 125 },
        { x: 285, bw: 66, bh: 168 },
        { x: 356, bw: 52, bh: 130 },
        { x: 412, bw: 60, bh: 142 },
      ];
      for (let i = 0; i < buildings.length; i++) {
        const b = buildings[i];
        ctx.fillStyle = '#090d18';
        ctx.fillRect(b.x, 214 - b.bh, b.bw, b.bh);
        for (let wy = 214 - b.bh + 8; wy < 200; wy += 12) {
          for (let wx = b.x + 6; wx < b.x + b.bw - 8; wx += 10) {
            if (((wx + wy + i) % 17) < 3) {
              ctx.fillStyle = (wx + wy) % 2 === 0 ? 'rgba(251, 191, 36, 0.45)' : 'rgba(56, 189, 248, 0.3)';
              ctx.fillRect(wx, wy, 4, 6);
            }
          }
        }
      }

      // Midground alley brick shop & flickering neon METRO / HOTEL sign
      ctx.fillStyle = '#131722';
      ctx.fillRect(28, 72, 128, 142);
      ctx.fillStyle = '#1e2436';
      ctx.fillRect(34, 80, 116, 4);
      // Warm lit window panes across brick building
      for (let wy = 128; wy < 192; wy += 24) {
        for (let wx = 44; wx < 136; wx += 26) {
          ctx.fillStyle = (wx + wy) % 3 === 0 ? '#78350f' : '#1e293b';
          ctx.fillRect(wx, wy, 14, 18);
          if ((wx + wy) % 2 === 0) {
            ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
            ctx.fillRect(wx + 2, wy + 2, 10, 14);
          }
        }
      }
      // Sweeping searchlight beam across rainy sky
      const beamX = 220 + Math.sin(t * 0.7) * 95;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.beginPath();
      ctx.moveTo(410, 50);
      ctx.lineTo(beamX - 28, 214);
      ctx.lineTo(beamX + 28, 214);
      ctx.closePath();
      ctx.fill();

      const neonOn = Math.sin(t * 14) > -0.75;
      if (neonOn) {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.18)';
        ctx.fillRect(42, 92, 68, 28);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.strokeRect(46, 96, 60, 20);
        ctx.fillStyle = '#a5f3fc';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('METRO', 56, 110);
      }

      // Shambling 4x Ultra-Pixel zombie walking across misty street
      const zx = 60 + ((t * 14) % 130);
      drawEnemyHD(ctx, { ...MENU_ZOMBIE, x: zx, y: 186, animTime: t }, t);

      // Parked 4x Ultra-Pixel Police Cruiser with flashing red/blue beacon
      const cx = 305;
      const cy = 216;
      const cruiser = getPoliceCarSpriteHD();
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(0.3, 0.3);
      ctx.drawImage(cruiser, 0, -cruiser.height);
      const redFlash = Math.floor(t * 6) % 2 === 0;
      ctx.fillStyle = redFlash ? 'rgba(239, 68, 68, 0.42)' : 'rgba(59, 130, 246, 0.42)';
      ctx.beginPath();
      ctx.arc(redFlash ? 118 : 146, -cruiser.height + 18, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Headlight beam
      ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
      ctx.beginPath();
      ctx.moveTo(cx + 80, cy - 15);
      ctx.lineTo(cx + 165, cy + 4);
      ctx.lineTo(cx + 165, cy - 22);
      ctx.closePath();
      ctx.fill();

      // Streetlamp + swaying light cone
      const sway = Math.sin(t * 2.1) * 3;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(198, 74, 4, 140);
      ctx.fillRect(198, 74, 24, 3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(216 + sway * 0.2, 77, 8, 4);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.14)';
      ctx.beginPath();
      ctx.moveTo(220, 81);
      ctx.lineTo(175 + sway, 214);
      ctx.lineTo(265 + sway, 214);
      ctx.closePath();
      ctx.fill();

      // Full 4x Ultra-Pixel Detective Cole Vance standing under swaying streetlamp!
      const detState: PlayerState = {
        ...MENU_DETECTIVE,
        x: 208,
        y: 186,
        aimAngle: Math.sin(t * 1.1) * 0.08 - 0.06,
        animTime: t,
      };
      drawDetectiveHD(ctx, detState, t);
      // Rising subtle breath / cigarette smoke wisp in cold rain
      ctx.fillStyle = 'rgba(203, 213, 225, 0.38)';
      ctx.fillRect(223 + Math.sin(t * 3) * 2, 193 - ((t * 14) % 18), 1.5, 1.5);

      // Wet street asphalt & animated puddle ripples
      ctx.fillStyle = '#070a11';
      ctx.fillRect(0, 214, w, h - 214);
      ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
      ctx.fillRect(46, 226, 62, 10);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.15)';
      ctx.fillRect(190, 228, 60, 10);
      const rip = Math.round((t * 14) % 16);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.strokeRect(210 - rip / 2, 232, rip, 3);

      drawRain(ctx, t, w, h, 'rgba(186, 230, 253, 0.28)', 85);

      if (lightning > 0) {
        ctx.fillStyle = `rgba(226, 232, 240, ${lightning})`;
        ctx.fillRect(0, 0, w, h);
      }
    },
  },
  {
    id: 'dark-metro',
    titleFa: 'تونل متروکهٔ زیرزمینی',
    subtitleFa: 'جرقهٔ ریل سوم، نور سوسوزن و سایه‌های آلوده در تونل',
    accentColor: '#84cc16',
    render: (ctx, t, w, h) => {
      drawSkyGrad(ctx, w, h, '#040608', '#0c1118', '#090d12');

      // Tunnel arches
      for (let x = 20; x < w; x += 84) {
        ctx.fillStyle = '#111827';
        ctx.fillRect(x, 0, 14, 210);
        ctx.fillStyle = '#1f2937';
        ctx.fillRect(x - 4, 20, 22, 10);
      }

      // Subway car stalled on tracks
      ctx.fillStyle = '#141b26';
      ctx.fillRect(210, 102, 215, 86);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(210, 96, 215, 8);
      for (let wx = 228; wx < 405; wx += 42) {
        const flicker = Math.sin(t * 18 + wx) > -0.6;
        ctx.fillStyle = flicker ? 'rgba(163, 230, 53, 0.24)' : '#090d14';
        ctx.fillRect(wx, 118, 28, 28);
      }

      // Swaying emergency ceiling lamp
      const lampSway = Math.sin(t * 2.6) * 14;
      ctx.strokeStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(145, 0);
      ctx.lineTo(145 + lampSway, 46);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(141 + lampSway), 46, 8, 4);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.beginPath();
      ctx.moveTo(145 + lampSway, 50);
      ctx.lineTo(65 + lampSway * 2, 220);
      ctx.lineTo(225 + lampSway * 2, 220);
      ctx.closePath();
      ctx.fill();

      // Electric sparks periodically bursting from third rail
      const sparkCycle = (t * 1.4) % 1;
      if (sparkCycle < 0.28) {
        const sx = 246;
        const sy = 198;
        for (let i = 0; i < 8; i++) {
          const ang = -Math.PI * Math.random();
          const r = 6 + sparkCycle * 95 * ((i % 3) + 0.5);
          ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fef08a';
          ctx.fillRect(Math.round(sx + Math.cos(ang) * r), Math.round(sy + Math.sin(ang) * r), 2, 2);
        }
      }

      // Two creeping zombies with glowing green eyes in tunnel fog
      for (let i = 0; i < 2; i++) {
        const zx = 60 + i * 74 + Math.sin(t * 1.2 + i) * 18;
        const zy = 166 + (i % 2) * 4;
        ctx.fillStyle = '#070b0f';
        ctx.fillRect(Math.round(zx), zy, 13, 32);
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(Math.round(zx + 8), zy + 4, 2, 2);
        ctx.fillRect(Math.round(zx + 11), zy + 4, 2, 2);
      }

      // Tracks & floating green spores
      ctx.fillStyle = '#080b10';
      ctx.fillRect(0, 202, w, h - 202);
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 204, w, 3);
      ctx.fillRect(0, 214, w, 4);

      for (let i = 0; i < 22; i++) {
        const px = (i * 37 + Math.sin(t + i) * 12) % w;
        const py = 210 - ((t * 18 + i * 19) % 180);
        ctx.fillStyle = 'rgba(132, 204, 22, 0.45)';
        ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
      }
    },
  },
  {
    id: 'harbor-docks',
    titleFa: 'اسکلهٔ مه‌آلود و جرثقیل‌های مورو',
    subtitleFa: 'کشتی باری روی موج‌ها و نورافکن طلایی جستجو در مه',
    accentColor: '#38bdf8',
    render: (ctx, t, w, h) => {
      drawSkyGrad(ctx, w, h, '#050a14', '#101f36', '#162c44');
      drawMovingClouds(ctx, t, w, 'rgba(15, 30, 52, 0.65)');

      // Swaying dock cranes in distance
      ctx.fillStyle = '#0a1220';
      ctx.fillRect(48, 40, 12, 144);
      ctx.fillRect(48, 40, 110, 9);
      const crateSway = Math.sin(t * 2.2) * 8;
      ctx.strokeStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(138, 49);
      ctx.lineTo(138 + crateSway, 118);
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(Math.round(124 + crateSway), 118, 28, 20);

      // Cargo ship gently bobbing on swells
      const bob = Math.sin(t * 1.8) * 3;
      ctx.fillStyle = '#0d1626';
      ctx.fillRect(215, Math.round(126 + bob), 190, 44);
      ctx.fillRect(320, Math.round(92 + bob), 48, 34);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(332, Math.round(102 + bob), 8, 5);
      ctx.fillRect(346, Math.round(102 + bob), 8, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(340, Math.round(80 + bob), 3, 12);

      // Sweeping golden searchlight across the harbor fog
      const sweepX = 240 + Math.sin(t * 1.1) * 180;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
      ctx.beginPath();
      ctx.moveTo(70, 50);
      ctx.lineTo(sweepX - 45, 220);
      ctx.lineTo(sweepX + 45, 220);
      ctx.closePath();
      ctx.fill();

      // Animated ocean waves
      ctx.fillStyle = '#06111e';
      ctx.fillRect(0, 168, w, h - 168);
      for (let row = 0; row < 4; row++) {
        const y = 176 + row * 18;
        for (let x = -20; x < w + 20; x += 28) {
          const wx = x + ((t * (18 + row * 7)) % 28);
          ctx.fillStyle = row % 2 === 0 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 191, 36, 0.16)';
          ctx.fillRect(Math.round(wx), y, 14, 2);
        }
      }

      // Foreground wooden pier silhouette
      ctx.fillStyle = '#070b12';
      ctx.fillRect(0, 212, w, 58);
      for (let px = 18; px < w; px += 46) {
        ctx.fillRect(px, 194, 8, 32);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(px + 2, 192, 4, 3);
        ctx.fillStyle = '#070b12';
      }

      drawRain(ctx, t, w, h, 'rgba(186, 230, 253, 0.25)', 70);
    },
  },
  {
    id: 'cure-tower',
    titleFa: 'برج الیزیوم و راکتور پادتن',
    subtitleFa: 'آزمایشگاه شیشه‌ای بر فراز ابرها و هلی‌کوپتر گشت شبانه',
    accentColor: '#22d3ee',
    render: (ctx, t, w, h) => {
      drawSkyGrad(ctx, w, h, '#05121c', '#0e2c3f', '#133b52');
      drawMovingClouds(ctx, t, w, 'rgba(34, 211, 238, 0.12)');

      // Distant city skyscrapers below glass window
      for (let x = 15; x < w; x += 38) {
        const bh = 60 + ((x * 13) % 70);
        ctx.fillStyle = '#06101a';
        ctx.fillRect(x, 220 - bh, 28, bh);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
        ctx.fillRect(x + 6, 220 - bh + 8, 4, 4);
        ctx.fillRect(x + 16, 220 - bh + 18, 4, 4);
      }

      // Patrol Helicopter moving across night skyline
      const hx = ((t * 36) % (w + 120)) - 60;
      const hy = 52 + Math.sin(t * 3) * 4;
      ctx.fillStyle = '#08121c';
      ctx.fillRect(Math.round(hx), Math.round(hy), 34, 11);
      ctx.fillRect(Math.round(hx - 16), Math.round(hy + 4), 18, 4);
      ctx.fillStyle = '#94a3b8';
      const rotorW = Math.floor(t * 24) % 2 === 0 ? 48 : 22;
      ctx.fillRect(Math.round(hx + 17 - rotorW / 2), Math.round(hy - 4), rotorW, 2);
      ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.beginPath();
      ctx.moveTo(hx + 22, hy + 11);
      ctx.lineTo(hx - 18, 210);
      ctx.lineTo(hx + 58, 210);
      ctx.closePath();
      ctx.fill();

      // Center Glowing Cyan Cure Bio-Reactor Tank
      const rx = 212;
      const ry = 76;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(rx - 6, ry - 8, 68, 128);
      ctx.fillStyle = '#062834';
      ctx.fillRect(rx, ry, 56, 112);
      const pulse = 0.25 + Math.abs(Math.sin(t * 2.5)) * 0.28;
      ctx.fillStyle = `rgba(34, 211, 238, ${pulse})`;
      ctx.fillRect(rx + 4, ry + 4, 48, 104);

      // Rising cure bubbles inside reactor
      for (let i = 0; i < 14; i++) {
        const bx = rx + 8 + ((i * 11) % 40);
        const by = ry + 104 - ((t * (28 + (i % 4) * 8) + i * 17) % 98);
        ctx.fillStyle = '#cffafe';
        ctx.fillRect(bx, Math.round(by), 3, 3);
      }

      // Penthouse lab window beams & floor
      ctx.fillStyle = '#090e17';
      ctx.fillRect(0, 200, w, 70);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 12, h);
      ctx.fillRect(w - 12, 0, 12, h);
      ctx.fillRect(110, 0, 6, 200);
      ctx.fillRect(364, 0, 6, 200);

      drawRain(ctx, t, w, h, 'rgba(165, 243, 252, 0.22)', 65);
    },
  },
  {
    id: 'crimson-lighthouse',
    titleFa: 'فانوس دریایی نیلوفر سرخ — نیو-آرکم',
    subtitleFa: 'نور چرخان سرخ بر آب‌های سمی و نفت‌کش شعله‌ور در افق',
    accentColor: '#ef4444',
    render: (ctx, t, w, h) => {
      drawSkyGrad(ctx, w, h, '#090205', '#230811', '#14060a');
      drawMovingClouds(ctx, t, w, 'rgba(69, 10, 26, 0.55)');

      // Lighthouse on left cliff
      ctx.fillStyle = '#09070b';
      ctx.fillRect(54, 52, 26, 138);
      ctx.fillRect(46, 168, 44, 30);
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(58, 56, 18, 8);

      // Sweeping Crimson Lighthouse Beam
      const sweep = Math.sin(t * 1.45);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.beginPath();
      ctx.moveTo(67, 60);
      ctx.lineTo(290 + sweep * 150, 185);
      ctx.lineTo(390 + sweep * 150, 185);
      ctx.closePath();
      ctx.fill();

      // Burning Tanker Ship on right horizon
      ctx.fillStyle = '#14090e';
      ctx.fillRect(250, 134, 175, 42);
      ctx.fillRect(345, 104, 42, 30);
      // Flickering crimson/orange fire on deck + rising embers
      for (let i = 0; i < 12; i++) {
        const fh = 12 + Math.abs(Math.sin(t * 9 + i)) * 18;
        ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#fb923c';
        ctx.fillRect(268 + i * 9, Math.round(134 - fh * 0.65), 6, Math.round(fh));
      }
      for (let i = 0; i < 18; i++) {
        const ex = 260 + ((i * 23 + t * 14) % 150);
        const ey = 132 - ((t * 26 + i * 13) % 85);
        ctx.fillStyle = i % 3 === 0 ? '#fda4af' : '#fbbf24';
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }

      // Toxic waves
      ctx.fillStyle = '#0a070b';
      ctx.fillRect(0, 174, w, h - 174);
      for (let x = 0; x < w; x += 22) {
        const wx = x + ((t * 20) % 22);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.25)';
        ctx.fillRect(Math.round(wx), 188, 12, 2);
        ctx.fillRect(Math.round(wx + 8), 210, 14, 2);
      }

      // Crimson floating spores in foreground
      for (let i = 0; i < 20; i++) {
        const sx = (i * 41 + t * 15) % w;
        const sy = (i * 29 + Math.sin(t * 2 + i) * 16 + 40) % 240;
        ctx.fillStyle = 'rgba(251, 113, 133, 0.5)';
        ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
      }

      drawRain(ctx, t, w, h, 'rgba(254, 205, 211, 0.24)', 75);
    },
  },
];

export function drawMainMenuScene(
  ctx: CanvasRenderingContext2D,
  sceneIndex: number,
  t: number,
  w: number,
  h: number
): void {
  const scene = MAIN_MENU_SCENES[((sceneIndex % MAIN_MENU_SCENES.length) + MAIN_MENU_SCENES.length) % MAIN_MENU_SCENES.length];
  scene.render(ctx, t, w, h);
}
