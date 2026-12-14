import { getPortraitVisual } from './character/CharacterVisuals';
import { getEnemyVisual } from './character/EnemyVisuals';
import { getKeeperVisual } from './character/NpcVisuals';
import { EnemyType, PortraitId, SaveRoomKeeperId } from '../types/game';

export function drawDetailedPixelPortrait(
  ctx: CanvasRenderingContext2D,
  portrait: PortraitId,
  w = 80,
  h = 80
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  ctx.save();
  ctx.scale(w / 80, h / 80);

  const visual = getPortraitVisual(portrait);
  const { backgroundTop: bgTop, backgroundBottom: bgBot, rim } = visual;

  // Atmospheric gradient + subtle pixel scanlines
  const g = ctx.createLinearGradient(0, 0, 0, 80);
  g.addColorStop(0, bgTop);
  g.addColorStop(1, bgBot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 80, 80);

  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let sy = 0; sy < 80; sy += 2) {
    ctx.fillRect(0, sy, 80, 1);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(6 + i * 10, 5, 1, 14);
    ctx.fillRect(3 + i * 10, 26, 1, 12);
  }

  if (portrait === 'radio') {
    // Detailed pixel walkie-talkie / oscilloscope receiver
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(17, 19, 46, 54);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(19, 21, 42, 50);
    ctx.fillStyle = '#334155';
    ctx.fillRect(21, 23, 38, 22);
    // Glowing oscilloscope waveform
    ctx.fillStyle = '#082f49';
    ctx.fillRect(23, 25, 34, 18);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(25, 34, 6, 2);
    ctx.fillRect(31, 29, 4, 10);
    ctx.fillRect(35, 32, 6, 4);
    ctx.fillRect(41, 27, 4, 14);
    ctx.fillRect(45, 33, 10, 2);
    // Dials & Knobs
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(22, 48, 5, 5);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(30, 48, 5, 5);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(52, 48, 5, 5);
    // Antenna + blinking beacon
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(52, 4, 4, 17);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(51, 3, 6, 4);
    // Speaker grill
    ctx.fillStyle = '#090d14';
    for (let y = 57; y < 69; y += 3) {
      ctx.fillRect(23, y, 34, 2);
    }
    ctx.restore();
    return;
  }

  // Shoulders, Trench Coat, Lapels & Shirt rendered onto an 80x80 scratch buffer for crisp dark pixel outline!
  const fg = document.createElement('canvas');
  fg.width = 80;
  fg.height = 80;
  const fCtx = fg.getContext('2d')!;
  fCtx.imageSmoothingEnabled = false;
  const mainCtx = ctx;
  ctx = fCtx;

  const coatColor = visual.coat;
  const coatShade = visual.coatShade;

  // Outer Coat Silhouette
  ctx.fillStyle = coatColor;
  ctx.fillRect(10, 58, 60, 22);
  ctx.fillRect(14, 54, 52, 6);
  // Shoulder seam highlights
  ctx.fillStyle = rim;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(14, 54, 52, 2);
  ctx.globalAlpha = 1;
  // Coat side shadow
  ctx.fillStyle = coatShade;
  ctx.fillRect(10, 58, 8, 22);

  // Inner Dress Shirt & Tie / Scarf
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(30, 56, 20, 24);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(30, 56, 3, 24);
  // Crisp Tie
  ctx.fillStyle = rim;
  ctx.fillRect(38, 58, 4, 22);
  ctx.fillRect(37, 58, 6, 4);

  // Dramatic Up-Turned Coat Collar & Lapels
  ctx.fillStyle = coatColor;
  ctx.fillRect(20, 52, 10, 18);
  ctx.fillRect(50, 52, 10, 18);
  ctx.fillStyle = rim;
  ctx.fillRect(21, 53, 2, 14);
  ctx.fillRect(57, 53, 2, 14);

  // Detective Gold Badge on Cole / Marlowe lapel
  if (portrait === 'cole' || portrait === 'marlowe') {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(18, 64, 5, 6);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(19, 65, 3, 3);
  }

  // Neck + Chin Shadow
  const skinBase = visual.skin;
  const skinShade = visual.skinShade;
  const skinHi = visual.skinHighlight;

  ctx.fillStyle = skinShade;
  ctx.fillRect(32, 48, 16, 10);
  ctx.fillStyle = '#5c3824';
  ctx.fillRect(32, 49, 16, 3);

  // Ears
  ctx.fillStyle = skinShade;
  ctx.fillRect(21, 31, 4, 9);
  ctx.fillRect(55, 31, 4, 9);

  // Detailed Sculpted Head & Cheekbones
  ctx.fillStyle = skinBase;
  ctx.fillRect(24, 18, 32, 32);
  ctx.fillRect(26, 48, 28, 4);
  ctx.fillRect(29, 51, 22, 3);
  // Left ambient shadow & right rim glow
  ctx.fillStyle = skinShade;
  ctx.fillRect(24, 20, 6, 28);
  ctx.fillRect(27, 46, 24, 4);
  ctx.fillStyle = skinHi;
  ctx.fillRect(35, 22, 10, 6); // forehead highlight
  ctx.fillRect(46, 35, 6, 5); // right cheekbone highlight
  ctx.fillStyle = rim;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(54, 23, 2, 22);
  ctx.globalAlpha = 1;

  // Brow Shadow & Eyebrows
  ctx.fillStyle = skinShade;
  ctx.fillRect(28, 26, 24, 3);
  ctx.fillStyle = '#181412';
  ctx.fillRect(28, 26, 9, 2);
  ctx.fillRect(43, 26, 9, 2);
  ctx.fillRect(36, 27, 2, 2);
  ctx.fillRect(42, 27, 2, 2);

  // Detailed Eyes (Sclera, Iris, Pupil, Catchlight) OR Visor/Glasses
  if (portrait === 'dante') {
    ctx.fillStyle = '#062633';
    ctx.fillRect(26, 29, 28, 8);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(28, 31, 10, 4);
    ctx.fillRect(42, 31, 10, 4);
    ctx.fillStyle = '#cffafe';
    ctx.fillRect(29, 31, 4, 2);
    ctx.fillRect(43, 31, 4, 2);
  } else if (portrait === 'crane') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(29, 31, 7, 4);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(31, 31, 3, 4);
    // Cybernetic lab optic scanner over right eye
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(41, 29, 13, 8);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(43, 31, 9, 4);
    ctx.fillStyle = '#ccfbf1';
    ctx.fillRect(46, 32, 3, 2);
  } else if (portrait === 'rico' || portrait === 'salazar') {
    // Noir tinted sunglasses with metallic rim highlight
    ctx.fillStyle = '#09090b';
    ctx.fillRect(26, 30, 12, 7);
    ctx.fillRect(42, 30, 12, 7);
    ctx.fillRect(38, 32, 4, 2);
    ctx.fillStyle = rim;
    ctx.fillRect(28, 31, 4, 2);
    ctx.fillRect(44, 31, 4, 2);
  } else {
    // Expressive detailed micro-pixel eyes!
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(29, 31, 7, 4);
    ctx.fillRect(44, 31, 7, 4);
    ctx.fillStyle = visual.eyeColor;
    ctx.fillRect(31, 31, 4, 4);
    ctx.fillRect(46, 31, 4, 4);
    ctx.fillStyle = '#020617';
    ctx.fillRect(32, 32, 2, 2);
    ctx.fillRect(47, 32, 2, 2);
    // Eye sparkle
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(31, 31, 1, 1);
    ctx.fillRect(46, 31, 1, 1);
  }

  // Sculpted Nose
  ctx.fillStyle = skinShade;
  ctx.fillRect(38, 31, 4, 10);
  ctx.fillStyle = skinHi;
  ctx.fillRect(39, 32, 2, 6);
  ctx.fillStyle = '#6b422a';
  ctx.fillRect(37, 40, 2, 1);
  ctx.fillRect(41, 40, 2, 1);

  // Scars, Stubble Dots, Beard, Cigars & Masks
  if (portrait === 'cole') {
    // Cheek scar + stitched detail
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(46, 36, 4, 6);
    ctx.fillStyle = '#fca5a5';
    ctx.fillRect(47, 37, 1, 4);
    // Stippled 5 o'clock shadow
    ctx.fillStyle = '#5c3c2c';
    for (let y = 43; y < 52; y += 2) {
      for (let x = 28 + (y % 4 === 1 ? 1 : 0); x < 52; x += 3) {
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#472d20';
    ctx.fillRect(35, 45, 10, 2);
  } else if (portrait === 'marlowe') {
    // Full thick beard + smoldering cigar
    ctx.fillStyle = '#1c1410';
    ctx.fillRect(26, 40, 28, 13);
    ctx.fillRect(30, 52, 20, 3);
    ctx.fillStyle = '#382a23';
    ctx.fillRect(32, 42, 16, 4);
    // Cigar
    ctx.fillStyle = '#78350f';
    ctx.fillRect(43, 45, 15, 3);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(57, 45, 3, 3);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.fillRect(58, 37, 2, 7);
    ctx.fillRect(60, 32, 2, 5);
  } else if (portrait === 'dante') {
    // Tactical stealth mask over lower face
    ctx.fillStyle = '#09111c';
    ctx.fillRect(24, 39, 32, 14);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(28, 41, 24, 3);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(36, 46, 8, 2);
  } else if (portrait === 'salazar') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(32, 43, 16, 10);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(27, 36, 2, 9);
  } else if (portrait === 'vern') {
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(25, 42, 30, 10);
    ctx.fillStyle = '#fecaca';
    ctx.fillRect(35, 44, 10, 2);
  } else if (portrait === 'elena') {
    ctx.fillStyle = '#b95353';
    ctx.fillRect(35, 45, 10, 2);
    ctx.fillStyle = '#f4cbb0';
    ctx.fillRect(37, 46, 6, 1);
  } else {
    ctx.fillStyle = '#6b422a';
    ctx.fillRect(35, 45, 10, 2);
  }

  // Hair / Fedora Hat / Hood
  if (portrait === 'cole' || portrait === 'marcus') {
    const hatMain = portrait === 'marcus' ? '#270911' : '#181f2c';
    const hatLight = portrait === 'marcus' ? '#4a1222' : '#2c374f';
    ctx.fillStyle = hatMain;
    ctx.fillRect(16, 19, 48, 5); // fedora brim
    ctx.fillRect(22, 8, 36, 12);
    ctx.fillStyle = hatLight;
    ctx.fillRect(24, 9, 28, 3);
    ctx.fillStyle = rim;
    ctx.fillRect(22, 17, 36, 2); // hat band
    // Shadow cast across forehead
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(24, 24, 32, 3);
  } else if (portrait === 'marlowe') {
    ctx.fillStyle = '#292117';
    ctx.fillRect(13, 18, 54, 5);
    ctx.fillRect(24, 8, 32, 11);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(24, 16, 32, 2);
  } else if (portrait === 'dante') {
    ctx.fillStyle = '#09101a';
    ctx.fillRect(18, 10, 44, 15);
    ctx.fillRect(18, 18, 7, 30);
    ctx.fillRect(55, 18, 7, 30);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(22, 12, 36, 3);
  } else if (portrait === 'elena') {
    ctx.fillStyle = '#171524';
    ctx.fillRect(21, 13, 38, 13);
    ctx.fillRect(19, 20, 7, 34);
    ctx.fillRect(54, 20, 7, 34);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(23, 18, 34, 3);
  } else if (portrait === 'vern') {
    ctx.fillStyle = '#7e22ce';
    ctx.fillRect(34, 6, 12, 16);
    ctx.fillRect(29, 13, 22, 8);
    ctx.fillStyle = '#c084fc';
    ctx.fillRect(37, 8, 6, 6);
  } else {
    ctx.fillStyle = portrait === 'crane' ? '#94a3b8' : '#18181b';
    ctx.fillRect(23, 13, 34, 10);
    ctx.fillStyle = portrait === 'crane' ? '#cbd5e1' : '#3f3f46';
    ctx.fillRect(27, 14, 18, 3);
  }

  // Restore target ctx & stamp crisp #05080f silhouette + colored figure
  ctx = mainCtx;
  const ol = document.createElement('canvas');
  ol.width = 80;
  ol.height = 80;
  const oCtx = ol.getContext('2d')!;
  oCtx.drawImage(fg, 0, 0);
  oCtx.globalCompositeOperation = 'source-in';
  oCtx.fillStyle = '#05080f';
  oCtx.fillRect(0, 0, 80, 80);
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [ox, oy] of dirs) {
    ctx.drawImage(ol, ox, oy);
  }
  ctx.drawImage(fg, 0, 0);

  ctx.restore();
}

