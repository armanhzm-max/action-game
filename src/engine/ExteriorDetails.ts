import { VIEW_W } from './GameSimulation';
import { BiomeKind, BuildingShellDef, GameWorld } from '../types/game';

// ============================================================================
// EXTERIOR WORLD DETAIL
// ----------------------------------------------------------------------------
// The base building shell lives in PixelSpritesHD/PixelArtAtlas. This module
// adds the non-colliding exterior dressing that sits on top of it: rooftop
// silhouettes, facade attachments, street furniture, wet-street reflections and
// a distant rooftop parallax layer. Nothing here changes collision, mission
// state, building interiors or world connectivity.
// ============================================================================

interface ExteriorPalette {
  roof: string;
  roofDark: string;
  roofLight: string;
  metal: string;
  metalDark: string;
  metalLight: string;
  glass: string;
  accent: string;
  foliage: string;
  foliageLight: string;
}

const EXTERIOR_PALETTES: Record<BiomeKind, ExteriorPalette> = {
  'rainy-alley': {
    roof: '#1b2434',
    roofDark: '#0b1018',
    roofLight: '#334155',
    metal: '#111827',
    metalDark: '#090d16',
    metalLight: '#475569',
    glass: '#1e293b',
    accent: '#f59e0b',
    foliage: '#2f5d3a',
    foliageLight: '#4ade80',
  },
  'dark-metro': {
    roof: '#15242a',
    roofDark: '#0a1114',
    roofLight: '#2a4650',
    metal: '#0b1418',
    metalDark: '#070d10',
    metalLight: '#33525a',
    glass: '#12232a',
    accent: '#22d3ee',
    foliage: '#244a42',
    foliageLight: '#5eead4',
  },
  'iron-docks': {
    roof: '#2a1d19',
    roofDark: '#130f0e',
    roofLight: '#5f4338',
    metal: '#1c1917',
    metalDark: '#110d0b',
    metalLight: '#78350f',
    glass: '#2b2019',
    accent: '#fb923c',
    foliage: '#4d5a3a',
    foliageLight: '#a3e635',
  },
  'elysee-tower': {
    roof: '#241a36',
    roofDark: '#130b1b',
    roofLight: '#624087',
    metal: '#1b1428',
    metalDark: '#100b18',
    metalLight: '#7c3aed',
    glass: '#1e1b4b',
    accent: '#facc15',
    foliage: '#3b2d5a',
    foliageLight: '#c4b5fd',
  },
  'toxic-harbor': {
    roof: '#2a161b',
    roofDark: '#13080c',
    roofLight: '#6d2f3e',
    metal: '#1c1216',
    metalDark: '#0f080b',
    metalLight: '#b91c1c',
    glass: '#2b1619',
    accent: '#f43f5e',
    foliage: '#3f6212',
    foliageLight: '#a3e635',
  },
};

interface BuildingExteriorOptions {
  isInside: boolean;
  exteriorClosed: boolean;
}

export interface DistantRooftopSlot {
  slot: number;
  x: number;
  width: number;
  height: number;
  variant: number;
}

export type StreetFurnitureKind =
  | 'hydrant'
  | 'utility-box'
  | 'tree'
  | 'newspaper-box'
  | 'cone'
  | 'bollard'
  | 'caution-sign'
  | 'bench'
  | 'fence'
  | 'pipe-coil'
  | 'warning-sign'
  | 'planter-tree'
  | 'parking-meter'
  | 'camera-pole'
  | 'hazard-barrel';

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function pxLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  color: string
): void {
  ctx.fillStyle = color;
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ctx.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), thickness, thickness);
  }
}

