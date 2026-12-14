import { GameWorld } from '../types/game';
import { VIEW_H, VIEW_W } from './GameSimulation';
import {
  drawAtmosphericExteriorOverlay,
  drawBuildingExteriorOverlay,
  drawDistantRooftops,
  drawStreetExteriorOverlay,
} from './ExteriorDetails';
import { drawColeSprite, drawEnemySprite, PixelArtAtlas } from './PixelArtAtlas';

const HD = 4; // Render internal pixel buffer at 1920x1080 (4x Full-HD micro-pixels!)
const LIGHT_SCALE = 2;

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  len: number;
  depth: 'far' | 'near';
}

interface RainSplash {
  x: number;
  y: number;
  life: number;
}

export class ParallaxRenderer {
  private pixelCanvas: HTMLCanvasElement;
  private pCtx: CanvasRenderingContext2D;
  private lightCanvas: HTMLCanvasElement;
  private lCtx: CanvasRenderingContext2D;
  private atlas: PixelArtAtlas;
  private raindrops: RainDrop[] = [];
  private rainSplashes: RainSplash[] = [];

  constructor() {
    this.pixelCanvas = document.createElement('canvas');
    this.pixelCanvas.width = VIEW_W * HD;
    this.pixelCanvas.height = VIEW_H * HD;
    this.pCtx = this.pixelCanvas.getContext('2d')!;
    this.pCtx.imageSmoothingEnabled = false;

    this.lightCanvas = document.createElement('canvas');
    this.lightCanvas.width = VIEW_W * LIGHT_SCALE;
    this.lightCanvas.height = VIEW_H * LIGHT_SCALE;
    this.lCtx = this.lightCanvas.getContext('2d')!;
    this.lCtx.imageSmoothingEnabled = false;

    this.atlas = new PixelArtAtlas();

    for (let i = 0; i < 180; i++) {
      const near = i % 3 === 0;
      this.raindrops.push({
        x: Math.random() * VIEW_W,
        y: Math.random() * VIEW_H,
        speed: near ? 350 + Math.random() * 90 : 210 + Math.random() * 60,
        len: near ? 10 : 5,
        depth: near ? 'near' : 'far',
      });
    }
  }

