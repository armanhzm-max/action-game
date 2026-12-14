import { DetectiveId, PortraitId, WeaponId } from '../../types/game';

/**
 * Rendering-only identity data for the playable detectives.
 *
 * Gameplay balance remains in campaignData.ts. Keeping these tokens here gives
 * every character surface (world sprite, portrait, and selection preview) one
 * palette to consume without importing UI or simulation code into the renderer.
 */
export interface CharacterSpritePalette {
  coat: string;
  coatMid: string;
  coatShade: string;
  coatRim: string;
  hat: string;
  hatShade: string;
  hatBand: string;
  pants: string;
  pantsShade: string;
  skin: string;
  skinMid: string;
  skinShade: string;
  hair: string;
  tie: string;
}

export interface PortraitVisualPalette {
  backgroundTop: string;
  backgroundBottom: string;
  rim: string;
  coat: string;
  coatShade: string;
  skin: string;
  skinShade: string;
  skinHighlight: string;
  eyeColor: string;
}

export type CharacterSignature = 'fedora' | 'visor' | 'cigar';
export type CharacterBackpack = 'satchel' | 'covert-pack' | 'ammo-pack';

export interface CharacterStudioTheme {
  glow: string;
  floor: string;
  shadow: string;
}

export interface CharacterVisualProfile {
  id: DetectiveId;
  defaultWeapon: WeaponId;
  accent: string;
  signature: CharacterSignature;
  backpack: CharacterBackpack;
  studio: CharacterStudioTheme;
  sprite: CharacterSpritePalette;
  portrait: PortraitVisualPalette;
}

export const CHARACTER_VISUALS: Record<DetectiveId, CharacterVisualProfile> = {
  cole: {
    id: 'cole',
    defaultWeapon: 'revolver',
    accent: '#f59e0b',
    signature: 'fedora',
    backpack: 'satchel',
    studio: {
      glow: 'rgba(245, 158, 11, 0.24)',
      floor: 'rgba(245, 158, 11, 0.34)',
      shadow: 'rgba(5, 8, 15, 0.94)',
    },
    sprite: {
      coat: '#7d664c',
      coatMid: '#634f3a',
      coatShade: '#423324',
      coatRim: '#b39574',
      hat: '#3a2d21',
      hatShade: '#241b13',
      hatBand: '#d97706',
      pants: '#242f40',
      pantsShade: '#151c26',
      skin: '#ebb891',
      skinMid: '#d49d74',
      skinShade: '#a6724e',
      hair: '#2a1d15',
      tie: '#991b1b',
    },
    portrait: {
      backgroundTop: '#09101d',
      backgroundBottom: '#16243d',
      rim: '#f59e0b',
      coat: '#4a3d31',
      coatShade: '#0b101a',
      skin: '#dfa785',
      skinShade: '#a87050',
      skinHighlight: '#f4cbb0',
      eyeColor: '#334155',
    },
  },
  dante: {
    id: 'dante',
    defaultWeapon: 'silenced',
    accent: '#22d3ee',
    signature: 'visor',
    backpack: 'covert-pack',
    studio: {
      glow: 'rgba(34, 211, 238, 0.24)',
      floor: 'rgba(34, 211, 238, 0.34)',
      shadow: 'rgba(4, 16, 24, 0.94)',
    },
    sprite: {
      coat: '#142636',
      coatMid: '#0f1d29',
      coatShade: '#081018',
      coatRim: '#22d3ee',
      hat: '#132433',
      hatShade: '#0b151e',
      hatBand: '#22d3ee',
      pants: '#111a2e',
      pantsShade: '#0a0f1c',
      skin: '#e5b695',
      skinMid: '#ca9a79',
      skinShade: '#9c6e51',
      hair: '#151e30',
      tie: '#0891b2',
    },
    portrait: {
      backgroundTop: '#041018',
      backgroundBottom: '#0c2638',
      rim: '#22d3ee',
      coat: '#0f1c29',
      coatShade: '#0b101a',
      skin: '#dfa785',
      skinShade: '#a87050',
      skinHighlight: '#f4cbb0',
      eyeColor: '#334155',
    },
  },
  marlowe: {
    id: 'marlowe',
    defaultWeapon: 'shotgun',
    accent: '#ef4444',
    signature: 'cigar',
    backpack: 'ammo-pack',
    studio: {
      glow: 'rgba(239, 68, 68, 0.24)',
      floor: 'rgba(239, 68, 68, 0.34)',
      shadow: 'rgba(23, 13, 10, 0.94)',
    },
    sprite: {
      coat: '#4a241f',
      coatMid: '#361915',
      coatShade: '#210e0b',
      coatRim: '#ef4444',
      hat: '#241715',
      hatShade: '#140c0b',
      hatBand: '#dc2626',
      pants: '#211d1b',
      pantsShade: '#12100e',
      skin: '#945b38',
      skinMid: '#784729',
      skinShade: '#522e19',
      hair: '#171210',
      tie: '#b45309',
    },
    portrait: {
      backgroundTop: '#170d0a',
      backgroundBottom: '#301a12',
      rim: '#ef4444',
      coat: '#3a221b',
      coatShade: '#0b101a',
      skin: '#b37450',
      skinShade: '#824d30',
      skinHighlight: '#cc8e68',
      eyeColor: '#334155',
    },
  },
};

