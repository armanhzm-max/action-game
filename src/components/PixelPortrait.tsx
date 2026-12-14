import React, { useEffect, useRef } from 'react';
import { drawDetailedPixelPortrait } from '../engine/PixelPortraits';
import { PortraitId } from '../types/game';

interface PixelPortraitProps {
  portrait: PortraitId;
  size?: number;
  className?: string;
}

export const PixelPortrait: React.FC<PixelPortraitProps> = ({ portrait, size = 64, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (ctx) {
      drawDetailedPixelPortrait(ctx, portrait, 80, 80);
    }
  }, [portrait]);

  return (
    <canvas
      ref={ref}
      width={80}
      height={80}
      className={`pixel-portrait-canvas ${className}`}
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
    />
  );
};
