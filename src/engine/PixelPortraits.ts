import { PortraitId } from '../types/game';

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

  const bgPalettes: Record<PortraitId, [string, string, string]> = {
    cole: ['#09101d', '#16243d', '#f59e0b'],
    dante: ['#041018', '#0c2638', '#22d3ee'],
    marlowe: ['#170d0a', '#301a12', '#ef4444'],
    elena: ['#081a22', '#133d4b', '#67e8f9'],
    courier: ['#11161f', '#212a38', '#94a3b8'],
    vern: ['#180820', '#341042', '#f43f5e'],
    crane: ['#061714', '#0d3630', '#2dd4bf'],
    rico: ['#1c0b05', '#3c180c', '#fb923c'],
    marcus: ['#1c0409', '#400816', '#fb7185'],
    salazar: ['#180408', '#360812', '#dc2626'],
    radio: ['#060f1a', '#0c2136', '#38bdf8'],
  };

  const [bgTop, bgBot, rim] = bgPalettes[portrait] ?? bgPalettes.cole;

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

  const coatColor =
    portrait === 'cole'
      ? '#4a3d31'
      : portrait === 'dante'
      ? '#0f1c29'
      : portrait === 'marlowe'
      ? '#3a221b'
      : portrait === 'crane'
      ? '#cbd5e1'
      : portrait === 'marcus'
      ? '#4c0519'
      : portrait === 'salazar'
      ? '#450a0a'
      : '#27272a';
  const coatShade = '#0b101a';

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
  const skinBase =
    portrait === 'marlowe'
      ? '#b37450'
      : portrait === 'elena'
      ? '#f3cbb1'
      : portrait === 'crane'
      ? '#c8d4c5'
      : portrait === 'salazar'
      ? '#cf9c7c'
      : '#dfa785';
  const skinShade =
    portrait === 'marlowe'
      ? '#824d30'
      : portrait === 'elena'
      ? '#ce987a'
      : portrait === 'crane'
      ? '#8fa18e'
      : '#a87050';
  const skinHi =
    portrait === 'marlowe' ? '#cc8e68' : portrait === 'crane' ? '#e2ebe0' : '#f4cbb0';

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
    ctx.fillStyle = portrait === 'elena' ? '#0e7490' : '#334155';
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
