import { EnemyType } from '../../types/game';

export type EnemyHeadwear =
  | 'none'
  | 'hood'
  | 'hazmat-hood'
  | 'iron-helmet'
  | 'riot-helmet'
  | 'bandana'
  | 'guard-cap'
  | 'fedora'
  | 'enforcer-crown'
  | 'respirator'
  | 'bio-visor'
  | 'officer-cap'
  | 'crimson-poncho';

export type EnemyFace =
  | 'jaw-split'
  | 'single-eye'
  | 'gas-mask'
  | 'jaw-plate'
  | 'riot-visor'
  | 'cyst'
  | 'split-face'
  | 'bandit'
  | 'guard'
  | 'scar'
  | 'respirator'
  | 'lab-visor'
  | 'cigar'
  | 'monocle'
  | 'mask';

export type EnemyAccessory =
  | 'torn-collar'
  | 'shiv'
  | 'acid-tank'
  | 'chain'
  | 'riot-shield'
  | 'chemical-vials'
  | 'crystal-arm'
  | 'bandolier'
  | 'radio'
  | 'pauldrons'
  | 'bio-canisters'
  | 'cigar'
  | 'officer-medal'
  | 'gold-weapon'
  | 'none';

export interface EnemyVisualPalette {
  skin: string;
  skinShade: string;
  skinHighlight: string;
  cloth: string;
  clothShade: string;
  trim: string;
  accent: string;
  eye: string;
  wound: string;
  metal: string;
  leather: string;
  weapon: string;
}

export interface EnemyProportions {
  /** Fraction of the logical height occupied by legs. */
  legRatio: number;
  /** Fraction of the logical height occupied by the torso. */
  torsoRatio: number;
  /** Give the silhouette a deliberately broad or narrow leg stance. */
  wideLegs: boolean;
  /** Extra reach in the attack pose, in the 4x art coordinate system. */
  armReach: number;
  /** Relative width multiplier for shoulders and torso. */
  shoulderScale: number;
}

export interface EnemyVisualProfile {
  id: EnemyType;
  palette: EnemyVisualPalette;
  proportions: EnemyProportions;
  headwear: EnemyHeadwear;
  face: EnemyFace;
  accessory: EnemyAccessory;
}

const zombie = (
  id: EnemyType,
  palette: EnemyVisualPalette,
  proportions: EnemyProportions,
  headwear: EnemyHeadwear,
  face: EnemyFace,
  accessory: EnemyAccessory
): EnemyVisualProfile => ({ id, palette, proportions, headwear, face, accessory });

const syndicate = zombie;

/**
 * Every enemy type in game data has a visual identity here. This is deliberately
 * rendering-only: combat stats, factions, names, and behavior stay in the
 * simulation and level data.
 */
