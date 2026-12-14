import { describe, expect, it } from 'vitest';
import { EnemyType, SaveRoomKeeperId } from '../../types/game';
import { ENEMY_VISUALS, getEnemyVisual } from '../character/EnemyVisuals';
import { getKeeperVisual, KEEPER_VISUALS } from '../character/NpcVisuals';

const ENEMY_TYPES: EnemyType[] = [
  'zombie-shambler',
  'zombie-stalker',
  'zombie-spitter',
  'zombie-brute',
  'zombie-riot',
  'zombie-bloater',
  'crimson-mutant',
  'gang-thug',
  'mafia-guard',
  'mafia-enforcer',
  'cartel-gunner',
  'boss-vern',
  'boss-crane',
  'boss-rico',
  'boss-marcus',
  'boss-salazar',
];

const KEEPER_IDS: SaveRoomKeeperId[] = [
  'curtis',
  'omar',
  'nadia',
  'helena',
  'chen',
  'tomas',
  'martha',
  'doc-reza',
  'sarge',
  'skipper',
  'armorer',
];

describe('enemy and NPC visual rosters', () => {
  it('covers every enemy type without sharing a silhouette recipe', () => {
    expect(Object.keys(ENEMY_VISUALS).sort()).toEqual(ENEMY_TYPES.slice().sort());

    const zombieTypes = ENEMY_TYPES.filter((id) => id.startsWith('zombie-') || id === 'crimson-mutant');
    const zombieSilhouettes = new Set(
      zombieTypes.map((id) => {
        const visual = getEnemyVisual(id);
        return `${visual.proportions.legRatio}:${visual.proportions.torsoRatio}:${visual.proportions.shoulderScale}:${visual.headwear}:${visual.face}:${visual.accessory}`;
      })
    );
    expect(zombieSilhouettes.size).toBe(zombieTypes.length);

    for (const id of ENEMY_TYPES) {
      const visual = getEnemyVisual(id);
      expect(visual.id).toBe(id);
      expect(visual.palette.cloth).toMatch(/^#/);
      expect(visual.palette.skin).toMatch(/^#/);
      expect(visual.palette.accent).toMatch(/^#/);
      expect(visual.proportions.armReach).toBeGreaterThan(0);
    }
  });

  it('covers all eleven safe-room keepers with distinct role cues', () => {
    expect(Object.keys(KEEPER_VISUALS).sort()).toEqual(KEEPER_IDS.slice().sort());

    const roleCues = new Set(
      KEEPER_IDS.map((id) => {
        const visual = getKeeperVisual(id);
        return `${visual.hatKind}:${visual.prop}:${visual.face}:${visual.portraitRim}`;
      })
    );
    expect(roleCues.size).toBe(KEEPER_IDS.length);

    for (const id of KEEPER_IDS) {
      const visual = getKeeperVisual(id);
      expect(visual.id).toBe(id);
      expect(visual.coat).toMatch(/^#/);
      expect(visual.portraitTop).toMatch(/^#/);
      expect(visual.portraitBottom).toMatch(/^#/);
    }
  });
});