/** Draws a keeper portrait using the same role palette as the in-world NPC. */
export function drawKeeperPortrait(
  ctx: CanvasRenderingContext2D,
  keeperId: SaveRoomKeeperId,
  w = 80,
  h = 80
): void {
  const visual = getKeeperVisual(keeperId);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.scale(w / 80, h / 80);

  const bg = ctx.createLinearGradient(0, 0, 0, 80);
  bg.addColorStop(0, visual.portraitTop);
  bg.addColorStop(1, visual.portraitBottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 80, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.045)';
  for (let y = 0; y < 80; y += 2) ctx.fillRect(0, y, 80, 1);

  // Shoulder silhouette and role-colored collar.
  ctx.fillStyle = '#05080f';
  ctx.fillRect(7, 55, 66, 25);
  ctx.fillStyle = visual.coat;
  ctx.fillRect(10, 57, 60, 23);
  ctx.fillStyle = visual.coatShade;
  ctx.fillRect(10, 57, 9, 23);
  ctx.fillStyle = visual.shirt;
  ctx.fillRect(30, 56, 20, 24);
  ctx.fillStyle = visual.tieOrAccent;
  ctx.fillRect(38, 57, 4, 22);
  ctx.fillRect(36, 57, 8, 4);
  ctx.fillStyle = visual.portraitRim;
  ctx.globalAlpha = 0.7;
  ctx.fillRect(12, 56, 56, 2);
  ctx.globalAlpha = 1;

  // Face, hair and readable expression blocks.
  ctx.fillStyle = '#05080f';
  ctx.fillRect(20, 19, 40, 38);
  ctx.fillStyle = visual.skinShade;
  ctx.fillRect(23, 24, 34, 30);
  ctx.fillStyle = visual.skin;
  ctx.fillRect(27, 21, 28, 32);
  ctx.fillRect(30, 51, 20, 6);
  ctx.fillStyle = visual.skinHighlight;
  ctx.fillRect(44, 27, 8, 7);
  ctx.fillStyle = visual.hair;
  ctx.fillRect(22, 18, 36, 9);
  ctx.fillRect(25, 15, 30, 7);
  if (keeperId === 'helena') {
    ctx.fillRect(19, 24, 8, 29);
    ctx.fillRect(53, 24, 8, 26);
  }

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(28, 31, 8, 4);
  ctx.fillRect(44, 31, 8, 4);
  ctx.fillStyle = visual.eye;
  ctx.fillRect(31, 32, 3, 3);
  ctx.fillRect(47, 32, 3, 3);
  ctx.fillStyle = visual.skinShade;
  ctx.fillRect(38, 35, 4, 8);

  if (visual.glasses) {
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 29, 13, 8);
    ctx.strokeRect(42, 29, 13, 8);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(39, 32, 4, 2);
  }
  if (visual.beard) {
    ctx.fillStyle = visual.beard;
    ctx.fillRect(28, 42, 25, 13);
    ctx.fillStyle = visual.skinShade;
    ctx.fillRect(35, 43, 10, 3);
  }
  if (visual.face === 'weathered') {
    ctx.fillStyle = visual.tieOrAccent;
    ctx.fillRect(47, 37, 2, 9);
  }
  if (visual.stethoscope) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(31, 54);
    ctx.lineTo(34, 66);
    ctx.lineTo(40, 70);
    ctx.lineTo(46, 66);
    ctx.lineTo(49, 54);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(37, 66, 7, 7);
  }

  // Headwear silhouettes mirror drawSaveRoomKeeperHD.
  ctx.fillStyle = visual.hatColor;
  if (visual.hatKind === 'police' || visual.hatKind === 'captain') {
    ctx.fillRect(19, 17, 42, 6);
    ctx.fillRect(25, 9, 30, 11);
    ctx.fillStyle = visual.hatTrim;
    ctx.fillRect(22, 19, 36, 3);
    ctx.fillRect(38, 11, 5, 4);
  } else if (visual.hatKind === 'hardhat') {
    ctx.fillRect(20, 18, 40, 6);
    ctx.fillRect(27, 11, 26, 10);
    ctx.fillStyle = visual.hatTrim;
    ctx.fillRect(37, 9, 7, 5);
  } else if (visual.hatKind === 'flatcap') {
    ctx.fillRect(21, 16, 37, 8);
    ctx.fillRect(17, 22, 43, 4);
    ctx.fillStyle = visual.hatTrim;
    ctx.fillRect(30, 22, 24, 2);
  } else if (visual.hatKind === 'beret') {
    ctx.fillRect(19, 13, 39, 10);
    ctx.fillRect(25, 10, 27, 6);
    ctx.fillStyle = visual.hatTrim;
    ctx.fillRect(45, 13, 5, 5);
  } else if (visual.hatKind === 'headband') {
    ctx.fillRect(20, 24, 40, 6);
    ctx.fillRect(16, 25, 8, 9);
    ctx.fillStyle = visual.hatTrim;
    ctx.fillRect(23, 25, 34, 2);
  } else if (visual.hatKind === 'visor') {
    ctx.fillRect(20, 21, 42, 5);
    ctx.fillRect(24, 17, 34, 4);
    ctx.fillStyle = visual.hatTrim;
    ctx.fillRect(22, 22, 38, 2);
  }

  // Small role prop marks keep the portrait and sprite immediately connected.
  ctx.fillStyle = visual.tieOrAccent;
  if (visual.prop === 'coffee') {
    ctx.fillRect(59, 57, 9, 12);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(61, 59, 5, 3);
  } else if (visual.prop === 'radio' || visual.prop === 'tablet') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(57, 55, 12, 17);
    ctx.fillStyle = visual.portraitRim;
    ctx.fillRect(60, 59, 6, 6);
  } else if (visual.prop === 'wrench' || visual.prop === 'caliper') {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(58, 55, 4, 20);
    ctx.fillRect(58, 54, 10, 4);
  } else if (visual.prop === 'clipboard') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(57, 56, 13, 19);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(60, 59, 7, 2);
  } else if (visual.prop === 'lantern' || visual.prop === 'compass') {
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(59, 59, 10, 13);
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(62, 62, 4, 5);
  } else if (visual.prop === 'shotgun') {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(56, 52, 4, 25);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(53, 67, 10, 5);
  } else {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(14, 58, 38, 4);
    for (let i = 0; i < 5; i++) ctx.fillRect(18 + i * 7, 62 + i * 2, 4, 5);
  }

  ctx.strokeStyle = visual.portraitRim;
  ctx.globalAlpha = 0.6;
  ctx.strokeRect(2, 2, 76, 76);
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Draws a compact enemy portrait from the same profile used by drawEnemyHD. */
export function drawEnemyPortrait(
  ctx: CanvasRenderingContext2D,
  enemyType: EnemyType,
  w = 80,
  h = 80
): void {
  const visual = getEnemyVisual(enemyType);
  const { palette } = visual;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.scale(w / 80, h / 80);

  const bg = ctx.createLinearGradient(0, 0, 0, 80);
  bg.addColorStop(0, palette.clothShade);
  bg.addColorStop(1, palette.cloth);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 80, 80);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 80; y += 2) ctx.fillRect(0, y, 80, 1);

  const shoulder = Math.min(70, Math.round(48 * visual.proportions.shoulderScale));
  ctx.fillStyle = '#05080f';
  ctx.fillRect((80 - shoulder) / 2 - 4, 55, shoulder + 8, 25);
  ctx.fillStyle = palette.cloth;
  ctx.fillRect((80 - shoulder) / 2, 56, shoulder, 24);
  ctx.fillStyle = palette.clothShade;
  ctx.fillRect((80 - shoulder) / 2, 57, 7, 23);
  ctx.fillStyle = palette.trim;
  ctx.fillRect(30, 57, 20, 3);

  ctx.fillStyle = '#05080f';
  ctx.fillRect(20, 18, 40, 39);
  ctx.fillStyle = palette.skinShade;
  ctx.fillRect(23, 24, 34, 30);
  ctx.fillStyle = palette.skin;
  ctx.fillRect(27, 21, 29, 32);
  ctx.fillStyle = palette.skinHighlight;
  ctx.fillRect(45, 27, 8, 7);
  ctx.fillStyle = palette.eye;
  ctx.fillRect(30, 32, 5, 4);
  ctx.fillRect(46, 32, 5, 4);

  if (visual.face === 'respirator' || visual.face === 'mask' || visual.face === 'gas-mask') {
    ctx.fillStyle = palette.clothShade;
    ctx.fillRect(27, 42, 29, 13);
    ctx.fillStyle = palette.metal;
    ctx.fillRect(31, 45, 7, 6);
    ctx.fillRect(45, 45, 7, 6);
  } else if (visual.face === 'riot-visor' || visual.face === 'lab-visor') {
    ctx.fillStyle = palette.clothShade;
    ctx.fillRect(26, 28, 31, 11);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(31, 31, 21, 4);
    ctx.fillStyle = palette.skinHighlight;
    ctx.fillRect(38, 31, 5, 2);
  } else if (visual.face === 'jaw-plate') {
    ctx.fillStyle = palette.metal;
    ctx.fillRect(31, 44, 23, 11);
    ctx.fillStyle = palette.wound;
    ctx.fillRect(38, 46, 8, 3);
  } else if (visual.face === 'cyst') {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(28, 44, 22, 10);
    ctx.fillStyle = palette.trim;
    ctx.fillRect(35, 45, 7, 5);
    ctx.fillRect(46, 41, 6, 6);
  } else if (visual.face === 'split-face') {
    ctx.fillStyle = palette.wound;
    ctx.fillRect(43, 23, 4, 29);
    ctx.fillStyle = palette.clothShade;
    ctx.fillRect(30, 43, 24, 11);
  } else {
    ctx.fillStyle = palette.skinShade;
    ctx.fillRect(36, 41, 10, 3);
  }

  // Headwear silhouette.
  ctx.fillStyle = palette.clothShade;
  if (visual.headwear === 'hood' || visual.headwear === 'hazmat-hood') {
    ctx.fillRect(20, 18, 40, 9);
    ctx.fillRect(17, 24, 9, 27);
    if (visual.headwear === 'hazmat-hood') {
      ctx.fillStyle = palette.cloth;
      ctx.fillRect(23, 17, 34, 5);
      ctx.fillStyle = palette.trim;
      ctx.fillRect(25, 22, 29, 3);
    }
  } else if (visual.headwear === 'iron-helmet' || visual.headwear === 'riot-helmet') {
    ctx.fillRect(19, 18, 42, 11);
    ctx.fillRect(14, 26, 52, 5);
    ctx.fillStyle = palette.metal;
    ctx.fillRect(24, 18, 31, 3);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(28, 25, 23, 3);
  } else if (visual.headwear === 'bandana') {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(19, 20, 42, 7);
    ctx.fillRect(53, 25, 9, 11);
  } else if (visual.headwear === 'guard-cap' || visual.headwear === 'fedora' || visual.headwear === 'officer-cap') {
    ctx.fillRect(20, 17, 39, 9);
    ctx.fillRect(14, 24, 53, 5);
    ctx.fillStyle = palette.trim;
    ctx.fillRect(25, 23, 29, 3);
  } else if (visual.headwear === 'enforcer-crown') {
    ctx.fillRect(18, 23, 46, 6);
    ctx.fillStyle = palette.trim;
    ctx.fillRect(24, 12, 5, 12);
    ctx.fillRect(37, 9, 6, 15);
    ctx.fillRect(51, 12, 5, 12);
  } else if (visual.headwear === 'respirator' || visual.headwear === 'bio-visor') {
    ctx.fillRect(18, 21, 45, 7);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(25, 24, 30, 3);
  } else if (visual.headwear === 'crimson-poncho') {
    ctx.fillRect(17, 20, 47, 9);
    ctx.fillStyle = palette.trim;
    ctx.fillRect(25, 25, 28, 3);
  }

  if (visual.accessory === 'chemical-vials' || visual.accessory === 'bio-canisters') {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(13, 47, 7, 23);
    ctx.fillStyle = palette.trim;
    ctx.fillRect(60, 48, 7, 22);
  } else if (visual.accessory === 'riot-shield') {
    ctx.fillStyle = palette.clothShade;
    ctx.fillRect(59, 43, 13, 29);
    ctx.fillStyle = palette.trim;
    ctx.fillRect(62, 48, 7, 12);
  } else if (visual.accessory === 'crystal-arm') {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(57, 40, 7, 28);
    ctx.fillStyle = palette.skinHighlight;
    ctx.fillRect(63, 37, 5, 13);
  } else if (visual.accessory === 'bandolier') {
    ctx.strokeStyle = palette.leather;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(25, 58);
    ctx.lineTo(55, 78);
    ctx.stroke();
    ctx.fillStyle = palette.trim;
    for (let i = 0; i < 4; i++) ctx.fillRect(33 + i * 6, 62 + i * 3, 4, 5);
  } else if (visual.accessory === 'officer-medal') {
    ctx.fillStyle = palette.trim;
    ctx.fillRect(38, 58, 6, 10);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(39, 62, 4, 4);
  }

  ctx.strokeStyle = palette.accent;
  ctx.globalAlpha = 0.7;
  ctx.strokeRect(2, 2, 76, 76);
  ctx.globalAlpha = 1;
  ctx.restore();
}
