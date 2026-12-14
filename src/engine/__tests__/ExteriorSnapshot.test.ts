import { describe, expect, it } from 'vitest';
import { SEASONS } from '../../levels/seasons';
import { createInitialWorld } from '../GameSimulation';
import { ParallaxRenderer } from '../ParallaxRenderer';
import {
  getDistantRooftopSlots,
  getStreetFurnitureKind,
  isStreetPositionFree,
} from '../ExteriorDetails';

// ---------------------------------------------------------------------------
// Headless canvas recorder.
//
// The exterior compositor is canvas-only, so the regression test drives every
// season through a minimal 2D-context stub and asserts the structural
// invariants Phase 4 relies on: full-width ground coverage (no seams), all
// parallax layers present, no degenerate image draws and no NaN geometry.
// ---------------------------------------------------------------------------

interface RectCall {
  x: number;
  y: number;
  w: number;
  h: number;
  color: unknown;
  alpha: number;
}

interface ImageCall {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: number;
}

const HD = 4;
const VIEW_W_PX = 480 * HD;
const VIEW_H_PX = 270 * HD;

class MockCanvas {
  width: number;
  height: number;
  private context?: MockContext;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  getContext(): MockContext {
    if (!this.context) this.context = new MockContext();
    return this.context;
  }
}

class MockContext {
  fillStyle: unknown = '#000000';
  strokeStyle = '#000000';
  lineWidth = 1;
  font = '10px monospace';
  textAlign = 'left';
  globalCompositeOperation = 'source-over';
  imageSmoothingEnabled = false;
  globalAlpha = 1;
  private a = 1;
  private d = 1;
  private e = 0;
  private f = 0;
  private stack: Array<{ fillStyle: unknown; alpha: number; a: number; d: number; e: number; f: number }> = [];
  readonly fillRects: RectCall[] = [];
  readonly imageCalls: ImageCall[] = [];
  readonly texts: string[] = [];

  save(): void {
    this.stack.push({ fillStyle: this.fillStyle, alpha: this.globalAlpha, a: this.a, d: this.d, e: this.e, f: this.f });
  }

  restore(): void {
    const state = this.stack.pop();
    if (state) {
      this.fillStyle = state.fillStyle;
      this.globalAlpha = state.alpha;
      this.a = state.a;
      this.d = state.d;
      this.e = state.e;
      this.f = state.f;
    }
  }

  translate(x: number, y: number): void {
    this.e += x * this.a;
    this.f += y * this.d;
  }

  scale(x: number, y: number): void {
    this.a *= x;
    this.d *= y;
  }

  rotate(): void {}

  beginPath(): void {}
  closePath(): void {}
  moveTo(): void {}
  lineTo(): void {}
  quadraticCurveTo(): void {}
  arc(): void {}
  ellipse(): void {}
  rect(): void {}
  fill(): void {}
  stroke(): void {}
  strokeRect(): void {}
  clearRect(): void {}
  setLineDash(): void {}
  fillRect(x: number, y: number, w: number, h: number): void {
    this.fillRects.push({
      x: x * this.a + this.e,
      y: y * this.d + this.f,
      w: w * this.a,
      h: h * this.d,
      color: this.fillStyle,
      alpha: this.globalAlpha,
    });
  }

  drawImage(image: MockCanvas, x: number, y: number, w = image.width, h = image.height): void {
    const scaledH = h * this.d;
    const isLightmapBlit = x * this.a + this.e === 0 && y * this.d + this.f === 0 && w * this.a === VIEW_W_PX && scaledH === VIEW_H_PX;
    const kind = isLightmapBlit
      ? 0
      : scaledH === 1080
        ? 5
        : scaledH === 712
          ? 2
          : scaledH === 744
            ? 1
            : scaledH >= 660 && scaledH <= 900
              ? 6
              : scaledH === 192
                ? 3
                : 4;
    this.imageCalls.push({ x: x * this.a + this.e, y: y * this.d + this.f, w: w * this.a, h: scaledH, kind });
  }

  createLinearGradient(): { addColorStop: () => void } {
    return { addColorStop: () => void 0 };
  }

  createRadialGradient(): { addColorStop: () => void } {
    return { addColorStop: () => void 0 };
  }

  fillText(text: string): void {
    this.texts.push(text);
  }

  measureText(): { width: number } {
    return { width: 6 };
  }
}

(globalThis as unknown as { document: unknown }).document = {
  createElement: (tag: string) => {
    if (tag === 'canvas') return new MockCanvas(1, 1);
    return { style: {}, setAttribute: () => void 0, appendChild: () => void 0 };
  },
};

