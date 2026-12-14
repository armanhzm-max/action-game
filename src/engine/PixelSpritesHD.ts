import { getArmorDef } from '../story/campaignData';
import { CHARACTER_VISUALS } from './character/CharacterVisuals';
import { getKeeperVisual } from './character/NpcVisuals';
import { getEnemyVisual } from './character/EnemyVisuals';
import {
  BuildingShellDef,
  DoorDef,
  EnemyEntity,
  PickupItem,
  Platform,
  PlayerState,
  SaveRoomDef,
  SaveRoomKeeperId,
  SearchableContainer,
  ShopStationDef,
  ShopVendorKind,
  StaircaseDef,
  StreetPropDef,
  WeaponId,
} from '../types/game';

function makeOffscreen(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

// Reusable scratch buffers for zero-GC crisp dark pixel-art outlines on characters & creatures
let _charSrcCanvas: HTMLCanvasElement | null = null;
let _charSrcCtx: CanvasRenderingContext2D | null = null;
let _charOutCanvas: HTMLCanvasElement | null = null;
let _charOutCtx: CanvasRenderingContext2D | null = null;

function withCrispOutline(
  targetCtx: CanvasRenderingContext2D,
  pivotX: number,
  pivotY: number,
  drawBody: (sCtx: CanvasRenderingContext2D) => void,
  outlineColor = '#05080f',
  thickness = 2.2
): void {
  if (typeof document === 'undefined') {
    targetCtx.save();
    drawBody(targetCtx);
    targetCtx.restore();
    return;
  }
  const W = 280;
  const H = 260;
  if (!_charSrcCanvas || !_charSrcCtx || !_charOutCanvas || !_charOutCtx) {
    [_charSrcCanvas, _charSrcCtx] = makeOffscreen(W, H);
    [_charOutCanvas, _charOutCtx] = makeOffscreen(W, H);
  }
  const sCtx = _charSrcCtx;
  const oCtx = _charOutCtx;

  sCtx.clearRect(0, 0, W, H);
  sCtx.save();
  sCtx.translate(pivotX, pivotY);
  drawBody(sCtx);
  sCtx.restore();

  oCtx.globalCompositeOperation = 'source-over';
  oCtx.clearRect(0, 0, W, H);
  const d = thickness;
  const offsets: Array<[number, number]> = [
    [-d, 0],
    [d, 0],
    [0, -d],
    [0, d],
    [-d * 0.7, -d * 0.7],
    [d * 0.7, -d * 0.7],
    [-d * 0.7, d * 0.7],
    [d * 0.7, d * 0.7],
  ];
  for (const [ox, oy] of offsets) {
    oCtx.drawImage(_charSrcCanvas, ox, oy);
  }
  oCtx.globalCompositeOperation = 'source-in';
  oCtx.fillStyle = outlineColor;
  oCtx.fillRect(0, 0, W, H);
  oCtx.globalCompositeOperation = 'source-over';
  oCtx.drawImage(_charSrcCanvas, 0, 0);

  targetCtx.drawImage(_charOutCanvas, -pivotX, -pivotY);
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

// Crisp diagonal / stepped pixel line helper
function pxLine(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, thickness: number, color: string): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    ctx.fillRect(x, y, thickness, thickness);
  }
}

// ============================================================================
// CACHED 4x ULTRA-PIXEL PROPS & STATIONS (rendered at scale 0.25 -> 1920x1080)
// ============================================================================

const spriteCache = new Map<string, HTMLCanvasElement>();

function cached(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const existing = spriteCache.get(key);
  if (existing) return existing;
  const [c, ctx] = makeOffscreen(w, h);
  draw(ctx);
  spriteCache.set(key, c);
  return c;
}

// Helper: Stepped pixel circle/disc so tires, helmets, skulls & wheel arches look organic rather than blocky!
function pxDisc(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.fillStyle = color;
  const r2 = r * r;
  for (let dy = -Math.ceil(r); dy <= Math.ceil(r); dy++) {
    const span = Math.floor(Math.sqrt(Math.max(0, r2 - dy * dy)));
    if (span >= 0) {
      ctx.fillRect(Math.round(cx - span), Math.round(cy + dy), span * 2 + 1, 1);
    }
  }
}

function pxRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bevel: number,
  color: string
): void {
  ctx.fillStyle = color;
  const b = Math.min(bevel, Math.floor(w / 2), Math.floor(h / 2));
  ctx.fillRect(Math.round(x + b), Math.round(y), Math.round(w - b * 2), Math.round(h));
  ctx.fillRect(Math.round(x), Math.round(y + b), Math.round(w), Math.round(h - b * 2));
}

export function getPoliceCarSpriteHD(): HTMLCanvasElement {
  // World footprint ~72x28 -> 4x Ultra-Pixel 288x112 with aerodynamic sloped hood & circular wheels!
  return cached('prop-police-car-4x-v2', 288, 112, (ctx) => {
    // Soft ground contact shadow
    pxRoundRect(ctx, 14, 98, 258, 9, 4, 'rgba(0,0,0,0.6)');
    px(ctx, 26, 104, 232, 4, 'rgba(0,0,0,0.34)');

    // Dual exhaust pipe & undercarriage chassis
    px(ctx, 10, 82, 16, 4, '#64748b');
    px(ctx, 10, 82, 14, 1.5, '#cbd5e1');
    pxRoundRect(ctx, 26, 76, 232, 14, 3, '#070a10');

    // Aerodynamic lower body + sloped trunk & hood nose
    pxRoundRect(ctx, 18, 52, 246, 30, 4, '#111a2b');
    px(ctx, 20, 50, 240, 4, '#334155');
    // Sloped front hood contour
    px(ctx, 200, 52, 62, 5, '#1b263b');
    px(ctx, 256, 56, 10, 20, '#0f172a'); // radiator grille
    for (let gy = 58; gy <= 72; gy += 3) {
      px(ctx, 258, gy, 7, 1.5, '#cbd5e1');
    }
    // Chrome bumpers + heavy steel police bull-bar
    pxRoundRect(ctx, 7, 70, 16, 10, 2, '#64748b');
    px(ctx, 9, 71, 12, 3, '#e2e8f0');
    pxRoundRect(ctx, 258, 70, 18, 10, 2, '#64748b');
    px(ctx, 260, 71, 14, 3, '#e2e8f0');
    px(ctx, 270, 59, 5, 21, '#090d16');
    px(ctx, 266, 61, 10, 3, '#475569');

    // Crisp White Patrol Doors (clean door gaps, no line crossing text!)
    px(ctx, 88, 51, 98, 30, '#dbe4f0');
    px(ctx, 88, 51, 98, 3, '#f8fafc');
    px(ctx, 88, 77, 98, 4, '#94a3b8');
    px(ctx, 22, 71, 236, 3, '#1d4ed8'); // continuous navy patrol belt stripe
    px(ctx, 88, 52, 2, 27, '#475569'); // rear seam
    px(ctx, 134, 52, 2, 27, '#475569'); // B-pillar center seam
    px(ctx, 184, 52, 2, 27, '#475569'); // front door seam
    // Door handles
    px(ctx, 118, 59, 10, 3, '#1e293b');
    px(ctx, 120, 59, 6, 1, '#e2e8f0');
    px(ctx, 166, 59, 10, 3, '#1e293b');
    px(ctx, 168, 59, 6, 1, '#e2e8f0');
    // Gold Star Badge on rear door + Crisp "POLICE" strictly inside front door (138..182)!
    pxDisc(ctx, 104, 62, 6, '#ca8a04');
    pxDisc(ctx, 104, 62, 4, '#fef08a');
    px(ctx, 103, 61, 2, 2, '#92400e');
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('POLICE', 160, 68);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 7px monospace';
    ctx.fillText('14', 206, 66);

    // Side Mirror & Whip Radio Antenna
    pxRoundRect(ctx, 173, 45, 9, 7, 2, '#0f172a');
    px(ctx, 175, 46, 5, 4, '#38bdf8');
    px(ctx, 198, 16, 2, 36, '#94a3b8');
    px(ctx, 197, 14, 4, 4, '#e2e8f0');

    // Sloped Noir Cabin / Greenhouse (diagonal A-pillar & C-pillar!)
    for (let row = 0; row < 27; row++) {
      const leftIn = Math.round((27 - row) * 0.55);
      const rightIn = Math.round((27 - row) * 0.72);
      px(ctx, 64 + leftIn, 24 + row, 138 - leftIn - rightIn, 1, row < 4 ? '#334155' : '#182334');
    }
    px(ctx, 84, 22, 98, 2, '#94a3b8'); // roof rain glint
    // Angled side & windshield glass
    px(ctx, 84, 29, 36, 19, '#081120');
    px(ctx, 125, 29, 44, 19, '#081120');
    px(ctx, 174, 29, 14, 19, '#081120');
    pxLine(ctx, 87, 31, 95, 45, 2, '#1e3a5f');
    pxLine(ctx, 130, 31, 138, 45, 2, '#38bdf8');
    px(ctx, 158, 38, 7, 9, '#334155'); // seat silhouette
    pxLine(ctx, 146, 33, 154, 42, 1.5, '#cbd5e1'); // bullet crack
    pxLine(ctx, 154, 35, 147, 42, 1, '#94a3b8');
    px(ctx, 120, 26, 5, 24, '#0f172a');
    px(ctx, 169, 26, 5, 24, '#0f172a');

    // Headlight & broken taillight
    pxRoundRect(ctx, 256, 55, 8, 9, 2, '#fef08a');
    px(ctx, 259, 57, 4, 5, '#ffffff');
    pxRoundRect(ctx, 19, 56, 7, 10, 2, '#7f1d1d');
    px(ctx, 19, 58, 4, 6, '#ef4444');

    // Detailed Roof Lightbar
    pxRoundRect(ctx, 108, 12, 48, 10, 2, '#0f172a');
    px(ctx, 110, 14, 19, 7, '#dc2626');
    px(ctx, 113, 15, 6, 3, '#fca5a5');
    px(ctx, 135, 14, 19, 7, '#2563eb');
    px(ctx, 138, 15, 6, 3, '#93c5fd');
    px(ctx, 129, 12, 6, 10, '#e2e8f0');

    // TRUE CIRCULAR PIXEL WHEELS + Wheel Arches + 8-Spoke Alloy Rims!
    for (const wx of [58, 210]) {
      pxDisc(ctx, wx, 84, 22, '#04060a'); // dark circular wheel arch
      pxDisc(ctx, wx, 86, 18, '#0b0f17'); // tire rubber
      pxDisc(ctx, wx, 86, 14, '#1e293b'); // tire sidewall bevel
      pxDisc(ctx, wx, 86, 10, '#64748b'); // alloy wheel rim
      px(ctx, wx - 9, 85, 18, 2, '#cbd5e1');
      px(ctx, wx - 1, 77, 2, 18, '#cbd5e1');
      pxLine(ctx, wx - 6, 80, wx + 6, 92, 1.5, '#cbd5e1');
      pxLine(ctx, wx + 6, 80, wx - 6, 92, 1.5, '#cbd5e1');
      pxDisc(ctx, wx, 86, 4, '#e2e8f0');
      pxDisc(ctx, wx, 86, 1.5, '#0f172a');
    }
  });
}

export function getBurnedCarSpriteHD(): HTMLCanvasElement {
  return cached('prop-burned-car-4x-v2', 288, 112, (ctx) => {
    pxRoundRect(ctx, 16, 98, 256, 9, 4, 'rgba(0,0,0,0.62)');
    pxRoundRect(ctx, 20, 54, 242, 30, 4, '#221a17');
    px(ctx, 24, 50, 232, 5, '#44342d');
    px(ctx, 44, 58, 48, 16, '#5c2d1c');
    px(ctx, 50, 62, 34, 8, '#7c3921');
    px(ctx, 144, 56, 60, 20, '#4a2318');
    px(ctx, 96, 62, 36, 12, '#110e0d');
    for (const [hx, hy] of [[86, 64], [92, 68], [164, 62], [170, 66]]) {
      pxDisc(ctx, hx, hy, 2, '#050404');
    }
    // Popped crooked hood revealing melted engine block
    px(ctx, 200, 48, 48, 10, '#141110');
    px(ctx, 206, 42, 24, 12, '#332c29');
    px(ctx, 212, 44, 12, 6, '#57534e');
    pxLine(ctx, 196, 50, 260, 38, 5, '#3b2922');
    pxLine(ctx, 196, 49, 260, 37, 2, '#5c4034');

    // Sloped hollowed cabin
    for (let row = 0; row < 27; row++) {
      const leftIn = Math.round((27 - row) * 0.55);
      const rightIn = Math.round((27 - row) * 0.72);
      px(ctx, 64 + leftIn, 26 + row, 134 - leftIn - rightIn, 1, '#1a1412');
    }
    px(ctx, 82, 32, 36, 18, '#070606');
    px(ctx, 126, 32, 44, 18, '#070606');
    px(ctx, 74, 47, 10, 4, '#94a3b8');
    px(ctx, 158, 46, 10, 4, '#94a3b8');
    px(ctx, 10, 74, 16, 10, '#3b2e2a');
    px(ctx, 258, 76, 18, 10, '#3b2e2a');
    for (const wx of [58, 208]) {
      pxDisc(ctx, wx, 89, 15, '#0b0909');
      pxDisc(ctx, wx, 89, 9, '#292220');
      pxDisc(ctx, wx, 89, 4, '#574842');
    }
  });
}

export function getDumpsterSpriteHD(): HTMLCanvasElement {
  return cached('prop-dumpster-4x', 152, 96, (ctx) => {
    px(ctx, 8, 86, 136, 8, 'rgba(0,0,0,0.52)');
    px(ctx, 12, 24, 128, 60, '#163526');
    px(ctx, 12, 24, 128, 6, '#2a6045');
    px(ctx, 12, 78, 128, 6, '#0d2217');
    for (let rx = 24; rx < 128; rx += 20) {
      px(ctx, rx, 30, 5, 48, '#0f2419');
      px(ctx, rx + 5, 30, 2, 48, '#24543d');
    }
    // Side fork pockets + hazard tape
    px(ctx, 4, 48, 10, 16, '#334155');
    px(ctx, 138, 48, 10, 16, '#334155');
    px(ctx, 18, 38, 14, 4, '#eab308');
    px(ctx, 120, 38, 14, 4, '#eab308');
    // Rust & grime streaks
    px(ctx, 48, 56, 14, 18, '#5c341d');
    px(ctx, 100, 36, 10, 22, '#472816');
    // Overflowing trash bags, cardboard & crooked dual lids
    px(ctx, 28, 10, 32, 16, '#1e293b');
    px(ctx, 32, 12, 12, 6, '#475569');
    px(ctx, 72, 8, 28, 18, '#334155');
    px(ctx, 96, 12, 18, 12, '#78350f');
    px(ctx, 8, 18, 64, 8, '#0f172a');
    px(ctx, 76, 14, 68, 8, '#090d14');
    // Heavy caster wheels
    px(ctx, 24, 84, 12, 8, '#090d14');
    px(ctx, 27, 86, 6, 4, '#475569');
    px(ctx, 116, 84, 12, 8, '#090d14');
    px(ctx, 119, 86, 6, 4, '#475569');
  });
}

export function getVendingSpriteHD(): HTMLCanvasElement {
  return cached('prop-vending-4x', 104, 144, (ctx) => {
    px(ctx, 8, 134, 88, 8, 'rgba(0,0,0,0.55)');
    px(ctx, 12, 8, 80, 126, '#1e293b');
    px(ctx, 12, 8, 80, 6, '#475569');
    px(ctx, 16, 14, 72, 116, '#0f172a');
    // Lit top header banner
    px(ctx, 20, 18, 64, 18, '#082f49');
    px(ctx, 24, 22, 56, 10, '#0ea5e9');
    px(ctx, 30, 24, 44, 6, '#e0f2fe');
    // Illuminated Glass Showcase with 4 rows of cans & price tags
    px(ctx, 20, 42, 48, 54, '#051b24');
    px(ctx, 22, 44, 44, 50, '#0c3b4d');
    const canColors = ['#ef4444', '#f59e0b', '#22c55e', '#38bdf8'];
    for (let row = 0; row < 3; row++) {
      const ry = 50 + row * 16;
      px(ctx, 22, ry + 10, 44, 2, '#64748b');
      for (let col = 0; col < 5; col++) {
        px(ctx, 25 + col * 8, ry, 5, 9, canColors[(row + col) % 4]);
        px(ctx, 25 + col * 8, ry, 2, 9, '#ffffff');
        px(ctx, 25 + col * 8, ry + 12, 5, 2, '#cbd5e1');
      }
    }
    pxLine(ctx, 26, 48, 34, 66, 2, 'rgba(255,255,255,0.22)');
    // Keypad, digital display, coin slot & push flap
    px(ctx, 72, 44, 12, 44, '#334155');
    px(ctx, 74, 48, 8, 8, '#22c55e');
    for (let ky = 60; ky <= 72; ky += 5) {
      px(ctx, 74, ky, 3, 3, '#cbd5e1');
      px(ctx, 79, ky, 3, 3, '#cbd5e1');
    }
    px(ctx, 76, 78, 4, 8, '#020617');
    px(ctx, 22, 104, 60, 18, '#020617');
    px(ctx, 26, 108, 52, 4, '#334155');
    px(ctx, 20, 130, 10, 6, '#020617');
    px(ctx, 74, 130, 10, 6, '#020617');
  });
}

// ============================================================================
// 4x ULTRA-PIXEL GRITTY REALISTIC ARCHITECTURE: BUILDINGS, STAIRS, PLATFORMS
// (Inspired by worn brick-and-plaster interior cutaway, riveted trusses,
//  conical pendant lamps, detailed furnishings & grounded supports)
// ============================================================================

function drawWornBrickAndPlasterWall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  brickTint: string,
  plasterColor: string
): void {
  // Deep mortar base
  px(ctx, x, y, w, h, '#120b0a');

  // Individual gritty weathered bricks (high-density 4x grid)
  const bH = 12;
  const bW = 28;
  for (let row = 0; row * bH < h; row++) {
    const by = y + row * bH;
    const rowH = Math.min(bH - 2, y + h - by);
    if (rowH <= 0) break;
    const offset = (row % 2) * (bW / 2);
    for (let bx = x - offset; bx < x + w; bx += bW) {
      const rx = Math.max(x, bx);
      const rw = Math.min(x + w, bx + bW - 2) - rx;
      if (rw <= 0) continue;
      const hash = ((row * 31 + Math.floor(bx) * 17 + seed * 13) & 255) % 11;
      const col =
        hash < 3
          ? '#241311'
          : hash < 6
          ? brickTint
          : hash < 9
          ? '#3b201b'
          : '#492720';
      px(ctx, rx, by, rw, rowH, col);
      // subtle top highlight on occasional bricks
      if (hash % 4 === 0 && rowH > 4) {
        px(ctx, rx, by, rw, 2, 'rgba(255,215,190,0.06)');
      }
    }
  }

  // Organic peeling cracked plaster patches revealing brick underneath!
  const patchCount = Math.max(2, Math.floor(w / 140));
  for (let i = 0; i < patchCount; i++) {
    const pxX = x + ((i * 157 + seed * 43) % Math.max(40, w - 120)) + 18;
    const pxY = y + 36 + ((i * 89 + seed * 19) % Math.max(30, h - 120));
    const pw = 84 + ((i * 37) % 66);
    const ph = 52 + ((i * 29) % 48);
    if (pxX + pw > x + w - 12 || pxY + ph > y + h - 32) continue;
    // Jagged organic plaster silhouette
    px(ctx, pxX + 10, pxY, pw - 22, 14, plasterColor);
    px(ctx, pxX, pxY + 12, pw - 8, ph - 26, plasterColor);
    px(ctx, pxX + 6, pxY + ph - 14, pw - 26, 14, plasterColor);
    px(ctx, pxX + 12, pxY + 8, pw - 34, ph - 22, 'rgba(255,255,255,0.05)');
    // Exposed edge shadow
    px(ctx, pxX, pxY + ph - 14, pw - 24, 3, 'rgba(0,0,0,0.45)');
    // Fine wall crack
    pxLine(ctx, pxX + 18, pxY + 14, pxX + 34, pxY + 34, 2, 'rgba(0,0,0,0.52)');
    pxLine(ctx, pxX + 34, pxY + 34, pxX + 28, pxY + ph - 12, 2, 'rgba(0,0,0,0.45)');
  }
}