function hash01(value: number): number {
  let n = Math.imul(Math.floor(value) + 1, 374761393);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function getBuildingSeed(building: BuildingShellDef): number {
  return hashString(building.id) ^ Math.floor(building.x * 7);
}

function getPalette(biome: BiomeKind): ExteriorPalette {
  return EXTERIOR_PALETTES[biome];
}

// ---------------------------------------------------------------------------
// Rooftop silhouettes
// ---------------------------------------------------------------------------

function drawRoofParapet(ctx: CanvasRenderingContext2D, b: BuildingShellDef, top: number, pal: ExteriorPalette): void {
  const segmentWidth = Math.max(24, b.w * 0.18);
  for (let side = 0; side < 2; side++) {
    const x = side === 0 ? b.x + 5 : b.x + b.w - segmentWidth - 5;
    px(ctx, x, top - 4, segmentWidth, 4, pal.roofDark);
    px(ctx, x, top - 4, segmentWidth, 1, pal.roofLight);
    for (let cx = x + 6; cx < x + segmentWidth - 4; cx += 10) {
      px(ctx, cx, top - 4, 2, 2, pal.roofDark);
    }
  }
}

function drawRooftopWaterTower(ctx: CanvasRenderingContext2D, x: number, top: number, pal: ExteriorPalette): void {
  const w = 20;
  px(ctx, x + 3, top - 6, 1.5, 8, pal.metalDark);
  px(ctx, x + w - 4.5, top - 6, 1.5, 8, pal.metalDark);
  pxLine(ctx, x + 2, top - 8, x + w - 2, top - 8, 1.5, pal.metalDark);
  px(ctx, x, top - 28, w, 20, pal.roof);
  px(ctx, x + 1, top - 27, w - 2, 2, pal.roofLight);
  px(ctx, x, top - 18, w, 1.5, pal.roofDark);
  px(ctx, x, top - 12, w, 1.5, pal.roofDark);
  px(ctx, x + 2, top - 30, 2, 4, pal.roofDark);
  px(ctx, x + 5, top - 32, 2, 4, pal.roofDark);
  px(ctx, x + 8, top - 34, 2, 4, pal.roofDark);
  px(ctx, x + 11, top - 32, 2, 4, pal.roofDark);
  px(ctx, x + 14, top - 30, 2, 4, pal.roofDark);
  px(ctx, x + 9, top - 35, 1, 1, pal.roofLight);
  px(ctx, x + w + 1, top - 24, 1.5, 24, pal.metal);
  for (let ly = top - 22; ly < top - 2; ly += 4) {
    px(ctx, x + w + 1, ly, 4, 1, pal.metalLight);
  }
}

function drawRooftopAntenna(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  height: number,
  pal: ExteriorPalette,
  seed: number,
  time: number
): void {
  px(ctx, x, top - height, 1.5, height, pal.metal);
  px(ctx, x - 2.5, top - height + 8, 5, 1, pal.metalLight);
  px(ctx, x - 3.5, top - height + 18, 7, 1, pal.metalLight);
  px(ctx, x - 2, top - height + 30, 5, 1, pal.metalLight);
  const blink = 0.5 + 0.5 * Math.sin(time * 2.2 + seed);
  ctx.save();
  ctx.globalAlpha = 0.35 + blink * 0.65;
  px(ctx, x - 1, top - height - 1, 3, 2, '#ef4444');
  ctx.restore();
}

function drawRoofVent(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  w: number,
  h: number,
  pal: ExteriorPalette,
  hazard = false
): void {
  px(ctx, x, top - h, w, h, pal.roofDark);
  px(ctx, x + 1, top - h + 1, w - 2, 1.5, pal.roofLight);
  for (let sy = top - h + 5; sy < top - 2; sy += 3) {
    px(ctx, x + 2, sy, w - 4, 1, pal.roofDark);
  }
  px(ctx, x + Math.floor(w / 2) - 1, top, 2, 4, pal.metal);
  if (hazard) {
    px(ctx, x, top - h + 3, w, 2, '#f59e0b');
    px(ctx, x, top - h + 6, w, 2, '#0b0f17');
  }
}

function drawRoofSkylight(ctx: CanvasRenderingContext2D, x: number, top: number, pal: ExteriorPalette): void {
  px(ctx, x, top - 4, 18, 3, pal.roofDark);
  px(ctx, x + 1, top - 3, 16, 2, pal.glass);
  px(ctx, x + 1, top - 3, 16, 1, 'rgba(148, 163, 184, 0.25)');
  px(ctx, x + 8, top - 4, 1, 4, pal.roofDark);
}

function drawRooftopDetails(
  ctx: CanvasRenderingContext2D,
  b: BuildingShellDef,
  top: number,
  biome: BiomeKind,
  seed: number,
  time: number
): void {
  const pal = getPalette(biome);
  drawRoofParapet(ctx, b, top, pal);

  const leftX = b.x + Math.max(12, b.w * 0.14);
  const rightX = b.x + b.w - Math.max(12, b.w * 0.14);
  const kind = b.kind;

  if (b.w >= 220 && (kind === 'hotel-lobby' || kind === 'warehouse-arena' || (biome === 'iron-docks' && kind === 'dock-office'))) {
    drawRooftopWaterTower(ctx, leftX, top, pal);
  }

  if (kind === 'metro-station' || kind === 'clinic-wing' || kind === 'tower-suite') {
    drawRooftopAntenna(ctx, rightX - 4, top, 22 + (seed % 5) * 3, pal, seed, time);
  }

  if (kind === 'foundry-bay' || kind === 'warehouse-arena') {
    drawRoofSkylight(ctx, leftX + 8, top, pal);
    drawRoofSkylight(ctx, rightX - 26, top, pal);
  }

  if (biome === 'iron-docks' || biome === 'toxic-harbor') {
    drawRoofVent(ctx, leftX + 10, top, 12, 12, pal, biome === 'toxic-harbor');
  }

  if (biome === 'elysee-tower' && kind === 'tower-suite') {
    px(ctx, rightX - 20, top - 10, 24, 1, pal.metalDark);
    for (let fx = rightX - 18; fx < rightX + 4; fx += 5) {
      px(ctx, fx, top - 10, 1, 10, pal.metal);
    }
  }

  const hvacX = leftX + (b.w >= 260 ? 34 : 0);
  px(ctx, hvacX, top - 10, 18, 8, pal.roofDark);
  px(ctx, hvacX + 1, top - 9, 16, 2, pal.roofLight);
  px(ctx, hvacX + 3, top - 7, 14, 1, pal.roofDark);
  px(ctx, rightX + 12, top - 14, 2, 14, pal.metal);
  px(ctx, rightX + 10, top - 16, 6, 2, pal.metalLight);
}

// ---------------------------------------------------------------------------
// Facade attachments
// ---------------------------------------------------------------------------

function drawFireEscape(
  ctx: CanvasRenderingContext2D,
  b: BuildingShellDef,
  top: number,
  groundY: number,
  pal: ExteriorPalette
): void {
  const x = b.x + b.w - 8;
  px(ctx, x - 2, top + 8, 2, b.h - 8, pal.metalDark);
  px(ctx, x + 2, top + 8, 2, b.h - 8, pal.metal);
  for (let py = top + 40; py < groundY - 20; py += 42) {
    px(ctx, x - 26, py, 26, 3, pal.metal);
    px(ctx, x - 26, py + 3, 26, 1, pal.metalLight);
    for (let lx = x - 24; lx < x - 2; lx += 6) {
      px(ctx, lx, py - 4, 2, 4, pal.metalDark);
    }
    px(ctx, x - 2, py - 4, 2, 4, pal.metal);
  }
  pxLine(ctx, x - 2, top + 20, x - 20, top + 36, 1.5, pal.metalDark);
}

function drawAwning(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, pal: ExteriorPalette): void {
  px(ctx, x - 4, y, w + 8, 3, pal.roofDark);
  px(ctx, x - 4, y, w + 8, 1, pal.roofLight);
  for (let sx = x; sx < x + w; sx += 6) {
    px(ctx, sx, y + 3, 6, 3, pal.roofDark);
    px(ctx, sx + 1, y + 5, 4, 1, pal.roofLight);
  }
  px(ctx, x - 4, y + 3, 1, 8, pal.metalDark);
  px(ctx, x + w + 3, y + 3, 1, 8, pal.metalDark);
}

function drawWindowBox(ctx: CanvasRenderingContext2D, x: number, y: number, pal: ExteriorPalette): void {
  px(ctx, x, y, 18, 4, '#4a2a1a');
  px(ctx, x + 1, y - 2, 16, 3, '#2f5d3a');
  px(ctx, x + 2, y - 4, 2, 2, pal.foliageLight);
  px(ctx, x + 14, y - 4, 2, 2, '#f87171');
}

function drawUtilityMeter(ctx: CanvasRenderingContext2D, x: number, groundY: number, pal: ExteriorPalette): void {
  px(ctx, x - 3, groundY - 12, 6, 12, pal.metalDark);
  px(ctx, x - 2, groundY - 11, 4, 2, pal.metalLight);
  for (let ly = groundY - 8; ly < groundY - 3; ly += 3) {
    px(ctx, x - 2, ly, 4, 1, pal.roofDark);
  }
}

function drawPoster(ctx: CanvasRenderingContext2D, x: number, y: number, pal: ExteriorPalette): void {
  px(ctx, x, y, 7, 9, 'rgba(226, 232, 240, 0.18)');
  px(ctx, x, y, 7, 1, 'rgba(226, 232, 240, 0.3)');
  px(ctx, x + 1, y + 2, 5, 1, 'rgba(15, 23, 42, 0.5)');
  px(ctx, x + 1, y + 5, 4, 1, 'rgba(15, 23, 42, 0.35)');
  px(ctx, x + 5, y + 1, 1, 1, pal.accent);
}

function drawBalcony(ctx: CanvasRenderingContext2D, x: number, y: number, pal: ExteriorPalette): void {
  px(ctx, x, y, 18, 2, pal.metalDark);
  px(ctx, x, y - 8, 1, 8, pal.metal);
  px(ctx, x + 17, y - 8, 1, 8, pal.metal);
  for (let bx = x + 2; bx < x + 17; bx += 4) {
    px(ctx, bx, y - 8, 1, 8, pal.metalDark);
  }
}

function drawHangingSign(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pal: ExteriorPalette,
  accent: string
): void {
  px(ctx, x + 10, y - 2, 1, 10, pal.metalDark);
  px(ctx, x + 10, y - 2, 12, 1, pal.metalDark);
  px(ctx, x + 2, y + 8, 12, 8, '#0b0f17');
  px(ctx, x + 2, y + 8, 12, 1, accent);
  px(ctx, x + 3, y + 10, 2, 2, accent);
  px(ctx, x + 7, y + 10, 2, 2, accent);
}

function drawFacadeDetails(
  ctx: CanvasRenderingContext2D,
  b: BuildingShellDef,
  top: number,
  groundY: number,
  biome: BiomeKind,
  seed: number
): void {
  const pal = getPalette(biome);
  // Contact shadow so the shell sits on the pavement instead of floating.
  px(ctx, b.x + 2, groundY - 2, b.w - 4, 2, 'rgba(0, 0, 0, 0.45)');
  px(ctx, b.x + 3, top + 6, 2, b.h - 6, pal.metalDark);
  px(ctx, b.x + 2, top + 6, 1, b.h - 6, pal.metalLight);
  for (let y = top + 30; y < groundY; y += 32) {
    px(ctx, b.x + 1, y, 7, 1.5, pal.metalDark);
  }

  if (b.w >= 180 && ['hotel-lobby', 'police-garage', 'tower-suite', 'warehouse-arena'].includes(b.kind)) {
    drawFireEscape(ctx, b, top, groundY, pal);
  }

  if (b.w >= 180) {
    drawAwning(ctx, b.x + 18, top + b.h - 44, 28, pal);
    if (b.w >= 300) {
      drawAwning(ctx, b.x + b.w - 54, top + b.h - 44, 28, pal);
    }
  }

  if (['hotel-lobby', 'clinic-wing', 'police-garage'].includes(b.kind)) {
    const signAccent = b.kind === 'clinic-wing' ? '#34d399' : b.kind === 'police-garage' ? '#38bdf8' : pal.accent;
    drawHangingSign(ctx, b.x + 14, top + 66, pal, signAccent);
  }

  if (b.hasSecondFloor && (b.kind === 'hotel-lobby' || b.kind === 'tower-suite')) {
    drawWindowBox(ctx, b.x + 18, top + 38, pal);
    if (b.w >= 300) {
      drawWindowBox(ctx, b.x + b.w - 42, top + 38, pal);
    }
  }

  drawUtilityMeter(ctx, b.x + b.w - 18, groundY, pal);

  if (biome === 'rainy-alley') {
    drawPoster(ctx, b.x + b.w - 24, groundY - 28, pal);
  }

  if (biome === 'dark-metro') {
    for (let wx = b.x + 14; wx < b.x + b.w - 24; wx += 18) {
      const alternate = Math.abs(Math.floor(wx / 18)) % 2 === 0;
      px(ctx, wx, groundY - 18, 9, 1.5, alternate ? '#1e3a44' : '#0f2a30');
    }
  }

  if (biome === 'iron-docks' || biome === 'toxic-harbor') {
    for (let hx = b.x + 12; hx < b.x + b.w - 24; hx += 16) {
      px(ctx, hx, groundY - 17, 8, 2, '#f59e0b');
      px(ctx, hx, groundY - 13, 8, 2, '#0b0f17');
    }
  }

  if (biome === 'elysee-tower' && b.kind === 'tower-suite' && b.w >= 300) {
    drawBalcony(ctx, b.x + b.w - 48, top + 46, pal);
  }

  if (seed % 11 === 0) {
    px(ctx, b.x + 12, groundY - 24, 2, 24, pal.metalDark);
    px(ctx, b.x + 12, groundY - 24, 1, 24, pal.metalLight);
  }
}

export function drawBuildingExteriorOverlay(
  ctx: CanvasRenderingContext2D,
  b: BuildingShellDef,
  groundY: number,
  time: number,
  biome: BiomeKind,
  options: BuildingExteriorOptions
): void {
  const top = groundY - b.h;
  const seed = getBuildingSeed(b);
  if (!options.isInside) {
    drawRooftopDetails(ctx, b, top, biome, seed, time);
  }
  if (options.exteriorClosed) {
    drawFacadeDetails(ctx, b, top, groundY, biome, seed);
  }
}

// ---------------------------------------------------------------------------
// Street-level dressing
// ---------------------------------------------------------------------------

export function isStreetPositionFree(
  x: number,
  width: number,
  occupiedRanges: Array<[number, number]>,
  placedRanges: Array<[number, number]>
): boolean {
  const left = x - width / 2;
  const right = x + width / 2;
  for (const [a, b] of occupiedRanges) {
    if (right > a - 4 && left < b + 4) return false;
  }
  for (const [a, b] of placedRanges) {
    if (right > a - 2 && left < b + 2) return false;
  }
  return true;
}

export function getStreetFurnitureKind(biome: BiomeKind, seed: number): StreetFurnitureKind {
  const roll = hash01(seed);
  switch (biome) {
    case 'rainy-alley':
      if (roll < 0.3) return 'hydrant';
      if (roll < 0.52) return 'utility-box';
      if (roll < 0.74) return 'tree';
      if (roll < 0.88) return 'newspaper-box';
      return 'cone';
    case 'dark-metro':
      if (roll < 0.25) return 'utility-box';
      if (roll < 0.5) return 'bollard';
      if (roll < 0.75) return 'caution-sign';
      return 'bench';
    case 'iron-docks':
      if (roll < 0.25) return 'bollard';
      if (roll < 0.5) return 'fence';
      if (roll < 0.75) return 'pipe-coil';
      return 'warning-sign';
    case 'elysee-tower':
      if (roll < 0.3) return 'planter-tree';
      if (roll < 0.55) return 'bollard';
      if (roll < 0.8) return 'parking-meter';
      return 'camera-pole';
    case 'toxic-harbor':
    default:
      if (roll < 0.35) return 'hazard-barrel';
      if (roll < 0.65) return 'warning-sign';
      return 'pipe-coil';
  }
}

function drawHydrant(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 4, groundY - 12, 8, 12, '#b91c1c');
  px(ctx, x - 2, groundY - 16, 4, 4, '#7f1d1d');
  px(ctx, x - 5, groundY - 10, 2, 5, '#991b1b');
  px(ctx, x + 3, groundY - 10, 2, 5, '#991b1b');
  px(ctx, x - 3, groundY - 2, 6, 2, '#7f1d1d');
  px(ctx, x - 2, groundY - 11, 1, 1, '#fca5a5');
}