/**
 * Portrait palettes for the wider cast. Playable detectives reuse the exact
 * same values as their world sprites; non-playable portraits remain isolated
 * so future character artists can add or replace one identity at a time.
 */
export const PORTRAIT_VISUALS: Record<PortraitId, PortraitVisualPalette> = {
  cole: CHARACTER_VISUALS.cole.portrait,
  dante: CHARACTER_VISUALS.dante.portrait,
  marlowe: CHARACTER_VISUALS.marlowe.portrait,
  courier: {
    backgroundTop: '#11161f',
    backgroundBottom: '#212a38',
    rim: '#94a3b8',
    coat: '#27272a',
    coatShade: '#0b101a',
    skin: '#dfa785',
    skinShade: '#a87050',
    skinHighlight: '#f4cbb0',
    eyeColor: '#334155',
  },
  elena: {
    backgroundTop: '#081a22',
    backgroundBottom: '#133d4b',
    rim: '#67e8f9',
    coat: '#27272a',
    coatShade: '#0b101a',
    skin: '#f3cbb1',
    skinShade: '#ce987a',
    skinHighlight: '#f4cbb0',
    eyeColor: '#0e7490',
  },
  vern: {
    backgroundTop: '#180820',
    backgroundBottom: '#341042',
    rim: '#f43f5e',
    coat: '#27272a',
    coatShade: '#0b101a',
    skin: '#dfa785',
    skinShade: '#a87050',
    skinHighlight: '#f4cbb0',
    eyeColor: '#334155',
  },
  crane: {
    backgroundTop: '#061714',
    backgroundBottom: '#0d3630',
    rim: '#2dd4bf',
    coat: '#cbd5e1',
    coatShade: '#0b101a',
    skin: '#c8d4c5',
    skinShade: '#8fa18e',
    skinHighlight: '#e2ebe0',
    eyeColor: '#334155',
  },
  rico: {
    backgroundTop: '#1c0b05',
    backgroundBottom: '#3c180c',
    rim: '#fb923c',
    coat: '#27272a',
    coatShade: '#0b101a',
    skin: '#dfa785',
    skinShade: '#a87050',
    skinHighlight: '#f4cbb0',
    eyeColor: '#334155',
  },
  marcus: {
    backgroundTop: '#1c0409',
    backgroundBottom: '#400816',
    rim: '#fb7185',
    coat: '#4c0519',
    coatShade: '#0b101a',
    skin: '#dfa785',
    skinShade: '#a87050',
    skinHighlight: '#f4cbb0',
    eyeColor: '#334155',
  },
  salazar: {
    backgroundTop: '#180408',
    backgroundBottom: '#360812',
    rim: '#dc2626',
    coat: '#450a0a',
    coatShade: '#0b101a',
    skin: '#cf9c7c',
    skinShade: '#a87050',
    skinHighlight: '#f4cbb0',
    eyeColor: '#334155',
  },
  radio: {
    backgroundTop: '#060f1a',
    backgroundBottom: '#0c2136',
    rim: '#38bdf8',
    coat: '#0f172a',
    coatShade: '#0b101a',
    skin: '#dfa785',
    skinShade: '#a87050',
    skinHighlight: '#f4cbb0',
    eyeColor: '#334155',
  },
};

export function getCharacterVisual(id: DetectiveId): CharacterVisualProfile {
  return CHARACTER_VISUALS[id];
}

export function getPortraitVisual(id: PortraitId): PortraitVisualPalette {
  return PORTRAIT_VISUALS[id];
}

export function getDefaultCharacterWeapon(id: DetectiveId): WeaponId {
  return CHARACTER_VISUALS[id].defaultWeapon;
}
