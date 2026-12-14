import { SaveRoomKeeperId } from '../../types/game';

export type KeeperHatKind =
  | 'police'
  | 'flatcap'
  | 'hardhat'
  | 'none'
  | 'captain'
  | 'beret'
  | 'headband'
  | 'visor';

export type KeeperProp =
  | 'coffee'
  | 'radio'
  | 'wrench'
  | 'clipboard'
  | 'lantern'
  | 'caliper'
  | 'tablet'
  | 'shotgun'
  | 'compass'
  | 'ammo-belt';

export type KeeperFace = 'clean' | 'bearded' | 'glasses' | 'medical' | 'weathered';

export interface KeeperVisualProfile {
  id: SaveRoomKeeperId;
  coat: string;
  coatShade: string;
  shirt: string;
  tieOrAccent: string;
  pants: string;
  skin: string;
  skinShade: string;
  skinHighlight: string;
  hair: string;
  eye: string;
  hatKind: KeeperHatKind;
  hatColor: string;
  hatTrim: string;
  prop: KeeperProp;
  face: KeeperFace;
  beard?: string;
  glasses?: boolean;
  stethoscope?: boolean;
  portraitTop: string;
  portraitBottom: string;
  portraitRim: string;
}

/** Rendering identity for all eleven unique safe-room keepers. */
export const KEEPER_VISUALS: Record<SaveRoomKeeperId, KeeperVisualProfile> = {
  curtis: {
    id: 'curtis', coat: '#1e3a5f', coatShade: '#0f2138', shirt: '#93c5fd', tieOrAccent: '#fbbf24',
    pants: '#172554', skin: '#e6b48e', skinShade: '#b8825e', skinHighlight: '#f5d0af', hair: '#3b281c', eye: '#172554',
    hatKind: 'police', hatColor: '#1e3a8a', hatTrim: '#fbbf24', prop: 'coffee', face: 'bearded', beard: '#4a3528',
    portraitTop: '#071426', portraitBottom: '#15345a', portraitRim: '#60a5fa',
  },
  omar: {
    id: 'omar', coat: '#5c3317', coatShade: '#3b1f0c', shirt: '#a8a29e', tieOrAccent: '#d97706',
    pants: '#292524', skin: '#c48d68', skinShade: '#8c5d3f', skinHighlight: '#e5b194', hair: '#1c1917', eye: '#111827',
    hatKind: 'flatcap', hatColor: '#44403c', hatTrim: '#78716c', prop: 'radio', face: 'glasses', beard: '#292524', glasses: true,
    portraitTop: '#17100b', portraitBottom: '#3f2411', portraitRim: '#f59e0b',
  },
  nadia: {
    id: 'nadia', coat: '#1e40af', coatShade: '#172554', shirt: '#f97316', tieOrAccent: '#facc15',
    pants: '#1e293b', skin: '#ecc2a1', skinShade: '#bf8e6b', skinHighlight: '#f6d5ba', hair: '#2c1914', eye: '#0f172a',
    hatKind: 'hardhat', hatColor: '#eab308', hatTrim: '#fef08a', prop: 'wrench', face: 'clean',
    portraitTop: '#071c3b', portraitBottom: '#153b72', portraitRim: '#facc15',
  },
  helena: {
    id: 'helena', coat: '#e2e8f0', coatShade: '#94a3b8', shirt: '#0d9488', tieOrAccent: '#34d399',
    pants: '#1e293b', skin: '#f1cab0', skinShade: '#c79779', skinHighlight: '#ffe1c7', hair: '#7c2d12', eye: '#134e4a',
    hatKind: 'none', hatColor: '#e2e8f0', hatTrim: '#34d399', prop: 'clipboard', face: 'medical', stethoscope: true,
    portraitTop: '#072b31', portraitBottom: '#125765', portraitRim: '#34d399',
  },
  chen: {
    id: 'chen', coat: '#a16207', coatShade: '#713f12', shirt: '#1e293b', tieOrAccent: '#fbbf24',
    pants: '#0f172a', skin: '#e5b78e', skinShade: '#b0825a', skinHighlight: '#f4ceab', hair: '#334155', eye: '#0f172a',
    hatKind: 'captain', hatColor: '#0f172a', hatTrim: '#f59e0b', prop: 'lantern', face: 'weathered', beard: '#64748b',
    portraitTop: '#241707', portraitBottom: '#664116', portraitRim: '#fbbf24',
  },
  tomas: {
    id: 'tomas', coat: '#451a03', coatShade: '#271002', shirt: '#991b1b', tieOrAccent: '#f59e0b',
    pants: '#1c1917', skin: '#dfa782', skinShade: '#ad7753', skinHighlight: '#f2c19f', hair: '#cbd5e1', eye: '#111827',
    hatKind: 'visor', hatColor: '#065f46', hatTrim: '#94a3b8', prop: 'caliper', face: 'glasses', beard: '#e2e8f0', glasses: true,
    portraitTop: '#241007', portraitBottom: '#5b2413', portraitRim: '#fb923c',
  },
  martha: {
    id: 'martha', coat: '#581c87', coatShade: '#3b0764', shirt: '#f8fafc', tieOrAccent: '#eab308',
    pants: '#1e1b4b', skin: '#8c5334', skinShade: '#5e341e', skinHighlight: '#c48760', hair: '#0f172a', eye: '#fef3c7',
    hatKind: 'none', hatColor: '#3b0764', hatTrim: '#f59e0b', prop: 'radio', face: 'clean',
    portraitTop: '#1c0a2e', portraitBottom: '#4a1671', portraitRim: '#eab308',
  },
  'doc-reza': {
    id: 'doc-reza', coat: '#f1f5f9', coatShade: '#cbd5e1', shirt: '#1e3a8a', tieOrAccent: '#22d3ee',
    pants: '#334155', skin: '#dfb18c', skinShade: '#ac7e59', skinHighlight: '#f1c5a4', hair: '#1e293b', eye: '#0f766e',
    hatKind: 'none', hatColor: '#cbd5e1', hatTrim: '#22d3ee', prop: 'tablet', face: 'medical', beard: '#334155', glasses: true, stethoscope: true,
    portraitTop: '#071c2d', portraitBottom: '#124d63', portraitRim: '#22d3ee',
  },
  sarge: {
    id: 'sarge', coat: '#365314', coatShade: '#1a2e05', shirt: '#1e293b', tieOrAccent: '#a3e635',
    pants: '#1f2937', skin: '#c98e68', skinShade: '#915f40', skinHighlight: '#e9b18d', hair: '#27272a', eye: '#ecfccb',
    hatKind: 'beret', hatColor: '#15803d', hatTrim: '#fde047', prop: 'shotgun', face: 'weathered',
    portraitTop: '#0d1c0b', portraitBottom: '#294d16', portraitRim: '#a3e635',
  },
  skipper: {
    id: 'skipper', coat: '#1e293b', coatShade: '#0f172a', shirt: '#7f1d1d', tieOrAccent: '#f8fafc',
    pants: '#090d14', skin: '#dca782', skinShade: '#a67452', skinHighlight: '#f2c09d', hair: '#94a3b8', eye: '#e0f2fe',
    hatKind: 'captain', hatColor: '#f8fafc', hatTrim: '#0f172a', prop: 'compass', face: 'weathered', beard: '#94a3b8',
    portraitTop: '#091321', portraitBottom: '#1e3b62', portraitRim: '#f8fafc',
  },
  armorer: {
    id: 'armorer', coat: '#7f1d1d', coatShade: '#450a0a', shirt: '#27272a', tieOrAccent: '#f97316',
    pants: '#18181b', skin: '#d89f79', skinShade: '#a16b49', skinHighlight: '#efbc98', hair: '#09090b', eye: '#ffedd5',
    hatKind: 'headband', hatColor: '#dc2626', hatTrim: '#facc15', prop: 'ammo-belt', face: 'bearded',
    portraitTop: '#26080a', portraitBottom: '#64131a', portraitRim: '#f97316',
  },
};

export function getKeeperVisual(id: SaveRoomKeeperId): KeeperVisualProfile {
  return KEEPER_VISUALS[id];
}