function drawUtilityBox(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 4, groundY - 12, 8, 12, '#334155');
  px(ctx, x - 3, groundY - 11, 6, 2, '#64748b');
  for (let ly = groundY - 8; ly < groundY - 3; ly += 3) {
    px(ctx, x - 2, ly, 4, 1, '#1e293b');
  }
  px(ctx, x + 1, groundY - 2, 2, 1, '#f59e0b');
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, groundY: number, pal: ExteriorPalette): void {
  px(ctx, x - 1, groundY - 12, 2, 12, '#3f2a1a');
  px(ctx, x - 1, groundY - 12, 1, 12, '#6b4a2f');
  px(ctx, x - 10, groundY - 24, 20, 8, '#1f3a24');
  px(ctx, x - 8, groundY - 28, 16, 8, pal.foliage);
  px(ctx, x - 5, groundY - 32, 10, 6, pal.foliageLight);
  px(ctx, x - 8, groundY - 2, 16, 3, '#4a2a1a');
  px(ctx, x - 7, groundY - 3, 14, 1, '#6b4a2f');
}

function drawNewspaperBox(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 5, groundY - 10, 10, 10, '#1e293b');
  px(ctx, x - 6, groundY - 12, 12, 3, '#334155');
  px(ctx, x - 3, groundY - 8, 6, 1, '#94a3b8');
  px(ctx, x - 3, groundY - 4, 5, 1, '#64748b');
}

