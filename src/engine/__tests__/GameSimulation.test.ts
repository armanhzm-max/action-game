import { describe, expect, it } from 'vitest';
import { pickNextMenuSceneIndex } from '../../components/MainMenu';
import { getDistrictMeta, UI_STRINGS } from '../../i18n/translations';
import { SEASONS, WAVE_ARENA_SEASON } from '../../levels/seasons';
import { computeAchievements } from '../../story/achievements';
import { getEffectiveWeaponStats, WEAPONS } from '../../story/campaignData';
import { CampaignProgress, DetectiveId, InputState, SeasonId } from '../../types/game';
import { audioEngine, MUSIC_TRACKS, trackForStage } from '../AudioEngine';
import { MAIN_MENU_SCENES } from '../MainMenuScenes';
import { CUTSCENES, CutsceneId } from '../PixelCutscenes';
import { INITIAL_CIRCUIT, isCircuitPowered } from '../puzzleHelpers';
import {
  advanceDialogue,
  buyArmorTier,
  buyShopAmmo,
  buyShopMedkit,
  buyShopWeapon,
  createInitialWorld,
  createSaveSnapshot,
  damageEnemy,
  emitSoundWave,
  respawnAtCheckpoint,
  restInSaveRoom,
  solvePuzzleGate,
  spawnEnemy,
  startNextWave,
  stepWorld,
  transitionWorldToDistrict,
  triggerBarrelExplosion,
  upgradeStamina,
  upgradeWeapon,
  useMedkitFromInventory,
} from '../GameSimulation';

function emptyInput(): InputState {
  return {
    left: false,
    right: false,
    up: false,
    down: false,
    jumpPressed: false,
    shootHeld: false,
    shootPressed: false,
    meleePressed: false,
    rollPressed: false,
    reloadPressed: false,
    interactPressed: false,
    flashlightPressed: false,
    weaponSwitch: null,
    mouseWorldX: null,
    mouseWorldY: null,
    usingMouseAim: false,
  };
}