function drawSteelTrussSpan(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  // Deep shadow bay behind roof trusses
  px(ctx, x, y, w, h, '#090b0f');
  // Top & Bottom horizontal I-beam chords
  px(ctx, x, y, w, 8, '#262d38');
  px(ctx, x, y + 2, w, 2, '#475569');
  px(ctx, x, y + h - 8, w, 8, '#1e242e');
  px(ctx, x, y + h - 8, w, 2, '#475569');

  const bayW = 48;
  for (let bx = x; bx < x + w - 12; bx += bayW) {
    const bw = Math.min(bayW, x + w - bx);
    px(ctx, bx, y + 6, 6, h - 12, '#1f2630');
    pxLine(ctx, bx + 4, y + 8, bx + bw - 4, y + h - 8, 4, '#2b3340');
    pxLine(ctx, bx + bw - 4, y + 8, bx + 4, y + h - 8, 4, '#1b2029');
    // Riveted gusset plates
    px(ctx, bx - 2, y + 2, 10, 8, '#334155');
    px(ctx, bx, y + 4, 2, 2, '#94a3b8');
    px(ctx, bx + 4, y + 4, 2, 2, '#94a3b8');
  }
}

function drawIndustrialLampCone(
  ctx: CanvasRenderingContext2D,
  lx: number,
  ceilingY: number,
  floorY: number,
  coneSpread: number,
  tintRgb: string,
  swayOffset = 0
): void {
  const cordLen = 32;
  const lampY = ceilingY + cordLen;
  const sx = lx + swayOffset;

  // Vertical steel conduit cord
  px(ctx, lx - 1, ceilingY, 3, cordLen, '#1e293b');
  pxLine(ctx, lx, ceilingY, sx, lampY, 3, '#334155');

  // Warm atmospheric conical light beam falling over walls & furniture!
  ctx.save();
  const grad = ctx.createLinearGradient(sx, lampY, sx, floorY);
  grad.addColorStop(0, `rgba(${tintRgb}, 0.34)`);
  grad.addColorStop(0.55, `rgba(${tintRgb}, 0.14)`);
  grad.addColorStop(1, `rgba(${tintRgb}, 0.02)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(sx - 12, lampY + 8);
  ctx.lineTo(sx + 12, lampY + 8);
  ctx.lineTo(sx + coneSpread, floorY);
  ctx.lineTo(sx - coneSpread, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Industrial enamel pendant dome + glowing bulb
  px(ctx, sx - 16, lampY, 32, 8, '#1e293b');
  px(ctx, sx - 20, lampY + 6, 40, 6, '#334155');
  px(ctx, sx - 16, lampY + 11, 32, 3, '#fbbf24');
  pxDisc(ctx, sx, lampY + 13, 6, '#fef3c7');
}

function drawFurnishingPropHD(
  ctx: CanvasRenderingContext2D,
  kind: NonNullable<BuildingShellDef['furnishings']>[number],
  fx: number,
  floorY: number,
  time: number
): void {
  if (kind === 'bookshelf') {
    // Tall dark wood bookcase loaded with books & archive boxes (ref image left!)
    const bw = 98;
    const bh = 162;
    const top = floorY - bh;
    px(ctx, fx, top, bw, bh, '#231309');
    px(ctx, fx + 5, top + 6, bw - 10, bh - 12, '#140b05');
    px(ctx, fx - 3, top, bw + 6, 8, '#3f220f');
    const bookColors = ['#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#4c1d95', '#334155', '#92400e'];
    for (let shelf = 0; shelf < 4; shelf++) {
      const sy = top + 34 + shelf * 32;
      px(ctx, fx + 4, sy, bw - 8, 6, '#4a2912');
      let bx = fx + 8;
      let bi = shelf * 5;
      while (bx < fx + bw - 16) {
        const w = 6 + ((bi * 3) % 5);
        const h = 18 + ((bi * 7) % 8);
        px(ctx, bx, sy - h, w, h, bookColors[(bi + shelf) % bookColors.length]);
        px(ctx, bx + 1, sy - h + 3, w - 2, 2, 'rgba(255,255,255,0.22)');
        bx += w + 2;
        bi++;
      }
    }
    // Cardboard archive box on top shelf
    px(ctx, fx + 14, top - 18, 32, 18, '#6b4c2f');
    px(ctx, fx + 12, top - 20, 36, 5, '#85603d');
  } else if (kind === 'sofa-window') {
    // Venetian-blind window with subtle moonlight beams + worn leather sofa underneath!
    const ww = 136;
    const wh = 82;
    const wx = fx + 8;
    const wy = floorY - 164;
    px(ctx, wx - 6, wy - 6, ww + 12, wh + 12, '#2a1a10');
    px(ctx, wx, wy, ww, wh, '#0b1929');
    // Cool night moonlight filtering through Venetian blind slats
    for (let sy = wy + 4; sy < wy + wh - 2; sy += 7) {
      px(ctx, wx + 2, sy, ww - 4, 4, '#243b55');
      px(ctx, wx + 2, sy + 4, ww - 4, 2, 'rgba(125, 211, 252, 0.25)');
    }
    px(ctx, wx + ww / 2 - 2, wy, 4, wh, '#1e293b');
    // Worn tufted brown leather sofa below window
    const sx = fx;
    const sw = 152;
    px(ctx, sx + 8, floorY - 58, sw - 16, 28, '#4a2217'); // backrest
    px(ctx, sx + 12, floorY - 54, sw - 24, 18, '#632e1e');
    // Armrests & seat cushions
    pxRoundRect(ctx, sx, floorY - 46, 20, 36, 4, '#542619');
    pxRoundRect(ctx, sx + sw - 20, floorY - 46, 20, 36, 4, '#542619');
    pxRoundRect(ctx, sx + 18, floorY - 34, (sw - 36) / 2 - 2, 18, 3, '#6d3422');
    pxRoundRect(ctx, sx + 18 + (sw - 36) / 2 + 2, floorY - 34, (sw - 36) / 2 - 2, 18, 3, '#683020');
    px(ctx, sx + 14, floorY - 18, sw - 28, 10, '#3a1a11'); // front apron
    px(ctx, sx + 18, floorY - 8, 8, 8, '#1c1008'); // wood legs
    px(ctx, sx + sw - 26, floorY - 8, 8, 8, '#1c1008');
  } else if (kind === 'lockers') {
    // Double Industrial Steel Lockers with Louver Vents & Boxes on Top
    const lw = 74;
    const lh = 152;
    const top = floorY - lh;
    px(ctx, fx, top, lw, lh, '#2b323b');
    for (let i = 0; i < 2; i++) {
      const dx = fx + 4 + i * 34;
      px(ctx, dx, top + 5, 31, lh - 10, '#3f4854');
      px(ctx, dx + 2, top + 7, 27, 3, '#5c6776');
      // Louver air vents at top & bottom
      for (let vy = 0; vy < 4; vy++) {
        px(ctx, dx + 6, top + 16 + vy * 5, 19, 2, '#181c22');
        px(ctx, dx + 6, top + lh - 34 + vy * 5, 19, 2, '#181c22');
      }
      // Handle & lock plate
      px(ctx, dx + 23, top + 66, 4, 14, '#11161c');
      px(ctx, dx + 24, top + 69, 2, 4, '#cbd5e1');
    }
    // Stacked crate & toolbox on top of lockers
    px(ctx, fx + 6, top - 22, 34, 22, '#6d4c2f');
    px(ctx, fx + 44, top - 14, 24, 14, '#7f1d1d');
  } else if (kind === 'sink') {
    // Gritty Tiled Washbasin Bay with Wall Mirror & Caged Sconce (ref image right!)
    const tw = 96;
    const th = 148;
    const top = floorY - th;
    for (let tx = 0; tx < tw; tx += 12) {
      for (let ty = 0; ty < th; ty += 12) {
        const alt = ((tx + ty) / 12) % 2 === 0;
        px(ctx, fx + tx, top + ty, 11, 11, alt ? '#3a413a' : '#2d332d');
      }
    }
    // Mirror + caged wall light above
    px(ctx, fx + 24, top + 24, 46, 54, '#1e293b');
    px(ctx, fx + 28, top + 28, 38, 46, '#334155');
    pxLine(ctx, fx + 32, top + 34, fx + 54, top + 66, 3, 'rgba(203,213,225,0.22)');
    px(ctx, fx + 42, top + 10, 12, 10, '#f59e0b');
    // Ceramic basin & plumbing pipe
    px(ctx, fx + 22, floorY - 56, 52, 16, '#9ca3af');
    px(ctx, fx + 26, floorY - 56, 44, 5, '#d1d5db');
    px(ctx, fx + 44, floorY - 68, 8, 12, '#64748b'); // faucet
    px(ctx, fx + 44, floorY - 40, 8, 40, '#475569'); // drain pipe
    px(ctx, fx + 40, floorY - 26, 16, 8, '#334155'); // U-trap
  } else if (kind === 'training-dummy') {
    // Heavy Combat Training Dummy on Steel Stand (ref image!)
    px(ctx, fx + 8, floorY - 6, 42, 6, '#1e293b'); // floor cross base
    px(ctx, fx + 26, floorY - 56, 6, 50, '#475569'); // post
    pxRoundRect(ctx, fx + 13, floorY - 102, 32, 52, 8, '#6b3e26'); // padded torso
    px(ctx, fx + 15, floorY - 88, 28, 4, '#3a1f11');
    pxDisc(ctx, fx + 29, floorY - 114, 11, '#7c4a2e'); // head pad
  } else if (kind === 'workbench') {
    // Industrial Steel Workbench with Vise & Tool Pegboard
    px(ctx, fx, floorY - 120, 96, 58, '#1a2029');
    for (let tx = fx + 8; tx < fx + 84; tx += 14) {
      px(ctx, tx, floorY - 110, 4, 24, '#64748b');
    }
    px(ctx, fx - 4, floorY - 54, 104, 8, '#475569');
    px(ctx, fx + 4, floorY - 46, 8, 46, '#1e293b');
    px(ctx, fx + 84, floorY - 46, 8, 46, '#1e293b');
    px(ctx, fx + 14, floorY - 68, 24, 14, '#7f1d1d'); // toolbox
  } else if (kind === 'bio-desk') {
    // Laboratory Desk + Glowing Terminal Monitor & Vials
    px(ctx, fx + 10, floorY - 48, 86, 8, '#334155');
    px(ctx, fx + 14, floorY - 40, 8, 40, '#1e293b');
    px(ctx, fx + 84, floorY - 40, 8, 40, '#1e293b');
    px(ctx, fx + 22, floorY - 80, 34, 30, '#0f172a');
    px(ctx, fx + 26, floorY - 76, 26, 20, '#064e3b');
    const scan = Math.sin(time * 5) > 0 ? '#34d399' : '#10b981';
    px(ctx, fx + 29, floorY - 70, 18, 3, scan);
    px(ctx, fx + 64, floorY - 68, 8, 20, '#22d3ee');
    px(ctx, fx + 75, floorY - 64, 8, 16, '#84cc16');
  } else if (kind === 'crates') {
    px(ctx, fx + 4, floorY - 44, 44, 44, '#542e14');
    px(ctx, fx + 8, floorY - 40, 36, 36, '#754320');
    pxLine(ctx, fx + 8, floorY - 40, fx + 44, floorY - 4, 4, '#3e210d');
    px(ctx, fx + 52, floorY - 34, 34, 34, '#3f220e');
    px(ctx, fx + 56, floorY - 30, 26, 26, '#5c3317');
  }
}

export function drawBuildingShellHD(
  ctx: CanvasRenderingContext2D,
  b: BuildingShellDef,
  groundY: number,
  time: number,
  reservedLeftWorldPx = 0,
  interiorOpen = true
): void {
  ctx.save();
  ctx.translate(b.x, groundY - b.h);
  ctx.scale(0.25, 0.25); // 4x Ultra-Pixel space

  const W = b.w * 4;
  const H = b.h * 4;
  const seed = Math.abs(Math.floor(b.x)) % 97;
  const isClean = b.kind === 'tower-suite' || b.kind === 'clinic-wing';
  const brickTint =
    b.kind === 'metro-station'
      ? '#212b30'
      : b.kind === 'tower-suite'
      ? '#261e38'
      : '#331c18';
  const plasterCol =
    b.kind === 'clinic-wing'
      ? '#3a4a46'
      : b.kind === 'tower-suite'
      ? '#352b48'
      : '#3f443d';

  // Exterior Roof Cornice & Structural Side Masonry Pillars
  px(ctx, -10, -24, W + 20, 24, '#181c24');
  px(ctx, -14, -30, W + 28, 10, '#2a3240');
  // Exterior rooftop drainage pipe & rooftop AC/vent box
  px(ctx, 26, -64, 52, 34, '#1f2630');
  px(ctx, 32, -58, 40, 22, '#11161d');

  // Interior Back Wall: Worn Brick + Cracked Peeling Plaster Patches!
  drawWornBrickAndPlasterWall(ctx, 12, 0, W - 24, H, seed, brickTint, plasterCol);

  // Lower Wooden Wainscoting & Floor Baseboard
  px(ctx, 12, H - 64, W - 24, 64, isClean ? '#1f2937' : '#26170e');
  px(ctx, 12, H - 66, W - 24, 5, isClean ? '#475569' : '#4e311d');
  px(ctx, 12, H - 10, W - 24, 10, '#0f0c0a');

  // Vertical Industrial Pipes running along interior corners
  px(ctx, 26, 20, 8, H - 20, '#334155');
  px(ctx, 28, 20, 3, H - 20, '#64748b');
  px(ctx, W - 40, 20, 10, H - 20, '#293240');
  px(ctx, W - 44, 140, 18, 8, '#991b1b'); // shutoff valve

  // Exposed Steel Ceiling Truss Bay!
  drawSteelTrussSpan(ctx, 12, 0, W - 24, 42);

  // Second Floor Truss Divider & Floor Slab (for multi-story enterable buildings)
  const firstFloorY = b.hasSecondFloor ? Math.round(H * 0.56) : H;
  if (b.hasSecondFloor) {
    drawSteelTrussSpan(ctx, 12, firstFloorY - 22, W - 24, 24);
    px(ctx, 12, firstFloorY - 26, W - 24, 6, '#5c3c24');
  }

  // Interior Furnishings arranged cleanly along the open lobby (skipping any corner Save Room footprint!)
  const propsList = b.furnishings ?? ['bookshelf', 'sofa-window', 'lockers'];
  const usableStart = reservedLeftWorldPx > 0 ? reservedLeftWorldPx * 4 + 28 : 96;
  const usableEnd = W - 120;
  const usableW = Math.max(160, usableEnd - usableStart);
  const stepX = usableW / Math.max(1, propsList.length);
  propsList.forEach((pKind, idx) => {
    const pxPos = Math.round(usableStart + idx * stepX);
    if (pxPos < W - 90) {
      drawFurnishingPropHD(ctx, pKind, pxPos, H, time);
    }
  });

  // Warm Conical Pendant Lamps casting focused pools of light over dark upper corners!
  const lampCount = Math.max(1, Math.floor(W / 440));
  for (let li = 0; li < lampCount; li++) {
    const lx = Math.round(((li + 0.5) / lampCount) * (W - 160) + 80);
    const sway = Math.sin(time * 1.4 + li * 2.1) * 3;
    drawIndustrialLampCone(ctx, lx, 38, H, 140, b.kind === 'clinic-wing' ? '110, 231, 183' : '251, 191, 36', sway);
  }

  // Side Exterior Brick Framing Walls with Open Enterable Doorway Archways!
  // Left wall (doorway arch at bottom 156px so player walks seamlessly inside!)
  px(ctx, 0, 0, 16, H - 156, '#1e2430');
  px(ctx, 0, H - 160, 16, 8, '#334155');
  // Right wall (doorway arch at bottom 156px)
  px(ctx, W - 16, 0, 16, H - 156, '#1e2430');
  px(ctx, W - 16, H - 160, 16, 8, '#334155');

  // Atmospheric Dark Vignette inside upper truss corners
  const topShade = ctx.createLinearGradient(0, 0, 0, 96);
  topShade.addColorStop(0, 'rgba(0,0,0,0.68)');
  topShade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(12, 0, W - 24, 96);

  // Exterior Architectural Facade Veil when outside & doors are closed (fades open seamlessly when entered!)
  if (!interiorOpen) {
    drawWornBrickAndPlasterWall(ctx, 10, 0, W - 20, H - 4, seed + 7, brickTint, '#202630');
    px(ctx, 10, 0, W - 20, H - 4, 'rgba(8, 12, 22, 0.42)');
    // Warm Glowing Exterior Upper & Ground Brick Windows
    const winStep = Math.max(120, Math.floor((W - 80) / Math.max(2, Math.floor(W / 180))));
    for (let wx = 66; wx < W - 96; wx += winStep) {
      const lit = ((wx + seed) % 3) !== 0;
      const wGlow = b.kind === 'clinic-wing' ? '#34d399' : '#f59e0b';
      // Second floor window
      if (b.hasSecondFloor) {
        px(ctx, wx - 4, 52, 64, 86, '#141923');
        px(ctx, wx, 56, 56, 78, lit ? '#452708' : '#090d16');
        if (lit) {
          px(ctx, wx + 4, 60, 48, 70, wGlow);
          px(ctx, wx + 4, 60, 48, 70, 'rgba(15, 23, 42, 0.35)');
        }
        px(ctx, wx + 26, 56, 4, 78, '#1e293b');
        px(ctx, wx, 92, 56, 4, '#1e293b');
      }
      // Ground floor frosted showcase window
      px(ctx, wx - 4, H - 154, 68, 86, '#141923');
      px(ctx, wx, H - 150, 60, 78, '#0b1220');
      if (lit) {
        px(ctx, wx + 4, H - 146, 52, 70, 'rgba(245, 158, 11, 0.28)');
      }
      px(ctx, wx + 28, H - 150, 4, 78, '#334155');
    }
    // Stone lintel belt course between floors
    px(ctx, 4, Math.round(H * 0.48), W - 8, 12, '#2a3240');
    px(ctx, 4, Math.round(H * 0.48), W - 8, 3, '#475569');
  }

  // Exterior Weathered Building Sign mounted cleanly on raised steel rooftop stanchions
  if (b.signText) {
    const sw = Math.max(160, b.signText.length * 19 + 44);
    px(ctx, W / 2 - sw / 2 + 18, -48, 8, 48, '#334155');
    px(ctx, W / 2 + sw / 2 - 26, -48, 8, 48, '#334155');
    px(ctx, W / 2 - sw / 2, -84, sw, 38, '#080b10');
    ctx.strokeStyle = b.kind === 'hotel-lobby' ? '#f59e0b' : b.kind === 'clinic-wing' ? '#34d399' : '#94a3b8';
    ctx.lineWidth = 3;
    ctx.strokeRect(W / 2 - sw / 2 + 2, -82, sw - 4, 34);
    ctx.fillStyle = b.kind === 'hotel-lobby' ? '#fde047' : '#e2e8f0';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(b.signText, W / 2, -57);
  }

  ctx.restore();
}

export function drawBuildingDoorHD(
  ctx: CanvasRenderingContext2D,
  door: DoorDef,
  time = 0
): void {
  ctx.save();
  ctx.translate(door.x, door.y);
  ctx.scale(0.25, 0.25);

  const W = door.w * 4;
  const H = door.h * 4;
  const pulse = 0.65 + Math.sin(time * 4.2) * 0.3;

  // Heavy Architectural Door Frame + Transom Light
  px(ctx, -6, -H - 12, W + 12, 12, '#334155');
  px(ctx, -4, -H, 6, H, '#1e293b');
  px(ctx, W - 2, -H, 6, H, '#1e293b');

  if (door.isOpen) {
    // Open Archway with Warm Interior Glow + Swung Door Panel
    const g = ctx.createLinearGradient(0, -H, 0, 0);
    g.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
    g.addColorStop(1, 'rgba(251, 191, 36, 0.04)');
    ctx.fillStyle = g;
    ctx.fillRect(2, -H + 4, W - 4, H - 4);
    const swingX = door.side === 'left' ? 4 : W - 18;
    px(ctx, swingX, -H + 4, 14, H - 4, '#5c3317');
    px(ctx, swingX + 2, -H + 8, 10, 48, '#38bdf8');
    px(ctx, swingX + 2, -H + 8, 10, 48, 'rgba(15, 23, 42, 0.55)');
    // Status LED (green open)
    pxDisc(ctx, W / 2, -H - 6, 4, '#34d399');
  } else {
    // Closed Heavy Wood & Steel Door with Glass Window Pane & Brass Handle
    px(ctx, 2, -H + 2, W - 4, H - 2, '#0f172a');
    px(ctx, 5, -H + 5, W - 10, H - 6, door.locked ? '#3f1c1c' : '#4a2610');
    px(ctx, 9, -H + 10, W - 18, H - 14, door.locked ? '#582020' : '#6b3818');
    // Upper frosted safety glass window
    px(ctx, 13, -H + 18, W - 26, 42, '#0b1929');
    px(ctx, 16, -H + 21, W - 32, 36, door.locked ? 'rgba(239,68,68,0.28)' : 'rgba(251,191,36,0.34)');
    px(ctx, 16, -H + 37, W - 32, 3, '#1e293b');
    // Brass door handle & keypad lock indicator
    const hx = door.side === 'left' ? W - 18 : 10;
    px(ctx, hx, -H * 0.48, 8, 12, '#090d16');
    px(ctx, hx + 1, -H * 0.45, 10, 4, '#eab308');
    // Glowing keypad LED above door
    pxDisc(ctx, W / 2, -H - 6, 4.5, door.locked ? '#ef4444' : `rgba(52, 211, 153, ${pulse})`);
  }

  ctx.restore();
}

export function drawSearchableContainerHD(
  ctx: CanvasRenderingContext2D,
  cont: SearchableContainer,
  time = 0
): void {
  ctx.save();
  ctx.translate(cont.x, cont.y);
  ctx.scale(0.25, 0.25);

  const W = cont.w * 4;
  const H = cont.h * 4;
  const glint = 0.45 + Math.sin(time * 4.5 + cont.x) * 0.35;

  pxRoundRect(ctx, -4, -6, W + 8, 8, 3, 'rgba(0,0,0,0.45)');

  if (cont.kind === 'medbox') {
    px(ctx, 2, -H, W - 4, H, '#0f172a');
    px(ctx, 6, -H + 4, W - 12, H - 8, cont.searched ? '#334155' : '#e2e8f0');
    px(ctx, W / 2 - 5, -H + 12, 10, 26, cont.searched ? '#64748b' : '#dc2626');
    px(ctx, W / 2 - 13, -H + 20, 26, 10, cont.searched ? '#64748b' : '#dc2626');
  } else if (cont.kind === 'cabinet') {
    px(ctx, 2, -H, W - 4, H, '#0f172a');
    px(ctx, 6, -H + 4, W - 12, H - 8, '#334155');
    for (let dy = 0; dy < 3; dy++) {
      const y0 = -H + 8 + dy * Math.floor((H - 16) / 3);
      const dh = Math.floor((H - 22) / 3);
      const openOff = cont.searched && dy === 1 ? 10 : 0;
      px(ctx, 10 + openOff, y0, W - 20, dh, cont.searched ? '#1e293b' : '#475569');
      px(ctx, W / 2 - 8 + openOff, y0 + dh / 2 - 2, 16, 4, '#cbd5e1');
    }
  } else if (cont.kind === 'supply-crate') {
    px(ctx, 2, -H, W - 4, H, '#1e293b');
    px(ctx, 6, -H + 4, W - 12, H - 8, cont.searched ? '#292524' : '#365314');
    px(ctx, 4, -H + 2, W - 8, 10, cont.searched ? '#44403c' : '#4d7c0f');
    px(ctx, 12, -H + 18, W - 24, 6, cont.searched ? '#57534e' : '#facc15');
  } else {
    // Steel locker
    px(ctx, 2, -H, W - 4, H, '#090d16');
    px(ctx, 6, -H + 4, W - 12, H - 8, cont.searched ? '#1e293b' : '#334155');
    for (let vy = 0; vy < 3; vy++) {
      px(ctx, 14, -H + 14 + vy * 7, W - 28, 3, '#0f172a');
    }
    px(ctx, W - 18, -H / 2 - 8, 5, 16, '#eab308');
  }

  if (!cont.searched) {
    // Subtle cyan/amber search shimmer dot
    pxDisc(ctx, W / 2, -H - 8, 4, `rgba(56, 189, 248, ${glint})`);
  }

  ctx.restore();
}

export function drawStaircaseHD(ctx: CanvasRenderingContext2D, st: StaircaseDef): void {
  ctx.save();
  ctx.scale(0.25, 0.25); // Draw crisp 4x steps!
  const x1 = st.x1 * 4;
  const y1 = st.y1 * 4;
  const x2 = st.x2 * 4;
  const y2 = st.y2 * 4;

  const dx = x2 - x1;
  const dy = y2 - y1; // typically negative (going upward)
  const dir = dx >= 0 ? 1 : -1;
  const totalRise = Math.abs(dy);
  const steps = Math.max(6, Math.round(totalRise / 18));

  const railColor =
    st.style === 'wood' ? '#6b3e1e' : st.style === 'marble' ? '#eab308' : '#64748b';
  const treadTop =
    st.style === 'wood' ? '#8c5327' : st.style === 'marble' ? '#e2e8f0' : '#94a3b8';
  const riserDark =
    st.style === 'wood' ? '#3a1e0c' : st.style === 'marble' ? '#4c1d95' : '#1e293b';

  // Diagonal structural stringer beam underneath stairs
  pxLine(ctx, x1, y1 + 6, x2, y2 + 12, 12, '#0f172a');
  pxLine(ctx, x1, y1 + 4, x2, y2 + 8, 8, riserDark);

  // Individual 3D Steps (tread + vertical riser + nose lip)
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps;
    const t1 = (i + 1) / steps;
    const sx0 = x1 + dx * t0;
    const sx1 = x1 + dx * t1;
    const syStep = y1 + dy * t1;
    const stepW = Math.abs(sx1 - sx0) + 4;
    const leftX = dir > 0 ? sx0 : sx1;
    const prevY = y1 + dy * t0;
    const riseH = Math.max(4, Math.abs(prevY - syStep));

    px(ctx, leftX, syStep, stepW, riseH + 4, riserDark);
    px(ctx, leftX - dir * 2, syStep, stepW + 3, 6, treadTop);
    px(ctx, leftX, syStep + 6, stepW, 2, 'rgba(0,0,0,0.45)');
  }

  // Balusters & Diagonal Handrail
  for (let i = 0; i <= steps; i += 2) {
    const t = i / steps;
    const bx = x1 + dx * t;
    const by = y1 + dy * t;
    px(ctx, bx - 2, by - 46, 4, 46, '#334155');
  }
  pxLine(ctx, x1, y1 - 46, x2, y2 - 46, 6, railColor);
  pxLine(ctx, x1, y1 - 47, x2, y2 - 47, 2, 'rgba(255,255,255,0.28)');

  ctx.restore();
}

export function drawPlatformWithSupportHD(
  ctx: CanvasRenderingContext2D,
  plat: Platform,
  groundY: number
): void {
  ctx.save();
  ctx.scale(0.25, 0.25);

  const px0 = plat.x * 4;
  const py0 = plat.y * 4;
  const pw = plat.w * 4;
  const ph = plat.h * 4;
  const gY = groundY * 4;
  const underH = Math.max(0, gY - (py0 + ph));
  const kind = plat.supportKind ?? (plat.style === 'brick' ? 'balcony' : 'scaffold');

  if (kind === 'container' && underH > 8) {
    // Full-Height Corrugated Steel Shipping Container resting firmly on groundY!
    const boxColor = plat.style === 'brick' ? '#7f1d1d' : '#1e3a5f';
    const boxShade = plat.style === 'brick' ? '#450a0a' : '#0f1f36';
    px(ctx, px0 + 4, py0 + ph, pw - 8, underH, boxColor);
    for (let cx = px0 + 18; cx < px0 + pw - 20; cx += 22) {
      px(ctx, cx, py0 + ph + 8, 8, underH - 16, boxShade);
      px(ctx, cx + 8, py0 + ph + 8, 3, underH - 16, 'rgba(255,255,255,0.08)');
    }
    px(ctx, px0 + 4, py0 + ph, pw - 8, 10, '#0f172a');
    px(ctx, px0 + 4, gY - 12, pw - 8, 12, '#090d14');
    // Cargo lock bars on right door
    px(ctx, px0 + pw - 36, py0 + ph + 16, 4, underH - 28, '#94a3b8');
    px(ctx, px0 + pw - 22, py0 + ph + 16, 4, underH - 28, '#94a3b8');
  } else if (kind === 'balcony') {
    // Heavy Angled Masonry/Iron Corbel Brackets anchoring Balcony to back facade
    for (let bx = px0 + 28; bx < px0 + pw - 24; bx += 96) {
      px(ctx, bx - 4, py0 + ph, 10, 44, '#1e293b');
      pxLine(ctx, bx, py0 + ph + 38, bx + 26, py0 + ph, 6, '#334155');
    }
    // Wrought-iron balcony safety railing on top edge
    px(ctx, px0, py0 - 38, pw, 4, '#334155');
    for (let rx = px0 + 6; rx < px0 + pw - 4; rx += 20) {
      px(ctx, rx, py0 - 36, 3, 36, '#1e293b');
    }
  } else if (kind === 'catwalk' && underH > 8) {
    // Truss Girder Deck + Steel Support Columns to groundY
    px(ctx, px0, py0 + ph, pw, 22, '#0f172a');
    for (let tx = px0 + 8; tx < px0 + pw - 24; tx += 44) {
      pxLine(ctx, tx, py0 + ph, tx + 36, py0 + ph + 20, 4, '#334155');
      pxLine(ctx, tx + 36, py0 + ph, tx, py0 + ph + 20, 4, '#334155');
    }
    px(ctx, px0 + 12, py0 + ph, 12, underH, '#1e293b');
    px(ctx, px0 + pw - 24, py0 + ph, 12, underH, '#1e293b');
    px(ctx, px0, py0 - 34, pw, 4, '#64748b');
    for (let rx = px0 + 10; rx < px0 + pw - 6; rx += 32) {
      px(ctx, rx, py0 - 34, 4, 34, '#334155');
    }
  } else if (kind === 'scaffold' && underH > 8) {
    // Grounded Tubular Steel Construction Scaffold with Cross-Braces!
    const colPositions = [px0 + 10, ...(pw > 240 ? [px0 + pw / 2] : []), px0 + pw - 18];
    for (const cx of colPositions) {
      px(ctx, cx, py0 + ph, 8, underH, '#334155');
      px(ctx, cx + 2, py0 + ph, 2, underH, '#64748b');
      px(ctx, cx - 4, gY - 6, 16, 6, '#0f172a');
    }
    // Diagonal X-bracing under platform
    for (let i = 0; i < colPositions.length - 1; i++) {
      const cA = colPositions[i] + 4;
      const cB = colPositions[i + 1] + 4;
      const spanH = Math.min(underH - 8, 120);
      pxLine(ctx, cA, py0 + ph + 6, cB, py0 + ph + spanH, 3, '#1e293b');
      pxLine(ctx, cB, py0 + ph + 6, cA, py0 + ph + spanH, 3, '#1e293b');
    }
    // Top scaffold guardrail
    px(ctx, px0, py0 - 32, pw, 3, '#475569');
    for (let rx = px0 + 10; rx < px0 + pw - 8; rx += 40) {
      px(ctx, rx, py0 - 32, 3, 32, '#334155');
    }
  } else if (kind === 'interior-floor') {
    // Exposed wooden/steel joists under an upper interior floor + protective banister
    for (let jx = px0 + 16; jx < px0 + pw - 16; jx += 48) {
      px(ctx, jx, py0 + ph, 10, 12, '#3a2211');
    }
    px(ctx, px0, py0 - 32, pw, 4, '#5c3a21');
    for (let rx = px0 + 8; rx < px0 + pw - 8; rx += 24) {
      px(ctx, rx, py0 - 30, 3, 30, '#3a2211');
    }
  }

  // Platform Walkable Deck Top Slab
  const topMain =
    plat.style === 'marble'
      ? '#4c1d95'
      : plat.style === 'brick'
      ? '#5c2614'
      : plat.style === 'concrete'
      ? '#334155'
      : '#283344';
  const topHighlight =
    plat.style === 'marble'
      ? '#eab308'
      : plat.style === 'brick'
      ? '#9a4c2e'
      : '#94a3b8';

  px(ctx, px0, py0, pw, ph, topMain);
  px(ctx, px0, py0, pw, 6, topHighlight);
  px(ctx, px0, py0 + ph - 5, pw, 5, '#090d14');
  for (let bx = px0 + 20; bx < px0 + pw - 20; bx += 56) {
    px(ctx, bx, py0 + 6, 4, ph - 11, '#0f172a');
    px(ctx, bx + 12, py0 + 10, 3, 3, '#cbd5e1');
  }

  ctx.restore();
}

export function getCrateSpriteHD(): HTMLCanvasElement {
  return cached('obj-crate-4x', 96, 96, (ctx) => {
    px(ctx, 2, 2, 92, 92, '#3a1f0c');
    px(ctx, 6, 6, 84, 84, '#6d3e1c');
    for (let y = 18; y < 86; y += 16) {
      px(ctx, 8, y, 80, 3, '#4a2912');
      px(ctx, 8, y + 3, 80, 1, '#854d24');
    }
    // Diagonal planks + outer border frame + iron corner brackets
    px(ctx, 6, 6, 84, 8, '#8c5327');
    px(ctx, 6, 82, 84, 8, '#4a2912');
    px(ctx, 6, 6, 8, 84, '#8c5327');
    px(ctx, 82, 6, 8, 84, '#4a2912');
    pxLine(ctx, 14, 14, 78, 78, 6, '#9a5e2f');
    pxLine(ctx, 78, 14, 14, 78, 6, '#78461f');
    for (const [rx, ry] of [[8, 8], [82, 8], [8, 82], [82, 82]]) {
      px(ctx, rx, ry, 6, 6, '#475569');
      px(ctx, rx + 2, ry + 2, 2, 2, '#cbd5e1');
    }
  });
}

export function getBarrelSpriteHD(): HTMLCanvasElement {
  return cached('obj-barrel-4x', 72, 104, (ctx) => {
    px(ctx, 8, 96, 56, 6, 'rgba(0,0,0,0.45)');
    px(ctx, 8, 8, 56, 90, '#7f1d1d');
    px(ctx, 12, 8, 36, 90, '#b91c1c');
    px(ctx, 18, 8, 14, 90, '#dc2626');
    px(ctx, 22, 8, 6, 90, '#ef4444');
    // Top rim & bungs
    px(ctx, 6, 4, 60, 8, '#fca5a5');
    px(ctx, 8, 8, 56, 4, '#450a0a');
    px(ctx, 18, 2, 6, 4, '#cbd5e1');
    px(ctx, 48, 2, 6, 4, '#cbd5e1');
    // Reinforced steel ribs
    px(ctx, 6, 30, 60, 6, '#334155');
    px(ctx, 8, 30, 32, 3, '#94a3b8');
    px(ctx, 6, 68, 60, 6, '#334155');
    px(ctx, 8, 68, 32, 3, '#94a3b8');
    // Crisp Yellow-Black Flame Hazard Diamond
    px(ctx, 24, 40, 24, 22, '#facc15');
    px(ctx, 26, 42, 20, 18, '#090b10');
    px(ctx, 32, 44, 8, 14, '#f97316');
    px(ctx, 34, 48, 4, 8, '#fef08a');
  });
}

export function getPickupSpriteHD(kind: PickupItem['kind']): HTMLCanvasElement {
  // 4x crisp 64x64 pickup sprites
  return cached(`pickup-4x-${kind}`, 64, 64, (ctx) => {
    px(ctx, 10, 54, 44, 6, 'rgba(0,0,0,0.45)');

    if (kind === 'medkit') {
      px(ctx, 6, 16, 52, 38, '#1e293b');
      px(ctx, 8, 18, 48, 34, '#f8fafc');
      px(ctx, 8, 18, 48, 4, '#ffffff');
      px(ctx, 22, 8, 20, 10, '#64748b');
      px(ctx, 26, 12, 12, 6, '#0f172a');
      px(ctx, 28, 24, 8, 22, '#dc2626');
      px(ctx, 21, 31, 22, 8, '#dc2626');
      px(ctx, 12, 20, 4, 4, '#94a3b8');
      px(ctx, 48, 20, 4, 4, '#94a3b8');
    } else if (kind === 'cash-stash') {
      px(ctx, 6, 18, 52, 34, '#064e3b');
      px(ctx, 10, 22, 44, 26, '#10b981');
      px(ctx, 14, 26, 36, 18, '#34d399');
      px(ctx, 26, 18, 12, 34, '#fef08a');
      px(ctx, 28, 28, 8, 14, '#065f46');
    } else if (kind === ('clue' as PickupItem['kind'])) {
      px(ctx, 10, 8, 44, 48, '#b45309');
      px(ctx, 14, 12, 36, 40, '#fef3c7');
      px(ctx, 18, 16, 28, 4, '#dc2626');
      for (let ly = 24; ly <= 42; ly += 6) {
        px(ctx, 18, ly, 26, 2, '#334155');
      }
      px(ctx, 36, 36, 10, 12, '#0284c7');
    } else if (kind.startsWith('unlock-')) {
      px(ctx, 4, 14, 56, 36, '#090d16');
      px(ctx, 8, 18, 48, 28, '#1e293b');
      px(ctx, 22, 8, 20, 8, '#475569');
      px(ctx, 10, 18, 44, 3, '#38bdf8');
      if (kind === 'unlock-shotgun') {
        px(ctx, 8, 26, 48, 6, '#cbd5e1');
        px(ctx, 22, 32, 16, 4, '#78350f');
        px(ctx, 8, 30, 12, 8, '#92400e');
      } else if (kind === 'unlock-smg') {
        px(ctx, 8, 24, 46, 6, '#64748b');
        px(ctx, 26, 30, 12, 12, '#0f172a');
        px(ctx, 6, 26, 12, 8, '#92400e');
      } else if (kind === 'unlock-magnum') {
        px(ctx, 14, 22, 38, 7, '#f1f5f9');
        px(ctx, 22, 29, 10, 8, '#94a3b8');
        px(ctx, 14, 29, 8, 11, '#78350f');
      } else {
        px(ctx, 10, 24, 44, 6, '#64748b');
        px(ctx, 34, 23, 20, 7, '#334155');
        px(ctx, 14, 30, 8, 10, '#0f172a');
      }
    } else if (kind === 'ammo-silenced') {
      px(ctx, 8, 20, 48, 32, '#0f172a');
      px(ctx, 12, 24, 40, 24, '#1e293b');
      px(ctx, 12, 24, 40, 5, '#22d3ee');
      for (let bx = 16; bx <= 42; bx += 8) {
        px(ctx, bx, 12, 5, 12, '#e2e8f0');
        px(ctx, bx, 9, 5, 4, '#22d3ee');
      }
      px(ctx, 16, 36, 32, 4, '#67e8f9');
    } else if (kind === 'ammo-magnum') {
      px(ctx, 6, 18, 52, 36, '#450a0a');
      px(ctx, 10, 22, 44, 28, '#7f1d1d');
      px(ctx, 10, 22, 44, 5, '#f87171');
      for (let bx = 14; bx <= 42; bx += 9) {
        px(ctx, bx, 8, 6, 15, '#fde047');
        px(ctx, bx, 6, 6, 4, '#ef4444');
      }
      px(ctx, 14, 35, 36, 4, '#fca5a5');
    } else if (kind === 'ammo-smg') {
      px(ctx, 6, 20, 52, 34, '#1e293b');
      px(ctx, 10, 24, 44, 26, '#3f3f46');
      px(ctx, 10, 24, 44, 5, '#f59e0b');
      for (let bx = 14; bx <= 44; bx += 6) {
        px(ctx, bx, 12, 4, 12, '#fbbf24');
        px(ctx, bx, 10, 4, 3, '#d97706');
      }
      px(ctx, 14, 36, 36, 4, '#fde047');
    } else if (kind === 'ammo-shotgun') {
      px(ctx, 6, 22, 52, 32, '#451a03');
      px(ctx, 10, 26, 44, 24, '#78350f');
      px(ctx, 10, 26, 44, 5, '#fb923c');
      for (let bx = 14; bx <= 42; bx += 9) {
        px(ctx, bx, 12, 6, 14, '#dc2626');
        px(ctx, bx, 20, 6, 6, '#facc15');
      }
      px(ctx, 14, 36, 36, 4, '#fdba74');
    } else {
      px(ctx, 6, 18, 52, 36, '#3f3f46');
      px(ctx, 10, 22, 44, 28, '#713f12');
      px(ctx, 10, 22, 44, 5, '#ca8a04');
      for (let bx = 14; bx <= 42; bx += 8) {
        px(ctx, bx, 12, 5, 11, '#facc15');
        px(ctx, bx, 10, 5, 3, '#fb923c');
      }
      px(ctx, 14, 34, 36, 4, '#fef08a');
    }
  });
}

// ============================================================================
// 4x ULTRA-PIXEL RESIDENT EVIL SAVE ROOM & BLACK-MARKET SHOP (scale 0.25)
// ============================================================================

export function drawSaveRoomKeeperHD(
  ctx: CanvasRenderingContext2D,
  keeperId: SaveRoomKeeperId,
  kx: number,
  floorY: number,
  time: number
): void {
  const breathe = Math.sin(time * 2.4 + kx * 0.05) * 1.4;
  ctx.save();
  ctx.translate(kx, floorY);

  // Soft floor contact shadow
  pxRoundRect(ctx, -24, -5, 48, 7, 3, 'rgba(0,0,0,0.45)');

  const pal = getKeeperVisual(keeperId);
  const ty = -86 + breathe;

  withCrispOutline(ctx, 140, 215, (kCtx) => {
    // Standing / Relaxed Safe-Room Posture (~106px tall)
    // Legs & Boots
    pxLine(kCtx, -6, -42, -9, -6, 10, pal.pants);
    pxLine(kCtx, 6, -42, 8, -6, 10, pal.pants);
    pxRoundRect(kCtx, -15, -10, 14, 7, 2, '#171311');
    pxRoundRect(kCtx, 3, -10, 14, 7, 2, '#1c1917');
    px(kCtx, -15, -3, 15, 3, '#090b10');
    px(kCtx, 3, -3, 15, 3, '#090b10');

    // Torso / Coat / Lab Coat / Tactical Vest
    pxRoundRect(kCtx, -16, ty, 32, 46, 3, pal.coat);
    px(kCtx, -16, ty + 2, 7, 42, pal.coatShade);
    px(kCtx, -6, ty + 2, 12, 22, pal.shirt);
    px(kCtx, -2, ty + 4, 4, 16, pal.tieOrAccent);
    if (keeperId === 'tomas') {
      pxRoundRect(kCtx, -11, ty + 8, 22, 36, 2, '#78350f');
      px(kCtx, -9, ty + 20, 18, 3, '#451a03');
    } else if (keeperId === 'sarge' || keeperId === 'armorer') {
      pxRoundRect(kCtx, -13, ty + 6, 26, 26, 2, '#1f2937');
      for (let pxB = -10; pxB <= 6; pxB += 6) {
        px(kCtx, pxB, ty + 16, 4, 9, keeperId === 'armorer' ? '#dc2626' : '#365314');
      }
    } else if (keeperId === 'curtis' || keeperId === 'chen') {
      pxRoundRect(kCtx, 6, ty + 8, 6, 7, 1, '#fbbf24');
    }
    if (pal.stethoscope) {
      pxLine(kCtx, -8, ty + 2, -6, ty + 16, 2.5, '#334155');
      pxLine(kCtx, 8, ty + 2, 6, ty + 16, 2.5, '#334155');
      pxDisc(kCtx, 0, ty + 18, 3.5, '#94a3b8');
    }
    px(kCtx, -15, ty + 34, 30, 4, '#111827');

    // Head & Face
    const hy = ty - 26;
    px(kCtx, -5, ty - 4, 10, 6, pal.skinShade);
    pxRoundRect(kCtx, -10, hy, 20, 24, 5, pal.skin);
    px(kCtx, -10, hy + 2, 5, 19, pal.skinShade);
    px(kCtx, 3, hy + 4, 5, 6, pal.skinHighlight);
    px(kCtx, -11, hy - 2, 22, 7, pal.hair);
    if (keeperId === 'helena') {
      px(kCtx, -12, hy + 4, 5, 16, pal.hair);
      px(kCtx, 8, hy + 4, 4, 14, pal.hair);
    }
    px(kCtx, -5, hy + 9, 4, 3, '#f8fafc');
    px(kCtx, 3, hy + 9, 4, 3, '#f8fafc');
    px(kCtx, -3, hy + 9, 2, 3, pal.eye);
    px(kCtx, 5, hy + 9, 2, 3, pal.eye);
    if (pal.glasses) {
      kCtx.strokeStyle = '#cbd5e1';
      kCtx.lineWidth = 1.6;
      kCtx.strokeRect(-7, hy + 8, 7, 5);
      kCtx.strokeRect(2, hy + 8, 7, 5);
      px(kCtx, 0, hy + 10, 2, 1.5, '#cbd5e1');
    }
    if (pal.beard) {
      pxRoundRect(kCtx, -8, hy + 16, 16, 8, 2, pal.beard);
      px(kCtx, -3, hy + 17, 6, 2, pal.skinShade);
    } else {
      px(kCtx, -2, hy + 18, 6, 2, pal.skinShade);
    }

    // Distinct Headgear
    if (pal.hatKind === 'police' || pal.hatKind === 'captain') {
      px(kCtx, -13, hy - 1, 26, 4, '#090d14');
      pxRoundRect(kCtx, -12, hy - 10, 24, 9, 2, pal.hatColor);
      px(kCtx, -12, hy - 3, 24, 3, pal.hatTrim);
      pxDisc(kCtx, 0, hy - 7, 2.5, '#fbbf24');
    } else if (pal.hatKind === 'hardhat') {
      pxDisc(kCtx, 0, hy, 12, pal.hatColor);
      px(kCtx, -14, hy - 1, 28, 3, pal.hatColor);
      pxRoundRect(kCtx, -3, hy - 9, 6, 5, 2, '#f8fafc');
    } else if (pal.hatKind === 'flatcap') {
      pxRoundRect(kCtx, -12, hy - 5, 24, 6, 2, pal.hatColor);
      px(kCtx, -4, hy - 1, 18, 3, pal.hatTrim);
    } else if (pal.hatKind === 'beret') {
      pxRoundRect(kCtx, -13, hy - 7, 24, 7, 3, pal.hatColor);
      px(kCtx, -10, hy - 2, 20, 2, '#090b10');
      px(kCtx, 3, hy - 5, 3, 3, pal.hatTrim);
    } else if (pal.hatKind === 'headband') {
      px(kCtx, -11, hy + 2, 22, 4, pal.hatColor);
      px(kCtx, -15, hy + 3, 5, 6, pal.hatColor);
    } else if (pal.hatKind === 'visor') {
      px(kCtx, -11, hy - 1, 24, 4, 'rgba(52, 211, 153, 0.85)');
      px(kCtx, -11, hy - 3, 22, 2, '#1e293b');
    }

    // Arms + Signature Prop in Hand!
    pxRoundRect(kCtx, -20, ty + 4, 8, 22, 2, pal.coatShade);
    pxRoundRect(kCtx, 12, ty + 4, 8, 20, 2, pal.coat);
    px(kCtx, 13, ty + 22, 6, 6, pal.skin);

    if (pal.prop === 'coffee') {
      px(kCtx, 14, ty + 18, 9, 10, '#f8fafc');
      px(kCtx, 16, ty + 20, 5, 3, '#78350f');
    } else if (pal.prop === 'wrench' || pal.prop === 'caliper') {
      pxLine(kCtx, 16, ty + 24, 24, ty + 8, 3.5, '#94a3b8');
      px(kCtx, 21, ty + 6, 7, 5, '#cbd5e1');
    } else if (pal.prop === 'clipboard') {
      pxRoundRect(kCtx, 10, ty + 14, 12, 16, 1, '#78350f');
      px(kCtx, 12, ty + 16, 8, 12, '#f8fafc');
      px(kCtx, 14, ty + 15, 4, 2, '#64748b');
    } else if (pal.prop === 'lantern') {
      px(kCtx, 15, ty + 22, 8, 12, '#fbbf24');
      px(kCtx, 14, ty + 20, 10, 3, '#451a03');
    } else if (pal.prop === 'tablet') {
      pxRoundRect(kCtx, 10, ty + 14, 13, 15, 2, '#0f172a');
      px(kCtx, 12, ty + 16, 9, 11, '#10b981');
    } else if (pal.prop === 'shotgun') {
      pxLine(kCtx, 10, ty + 26, 22, ty - 6, 4, '#64748b');
      pxLine(kCtx, 8, ty + 30, 13, ty + 20, 5, '#78350f');
    } else if (pal.prop === 'compass') {
      pxDisc(kCtx, 18, ty + 24, 5, '#fbbf24');
      pxDisc(kCtx, 18, ty + 24, 3, '#f8fafc');
    } else if (pal.prop === 'radio') {
      px(kCtx, 14, ty + 14, 8, 12, '#1e293b');
      px(kCtx, 20, ty + 4, 2, 10, '#94a3b8');
      px(kCtx, 16, ty + 16, 3, 3, Math.sin(time * 6) > 0 ? '#22c55e' : '#14532d');
    } else if (pal.prop === 'ammo-belt') {
      pxLine(kCtx, -12, ty + 4, 12, ty + 30, 5, '#b45309');
      for (let i = 0; i < 4; i++) {
        px(kCtx, -8 + i * 5, ty + 8 + i * 5, 3, 5, '#facc15');
      }
    }
  }, '#05080f', 2.0);

  // Atmospheric Light Glows kept clean OUTSIDE the dark outline pass
  if (pal.hatKind === 'hardhat') {
    const lGlow = 0.4 + Math.sin(time * 4) * 0.2;
    ctx.fillStyle = `rgba(254, 240, 138, ${lGlow})`;
    ctx.beginPath();
    ctx.moveTo(3, ty - 33);
    ctx.lineTo(36, ty - 42);
    ctx.lineTo(36, ty - 20);
    ctx.closePath();
    ctx.fill();
  }
  if (pal.prop === 'coffee') {
    const steamY = ty + 12 - ((time * 16) % 10);
    px(ctx, 17, steamY, 2, 4, 'rgba(226,232,240,0.5)');
  } else if (pal.prop === 'lantern') {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.beginPath();
    ctx.arc(19, ty + 28, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawSaveRoomHD(
  ctx: CanvasRenderingContext2D,
  sr: SaveRoomDef,
  groundY: number,
  time: number
): void {
  const rx = sr.x;
  const ry = groundY - sr.h;
  const pulse = 0.78 + Math.sin(time * 2.6) * 0.2;
  const integrated = Boolean(sr.hostBuildingTitleFa);
  const keeperId: SaveRoomKeeperId = sr.keeperId ?? 'curtis';

  ctx.save();
  ctx.translate(rx, ry);
  ctx.scale(0.25, 0.25); // 4x Ultra-Pixel coordinate grid
  const W = sr.w * 4;
  const H = sr.h * 4;

  // Room Theme Tint based on keeper role (clinic teal, metro amber, harbor navy, etc.)
  const wallOverlayMap: Partial<Record<SaveRoomKeeperId, string>> = {
    helena: 'rgba(13, 52, 54, 0.78)',
    'doc-reza': 'rgba(12, 46, 58, 0.78)',
    nadia: 'rgba(20, 32, 56, 0.76)',
    tomas: 'rgba(42, 24, 14, 0.76)',
    martha: 'rgba(40, 16, 52, 0.76)',
    sarge: 'rgba(22, 38, 22, 0.78)',
    skipper: 'rgba(14, 28, 48, 0.78)',
    armorer: 'rgba(48, 18, 18, 0.76)',
  };
  const wallTint = wallOverlayMap[keeperId] ?? 'rgba(14, 34, 27, 0.74)';

  if (!integrated) {
    drawWornBrickAndPlasterWall(ctx, 0, 0, W, H, 19, '#2b1a16', '#333b36');
    drawSteelTrussSpan(ctx, 0, 0, W, 28);
  } else {
    px(ctx, 8, 20, W - 16, H - 104, wallTint);
    px(ctx, 8, H - 86, W - 16, 86, '#23160d');
    px(ctx, 8, H - 88, W - 16, 5, '#5c3a21');
    const divX = sr.cornerSide === 'right' ? 0 : W - 14;
    px(ctx, divX, 0, 14, H - 156, '#1e293b');
    px(ctx, divX + 2, 0, 4, H - 156, '#475569');
    px(ctx, divX - 4, H - 160, 22, 10, '#334155');
  }

  // Unique Wall Props per Keeper/Station!
  if (keeperId === 'helena' || keeperId === 'doc-reza') {
    // Medical Serum Cabinet + Bio-Cross
    px(ctx, 24, 36, 94, 62, '#cbd5e1');
    px(ctx, 28, 40, 86, 54, '#0f172a');
    px(ctx, 36, 48, 12, 22, '#22d3ee');
    px(ctx, 54, 48, 12, 22, '#34d399');
    px(ctx, 72, 48, 12, 22, '#38bdf8');
    px(ctx, W - 108, 44, 72, 56, '#f8fafc');
    px(ctx, W - 78, 52, 12, 40, '#10b981');
    px(ctx, W - 92, 66, 40, 12, '#10b981');
  } else if (keeperId === 'nadia' || keeperId === 'omar') {
    // Metro Relay Panel & Radio Wave Oscilloscope
    px(ctx, 24, 38, 96, 54, '#0f172a');
    px(ctx, 30, 44, 48, 36, '#064e3b');
    const waveCol = Math.sin(time * 5) > 0 ? '#34d399' : '#22d3ee';
    pxLine(ctx, 34, 62, 46, 52, 2.5, waveCol);
    pxLine(ctx, 46, 52, 58, 70, 2.5, waveCol);
    pxLine(ctx, 58, 70, 74, 58, 2.5, waveCol);
    px(ctx, 84, 46, 12, 12, '#ef4444');
    px(ctx, 84, 64, 12, 12, '#f59e0b');
    px(ctx, W - 114, 44, 82, 58, '#1e293b');
    px(ctx, W - 106, 52, 66, 42, '#0f172a');
    pxLine(ctx, W - 98, 60, W - 52, 86, 3, '#38bdf8');
  } else if (keeperId === 'tomas' || keeperId === 'armorer' || keeperId === 'sarge') {
    // Gun Rack & Tactical Munitions Board
    px(ctx, 24, 44, 96, 50, '#141a24');
    px(ctx, 32, 56, 76, 8, '#94a3b8');
    px(ctx, 32, 64, 16, 10, '#78350f');
    px(ctx, 40, 78, 66, 8, '#475569');
    px(ctx, W - 114, 44, 82, 58, '#3f1c08');
    px(ctx, W - 108, 50, 70, 46, '#1e293b');
    px(ctx, W - 96, 62, 46, 10, '#facc15');
    px(ctx, W - 96, 78, 34, 8, '#dc2626');
  } else {
    // Medicine & First-Aid Wall Shelf + Detective Corkboard
    px(ctx, 26, 62, 92, 7, '#4e2f19');
    px(ctx, 36, 38, 14, 24, '#0ea5e9');
    px(ctx, 60, 42, 16, 20, '#22c55e');
    px(ctx, 86, 34, 22, 28, '#78350f');
    px(ctx, W - 114, 44, 82, 58, '#3f1c08');
    px(ctx, W - 108, 50, 70, 46, '#c8c3b8');
    px(ctx, W - 100, 56, 20, 16, '#b91c1c');
    px(ctx, W - 74, 64, 26, 4, '#334155');
    px(ctx, W - 100, 80, 46, 4, '#475569');
    px(ctx, W - 80, 56, 4, 4, '#f59e0b');
  }

  // Subtle Stenciled Emerald SAFE ROOM Plaque mounted on the interior beam
  px(ctx, W / 2 - 68, 10, 136, 30, '#04221d');
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.strokeRect(W / 2 - 68, 10, 136, 30);
  ctx.fillStyle = `rgba(110, 231, 183, ${pulse})`;
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('SAFE ROOM', W / 2, 32);

  // Brass-locked Wooden Supply Footlocker
  px(ctx, 26, H - 56, 72, 54, '#361c0b');
  px(ctx, 30, H - 52, 64, 46, '#5c3317');
  px(ctx, 26, H - 52, 72, 7, '#7c431e');
  px(ctx, 54, H - 42, 14, 10, '#eab308');
  px(ctx, 58, H - 39, 6, 5, '#0f172a');

  // Unique Keeper standing on guard next to the supply chest / desk!
  const twX = (sr.typewriterX - rx) * 4;
  drawSaveRoomKeeperHD(ctx, keeperId, Math.max(114, twX - 88), H, time);

  // Reception Desk, Green Banker's Lamp Cone & Typewriter centered on sr.typewriterX
  px(ctx, twX - 60, H - 108, 6, 46, '#92400e');
  px(ctx, twX - 74, H - 120, 32, 14, '#10b981');
  px(ctx, twX - 70, H - 116, 24, 7, '#34d399');
  ctx.save();
  const lampGrad = ctx.createRadialGradient(twX - 58, H - 104, 6, twX - 58, H - 80, 95);
  lampGrad.addColorStop(0, `rgba(253, 224, 71, ${0.22 * pulse})`);
  lampGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = lampGrad;
  ctx.beginPath();
  ctx.arc(twX - 58, H - 80, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Ornate Wooden Desk
  px(ctx, twX - 68, H - 62, 136, 9, '#6b3310');
  px(ctx, twX - 68, H - 64, 136, 3, '#8c4e24');
  px(ctx, twX - 60, H - 53, 10, 53, '#3b1806');
  px(ctx, twX + 50, H - 53, 10, 53, '#3b1806');
  px(ctx, twX - 50, H - 53, 100, 22, '#4d230b');
  px(ctx, twX - 9, H - 43, 18, 4, '#eab308');

  // Classic Resident Evil Typewriter
  px(ctx, twX - 17, H - 106, 34, 30, '#f1f5f9');
  px(ctx, twX - 11, H - 98, 18, 2, '#334155');
  px(ctx, twX - 11, H - 92, 22, 2, '#334155');
  px(ctx, twX - 11, H - 86, 13, 2, '#dc2626');
  px(ctx, twX - 28, H - 82, 56, 9, '#475569');
  px(ctx, twX - 34, H - 88, 7, 7, '#cbd5e1');
  px(ctx, twX - 26, H - 76, 52, 14, '#0f172a');
  px(ctx, twX - 22, H - 74, 44, 3, '#94a3b8');
  for (let kx = twX - 20; kx <= twX + 16; kx += 6) {
    px(ctx, kx, H - 69, 4, 3, '#e2e8f0');
  }

  ctx.restore();
}

function drawPegboardWeaponHD(ctx: CanvasRenderingContext2D, wid: WeaponId, x: number, y: number): void {
  if (wid === 'revolver') {
    px(ctx, x, y + 6, 8, 11, '#78350f');
    px(ctx, x + 5, y, 26, 7, '#cbd5e1');
    px(ctx, x + 10, y + 1, 7, 6, '#64748b');
  } else if (wid === 'silenced') {
    px(ctx, x, y + 5, 8, 11, '#0f172a');
    px(ctx, x + 2, y, 20, 6, '#94a3b8');
    px(ctx, x + 22, y + 1, 20, 5, '#1e293b');
    px(ctx, x + 14, y + 6, 10, 3, '#22d3ee');
  } else if (wid === 'magnum') {
    px(ctx, x, y + 6, 9, 12, '#92400e');
    px(ctx, x + 5, y - 1, 36, 7, '#f1f5f9');
    px(ctx, x + 12, y, 9, 7, '#94a3b8');
    px(ctx, x + 38, y - 3, 4, 2, '#ef4444');
  } else if (wid === 'smg') {
    px(ctx, x, y + 2, 14, 8, '#78350f');
    px(ctx, x + 14, y, 26, 7, '#334155');
    px(ctx, x + 26, y + 7, 12, 12, '#0f172a');
    px(ctx, x + 29, y + 10, 6, 6, '#f59e0b');
    px(ctx, x + 40, y + 1, 14, 4, '#64748b');
  } else if (wid === 'shotgun') {
    px(ctx, x, y + 2, 16, 8, '#78350f');
    px(ctx, x + 16, y, 42, 4, '#cbd5e1');
    px(ctx, x + 16, y + 4, 32, 3, '#475569');
    px(ctx, x + 24, y + 4, 14, 5, '#92400e');
    px(ctx, x + 18, y + 1, 9, 4, '#dc2626');
  }
}

export function drawShopStationHD(
  ctx: CanvasRenderingContext2D,
  shop: ShopStationDef,
  time: number
): void {
  const bx = shop.x;
  const by = shop.y;
  const sway = Math.sin(time * 1.9 + bx * 0.02) * 3.5;
  const kind: ShopVendorKind = shop.vendorKind ?? 'alley-broker';

  const vPal: Record<ShopVendorKind, {
    sign: string;
    signText: string;
    coat: string;
    shirt: string;
    tie: string;
    skin: string;
    hatKind: 'fedora' | 'welder' | 'beanie' | 'tophat' | 'bandana';
    hatCol: string;
    hatTrim: string;
    lampRgb: string;
  }> = {
    'alley-broker': {
      sign: '#d97706', signText: 'BLACK SHOP', coat: '#1e293b', shirt: '#cbd5e1', tie: '#991b1b',
      skin: '#e0ac84', hatKind: 'fedora', hatCol: '#0f172a', hatTrim: '#d97706', lampRgb: '251, 191, 36',
    },
    'metro-tech': {
      sign: '#22d3ee', signText: 'TUNNEL ARMS', coat: '#164e63', shirt: '#f97316', tie: '#0f172a',
      skin: '#d9a47e', hatKind: 'welder', hatCol: '#334155', hatTrim: '#22d3ee', lampRgb: '103, 232, 249',
    },
    'dock-smuggler': {
      sign: '#fb923c', signText: 'DOCK CACHE', coat: '#713f12', shirt: '#1e293b', tie: '#facc15',
      skin: '#c88c65', hatKind: 'beanie', hatCol: '#991b1b', hatTrim: '#fbbf24', lampRgb: '251, 146, 60',
    },
    'tower-dealer': {
      sign: '#eab308', signText: 'VIP ARMORY', coat: '#f8fafc', shirt: '#7f1d1d', tie: '#eab308',
      skin: '#e8bc96', hatKind: 'tophat', hatCol: '#1e1b4b', hatTrim: '#eab308', lampRgb: '253, 224, 71',
    },
    'harbor-gunsmith': {
      sign: '#f43f5e', signText: 'PORT FORGE', coat: '#3f3f46', shirt: '#b91c1c', tie: '#fbbf24',
      skin: '#c48964', hatKind: 'welder', hatCol: '#27272a', hatTrim: '#f43f5e', lampRgb: '251, 113, 133',
    },
    'arena-quartermaster': {
      sign: '#34d399', signText: 'ARENA GEAR', coat: '#14532d', shirt: '#e2e8f0', tie: '#16a34a',
      skin: '#d89c74', hatKind: 'bandana', hatCol: '#15803d', hatTrim: '#fde047', lampRgb: '110, 231, 183',
    },
  };
  const vp = vPal[kind];

  ctx.save();
  ctx.translate(bx, by);
  ctx.scale(0.25, 0.25);

  // Architectural Storefront Frame unique to each of the 6 Merchants!
  if (kind === 'alley-broker') {
    // BLACK SHOP: Brick corner kiosk + striped amber/charcoal canvas awning + warm neon glass!
    px(ctx, -142, -228, 284, 228, '#0b0f16');
    drawWornBrickAndPlasterWall(ctx, -132, -218, 264, 218, Math.abs(Math.floor(bx)), '#3b1c17', '#3a3e38');
    // Striped storefront fabric awning (inspired by reference SHOP!)
    for (let ax = -146; ax < 140; ax += 26) {
      const alt = Math.abs(Math.floor(ax / 26)) % 2 === 0;
      px(ctx, ax, -210, 26, 26, alt ? '#d97706' : '#1e293b');
      px(ctx, ax, -184, 26, 6, alt ? '#92400e' : '#0f172a');
    }
    px(ctx, -146, -214, 292, 6, '#78350f');
  } else if (kind === 'metro-tech') {
    // TUNNEL ARMS: Ceramic teal subway tile bay + steel cage gate + monitor
    px(ctx, -140, -228, 280, 228, '#081218');
    for (let tx = -130; tx < 130; tx += 20) {
      for (let ty = -218; ty < -70; ty += 12) {
        const alt = ((tx + ty) / 4) % 2 === 0;
        px(ctx, tx, ty, 19, 11, alt ? '#11303d' : '#0b222c');
      }
    }
    // Steel cage grille left & right
    for (let gx = -126; gx <= 126; gx += 18) {
      if (Math.abs(gx) > 64) {
        px(ctx, gx, -190, 3, 114, '#475569');
      }
    }
    px(ctx, -124, -196, 248, 8, '#0891b2');
  } else if (kind === 'dock-smuggler') {
    // DOCK CACHE: Corrugated rusty orange shipping container bay + chain crane + hazard chevrons
    px(ctx, -144, -230, 288, 230, '#0c0d10');
    px(ctx, -134, -220, 268, 220, '#431407');
    for (let cx = -126; cx < 126; cx += 18) {
      px(ctx, cx, -216, 8, 140, '#7c2d12');
      px(ctx, cx + 8, -216, 4, 140, '#290c04');
    }
    // Hazard stripes above bay
    for (let hx = -134; hx < 130; hx += 22) {
      px(ctx, hx, -192, 11, 10, '#facc15');
      px(ctx, hx + 11, -192, 11, 10, '#090b10');
    }
  } else if (kind === 'tower-dealer') {
    // VIP ARMORY: Polished dark marble + gilded pillars + crimson velvet drapes
    px(ctx, -144, -234, 288, 234, '#0d0914');
    px(ctx, -134, -224, 268, 224, '#1e1633');
    // Marble gold pillars
    px(ctx, -134, -222, 22, 222, '#31254d');
    px(ctx, -132, -222, 5, 222, '#facc15');
    px(ctx, 112, -222, 22, 222, '#31254d');
    px(ctx, 125, -222, 5, 222, '#facc15');
    // Velvet crimson curtain swags
    px(ctx, -112, -214, 34, 96, '#7f1d1d');
    px(ctx, 78, -214, 34, 96, '#7f1d1d');
    px(ctx, -112, -214, 224, 14, '#991b1b');
  } else if (kind === 'harbor-gunsmith') {
    // PORT FORGE: Heavy riveted steel furnace hood + glowing orange anvil glow
    px(ctx, -142, -230, 284, 230, '#0f0b0d');
    drawWornBrickAndPlasterWall(ctx, -132, -220, 264, 220, Math.abs(Math.floor(bx)) + 3, '#2b1315', '#27272a');
    px(ctx, -138, -216, 276, 34, '#18181b');
    for (let rx = -128; rx <= 128; rx += 20) {
      px(ctx, rx, -196, 4, 4, '#f43f5e');
    }
    // Glowing forge embers behind grate
    px(ctx, -124, -158, 36, 70, '#450a0a');
    px(ctx, -118, -140, 24, 48, '#f97316');
    px(ctx, -112, -124, 12, 26, '#fde047');
  } else {
    // ARENA GEAR: Military bunker sandbag roof & camo netting
    px(ctx, -142, -228, 284, 228, '#09110d');
    px(ctx, -132, -218, 264, 218, '#14291d');
    for (let sx = -136; sx < 130; sx += 28) {
      pxRoundRect(ctx, sx, -226, 26, 12, 4, '#6b5b3e');
      pxRoundRect(ctx, sx + 8, -216, 26, 12, 4, '#52442d');
    }
  }

  // Dynamic Pegboard showing this specific shop's actual stockWeapons!
  px(ctx, -108, -158, 216, 80, '#111622');
  for (let gx = -98; gx < 100; gx += 20) {
    for (let gy = -150; gy < -86; gy += 16) {
      px(ctx, gx, gy, 3, 3, '#06080d');
    }
  }
  const stock = shop.stockWeapons.length > 0 ? shop.stockWeapons : (['silenced', 'shotgun'] as WeaponId[]);
  const slots = [
    { x: -96, y: -146 },
    { x: 34, y: -146 },
    { x: -96, y: -116 },
    { x: 34, y: -116 },
  ];
  stock.slice(0, 4).forEach((wid, idx) => {
    const pos = slots[idx];
    drawPegboardWeaponHD(ctx, wid, pos.x, pos.y);
  });

  // Distinct Black-Market Merchant behind counter (with crisp dark pixel outline!)
  withCrispOutline(ctx, 140, 190, (mCtx) => {
    px(mCtx, -28, -134, 56, 58, vp.coat);
    px(mCtx, -28, -132, 10, 56, 'rgba(0,0,0,0.28)');
    px(mCtx, -11, -134, 22, 22, vp.shirt);
    px(mCtx, -3, -132, 6, 18, vp.tie);
    pxRoundRect(mCtx, -15, -162, 30, 24, 4, vp.skin);
    // Eyes / Goggles / Glasses
    if (vp.hatKind === 'welder') {
      pxRoundRect(mCtx, -14, -156, 12, 8, 2, '#020617');
      pxRoundRect(mCtx, 2, -156, 12, 8, 2, '#020617');
      px(mCtx, -11, -154, 6, 4, vp.hatTrim);
      px(mCtx, 5, -154, 6, 4, vp.hatTrim);
    } else {
      px(mCtx, -13, -154, 11, 5, '#020617');
      px(mCtx, 2, -154, 11, 5, '#020617');
    }
    // Distinct Headgear
    if (vp.hatKind === 'fedora' || vp.hatKind === 'tophat') {
      px(mCtx, -24, -168, 48, 5, vp.hatCol);
      px(mCtx, -16, vp.hatKind === 'tophat' ? -186 : -180, 32, vp.hatKind === 'tophat' ? 18 : 12, vp.hatCol);
      px(mCtx, -16, -172, 32, 3, vp.hatTrim);
    } else if (vp.hatKind === 'beanie') {
      pxRoundRect(mCtx, -16, -174, 32, 13, 4, vp.hatCol);
      px(mCtx, -17, -166, 34, 5, vp.hatTrim);
    } else if (vp.hatKind === 'welder') {
      pxRoundRect(mCtx, -16, -176, 32, 14, 4, vp.hatCol);
      px(mCtx, -14, -172, 28, 4, vp.hatTrim);
    } else if (vp.hatKind === 'bandana') {
      px(mCtx, -16, -168, 32, 7, vp.hatCol);
      px(mCtx, 14, -165, 8, 7, vp.hatCol);
    }
  }, '#05080f', 2.4);

  // Industrial Pendant Lamp & Warm Conical Light Cone
  drawIndustrialLampCone(ctx, 0, -190, 0, 116, vp.lampRgb, sway);

  // Heavy Timber & Steel Reinforced Shop Counter + Ammo Boxes
  px(ctx, -128, -76, 256, 76, '#361c0b');
  px(ctx, -132, -80, 264, 10, '#6b3a19');
  px(ctx, -120, -64, 240, 52, '#4a2610');
  px(ctx, -92, -94, 34, 14, '#a16207');
  px(ctx, -20, -94, 30, 14, '#e2e8f0');
  px(ctx, -8, -92, 6, 10, '#dc2626');
  px(ctx, 44, -92, 42, 12, '#166534');

  // Recessed Steel Sign Plaque on Roof Lintel
  px(ctx, -84, -260, 168, 32, '#090b10');
  ctx.strokeStyle = vp.sign;
  ctx.lineWidth = 3;
  ctx.strokeRect(-84, -260, 168, 32);
  ctx.fillStyle = vp.sign;
  ctx.font = 'bold 19px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(vp.signText, 0, -237);

  ctx.restore();
}

export function drawPropHD(ctx: CanvasRenderingContext2D, prop: StreetPropDef, time = 0): void {
  ctx.save();
  ctx.translate(prop.x, prop.y);
  ctx.scale(0.25, 0.25);

  if (prop.kind === 'police-car') {
    const spr = getPoliceCarSpriteHD();
    ctx.drawImage(spr, 0, -spr.height);
    const phase = Math.floor(time * 6) % 2;
    ctx.fillStyle = phase === 0 ? 'rgba(239, 68, 68, 0.55)' : 'rgba(59, 130, 246, 0.55)';
    ctx.beginPath();
    ctx.arc(phase === 0 ? 119 : 145, -spr.height + 17, 36, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'burned-car') {
    const spr = getBurnedCarSpriteHD();
    ctx.drawImage(spr, 0, -spr.height);
    const flicker = 0.5 + Math.sin(time * 9 + prop.x) * 0.4;
    ctx.fillStyle = `rgba(249, 115, 22, ${flicker * 0.85})`;
    px(ctx, 214, -64, 12, 8, '#f97316');
    px(ctx, 222, -72, 8, 8, '#fde047');
  } else if (prop.kind === 'dumpster') {
    const spr = getDumpsterSpriteHD();
    ctx.drawImage(spr, 0, -spr.height);
  } else if (prop.kind === 'vending') {
    const spr = getVendingSpriteHD();
    ctx.drawImage(spr, 0, -spr.height);
    if (Math.sin(time * 8 + prop.x) > -0.7) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.fillRect(16, -106, 56, 60);
    }
  } else if (prop.kind === 'tank-pod') {
    px(ctx, 8, -168, 80, 168, '#1e293b');
    px(ctx, 16, -152, 64, 136, '#082f49');
    px(ctx, 20, -144, 56, 120, '#0f766e');
    const bubY = -40 - ((time * 48 + prop.x) % 88);
    px(ctx, 36, bubY, 10, 10, '#5eead4');
    px(ctx, 56, bubY - 28, 6, 6, '#99f6e4');
    px(ctx, 4, -176, 88, 12, '#475569');
    px(ctx, 4, -16, 88, 16, '#334155');
  }

  ctx.restore();
}

// ============================================================================
// 4x ULTRA-PIXEL DETECTIVES (SCULPTED FACE, EYES, STUBBLE, MULTI-LAYER COAT, WEAPONS)
// ============================================================================

export function drawDetectiveHD(
  ctx: CanvasRenderingContext2D,
  p: PlayerState,
  _time = 0
): void {
  const moving = Math.abs(p.vx) > 8 && p.grounded;
  const step = moving ? Math.sin(p.animTime * 15) : 0;
  const bob = moving ? Math.abs(step) * 4 : 0;
  const crouchOff = p.crouching ? 32 : 0;

  ctx.save();
  const cx = p.x + p.w / 2;
  const baseY = p.y + p.h;
  ctx.translate(cx, baseY);
  // 4x Ultra-Pixel coordinate system: detective is ~60x116 ultra-pixels tall!
  ctx.scale(p.facing * 0.25, 0.25);

  if (p.rollTimer > 0) {
    ctx.translate(0, -48);
    ctx.rotate(p.animTime * 18);
    ctx.translate(0, 48);
  }

  const visual = CHARACTER_VISUALS[p.detectiveId];
  const pal = visual.sprite;
  const armor = getArmorDef(p.armorTier);
  const flash = p.hitFlashTimer > 0;

  // Soft ground contact shadow (kept outside dark outline!)
  pxRoundRect(ctx, -28, -5, 56, 7, 3, 'rgba(0,0,0,0.52)');

  const torsoY = -92 + crouchOff - bob;
  const localAngle = p.facing === 1 ? p.aimAngle : Math.PI - p.aimAngle;
  const wpn: WeaponId = p.activeWeapon;
  const wLvl = p.weaponLevels[wpn] ?? 1;
  const wTrim = wLvl >= 3 ? '#38bdf8' : wLvl === 2 ? '#facc15' : '#64748b';

  withCrispOutline(ctx, 130, 215, (dCtx) => {
    // --- ARTICULATED BENT-KNEE COMBAT STANCE LEGS & LACED BOOTS ---
    const strideA = step * 15;
    const strideB = -step * 15;
    const legTop = p.crouching ? -34 : -48;
    const kneeY = p.crouching ? -18 : -25;

    const bxHip = -8 + strideB * 0.45;
    const bxKnee = -13 + strideB * 0.65;
    const bxFoot = -16 + strideB * 0.8;
    pxLine(dCtx, bxHip, legTop, bxKnee, kneeY, 11, flash ? '#fff' : pal.pantsShade);
    pxLine(dCtx, bxKnee, kneeY, bxFoot, -13, 10, flash ? '#fff' : pal.pantsShade);
    pxRoundRect(dCtx, bxFoot - 5, -10, 14, 7, 2, '#171311');
    px(dCtx, bxFoot + 5, -7, 7, 4, '#241e1b');
    px(dCtx, bxFoot - 5, -3, 17, 3, '#090b10');

    const fxHip = 4 + strideA * 0.45;
    const fxKnee = 11 + strideA * 0.65;
    const fxFoot = 7 + strideA * 0.8;
    pxLine(dCtx, fxHip, legTop, fxKnee, kneeY, 12, flash ? '#fff' : pal.pants);
    pxLine(dCtx, fxKnee, kneeY, fxFoot, -13, 11, flash ? '#fff' : pal.pants);
    px(dCtx, fxKnee - 2, kneeY - 2, 7, 4, '#475569');
    if (p.armorTier >= 2 && !flash) {
      pxRoundRect(dCtx, fxKnee - 7, kneeY - 4, 15, 10, 2, '#1e293b');
      pxRoundRect(dCtx, fxKnee - 5, kneeY - 2, 11, 6, 1, p.armorTier === 3 ? '#f59e0b' : '#38bdf8');
    }
    pxRoundRect(dCtx, fxFoot - 5, -11, 14, 8, 2, '#1f1916');
    pxRoundRect(dCtx, fxFoot + 4, -8, 10, 5, 2, '#2d231e');
    px(dCtx, fxFoot - 5, -3, 19, 3, '#090b10');
    px(dCtx, fxFoot + 1, -9, 4, 1.5, '#cbd5e1');

    // --- ORGANIC SCULPTED TRENCH COAT & SIGNATURE BACK GEAR ---
    const torsoH = p.crouching ? 36 : 52;

    // Signature back gear stays tied to the character identity profile.
    if (visual.backpack === 'satchel') {
      pxRoundRect(dCtx, -22, torsoY + 6, 9, 22, 2, '#4a2610');
      px(dCtx, -22, torsoY + 10, 9, 3, '#fbbf24');
    } else if (visual.backpack === 'covert-pack') {
      pxRoundRect(dCtx, -22, torsoY + 4, 10, 24, 2, '#0f172a');
      px(dCtx, -21, torsoY + 9, 4, 10, '#22d3ee');
    } else {
      pxRoundRect(dCtx, -23, torsoY + 5, 11, 22, 2, '#3f2e18');
      px(dCtx, -22, torsoY + 8, 9, 4, '#ef4444');
    }

    // Flowing coat tail flap
    px(dCtx, -20 - Math.abs(step) * 4, torsoY + 22, 12, torsoH - 16, flash ? '#fff' : pal.coatShade);
    px(dCtx, -24 - Math.abs(step) * 6, torsoY + 32, 10, torsoH - 25, flash ? '#fff' : pal.coatShade);
    px(dCtx, -18 - Math.abs(step) * 3, torsoY + 26, 7, torsoH - 22, flash ? '#fff' : pal.coatMid);

    // Broad-shouldered trench coat torso
    px(dCtx, -14, torsoY, 28, 4, flash ? '#fff' : pal.coat);
    px(dCtx, -18, torsoY + 3, 36, 9, flash ? '#fff' : pal.coat);
    px(dCtx, -16, torsoY + 12, 32, 14, flash ? '#fff' : pal.coat);
    px(dCtx, -14, torsoY + 26, 28, 8, flash ? '#fff' : pal.coat);
    px(dCtx, -17, torsoY + 34, 34, torsoH - 34, flash ? '#fff' : pal.coat);
    px(dCtx, -18, torsoY + 4, 7, 22, flash ? '#fff' : pal.coatShade);
    px(dCtx, -16, torsoY + 34, 7, torsoH - 34, flash ? '#fff' : pal.coatShade);
    px(dCtx, -16, torsoY + 1, 32, 2.5, flash ? '#fff' : pal.coatRim);
    px(dCtx, 11, torsoY + 4, 6, 22, flash ? '#fff' : pal.coatRim);
    px(dCtx, 11, torsoY + 34, 5, torsoH - 34, flash ? '#fff' : pal.coatRim);
    pxLine(dCtx, -6, torsoY + 26, -12, torsoY + torsoH - 4, 2, 'rgba(0,0,0,0.34)');

    // Epaulettes / Marlowe Heavy Pauldrons
    if (p.detectiveId === 'marlowe') {
      pxRoundRect(dCtx, -21, torsoY - 2, 13, 8, 2, '#57281e');
      pxRoundRect(dCtx, 8, torsoY - 2, 13, 8, 2, '#7c2d12');
    } else {
      px(dCtx, -18, torsoY, 10, 4, pal.coatMid);
      px(dCtx, -16, torsoY + 1, 2.5, 2.5, '#eab308');
      px(dCtx, 8, torsoY, 10, 4, pal.coatRim);
      px(dCtx, 13, torsoY + 1, 2.5, 2.5, '#eab308');
    }

    // Tapered Dress Shirt, Lapels & Tie
    px(dCtx, -5, torsoY + 3, 12, 10, '#f1f5f9');
    px(dCtx, -3, torsoY + 13, 8, 12, '#e2e8f0');
    px(dCtx, 0, torsoY + 4, 4, 4, '#7f1d1d');
    px(dCtx, 0.5, torsoY + 8, 3, 13, pal.tie);
    px(dCtx, 0, torsoY + 20, 4, 4, pal.tie);
    px(dCtx, 0, torsoY + 13, 5, 2, '#fbbf24');
    pxLine(dCtx, -9, torsoY + 3, -3, torsoY + 20, 4, pal.coatRim);
    pxLine(dCtx, 9, torsoY + 3, 4, torsoY + 20, 4, pal.coatRim);

    px(dCtx, -6, torsoY + 22, 2.5, 2.5, '#fbbf24');
    px(dCtx, 4, torsoY + 22, 2.5, 2.5, '#fbbf24');
    px(dCtx, -6, torsoY + 28, 2.5, 2.5, '#fbbf24');
    px(dCtx, 4, torsoY + 28, 2.5, 2.5, '#fbbf24');
    pxRoundRect(dCtx, -15, torsoY + 36, 10, 8, 1, pal.coatShade);
    px(dCtx, -15, torsoY + 35, 10, 2.5, pal.coatMid);
    pxRoundRect(dCtx, 6, torsoY + 36, 10, 8, 1, pal.coatMid);

    // Belt + holster
    px(dCtx, -15, torsoY + 30, 31, 4.5, '#1c1917');
    pxRoundRect(dCtx, 1, torsoY + 29, 7, 6.5, 1, '#eab308');
    px(dCtx, 3, torsoY + 31, 3, 2.5, '#451a03');
    pxRoundRect(dCtx, -19, torsoY + 31, 7, 11, 2, '#3b200e');

    // Tactical Armor Tiers 1–3
    if (p.armorTier >= 1 && !flash) {
      pxRoundRect(dCtx, -15, torsoY + 5, 30, 25, 3, armor.coatColor);
      pxRoundRect(dCtx, -12, torsoY + 8, 24, 19, 2, '#1e293b');
      for (let my = torsoY + 10; my <= torsoY + 22; my += 5) {
        px(dCtx, -10, my, 20, 2.5, '#334155');
      }
      px(dCtx, -9, torsoY + 17, 5, 9, '#0f172a');
      px(dCtx, -2, torsoY + 17, 5, 9, '#0f172a');
    }
    if (p.armorTier >= 2 && !flash) {
      pxRoundRect(dCtx, -21, torsoY - 1, 13, 11, 3, '#1e3a8a');
      pxRoundRect(dCtx, 8, torsoY - 1, 13, 11, 3, '#1e3a8a');
      px(dCtx, -14, torsoY + 7, 28, 3, '#38bdf8');
      pxRoundRect(dCtx, -7, torsoY + 12, 14, 10, 2, '#0284c7');
      px(dCtx, -5, torsoY + 14, 10, 5, '#bae6fd');
    }
    if (p.armorTier === 3 && !flash) {
      pxRoundRect(dCtx, -23, torsoY - 3, 15, 13, 3, '#78350f');
      pxRoundRect(dCtx, 9, torsoY - 3, 15, 13, 3, '#78350f');
      px(dCtx, -21, torsoY - 1, 11, 3, '#f59e0b');
      px(dCtx, 11, torsoY - 1, 11, 3, '#f59e0b');
      pxRoundRect(dCtx, -10, torsoY + 8, 20, 16, 2, '#0f172a');
      pxRoundRect(dCtx, -6, torsoY + 11, 12, 10, 1, '#334155');
      pxDisc(dCtx, 0, torsoY + 16, 3.5, '#fbbf24');
    }

    // --- SCULPTED HEAD ---
    const headY = torsoY - 28;
    px(dCtx, -6, torsoY - 5, 11, 8, pal.skinShade);
    px(dCtx, -2, torsoY - 5, 6, 7, pal.skinMid);

    const headCol = flash ? '#fff' : pal.skin;
    const headShd = flash ? '#fff' : pal.skinShade;
    const headMid = flash ? '#fff' : pal.skinMid;
    px(dCtx, -9, headY, 18, 4, headCol);
    px(dCtx, -11, headY + 3, 22, 12, headCol);
    px(dCtx, -10, headY + 15, 20, 6, headCol);
    px(dCtx, -7, headY + 21, 16, 4, headCol);
    px(dCtx, -3, headY + 25, 10, 2, headCol);
    px(dCtx, -11, headY + 3, 5, 14, headShd);
    px(dCtx, -9, headY + 15, 4, 6, headShd);
    px(dCtx, -6, headY + 5, 5, 16, headMid);
    pxRoundRect(dCtx, -13, headY + 8, 4, 8, 1, headMid);
    px(dCtx, -12, headY + 10, 2, 4, headShd);

    if (!flash) {
      if (visual.signature === 'cigar') {
        px(dCtx, -8, headY + 15, 19, 7, '#171210');
        px(dCtx, -5, headY + 22, 14, 4, '#171210');
        px(dCtx, -2, headY + 26, 8, 2, '#29201c');
        px(dCtx, 2, headY + 17, 9, 3, '#3b2e28');
        pxRoundRect(dCtx, 1, headY + 8, 12, 6, 1, '#020617');
        pxLine(dCtx, 3, headY + 9, 6, headY + 12, 1.5, '#e2e8f0');
        px(dCtx, 9, headY + 9, 2, 2, '#94a3b8');
        px(dCtx, -10, headY + 10, 11, 2, '#0f172a');
        // Signature cigar
        px(dCtx, 10, headY + 18, 8, 2.5, '#78350f');
        px(dCtx, 17, headY + 18, 2, 2.5, '#f97316');
      } else if (visual.signature === 'visor') {
        // Covert glowing cyan optical visor & dark half-mask
        pxRoundRect(dCtx, 1, headY + 8, 11, 5, 1, '#042f40');
        px(dCtx, 2, headY + 9, 9, 3, '#22d3ee');
        px(dCtx, 7, headY + 9, 2, 1.5, '#ecfeff');
        pxRoundRect(dCtx, -7, headY + 16, 18, 9, 2, '#0b151e');
        px(dCtx, 3, headY + 19, 6, 2, '#0891b2');
      } else {
        px(dCtx, 1, headY + 6, 9, 2, pal.hair);
        px(dCtx, 9, headY + 7, 2, 2, pal.hair);
        px(dCtx, 2, headY + 9, 7, 4, '#f8fafc');
        px(dCtx, 5, headY + 9, 4, 4, '#334155');
        px(dCtx, 6, headY + 10, 2, 2, '#020617');
        px(dCtx, 5, headY + 9, 1, 1, '#ffffff');
        px(dCtx, 11, headY + 9, 2, 3, pal.skin);
        px(dCtx, 11, headY + 12, 4, 3, pal.skin);
        px(dCtx, 12, headY + 14, 2, 1.5, pal.skinMid);
        px(dCtx, -5, headY + 18, 14, 7, pal.skinMid);
        for (let sx = -4; sx <= 8; sx += 3) {
          px(dCtx, sx, headY + 20, 1.5, 1.5, pal.skinShade);
          px(dCtx, sx + 1, headY + 23, 1.5, 1.5, pal.skinShade);
        }
        px(dCtx, 4, headY + 18, 6, 1.5, pal.skinShade);
      }
    }

    if (visual.signature === 'visor') {
      px(dCtx, -13, headY - 3, 25, 7, pal.hair);
      px(dCtx, -10, headY - 7, 19, 5, '#1e293b');
      px(dCtx, -6, headY - 9, 12, 3, '#334155');
      px(dCtx, 6, headY - 1, 10, 4, pal.hair);
      px(dCtx, 9, headY + 2, 5, 2, '#334155');
      pxRoundRect(dCtx, -14, torsoY - 3, 28, 7, 2, '#0891b2');
      px(dCtx, -11, torsoY - 1, 22, 3, '#22d3ee');
    } else {
      px(dCtx, -20, headY + 1, 6, 2, pal.hat);
      px(dCtx, -16, headY + 2, 34, 3, pal.hat);
      px(dCtx, 12, headY + 3, 8, 2, pal.hatShade);
      px(dCtx, -12, headY - 4, 23, 6, pal.hat);
      px(dCtx, -10, headY - 9, 19, 5, pal.hat);
      px(dCtx, -7, headY - 12, 13, 3, '#5c4635');
      px(dCtx, -3, headY - 11, 6, 2, pal.hatShade);
      px(dCtx, -12, headY - 2, 23, 3, pal.hatBand);
      px(dCtx, -4, headY - 2, 4, 3, '#fbbf24');
      px(dCtx, -10, headY + 5, 21, 2, 'rgba(0,0,0,0.38)');
    }

    // --- ARTICULATED AIMING ARM & WEAPON ---
    dCtx.save();
    dCtx.translate(4, torsoY + 12);
    dCtx.rotate(localAngle);

    pxRoundRect(dCtx, -4, -6, 28, 12, 2, flash ? '#fff' : pal.coat);
    px(dCtx, -4, 1, 27, 5, flash ? '#fff' : pal.coatShade);
    px(dCtx, 18, -6, 6, 12, pal.coatMid);
    pxRoundRect(dCtx, 22, -4, 8, 8, 2, pal.skin);
    px(dCtx, 24, -4, 6, 2, pal.skinMid);

    if (wpn === 'revolver') {
      px(dCtx, 24, -2, 8, 12, '#78350f');
      px(dCtx, 26, 0, 4, 8, '#92400e');
      px(dCtx, 27, -8, wLvl >= 2 ? 32 : 27, 7, '#cbd5e1');
      px(dCtx, 27, -8, wLvl >= 2 ? 32 : 27, 2, '#f8fafc');
      px(dCtx, 32, -7, 9, 8, '#64748b');
      px(dCtx, 34, -5, 5, 1.5, '#e2e8f0');
      px(dCtx, 31, 0, 7, 4, '#475569');
      px(dCtx, 25, -10, 4, 2, '#fbbf24');
      px(dCtx, wLvl >= 2 ? 55 : 50, -10, 4, 2, wLvl >= 2 ? '#facc15' : '#f8fafc');
      if (wLvl >= 3) {
        px(dCtx, 42, -1, 10, 3, '#1e293b');
        px(dCtx, 51, -1, 3, 2, '#ef4444');
      }
    } else if (wpn === 'silenced') {
      px(dCtx, 25, -2, 8, 13, '#0f172a');
      px(dCtx, 27, -8, 21, 6, '#64748b');
      px(dCtx, 29, -8, 17, 2, '#cbd5e1');
      px(dCtx, 48, -8, 25, 6, '#1e293b');
      for (let sx = 52; sx < 70; sx += 5) {
        px(dCtx, sx, -7, 2, 4, '#475569');
      }
      px(dCtx, 51, -2, 16, 2.5, '#0891b2');
      px(dCtx, 66, -1.5, 3, 1.5, '#22d3ee');
      if (wLvl >= 2) {
        px(dCtx, 31, -12, 11, 4, '#0f172a');
        px(dCtx, 35, -11, 4, 2, wTrim);
      }
    } else if (wpn === 'magnum') {
      px(dCtx, 24, -2, 9, 14, '#7c2d12');
      px(dCtx, 26, 0, 5, 10, '#9a3412');
      px(dCtx, 28, -10, 40, 8, '#e2e8f0');
      px(dCtx, 28, -10, 40, 2, '#ffffff');
      px(dCtx, 34, -9, 10, 9, '#64748b');
      px(dCtx, 46, -2, 18, 3, '#94a3b8');
      for (let vx = 46; vx < 64; vx += 4) {
        px(dCtx, vx, -12, 2, 2, '#475569');
      }
      px(dCtx, 64, -13, 4, 3, '#ef4444');
      if (wLvl >= 2) {
        px(dCtx, 36, -16, 20, 4, '#0f172a');
        px(dCtx, 37, -15, 3, 2, wTrim);
        px(dCtx, 52, -15, 3, 2, '#38bdf8');
      }
    } else if (wpn === 'smg') {
      px(dCtx, 8, -4, 16, 10, '#78350f');
      px(dCtx, 24, -8, 36, 8, '#334155');
      px(dCtx, 48, -6, 20, 4, '#64748b');
      for (let cx = 48; cx < 63; cx += 3) {
        px(dCtx, cx, -8, 1.5, 4, '#94a3b8');
      }
      px(dCtx, 52, 0, 6, 9, '#92400e');
      px(dCtx, 33, 1, 15, 15, '#0f172a');
      px(dCtx, 35, 3, 11, 11, '#475569');
      px(dCtx, 38, 6, 5, 5, wTrim);
      if (wLvl >= 3) {
        px(dCtx, 30, -12, 14, 4, '#0f172a');
        px(dCtx, 34, -11, 6, 2, '#38bdf8');
      }
    } else if (wpn === 'shotgun') {
      px(dCtx, 7, -4, 17, 10, '#78350f');
      px(dCtx, 24, -9, 49, 5, '#cbd5e1');
      px(dCtx, 24, -9, 49, 1.5, '#ffffff');
      px(dCtx, 24, -3, 40, 3, '#475569');
      px(dCtx, 36, -2, 20, 6, '#92400e');
      px(dCtx, 22, -7, 15, 7, '#1e293b');
      for (let sh = 0; sh < 3; sh++) {
        px(dCtx, 24 + sh * 4, -6, 2.5, 4, '#dc2626');
      }
      if (wLvl >= 2) {
        for (let hx = 40; hx < 68; hx += 4) {
          px(dCtx, hx, -10, 2, 2, wTrim);
        }
      }
      px(dCtx, 69, -11, 4, 2.5, '#fb923c');
    }
    dCtx.restore();
  }, '#05080f', 2.2);

  // Muzzle flash rendered bright & crisp OUTSIDE the dark outline!
  if (p.muzzleFlashTimer > 0) {
    ctx.save();
    ctx.translate(4, torsoY + 12);
    ctx.rotate(localAngle);
    const tipX = wpn === 'shotgun' || wpn === 'silenced' ? 73 : wpn === 'smg' || wpn === 'magnum' ? 68 : 56;
    if (wpn === 'silenced') {
      px(ctx, tipX, -9, 10, 7, '#67e8f9');
      px(ctx, tipX + 3, -7, 6, 3, '#ffffff');
    } else if (wpn === 'shotgun') {
      px(ctx, tipX, -18, 24, 26, '#ea580c');
      px(ctx, tipX + 4, -14, 18, 18, '#fbbf24');
      px(ctx, tipX + 8, -8, 12, 8, '#ffffff');
    } else if (wpn === 'magnum') {
      px(ctx, tipX, -15, 28, 20, '#f59e0b');
      px(ctx, tipX + 5, -11, 20, 12, '#fef08a');
      px(ctx, tipX + 12, -7, 12, 6, '#ffffff');
    } else {
      px(ctx, tipX, -13, 18, 18, '#f59e0b');
      px(ctx, tipX + 4, -9, 12, 10, '#fef08a');
      px(ctx, tipX + 8, -6, 8, 5, '#ffffff');
    }
    ctx.restore();
  }

  ctx.restore();
}

// ============================================================================
// 4x ULTRA-PIXEL ENEMIES (INDIVIDUALLY CRAFTED ZOMBIE BREEDS + SYNDICATE + BOSSES)
// ============================================================================

export function drawEnemyHD(ctx: CanvasRenderingContext2D, en: EnemyEntity, time = 0): void {
  const isDead = en.state === 'dead';
  const deathProgress = isDead ? Math.min(1, en.deathTimer / 0.48) : 0;

  ctx.save();
  const cx = en.x + en.w / 2;
  const baseY = en.y + en.h;
  ctx.translate(cx, baseY);

  if (isDead) {
    ctx.translate(0, -deathProgress * 4);
    ctx.rotate(en.facing * -deathProgress * (Math.PI / 2));
    ctx.globalAlpha = Math.max(0.28, 1 - en.deathTimer * 0.14);
  }

  const scale = en.isBoss ? 0.31 : 0.25;
  ctx.scale(en.facing * scale, scale);

  const moving = Math.abs(en.vx) > 4 && !isDead;
  const step = moving ? Math.sin(time * 11 + en.id.length) : 0;
  const flash = en.flashTimer > 0;
  const visual = getEnemyVisual(en.type);
  const { palette, proportions } = visual;

  if (isDead && deathProgress > 0.6) {
    pxRoundRect(ctx, -36, -6, 72, 8, 3, en.faction === 'zombie' ? 'rgba(101, 163, 13, 0.55)' : 'rgba(153, 27, 27, 0.62)');
  } else {
    pxRoundRect(ctx, -28, -5, 56, 7, 3, 'rgba(0,0,0,0.45)');
  }

  const W = en.w * 4;
  const H = en.h * 4;

  withCrispOutline(ctx, 135, 220, (eCtx) => {
    if (en.faction === 'zombie') {
      const legH = Math.round(H * proportions.legRatio);
      const legTop = -legH;
      const kneeY = -Math.round(legH * 0.48);
      const legA = step * (proportions.wideLegs ? 11 : 13);

      const drawZombieLegs = (pantCol: string, rotCol: string, bloodCol: string, wide = proportions.wideLegs) => {
        const spread = wide ? 10 : 7;
        const thick = wide ? 13 : 10;
        pxLine(eCtx, -spread, legTop, -spread - 3 - legA * 0.4, kneeY, thick, flash ? '#fff' : pantCol);
        pxLine(eCtx, -spread - 3 - legA * 0.4, kneeY, -spread - 5 - legA * 0.7, -14, thick - 1, flash ? '#fff' : pantCol);
        px(eCtx, -spread - 6 - legA * 0.4, kneeY - 2, 7, 5, rotCol);
        pxRoundRect(eCtx, -spread - 10 - legA * 0.7, -9, thick + 3, 6, 2, '#090b10');

        pxLine(eCtx, spread, legTop, spread + 5 + legA * 0.4, kneeY, thick, flash ? '#fff' : pantCol);
        pxLine(eCtx, spread + 5 + legA * 0.4, kneeY, spread + 3 + legA * 0.7, -14, thick - 1, flash ? '#fff' : pantCol);
        px(eCtx, spread + 2 + legA * 0.4, kneeY + 4, 5, 6, bloodCol);
        pxRoundRect(eCtx, spread - 1 + legA * 0.7, -9, thick + 3, 6, 2, '#1c1917');
      };

      const torsoH = Math.round(H * proportions.torsoRatio);
      const torsoY = legTop - torsoH + 4;
      const reach = en.state === 'attack' || en.state === 'alert' ? proportions.armReach : 0;

      if (en.type === 'zombie-shambler') {
        const skin = flash ? '#fff' : palette.skin;
        const shade = flash ? '#fff' : palette.skinShade;
        drawZombieLegs(palette.clothShade, palette.metal, palette.wound);
        pxRoundRect(eCtx, -17, torsoY, 34, torsoH, 4, flash ? '#fff' : palette.cloth);
        px(eCtx, -17, torsoY + 3, 7, torsoH - 6, flash ? '#fff' : palette.clothShade);
        px(eCtx, -4, torsoY + 2, 10, 14, palette.trim);
        px(eCtx, -1, torsoY + 4, 4, 15, palette.wound);
        pxRoundRect(eCtx, 1, torsoY + 14, 14, 17, 3, palette.accent);
        for (let ry = 0; ry < 3; ry++) {
          px(eCtx, 3, torsoY + 16 + ry * 5, 10, 2.5, palette.skinHighlight);
        }
        const hy = torsoY - 25;
        px(eCtx, -5, hy, 20, 24, skin);
        px(eCtx, -7, hy + 3, 22, 16, skin);
        px(eCtx, -7, hy + 3, 7, 17, shade);
        px(eCtx, -5, hy - 2, 10, 4, palette.leather);
        px(eCtx, 4, hy + 6, 8, 5, '#090b10');
        pxDisc(eCtx, 9, hy + 8.5, 2, palette.eye);
        pxRoundRect(eCtx, 3, hy + 14, 12, 8, 2, palette.leather);
        px(eCtx, 5, hy + 14, 3, 3, palette.skinHighlight);
        px(eCtx, 10, hy + 14, 3, 3, palette.skinHighlight);
        pxLine(eCtx, -10, torsoY + 10, -16, torsoY + 34, 7, palette.cloth);
        px(eCtx, -17, torsoY + 33, 5, 7, palette.trim);
        pxRoundRect(eCtx, 4, torsoY + 6, 25 + reach, 9, 3, skin);
        px(eCtx, 4, torsoY + 6, 9, 9, palette.cloth);
        px(eCtx, 27 + reach, torsoY + 8, 6, 6, palette.wound);
      } else if (en.type === 'zombie-stalker') {
        const skin = flash ? '#fff' : palette.skin;
        const shade = flash ? '#fff' : palette.skinShade;
        drawZombieLegs(palette.clothShade, palette.wound, palette.wound);
        const lean = 5;
        pxRoundRect(eCtx, -14 + lean, torsoY + 4, 28, torsoH - 2, 5, flash ? '#fff' : palette.cloth);
        px(eCtx, -8 + lean, torsoY + 10, 18, 12, palette.accent);
        for (let vy = 0; vy < 4; vy++) {
          pxRoundRect(eCtx, -19 + lean, torsoY + 6 + vy * 9, 8, 5, 1, palette.trim);
          px(eCtx, -21 + lean, torsoY + 7 + vy * 9, 3, 3, palette.metal);
        }
        const hy = torsoY - 21;
        pxRoundRect(eCtx, -2 + lean, hy, 22, 22, 4, skin);
        px(eCtx, -2 + lean, hy + 2, 7, 18, shade);
        pxRoundRect(eCtx, 6 + lean, hy + 5, 10, 5, 2, '#020617');
        pxDisc(eCtx, 12 + lean, hy + 7.5, 2.5, palette.eye);
        px(eCtx, 15 + lean, hy + 7, 1.5, 1.5, palette.skinHighlight);
        pxRoundRect(eCtx, 6 + lean, hy + 13, 14, 9, 2, palette.leather);
        for (let tx = 0; tx < 3; tx++) {
          px(eCtx, 7 + lean + tx * 4, hy + 13, 2, 4, palette.skinHighlight);
          px(eCtx, 8 + lean + tx * 4, hy + 19, 2, 3, palette.skinHighlight);
        }
        pxLine(eCtx, 4 + lean, torsoY + 9, 24 + reach, torsoY + 14, 7, skin);
        px(eCtx, 20 + reach, torsoY + 10, 4, 8, palette.metal);
        pxLine(eCtx, 26 + reach, torsoY + 12, 36 + reach, torsoY + 8, 2.5, palette.trim);
        pxLine(eCtx, 26 + reach, torsoY + 15, 37 + reach, torsoY + 16, 2.5, palette.wound);
        pxLine(eCtx, 26 + reach, torsoY + 18, 35 + reach, torsoY + 23, 2.5, palette.trim);
      } else if (en.type === 'zombie-spitter') {
        // Acid Spitter: a quarantine-yellow silhouette with a twin-tank rig and
        // a luminous respirator jaw, not a recolored walker.
        const skin = flash ? '#fff' : palette.skin;
        const glow = Math.sin(time * 8 + en.id.length) > 0 ? palette.skinHighlight : palette.accent;
        drawZombieLegs(palette.clothShade, palette.accent, palette.wound);
        // Twin chemical tanks and pressure hose.
        pxRoundRect(eCtx, -27, torsoY + 1, 11, 28, 3, palette.metal);
        pxRoundRect(eCtx, -23, torsoY + 5, 6, 19, 2, palette.accent);
        pxRoundRect(eCtx, -14, torsoY + 1, 9, 24, 3, '#1e293b');
        pxRoundRect(eCtx, -12, torsoY + 5, 5, 16, 2, '#22d3ee');
        px(eCtx, -21, torsoY + 9, 3, 10, glow);
        pxLine(eCtx, -7, torsoY + 7, 5, torsoY + 14, 2, palette.trim);
        // Bright quarantine hazmat suit with warning strip.
        pxRoundRect(eCtx, -16, torsoY, 34, torsoH, 4, flash ? '#fff' : palette.cloth);
        px(eCtx, -16, torsoY + 3, 8, torsoH - 6, palette.clothShade);
        px(eCtx, -4, torsoY + 14, 14, 16, '#14532d');
        pxDisc(eCtx, 7, torsoY + 14, 7, palette.accent);
        pxDisc(eCtx, 7, torsoY + 14, 3.5, glow);
        px(eCtx, -10, torsoY + 6, 24, 3, palette.trim);
        // Torn yellow hazmat hood + cracked gas mask visor + dripping acid jaw.
        const hy = torsoY - 26;
        pxRoundRect(eCtx, -7, hy - 2, 24, 26, 5, flash ? '#fff' : palette.cloth);
        pxRoundRect(eCtx, -2, hy + 3, 18, 19, 3, skin);
        pxRoundRect(eCtx, 4, hy + 5, 11, 7, 2, '#020617');
        px(eCtx, 6, hy + 6, 8, 5, glow);
        pxRoundRect(eCtx, 5, hy + 14, 14, 9, 2, '#14532d');
        px(eCtx, 13, hy + 21, 3, 9, palette.skinHighlight);
        pxRoundRect(eCtx, 4, torsoY + 8, 22 + reach, 8, 3, palette.clothShade);
        px(eCtx, 25 + reach, torsoY + 9, 6, 7, palette.accent);
      } else if (en.type === 'zombie-brute') {
        // Chain Brute: oversized plated shoulders, riveted jaw guard and a
        // readable swinging chain/rebar silhouette.
        const skin = flash ? '#fff' : palette.skin;
        const shade = flash ? '#fff' : palette.skinShade;
        const chainSway = Math.sin(time * 5 + en.id.length) * 5;
        drawZombieLegs(palette.clothShade, palette.metal, palette.wound);
        pxRoundRect(eCtx, -26 * proportions.shoulderScale, torsoY - 4, 52 * proportions.shoulderScale, torsoH + 4, 5, palette.leather);
        pxRoundRect(eCtx, -29 * proportions.shoulderScale, torsoY - 6, 17, 19, 4, palette.clothShade);
        pxRoundRect(eCtx, 12 * proportions.shoulderScale, torsoY - 6, 17, 19, 4, palette.cloth);
        // Metallic iron shoulder spikes.
        pxLine(eCtx, -24 * proportions.shoulderScale, torsoY - 5, -31 * proportions.shoulderScale, torsoY - 19, 4, palette.trim);
        pxLine(eCtx, -14 * proportions.shoulderScale, torsoY - 5, -18 * proportions.shoulderScale, torsoY - 18, 4, palette.metal);
        pxLine(eCtx, 18 * proportions.shoulderScale, torsoY - 5, 25 * proportions.shoulderScale, torsoY - 19, 4, palette.trim);
        pxRoundRect(eCtx, -14, torsoY + 10, 28, 16, 2, palette.metal);
        px(eCtx, -10, torsoY + 13, 20, 10, palette.cloth);
        for (let rivet = -8; rivet <= 8; rivet += 8) pxDisc(eCtx, rivet, torsoY + 15, 1.5, palette.trim);
        const hy = torsoY - 26;
        pxRoundRect(eCtx, -11, torsoY - 6, 26, 7, 2, palette.clothShade);
        pxRoundRect(eCtx, -9, hy, 24, 24, 4, skin);
        px(eCtx, -9, hy + 2, 8, 20, shade);
        pxLine(eCtx, -2, hy + 4, 8, hy + 7, 2, palette.wound);
        px(eCtx, 4, hy + 8, 9, 5, '#090b10');
        pxDisc(eCtx, 9, hy + 10.5, 2.5, palette.eye);
        pxRoundRect(eCtx, 2, hy + 16, 14, 8, 2, palette.metal); // iron jaw muzzle
        pxLine(eCtx, 18, torsoY + 18, 20 + chainSway, torsoY + 42, 4, palette.metal);
        pxLine(eCtx, -20, torsoY + 18, -22 + chainSway * 0.7, torsoY + 38, 4, palette.metal);
        pxRoundRect(eCtx, 14, torsoY + 4, 18, 22, 4, skin);
        pxLine(eCtx, 26, torsoY + 16, 40 + reach, torsoY - 8, 6, palette.weapon);
        px(eCtx, 37 + reach, torsoY - 12, 8, 8, palette.wound);
      } else if (en.type === 'zombie-riot') {
        const skin = flash ? '#fff' : palette.skin;
        const shade = flash ? '#fff' : palette.skinShade;
        drawZombieLegs(palette.clothShade, palette.metal, palette.wound);
        pxRoundRect(eCtx, -19 * proportions.shoulderScale, torsoY, 38 * proportions.shoulderScale, torsoH, 3, flash ? '#fff' : palette.cloth);
        pxRoundRect(eCtx, -15 * proportions.shoulderScale, torsoY + 5, 30 * proportions.shoulderScale, 20, 2, palette.clothShade);
        px(eCtx, -13 * proportions.shoulderScale, torsoY + 10, 7, 10, '#0f172a');
        px(eCtx, -3, torsoY + 10, 7, 10, '#0f172a');
        pxDisc(eCtx, 10, torsoY + 11, 3.5, palette.trim);
        px(eCtx, -19 * proportions.shoulderScale, torsoY + 26, 38 * proportions.shoulderScale, 6, '#090b10');
        px(eCtx, -16 * proportions.shoulderScale, torsoY + 2, 4, 8, palette.wound);
        const hy = torsoY - 26;
        pxRoundRect(eCtx, -8, hy, 23, 25, 4, skin);
        px(eCtx, -8, hy + 2, 7, 21, shade);
        pxDisc(eCtx, 3, hy + 3, 14, '#0f172a');
        pxDisc(eCtx, 3, hy + 3, 11, palette.weapon);
        px(eCtx, -8, hy + 8, 24, 5, '#0f172a');
        pxRoundRect(eCtx, 6, hy + 4, 13, 12, 2, 'rgba(56, 189, 248, 0.72)');
        pxLine(eCtx, 8, hy + 5, 16, hy + 14, 1.5, palette.skinHighlight);
        pxDisc(eCtx, 10, hy + 9, 2.2, palette.eye);
        pxRoundRect(eCtx, 5, hy + 16, 12, 8, 2, palette.leather);
        px(eCtx, 7, hy + 16, 3, 3, palette.skinHighlight);
        pxRoundRect(eCtx, 2, torsoY + 8, 20, 10, 3, '#1e3a5f');
        // A separate riot shield silhouette reads even at the 480px logical scale.
        if (!isDead) {
          pxRoundRect(eCtx, 18, torsoY - 14, 17, torsoH + legH - 22, 4, '#0f172a');
          pxRoundRect(eCtx, 20, torsoY - 12, 13, torsoH + legH - 26, 3, palette.cloth);
          pxRoundRect(eCtx, 22, torsoY - 5, 9, 14, 2, palette.trim);
          px(eCtx, 20, torsoY + 18, 13, 6, palette.skinHighlight);
          px(eCtx, 22, torsoY + 34, 4, 4, palette.metal);
          px(eCtx, 27, torsoY + 46, 5, 5, palette.wound);
        }
      } else if (en.type === 'zombie-bloater') {
        // Bloater: a low, broad silhouette with pressure vials and a
        // pulsing multi-cyst abdomen that telegraphs the explosive threat.
        const skin = flash ? '#fff' : palette.skin;
        const throb = 2 + Math.sin(time * 9 + en.id.length) * 3.4;
        drawZombieLegs(palette.clothShade, skin, palette.accent);
        // Back chemical vials sticking out of shoulder.
        pxRoundRect(eCtx, -23, torsoY - 14, 8, 24, 2, '#0f172a');
        px(eCtx, -21, torsoY - 10, 4, 16, palette.accent);
        pxRoundRect(eCtx, -13, torsoY - 18, 8, 22, 2, '#0f172a');
        px(eCtx, -11, torsoY - 14, 4, 14, palette.trim);
        pxDisc(eCtx, -2, torsoY + torsoH * 0.54, W * 0.44 + throb * 0.35, palette.clothShade);
        pxDisc(eCtx, 3, torsoY + torsoH * 0.57, W * 0.38 + throb * 0.45, palette.cloth);
        pxDisc(eCtx, 7, torsoY + torsoH * 0.60, W * 0.25 + throb * 0.4, palette.wound);
        pxDisc(eCtx, 9, torsoY + torsoH * 0.54, 7 + throb * 0.35, palette.trim);
        pxDisc(eCtx, -12, torsoY + torsoH * 0.44, 7, palette.accent);
        pxDisc(eCtx, 15, torsoY + torsoH * 0.72, 6, palette.skinHighlight);
        pxLine(eCtx, -14, torsoY + 10, 4, torsoY + 32, 2.5, '#1a2e05');
        const hy = torsoY - 18;
        pxDisc(eCtx, 5, hy + 11, 13, skin);
        px(eCtx, 7, hy + 6, 8, 5, '#090b10');
        pxDisc(eCtx, 12, hy + 8.5, 2.5, palette.eye);
        pxRoundRect(eCtx, 7, hy + 14, 11, 7, 2, palette.leather);
        pxRoundRect(eCtx, 12, torsoY + 6, 20 + reach * 0.6, 14, 5, palette.cloth);
        pxDisc(eCtx, 30 + reach * 0.6, torsoY + 14, 7, palette.accent);
      } else {
        // Crimson mutant: the tall crystal-spined apex predator.
        const skin = flash ? '#fff' : palette.skin;
        const shade = flash ? '#fff' : palette.skinShade;
        const crys = Math.sin(time * 7 + en.id.length) > 0 ? palette.skinHighlight : palette.accent;
        drawZombieLegs(palette.clothShade, palette.wound, palette.accent);
        pxRoundRect(eCtx, -17 * proportions.shoulderScale, torsoY, 34 * proportions.shoulderScale, torsoH, 4, palette.clothShade);
        pxRoundRect(eCtx, -14, torsoY + 2, 28, torsoH - 6, 3, shade);
        pxDisc(eCtx, 2, torsoY + 16, 8, palette.wound);
        pxDisc(eCtx, 2, torsoY + 16, 4.5, palette.skinHighlight);
        px(eCtx, -8, torsoY + 12, 8, 2.5, palette.trim);
        px(eCtx, 5, torsoY + 12, 8, 2.5, palette.trim);
        pxLine(eCtx, -15, torsoY + 4, -27, torsoY - 18, 6, crys);
        pxLine(eCtx, -13, torsoY + 18, -24, torsoY + 6, 5, palette.wound);
        pxLine(eCtx, 12, torsoY + 2, 21, torsoY - 16, 5, palette.skinHighlight);
        const hy = torsoY - 26;
        pxRoundRect(eCtx, -7, hy, 22, 25, 4, skin);
        px(eCtx, -7, hy + 2, 7, 21, shade);
        px(eCtx, 4, hy + 5, 10, 4, '#090b10');
        pxDisc(eCtx, 8, hy + 7, 2, palette.eye);
        pxDisc(eCtx, 13, hy + 7, 1.8, palette.accent);
        pxRoundRect(eCtx, 4, hy + 14, 14, 10, 2, palette.leather);
        px(eCtx, 6, hy + 14, 3, 4, palette.skinHighlight);
        px(eCtx, 12, hy + 14, 3, 4, palette.skinHighlight);
        pxRoundRect(eCtx, 4, torsoY + 6, 22 + reach, 9, 3, skin);
        pxLine(eCtx, 24 + reach, torsoY + 9, 41 + reach, torsoY + 4, 4, crys);
        pxLine(eCtx, 24 + reach, torsoY + 12, 39 + reach, torsoY + 20, 3.5, palette.skinHighlight);
      }
    } else {
      // Human enemies and bosses share the same proportions pipeline, but their
      // palette, face treatment, headwear, and carried gear come from a unique
      // visual profile for every faction member.
      const suit = flash ? '#ffffff' : palette.cloth;

      const legH = Math.round(H * proportions.legRatio);
      const legTop = -legH;
      const kneeY = -Math.round(legH * 0.48);
      const legA = step * (proportions.wideLegs ? 11 : 13);
      pxLine(eCtx, -7, legTop, -10 - legA * 0.4, kneeY, 11, palette.clothShade);
      pxLine(eCtx, -10 - legA * 0.4, kneeY, -12 - legA * 0.7, -14, 10, palette.clothShade);
      pxRoundRect(eCtx, -17 - legA * 0.7, -9, 14, 6, 2, palette.leather);
      pxLine(eCtx, 6, legTop, 10 + legA * 0.4, kneeY, 11, palette.cloth);
      pxLine(eCtx, 10 + legA * 0.4, kneeY, 8 + legA * 0.7, -14, 10, palette.cloth);
      pxRoundRect(eCtx, 3 + legA * 0.7, -9, 15, 6, 2, palette.clothShade);

      const torsoH = Math.round(H * proportions.torsoRatio);
      const torsoY = legTop - torsoH + 4;
      const torsoW = Math.round(W * 0.68 * proportions.shoulderScale);
      pxRoundRect(eCtx, -torsoW / 2, torsoY, torsoW, torsoH, 3, suit);
      px(eCtx, -torsoW / 2, torsoY + 2, 8, torsoH - 4, 'rgba(0,0,0,0.28)');
      for (let sx = -torsoW / 2 + 12; sx < torsoW / 2 - 4; sx += 8) {
        px(eCtx, sx, torsoY + 4, 1.5, torsoH - 8, 'rgba(255,255,255,0.08)');
      }
      px(eCtx, -4, torsoY + 2, 10, 10, palette.skinHighlight);
      px(eCtx, -2, torsoY + 10, 6, 8, palette.clothShade);
      px(eCtx, 0, torsoY + 4, 4, 18, palette.trim);
      px(eCtx, 8, torsoY + 10, 6, 4, palette.skinHighlight);
      px(eCtx, -torsoW / 2, torsoY + torsoH - 8, torsoW, 6, palette.clothShade);
      px(eCtx, 2, torsoY + torsoH - 8, 6, 6, palette.trim);

      if (en.isBoss) {
        px(eCtx, -torsoW / 2 - 6, torsoY - 4, 14, 10, palette.trim);
        px(eCtx, torsoW / 2 - 8, torsoY - 4, 14, 10, palette.trim);
      }

      const headY = torsoY - 26;
      const headSkin = flash ? '#fff' : palette.skin;
      pxRoundRect(eCtx, -9, headY, 20, 24, 4, headSkin);
      px(eCtx, -9, headY + 2, 5, 19, flash ? '#fff' : palette.skinShade);
      px(eCtx, 4, headY + 4, 5, 6, palette.skinHighlight);

      // Face identity: respirators, scars, monocles, masks, and lab optics
      // remain readable at the game's 4x logical sprite scale.
      if (visual.face === 'respirator' || visual.face === 'mask') {
        pxRoundRect(eCtx, -4, headY + 13, 17, 10, 2, palette.clothShade);
        px(eCtx, 1, headY + 15, 4, 6, palette.metal);
        px(eCtx, 8, headY + 15, 4, 6, palette.metal);
      } else if (visual.face === 'lab-visor') {
        pxRoundRect(eCtx, 1, headY + 7, 14, 8, 2, palette.clothShade);
        px(eCtx, 3, headY + 9, 10, 4, palette.accent);
        px(eCtx, 5, headY + 9, 3, 2, palette.skinHighlight);
      } else if (visual.face === 'monocle') {
        px(eCtx, 5, headY + 8, 7, 7, palette.clothShade);
        pxDisc(eCtx, 8, headY + 11, 2, palette.eye);
        pxLine(eCtx, 11, headY + 13, 15, headY + 20, 1, palette.trim);
        px(eCtx, -5, headY + 9, 6, 2, palette.eye);
      } else if (visual.face === 'cigar') {
        px(eCtx, -4, headY + 15, 16, 8, palette.clothShade);
        px(eCtx, 10, headY + 17, 8, 2, palette.leather);
        px(eCtx, 17, headY + 17, 2, 2, palette.trim);
      } else {
        px(eCtx, -5, headY + 8, 7, 4, palette.skinHighlight);
        px(eCtx, 5, headY + 8, 7, 4, palette.skinHighlight);
        px(eCtx, -3, headY + 9, 3, 3, palette.eye);
        px(eCtx, 7, headY + 9, 3, 3, palette.eye);
        px(eCtx, 2, headY + 13, 4, 2, palette.skinShade);
        if (visual.face === 'scar') {
          pxLine(eCtx, -2, headY + 15, 5, headY + 21, 1.5, palette.wound);
        }
      }

      // Headwear is a silhouette decision, not a shared cap recolor.
      if (visual.headwear === 'bandana') {
        px(eCtx, -13, headY - 3, 27, 6, palette.accent);
        px(eCtx, 8, headY + 2, 8, 8, palette.accent);
      } else if (visual.headwear === 'guard-cap') {
        pxRoundRect(eCtx, -12, headY - 8, 24, 9, 2, palette.clothShade);
        px(eCtx, -16, headY - 2, 28, 4, palette.trim);
        px(eCtx, -1, headY - 6, 4, 3, palette.accent);
      } else if (visual.headwear === 'fedora') {
        px(eCtx, -17, headY - 4, 34, 5, palette.clothShade);
        pxRoundRect(eCtx, -10, headY - 12, 21, 10, 2, palette.clothShade);
        px(eCtx, -10, headY - 4, 21, 3, palette.trim);
      } else if (visual.headwear === 'enforcer-crown') {
        px(eCtx, -16, headY - 4, 34, 6, palette.clothShade);
        px(eCtx, -11, headY - 13, 22, 10, palette.cloth);
        pxLine(eCtx, -8, headY - 13, -5, headY - 20, 3, palette.trim);
        pxLine(eCtx, 0, headY - 13, 0, headY - 21, 3, palette.trim);
        pxLine(eCtx, 8, headY - 13, 5, headY - 20, 3, palette.trim);
      } else if (visual.headwear === 'respirator') {
        pxRoundRect(eCtx, -12, headY - 6, 25, 8, 2, palette.clothShade);
        px(eCtx, -8, headY - 4, 17, 3, palette.trim);
        px(eCtx, 11, headY + 1, 5, 11, palette.accent);
      } else if (visual.headwear === 'bio-visor') {
        pxRoundRect(eCtx, -14, headY - 4, 29, 6, 2, palette.clothShade);
        px(eCtx, -8, headY - 2, 21, 3, palette.accent);
        px(eCtx, 2, headY - 2, 5, 1.5, palette.skinHighlight);
      } else if (visual.headwear === 'officer-cap') {
        pxRoundRect(eCtx, -12, headY - 10, 24, 9, 2, palette.clothShade);
        px(eCtx, -16, headY - 3, 30, 4, palette.accent);
        px(eCtx, -3, headY - 8, 7, 3, palette.trim);
      } else if (visual.headwear === 'crimson-poncho') {
        px(eCtx, -15, headY - 2, 31, 6, palette.clothShade);
        px(eCtx, -11, headY - 12, 23, 11, palette.cloth);
        px(eCtx, -7, headY - 4, 15, 2, palette.trim);
      } else {
        px(eCtx, -8, headY - 4, 17, 5, palette.clothShade);
      }

      // Hand, weapon, and profile-specific carried equipment.
      pxRoundRect(eCtx, 2, torsoY + 8, 22, 10, 2, suit);
      px(eCtx, 22, torsoY + 10, 6, 6, palette.skin);
      px(eCtx, 24, torsoY + 12, 8, 10, palette.leather);
      px(eCtx, 26, torsoY + 6, en.isBoss ? 38 : 26, 7, palette.weapon);
      px(eCtx, 32, torsoY + 12, 10, 4, palette.clothShade);

      if (visual.accessory === 'bandolier') {
        pxLine(eCtx, -torsoW / 2 + 4, torsoY + 4, torsoW / 2 - 4, torsoY + torsoH - 5, 3, palette.leather);
        for (let i = 0; i < 4; i++) px(eCtx, -torsoW / 2 + 8 + i * 8, torsoY + 10 + i * 6, 4, 5, palette.trim);
      } else if (visual.accessory === 'radio') {
        pxRoundRect(eCtx, -torsoW / 2 - 2, torsoY + 12, 9, 16, 2, palette.clothShade);
        px(eCtx, -torsoW / 2, torsoY + 15, 5, 5, palette.accent);
      } else if (visual.accessory === 'pauldrons') {
        pxRoundRect(eCtx, -torsoW / 2 - 6, torsoY - 5, 16, 11, 2, palette.trim);
        pxRoundRect(eCtx, torsoW / 2 - 10, torsoY - 5, 16, 11, 2, palette.trim);
        px(eCtx, -torsoW / 2 - 2, torsoY - 3, 8, 3, palette.skinHighlight);
      } else if (visual.accessory === 'bio-canisters') {
        pxRoundRect(eCtx, -torsoW / 2 - 8, torsoY + 1, 9, 25, 2, palette.clothShade);
        px(eCtx, -torsoW / 2 - 5, torsoY + 5, 4, 16, palette.accent);
        px(eCtx, torsoW / 2 - 1, torsoY + 5, 4, 16, palette.trim);
      } else if (visual.accessory === 'cigar') {
        px(eCtx, 12, headY + 17, 9, 2, palette.leather);
        px(eCtx, 20, headY + 17, 2, 2, palette.trim);
      } else if (visual.accessory === 'officer-medal') {
        pxDisc(eCtx, -2, torsoY + 13, 4, palette.trim);
        px(eCtx, -3, torsoY + 10, 2, 4, palette.accent);
      } else if (visual.accessory === 'gold-weapon') {
        px(eCtx, 26, torsoY + 5, en.isBoss ? 38 : 26, 3, palette.trim);
        px(eCtx, 40, torsoY + 5, 7, 3, palette.skinHighlight);
      }

      if (en.state === 'aiming') {
        px(eCtx, en.isBoss ? 64 : 52, torsoY + 8, 36, 2, palette.accent);
      }
    }
  }, '#05080f', 2.2);

  ctx.restore();

  if (!isDead && !en.isBoss && en.hp < en.maxHp) {
    px(ctx, en.x, en.y - 6, en.w, 3, '#090b10');
    px(ctx, en.x, en.y - 6, Math.max(1, (en.hp / en.maxHp) * en.w), 2, '#ef4444');
  }
}

// ============================================================================
// ROTATING 3D-PSEUDO WEAPON INSPECT SHOWCASE & SEPARATE AMMO ICONS (HUD / INV)
// ============================================================================

export function drawWeaponInspectHD(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  level: number,
  yawAngle: number,
  canvasW: number,
  canvasH: number
): void {
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.imageSmoothingEnabled = false;

  const cos = Math.cos(yawAngle);
  const sin = Math.sin(yawAngle);
  const flipSign = cos >= 0 ? 1 : -1;
  const horizScale = Math.max(0.18, Math.abs(cos));
  const depthShift = sin * 3.5;

  const glowColor =
    weaponId === 'silenced'
      ? 'rgba(34, 211, 238, 0.22)'
      : weaponId === 'magnum'
      ? 'rgba(248, 113, 113, 0.22)'
      : weaponId === 'smg'
      ? 'rgba(250, 204, 21, 0.22)'
      : weaponId === 'shotgun'
      ? 'rgba(251, 146, 60, 0.24)'
      : 'rgba(245, 158, 11, 0.22)';
  const g = ctx.createRadialGradient(canvasW / 2, canvasH / 2, 4, canvasW / 2, canvasH / 2, canvasW * 0.45);
  g.addColorStop(0, glowColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvasW, canvasH);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(canvasW / 2, canvasH - 8, canvasW * 0.34, 4, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.save();
  ctx.translate(canvasW / 2, canvasH / 2 - 2 + Math.sin(yawAngle * 2) * 1.4);
  ctx.scale(flipSign * horizScale * (canvasW / 96), canvasH / 52);

  const trim = level >= 3 ? '#38bdf8' : level === 2 ? '#facc15' : '#94a3b8';

  const drawBody = (dx: number, dy: number, isDepthPass: boolean) => {
    const steel = isDepthPass ? '#0f172a' : '#cbd5e1';
    const darkSteel = isDepthPass ? '#020617' : '#475569';
    const wood = isDepthPass ? '#291003' : '#92400e';

    if (weaponId === 'revolver') {
      // Detective .38 SPL Revolver
      px(ctx, -20 + dx, 1 + dy, 9, 13, wood);
      px(ctx, -19 + dx, 3 + dy, 6, 9, isDepthPass ? '#1c0c02' : '#b45309');
      px(ctx, -14 + dx, -7 + dy, level >= 2 ? 36 : 31, 8, steel);
      px(ctx, -8 + dx, -6 + dy, 10, 9, darkSteel);
      if (!isDepthPass) {
        px(ctx, -14 + dx, -7 + dy, level >= 2 ? 36 : 31, 2, '#f8fafc');
        px(ctx, -7 + dx, -4 + dy, 8, 2, '#94a3b8');
        px(ctx, -7 + dx, 0 + dy, 8, 2, '#64748b');
        px(ctx, (level >= 2 ? 19 : 15) + dx, -9 + dy, 3, 2, trim);
        px(ctx, -16 + dx, -9 + dy, 3, 2, '#fbbf24');
        if (level >= 3) {
          px(ctx, 4 + dx, 1 + dy, 12, 3, '#0f172a');
          px(ctx, 15 + dx, 1.5 + dy, 3, 2, '#ef4444');
        }
      }
      px(ctx, -9 + dx, 2 + dy, 7, 5, darkSteel);
    } else if (weaponId === 'silenced') {
      // Tactical 9mm Suppressed Pistol + Red-Dot & Cyan Laser
      px(ctx, -23 + dx, 0 + dy, 9, 13, darkSteel);
      px(ctx, -22 + dx, 2 + dy, 7, 9, isDepthPass ? '#020617' : '#1e293b');
      px(ctx, -23 + dx, -7 + dy, 23, 7, steel);
      px(ctx, 0 + dx, -6 + dy, 28, 6, darkSteel);
      if (!isDepthPass) {
        px(ctx, -21 + dx, -7 + dy, 18, 2, '#f8fafc');
        for (let sx = 4; sx < 24; sx += 5) {
          px(ctx, sx + dx, -5 + dy, 2, 4, '#64748b');
        }
        px(ctx, -2 + dx, 0 + dy, 14, 3, '#0891b2');
        px(ctx, 11 + dx, 1 + dy, 4, 1.5, '#22d3ee');
        if (level >= 2) {
          px(ctx, -18 + dx, -11 + dy, 10, 4, '#0f172a');
          px(ctx, -15 + dx, -10 + dy, 4, 2, trim);
        }
      }
    } else if (weaponId === 'magnum') {
      // .44 Magnum Long-Barrel Hand Cannon + Hunter Scope
      px(ctx, -25 + dx, 1 + dy, 10, 14, wood);
      px(ctx, -18 + dx, -8 + dy, 45, 8, isDepthPass ? '#334155' : '#f1f5f9');
      px(ctx, -11 + dx, -7 + dy, 12, 10, darkSteel);
      px(ctx, 2 + dx, -3 + dy, 22, 3, steel);
      if (!isDepthPass) {
        px(ctx, -18 + dx, -8 + dy, 45, 2, '#ffffff');
        for (let vx = 4; vx < 24; vx += 4) {
          px(ctx, vx + dx, -10 + dy, 2, 2, trim);
        }
        px(ctx, 25 + dx, -10 + dy, 3, 2.5, '#ef4444');
        if (level >= 2) {
          px(ctx, -10 + dx, -14 + dy, 20, 4, '#0f172a');
          px(ctx, 8 + dx, -13 + dy, 3, 2, '#38bdf8');
        }
      }
    } else if (weaponId === 'smg') {
      // .45 ACP Thompson SMG + Drum Mag + Finned Barrel + Vertical Foregrip
      px(ctx, -35 + dx, -2 + dy, 16, 9, wood);
      px(ctx, -20 + dx, -7 + dy, 30, 8, darkSteel);
      px(ctx, 10 + dx, -6 + dy, 23, 4, steel);
      px(ctx, -5 + dx, 1 + dy, 15, 15, isDepthPass ? '#090d14' : '#1e293b');
      if (!isDepthPass) {
        px(ctx, -3 + dx, 3 + dy, 11, 11, '#475569');
        px(ctx, -1 + dx, 5 + dy, 7, 7, trim);
        px(ctx, 13 + dx, -1 + dy, 6, 9, wood);
        for (let cx = 13; cx < 27; cx += 3) {
          px(ctx, cx + dx, -7 + dy, 1.5, 5, '#94a3b8');
        }
        if (level >= 3) {
          px(ctx, -14 + dx, -11 + dy, 14, 4, '#0f172a');
          px(ctx, -10 + dx, -10 + dy, 6, 2, '#38bdf8');
        }
      }
    } else if (weaponId === 'shotgun') {
      // 12G Tactical Pump Shotgun + Perforated Heat Shield + Red Side Shells
      px(ctx, -36 + dx, -1 + dy, 16, 9, wood);
      px(ctx, -21 + dx, -6 + dy, 18, 7, darkSteel);
      px(ctx, -3 + dx, -6 + dy, 39, 4, steel);
      px(ctx, -3 + dx, -1 + dy, 31, 3, darkSteel);
      px(ctx, 4 + dx, -1 + dy, 16, 5, wood);
      if (!isDepthPass) {
        px(ctx, -3 + dx, -6 + dy, 39, 1.5, '#ffffff');
        px(ctx, 6 + dx, 0 + dy, 12, 1.5, '#78350f');
        for (let sh = 0; sh < 3; sh++) {
          px(ctx, (-17 + sh * 4) + dx, -5 + dy, 2.5, 4, '#dc2626');
        }
        if (level >= 2) {
          for (let hx = 10; hx < 33; hx += 4) {
            px(ctx, hx + dx, -8 + dy, 2, 2, trim);
          }
        }
        px(ctx, 33 + dx, -8 + dy, 3, 2, '#fb923c');
      }
    }
  };

  drawBody(depthShift, 1.5, true);
  drawBody(0, 0, false);

  ctx.restore();
}

export function drawAmmoSpriteHD(
  ctx: CanvasRenderingContext2D,
  weaponId: WeaponId,
  canvasW: number,
  canvasH: number
): void {
  const map: Record<WeaponId, PickupItem['kind']> = {
    revolver: 'ammo-revolver',
    silenced: 'ammo-silenced',
    magnum: 'ammo-magnum',
    smg: 'ammo-smg',
    shotgun: 'ammo-shotgun',
  };
  const spr = getPickupSpriteHD(map[weaponId]);
  ctx.clearRect(0, 0, canvasW, canvasH);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(spr, 0, 0, canvasW, canvasH);
}