function drawCone(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 4, groundY, 8, 2, '#7f1d1d');
  pxLine(ctx, x, groundY, x, groundY - 12, 2, '#f97316');
  pxLine(ctx, x - 4, groundY, x, groundY - 12, 1.5, '#f97316');
  pxLine(ctx, x + 4, groundY, x, groundY - 12, 1.5, '#f97316');
  px(ctx, x - 1, groundY - 8, 2, 2, '#fef3c7');
}

function drawBollard(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 2, groundY - 10, 4, 10, '#1f2937');
  px(ctx, x - 3, groundY - 12, 6, 2, '#64748b');
  px(ctx, x - 2, groundY - 6, 4, 2, '#f59e0b');
}

function drawFence(ctx: CanvasRenderingContext2D, x: number, groundY: number, width: number): void {
  for (let fx = x; fx < x + width; fx += 10) {
    px(ctx, fx, groundY - 14, 1.5, 14, '#1f2937');
  }
  px(ctx, x, groundY - 14, width, 1.5, '#334155');
  px(ctx, x, groundY - 8, width, 1, '#1f2937');
  for (let lx = x + 2; lx < x + width; lx += 4) {
    pxLine(ctx, lx, groundY - 14, lx + 6, groundY, 1, 'rgba(148, 163, 184, 0.22)');
  }
}

