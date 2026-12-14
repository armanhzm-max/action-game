import React, { useEffect, useRef } from 'react';
import { drawAmmoSpriteHD, drawWeaponInspectHD } from '../engine/PixelSpritesHD';
import { WeaponId } from '../types/game';

interface WeaponPreviewCanvasProps {
  weaponId: WeaponId;
  level?: number;
  width?: number;
  height?: number;
  rotating?: boolean;
  className?: string;
}

export const WeaponPreviewCanvas: React.FC<WeaponPreviewCanvasProps> = ({
  weaponId,
  level = 1,
  width = 112,
  height = 56,
  rotating = false,
  className = '',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!rotating) {
      drawWeaponInspectHD(ctx, weaponId, level, 0.28, canvas.width, canvas.height);
      return;
    }

    let animId = 0;
    const start = performance.now();
    const renderLoop = (now: number) => {
      const yaw = ((now - start) / 1000) * 1.45;
      drawWeaponInspectHD(ctx, weaponId, level, yaw, canvas.width, canvas.height);
      animId = requestAnimationFrame(renderLoop);
    };
    animId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(animId);
  }, [weaponId, level, rotating, width, height]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={className}
      style={{ imageRendering: 'pixelated', display: 'block' }}
    />
  );
};

interface AmmoPreviewCanvasProps {
  weaponId: WeaponId;
  size?: number;
  className?: string;
}

export const AmmoPreviewCanvas: React.FC<AmmoPreviewCanvasProps> = ({
  weaponId,
  size = 28,
  className = '',
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawAmmoSpriteHD(ctx, weaponId, canvas.width, canvas.height);
  }, [weaponId, size]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className={className}
      style={{ imageRendering: 'pixelated', display: 'block' }}
    />
  );
};
