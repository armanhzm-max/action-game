import React, { useEffect, useRef } from 'react';
import { getCharacterVisual, getDefaultCharacterWeapon } from '../engine/character/CharacterVisuals';
import { drawDetectiveHD } from '../engine/PixelSpritesHD';
import { DetectiveId, PlayerState } from '../types/game';

interface CharacterPreviewCanvasProps {
  detectiveId: DetectiveId;
  width?: number;
  height?: number;
  weaponId?: PlayerState['activeWeapon'];
  facing?: 1 | -1;
  className?: string;
}

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  detectiveId,
  width = 112,
  height = 128,
  weaponId,
  facing = 1,
  className = '',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const visual = getCharacterVisual(detectiveId);
    const defaultWpn = weaponId ?? getDefaultCharacterWeapon(detectiveId);

    let animId = 0;
    const t0 = performance.now();

    const loop = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, width, height);
      ctx.imageSmoothingEnabled = false;

      // Dark detective spotlight studio background
      const grad = ctx.createRadialGradient(
        width / 2,
        height * 0.48,
        6,
        width / 2,
        height * 0.55,
        width * 0.65
      );
      grad.addColorStop(0, visual.studio.glow);
      grad.addColorStop(1, visual.studio.shadow);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Character-specific light shaft and floor rim keep the selection studio
      // readable even when cards are rendered at compact mobile sizes.
      ctx.fillStyle = visual.studio.glow;
      ctx.globalAlpha = 0.32;
      ctx.fillRect(width / 2 - 1, 8, 2, height - 24);
      ctx.globalAlpha = 1;
      ctx.fillStyle = visual.studio.floor;
      ctx.fillRect(10, height - 16, width - 20, 2);

      // Scale sprite cleanly into studio frame
      ctx.save();
      const zoom = Math.min(width / 32, height / 40) * 0.9;
      ctx.translate(width / 2 - 7 * zoom, height - 16 - 28 * zoom);
      ctx.scale(zoom, zoom);

      const previewPlayer: PlayerState = {
        detectiveId,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        w: 14,
        h: 28,
        normalH: 28,
        crouchH: 18,
        facing,
        aimAngle: facing === 1 ? Math.sin(t * 1.4) * 0.08 - 0.04 : Math.PI - Math.sin(t * 1.4) * 0.08,
        grounded: true,
        crouching: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        hp: 100,
        maxHp: 100,
        stamina: 100,
        maxStamina: 100,
        armorTier: 0,
        staminaLevel: 0,
        cash: 0,
        medkits: 1,
        recoilBloom: 0,
        rollTimer: 0,
        rollCooldown: 0,
        invulnTimer: 0,
        meleeTimer: 0,
        meleeCooldown: 0,
        fireCooldown: 0,
        reloadTimer: 0,
        flashlightOn: false,
        activeWeapon: defaultWpn,
        unlockedWeapons: [defaultWpn],
        weaponLevels: { revolver: 1, silenced: 1, magnum: 1, smg: 1, shotgun: 1 },
        magAmmo: { revolver: 6, silenced: 10, magnum: 6, smg: 30, shotgun: 6 },
        reserveAmmo: { revolver: 18, silenced: 18, magnum: 12, smg: 30, shotgun: 8 },
        animTime: t * 1.5,
        hitFlashTimer: 0,
        muzzleFlashTimer: 0,
        noiseLevel: 0,
        killsZombies: 0,
        killsSyndicate: 0,
        headshots: 0,
      };
      drawDetectiveHD(ctx, previewPlayer, t);
      ctx.restore();

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [detectiveId, width, height, weaponId, facing]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={className}
      role="img"
      aria-label={`${detectiveId} character preview`}
      data-character-id={detectiveId}
      style={{ imageRendering: 'pixelated', display: 'block' }}
    />
  );
};