function drawPipeCoil(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 7, groundY - 3, 14, 3, '#334155');
  px(ctx, x - 5, groundY - 7, 10, 3, '#475569');
  px(ctx, x - 3, groundY - 11, 6, 3, '#64748b');
  px(ctx, x - 1, groundY - 15, 2, 5, '#94a3b8');
}

function drawWarningSign(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 1, groundY - 18, 2, 18, '#475569');
  px(ctx, x - 8, groundY - 28, 16, 10, '#f59e0b');
  px(ctx, x - 7, groundY - 27, 14, 3, '#0b0f17');
  px(ctx, x - 7, groundY - 22, 14, 3, '#0b0f17');
  px(ctx, x - 8, groundY - 28, 16, 1, '#fde68a');
}

function drawBench(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 6, groundY - 8, 12, 2, '#57361d');
  px(ctx, x - 5, groundY - 5, 10, 2, '#78350f');
  px(ctx, x - 4, groundY - 2, 1, 2, '#3f2a1a');
  px(ctx, x + 3, groundY - 2, 1, 2, '#3f2a1a');
}

function drawPlanterTree(ctx: CanvasRenderingContext2D, x: number, groundY: number, pal: ExteriorPalette): void {
  px(ctx, x - 1, groundY - 10, 2, 10, '#3f2a1a');
  px(ctx, x - 8, groundY - 18, 16, 6, '#1f3a24');
  px(ctx, x - 6, groundY - 22, 12, 6, pal.foliage);
  px(ctx, x - 3, groundY - 26, 6, 4, pal.foliageLight);
  px(ctx, x - 9, groundY - 2, 18, 3, '#3f2a1a');
  px(ctx, x - 8, groundY - 3, 16, 1, '#57361d');
}