  public render(
    targetCanvas: HTMLCanvasElement,
    world: GameWorld,
    mouseScreenPos: { x: number; y: number } | null,
    usingMouse: boolean,
    dt: number,
    renderOptions?: {
      rainQuality?: 'high' | 'medium' | 'off';
      lightingQuality?: 'high' | 'low';
      screenShake?: boolean;
    }
  ): void {
    const ctx = this.pCtx;
    const biome = this.atlas.getBiome(world.season.biome);
    const groundY = world.season.groundY;
    const rainQual = renderOptions?.rainQuality ?? 'high';
    const lightQual = renderOptions?.lightingQuality ?? 'high';
    const allowShake = renderOptions?.screenShake ?? true;

    // Update rain animation + ground impact splashes
    const rainMult =
      rainQual === 'off'
        ? 0
        : rainQual === 'medium'
        ? world.season.rainIntensity * 0.48
        : world.season.rainIntensity;
    for (const r of this.raindrops) {
      r.x -= r.speed * 0.22 * dt;
      r.y += r.speed * dt;
      if (r.y > groundY + (r.depth === 'near' ? 28 : 0)) {
        if (rainMult > 0.25 && r.depth === 'near' && this.rainSplashes.length < 36) {
          this.rainSplashes.push({ x: r.x, y: groundY + Math.random() * 8, life: 0.22 });
        }
        r.y = -14;
        r.x = Math.random() * (VIEW_W + 80);
      }
      if (r.x < -20) r.x += VIEW_W + 40;
    }
    for (let i = this.rainSplashes.length - 1; i >= 0; i--) {
      this.rainSplashes[i].life -= dt;
      if (this.rainSplashes[i].life <= 0) this.rainSplashes.splice(i, 1);
    }

    // Camera Shake offset (in quarter-pixel steps for ultra crisp 4x motion)
    let shakeX = 0;
    let shakeY = 0;
    if (allowShake && world.shakeTimer > 0) {
      shakeX = Math.round((Math.random() - 0.5) * 4 * world.shakeIntensity * 4) / 4;
      shakeY = Math.round((Math.random() - 0.5) * 4 * world.shakeIntensity * 4) / 4;
    }
    const camX = Math.round(world.cameraX * 4) / 4 + shakeX;
    const camY = Math.round(world.cameraY * 4) / 4 + shakeY;

    ctx.save();
    ctx.scale(HD, HD);
    ctx.imageSmoothingEnabled = false;

    // ------------------------------------------------------------------
    // LAYER 0: Sky Gradient, Pixel Craters Moon & Multi-Layer Storm Clouds
    // ------------------------------------------------------------------
    const grad = ctx.createLinearGradient(0, 0, 0, groundY);
    grad.addColorStop(0, world.season.skyTopColor);
    grad.addColorStop(0.65, world.season.skyBottomColor);
    grad.addColorStop(1, world.season.fogColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Moon with craters & Atmospheric Quarantine Glow
    if (world.season.biome !== 'dark-metro') {
      const moonX = Math.round(375 - camX * 0.03);
      const isCured = world.levelCompleted && world.season.id === 'season4';
      ctx.fillStyle = isCured ? '#38bdf8' : '#e2e8f0';
      ctx.globalAlpha = 0.14;
      ctx.beginPath();
      ctx.arc(moonX, 50, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.arc(moonX, 50, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = isCured ? '#bae6fd' : '#f1f5f9';
      ctx.beginPath();
      ctx.arc(moonX, 50, 13, 0, Math.PI * 2);
      ctx.fill();
      // Subtle pixel moon craters
      ctx.fillStyle = isCured ? '#7dd3fc' : '#cbd5e1';
      ctx.fillRect(moonX - 5, 45, 4, 3);
      ctx.fillRect(moonX + 3, 51, 5, 4);
      ctx.fillRect(moonX - 2, 55, 3, 2);
      ctx.globalAlpha = 1;
    }

    // Drifting Layered Storm Clouds (Pixel-stepped silhouettes with silver moonlight rim)
    for (let cIdx = 0; cIdx < 7; cIdx++) {
      const cx = ((cIdx * 96 + world.time * (3.5 + (cIdx % 3) * 1.4) - camX * 0.05) % (VIEW_W + 140)) - 90;
      const cy = 16 + (cIdx % 3) * 17;
      const cw = 54 + (cIdx % 3) * 24;
      ctx.fillStyle = 'rgba(10, 15, 28, 0.56)';
      ctx.fillRect(cx, cy, cw, 9);
      ctx.fillRect(cx + 8, cy - 4, cw - 16, 4);
      ctx.fillRect(cx + 16, cy - 7, cw - 34, 3);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fillRect(cx + 10, cy - 4, cw - 20, 1);
    }

    // Lightning flash
    if (world.lightningAlpha > 0.02) {
      ctx.fillStyle = `rgba(219, 234, 254, ${world.lightningAlpha * 0.45})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    // LAYER 0.5: Ultra-distant Suspension Bridge / Haze Ridge (0.08x)
    const ridgeParallax = Math.round(camX * 0.08 * 4) / 4;
    ctx.fillStyle = 'rgba(6, 10, 19, 0.48)';
    for (let rx = -80; rx < VIEW_W + 160; rx += 140) {
      const x0 = rx - (ridgeParallax % 140);
      ctx.fillRect(x0, groundY - 96, 6, 96);
      ctx.fillRect(x0 + 68, groundY - 82, 5, 82);
      ctx.fillRect(x0, groundY - 58, 140, 3);
    }

    // ------------------------------------------------------------------
    // LAYER 1: Far Horizon Skyline & Sweeping Searchlights (0.16x, 2x HD)
    // ------------------------------------------------------------------
    const farParallax = Math.round(camX * 0.16 * 2) / 2;
    const farStep = 82;
    const startFar = Math.floor(farParallax / farStep) * farStep;
    for (let fx = startFar - farStep; fx < farParallax + VIEW_W + farStep; fx += farStep) {
      const slot = Math.floor(fx / farStep);
      const idx = Math.abs((slot * 5 + (slot >> 2) * 3) % biome.farSilhouettes.length);
      const drawX = fx - farParallax;
      // Distant towers are drawn slightly taller than the midground wall so their
      // peaks read above it (aerial perspective separation), while their bases
      // stay hidden behind the 0.42x architecture and the street haze.
      ctx.drawImage(biome.farSilhouettes[idx], drawX, groundY - 186, 96, 186);
    }

    // Sweeping distant quarantine searchlight beam
    if (world.season.biome !== 'dark-metro') {
      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = world.season.accentColor;
      const sweepAngle = -Math.PI / 2 + Math.sin(world.time * 0.45) * 0.42;
      const sx = 240 - (camX * 0.1) % 120;
      ctx.beginPath();
      ctx.moveTo(sx, groundY);
      ctx.lineTo(sx + Math.cos(sweepAngle - 0.12) * 260, groundY + Math.sin(sweepAngle - 0.12) * 260);
      ctx.lineTo(sx + Math.cos(sweepAngle + 0.12) * 260, groundY + Math.sin(sweepAngle + 0.12) * 260);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Atmospheric aerial perspective haze separating Far from Mid
    const haze1 = ctx.createLinearGradient(0, groundY - 125, 0, groundY);
    haze1.addColorStop(0, 'rgba(0,0,0,0)');
    haze1.addColorStop(1, world.season.fogColor);
    ctx.globalAlpha = 0.52;
    ctx.fillStyle = haze1;
    ctx.fillRect(0, groundY - 125, VIEW_W, 125);
    ctx.globalAlpha = 1;

    // Helper: check if a screen-space pixel lies inside a roofed building shell (keeps interiors dry!)
    const insideRoofedBuilding = (screenX: number, screenY: number): boolean => {
      const wx = screenX + camX;
      const wy = screenY + camY;
      for (const b of world.buildings) {
        if (wx >= b.x && wx <= b.x + b.w && wy >= groundY - b.h && wy <= groundY + 4) {
          return true;
        }
      }
      return false;
    };

    // ------------------------------------------------------------------
    // LAYER 2A: Additional Distant Rooftop Layer (0.28x, between skyline & midground)
    // ------------------------------------------------------------------
    drawDistantRooftops(ctx, camX, groundY, world.season.biome, world.season.accentColor, world.time);

    // ------------------------------------------------------------------
    // LAYER 2: Mid-Background Unique Architecture (0.42x, 10 distinct archetypes!)
    // ------------------------------------------------------------------
    const midParallax = Math.round(camX * 0.42 * 2) / 2;
    const midStep = 102;
    const startMid = Math.floor(midParallax / midStep) * midStep;
    for (let mx = startMid - midStep; mx < midParallax + VIEW_W + midStep; mx += midStep) {
      const slot = Math.floor(mx / midStep);
      // Coprime permutation modulo 10 guarantees adjacent buildings never repeat
      const idx = ((slot * 7) % biome.midBuildings.length + biome.midBuildings.length) % biome.midBuildings.length;
      const drawX = mx - midParallax;
      ctx.drawImage(biome.midBuildings[idx], drawX, groundY - 178, 112, 178);
    }

    // Mid-plane soft fog band at street level so foreground 1.0x pops!
    ctx.globalAlpha = 0.34;
    ctx.fillStyle = world.season.fogColor;
    ctx.fillRect(0, groundY - 36, VIEW_W, 36);
    ctx.globalAlpha = 1;

    // Background distant fine rain (kept strictly outdoors!)
    if (rainMult > 0) {
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      const activeCount = Math.floor(this.raindrops.length * Math.min(1, rainMult));
      for (let i = 0; i < activeCount; i++) {
        const r = this.raindrops[i];
        if (r.depth !== 'far') continue;
        if (insideRoofedBuilding(r.x, r.y) || insideRoofedBuilding(r.x, r.y + r.len)) continue;
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.22, r.y + r.len);
      }
      ctx.stroke();
    }

    // ------------------------------------------------------------------
    // LAYER 3: Near-Playable Street, Powerlines, Props, Lights, Puddles (1.0x, 2x HD)
    // ------------------------------------------------------------------
    ctx.save();
    ctx.translate(-camX, -camY);

    // Overhead sagging double telegraph / electric cables connecting streetlamps
    const lamps = world.lights.filter((l) => l.kind === 'streetlamp').sort((a, b) => a.x - b.x);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i < lamps.length - 1; i++) {
      const la = lamps[i];
      const lb = lamps[i + 1];
      if (lb.x < camX - 80 || la.x > camX + VIEW_W + 80) continue;
      if (lb.x - la.x > 620) continue;
      ctx.beginPath();
      ctx.moveTo(la.x, la.y + 4);
      ctx.quadraticCurveTo((la.x + lb.x) / 2, Math.max(la.y, lb.y) + 18, lb.x, lb.y + 4);
      ctx.moveTo(la.x + 1, la.y + 7);
      ctx.quadraticCurveTo((la.x + lb.x) / 2, Math.max(la.y, lb.y) + 23, lb.x + 1, lb.y + 7);
      ctx.stroke();
    }

    // Detailed Ornate Cast-Iron Streetlamps, Moths & Neon Signs
    for (const l of world.lights) {
      if (l.x < camX - 150 || l.x > camX + VIEW_W + 150) continue;
      if (l.kind === 'streetlamp') {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(l.x - 2.5, groundY - 14, 5, 14);
        ctx.fillStyle = '#334155';
        ctx.fillRect(l.x - 1.5, groundY - 14, 3, 2);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(l.x - 1, l.y, 2, groundY - l.y);
        ctx.fillRect(l.x - 1.5, groundY - 38, 3, 3); // mid-pole decorative collar
        ctx.fillRect(l.x - 1, l.y, 12, 1.5);
        ctx.fillRect(l.x + 1, l.y + 1.5, 4, 1);
        ctx.fillStyle = '#090d14';
        ctx.fillRect(l.x + 5, l.y + 1, 7, 2.5);
        ctx.fillStyle = l.color;
        ctx.fillRect(l.x + 6.5, l.y + 3, 4, 2);
        //Tiny fluttering moths orbiting lamp bulb
        for (let m = 0; m < 3; m++) {
          const mx = l.x + 8 + Math.sin(world.time * (5 + m) + m * 2.1 + l.x) * (4 + m * 1.5);
          const my = l.y + 5 + Math.cos(world.time * (6 + m) + m * 1.7) * 3;
          ctx.fillStyle = 'rgba(254, 240, 138, 0.75)';
          ctx.fillRect(mx, my, 0.75, 0.75);
        }
      } else if (l.kind === 'neon' && l.labelText) {
        const w = l.labelText.length * 5.8 + 10;
        ctx.fillStyle = '#090b10';
        ctx.fillRect(l.x - w / 2, l.y - 8, w, 14);
        ctx.strokeStyle = l.color;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(l.x - w / 2 + 0.5, l.y - 7.5, w - 1, 13);
        ctx.fillStyle = l.color;
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(l.labelText, l.x, l.y + 1.5);
      }
    }

    // Ground Textured Tiles (4 distinct street surface variants per biome!)
    const tileW = 64;
    const startTileX = Math.floor(camX / tileW) * tileW;
    for (let tx = startTileX; tx < camX + VIEW_W + tileW; tx += tileW) {
      const tSlot = Math.floor(tx / tileW);
      const tIdx = Math.abs((tSlot * 3 + (tSlot >> 2)) % biome.groundTiles.length);
      ctx.drawImage(biome.groundTiles[tIdx], tx, groundY, 64, 48);

      // Subtle rising sewer steam wisps on variant 0 grates
      if (tIdx === 0 && world.season.biome !== 'elysee-tower') {
        const steamPhase = (world.time * 14 + tSlot * 7) % 18;
        ctx.fillStyle = 'rgba(203, 213, 225, 0.14)';
        ctx.fillRect(tx + 28 + Math.sin(world.time * 2 + tSlot) * 2, groundY - steamPhase, 6, 3);
        ctx.fillRect(tx + 30 - Math.cos(world.time * 1.5 + tSlot) * 2, groundY - steamPhase - 6, 4, 2.5);
      }
    }

    // Fine Wet Puddle Reflections on the Street (outdoors only, not inside carpeted buildings)
    for (let px = startTileX + 12; px < camX + VIEW_W + tileW; px += 96) {
      if (world.buildings.some((b) => px + 44 > b.x && px < b.x + b.w)) continue;
      ctx.fillStyle = 'rgba(10, 15, 28, 0.6)';
      ctx.fillRect(px, groundY + 10, 44, 5);
      ctx.fillStyle = world.season.accentColor;
      ctx.globalAlpha = 0.25 + Math.sin(world.time * 4 + px) * 0.06;
      ctx.fillRect(px + 3, groundY + 11, 36, 1);
      ctx.fillRect(px + 8, groundY + 12.5, 22, 0.8);
      ctx.fillRect(px + 14, groundY + 14, 10, 0.6);
      ctx.globalAlpha = 1;
    }

    // Neon / hazard-light spill and district haze on the wet asphalt
    drawAtmosphericExteriorOverlay(ctx, world, groundY, world.time, world.season.biome, VIEW_W);

    // Active Zombie Acid Pools on Street
    for (const pool of world.acidPools) {
      const alpha = Math.min(1, pool.life / 1.2) * 0.72;
      ctx.fillStyle = `rgba(132, 204, 22, ${alpha})`;
      ctx.fillRect(pool.x - pool.radius, pool.y - 2, pool.radius * 2, 3);
      ctx.fillStyle = `rgba(217, 249, 157, ${alpha})`;
      const bx = pool.x + Math.sin(world.time * 8 + pool.x) * (pool.radius * 0.55);
      ctx.fillRect(bx, pool.y - 4, 2, 2);
    }

    // Enterable Multi-Story Buildings (Exterior Facade -> Open Cutaway Interior on door open/entry!)
    for (const b of world.buildings) {
      if (b.x + b.w < camX - 40 || b.x > camX + VIEW_W + 40) continue;
      const cornerSave = world.saveRooms.find((sr) => sr.x >= b.x && sr.x + sr.w <= b.x + b.w);
      const reservedLeft = cornerSave ? cornerSave.x + cornerSave.w - b.x : 0;
      const hasOpenDoor = world.doors.some((d) => d.buildingId === b.id && d.isOpen);
      const isInside = world.activeBuildingId === b.id;
      const interiorOpen = isInside || hasOpenDoor || Boolean(cornerSave) || world.doors.every((d) => d.buildingId !== b.id);
      this.atlas.drawBuildingShell(ctx, b, groundY, world.time, reservedLeft, interiorOpen);
      drawBuildingExteriorOverlay(ctx, b, groundY, world.time, world.season.biome, {
        isInside,
        exteriorClosed: !interiorOpen,
      });
    }

    // Searchable Interior Lockers, Cabinets & Medboxes
    for (const cont of world.containers) {
      if (cont.x + cont.w < camX - 40 || cont.x > camX + VIEW_W + 40) continue;
      const hostBuilding = cont.buildingId ? world.buildings.find((b) => b.id === cont.buildingId) : null;
      const hostVisible =
        !hostBuilding ||
        world.activeBuildingId === hostBuilding.id ||
        world.doors.some((d) => d.buildingId === hostBuilding.id && d.isOpen) ||
        world.saveRooms.some((sr) => sr.x >= hostBuilding.x && sr.x + sr.w <= hostBuilding.x + hostBuilding.w);
      if (hostVisible) {
        this.atlas.drawSearchableContainer(ctx, cont, world.time);
      }
    }

    // Functional Building Doors (open/closed state + lock LEDs)
    for (const door of world.doors) {
      if (door.x + door.w < camX - 40 || door.x > camX + VIEW_W + 40) continue;
      this.atlas.drawBuildingDoor(ctx, door, world.time);
    }

    // Resident Evil Save Rooms (Nested cleanly inside host building corners!)
    for (const sr of world.saveRooms) {
      if (sr.x + sr.w < camX - 40 || sr.x > camX + VIEW_W + 40) continue;
      this.atlas.drawSaveRoom(ctx, sr, groundY, world.time);
    }

    // Black-Market Shops (4x Ultra-Pixel Brick & Shutter Corner Kiosks)
    for (const shop of world.shops) {
      if (shop.x < camX - 60 || shop.x > camX + VIEW_W + 60) continue;
      this.atlas.drawShopStation(ctx, shop, world.time);
    }

    // Detailed Street Props (4x HD)
    for (const prop of world.props) {
      if (prop.x < camX - 90 || prop.x > camX + VIEW_W + 90) continue;
      this.atlas.drawStreetProp(ctx, prop, world.time);
    }

    // District-Specific Street Furniture (hydrants, poles, trees, barriers...)
    drawStreetExteriorOverlay(ctx, world, groundY, world.season.biome, camX);

    // Mid-Level Checkpoints
    for (const cp of world.checkpoints) {
      if (cp.x < camX - 60 || cp.x > camX + VIEW_W + 60) continue;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cp.x - 1.5, cp.y - 34, 3, 34);
      ctx.fillStyle = cp.reached ? '#34d399' : '#fbbf24';
      ctx.fillRect(cp.x - 5, cp.y - 40, 10, 7);
      ctx.fillStyle = '#090d14';
      ctx.fillRect(cp.x - 3, cp.y - 38.5, 6, 4);
      ctx.fillStyle = cp.reached ? '#a7f3d0' : '#fef08a';
      ctx.fillRect(cp.x - 2, cp.y - 37.5, 4, 2);
      if (cp.reached) {
        ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
        ctx.fillRect(cp.x - 8, cp.y - 44, 16, 44);
      }
    }

    // Grounded Architectural Platforms (Scaffolds, Containers, Balconies, Catwalks & Interior Floors)
    for (const plat of world.platforms) {
      if (plat.x + plat.w < camX - 30 || plat.x > camX + VIEW_W + 30) continue;
      this.atlas.drawPlatform(ctx, plat, groundY);
    }

    // Climbable Multi-Level Staircases with Handrails & Treads
    for (const st of world.stairs) {
      const minX = Math.min(st.x1, st.x2);
      const maxX = Math.max(st.x1, st.x2);
      if (maxX < camX - 30 || minX > camX + VIEW_W + 30) continue;
      this.atlas.drawStaircase(ctx, st);
    }

    // Puzzle Gates / Season 4 Cure Spire
    for (const gate of world.gates) {
      if (gate.x + gate.w < camX - 40 || gate.x > camX + VIEW_W + 40) continue;
      if (gate.puzzleKind === 's4-cure') {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(gate.x, gate.y - 30, gate.w, gate.h + 30);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(gate.x + 2, gate.y - 26, gate.w - 4, gate.h + 24);
        ctx.fillStyle = gate.solved ? '#22d3ee' : '#eab308';
        ctx.fillRect(gate.x + 10, gate.y - 44, 8, 22);
        ctx.fillRect(gate.x + 5, gate.y + 8, gate.w - 10, 42);
        if (gate.solved) {
          ctx.fillStyle = 'rgba(34, 211, 238, 0.45)';
          ctx.fillRect(gate.x + 8, 0, 12, gate.y - 40);
        }
      } else {
        ctx.fillStyle = gate.solved ? '#14532d' : '#1e293b';
        ctx.fillRect(gate.x, gate.y, gate.w, gate.h);
        // Heavy shutter slats
        for (let sy = gate.y + 4; sy < gate.y + gate.h - 4; sy += 6) {
          ctx.fillStyle = gate.solved ? '#166534' : '#334155';
          ctx.fillRect(gate.x + 2, sy, gate.w - 4, 3);
        }
        ctx.fillStyle = gate.solved ? '#4ade80' : '#ef4444';
        ctx.fillRect(gate.x + 4, gate.y + 10, gate.w - 8, 4);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(gate.x - 4, gate.y + 24, 5, 10);
        ctx.fillStyle = gate.solved ? '#22c55e' : '#f59e0b';
        ctx.fillRect(gate.x - 3, gate.y + 26, 3, 3.5);
      }
    }

    // West Connected District Return Passage (Subway/Bridge/Tunnel back to previous district!)
    if (world.season.westExit !== undefined && world.season.westLink) {
      const wx = world.season.westExit;
      if (wx > camX - 80 && wx < camX + VIEW_W + 80) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.fillRect(wx - 14, groundY - 56, 28, 56);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(wx - 12, groundY - 52, 24, 52);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1;
        ctx.strokeRect(wx - 12, groundY - 52, 24, 52);
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 5px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('◀ ROUTE', wx, groundY - 40);
      }
    }

    // East Connected District Exit Portal
    if (world.season.exitX > camX - 80 && world.season.exitX < camX + VIEW_W + 80) {
      const ex = world.season.exitX;
      ctx.fillStyle = world.bossDefeated ? 'rgba(52, 211, 153, 0.26)' : 'rgba(245, 158, 11, 0.16)';
      ctx.fillRect(ex - 14, groundY - 56, 28, 56);
      ctx.fillStyle = '#090d16';
      ctx.fillRect(ex - 12, groundY - 52, 24, 52);
      ctx.strokeStyle = world.bossDefeated ? '#34d399' : '#fbbf24';
      ctx.lineWidth = 1;
      ctx.strokeRect(ex - 12, groundY - 52, 24, 52);
      ctx.fillStyle = world.bossDefeated ? '#34d399' : '#fbbf24';
      ctx.font = 'bold 5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('NEXT ▶', ex, groundY - 40);
    }

    // Cover Crates & Explosive Barrels (2x HD)
    for (const cr of world.crates) {
      if (cr.hp <= 0 || cr.x + cr.w < camX - 20 || cr.x > camX + VIEW_W + 20) continue;
      ctx.drawImage(this.atlas.crateSprite, cr.x, cr.y, cr.w, cr.h);
    }
    for (const b of world.barrels) {
      if (b.exploded || b.x + b.w < camX - 20 || b.x > camX + VIEW_W + 20) continue;
      ctx.drawImage(this.atlas.barrelSprite, b.x, b.y, b.w, b.h);
    }

    // Clues (2x HD glowing evidence markers)
    for (const cl of world.clues) {
      if (cl.collected) continue;
      const pulse = Math.sin(world.time * 5) * 2;
      ctx.drawImage(this.atlas.clueSprite, cl.x - 8, cl.y - 17 + pulse * 0.5, 16, 16);
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(cl.x, cl.y - 9, 10 + pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pickups (2x HD)
    for (const pk of world.pickups) {
      if (pk.collected) continue;
      const bob = Math.sin(world.time * 4 + pk.bobOffset) * 2;
      const sprite = this.atlas.getPickupSprite(pk.kind);
      if (pk.kind.startsWith('unlock-')) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(pk.x + 8, pk.y + 8 + bob, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.drawImage(sprite, pk.x, pk.y + bob, 16, 16);
    }

    // ------------------------------------------------------------------
    // LAYER 4: Dynamic Entities, Reflections, Projectiles & VFX (2x HD)
    // ------------------------------------------------------------------
    for (const en of world.enemies) {
      if (en.state !== 'dead') continue;
      if (en.x + en.w < camX - 40 || en.x > camX + VIEW_W + 40) continue;
      drawEnemySprite(ctx, en, world.time, groundY);
    }

    for (const en of world.enemies) {
      if (en.state === 'dead') continue;
      if (en.x + en.w < camX - 40 || en.x > camX + VIEW_W + 40) continue;
      drawEnemySprite(ctx, en, world.time, groundY);
    }

    // Player + Wet Puddle Reflection
    const p = world.player;
    if (p.grounded && p.y + p.h >= groundY - 2) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(p.x + 2, groundY + 4, p.w - 4, 8);
      ctx.restore();
    }
    drawColeSprite(ctx, p, world.time);

    // Sound Wave Rings
    for (const sw of world.soundWaves) {
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = sw.alpha * 0.65;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Projectiles & Caliber-Distinctive Ballistic Tracers
    for (const pr of world.projectiles) {
      if (pr.isAcid) {
        ctx.fillStyle = '#84cc16';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ecfccb';
        ctx.fillRect(pr.x - 0.8, pr.y - 0.8, 1.5, 1.5);
      } else if (pr.weaponId === 'magnum') {
        // Thick glowing AP Magnum slug with bright core!
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(pr.prevX, pr.prevY);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(pr.prevX, pr.prevY);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
      } else if (pr.weaponId === 'shotgun') {
        // Fiery 12G Buckshot pellets
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(pr.prevX, pr.prevY);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(pr.x - 1, pr.y - 1, 2, 2);
      } else if (pr.weaponId === 'silenced') {
        // Sleek cyan subsonic streak
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(pr.prevX, pr.prevY);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = pr.weaponId === 'smg' ? 1.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo(pr.prevX, pr.prevY);
        ctx.lineTo(pr.x, pr.y);
        ctx.stroke();
      }
    }

    // Brass Shell Casings (crisp micro-pixels)
    for (const cs of world.casings) {
      ctx.fillStyle = cs.color;
      ctx.fillRect(cs.x, cs.y, 1.5, 0.8);
    }

    // Fine Particles
    for (const pt of world.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      const sz = Math.max(0.8, pt.size * 0.65);
      ctx.fillRect(pt.x, pt.y, sz, sz);
    }
    ctx.globalAlpha = 1;

    // Floating Feedback Texts
    ctx.font = 'bold 7.5px sans-serif';
    ctx.textAlign = 'center';
    for (const ft of world.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life / ft.maxLife + 0.25);
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, ft.x + 0.6, ft.y + 0.6);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore(); // end world camera space

    // ------------------------------------------------------------------
    // DYNAMIC HD LIGHTMAP (Ambient darkness + Flashlight Cone + Neon)
    // ------------------------------------------------------------------
    if (lightQual === 'high') {
      this.renderLightmap(world, camX, camY);
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(this.lightCanvas, 0, 0, VIEW_W, VIEW_H);
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(5, 8, 16, ${Math.min(0.45, world.season.ambientDarkness * 0.55)})`;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }

    if (p.muzzleFlashTimer > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
      ctx.beginPath();
      ctx.arc(p.x - camX + p.w / 2 + Math.cos(p.aimAngle) * 16, p.y - camY + 11, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // ------------------------------------------------------------------
    // LAYER 5: Subtle Foreground Frame Beams (outdoors only, never slicing building interiors!)
    // ------------------------------------------------------------------
    const fgParallax = Math.round(camX * 1.35 * 2) / 2;
    const fgStep = 640;
    const startFg = Math.floor(fgParallax / fgStep) * fgStep;
    ctx.globalAlpha = 0.42;
    for (let gx = startFg; gx < fgParallax + VIEW_W + fgStep; gx += fgStep) {
      const idx = Math.abs(Math.floor(gx / fgStep)) % biome.fgStamps.length;
      const drawX = gx - fgParallax + 90;
      const worldX = drawX + camX;
      if (world.buildings.some((b) => worldX + 26 >= b.x && worldX <= b.x + b.w + 8)) continue;
      ctx.drawImage(biome.fgStamps[idx], drawX, 0, 22, 270);
    }
    ctx.globalAlpha = 1;

    // Fast Foreground Fine Rain Streaks & Micro Impact Splashes (strictly outside roofed interiors!)
    if (rainMult > 0) {
      ctx.strokeStyle =
        world.levelCompleted && world.season.id === 'season4'
          ? 'rgba(103, 232, 249, 0.58)'
          : 'rgba(226, 232, 240, 0.36)';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      const activeCount = Math.floor(this.raindrops.length * Math.min(1, rainMult));
      for (let i = 0; i < activeCount; i++) {
        const r = this.raindrops[i];
        if (r.depth !== 'near') continue;
        if (insideRoofedBuilding(r.x, r.y) || insideRoofedBuilding(r.x, r.y + r.len)) continue;
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.22, r.y + r.len);
      }
      ctx.stroke();

      // Tiny crisp pixel raindrop splashes hitting outdoor asphalt or building roofs!
      for (const sp of this.rainSplashes) {
        if (insideRoofedBuilding(sp.x, sp.y)) continue;
        const a = Math.max(0, sp.life / 0.22);
        const spread = (1 - a) * 2.5;
        ctx.fillStyle = `rgba(226, 232, 240, ${a * 0.65})`;
        ctx.fillRect(sp.x - spread, sp.y - a * 1.5, 0.75, 0.75);
        ctx.fillRect(sp.x + spread, sp.y - a * 1.5, 0.75, 0.75);
      }
    }

    // Dynamic Recoil-Reactive Pixel Crosshair
    if (usingMouse && mouseScreenPos) {
      const mx = mouseScreenPos.x;
      const my = mouseScreenPos.y;
      const gap = 2 + Math.min(8, Math.round(p.recoilBloom * 95 * 10) / 10);
      ctx.strokeStyle = p.recoilBloom > 0.04 ? '#f97316' : '#fbbf24';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(mx - gap - 3.5, my);
      ctx.lineTo(mx - gap, my);
      ctx.moveTo(mx + gap, my);
      ctx.lineTo(mx + gap + 3.5, my);
      ctx.moveTo(mx, my - gap - 3.5);
      ctx.lineTo(mx, my - gap);
      ctx.moveTo(mx, my + gap);
      ctx.lineTo(mx, my + gap + 3.5);
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(mx - 0.5, my - 0.5, 1, 1);
    }

    // Subtle film noir edge vignette
    const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.3, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.restore(); // end HD scale(2, 2)

    // Blit high-res micro-pixel buffer to target canvas!
    const tCtx = targetCanvas.getContext('2d');
    if (tCtx) {
      tCtx.imageSmoothingEnabled = false;
      tCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      tCtx.drawImage(this.pixelCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
    }
  }

  private renderLightmap(world: GameWorld, camX: number, camY: number): void {
    const lCtx = this.lCtx;
    lCtx.save();
    lCtx.scale(LIGHT_SCALE, LIGHT_SCALE);

    const dark = Math.max(0.18, world.season.ambientDarkness - world.lightningAlpha * 0.45);
    const v = Math.round(255 * (1 - dark));
    lCtx.globalCompositeOperation = 'source-over';
    lCtx.fillStyle = `rgb(${v}, ${v + 4}, ${Math.min(255, v + 14)})`;
    lCtx.fillRect(0, 0, VIEW_W, VIEW_H);

    lCtx.globalCompositeOperation = 'lighter';

    for (const l of world.lights) {
      const sx = l.x - camX;
      const sy = l.y - camY;
      if (sx < -l.radius || sx > VIEW_W + l.radius) continue;
      let flickerMult = 1;
      if (l.flicker) {
        flickerMult = Math.sin(world.time * 19 + l.x) > 0.7 ? 0.45 : 1;
      }
      const g = lCtx.createRadialGradient(sx, sy, 4, sx, sy, l.radius);
      g.addColorStop(0, l.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.globalAlpha = l.intensity * flickerMult * 0.85;
      lCtx.fillStyle = g;
      lCtx.beginPath();
      lCtx.arc(sx, sy, l.radius, 0, Math.PI * 2);
      lCtx.fill();
    }

    for (const b of world.buildings) {
      if (b.x + b.w < camX - 80 || b.x > camX + VIEW_W + 80) continue;
      const lampCount = Math.max(1, Math.floor(b.w / 110));
      for (let li = 0; li < lampCount; li++) {
        const lx = b.x + ((li + 0.5) / lampCount) * (b.w - 40) + 20 - camX;
        const ly = world.season.groundY - b.h + 14 - camY;
        const cg = lCtx.createRadialGradient(lx, ly + 22, 6, lx, ly + 36, 78);
        cg.addColorStop(0, b.kind === 'clinic-wing' ? 'rgba(110, 231, 183, 0.85)' : 'rgba(251, 191, 36, 0.88)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        lCtx.globalAlpha = 0.72;
        lCtx.fillStyle = cg;
        lCtx.beginPath();
        lCtx.arc(lx, ly + 32, 78, 0, Math.PI * 2);
        lCtx.fill();
      }
    }

    for (const sr of world.saveRooms) {
      const sx = sr.x + sr.w / 2 - camX;
      const sy = world.season.groundY - 26 - camY;
      if (sx < -120 || sx > VIEW_W + 120) continue;
      const g = lCtx.createRadialGradient(sx, sy, 10, sx, sy, 95);
      g.addColorStop(0, 'rgba(52, 211, 153, 0.95)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.globalAlpha = 0.9;
      lCtx.fillStyle = g;
      lCtx.beginPath();
      lCtx.arc(sx, sy, 95, 0, Math.PI * 2);
      lCtx.fill();
    }

    for (const shop of world.shops) {
      const sx = shop.x - camX;
      const sy = shop.y - 26 - camY;
      if (sx < -90 || sx > VIEW_W + 90) continue;
      const g = lCtx.createRadialGradient(sx, sy, 6, sx, sy, 75);
      g.addColorStop(0, 'rgba(251, 191, 36, 0.9)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lCtx.globalAlpha = 0.85;
      lCtx.fillStyle = g;
      lCtx.beginPath();
      lCtx.arc(sx, sy, 75, 0, Math.PI * 2);
      lCtx.fill();
    }

    const p = world.player;
    const px = p.x - camX + p.w / 2;
    const py = p.y - camY + 11;
    const aura = lCtx.createRadialGradient(px, py, 2, px, py, 44);
    aura.addColorStop(0, 'rgba(226, 232, 240, 0.55)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    lCtx.globalAlpha = 1;
    lCtx.fillStyle = aura;
    lCtx.beginPath();
    lCtx.arc(px, py, 44, 0, Math.PI * 2);
    lCtx.fill();

    if (p.flashlightOn) {
      const coneLen = 195;
      const spread = 0.32;
      const fg = lCtx.createRadialGradient(px, py, 6, px, py, coneLen);
      fg.addColorStop(0, 'rgba(254, 249, 195, 0.92)');
      fg.addColorStop(0.55, 'rgba(254, 240, 138, 0.45)');
      fg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lCtx.fillStyle = fg;
      lCtx.beginPath();
      lCtx.moveTo(px, py);
      lCtx.arc(px, py, coneLen, p.aimAngle - spread, p.aimAngle + spread);
      lCtx.closePath();
      lCtx.fill();
    }

    lCtx.restore();
  }
}