function renderSeason(seasonId: keyof typeof SEASONS, camX: number): MockContext {
  const world = createInitialWorld(SEASONS[seasonId]);
  world.cameraX = camX;
  world.cameraY = 0;
  const renderer = new ParallaxRenderer();
  const target = new MockCanvas(960, 540);
  const ctx = (renderer as unknown as { pCtx: MockContext }).pCtx;
  renderer.render(target as unknown as HTMLCanvasElement, world, null, false, 0.016);
  return ctx;
}

function assertFiniteGeometry(ctx: MockContext): void {
  for (const rect of ctx.fillRects) {
    expect(Number.isFinite(rect.x)).toBe(true);
    expect(Number.isFinite(rect.y)).toBe(true);
    expect(Number.isFinite(rect.w)).toBe(true);
    expect(Number.isFinite(rect.h)).toBe(true);
  }
  for (const image of ctx.imageCalls) {
    expect(Number.isFinite(image.x)).toBe(true);
    expect(Number.isFinite(image.y)).toBe(true);
    expect(Math.abs(image.w)).toBeGreaterThan(0);
    expect(image.h).toBeGreaterThan(0);
  }
}

function assertGroundCoverage(ctx: MockContext): void {
  const tiles = ctx.imageCalls.filter((image) => image.kind === 3);
  expect(tiles.length).toBeGreaterThanOrEqual(8);
  const left = Math.min(...tiles.map((tile) => tile.x));
  const right = Math.max(...tiles.map((tile) => tile.x + tile.w));
  expect(left).toBeLessThanOrEqual(1);
  expect(right).toBeGreaterThanOrEqual(VIEW_W_PX - 1);
}

describe('exterior world rendering', () => {
  const districts = [
    ['season1', 1500],
    ['season2', 2450],
    ['season3', 2450],
    ['season4', 2500],
    ['season5', 2500],
  ] as const;

  it('renders every district with complete ground coverage and all parallax layers', () => {
    let neonLabels = 0;
    for (const [seasonId, camX] of districts) {
      const ctx = renderSeason(seasonId, camX);
      assertFiniteGeometry(ctx);
      assertGroundCoverage(ctx);
      expect(ctx.imageCalls.filter((image) => image.kind === 1).length).toBeGreaterThanOrEqual(6);
      expect(ctx.imageCalls.filter((image) => image.kind === 6).length).toBeGreaterThanOrEqual(4);
      expect(ctx.imageCalls.filter((image) => image.kind === 2).length).toBeGreaterThanOrEqual(6);
      expect(ctx.imageCalls.filter((image) => image.kind === 5).length).toBeGreaterThanOrEqual(1);
      expect(ctx.fillRects.length).toBeGreaterThan(500);
      neonLabels += ctx.texts.length;
    }
    expect(neonLabels).toBeGreaterThan(0);
  });

  it('stays structurally sound at multiple camera positions per district', () => {
    for (const seasonId of ['season1', 'season2', 'season3', 'season4', 'season5'] as const) {
      const width = SEASONS[seasonId].worldWidth;
      for (const fraction of [0.15, 0.5, 0.85]) {
        const camX = Math.round(width * fraction);
        const ctx = renderSeason(seasonId, camX);
        assertFiniteGeometry(ctx);
        assertGroundCoverage(ctx);
        expect(ctx.imageCalls.filter((image) => image.kind === 2).length).toBeGreaterThanOrEqual(6);
      }
    }
  });

  it('keeps the distant rooftop layer continuous and above the midground wall', () => {
    for (let camX = 0; camX < 4400; camX += 137) {
      const slots = getDistantRooftopSlots(camX);
      expect(slots.length).toBeGreaterThan(6);
      for (let i = 1; i < slots.length; i++) {
        expect(slots[i].x - slots[i - 1].x).toBeCloseTo(118, 0);
      }
      expect(Math.max(...slots.map((slot) => slot.height))).toBeGreaterThan(178);
    }
  });

  it('places street furniture only where the street is free', () => {
    expect(isStreetPositionFree(100, 16, [[200, 300]], [])).toBe(true);
    expect(isStreetPositionFree(100, 16, [[90, 110]], [])).toBe(false);
    expect(isStreetPositionFree(100, 16, [], [[92, 108]])).toBe(false);
    const kinds = new Set<ReturnType<typeof getStreetFurnitureKind>>();
    for (let seed = 0; seed < 40; seed++) kinds.add(getStreetFurnitureKind('rainy-alley', seed));
    expect(kinds.size).toBeGreaterThan(1);
  });
});