function drawParkingMeter(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x, groundY - 12, 1.5, 12, '#334155');
  px(ctx, x - 3, groundY - 16, 7, 6, '#1e293b');
  px(ctx, x - 2, groundY - 15, 5, 2, '#38bdf8');
  px(ctx, x - 2, groundY - 12, 3, 1, '#fbbf24');
}

function drawCameraPole(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x, groundY - 20, 1.5, 20, '#334155');
  px(ctx, x - 4, groundY - 24, 8, 5, '#1e293b');
  px(ctx, x - 2, groundY - 23, 4, 2, '#22d3ee');
}

function drawHazardBarrel(ctx: CanvasRenderingContext2D, x: number, groundY: number): void {
  px(ctx, x - 5, groundY - 10, 10, 10, '#7f1d1d');
  px(ctx, x - 5, groundY - 8, 10, 2, '#f59e0b');
  px(ctx, x - 5, groundY - 4, 10, 2, '#0b0f17');
  px(ctx, x - 2, groundY - 12, 4, 3, '#991b1b');
  px(ctx, x - 5, groundY - 1, 10, 1, '#450a0a');
}

function drawStreetFurniture(
  ctx: CanvasRenderingContext2D,
  kind: StreetFurnitureKind,
  x: number,
  groundY: number,
  pal: ExteriorPalette
): void {
  switch (kind) {
    case 'hydrant':
      drawHydrant(ctx, x, groundY);
      break;
    case 'utility-box':
      drawUtilityBox(ctx, x, groundY);
      break;
    case 'tree':
      drawTree(ctx, x, groundY, pal);
      break;
    case 'newspaper-box':
      drawNewspaperBox(ctx, x, groundY);
      break;
    case 'cone':
      drawCone(ctx, x, groundY);
      break;
    case 'bollard':
      drawBollard(ctx, x, groundY);
      break;
    case 'fence':
      drawFence(ctx, x, groundY, 30);
      break;
    case 'pipe-coil':
      drawPipeCoil(ctx, x, groundY);
      break;
    case 'warning-sign':
      drawWarningSign(ctx, x, groundY);
      break;
    case 'bench':
      drawBench(ctx, x, groundY);
      break;
    case 'planter-tree':
      drawPlanterTree(ctx, x, groundY, pal);
      break;
    case 'parking-meter':
      drawParkingMeter(ctx, x, groundY);
      break;
    case 'camera-pole':
      drawCameraPole(ctx, x, groundY);
      break;
    case 'hazard-barrel':
      drawHazardBarrel(ctx, x, groundY);
      break;
    case 'caution-sign':
      drawWarningSign(ctx, x, groundY);
      break;
  }
}

