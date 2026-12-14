import React, { useEffect, useRef } from 'react';
import { drawKeeperPortrait } from '../engine/PixelPortraits';
import { SaveRoomKeeperId } from '../types/game';

interface KeeperPortraitProps {
  keeperId: SaveRoomKeeperId;
  size?: number;
  className?: string;
}

/** Compact portrait surface for safe-room keepers. */
export const KeeperPortrait: React.FC<KeeperPortraitProps> = ({ keeperId, size = 64, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) drawKeeperPortrait(ctx, keeperId, 80, 80);
  }, [keeperId]);

  return (
    <canvas
      ref={ref}
      width={80}
      height={80}
      className={`keeper-portrait-canvas ${className}`}
      role="img"
      aria-label={`${keeperId} safe-room keeper portrait`}
      data-keeper-id={keeperId}
      style={{ width: size, height: size, imageRendering: 'pixelated', display: 'block' }}
    />
  );
};
