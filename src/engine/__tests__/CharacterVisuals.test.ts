import { describe, expect, it } from 'vitest';
import {
  CHARACTER_VISUALS,
  getCharacterVisual,
  getDefaultCharacterWeapon,
  getPortraitVisual,
  PORTRAIT_VISUALS,
} from '../character/CharacterVisuals';
import { DetectiveId, PortraitId } from '../../types/game';

const PLAYABLE_DETECTIVES: DetectiveId[] = ['cole', 'dante', 'marlowe'];
const PORTRAITS: PortraitId[] = [
  'cole',
  'dante',
  'marlowe',
  'courier',
  'elena',
  'vern',
  'crane',
  'rico',
  'marcus',
  'salazar',
  'radio',
];

describe('character visual profiles', () => {
  it('defines one modular visual identity for every playable detective', () => {
    expect(Object.keys(CHARACTER_VISUALS).sort()).toEqual(PLAYABLE_DETECTIVES.slice().sort());

    const accents = new Set<string>();
    for (const id of PLAYABLE_DETECTIVES) {
      const visual = getCharacterVisual(id);
      accents.add(visual.accent);
      expect(visual.id).toBe(id);
      expect(visual.sprite.coat).toMatch(/^#/);
      expect(visual.portrait.rim).toBe(visual.accent);
      expect(visual.studio.glow).toMatch(/^rgba\(/);
      expect(visual.studio.floor).toMatch(/^rgba\(/);
    }

    expect(accents.size).toBe(PLAYABLE_DETECTIVES.length);
  });

  it('keeps preview defaults in the visual layer instead of duplicating them in UI code', () => {
    expect(getDefaultCharacterWeapon('cole')).toBe('revolver');
    expect(getDefaultCharacterWeapon('dante')).toBe('silenced');
    expect(getDefaultCharacterWeapon('marlowe')).toBe('shotgun');
  });

  it('provides a complete portrait palette for playable and supporting cast', () => {
    expect(Object.keys(PORTRAIT_VISUALS).sort()).toEqual(PORTRAITS.slice().sort());

    for (const id of PORTRAITS) {
      const visual = getPortraitVisual(id);
      expect(visual.backgroundTop).toMatch(/^#/);
      expect(visual.backgroundBottom).toMatch(/^#/);
      expect(visual.rim).toMatch(/^#/);
      expect(visual.skin).toMatch(/^#/);
    }

    expect(getPortraitVisual('cole')).toBe(CHARACTER_VISUALS.cole.portrait);
    expect(getPortraitVisual('dante')).toBe(CHARACTER_VISUALS.dante.portrait);
    expect(getPortraitVisual('marlowe')).toBe(CHARACTER_VISUALS.marlowe.portrait);
  });
});