export function drawStreetExteriorOverlay(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  groundY: number,
  biome: BiomeKind,
  cameraX: number
): void {
  const pal = getPalette(biome);
  const occupiedRanges: Array<[number, number]> = [];
  for (const b of world.buildings) {
    occupiedRanges.push([b.x - 14, b.x + b.w + 14]);
  }
  for (const p of world.props) occupiedRanges.push([p.x - 20, p.x + 20]);
  for (const c of world.crates) occupiedRanges.push([c.x - 10, c.x + c.w + 10]);
  for (const b of world.barrels) occupiedRanges.push([b.x - 10, b.x + b.w + 10]);
  for (const c of world.containers) occupiedRanges.push([c.x - 12, c.x + c.w + 12]);
  for (const d of world.doors) occupiedRanges.push([d.x - 12, d.x + d.w + 12]);
  for (const s of world.saveRooms) occupiedRanges.push([s.x - 12, s.x + s.w + 12]);
  for (const s of world.shops) occupiedRanges.push([s.x - 18, s.x + 18]);
  for (const c of world.checkpoints) occupiedRanges.push([c.x - 12, c.x + 12]);
  for (const g of world.gates) occupiedRanges.push([g.x - 12, g.x + g.w + 12]);
  for (const p of world.platforms) occupiedRanges.push([p.x - 8, p.x + p.w + 8]);
  for (const s of world.stairs) occupiedRanges.push([Math.min(s.x1, s.x2) - 8, Math.max(s.x1, s.x2) + 8]);

  const placedRanges: Array<[number, number]> = [];
  const visibleBuildings = world.buildings.filter(
    (b) => b.x + b.w > cameraX - 140 && b.x < cameraX + VIEW_W + 140
  );

  for (let i = 0; i < visibleBuildings.length; i++) {
    const b = visibleBuildings[i];
    const kind = getStreetFurnitureKind(biome, getBuildingSeed(b) + i * 31);
    const width = kind === 'tree' || kind === 'planter-tree' || kind === 'fence' ? 28 : 16;
    const candidates = [b.x + b.w + 16, b.x - 16];
    for (const candidate of candidates) {
      if (isStreetPositionFree(candidate, width, occupiedRanges, placedRanges)) {
        drawStreetFurniture(ctx, kind, candidate, groundY, pal);
        placedRanges.push([candidate - width / 2 - 2, candidate + width / 2 + 2]);
        break;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Wet-street reflections and district atmosphere
// ---------------------------------------------------------------------------

export function drawAtmosphericExteriorOverlay(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  groundY: number,
  time: number,
  biome: BiomeKind,
  viewWidth: number
): void {
  if (world.season.rainIntensity > 0.15) {
    for (const light of world.lights) {
      if (!light.labelText || (light.kind !== 'neon' && light.kind !== 'bio')) continue;
      const pulse = 0.5 + 0.5 * Math.sin(time * 2 + light.x * 0.1);
      ctx.globalAlpha = 0.05 + pulse * 0.04;
      ctx.fillStyle = light.color;
      ctx.fillRect(light.x - 1, groundY + 2, 2, 7 + pulse * 2);
      ctx.globalAlpha = 0.03;
      ctx.fillRect(light.x - 4, groundY + 3, 8, 2);
      ctx.globalAlpha = 1;
      const reflection = ctx.createLinearGradient(0, groundY, 0, groundY + 24);
      reflection.addColorStop(0, hexToRgba(light.color, 0.16));
      reflection.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = reflection;
      ctx.fillRect(light.x - 5, groundY, 10, 24);
    }
  }

  if (biome === 'toxic-harbor' || biome === 'dark-metro') {
    const fogColor = biome === 'toxic-harbor' ? '#84cc16' : '#22d3ee';
    ctx.globalAlpha = 0.035;
    ctx.fillStyle = fogColor;
    for (let i = 0; i < 2; i++) {
      const drift = Math.sin(time * 0.25 + i * 1.7) * 18;
      ctx.fillRect(drift, groundY - 18 + i * 8, viewWidth, 12);
    }
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------------------
// Additional distant rooftop parallax layer
// ---------------------------------------------------------------------------

export function getDistantRooftopSlots(camX: number, viewWidth = VIEW_W): DistantRooftopSlot[] {
  const step = 118;
  const parallax = Math.round(camX * 0.28 * 2) / 2;
  const start = Math.floor(parallax / step) * step;
  const slots: DistantRooftopSlot[] = [];
  for (let slotX = start - step; slotX < parallax + viewWidth + step; slotX += step) {
    const slot = Math.floor(slotX / step);
    const variant = Math.abs((slot * 7) % 5);
    slots.push({
      slot,
      x: slotX - parallax,
      width: 66 + (variant % 3) * 14,
      // Tall enough to read above the 0.42x midground wall on three of the five
      // variants, which keeps the parallax stack legible instead of occluded.
      height: 168 + variant * 14,
      variant,
    });
  }
  return slots;
}

const distantRoofCache = new Map<string, HTMLCanvasElement>();

function buildDistantRoofCanvas(
  biome: BiomeKind,
  variant: number,
  width: number,
  height: number,
  accentColor: string
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width * 4;
  canvas.height = height * 4;
  const c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  c.scale(4, 4);
  const pal = EXTERIOR_PALETTES[biome];
  const accent = accentColor;

  c.fillStyle = 'rgba(7, 12, 22, 0.5)';
  c.fillRect(0, 0, width, height);
  c.fillStyle = 'rgba(30, 41, 59, 0.55)';
  c.fillRect(0, 0, width, 2);

  if (biome === 'rainy-alley') {
    const tx = width * 0.24;
    px(c, tx + 2, -2, 1.5, 7, 'rgba(7, 12, 22, 0.7)');
    px(c, tx + width * 0.08, -2, 1.5, 7, 'rgba(7, 12, 22, 0.7)');
    px(c, tx, -9, 12, 6, 'rgba(7, 12, 22, 0.75)');
    px(c, tx + 2, -10, 8, 1, 'rgba(148, 163, 184, 0.16)');
  } else if (biome === 'dark-metro') {
    px(c, width * 0.5 - 2, -12, 4, 12, 'rgba(7, 12, 22, 0.75)');
    px(c, width * 0.5 - 4, -14, 8, 2, 'rgba(30, 41, 59, 0.65)');
  } else if (biome === 'iron-docks') {
    px(c, width * 0.5, -16, 1.5, 16, 'rgba(7, 12, 22, 0.75)');
    px(c, width * 0.5 - 4, -16, 8, 1, 'rgba(30, 41, 59, 0.65)');
  } else if (biome === 'elysee-tower') {
    px(c, width * 0.5 - 1, -18, 2, 18, 'rgba(7, 12, 22, 0.75)');
    px(c, width * 0.5 - 3, -12, 6, 1, 'rgba(30, 41, 59, 0.65)');
  } else {
    px(c, width * 0.5 - 5, -8, 10, 8, 'rgba(7, 12, 22, 0.75)');
    px(c, width * 0.5 - 3, -9, 6, 1, 'rgba(30, 41, 59, 0.65)');
  }

  // Sparse lit windows, deterministic per slot.
  for (let wy = 10; wy < height - 12; wy += 12) {
    for (let wx = 8; wx < width - 8; wx += 14) {
      if (hash01(wx * 7 + wy * 13 + variant * 19) > 0.55) {
        c.globalAlpha = 0.22;
        c.fillStyle = hash01(wx + wy + variant) > 0.8 ? accent : 'rgba(245, 158, 11, 0.18)';
        c.fillRect(wx, wy, 3, 4);
      }
    }
  }
  c.globalAlpha = 1;

  // Rooftop water tank / vent stack silhouettes
  px(c, width * 0.5 - 6, -20, 12, 18, pal.roofDark);
  px(c, width * 0.5 - 4, -21, 8, 2, pal.roofLight);
  px(c, width * 0.5 - 1, -30, 2, 10, pal.metalDark);
  return canvas;
}

export function drawDistantRooftops(
  ctx: CanvasRenderingContext2D,
  camX: number,
  groundY: number,
  biome: BiomeKind,
  accentColor: string,
  time: number
): void {
  const slots = getDistantRooftopSlots(camX);
  for (const slot of slots) {
    const canvas = getDistantRoofCanvas(biome, slot.variant, slot.width, slot.height, accentColor);
    ctx.drawImage(canvas, slot.x, groundY - slot.height, slot.width, slot.height);

    // Slow aviation warning beacon on the tallest distant rooftops.
    if (slot.variant === 2) {
      const blink = 0.5 + 0.5 * Math.sin(time * 1.6 + slot.slot);
      ctx.save();
      ctx.globalAlpha = 0.2 + blink * 0.55;
      px(ctx, slot.x + slot.width * 0.5 - 1, groundY - slot.height - 3, 2, 2, '#ef4444');
      ctx.restore();
    }
  }
}

function getDistantRoofCanvas(
  biome: BiomeKind,
  variant: number,
  width: number,
  height: number,
  accentColor: string
): HTMLCanvasElement {
  const key = `${biome}:${variant}:${width}:${height}:${accentColor}`;
  const cached = distantRoofCache.get(key);
  if (cached) return cached;
  const canvas = buildDistantRoofCanvas(biome, variant, width, height, accentColor);
  distantRoofCache.set(key, canvas);
  return canvas;
}