describe('GameSimulation across all 5 Seasons & 3 Detectives', () => {
  it('initializes all 5 seasons with valid enemies, props, checkpoints, clues, puzzle gates, shops, and save rooms', () => {
    const ids: SeasonId[] = ['season1', 'season2', 'season3', 'season4', 'season5'];
    for (const id of ids) {
      const world = createInitialWorld(SEASONS[id], 'cole');
      expect(world.enemies.length).toBeGreaterThan(5);
      expect(world.clues.length).toBeGreaterThanOrEqual(2);
      expect(world.gates.length).toBe(1);
      expect(world.checkpoints.length).toBeGreaterThanOrEqual(1);
      expect(world.props.length).toBeGreaterThanOrEqual(3);
      expect(world.shops.length).toBeGreaterThanOrEqual(1);
      expect(world.saveRooms.length).toBeGreaterThanOrEqual(1);
      expect(world.player.hp).toBe(100);
      expect(world.bossDefeated).toBe(false);
    }
  });

  it('applies distinct detective profiles, starter weapons, and stats per detectiveId, requiring earned progression', () => {
    const ids: DetectiveId[] = ['cole', 'dante', 'marlowe'];
    const coleWorld = createInitialWorld(SEASONS.season1, 'cole');
    const danteWorld = createInitialWorld(SEASONS.season1, 'dante');
    const marloweWorld = createInitialWorld(SEASONS.season1, 'marlowe');

    expect(ids.length).toBe(3);
    expect(coleWorld.player.activeWeapon).toBe('revolver');
    expect(coleWorld.player.unlockedWeapons).toEqual(['revolver']);
    expect(coleWorld.player.maxHp).toBe(100);

    expect(danteWorld.player.activeWeapon).toBe('silenced');
    expect(danteWorld.player.unlockedWeapons).toContain('silenced');
    expect(danteWorld.player.unlockedWeapons).not.toContain('shotgun');
    expect(danteWorld.player.maxHp).toBe(90);

    expect(marloweWorld.player.activeWeapon).toBe('magnum');
    expect(marloweWorld.player.unlockedWeapons).toContain('magnum');
    expect(marloweWorld.player.unlockedWeapons).not.toContain('smg');
    expect(marloweWorld.player.maxHp).toBe(125);
  });

  it('handles movement, jumping, crouching, and dialogue advancing', () => {
    const world = createInitialWorld(SEASONS.season1);
    expect(world.activeDialogue).not.toBeNull();
    while (world.activeDialogue) {
      advanceDialogue(world);
    }
    expect(world.activeDialogue).toBeNull();

    const startX = world.player.x;
    const inp = emptyInput();
    inp.right = true;
    for (let i = 0; i < 20; i++) stepWorld(world, inp, 0.016);
    expect(world.player.x).toBeGreaterThan(startX + 20);

    inp.right = false;
    inp.down = true;
    stepWorld(world, inp, 0.016);
    expect(world.player.crouching).toBe(true);
    expect(world.player.h).toBe(world.player.crouchH);

    inp.down = false;
    stepWorld(world, inp, 0.016);
    expect(world.player.crouching).toBe(false);
    expect(world.player.h).toBe(world.player.normalH);

    inp.jumpPressed = true;
    stepWorld(world, inp, 0.016);
    expect(world.player.vy).toBeLessThan(0);
    expect(world.player.grounded).toBe(false);
  });

  it('lands enemies on building roofs instead of letting them fall through', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;
    const building = world.buildings.find((b) => b.id === 's1-bldg-pawn');
    expect(building).toBeDefined();
    const roofY = building!.y - building!.h;

    // Drop a zombie from above the roof while the player stands directly
    // beneath it, so the zombie has no horizontal reason to leave the roof.
    const zombie = spawnEnemy(
      'zombie-shambler',
      building!.x + building!.w / 2,
      roofY - 48,
      building!.x + 10,
      building!.x + building!.w - 10
    );
    zombie.state = 'alert';
    zombie.alertTargetX = world.player.x + world.player.w / 2;
    world.enemies.push(zombie);
    world.player.x = building!.x + building!.w / 2 - world.player.w / 2;
    world.player.y = world.season.groundY - world.player.h;

    const inp = emptyInput();
    for (let i = 0; i < 60; i++) stepWorld(world, inp, 0.016);

    const landed = world.enemies.find((e) => e.id === zombie.id);
    expect(landed).toBeDefined();
    expect(landed!.state).not.toBe('dead');
    expect(landed!.y + landed!.h).toBeCloseTo(roofY, 1);
    expect(landed!.y + landed!.h).toBeLessThan(world.season.groundY - 1);
  });

  it('supports all 5 weapons including piercing Magnum rounds and SMG autoFire once earned/carried over', () => {
    const world = createInitialWorld(SEASONS.season5, 'marlowe', {
      carryOver: { storyUnlockedWeapons: ['revolver', 'magnum', 'smg', 'shotgun'] },
    });
    world.activeDialogue = null;
    world.enemies = [];

    // Magnum pierces 2 lined-up zombies in a single bullet
    const z1 = spawnEnemy('zombie-shambler', world.player.x + 80, world.season.groundY);
    const z2 = spawnEnemy('zombie-shambler', world.player.x + 115, world.season.groundY);
    world.enemies.push(z1, z2);

    const inp = emptyInput();
    inp.shootPressed = true;
    stepWorld(world, inp, 0.016);
    inp.shootPressed = false;
    for (let i = 0; i < 30; i++) stepWorld(world, inp, 0.016);

    expect(z1.hp).toBeLessThan(z1.maxHp);
    expect(z2.hp).toBeLessThan(z2.maxHp);

    // Switch to SMG and test autoFire while held
    const sw = emptyInput();
    sw.weaponSwitch = 'smg';
    stepWorld(world, sw, 0.016);
    expect(world.player.activeWeapon).toBe('smg');

    const startMag = world.player.magAmmo.smg;
    const holdInp = emptyInput();
    holdInp.shootHeld = true;
    for (let i = 0; i < 18; i++) stepWorld(world, holdInp, 0.02);
    expect(world.player.magAmmo.smg).toBeLessThan(startMag - 1);
  });

  it('consumes bullets, generates sound waves that lure zombies, and supports 0-ammo melee', () => {
    const world = createInitialWorld(SEASONS.season1);
    world.activeDialogue = null;

    const initialMag = world.player.magAmmo.revolver;
    const inp = emptyInput();
    inp.shootPressed = true;
    stepWorld(world, inp, 0.016);

    expect(world.player.magAmmo.revolver).toBe(initialMag - 1);
    expect(world.projectiles.length).toBe(1);
    expect(world.soundWaves.length).toBe(1);

    const shambler = spawnEnemy('zombie-shambler', world.player.x + 180, world.season.groundY);
    world.enemies.push(shambler);
    emitSoundWave(world, world.player.x, world.player.y, 260);
    expect(shambler.state).toBe('alert');

    const targetZombie = spawnEnemy('zombie-shambler', world.player.x + 22, world.season.groundY);
    world.enemies.push(targetZombie);
    const hpBefore = targetZombie.hp;
    const magBeforeMelee = world.player.magAmmo.revolver;
    const meleeInp = emptyInput();
    meleeInp.meleePressed = true;
    stepWorld(world, meleeInp, 0.016);
    expect(targetZombie.hp).toBeLessThan(hpBefore);
    expect(targetZombie.state).toBe('stagger');
    expect(world.player.magAmmo.revolver).toBe(magBeforeMelee);
  });

  it('supports Shop purchases, weapon upgrades, outfit/armor tiers, stamina upgrades, and Story Mode weapon unlocks', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;
    expect(world.player.unlockedWeapons).not.toContain('shotgun');

    // Unlock weapon via pickup in Story Mode
    const unlockPick = world.pickups.find((pk) => pk.kind === 'unlock-silenced');
    expect(unlockPick).toBeDefined();
    if (unlockPick) {
      world.player.x = unlockPick.x;
      world.player.y = unlockPick.y - world.player.h + 4;
      stepWorld(world, emptyInput(), 0.016);
      expect(world.player.unlockedWeapons).toContain('silenced');
    }

    // Fund player and test Shop weapons, weapon upgrade, armor tiers, stamina, ammo & medkit
    world.player.cash = 1500;
    expect(buyShopWeapon(world, 'shotgun')).toBe(true);
    expect(world.player.unlockedWeapons).toContain('shotgun');
    expect(world.player.activeWeapon).toBe('shotgun');

    const dmgLv1 = getEffectiveWeaponStats('shotgun', 1).damage;
    expect(upgradeWeapon(world, 'shotgun')).toBe(true);
    expect(world.player.weaponLevels.shotgun).toBe(2);
    expect(getEffectiveWeaponStats('shotgun', 2).damage).toBeGreaterThan(dmgLv1);

    const hpBeforeArmor = world.player.maxHp;
    expect(buyArmorTier(world, 1)).toBe(true);
    expect(world.player.armorTier).toBe(1);
    expect(world.player.maxHp).toBeGreaterThan(hpBeforeArmor);
    expect(buyArmorTier(world, 3)).toBe(false); // sequential progression enforced
    expect(buyArmorTier(world, 2)).toBe(true);
    expect(buyArmorTier(world, 3)).toBe(true);
    expect(world.player.armorTier).toBe(3);

    const stamBefore = world.player.maxStamina;
    expect(upgradeStamina(world)).toBe(true);
    expect(world.player.staminaLevel).toBe(1);
    expect(world.player.maxStamina).toBeGreaterThan(stamBefore);

    const reserveBefore = world.player.reserveAmmo.shotgun;
    expect(buyShopAmmo(world, 'shotgun')).toBe(true);
    expect(world.player.reserveAmmo.shotgun).toBeGreaterThan(reserveBefore);

    world.player.hp = 40;
    expect(buyShopMedkit(world)).toBe(true);
    expect(world.player.hp).toBeGreaterThan(40);
  });

  it('implements Resident Evil Save Rooms: enemy exclusion, sanctuary safety, typewriter snapshot & restore', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;
    const sr = world.saveRooms[0];
    expect(sr).toBeDefined();

    // Place player inside Save Room and a hostile zombie trying to rush inside
    world.player.x = sr.x + sr.w / 2;
    world.player.hp = 55;
    const intruder = spawnEnemy('zombie-shambler', sr.x + sr.w / 2, world.season.groundY);
    world.enemies.push(intruder);

    stepWorld(world, emptyInput(), 0.016);
    expect(world.inSaveRoom).toBe(true);
    // Zombie was repelled outside the Save Room sanctuary boundary and dealt 0 damage
    expect(intruder.x < sr.x || intruder.x > sr.x + sr.w).toBe(true);
    expect(world.player.hp).toBe(55);

    // Rest & save snapshot
    restInSaveRoom(world);
    expect(world.player.hp).toBeGreaterThan(55);
    world.player.cash = 220;
    const snap = createSaveSnapshot(world, sr.id);
    expect(snap.seasonId).toBe('season1');
    expect(snap.cash).toBe(220);

    // Reload from snapshot
    const restored = createInitialWorld(SEASONS.season1, 'cole', { savedSnapshot: snap });
    expect(restored.player.cash).toBe(220);
    expect(restored.inSaveRoom).toBe(true);
    expect(restored.activeDialogue).toBeNull();
  });

  it('runs Wave Survival Mode with escalating waves and intermission recovery/shop phase between waves', () => {
    const world = createInitialWorld(WAVE_ARENA_SEASON, 'cole', { mode: 'waves' });
    expect(world.mode).toBe('waves');
    expect(world.waveState?.waveNumber).toBe(1);
    expect(world.waveState?.phase).toBe('combat');
    const wave1Total = world.waveState?.enemiesTotal ?? 0;
    const wave1FirstHp = world.enemies[0].maxHp;
    expect(world.enemies.length).toBeGreaterThanOrEqual(4);
    expect(wave1Total).toBeGreaterThanOrEqual(7);

    // Eliminate all Wave 1 enemies (including queued spawns)
    if (world.waveState) {
      world.waveState.pendingSpawns = [];
    }
    for (const e of world.enemies) {
      damageEnemy(world, e, 5000, 0, false);
    }
    world.player.hp = 60;
    const cashBeforeClear = world.player.cash;

    stepWorld(world, emptyInput(), 0.016);
    expect(world.waveState?.phase).toBe('intermission');
    expect(world.player.cash).toBeGreaterThan(cashBeforeClear);
    expect(world.player.hp).toBeGreaterThan(60); // intermission recovery heal

    // Start Wave 2 and confirm escalating difficulty (more total enemies & higher HP)
    expect(startNextWave(world)).toBe(true);
    expect(world.waveState?.waveNumber).toBe(2);
    expect(world.waveState?.phase).toBe('combat');
    expect(world.waveState?.enemiesTotal).toBeGreaterThan(wave1Total);
    expect(world.enemies.some((e) => e.maxHp > wave1FirstHp)).toBe(true);
  });

  it('activates mid-level checkpoints and restores player on checkpoint respawn', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;
    const cp = world.checkpoints[0];
    expect(cp.reached).toBe(false);

    world.player.x = cp.x + 5;
    stepWorld(world, emptyInput(), 0.016);
    expect(cp.reached).toBe(true);
    expect(world.activeCheckpoint?.x).toBe(cp.x);

    world.player.hp = 0;
    world.gameOver = true;
    const ok = respawnAtCheckpoint(world);
    expect(ok).toBe(true);
    expect(world.gameOver).toBe(false);
    expect(world.player.hp).toBe(world.player.maxHp);
    expect(world.player.x).toBe(cp.x);
  });

  it('advances deathTimer smoothly when an enemy is killed', () => {
    const world = createInitialWorld(SEASONS.season1);
    world.activeDialogue = null;
    const z = spawnEnemy('zombie-shambler', 220, world.season.groundY);
    world.enemies = [z];
    damageEnemy(world, z, 200, 20, false);
    expect(z.state).toBe('dead');
    expect(z.deathTimer).toBe(0);

    for (let i = 0; i < 20; i++) stepWorld(world, emptyInput(), 0.02);
    expect(z.deathTimer).toBeGreaterThan(0.35);
  });

  it('triggers explosive barrels to wipe nearby enemies and chains explosions', () => {
    const world = createInitialWorld(SEASONS.season1);
    world.activeDialogue = null;
    const b0 = world.barrels[0];
    const nearbyZombie = spawnEnemy('zombie-shambler', b0.x + 18, world.season.groundY);
    world.enemies.push(nearbyZombie);

    triggerBarrelExplosion(world, 0);
    expect(b0.exploded).toBe(true);
    expect(nearbyZombie.hp).toBe(0);
    expect(nearbyZombie.state).toBe('dead');
  });

  it('collects clues on interact and completes Season 4 cure ending when reactor puzzle is solved', () => {
    const world = createInitialWorld(SEASONS.season4);
    world.activeDialogue = null;

    const firstClue = world.clues[0];
    world.player.x = firstClue.x - 4;
    world.player.y = firstClue.y - world.player.h;

    const inp = emptyInput();
    stepWorld(world, inp, 0.016);
    expect(world.nearbyInteractable?.kind).toBe('clue');

    inp.interactPressed = true;
    stepWorld(world, inp, 0.016);
    expect(firstClue.collected).toBe(true);

    const cureGate = world.gates[0];
    solvePuzzleGate(world, cureGate.id);
    expect(cureGate.solved).toBe(true);
    expect(world.levelCompleted).toBe(true);
  });

  it('supports Season 5 Crimson Lotus harbor puzzle, enemies, and Boss Salazar victory', () => {
    const world = createInitialWorld(SEASONS.season5, 'cole');
    world.activeDialogue = null;

    const salazar = world.enemies.find((e) => e.type === 'boss-salazar');
    expect(salazar).toBeDefined();
    if (salazar) {
      damageEnemy(world, salazar, 2000, 0, true);
      expect(salazar.state).toBe('dead');
      expect(world.bossDefeated).toBe(true);
    }

    solvePuzzleGate(world, world.gates[0].id);
    expect(world.gates[0].solved).toBe(true);

    world.player.x = world.season.exitX - 10;
    const inp = emptyInput();
    stepWorld(world, inp, 0.016);
    expect(world.nearbyInteractable?.kind).toBe('exit');
    inp.interactPressed = true;
    stepWorld(world, inp, 0.016);
    expect(world.levelCompleted).toBe(true);
  });

  it('has no story trigger zones overlapping clues, puzzle gates, shops, or save rooms in any of the 5 seasons', () => {
    const ids: SeasonId[] = ['season1', 'season2', 'season3', 'season4', 'season5'];
    for (const id of ids) {
      const s = SEASONS[id];
      for (const tr of s.triggers) {
        for (const cl of s.clues) {
          const overlapsClue = cl.x >= tr.x && cl.x <= tr.x + tr.w;
          expect(overlapsClue).toBe(false);
        }
        for (const g of s.gates) {
          const overlapsGate = g.x + g.w >= tr.x && g.x <= tr.x + tr.w;
          expect(overlapsGate).toBe(false);
        }
        for (const sr of s.saveRooms) {
          const overlapsSr = sr.x + sr.w >= tr.x && sr.x <= tr.x + tr.w;
          expect(overlapsSr).toBe(false);
        }
      }
    }
  });

  it('supports faction warfare where zombies and syndicate attack each other', () => {
    const world = createInitialWorld(SEASONS.season1);
    world.activeDialogue = null;
    world.player.x = 20;
    world.enemies = [];

    const zombie = spawnEnemy('zombie-shambler', 300, world.season.groundY);
    const guard = spawnEnemy('gang-thug', 320, world.season.groundY);
    zombie.state = 'alert';
    zombie.alertTargetX = 320;
    world.enemies.push(zombie, guard);

    const inp = emptyInput();
    for (let i = 0; i < 120; i++) {
      stepWorld(world, inp, 0.016);
    }

    expect(zombie.hp < zombie.maxHp || guard.hp < guard.maxHp).toBe(true);
  });

  it('Season 2 circuit puzzle starts unsolved and solves via valid tile rotations', () => {
    const grid = INITIAL_CIRCUIT.map((row) => row.map((c) => ({ ...c })));
    expect(isCircuitPowered(grid)).toBe(false);

    grid[0][0].rot = 0;
    grid[0][1].rot = 2;
    grid[1][1].rot = 1;
    grid[2][1].rot = 0;
    grid[2][2].rot = 0;
    expect(isCircuitPowered(grid)).toBe(true);
  });

  it('provides sequential pixel-art cutscenes for the outbreak, all 5 season intros, and both outros', () => {
    const ids: CutsceneId[] = [
      'outbreak-prologue',
      'season1-intro',
      'season2-intro',
      'season3-intro',
      'season4-intro',
      'season4-outro',
      'season5-intro',
      'season5-outro',
    ];
    for (const id of ids) {
      const seq = CUTSCENES[id];
      expect(seq).toBeDefined();
      expect(seq.slides.length).toBeGreaterThanOrEqual(2);
      for (const slide of seq.slides) {
        expect(slide.durationSec).toBeGreaterThan(2);
        expect(slide.captionTitleFa.length).toBeGreaterThan(2);
        expect(slide.captionTextFa.length).toBeGreaterThan(10);
        expect(typeof slide.render).toBe('function');
      }
    }
    expect(CUTSCENES['outbreak-prologue'].slides.length).toBe(5);
  });

  it('provides multiple animated Main Menu scenes and avoids repeating the same scene consecutively', () => {
    expect(MAIN_MENU_SCENES.length).toBe(5);
    for (const sc of MAIN_MENU_SCENES) {
      expect(sc.titleFa.length).toBeGreaterThan(3);
      expect(typeof sc.render).toBe('function');
    }
    const first = pickNextMenuSceneIndex();
    const second = pickNextMenuSceneIndex();
    const third = pickNextMenuSceneIndex();
    expect(second).not.toBe(first);
    expect(third).not.toBe(second);
  });

  it('provides themed tracks for Main Menu, Save Room, Wave Mode, and every season, with auto/manual switching', () => {
    expect(MUSIC_TRACKS.length).toBe(7);
    expect(trackForStage('menu')).toBe('menu-noir');
    expect(trackForStage('season1')).toBe('season1-alley');
    expect(trackForStage('season2')).toBe('season2-metro');
    expect(trackForStage('season3')).toBe('season3-docks');
    expect(trackForStage('season4')).toBe('season4-cure');
    expect(trackForStage('season5')).toBe('season5-crimson');
    expect(trackForStage('waves')).toBe('season3-docks');

    audioEngine.setAutoByStage(true);
    audioEngine.setInSaveRoom(false);
    audioEngine.setStageContext('season4');
    expect(audioEngine.getCurrentTrack()).toBe('season4-cure');

    // Entering a Resident Evil Save Room automatically plays serene Save Room music
    audioEngine.setInSaveRoom(true);
    expect(audioEngine.getCurrentTrack()).toBe('save-room');
    audioEngine.setInSaveRoom(false);
    expect(audioEngine.getCurrentTrack()).toBe('season4-cure');

    audioEngine.selectTrack('season2-metro', true);
    expect(audioEngine.isAutoByStage()).toBe(false);
    expect(audioEngine.getCurrentTrack()).toBe('season2-metro');

    audioEngine.setStageContext('season5');
    expect(audioEngine.getCurrentTrack()).toBe('season2-metro');

    audioEngine.setAutoByStage(true);
    expect(audioEngine.getCurrentTrack()).toBe('season5-crimson');
  });

  it('keeps Black-Market Shops and Save Rooms unobstructed by platforms, crates, props, or barrels in all seasons', () => {
    for (const s of Object.values(SEASONS)) {
      for (const sr of s.saveRooms) {
        for (const pl of s.platforms) {
          expect(pl.x + pl.w > sr.x - 5 && pl.x < sr.x + sr.w + 5).toBe(false);
        }
        for (const cr of s.crates) {
          expect(cr.x + cr.w > sr.x - 5 && cr.x < sr.x + sr.w + 5).toBe(false);
        }
        for (const pr of s.props) {
          expect(pr.x + 30 > sr.x && pr.x < sr.x + sr.w).toBe(false);
        }
        for (const b of s.barrels) {
          expect(b.x + b.w > sr.x && b.x < sr.x + sr.w).toBe(false);
        }
      }
      for (const sh of s.shops) {
        for (const pl of s.platforms) {
          expect(pl.x + pl.w > sh.x - 40 && pl.x < sh.x + 40).toBe(false);
        }
        for (const cr of s.crates) {
          expect(cr.x + cr.w > sh.x - 40 && cr.x < sh.x + 40).toBe(false);
        }
        for (const pr of s.props) {
          expect(pr.x + 30 > sh.x - 36 && pr.x < sh.x + 36).toBe(false);
        }
        for (const b of s.barrels) {
          expect(b.x + b.w > sh.x - 40 && b.x < sh.x + 40).toBe(false);
        }
      }
    }
  });

  it('enforces strictly separated calibers per weapon and supports inventory medkit consumption', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;

    // Distinct caliber codes across all 5 weapons
    const calibers = new Set(Object.values(WEAPONS).map((w) => w.caliberCode));
    expect(calibers.size).toBe(5);

    const revBefore = world.player.reserveAmmo.revolver;
    const smgBefore = world.player.reserveAmmo.smg;
    world.pickups.push({
      id: 'test-ammo-smg',
      x: world.player.x,
      y: world.player.y + 10,
      kind: 'ammo-smg',
      amount: 24,
      collected: false,
      bobOffset: 0,
    });
    stepWorld(world, emptyInput(), 0.016);
    expect(world.player.reserveAmmo.smg).toBe(smgBefore + 24);
    expect(world.player.reserveAmmo.revolver).toBe(revBefore);

    // Inventory medkit healing
    world.player.hp = 40;
    world.player.medkits = 2;
    const healed = useMedkitFromInventory(world);
    expect(healed).toBe(true);
    expect(world.player.medkits).toBe(1);
    expect(world.player.hp).toBe(90);
  });

  it('applies enhanced shooting recoil bloom, projectile gravity, Riot Shield deflection, and Bloater acid detonation', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;
    world.enemies = [];

    // 1) Shooting induces recoil bloom and spawns weaponId-tagged projectiles with gravity
    const inp = emptyInput();
    inp.shootPressed = true;
    stepWorld(world, inp, 0.016);
    expect(world.player.recoilBloom).toBeGreaterThan(0);
    expect(world.projectiles.length).toBeGreaterThan(0);
    expect(world.projectiles[0].weaponId).toBe('revolver');
    expect(world.projectiles[0].gravity).toBeGreaterThan(0);

    // 2) Riot Zombie front shield reduces non-AP body hit damage
    const riot = spawnEnemy('zombie-riot', 250, world.season.groundY);
    riot.facing = -1; // facing left toward player
    world.enemies = [riot];
    world.projectiles = [
      {
        id: 'test-rev',
        ownerFaction: 'player',
        weaponId: 'revolver',
        x: riot.x + 2,
        y: riot.y + riot.h * 0.65, // torso hit against shield
        prevX: riot.x - 10,
        prevY: riot.y + riot.h * 0.65,
        vx: 400,
        vy: 0,
        damage: 34,
        knockback: 100,
        pierceLeft: 1,
        life: 0.5,
        color: '#ffcf6b',
        hitIds: [],
      },
    ];
    stepWorld(world, emptyInput(), 0.016);
    expect(riot.hp).toBeGreaterThan(riot.maxHp - 34); // partial block!

    // 3) Bloater explodes on death, creating an AcidPool and damaging adjacent enemies
    const bloater = spawnEnemy('zombie-bloater', 340, world.season.groundY);
    const shambler = spawnEnemy('zombie-shambler', 360, world.season.groundY);
    world.enemies = [bloater, shambler];
    damageEnemy(world, bloater, 500, 0, true);
    expect(bloater.state).toBe('dead');
    expect(world.acidPools.length).toBeGreaterThan(0);
    expect(shambler.hp).toBeLessThan(shambler.maxHp);
  });

  it('places every saveRoom inside a logical building shell, avoids prop/shop overlaps, and grounds all pickups across all maps', () => {
    const allMaps = [
      SEASONS.season1,
      SEASONS.season2,
      SEASONS.season3,
      SEASONS.season4,
      SEASONS.season5,
      WAVE_ARENA_SEASON,
    ];

    for (const s of allMaps) {
      const buildings = s.buildings ?? [];
      const stairs = s.stairs ?? [];
      expect(buildings.length).toBeGreaterThan(0);
      expect(stairs.length).toBeGreaterThan(0);

      // Every save room must sit logically inside a corner of an actual BuildingShellDef
      for (const sr of s.saveRooms) {
        const host = buildings.find((b) => sr.x >= b.x && sr.x + sr.w <= b.x + b.w);
        expect(host).toBeDefined();
        expect(sr.hostBuildingTitleFa).toBeTruthy();

        // No shop, prop, crate, or gate overlapping inside a saveRoom
        for (const sh of s.shops) {
          expect(sh.x + 32 > sr.x && sh.x - 32 < sr.x + sr.w).toBe(false);
        }
        for (const pr of s.props) {
          const pw = pr.kind === 'police-car' || pr.kind === 'burned-car' ? 58 : 26;
          expect(pr.x + pw > sr.x && pr.x < sr.x + sr.w).toBe(false);
        }
        for (const cr of s.crates) {
          expect(cr.x + cr.w > sr.x && cr.x < sr.x + sr.w).toBe(false);
        }
      }

      // Every platform must declare an architectural supportKind
      for (const plat of s.platforms) {
        expect(plat.supportKind).toBeTruthy();
      }

      // Every pickup must rest solidly on either groundY or one of the platforms (no floating mid-air items!)
      for (const pk of s.pickups) {
        const onGround = Math.abs(pk.y - (s.groundY - 16)) <= 4;
        const onPlat = s.platforms.some(
          (pl) => pk.x >= pl.x - 2 && pk.x + 14 <= pl.x + pl.w + 2 && Math.abs(pk.y - (pl.y - 16)) <= 4
        );
        expect(onGround || onPlat).toBe(true);
      }

      // No street prop overlapping shop counters
      for (const sh of s.shops) {
        for (const pr of s.props) {
          const pw = pr.kind === 'police-car' || pr.kind === 'burned-car' ? 58 : 26;
          expect(pr.x + pw > sh.x - 32 && pr.x < sh.x + 32).toBe(false);
        }
      }
    }
  });

  it('lets the player climb hotel stairs smoothly to the 2nd floor and drop down through one-way platforms', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;
    world.enemies = [];

    // Position player just left of Hotel Raven staircase (x1=1555 -> x2=1625, y=228 -> y=178)
    world.player.x = 1540;
    world.player.y = world.season.groundY - world.player.h;
    world.player.grounded = true;

    const inp = emptyInput();
    inp.right = true;
    inp.up = true;
    for (let i = 0; i < 48; i++) {
      stepWorld(world, inp, 0.016);
    }

    // Player climbed up onto the hotel 2nd floor platform (s1-p5 at y=178)!
    expect(world.player.x).toBeGreaterThan(1615);
    expect(world.player.y + world.player.h).toBeLessThanOrEqual(182);
    expect(world.player.grounded).toBe(true);

    // Now drop down through the one-way floor with down + jumpPressed
    const dropInp = emptyInput();
    dropInp.down = true;
    dropInp.jumpPressed = true;
    stepWorld(world, dropInp, 0.016);
    const fallInp = emptyInput();
    for (let i = 0; i < 25; i++) {
      stepWorld(world, fallInp, 0.016);
    }
    expect(world.player.y + world.player.h).toBe(world.season.groundY);
  });

  it('assigns a unique keeper to every saveRoom, unique vendorKind to every shop, and gifts emergency ammo on rest', () => {
    const allMaps = [
      SEASONS.season1,
      SEASONS.season2,
      SEASONS.season3,
      SEASONS.season4,
      SEASONS.season5,
      WAVE_ARENA_SEASON,
    ];

    const keeperIds: string[] = [];
    const vendorKinds: string[] = [];
    for (const m of allMaps) {
      for (const sr of m.saveRooms) {
        expect(sr.keeperId).toBeTruthy();
        expect(sr.keeperNameFa).toBeTruthy();
        keeperIds.push(sr.keeperId as string);
      }
      for (const sh of m.shops) {
        expect(sh.vendorKind).toBeTruthy();
        vendorKinds.push(sh.vendorKind as string);
      }
    }

    // All 11 Save Rooms have distinct keepers and all 6 shops have distinct vendor styles
    expect(new Set(keeperIds).size).toBe(keeperIds.length);
    expect(new Set(vendorKinds).size).toBe(vendorKinds.length);

    // Resting in a Save Room heals +55 HP and grants emergency ammo from its keeper
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;
    world.player.hp = 40;
    const ammoBefore = world.player.reserveAmmo[world.player.activeWeapon];
    expect(restInSaveRoom(world, world.saveRooms[0].id)).toBe(true);
    expect(world.player.hp).toBe(95);
    expect(world.player.reserveAmmo[world.player.activeWeapon]).toBeGreaterThan(ammoBefore);
  });

  it('toggles building doors, tracks activeBuildingId inside open buildings, and loots searchable containers once', () => {
    const world = createInitialWorld(SEASONS.season1, 'cole');
    world.activeDialogue = null;

    expect(world.doors.length).toBeGreaterThanOrEqual(4);
    expect(world.containers.length).toBeGreaterThanOrEqual(4);

    const door = world.doors.find((d) => !d.isOpen)!;
    expect(door).toBeTruthy();
    expect(door.isOpen).toBe(false);
    world.player.x = door.x - world.player.w / 2;
    world.player.y = door.y - world.player.h;

    // Step with interactPressed to open door
    const inp = emptyInput();
    inp.interactPressed = true;
    stepWorld(world, inp, 0.016);
    expect(door.isOpen).toBe(true);

    // Move inside the building associated with this door
    const bld = world.buildings.find((b) => b.id === door.buildingId)!;
    world.player.x = bld.x + bld.w / 2;
    world.player.y = world.season.groundY - world.player.h;
    stepWorld(world, emptyInput(), 0.016);
    expect(world.activeBuildingId).toBe(bld.id);

    // Search a container and ensure loot is granted once and persisted in save snapshot
    const cont = world.containers.find((c) => c.buildingId === bld.id) ?? world.containers[0];
    const cashBefore = world.player.cash;
    const medBefore = world.player.medkits;
    const ammoBefore = world.player.reserveAmmo[world.player.activeWeapon];

    world.player.x = cont.x - world.player.w / 2;
    world.player.y = cont.y - world.player.h;
    const lootInp = emptyInput();
    lootInp.interactPressed = true;
    stepWorld(world, lootInp, 0.016);
    expect(cont.searched).toBe(true);
    expect(
      world.player.cash > cashBefore ||
        world.player.medkits > medBefore ||
        world.player.reserveAmmo[world.player.activeWeapon] > ammoBefore
    ).toBe(true);

    const snap = createSaveSnapshot(world, world.saveRooms[0].id);
    expect(snap.openDoorIds).toContain(door.id);
    expect(snap.searchedContainerIds).toContain(cont.id);

    // Restoring snapshot preserves open doors and searched containers
    const restored = createInitialWorld(SEASONS.season1, 'cole', { savedSnapshot: snap });
    expect(restored.doors.find((d) => d.id === door.id)?.isOpen).toBe(true);
    expect(restored.containers.find((c) => c.id === cont.id)?.searched).toBe(true);
  });

  it('supports solid roof collisions and interconnected west/east district travel preserving player loadout', () => {
    const s2 = createInitialWorld(SEASONS.season2, 'dante');
    s2.activeDialogue = null;
    expect(SEASONS.season2.westLink?.targetSeasonId).toBe('season1');

    // Give Dante custom cash, shotgun, upgraded pistol, and low HP
    s2.player.cash = 420;
    s2.player.hp = 68;
    s2.player.unlockedWeapons.push('shotgun');
    s2.player.weaponLevels.silenced = 3;
    s2.player.medkits = 3;

    // Trigger West Exit back to Season 1
    expect(SEASONS.season2.westExit).toBeTypeOf('number');
    s2.player.x = (SEASONS.season2.westExit ?? 48) - 4;
    const westInp = emptyInput();
    westInp.interactPressed = true;
    stepWorld(s2, westInp, 0.016);
    expect(s2.westTransitionRequested).toBe(true);

    // Transition world to Season 1 and verify exact gear continuity
    const s1Arrived = transitionWorldToDistrict(
      s2,
      SEASONS.season1,
      SEASONS.season2.westLink!.spawnX
    );
    expect(s1Arrived.season.id).toBe('season1');
    expect(s1Arrived.player.detectiveId).toBe('dante');
    expect(s1Arrived.player.cash).toBe(420);
    expect(s1Arrived.player.hp).toBe(68);
    expect(s1Arrived.player.medkits).toBe(3);
    expect(s1Arrived.player.unlockedWeapons).toContain('shotgun');
    expect(s1Arrived.player.weaponLevels.silenced).toBe(3);
    expect(s1Arrived.player.x).toBe(SEASONS.season2.westLink!.spawnX);
  });

  it('keeps bilingual FA/EN translations parity, district metadata, audio SFX safety, and achievements tracking', () => {
    const faKeys = Object.keys(UI_STRINGS.fa).sort();
    const enKeys = Object.keys(UI_STRINGS.en).sort();
    expect(enKeys).toEqual(faKeys);

    const seasons: SeasonId[] = ['season1', 'season2', 'season3', 'season4', 'season5'];
    for (const sid of seasons) {
      const faMeta = getDistrictMeta(sid, 'fa');
      const enMeta = getDistrictMeta(sid, 'en');
      expect(faMeta.title.length).toBeGreaterThan(2);
      expect(enMeta.title.length).toBeGreaterThan(2);
      expect(enMeta.shortName.length).toBeGreaterThan(2);
    }

    audioEngine.setSfxVolume(0.6);
    expect(audioEngine.getSfxVolume()).toBeCloseTo(0.6);
    expect(() => audioEngine.playDoor(true)).not.toThrow();
    expect(() => audioEngine.playSearch()).not.toThrow();

    const progress: CampaignProgress = {
      selectedDetective: 'cole',
      unlockedSeasons: ['season1', 'season2', 'season3', 'season4', 'season5'],
      completedSeasons: ['season1', 'season2', 'season3', 'season4', 'season5'],
      collectedClues: Array.from({ length: 16 }, (_, i) => `c${i}`),
      totalZombiesKilled: 65,
      totalSyndicateKilled: 28,
      totalHeadshots: 30,
      freeExploreUnlocked: false,
      cureEndingAchieved: true,
      seenOutbreakPrologue: true,
      storyCash: 500,
      storyArmorTier: 3,
      storyStaminaLevel: 2,
      storyUnlockedWeapons: ['revolver', 'silenced', 'magnum', 'smg', 'shotgun'],
      storyWeaponLevels: { revolver: 4, silenced: 2, magnum: 2, smg: 2, shotgun: 2 },
      bestWaveReached: 7,
    };
    const achievements = computeAchievements(progress);
    expect(achievements.length).toBe(10);
    expect(achievements.every((a) => a.unlocked)).toBe(true);
  });
});


