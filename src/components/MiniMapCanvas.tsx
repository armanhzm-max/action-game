import React, { useEffect, useRef } from 'react';
import { GameWorld } from '../types/game';

interface MiniMapCanvasProps {
  world: GameWorld;
  width?: number;
  height?: number;
  onClick?: () => void;
  title?: string;
  interactive?: boolean;
}

export const MiniMapCanvas: React.FC<MiniMapCanvasProps> = ({
  world,
  width = 168,
  height = 46,
  onClick,
  title,
  interactive = true,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const W = width;
    const H = height;
    const worldW = Math.max(1, world.season.worldWidth);
    const sx = (x: number) => Math.max(1, Math.min(W - 2, (x / worldW) * W));
    const groundY = H - 8;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(6, 10, 18, 0.92)';
    ctx.fillRect(0, 0, W, H);

    // Subtle radar grid lines
    ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
    for (let gx = 0; gx < W; gx += 24) ctx.fillRect(gx, 0, 1, H);
    ctx.fillRect(0, Math.round(H * 0.5), W, 1);

    // Camera viewport box
    const camL = sx(world.cameraX);
    const camW = Math.max(8, (480 / worldW) * W);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fillRect(camL, 2, camW, H - 4);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(camL, 2, camW, H - 4);

    // Ground line
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, groundY, W, 2);

    // Buildings (highlight inside/open vs exterior closed)
    for (const b of world.buildings) {
      const bx = sx(b.x);
      const bw = Math.max(3, (b.w / worldW) * W);
      const bh = Math.min(20, Math.max(8, Math.round(b.h * 0.14)));
      const isOpen =
        world.activeBuildingId === b.id ||
        world.doors.some((d) => d.buildingId === b.id && d.isOpen);
      ctx.fillStyle = isOpen ? 'rgba(251, 191, 36, 0.25)' : 'rgba(71, 85, 105, 0.35)';
      ctx.fillRect(bx, groundY - bh, bw, bh);
      ctx.strokeStyle = isOpen ? '#fbbf24' : '#475569';
      ctx.strokeRect(bx, groundY - bh, bw, bh);
    }

    // Save Rooms (green blocks)
    for (const sr of world.saveRooms) {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(sx(sr.x), groundY - 6, Math.max(3, (sr.w / worldW) * W), 6);
    }

    // Shops (gold dots)
    for (const sh of world.shops) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(sx(sh.x) - 1, groundY - 5, 3, 5);
    }

    // Uncollected Clues (cyan dots)
    for (const cl of world.clues) {
      if (cl.collected) continue;
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(sx(cl.x) - 1, groundY - 4, 2.5, 2.5);
    }

    // Gates
    for (const g of world.gates) {
      ctx.fillStyle = g.solved ? '#34d399' : '#f43f5e';
      ctx.fillRect(sx(g.x), groundY - 12, 2, 12);
    }

    // Alive Enemies
    for (const en of world.enemies) {
      if (en.state === 'dead') continue;
      ctx.fillStyle = en.isBoss ? '#f43f5e' : en.faction === 'zombie' ? '#84cc16' : '#fb923c';
      const sz = en.isBoss ? 4 : 2;
      ctx.fillRect(sx(en.x + en.w / 2) - sz / 2, groundY - (en.isBoss ? 8 : 5), sz, sz);
    }

    // West / East District Transition markers
    if (world.season.westExit !== undefined) {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(sx(world.season.westExit) - 1, groundY - 10, 2.5, 10);
    }
    if (world.mode === 'story' && world.season.exitX < worldW) {
      ctx.fillStyle = world.bossDefeated ? '#34d399' : '#fbbf24';
      ctx.fillRect(sx(world.season.exitX) - 1, groundY - 10, 2.5, 10);
    }

    // Player Marker (bright cyan-white square + facing notch)
    const px = sx(world.player.x + world.player.w / 2);
    const py = Math.max(6, groundY - Math.round((world.season.groundY - (world.player.y + world.player.h)) * 0.14) - 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(px - 2, py - 2, 4, 4);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(px + world.player.facing * 2, py - 1, 2, 2);
  });

  return (
    <button
      type="button"
      onClick={interactive ? onClick : undefined}
      className={interactive ? 'minimap-btn' : 'minimap-btn minimap-btn-locked'}
      title={title}
      aria-disabled={interactive ? undefined : true}
    >
      <canvas
        ref={ref}
        width={width}
        height={height}
        style={{ imageRendering: 'pixelated', display: 'block' }}
      />
    </button>
  );
};
