import {
  BiomeKind,
  BuildingShellDef,
  DoorDef,
  EnemyEntity,
  PickupItem,
  Platform,
  PlayerState,
  SaveRoomDef,
  SearchableContainer,
  ShopStationDef,
  StaircaseDef,
  StreetPropDef,
} from '../types/game';
import {
  drawBuildingDoorHD,
  drawBuildingShellHD,
  drawDetectiveHD,
  drawEnemyHD,
  drawPlatformWithSupportHD,
  drawPropHD,
  drawSaveRoomHD,
  drawSearchableContainerHD,
  drawShopStationHD,
  drawStaircaseHD,
  getBarrelSpriteHD,
  getBurnedCarSpriteHD,
  getCrateSpriteHD,
  getDumpsterSpriteHD,
  getPickupSpriteHD,
  getPoliceCarSpriteHD,
  getVendingSpriteHD,
} from './PixelSpritesHD';

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function hash2d(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export interface BiomeAtlas {
  groundTile: HTMLCanvasElement;
  groundTiles: HTMLCanvasElement[];
  midBuildings: HTMLCanvasElement[];
  farSilhouettes: HTMLCanvasElement[];
  fgStamps: HTMLCanvasElement[];
}

interface BiomePalette {
  top: string;
  curb: string;
  base: string;
  dark: string;
  speck: string;
  highlight: string;
  neonA: string;
  neonB: string;
  masonryA: string;
  masonryB: string;
  masonryC: string;
  masonryShade: string;
  masonryRim: string;
  farBody: string;
  farRim: string;
}

const BIOME_PALETTES: Record<BiomeKind, BiomePalette> = {
  'rainy-alley': {
    top: '#465670',
    curb: '#2d374c',
    base: '#191f2b',
    dark: '#0c1018',
    speck: '#293347',
    highlight: '#8295b0',
    neonA: '#f59e0b',
    neonB: '#38bdf8',
    masonryA: '#1d2536',
    masonryB: '#291e25',
    masonryC: '#1a2829',
    masonryShade: '#101521',
    masonryRim: '#415373',
    farBody: '#0f1728',
    farRim: '#1f2e4a',
  },
  'dark-metro': {
    top: '#364d54',
    curb: '#213136',
    base: '#141f23',
    dark: '#091013',
    speck: '#24363d',
    highlight: '#5e8792',
    neonA: '#14b8a6',
    neonB: '#eab308',
    masonryA: '#132026',
    masonryB: '#18242b',
    masonryC: '#101b21',
    masonryShade: '#0a1316',
    masonryRim: '#2a4650',
    farBody: '#091116',
    farRim: '#152a33',
  },
  'iron-docks': {
    top: '#5d4d44',
    curb: '#3b302a',
    base: '#231d1a',
    dark: '#130f0e',
    speck: '#362c27',
    highlight: '#96725a',
    neonA: '#f97316',
    neonB: '#38bdf8',
    masonryA: '#261b18',
    masonryB: '#22242b',
    masonryC: '#2b2019',
    masonryShade: '#160f0d',
    masonryRim: '#5f4338',
    farBody: '#1a1110',
    farRim: '#33201c',
  },
  'elysee-tower': {
    top: '#634b76',
    curb: '#3c2a4a',
    base: '#1d1426',
    dark: '#0f0916',
    speck: '#342445',
    highlight: '#facc15',
    neonA: '#a855f7',
    neonB: '#facc15',
    masonryA: '#231730',
    masonryB: '#1d1c33',
    masonryC: '#2b1936',
    masonryShade: '#130b1b',
    masonryRim: '#624087',
    farBody: '#160d21',
    farRim: '#321c4a',
  },
  'toxic-harbor': {
    top: '#5d3840',
    curb: '#3b2127',
    base: '#1e1216',
    dark: '#0e070a',
    speck: '#331e25',
    highlight: '#ef4444',
    neonA: '#f43f5e',
    neonB: '#22d3ee',
    masonryA: '#241319',
    masonryB: '#1f1821',
    masonryC: '#2b1619',
    masonryShade: '#13080c',
    masonryRim: '#6d2f3e',
    farBody: '#1a0b10',
    farRim: '#381722',
  },
};

export class PixelArtAtlas {
  private biomes = new Map<BiomeKind, BiomeAtlas>();
  public crateSprite: HTMLCanvasElement;
  public barrelSprite: HTMLCanvasElement;
  public ammoSprite: HTMLCanvasElement;
  public medkitSprite: HTMLCanvasElement;
  public clueSprite: HTMLCanvasElement;
  public cashSprite: HTMLCanvasElement;
  public burnedCarSprite: HTMLCanvasElement;
  public policeCarSprite: HTMLCanvasElement;
  public dumpsterSprite: HTMLCanvasElement;
  public vendingSprite: HTMLCanvasElement;

  constructor() {
    this.crateSprite = getCrateSpriteHD();
    this.barrelSprite = getBarrelSpriteHD();
    this.ammoSprite = getPickupSpriteHD('ammo-revolver');
    this.medkitSprite = getPickupSpriteHD('medkit');
    this.clueSprite = getPickupSpriteHD('clue' as PickupItem['kind']);
    this.cashSprite = getPickupSpriteHD('cash-stash');
    this.burnedCarSprite = getBurnedCarSpriteHD();
    this.policeCarSprite = getPoliceCarSpriteHD();
    this.dumpsterSprite = getDumpsterSpriteHD();
    this.vendingSprite = getVendingSpriteHD();
  }

  public getPickupSprite(kind: PickupItem['kind']): HTMLCanvasElement {
    return getPickupSpriteHD(kind);
  }

  public getBiome(biome: BiomeKind): BiomeAtlas {
    let atlas = this.biomes.get(biome);
    if (!atlas) {
      atlas = this.buildBiomeAtlas(biome);
      this.biomes.set(biome, atlas);
    }
    return atlas;
  }

  private buildGroundTileVariant(biome: BiomeKind, variant: number): HTMLCanvasElement {
    // 4x ultra-fine ground tile: 256x192 covering 64x48 world units
    const w = 256;
    const h = 192;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const pal = BIOME_PALETTES[biome];

    ctx.fillStyle = pal.base;
    ctx.fillRect(0, 0, w, h);

    // Sidewalk stone curb top + bevel + gutter shadow
    ctx.fillStyle = pal.top;
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = pal.highlight;
    ctx.fillRect(0, 0, w, 4);
    ctx.fillStyle = pal.curb;
    ctx.fillRect(0, 18, w, 6);
    ctx.fillStyle = pal.dark;
    ctx.fillRect(0, 24, w, 4);

    // Dense 1px asphalt pebble grain (skip expensive double loop? 256*164=41984 cached once!)
    for (let y = 28; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const r = hash2d(x, y, biome.length * 131 + variant * 97 + 17);
        if (r < 0.24) {
          ctx.fillStyle = pal.dark;
          ctx.fillRect(x, y, 1, 1);
        } else if (r > 0.85) {
          ctx.fillStyle = pal.speck;
          ctx.fillRect(x, y, 1, 1);
        } else if (r > 0.97) {
          ctx.fillStyle = pal.highlight;
          ctx.globalAlpha = 0.26;
          ctx.fillRect(x, y, 1, 1);
          ctx.globalAlpha = 1;
        }
      }
    }

    if (biome === 'rainy-alley') {
      // Sidewalk slab joints with chamfer highlights
      for (let x = 0; x < w; x += 48) {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x, 0, 2, 24);
        ctx.fillStyle = pal.highlight;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x + 2, 2, 2, 16);
        ctx.globalAlpha = 1;
      }
      if (variant % 2 === 0) {
        ctx.fillStyle = 'rgba(234, 179, 8, 0.36)';
        ctx.fillRect(20, 68, 60, 6);
        ctx.fillRect(148, 68, 60, 6);
      } else {
        for (let cy = 36; cy < 116; cy += 20) {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
          ctx.fillRect(72, cy, 68, 8);
        }
      }
      if (variant === 0) {
        // Storm sewer drain grate with iron bars
        ctx.fillStyle = '#070a10';
        ctx.fillRect(108, 16, 38, 8);
        for (let gx = 112; gx < 142; gx += 6) {
          ctx.fillStyle = '#475569';
          ctx.fillRect(gx, 17, 2, 6);
        }
      } else if (variant === 1) {
        // Detailed riveted street manhole cover & hairline cracks
        ctx.fillStyle = '#2d3748';
        ctx.fillRect(44, 84, 38, 16);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(48, 86, 30, 12);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(52, 91, 22, 2);
        ctx.fillRect(62, 87, 2, 10);
        ctx.fillStyle = '#070a10';
        ctx.fillRect(82, 90, 24, 1);
        ctx.fillRect(106, 91, 14, 1);
      } else if (variant === 2) {
        // Discarded noir newspaper headline + wet leaves
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(36, 30, 16, 11);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(38, 32, 10, 2);
        ctx.fillStyle = '#475569';
        ctx.fillRect(38, 36, 12, 1);
        ctx.fillRect(38, 38, 8, 1);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(176, 26, 6, 4);
        ctx.fillRect(192, 34, 4, 4);
      } else {
        // Asphalt pothole patch + iridescent oil slick
        ctx.fillStyle = '#0a0e15';
        ctx.fillRect(124, 44, 52, 20);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(128, 48, 44, 12);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.fillRect(136, 52, 24, 4);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
        ctx.fillRect(142, 54, 14, 3);
      }
    } else if (biome === 'dark-metro') {
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(0, 2, w, 6);
      for (let x = 0; x < w; x += 8) {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(x, 2, 4, 2);
      }
      ctx.fillStyle = '#64748b';
      ctx.fillRect(0, 12, w, 4);
      for (let x = 6; x < w; x += 24) {
        ctx.fillStyle = '#291c14';
        ctx.fillRect(x, 16, 14, 8);
      }
      if (variant === 1) {
        ctx.fillStyle = '#14b8a6';
        ctx.fillRect(40, 52, 36, 16);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(44, 54, 28, 12);
      } else if (variant === 2) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(20, 88, 192, 6);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(68, 88, 28, 6);
      }
    } else if (biome === 'iron-docks') {
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = variant === 2 && x % 48 === 0 ? '#7f1d1d' : '#d97706';
        ctx.fillRect(x, 4, 12, 10);
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(x + 12, 4, 12, 10);
      }
      for (let x = 0; x < w; x += 64) {
        ctx.fillStyle = '#0f0c0b';
        ctx.fillRect(x, 28, 2, h - 28);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(x + 6, 36, 4, 4);
        ctx.fillRect(x + 54, 36, 4, 4);
      }
      if (variant === 1 || variant === 3) {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(84, 56, 72, 24);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(88, 60, 64, 16);
      }
    } else if (biome === 'elysee-tower') {
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(0, 14, w, 4);
      for (let x = 0; x < w; x += 64) {
        ctx.fillStyle = '#3b284f';
        ctx.fillRect(x, 28, 2, h - 28);
        if (variant % 2 === 0) {
          ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
          ctx.fillRect(x + 4, 32, 56, 2);
        }
      }
      if (variant === 2) {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.25)';
        ctx.fillRect(56, 48, 88, 32);
      }
    } else if (biome === 'toxic-harbor') {
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = '#0c0608';
        ctx.fillRect(x, 0, 2, h);
        ctx.fillStyle = '#475569';
        ctx.fillRect(x + 6, 8, 4, 4);
        ctx.fillRect(x + 22, 8, 4, 4);
      }
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 16, w, 6);
      if (variant === 1) {
        ctx.fillStyle = 'rgba(132, 204, 22, 0.28)';
        ctx.fillRect(32, 36, 64, 24);
      } else if (variant === 3) {
        ctx.fillStyle = '#475569';
        for (let cx = 40; cx < 180; cx += 12) {
          ctx.fillRect(cx, 48, 8, 4);
        }
      }
    }

    return c;
  }

  private buildFarSilhouetteVariant(biome: BiomeKind, i: number): HTMLCanvasElement {
    // 4x Ultra-Fine Horizon Skyline: 384x640 covering 96x160 world units
    const w = 384;
    const h = 640;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const pal = BIOME_PALETTES[biome];

    const style = i % 6;
    const bw = 180 + (i % 3) * 56;
    const bh = 312 + ((i * 37) % 210);
    const bx = 20 + (i % 2) * 16;
    const by = h - bh;

    if (biome === 'toxic-harbor' && style === 1) {
      ctx.fillStyle = pal.farBody;
      ctx.fillRect(16, h - 156, 348, 156);
      ctx.fillRect(52, h - 244, 124, 88);
      ctx.fillRect(92, h - 312, 28, 68);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(100, h - 320, 10, 8);
      ctx.fillStyle = '#fca5a5';
      ctx.fillRect(72, h - 216, 20, 10);
      ctx.fillRect(108, h - 216, 20, 10);
      return c;
    }

    if (style === 4) {
      ctx.fillStyle = pal.farBody;
      ctx.fillRect(28, h - 440, 136, 440);
      ctx.fillRect(196, h - 510, 152, 510);
      ctx.fillRect(48, h - 492, 96, 52);
      ctx.fillRect(228, h - 564, 88, 54);
      ctx.fillStyle = pal.farRim;
      ctx.fillRect(92, h - 570, 8, 78);
      ctx.fillRect(268, h - 620, 8, 56);
      ctx.fillStyle = pal.neonA;
      ctx.fillRect(268, h - 624, 8, 8);
    } else if (style === 5) {
      ctx.fillStyle = pal.farBody;
      ctx.fillRect(36, h - 280, 300, 280);
      ctx.fillRect(68, h - 472, 36, 192);
      ctx.fillRect(144, h - 512, 40, 232);
      ctx.fillRect(244, h - 392, 64, 112);
      ctx.fillStyle = pal.farRim;
      ctx.fillRect(68, h - 472, 36, 8);
      ctx.fillRect(144, h - 512, 40, 8);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(76, h - 512, 24, 36);
      ctx.fillRect(152, h - 556, 28, 40);
    } else {
      ctx.fillStyle = pal.farBody;
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = pal.farRim;
      ctx.fillRect(bx, by, bw, 6);
      ctx.fillRect(bx, by, 6, bh);
      if (style === 0 || style === 2) {
        ctx.fillRect(bx + 44, by - 72, 6, 72);
        ctx.fillRect(bx + 30, by - 44, 34, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx + 44, by - 78, 6, 6);
      } else if (style === 3) {
        ctx.fillStyle = pal.farBody;
        ctx.fillRect(bx + 28, by - 32, bw - 56, 32);
        ctx.fillRect(bx + 60, by - 64, bw - 120, 32);
        ctx.fillStyle = pal.neonB;
        ctx.fillRect(bx + 60, by - 68, bw - 120, 4);
      }
    }

    // Crisp micro skyscraper windows (2x finer!)
    for (let wy = Math.max(80, by + 24); wy < h - 48; wy += 18) {
      for (let wx = bx + 16; wx < bx + bw - 18; wx += 14) {
        const r = hash2d(wx, wy, i * 19 + 7);
        if (r > 0.70) {
          ctx.fillStyle = r > 0.9 ? pal.neonA : r > 0.82 ? pal.neonB : '#64748b';
          ctx.fillRect(wx, wy, 5, 9);
        }
      }
    }

    return c;
  }

  private buildMidBuildingVariant(biome: BiomeKind, idx: number): HTMLCanvasElement {
    // 4x ULTRA-DETAIL ARCHITECTURE: 448x712 covering 112x178 world units!
    const w = 448;
    const h = 712;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const pal = BIOME_PALETTES[biome];

    const heights = [556, 448, 508, 608, 464, 572, 412, 520, 480, 588];
    const widths = [388, 356, 376, 396, 408, 368, 412, 352, 380, 392];
    const bh = heights[idx % heights.length];
    const bw = widths[idx % widths.length];
    const bx = Math.round((w - bw) / 2);
    const by = h - bh;

    const wallColor = idx % 3 === 0 ? pal.masonryA : idx % 3 === 1 ? pal.masonryB : pal.masonryC;
    const shade = pal.masonryShade;
    const rim = pal.masonryRim;

    // Facade base
    ctx.fillStyle = wallColor;
    ctx.fillRect(bx, by, bw, bh);

    // True fine-brick & mortar masonry + gritty peeling plaster & soot grime pass
    for (let py = by + 10; py < h; py += 2) {
      for (let px = bx + 8; px < bx + bw - 8; px += 2) {
        const r = hash2d(px, py, idx * 47 + 29);
        if (idx % 3 === 0 || biome === 'rainy-alley' || biome === 'elysee-tower') {
          if (py % 14 === 0 || (px + (Math.floor(py / 14) % 2) * 14) % 28 === 0) {
            if (r < 0.72) {
              ctx.fillStyle = shade;
              ctx.fillRect(px, py, 2, 2);
            }
          } else if (r > 0.89) {
            ctx.fillStyle = rim;
            ctx.fillRect(px, py, 2, 2);
          }
        } else {
          if (px % 20 === 0 || py % 26 === 0 || r < 0.14) {
            ctx.fillStyle = shade;
            ctx.fillRect(px, py, 2, 2);
          } else if (r > 0.91) {
            ctx.fillStyle = rim;
            ctx.fillRect(px, py, 2, 2);
          }
        }
      }
    }

    // Weathered stucco / peeling plaster patches + damp rain streaks down brickwork
    for (let pIdx = 0; pIdx < 4; pIdx++) {
      const px0 = bx + 30 + ((pIdx * 89 + idx * 31) % Math.max(40, bw - 120));
      const py0 = by + 48 + ((pIdx * 113 + idx * 19) % Math.max(40, bh - 190));
      const pw = 48 + (pIdx % 3) * 26;
      const ph = 30 + (pIdx % 2) * 22;
      ctx.fillStyle = 'rgba(72, 78, 70, 0.24)';
      ctx.fillRect(px0 + 6, py0, pw - 12, 8);
      ctx.fillRect(px0, py0 + 8, pw, ph - 16);
      ctx.fillRect(px0 + 4, py0 + ph - 8, pw - 16, 8);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(px0 + 4, py0 + ph, pw - 16, 3);
    }
    // Deep roof cornice overhang shadow & rain grime streaks
    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.fillRect(bx, by + 16, bw, 18);
    for (let sx = bx + 24; sx < bx + bw - 24; sx += 44) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.fillRect(sx, by + 18, 8, 56 + (sx % 40));
    }

    // Rainwater streak marks down facade + cornice molding
    for (let sx = bx + 32; sx < bx + bw - 32; sx += 68) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.fillRect(sx, by + 16, 4, 64);
    }
    ctx.fillStyle = shade;
    ctx.fillRect(bx + bw - 18, by + 12, 18, bh - 12);
    ctx.fillStyle = rim;
    ctx.fillRect(bx - 8, by, bw + 16, 12);
    ctx.fillStyle = shade;
    ctx.fillRect(bx - 8, by + 12, bw + 16, 6);

    const kind = idx % 10;

    // BIOME-SPECIFIC ARCHITECTURAL VARIATIONS so Docks, Metro, Tower & Toxic Harbor feel truly distinct!
    if (biome === 'iron-docks' && (kind === 1 || kind === 2 || kind === 4 || kind === 7)) {
      if (kind === 1 || kind === 7) {
        // Stacked Corrugated Shipping Containers (Red & Blue & Mustard)
        const colors = ['#7f1d1d', '#1e3a8a', '#854d0e'];
        for (let row = 0; row < 3; row++) {
          const cy = h - 104 - row * 102;
          const cc = colors[(row + kind) % 3];
          ctx.fillStyle = cc;
          ctx.fillRect(bx + 16, cy, bw - 32, 98);
          ctx.fillStyle = 'rgba(0,0,0,0.32)';
          for (let rx = bx + 28; rx < bx + bw - 36; rx += 18) {
            ctx.fillRect(rx, cy + 6, 7, 86);
          }
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(bx + 14, cy, bw - 28, 6);
        }
      } else {
        // Giant Steel Gantry Crane & Industrial Smokestacks
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx + 44, by - 88, 22, bh + 88);
        ctx.fillRect(bx + bw - 68, by - 88, 22, bh + 88);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(bx - 16, by - 64, bw + 32, 20);
        ctx.fillStyle = '#eab308';
        ctx.fillRect(bx + 80, by - 54, 14, 14);
        ctx.fillStyle = '#475569';
        ctx.fillRect(bx + 86, by - 40, 4, 150);
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx + 54, by + 110, 68, 48);
      }
      // Early return cleanly avoids drawing city apartment windows on shipping containers!
      return c;
    }

    if (biome === 'toxic-harbor' && (kind === 1 || kind === 2 || kind === 4 || kind === 5)) {
      if (kind === 1 || kind === 4) {
        // Biohazard Spherical Chemical Tanks + Red Piping + Warning Band
        ctx.fillStyle = '#1e1b24';
        ctx.fillRect(bx + 20, h - 220, bw - 40, 220);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(bx + 44, by + 110, bw - 88, h - by - 140);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(bx + 64, by + 124, 34, h - by - 164);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(bx + 44, h - 180, bw - 88, 12);
        ctx.fillStyle = '#090d14';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('QUARANTINE', bx + bw / 2, h - 150);
      } else {
        // Coastal Lighthouse / Watchtower Beacon & Tanker Mast
        ctx.fillStyle = '#27141a';
        ctx.fillRect(bx + bw / 2 - 42, by - 40, 84, bh + 40);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(bx + bw / 2 - 46, by - 68, 92, 28);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(bx + bw / 2 - 22, by - 62, 44, 16);
      }
      return c;
    }

    if (biome === 'dark-metro' && (kind === 1 || kind === 2 || kind === 4 || kind === 5)) {
      // Concrete Vaulted Metro Tunnel Pillars + Giant Ventilation Fan + Stalled Subway Car
      ctx.fillStyle = '#0c1317';
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#1e2c33';
      ctx.fillRect(bx + 18, by, 34, bh);
      ctx.fillRect(bx + bw - 52, by, 34, bh);
      if (kind === 2 || kind === 5) {
        // Giant Tunnel Ventilation Turbine
        const fx = bx + bw / 2;
        const fy = h - 230;
        ctx.fillStyle = '#080e11';
        ctx.beginPath();
        ctx.arc(fx, fy, 74, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(fx - 64, fy - 8, 128, 16);
        ctx.fillRect(fx - 8, fy - 64, 16, 128);
      } else {
        // Subway Station Platform Tile Mosaic + SECTOR B Sign
        ctx.fillStyle = '#0f766e';
        ctx.fillRect(bx + 68, h - 280, bw - 136, 36);
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('METRO SEC-B', bx + bw / 2, h - 256);
      }
      return c;
    }

    if (biome === 'elysee-tower' && (kind === 1 || kind === 2 || kind === 4 || kind === 7)) {
      // Sleek Glass Curtain-Wall Bio-Laboratory Facade + Illuminated Serum Columns
      ctx.fillStyle = '#130b1c';
      ctx.fillRect(bx, by, bw, bh);
      for (let gx = bx + 20; gx < bx + bw - 36; gx += 48) {
        ctx.fillStyle = '#1e1b4b';
        ctx.fillRect(gx, by + 24, 38, bh - 44);
        ctx.fillStyle = 'rgba(168, 85, 247, 0.24)';
        ctx.fillRect(gx + 4, by + 32, 30, bh - 60);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(gx, by + 24, 38, 3);
      }
      return c;
    }

    if (kind === 0) {
      // 0: RAVENPORT POLICE PRECINCT 14 (Glass Doors, Notice Board, Blue Lanterns, Roof Dish)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx + 52, h - 136, bw - 104, 136);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(bx + 52, h - 152, bw - 104, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PRECINCT 14', bx + bw / 2, h - 139);
      // Double glass police precinct entrance & barred side window
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx + bw / 2 - 36, h - 98, 72, 98);
      ctx.fillStyle = '#082f49';
      ctx.fillRect(bx + bw / 2 - 30, h - 90, 26, 52);
      ctx.fillRect(bx + bw / 2 + 4, h - 90, 26, 52);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(bx + bw / 2 - 8, h - 54, 4, 14);
      ctx.fillRect(bx + bw / 2 + 4, h - 54, 4, 14);
      // Blue precinct lamps
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx + 62, h - 116, 12, 16);
      ctx.fillRect(bx + bw - 74, h - 116, 12, 16);
      // Rooftop comms tower
      ctx.fillStyle = rim;
      ctx.fillRect(bx + 84, by - 72, 8, 72);
      ctx.fillRect(bx + 60, by - 52, 56, 6);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx + 84, by - 80, 8, 8);
    } else if (kind === 1) {
      // 1: NIGHT PHARMACY (Illuminated Apothecary Shelves + Neon Green Cross)
      ctx.fillStyle = '#090d14';
      ctx.fillRect(bx + 36, h - 132, bw - 72, 132);
      ctx.fillStyle = '#134e4a';
      ctx.fillRect(bx + 44, h - 124, bw - 88, 104);
      for (let sy = h - 108; sy < h - 36; sy += 28) {
        ctx.fillStyle = '#334155';
        ctx.fillRect(bx + 52, sy, bw - 104, 4);
        for (let bx2 = bx + 60; bx2 < bx + bw - 72; bx2 += 24) {
          ctx.fillStyle = bx2 % 48 === 0 ? '#34d399' : '#e2e8f0';
          ctx.fillRect(bx2, sy - 14, 10, 14);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(bx2 + 2, sy - 10, 6, 4);
        }
      }
      ctx.fillStyle = '#052e16';
      ctx.fillRect(bx + bw - 88, by + 128, 56, 56);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.strokeRect(bx + bw - 86, by + 130, 52, 52);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(bx + bw - 68, by + 136, 16, 40);
      ctx.fillRect(bx + bw - 80, by + 148, 40, 16);
    } else if (kind === 2) {
      // 2: JAZZ BAR & NOIR CLUB (Vertical Neon Blade Sign + Striped Canopy + Double Oak Doors)
      for (let sx = bx + 32; sx < bx + bw - 32; sx += 28) {
        ctx.fillStyle = (sx / 28) % 2 === 0 ? '#991b1b' : '#1e293b';
        ctx.fillRect(sx, h - 144, 28, 28);
      }
      ctx.fillStyle = '#090b12';
      ctx.fillRect(bx + 48, h - 116, bw - 96, 116);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.34)';
      ctx.fillRect(bx + 64, h - 100, bw - 128, 84);
      // Warm Jazz Silhouette & Saxophone Neon Logo
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(bx + bw / 2 - 4, h - 84, 6, 36);
      ctx.fillRect(bx + bw / 2 + 2, h - 54, 12, 8);
      // Vertical Neon Blade Sign
      ctx.fillStyle = '#07090f';
      ctx.fillRect(bx + 16, by + 64, 44, 168);
      ctx.strokeStyle = pal.neonA;
      ctx.lineWidth = 4;
      ctx.strokeRect(bx + 18, by + 66, 40, 164);
      ctx.fillStyle = pal.neonA;
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ['J', 'A', 'Z', 'Z'].forEach((ch, li) => ctx.fillText(ch, bx + 38, by + 100 + li * 34));
    } else if (kind === 3) {
      // 3: TENEMENT APARTMENTS (Water Tower + Fire Escape + Hanging Laundry Line!)
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx + 64, by - 64, 8, 64);
      ctx.fillRect(bx + 124, by - 64, 8, 64);
      ctx.fillRect(bx + 68, by - 40, 60, 6);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(bx + 52, by - 128, 92, 64);
      ctx.fillStyle = '#451a03';
      ctx.fillRect(bx + 52, by - 104, 92, 6);
      ctx.fillRect(bx + 52, by - 80, 92, 6);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx + 48, by - 148, 100, 20);
      // Fire escape balconies & ladders
      ctx.fillStyle = '#0b0f17';
      for (let fy = by + 96; fy < h - 160; fy += 96) {
        ctx.fillRect(bx + bw - 96, fy, 84, 8);
        ctx.fillRect(bx + bw - 96, fy - 24, 84, 4);
        for (let rx = bx + bw - 92; rx < bx + bw - 16; rx += 14) {
          ctx.fillRect(rx, fy - 24, 4, 24);
        }
        ctx.fillRect(bx + bw - 68, fy + 8, 6, 88);
      }
      // Laundry line strung across upper stories!
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx + 36, by + 150, 200, 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(bx + 64, by + 152, 22, 26);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx + 104, by + 152, 18, 22);
      ctx.fillStyle = '#f87171';
      ctx.fillRect(bx + 144, by + 152, 20, 24);
    } else if (kind === 4) {
      // 4: METRO CINEMA (Lit Bulb Marquee + Film Posters + Ticket Booth)
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(bx + 24, h - 168, bw - 48, 48);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(bx + 36, h - 156, bw - 72, 24);
      ctx.fillStyle = '#991b1b';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('METRO CINEMA', bx + bw / 2, h - 138);
      for (let lx = bx + 28; lx < bx + bw - 28; lx += 16) {
        ctx.fillStyle = (lx / 16) % 3 === 0 ? '#475569' : '#fde047';
        ctx.fillRect(lx, h - 166, 6, 6);
        ctx.fillRect(lx, h - 128, 6, 6);
      }
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(bx + 44, h - 100, 52, 72);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(bx + 50, h - 94, 40, 60);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx + 112, h - 108, bw - 224, 108);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(bx + bw - 96, h - 94, 40, 60);
    } else if (kind === 5) {
      // 5: BANK & CLOCK TOWER (Fluted Columns + Detailed Clock Numerals & Hands)
      for (let cx = bx + 32; cx < bx + bw - 32; cx += 84) {
        ctx.fillStyle = rim;
        ctx.fillRect(cx, by + 36, 24, bh - 36);
        ctx.fillStyle = shade;
        ctx.fillRect(cx + 18, by + 36, 6, bh - 36);
        ctx.fillRect(cx + 6, by + 36, 4, bh - 36);
      }
      const clkX = bx + bw / 2;
      const clkY = by + 88;
      ctx.fillStyle = '#090d14';
      ctx.beginPath();
      ctx.arc(clkX, clkY, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 6;
      ctx.stroke();
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(clkX + Math.cos(ang) * 34 - 2, clkY + Math.sin(ang) * 34 - 2, 4, 4);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(clkX - 2, clkY - 28, 4, 30);
      ctx.fillRect(clkX, clkY - 2, 22, 4);
    } else if (kind === 6) {
      // 6: INDUSTRIAL GARAGE (Sawtooth Roof + Corrugated Shutters + Exterior Pipes)
      ctx.fillStyle = rim;
      for (let rx = bx; rx < bx + bw - 40; rx += 96) {
        ctx.fillRect(rx, by - 32, 88, 32);
        ctx.fillStyle = '#38bdf8';
        ctx.globalAlpha = 0.24;
        ctx.fillRect(rx + 56, by - 24, 24, 16);
        ctx.globalAlpha = 1;
        ctx.fillStyle = rim;
      }
      for (let gx = bx + 36; gx < bx + bw - 140; gx += 152) {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(gx, h - 152, 124, 152);
        for (let sy = h - 144; sy < h - 8; sy += 12) {
          ctx.fillStyle = sy % 24 === 0 ? '#334155' : '#475569';
          ctx.fillRect(gx + 6, sy, 112, 8);
        }
      }
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + bw - 48, by + 36, 20, bh - 72);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx + bw - 44, by + 44, 4, bh - 88);
    } else if (kind === 7) {
      // 7: LOAN & PAWN SHOP
      ctx.fillStyle = '#090b10';
      ctx.fillRect(bx + 36, h - 124, bw - 72, 124);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(bx + 44, h - 116, 112, 92);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(bx + 56, h - 156, 144, 28);
      ctx.fillStyle = '#090b10';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('LOAN & PAWN', bx + 128, h - 137);
    } else if (kind === 8) {
      // 8: PUMPING STATION / BIO TOWER (Pressure Vessels + Steel Hatch + Warning Stripe)
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx + 32, by + 56, 68, bh - 96);
      ctx.fillStyle = '#334155';
      ctx.fillRect(bx + 40, by + 64, 20, bh - 112);
      ctx.fillStyle = '#0f766e';
      ctx.fillRect(bx + 28, by + 116, 76, 12);
      ctx.fillRect(bx + 28, by + 236, 76, 12);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(bx + 140, h - 116, 96, 116);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(bx + 148, h - 108, 80, 108);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(bx + 148, h - 128, 80, 8);
    } else {
      // 9: CORNER HIGHRISE WITH LIT ROOFTOP BILLBOARD & FLOODLIGHTS
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx + 48, by - 92, 10, 92);
      ctx.fillRect(bx + bw - 58, by - 92, 10, 92);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(bx + 36, by - 104, bw - 72, 72);
      ctx.strokeStyle = pal.neonB;
      ctx.lineWidth = 4;
      ctx.strokeRect(bx + 38, by - 102, bw - 76, 68);
      // Overhead billboard floodlight fixtures
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx + 76, by - 114, 16, 8);
      ctx.fillRect(bx + bw - 92, by - 114, 16, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(bx + 80, by - 108, 8, 4);
      ctx.fillRect(bx + bw - 88, by - 108, 8, 4);
      ctx.fillStyle = pal.neonB;
      ctx.font = 'bold 21px monospace';
      ctx.textAlign = 'center';
      const billTitle =
        biome === 'elysee-tower'
          ? 'ELYSIUM CORP'
          : biome === 'toxic-harbor'
          ? 'PORT ARKH-9'
          : biome === 'iron-docks'
          ? 'MORO FREIGHT'
          : 'RAVENPORT';
      ctx.fillText(billTitle, bx + bw / 2, by - 60);
    }

    // 4x Detailed Upper Windows (sills, muntins, blinds, curtains, potted plants, AC units!)
    const winStartY = by + 52;
    const winEndY = h - 184;
    const stepX = kind === 5 ? 84 : 76;
    for (let wy = winStartY; wy < winEndY; wy += 84) {
      for (let wx = bx + 40; wx < bx + bw - 68; wx += stepX) {
        if (kind === 5 && wy < by + 152 && Math.abs(wx - (bx + bw / 2 - 24)) < 72) continue;
        if (kind === 8 && wx < bx + 116) continue;

        ctx.fillStyle = rim;
        ctx.fillRect(wx - 4, wy - 6, 52, 6);
        ctx.fillRect(wx - 4, wy + 58, 52, 6);
        ctx.fillStyle = '#07090e';
        ctx.fillRect(wx, wy, 44, 56);

        const lit = hash2d(wx, wy, idx * 31 + 51);
        if (lit > 0.56) {
          ctx.fillStyle = lit > 0.8 ? pal.neonA : pal.neonB;
          ctx.globalAlpha = 0.34;
          ctx.fillRect(wx + 4, wy + 4, 36, 48);
          // Venetian blind horizontal slats inside lit windows (gritty noir texture)
          ctx.globalAlpha = 0.32;
          ctx.fillStyle = '#090b10';
          for (let bs = wy + 6; bs < wy + 48; bs += 6) {
            ctx.fillRect(wx + 4, bs, 36, 2);
          }
          ctx.fillRect(wx + 4, wy + 4, 10, 48); // drape curtain inside room
          ctx.globalAlpha = 1;
        } else if (lit < 0.18) {
          // Wooden boarded-up window planks
          ctx.fillStyle = '#57361d';
          ctx.fillRect(wx - 2, wy + 12, 48, 8);
          ctx.fillRect(wx - 2, wy + 36, 48, 8);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(wx + 2, wy + 14, 2, 2);
          ctx.fillRect(wx + 40, wy + 14, 2, 2);
        }

        if (lit > 0.44 && lit < 0.51) {
          // Detailed Window AC Unit with fan louvers
          ctx.fillStyle = '#475569';
          ctx.fillRect(wx + 6, wy + 38, 32, 20);
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(wx + 10, wy + 42, 24, 12);
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(wx + 12, wy + 45, 20, 2);
          ctx.fillRect(wx + 12, wy + 49, 20, 2);
        }

        ctx.fillStyle = rim;
        ctx.fillRect(wx + 20, wy, 4, 56);
        ctx.fillRect(wx, wy + 26, 44, 4);
      }
    }

    // Drainpipe with wall brackets + telegraph anchor
    ctx.fillStyle = '#0b0e16';
    ctx.fillRect(bx + 12, by + 20, 8, bh - 20);
    for (let cy = by + 40; cy < h - 40; cy += 70) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(bx + 10, cy, 12, 4);
    }
    ctx.fillStyle = '#0b0e16';
    ctx.fillRect(bx + bw, by + 44, 48, 4);

    return c;
  }

  private buildBiomeAtlas(biome: BiomeKind): BiomeAtlas {
    const groundTiles: HTMLCanvasElement[] = [];
    for (let v = 0; v < 4; v++) {
      groundTiles.push(this.buildGroundTileVariant(biome, v));
    }

    const farSilhouettes: HTMLCanvasElement[] = [];
    for (let i = 0; i < 6; i++) {
      farSilhouettes.push(this.buildFarSilhouetteVariant(biome, i));
    }

    const midBuildings: HTMLCanvasElement[] = [];
    for (let i = 0; i < 10; i++) {
      midBuildings.push(this.buildMidBuildingVariant(biome, i));
    }

    const fgStamps: HTMLCanvasElement[] = [];
    for (let f = 0; f < 3; f++) {
      const w = 192;
      const h = 1080;
      const c = makeCanvas(w, h);
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#05060a';
      if (f === 0) {
        ctx.fillRect(40, 0, 52, h);
        ctx.fillStyle = '#111622';
        ctx.fillRect(88, 0, 8, h);
        for (let y = 48; y < h; y += 72) {
          ctx.fillStyle = '#1a2234';
          ctx.fillRect(48, y, 8, 8);
          ctx.fillRect(76, y, 8, 8);
        }
      } else if (f === 1) {
        ctx.fillRect(0, 44, w, 28);
        ctx.fillStyle = '#141926';
        ctx.fillRect(0, 44, w, 4);
        ctx.fillStyle = '#05060a';
        for (let cy = 72; cy < 440; cy += 24) {
          ctx.fillRect(80, cy, 12, 16);
          ctx.fillRect(84, cy + 12, 4, 12);
        }
      } else {
        ctx.fillRect(76, 0, 24, h);
        ctx.fillRect(36, 88, 104, 12);
        ctx.fillRect(52, 124, 32, 88);
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(62, 136, 12, 12);
      }
      fgStamps.push(c);
    }

    return { groundTile: groundTiles[0], groundTiles, midBuildings, farSilhouettes, fgStamps };
  }

  public drawBuildingShell(
    ctx: CanvasRenderingContext2D,
    b: BuildingShellDef,
    groundY: number,
    time: number,
    reservedLeftWorldPx = 0,
    interiorOpen = true
  ): void {
    drawBuildingShellHD(ctx, b, groundY, time, reservedLeftWorldPx, interiorOpen);
  }

  public drawBuildingDoor(ctx: CanvasRenderingContext2D, door: DoorDef, time: number): void {
    drawBuildingDoorHD(ctx, door, time);
  }

  public drawSearchableContainer(
    ctx: CanvasRenderingContext2D,
    cont: SearchableContainer,
    time: number
  ): void {
    drawSearchableContainerHD(ctx, cont, time);
  }

  public drawStaircase(ctx: CanvasRenderingContext2D, st: StaircaseDef): void {
    drawStaircaseHD(ctx, st);
  }

  public drawPlatform(ctx: CanvasRenderingContext2D, plat: Platform, groundY: number): void {
    drawPlatformWithSupportHD(ctx, plat, groundY);
  }

  public drawSaveRoom(ctx: CanvasRenderingContext2D, sr: SaveRoomDef, groundY: number, time: number): void {
    drawSaveRoomHD(ctx, sr, groundY, time);
  }

  public drawShopStation(ctx: CanvasRenderingContext2D, shop: ShopStationDef, time: number): void {
    drawShopStationHD(ctx, shop, time);
  }

  public drawStreetProp(ctx: CanvasRenderingContext2D, prop: StreetPropDef, time: number): void {
    drawPropHD(ctx, prop, time);
  }
}

export function drawColeSprite(ctx: CanvasRenderingContext2D, p: PlayerState, time = 0): void {
  drawDetectiveHD(ctx, p, time);
}

export function drawEnemySprite(
  ctx: CanvasRenderingContext2D,
  en: EnemyEntity,
  time: number,
  _groundY: number
): void {
  drawEnemyHD(ctx, en, time);
}