export const ENEMY_VISUALS: Record<EnemyType, EnemyVisualProfile> = {
  'zombie-shambler': zombie(
    'zombie-shambler',
    {
      skin: '#6f9167', skinShade: '#435e3e', skinHighlight: '#b7d5a5',
      cloth: '#334155', clothShade: '#1e293b', trim: '#cbd5e1', accent: '#991b1b',
      eye: '#fde047', wound: '#ef4444', metal: '#64748b', leather: '#4b2e1f', weapon: '#991b1b',
    },
    { legRatio: 0.37, torsoRatio: 0.38, wideLegs: false, armReach: 9, shoulderScale: 1 },
    'none', 'jaw-split', 'torn-collar'
  ),
  'zombie-stalker': zombie(
    'zombie-stalker',
    {
      skin: '#4a7a64', skinShade: '#294a3b', skinHighlight: '#93c6a8',
      cloth: '#1e293b', clothShade: '#273549', trim: '#e2e8f0', accent: '#dc2626',
      eye: '#ef4444', wound: '#b91c1c', metal: '#cbd5e1', leather: '#42261d', weapon: '#e2e8f0',
    },
    { legRatio: 0.44, torsoRatio: 0.34, wideLegs: false, armReach: 14, shoulderScale: 0.82 },
    'hood', 'single-eye', 'shiv'
  ),
  'zombie-spitter': zombie(
    'zombie-spitter',
    {
      skin: '#4a7a42', skinShade: '#234a2a', skinHighlight: '#bef264',
      cloth: '#eab308', clothShade: '#a16207', trim: '#d9f99d', accent: '#65a30d',
      eye: '#d9f99d', wound: '#84cc16', metal: '#475569', leather: '#713f12', weapon: '#84cc16',
    },
    { legRatio: 0.33, torsoRatio: 0.44, wideLegs: false, armReach: 12, shoulderScale: 1.06 },
    'hazmat-hood', 'gas-mask', 'acid-tank'
  ),
  'zombie-brute': zombie(
    'zombie-brute',
    {
      skin: '#58697d', skinShade: '#334155', skinHighlight: '#cbd5e1',
      cloth: '#475569', clothShade: '#1e293b', trim: '#cbd5e1', accent: '#991b1b',
      eye: '#f97316', wound: '#991b1b', metal: '#94a3b8', leather: '#451a03', weapon: '#475569',
    },
    { legRatio: 0.3, torsoRatio: 0.46, wideLegs: true, armReach: 16, shoulderScale: 1.46 },
    'iron-helmet', 'jaw-plate', 'chain'
  ),
  'zombie-riot': zombie(
    'zombie-riot',
    {
      skin: '#566d7a', skinShade: '#2c3d47', skinHighlight: '#a7c0ca',
      cloth: '#334155', clothShade: '#0f172a', trim: '#38bdf8', accent: '#ef4444',
      eye: '#38bdf8', wound: '#b91c1c', metal: '#64748b', leather: '#1e3a5f', weapon: '#1e3a5f',
    },
    { legRatio: 0.34, torsoRatio: 0.44, wideLegs: true, armReach: 10, shoulderScale: 1.2 },
    'riot-helmet', 'riot-visor', 'riot-shield'
  ),
  'zombie-bloater': zombie(
    'zombie-bloater',
    {
      skin: '#65803d', skinShade: '#2b3817', skinHighlight: '#bef264',
      cloth: '#4d7c0f', clothShade: '#1e2412', trim: '#fde047', accent: '#22d3ee',
      eye: '#fb923c', wound: '#a3e635', metal: '#64748b', leather: '#3f3f46', weapon: '#84cc16',
    },
    { legRatio: 0.23, torsoRatio: 0.54, wideLegs: true, armReach: 15, shoulderScale: 1.65 },
    'none', 'cyst', 'chemical-vials'
  ),
  'crimson-mutant': zombie(
    'crimson-mutant',
    {
      skin: '#9f1239', skinShade: '#4c0519', skinHighlight: '#fda4af',
      cloth: '#be123c', clothShade: '#271217', trim: '#fda4af', accent: '#f43f5e',
      eye: '#fecdd3', wound: '#fb7185', metal: '#fda4af', leather: '#450a0a', weapon: '#fb7185',
    },
    { legRatio: 0.42, torsoRatio: 0.38, wideLegs: false, armReach: 18, shoulderScale: 1.02 },
    'crimson-poncho', 'split-face', 'crystal-arm'
  ),
  'gang-thug': syndicate(
    'gang-thug',
    {
      skin: '#e2a984', skinShade: '#a96847', skinHighlight: '#f7d0af',
      cloth: '#7c2d12', clothShade: '#431407', trim: '#fb923c', accent: '#b91c1c',
      eye: '#111827', wound: '#ef4444', metal: '#64748b', leather: '#451a03', weapon: '#64748b',
    },
    { legRatio: 0.39, torsoRatio: 0.38, wideLegs: false, armReach: 10, shoulderScale: 0.92 },
    'bandana', 'bandit', 'bandolier'
  ),
  'mafia-guard': syndicate(
    'mafia-guard',
    {
      skin: '#dfb090', skinShade: '#9f6b4d', skinHighlight: '#f3c7a7',
      cloth: '#1e293b', clothShade: '#0f172a', trim: '#f59e0b', accent: '#fbbf24',
      eye: '#111827', wound: '#991b1b', metal: '#94a3b8', leather: '#271b18', weapon: '#94a3b8',
    },
    { legRatio: 0.39, torsoRatio: 0.39, wideLegs: false, armReach: 10, shoulderScale: 1.02 },
    'guard-cap', 'guard', 'radio'
  ),
  'mafia-enforcer': syndicate(
    'mafia-enforcer',
    {
      skin: '#d89f7c', skinShade: '#8f593e', skinHighlight: '#f0c0a1',
      cloth: '#312e81', clothShade: '#1e1b4b', trim: '#a855f7', accent: '#c084fc',
      eye: '#e9d5ff', wound: '#7e22ce', metal: '#e2e8f0', leather: '#2e1065', weapon: '#e2e8f0',
    },
    { legRatio: 0.35, torsoRatio: 0.44, wideLegs: true, armReach: 13, shoulderScale: 1.18 },
    'fedora', 'scar', 'pauldrons'
  ),
  'cartel-gunner': syndicate(
    'cartel-gunner',
    {
      skin: '#d49a76', skinShade: '#8b5137', skinHighlight: '#edb895',
      cloth: '#450a0a', clothShade: '#2b0606', trim: '#f43f5e', accent: '#fb7185',
      eye: '#fee2e2', wound: '#ef4444', metal: '#475569', leather: '#450a0a', weapon: '#475569',
    },
    { legRatio: 0.38, torsoRatio: 0.4, wideLegs: false, armReach: 14, shoulderScale: 1.06 },
    'respirator', 'respirator', 'bandolier'
  ),
  'boss-vern': syndicate(
    'boss-vern',
    {
      skin: '#e5b18a', skinShade: '#a36243', skinHighlight: '#f7cfac',
      cloth: '#581c87', clothShade: '#2e1065', trim: '#f43f5e', accent: '#c084fc',
      eye: '#fda4af', wound: '#f43f5e', metal: '#e2e8f0', leather: '#2e1065', weapon: '#e2e8f0',
    },
    { legRatio: 0.31, torsoRatio: 0.5, wideLegs: true, armReach: 18, shoulderScale: 1.42 },
    'enforcer-crown', 'monocle', 'pauldrons'
  ),
  'boss-crane': syndicate(
    'boss-crane',
    {
      skin: '#d6a580', skinShade: '#8c5b41', skinHighlight: '#efd0b2',
      cloth: '#134e4a', clothShade: '#042f2e', trim: '#2dd4bf', accent: '#5eead4',
      eye: '#ccfbf1', wound: '#14b8a6', metal: '#cbd5e1', leather: '#134e4a', weapon: '#cbd5e1',
    },
    { legRatio: 0.34, torsoRatio: 0.47, wideLegs: true, armReach: 16, shoulderScale: 1.26 },
    'bio-visor', 'lab-visor', 'bio-canisters'
  ),
  'boss-rico': syndicate(
    'boss-rico',
    {
      skin: '#c98e6b', skinShade: '#7c4630', skinHighlight: '#e8b596',
      cloth: '#7c2d12', clothShade: '#431407', trim: '#fb923c', accent: '#fdba74',
      eye: '#ffedd5', wound: '#ea580c', metal: '#facc15', leather: '#431407', weapon: '#facc15',
    },
    { legRatio: 0.38, torsoRatio: 0.43, wideLegs: true, armReach: 14, shoulderScale: 1.25 },
    'fedora', 'cigar', 'cigar'
  ),
  'boss-marcus': syndicate(
    'boss-marcus',
    {
      skin: '#e5b18a', skinShade: '#a36243', skinHighlight: '#f7cfac',
      cloth: '#7f1d1d', clothShade: '#450a0a', trim: '#38bdf8', accent: '#7dd3fc',
      eye: '#bae6fd', wound: '#38bdf8', metal: '#94a3b8', leather: '#090d16', weapon: '#94a3b8',
    },
    { legRatio: 0.32, torsoRatio: 0.49, wideLegs: true, armReach: 17, shoulderScale: 1.36 },
    'officer-cap', 'monocle', 'officer-medal'
  ),
  'boss-salazar': syndicate(
    'boss-salazar',
    {
      skin: '#d9a483', skinShade: '#945d43', skinHighlight: '#f0c0a1',
      cloth: '#4c0519', clothShade: '#27020d', trim: '#ef4444', accent: '#fca5a5',
      eye: '#fee2e2', wound: '#dc2626', metal: '#fde047', leather: '#450a0a', weapon: '#fde047',
    },
    { legRatio: 0.3, torsoRatio: 0.51, wideLegs: true, armReach: 20, shoulderScale: 1.5 },
    'crimson-poncho', 'mask', 'gold-weapon'
  ),
};

export function getEnemyVisual(id: EnemyType): EnemyVisualProfile {
  return ENEMY_VISUALS[id];
}
