import React, { useEffect, useRef } from 'react';
import { drawEnemyPortrait } from '../engine/PixelPortraits';
import { EnemyType } from '../types/game';

interface EnemyPortraitProps {
  enemyType: EnemyType;
  size?: number;
  className?: string;
}

/** Reusable enemy/boss portrait surface for roster, codex, and future dossier UI. */
export const EnemyPortrait: React.FC<EnemyPortraitProps> = ({ enemyType, size = 64, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) drawEnemyPortrait(ctx, enemyType, 80, 80);
  }, [enemyType]);

  return (
    <canvas
      ref={ref}
      width={80}
      height={80}
      className={`enemy-portrait-canvas ${className}`}
      role="img"
      aria-label={`${enemyType} enemy portrait`}
      data-enemy-type={enemyType}
      style={{ width: size, height: size, imageRendering: 'pixelated', display: 'block' }}
    />
  );
};
