import {
  ARMOR_TIERS,
  DETECTIVES,
  getArmorDef,
  getEffectiveWeaponStats,
  STAMINA_UPGRADE_COSTS,
  WEAPON_UPGRADE_COSTS,
  WEAPONS,
} from '../story/campaignData';
import {
  ArmorTier,
  CampaignProgress,
  ClueNode,
  DetectiveId,
  EnemyEntity,
  EnemyType,
  Faction,
  GameMode,
  GameWorld,
  InputState,
  PickupItem,
  PlayerState,
  SaveRoomSnapshot,
  SeasonDefinition,
  WeaponId,
} from '../types/game';
import { audioEngine } from './AudioEngine';

export const VIEW_W = 480;
export const VIEW_H = 270;
const GRAVITY = 780;
const BASE_PLAYER_SPEED = 128;
const CROUCH_SPEED = 68;
const JUMP_VEL = -292;
const ROLL_SPEED = 245;

let uidCounter = 1;
function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}-${uidCounter}`;
}

export function getEnemyTemplate(type: EnemyType): {
  faction: Faction;
  nameFa: string;
  w: number;
  h: number;
  hp: number;
  isBoss: boolean;
  cashReward: number;
} {
  switch (type) {
    case 'zombie-shambler':
      return { faction: 'zombie', nameFa: 'زامبیِ سرگردان', w: 14, h: 28, hp: 52, isBoss: false, cashReward: 12 };
    case 'zombie-stalker':
      return { faction: 'zombie', nameFa: 'زامبیِ شکارچی', w: 14, h: 24, hp: 42, isBoss: false, cashReward: 14 };
    case 'zombie-spitter':
      return { faction: 'zombie', nameFa: 'زامبیِ سمی نیلوفر', w: 16, h: 28, hp: 60, isBoss: false, cashReward: 16 };
    case 'zombie-brute':
      return { faction: 'zombie', nameFa: 'غولِ زرهی آلوده', w: 20, h: 34, hp: 145, isBoss: false, cashReward: 26 };
    case 'zombie-riot':
      return { faction: 'zombie', nameFa: 'افسر ضدشورش آلوده', w: 15, h: 29, hp: 108, isBoss: false, cashReward: 23 };
    case 'zombie-bloater':
      return { faction: 'zombie', nameFa: 'جسدِ متورم منفجرشونده', w: 18, h: 30, hp: 82, isBoss: false, cashReward: 25 };
    case 'crimson-mutant':
      return { faction: 'zombie', nameFa: 'جهش‌یافتهٔ نیلوفر سرخ', w: 16, h: 28, hp: 92, isBoss: false, cashReward: 24 };
    case 'gang-thug':
      return { faction: 'syndicate', nameFa: 'تفنگدار کفتارها', w: 14, h: 28, hp: 58, isBoss: false, cashReward: 16 };
    case 'mafia-guard':
      return { faction: 'syndicate', nameFa: 'نگهبان مافیای مورو', w: 14, h: 28, hp: 74, isBoss: false, cashReward: 18 };
    case 'mafia-enforcer':
      return { faction: 'syndicate', nameFa: 'تکاورِ زرهی مافیا', w: 16, h: 30, hp: 115, isBoss: false, cashReward: 24 };
    case 'cartel-gunner':
      return { faction: 'syndicate', nameFa: 'کماندو کارتل نیو-آرکم', w: 15, h: 29, hp: 105, isBoss: false, cashReward: 26 };
    case 'boss-vern':
      return { faction: 'syndicate', nameFa: '«سگِ دیوانه» ورن', w: 18, h: 32, hp: 310, isBoss: true, cashReward: 95 };
    case 'boss-crane':
      return { faction: 'syndicate', nameFa: 'دکتر کرین (کلینیک وکتور)', w: 18, h: 32, hp: 360, isBoss: true, cashReward: 110 };
    case 'boss-rico':
      return { faction: 'syndicate', nameFa: 'کاپیتان ریکو «چکش»', w: 22, h: 34, hp: 460, isBoss: true, cashReward: 130 };
    case 'boss-marcus':
      return { faction: 'syndicate', nameFa: 'مارکوس ویل — شریکِ خائن', w: 18, h: 32, hp: 560, isBoss: true, cashReward: 150 };
    case 'boss-salazar':
      return { faction: 'syndicate', nameFa: 'بارون سالازار (کارتل نیلوفر سرخ)', w: 20, h: 34, hp: 650, isBoss: true, cashReward: 180 };
  }
}

export function spawnEnemy(
  type: EnemyType,
  footX: number,
  footY: number,
  patrolMinX?: number,
  patrolMaxX?: number,
  dropsAmmo?: PickupItem['kind'],
  dropsAmount?: number,
  hpMult = 1,
  spawnIndex?: number
): EnemyEntity {
  const tpl = getEnemyTemplate(type);
  const scaledHp = Math.round(tpl.hp * hpMult);
  return {
    id: nextId('en'),
    type,
    faction: tpl.faction,
    nameFa: tpl.nameFa,
    isBoss: tpl.isBoss,
    x: footX - tpl.w / 2,
    y: footY - tpl.h,
    vx: 0,
    vy: 0,
    w: tpl.w,
    h: tpl.h,
    hp: scaledHp,
    maxHp: scaledHp,
    facing: -1,
    state: 'patrol',
    stateTimer: 0,
    attackCooldown: 0.4 + Math.random() * 0.6,
    aimAngle: Math.PI,
    alertTargetX: null,
    patrolMinX: patrolMinX ?? Math.max(40, footX - 110),
    patrolMaxX: patrolMaxX ?? footX + 110,
    animTime: Math.random() * 5,
    flashTimer: 0,
    deathTimer: 0,
    dropsAmmo,
    dropsAmount,
    bossPhase: 1,
    spawnIndex,
  };
}

export function recomputePlayerGearStats(p: PlayerState): void {
  const profile = DETECTIVES[p.detectiveId];
  const armor = getArmorDef(p.armorTier);
  const prevMax = p.maxHp;
  p.maxHp = profile.maxHp + armor.bonusHp;
  if (p.maxHp > prevMax) {
    p.hp = Math.min(p.maxHp, p.hp + (p.maxHp - prevMax));
  } else {
    p.hp = Math.min(p.maxHp, p.hp);
  }
  p.maxStamina = profile.maxStamina + p.staminaLevel * 22;
  p.stamina = Math.min(p.maxStamina, p.stamina);
}

export function buildWaveSpawns(waveNumber: number, worldWidth = 1180): Array<{ type: EnemyType; x: number; delay: number }> {
  const count = 5 + waveNumber * 2;
  const list: Array<{ type: EnemyType; x: number; delay: number }> = [];
  const leftEdge = 45;
  const rightEdge = worldWidth - 55;

  for (let i = 0; i < count; i++) {
    const x = i % 2 === 0 ? leftEdge + (i % 3) * 18 : rightEdge - (i % 3) * 18;
    const delay = i < 4 ? 0 : (i - 3) * Math.max(0.55, 1.25 - waveNumber * 0.06);
    let type: EnemyType = 'zombie-shambler';
    const roll = (i * 37 + waveNumber * 19) % 100;

    if (waveNumber === 1) {
      type = roll < 70 ? 'zombie-shambler' : 'zombie-stalker';
    } else if (waveNumber === 2) {
      type = roll < 40 ? 'zombie-shambler' : roll < 68 ? 'zombie-stalker' : roll < 85 ? 'zombie-riot' : 'gang-thug';
    } else if (waveNumber === 3) {
      type = roll < 26 ? 'zombie-stalker' : roll < 46 ? 'zombie-spitter' : roll < 64 ? 'zombie-riot' : roll < 80 ? 'zombie-bloater' : 'mafia-guard';
    } else if (waveNumber < 6) {
      type =
        roll < 18
          ? 'zombie-stalker'
          : roll < 34
          ? 'zombie-spitter'
          : roll < 50
          ? 'zombie-riot'
          : roll < 64
          ? 'zombie-bloater'
          : roll < 80
          ? 'mafia-guard'
          : roll < 92
          ? 'crimson-mutant'
          : 'zombie-brute';
    } else {
      type =
        roll < 20
          ? 'crimson-mutant'
          : roll < 36
          ? 'zombie-bloater'
          : roll < 52
          ? 'zombie-riot'
          : roll < 70
          ? 'cartel-gunner'
          : roll < 85
          ? 'mafia-enforcer'
          : 'zombie-brute';
    }
    list.push({ type, x, delay });
  }

  // Every 5th wave features an escalating Seasonal Boss!
  if (waveNumber % 5 === 0) {
    const bossCycle: EnemyType[] = ['boss-vern', 'boss-crane', 'boss-rico', 'boss-marcus', 'boss-salazar'];
    const bIdx = Math.floor(waveNumber / 5 - 1) % bossCycle.length;
    list.push({ type: bossCycle[bIdx], x: rightEdge, delay: 2.5 });
  }

  return list;
}

export interface CreateWorldOptions {
  mode?: GameMode;
  carryOver?: Partial<CampaignProgress>;
  savedSnapshot?: SaveRoomSnapshot;
}

export function createInitialWorld(
  season: SeasonDefinition,
  detectiveId: DetectiveId = 'cole',
  options: CreateWorldOptions = {}
): GameWorld {
  const mode: GameMode = options.mode ?? 'story';
  const snap = options.savedSnapshot;
  const effDet: DetectiveId = snap?.detectiveId ?? detectiveId;
  const profile = DETECTIVES[effDet];
  const carry = options.carryOver;

  const baseWeapons: WeaponId[] = [...season.startWeapons, profile.starterWeapon];
  if (mode === 'story' && carry?.storyUnlockedWeapons?.length) {
    baseWeapons.push(...carry.storyUnlockedWeapons);
  }
  const unlocked = snap ? [...snap.unlockedWeapons] : Array.from(new Set<WeaponId>(baseWeapons));

  const weaponLevels: Record<WeaponId, number> = {
    revolver: snap?.weaponLevels?.revolver ?? carry?.storyWeaponLevels?.revolver ?? 1,
    silenced: snap?.weaponLevels?.silenced ?? carry?.storyWeaponLevels?.silenced ?? 1,
    magnum: snap?.weaponLevels?.magnum ?? carry?.storyWeaponLevels?.magnum ?? 1,
    smg: snap?.weaponLevels?.smg ?? carry?.storyWeaponLevels?.smg ?? 1,
    shotgun: snap?.weaponLevels?.shotgun ?? carry?.storyWeaponLevels?.shotgun ?? 1,
  };

  const armorTier: ArmorTier = snap?.armorTier ?? (mode === 'story' ? carry?.storyArmorTier ?? 0 : 0);
  const staminaLevel: number = snap?.staminaLevel ?? (mode === 'story' ? carry?.storyStaminaLevel ?? 0 : 0);
  const cash: number = snap?.cash ?? (mode === 'waves' ? 110 : carry?.storyCash ?? 40);

  const magAmmo: Record<WeaponId, number> = snap
    ? { ...snap.magAmmo }
    : {
        revolver: unlocked.includes('revolver') ? getEffectiveWeaponStats('revolver', weaponLevels.revolver).magSize : 0,
        silenced: unlocked.includes('silenced') ? getEffectiveWeaponStats('silenced', weaponLevels.silenced).magSize : 0,
        magnum: unlocked.includes('magnum') ? getEffectiveWeaponStats('magnum', weaponLevels.magnum).magSize : 0,
        smg: unlocked.includes('smg') ? getEffectiveWeaponStats('smg', weaponLevels.smg).magSize : 0,
        shotgun: unlocked.includes('shotgun') ? getEffectiveWeaponStats('shotgun', weaponLevels.shotgun).magSize : 0,
      };

  const reserveAmmo: Record<WeaponId, number> = snap
    ? { ...snap.reserveAmmo }
    : {
        revolver: unlocked.includes('revolver') ? Math.max(12, (season.startAmmo.revolver || 18) - magAmmo.revolver) : 0,
        silenced: unlocked.includes('silenced') ? Math.max(10, (season.startAmmo.silenced || 16) - magAmmo.silenced) : 0,
        magnum: unlocked.includes('magnum') ? Math.max(8, (season.startAmmo.magnum || 12) - magAmmo.magnum) : 0,
        smg: unlocked.includes('smg') ? Math.max(24, (season.startAmmo.smg || 36) - magAmmo.smg) : 0,
        shotgun: unlocked.includes('shotgun') ? Math.max(6, (season.startAmmo.shotgun || 8) - magAmmo.shotgun) : 0,
      };

  const activeWeapon =
    snap?.activeWeapon ?? (unlocked.includes(profile.starterWeapon) ? profile.starterWeapon : unlocked[0]);

  const armorDef = getArmorDef(armorTier);
  const maxHp = profile.maxHp + armorDef.bonusHp;
  const maxStamina = profile.maxStamina + staminaLevel * 22;

  const player: PlayerState = {
    detectiveId: effDet,
    x: snap?.playerX ?? (mode === 'waves' ? Math.round(season.worldWidth / 2) - 40 : 64),
    y: snap?.playerY ?? season.groundY - 28,
    vx: 0,
    vy: 0,
    w: 14,
    h: 28,
    normalH: 28,
    crouchH: 18,
    facing: 1,
    aimAngle: 0,
    grounded: true,
    crouching: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    hp: snap ? Math.min(maxHp, snap.hp) : maxHp,
    maxHp,
    stamina: maxStamina,
    maxStamina,
    armorTier,
    staminaLevel,
    cash,
    medkits: snap?.medkits ?? 1,
    recoilBloom: 0,
    rollTimer: 0,
    rollCooldown: 0,
    invulnTimer: 0,
    meleeTimer: 0,
    meleeCooldown: 0,
    fireCooldown: 0,
    reloadTimer: 0,
    flashlightOn:
      season.biome === 'dark-metro' || season.biome === 'rainy-alley' || season.biome === 'toxic-harbor',
    activeWeapon,
    unlockedWeapons: unlocked,
    weaponLevels,
    magAmmo,
    reserveAmmo,
    animTime: 0,
    hitFlashTimer: 0,
    muzzleFlashTimer: 0,
    noiseLevel: 0,
    killsZombies: 0,
    killsSyndicate: 0,
    headshots: 0,
  };

  const enemies =
    mode === 'waves'
      ? []
      : season.enemies.map((e, idx) => {
          const spawned = spawnEnemy(
            e.type,
            e.x,
            e.y,
            e.patrolMinX,
            e.patrolMaxX,
            e.dropsAmmo,
            e.dropsAmount,
            1,
            idx
          );
          if (snap?.deadEnemyIndices?.includes(idx)) {
            spawned.hp = 0;
            spawned.state = 'dead';
            spawned.deathTimer = 1.0;
          }
          return spawned;
        });

  const clues = season.clues.map((cl) => ({
    ...cl,
    collected: snap ? snap.collectedClueIds.includes(cl.id) : cl.collected,
  }));

  const gates = season.gates.map((g) => {
    const solved = snap ? snap.solvedGateIds.includes(g.id) : g.solved;
    return {
      ...g,
      solved,
      blocksPassage: !solved,
    };
  });

  const pickups = season.pickups.map((pk) => ({
    ...pk,
    collected: snap ? snap.collectedPickupIds.includes(pk.id) : pk.collected,
  }));

  const introDialogue =
    snap || mode === 'waves'
      ? null
      : season.introDialogue.map((line, i) =>
          i === 0 && line.portrait === 'cole'
            ? { ...line, speakerFa: `کارآگاه ${profile.nameFa}`, roleFa: profile.titleFa, portrait: effDet }
            : { ...line }
        );

  const waveSpawns = mode === 'waves' ? buildWaveSpawns(1, season.worldWidth) : [];
  const immediateWaveSpawns = waveSpawns.filter((sp) => sp.delay <= 0);
  const delayedWaveSpawns = waveSpawns.filter((sp) => sp.delay > 0);
  if (mode === 'waves') {
    for (const sp of immediateWaveSpawns) {
      const en = spawnEnemy(sp.type, sp.x, season.groundY, 30, season.worldWidth - 30);
      en.state = 'alert';
      en.alertTargetX = player.x;
      enemies.push(en);
    }
  }

  return {
    mode,
    season,
    player,
    enemies,
    platforms: season.platforms.map((p) => ({ ...p })),
    stairs: (season.stairs ?? []).map((st) => ({ ...st })),
    buildings: (season.buildings ?? []).map((b) => ({ ...b, furnishings: b.furnishings ? [...b.furnishings] : undefined })),
    doors: (season.doors ?? []).map((d) => ({
      ...d,
      isOpen: snap?.openDoorIds ? snap.openDoorIds.includes(d.id) : d.isOpen,
    })),
    containers: (season.containers ?? []).map((ct) => ({
      ...ct,
      searched: snap?.searchedContainerIds ? snap.searchedContainerIds.includes(ct.id) : ct.searched,
    })),
    crates: season.crates.map((c) => ({ ...c })),
    props: season.props.map((pr) => ({ ...pr })),
    checkpoints: season.checkpoints.map((cp) => ({ ...cp, reached: false })),
    activeCheckpoint: snap
      ? { x: snap.playerX, y: snap.playerY + 28, labelFa: snap.saveRoomLabelFa }
      : null,
    shops: season.shops.map((sh) => ({ ...sh, stockWeapons: [...sh.stockWeapons] })),
    saveRooms: season.saveRooms.map((sr) => ({ ...sr, restUsed: false })),
    inSaveRoom: Boolean(snap),
    activeBuildingId: null,
    activeShopId: null,
    activeSaveRoomId: null,
    waveState:
      mode === 'waves'
        ? {
            waveNumber: 1,
            phase: 'combat',
            enemiesTotal: waveSpawns.length,
            enemiesRemaining: waveSpawns.length,
            pendingSpawns: delayedWaveSpawns,
            spawnTimer: 0,
            waveScore: 0,
          }
        : null,
    barrels: season.barrels.map((b) => ({ ...b })),
    pickups,
    clues,
    gates,
    lights: season.lights.map((l) => ({ ...l })),
    triggers: season.triggers.map((t) => ({ ...t, triggered: snap ? t.x < snap.playerX : t.triggered })),
    projectiles: [],
    acidPools: [],
    casings: [],
    particles: [],
    soundWaves: [],
    floatingTexts: [],
    cameraX: Math.max(0, Math.min(season.worldWidth - VIEW_W, player.x - VIEW_W * 0.44)),
    cameraY: 0,
    shakeTimer: 0,
    shakeIntensity: 0,
    lightningAlpha: 0,
    nextLightningTimer: 4 + Math.random() * 6,
    time: 0,
    currentObjectiveFa:
      mode === 'waves'
        ? 'موج ۱ — دشمنان را شکست بده و بین دو موج تجهیزاتت را ارتقا بده'
        : season.initialObjectiveFa,
    activeDialogue: introDialogue && introDialogue.length > 0 ? introDialogue : null,
    activePuzzleGateId: null,
    bossDefeated: snap ? snap.bossDefeated : mode === 'waves' || !season.bossId,
    levelCompleted: false,
    westTransitionRequested: false,
    gameOver: false,
    promptHintFa: null,
    nearbyInteractable: null,
  };
}

export function transitionWorldToDistrict(
  prevWorld: GameWorld,
  targetSeason: SeasonDefinition,
  arrivalX: number,
  visitedSnap?: SaveRoomSnapshot
): GameWorld {
  const prev = prevWorld.player;
  const nextWorld = createInitialWorld(targetSeason, prev.detectiveId, {
    mode: 'story',
    savedSnapshot: visitedSnap,
  });

  // Preserve live player inventory, health, ammo, armor, stamina, upgrades & combat tallies across connected districts!
  const np = nextWorld.player;
  np.x = Math.max(24, Math.min(targetSeason.worldWidth - np.w - 24, arrivalX));
  np.y = targetSeason.groundY - np.h;
  np.vx = 0;
  np.vy = 0;
  np.facing = arrivalX > targetSeason.worldWidth / 2 ? -1 : 1;
  np.armorTier = prev.armorTier;
  np.staminaLevel = prev.staminaLevel;
  recomputePlayerGearStats(np);
  np.hp = Math.min(np.maxHp, Math.max(1, prev.hp));
  np.stamina = np.maxStamina;
  np.cash = prev.cash;
  np.medkits = prev.medkits;
  np.unlockedWeapons = [...prev.unlockedWeapons];
  np.weaponLevels = { ...prev.weaponLevels };
  np.activeWeapon = np.unlockedWeapons.includes(prev.activeWeapon) ? prev.activeWeapon : np.unlockedWeapons[0];
  np.magAmmo = { ...prev.magAmmo };
  np.reserveAmmo = { ...prev.reserveAmmo };
  np.flashlightOn = prev.flashlightOn;
  np.killsZombies = prev.killsZombies;
  np.killsSyndicate = prev.killsSyndicate;
  np.headshots = prev.headshots;

  nextWorld.activeDialogue = null;
  nextWorld.inSaveRoom = false;
  nextWorld.cameraX = Math.max(0, Math.min(targetSeason.worldWidth - VIEW_W, np.x - VIEW_W * 0.44));
  addFloatingText(nextWorld, np.x + np.w / 2, np.y - 14, `📍 ${targetSeason.titleFa}`, '#38bdf8');
  return nextWorld;
}

export function startNextWave(world: GameWorld): boolean {
  if (world.mode !== 'waves' || !world.waveState) return false;
  const nextNum = world.waveState.waveNumber + 1;
  const spawns = buildWaveSpawns(nextNum, world.season.worldWidth);
  const immediateSpawns = spawns.filter((sp) => sp.delay <= 0);
  const delayedSpawns = spawns.filter((sp) => sp.delay > 0);
  const hpMult = 1 + Math.max(0, nextNum - 1) * 0.14;

  world.enemies = immediateSpawns.map((sp) => {
    const en = spawnEnemy(sp.type, sp.x, world.season.groundY, 30, world.season.worldWidth - 30, undefined, undefined, hpMult);
    en.state = 'alert';
    en.alertTargetX = world.player.x;
    return en;
  });
  world.projectiles = [];
  world.waveState = {
    ...world.waveState,
    waveNumber: nextNum,
    phase: 'combat',
    enemiesTotal: spawns.length,
    enemiesRemaining: spawns.length,
    pendingSpawns: delayedSpawns,
    spawnTimer: 0,
  };
  // Restore destructible crates & explosive barrels each wave!
  world.crates = world.season.crates.map((c) => ({ ...c }));
  world.barrels = world.season.barrels.map((b) => ({ ...b, exploded: false }));
  world.activeShopId = null;
  world.activeSaveRoomId = null;
  world.currentObjectiveFa = `موج ${nextNum} — مقاومت کن! (${spawns.length} دشمن)`;
  audioEngine.playWaveStart();
  addFloatingText(world, world.player.x + world.player.w / 2, world.player.y - 16, `⚔️ موج ${nextNum} آغاز شد!`, '#f59e0b');
  return true;
}

export function createSaveSnapshot(world: GameWorld, saveRoomId: string): SaveRoomSnapshot {
  const sr = world.saveRooms.find((s) => s.id === saveRoomId) ?? world.saveRooms[0];
  const p = world.player;
  const deadEnemyIndices = world.enemies
    .filter((en) => en.state === 'dead' && typeof en.spawnIndex === 'number')
    .map((en) => en.spawnIndex as number);

  return {
    seasonId: world.season.id,
    detectiveId: p.detectiveId,
    saveRoomId: sr?.id ?? saveRoomId,
    saveRoomLabelFa: sr?.labelFa ?? 'اتاق امن',
    savedAtIso: new Date().toISOString(),
    playerX: Math.round(sr ? sr.typewriterX - p.w / 2 : p.x),
    playerY: Math.round(world.season.groundY - p.h),
    hp: Math.ceil(p.hp),
    cash: p.cash,
    medkits: p.medkits,
    armorTier: p.armorTier,
    staminaLevel: p.staminaLevel,
    activeWeapon: p.activeWeapon,
    unlockedWeapons: [...p.unlockedWeapons],
    weaponLevels: { ...p.weaponLevels },
    magAmmo: { ...p.magAmmo },
    reserveAmmo: { ...p.reserveAmmo },
    collectedClueIds: world.clues.filter((c) => c.collected).map((c) => c.id),
    solvedGateIds: world.gates.filter((g) => g.solved).map((g) => g.id),
    collectedPickupIds: world.pickups.filter((pk) => pk.collected).map((pk) => pk.id),
    searchedContainerIds: world.containers.filter((ct) => ct.searched).map((ct) => ct.id),
    openDoorIds: world.doors.filter((d) => d.isOpen).map((d) => d.id),
    deadEnemyIndices,
    bossDefeated: world.bossDefeated,
  };
}

export function restInSaveRoom(world: GameWorld, saveRoomId?: string): boolean {
  const sr = (saveRoomId ? world.saveRooms.find((s) => s.id === saveRoomId) : world.saveRooms[0]);
  if (!sr || sr.restUsed) return false;
  sr.restUsed = true;
  world.player.hp = Math.min(world.player.maxHp, world.player.hp + 55);
  world.player.stamina = world.player.maxStamina;
  const activeWpn = world.player.activeWeapon;
  const giftAmmo = Math.max(4, WEAPONS[activeWpn].magSize);
  world.player.reserveAmmo[activeWpn] += giftAmmo;
  audioEngine.playPickup();
  const keeper = sr.keeperNameFa ?? 'مأمور اتاق امن';
  addFloatingText(
    world,
    world.player.x + world.player.w / 2,
    world.player.y - 12,
    `☕ ${keeper}: +۵۵ جان و +${giftAmmo} تیر ${WEAPONS[activeWpn].shortNameFa}`,
    '#34d399'
  );
  return true;
}

// ==================== SHOP ACTIONS ====================

export function buyShopWeapon(world: GameWorld, weaponId: WeaponId): boolean {
  const p = world.player;
  if (p.unlockedWeapons.includes(weaponId)) return false;
  const price = WEAPONS[weaponId].shopPrice;
  if (p.cash < price) return false;
  p.cash -= price;
  p.unlockedWeapons.push(weaponId);
  const eff = getEffectiveWeaponStats(weaponId, p.weaponLevels[weaponId]);
  p.magAmmo[weaponId] = eff.magSize;
  p.reserveAmmo[weaponId] += WEAPONS[weaponId].ammoPackAmount;
  p.activeWeapon = weaponId;
  audioEngine.playPurchase();
  addFloatingText(world, p.x + p.w / 2, p.y - 12, `خریداری شد: ${eff.shortNameFa}`, '#38bdf8');
  return true;
}

export function upgradeWeapon(world: GameWorld, weaponId: WeaponId): boolean {
  const p = world.player;
  if (!p.unlockedWeapons.includes(weaponId)) return false;
  const curLv = p.weaponLevels[weaponId] ?? 1;
  if (curLv >= 4) return false;
  const cost = WEAPON_UPGRADE_COSTS[curLv];
  if (p.cash < cost) return false;
  p.cash -= cost;
  p.weaponLevels[weaponId] = curLv + 1;
  const eff = getEffectiveWeaponStats(weaponId, curLv + 1);
  p.magAmmo[weaponId] = eff.magSize;
  audioEngine.playUpgrade();
  addFloatingText(world, p.x + p.w / 2, p.y - 12, `⬆ ${eff.shortNameFa} سطح ${curLv + 1}!`, '#facc15');
  return true;
}

export function buyArmorTier(world: GameWorld, targetTier: ArmorTier): boolean {
  const p = world.player;
  if (targetTier !== p.armorTier + 1) return false;
  const def = ARMOR_TIERS.find((a) => a.tier === targetTier);
  if (!def || p.cash < def.cost) return false;
  p.cash -= def.cost;
  p.armorTier = targetTier;
  recomputePlayerGearStats(p);
  p.hp = Math.min(p.maxHp, p.hp + 25);
  audioEngine.playUpgrade();
  addFloatingText(world, p.x + p.w / 2, p.y - 14, `🛡 لباس جدید: ${def.nameFa}`, def.badgeColor);
  return true;
}

export function upgradeStamina(world: GameWorld): boolean {
  const p = world.player;
  if (p.staminaLevel >= 3) return false;
  const cost = STAMINA_UPGRADE_COSTS[p.staminaLevel];
  if (p.cash < cost) return false;
  p.cash -= cost;
  p.staminaLevel += 1;
  recomputePlayerGearStats(p);
  p.stamina = p.maxStamina;
  audioEngine.playUpgrade();
  addFloatingText(world, p.x + p.w / 2, p.y - 12, `⚡ استقامت سطح ${p.staminaLevel + 1}`, '#22d3ee');
  return true;
}

export function buyShopAmmo(world: GameWorld, weaponId: WeaponId): boolean {
  const p = world.player;
  if (!p.unlockedWeapons.includes(weaponId)) return false;
  const wpn = WEAPONS[weaponId];
  if (p.cash < wpn.ammoPackPrice) return false;
  p.cash -= wpn.ammoPackPrice;
  p.reserveAmmo[weaponId] += wpn.ammoPackAmount;
  audioEngine.playPurchase();
  addFloatingText(world, p.x + p.w / 2, p.y - 10, `+${wpn.ammoPackAmount} تیر ${wpn.shortNameFa}`, '#fde047');
  return true;
}

export function buyShopMedkit(world: GameWorld): boolean {
  const p = world.player;
  const cost = 35;
  if (p.cash < cost) return false;
  if (p.hp < p.maxHp) {
    p.cash -= cost;
    p.hp = Math.min(p.maxHp, p.hp + 55);
    audioEngine.playPickup();
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '+۵۵ سلامت ♥', '#4ade80');
    return true;
  }
  if (p.medkits < 5) {
    p.cash -= cost;
    p.medkits += 1;
    audioEngine.playPurchase();
    addFloatingText(world, p.x + p.w / 2, p.y - 10, '+۱ بسته پانسمان در کیف', '#34d399');
    return true;
  }
  return false;
}

export function useMedkitFromInventory(world: GameWorld): boolean {
  const p = world.player;
  if (p.medkits <= 0 || p.hp >= p.maxHp) return false;
  p.medkits -= 1;
  p.hp = Math.min(p.maxHp, p.hp + 50);
  audioEngine.playPickup();
  addFloatingText(world, p.x + p.w / 2, p.y - 12, '💊 مصرف پانسمان (+۵۰ جان)', '#34d399');
  return true;
}

export function respawnAtCheckpoint(world: GameWorld): boolean {
  if (!world.activeCheckpoint) return false;
  const p = world.player;
  p.x = world.activeCheckpoint.x;
  p.y = world.activeCheckpoint.y - p.normalH;
  p.h = p.normalH;
  p.crouching = false;
  p.vx = 0;
  p.vy = 0;
  p.hp = p.maxHp;
  p.stamina = p.maxStamina;
  p.invulnTimer = 1.4;
  p.reloadTimer = 0;
  const wpn = getEffectiveWeaponStats(p.activeWeapon, p.weaponLevels[p.activeWeapon]);
  if (p.magAmmo[p.activeWeapon] + p.reserveAmmo[p.activeWeapon] < wpn.magSize) {
    p.magAmmo[p.activeWeapon] = wpn.magSize;
    p.reserveAmmo[p.activeWeapon] = Math.max(p.reserveAmmo[p.activeWeapon], wpn.magSize);
  }
  world.projectiles = [];
  world.gameOver = false;
  addFloatingText(world, p.x + p.w / 2, p.y - 8, 'بازگشت از چک‌پوینت!', '#34d399');
  return true;
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function addFloatingText(world: GameWorld, x: number, y: number, text: string, color: string): void {
  world.floatingTexts.push({
    x,
    y,
    vy: -26,
    text,
    color,
    life: 1.0,
    maxLife: 1.0,
  });
}

function spawnParticles(
  world: GameWorld,
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  gravity = 320,
  size = 2,
  additive = false
): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    const life = 0.25 + Math.random() * 0.45;
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 25,
      size,
      color,
      life,
      maxLife: life,
      gravity,
      additive,
    });
  }
}

export function emitSoundWave(world: GameWorld, x: number, y: number, radius: number, color = '#fbbf24'): void {
  world.soundWaves.push({
    x,
    y,
    radius: 6,
    maxRadius: radius,
    alpha: 0.9,
    color,
  });
  world.player.noiseLevel = Math.min(100, world.player.noiseLevel + Math.round(radius / 4.2));

  for (const en of world.enemies) {
    if (en.state === 'dead' || en.faction !== 'zombie') continue;
    const cx = en.x + en.w / 2;
    const cy = en.y + en.h / 2;
    const dist = Math.hypot(cx - x, cy - y);
    if (dist <= radius) {
      en.state = 'alert';
      en.alertTargetX = x;
      en.stateTimer = 4.5;
    }
  }
}

export function triggerBarrelExplosion(world: GameWorld, barrelIndex: number): void {
  const b = world.barrels[barrelIndex];
  if (!b || b.exploded) return;
  b.exploded = true;
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;

  audioEngine.playExplosion();
  world.shakeTimer = 0.32;
  world.shakeIntensity = 6.5;

  spawnParticles(world, cx, cy, 26, '#fb923c', 45, 210, 200, 3, true);
  spawnParticles(world, cx, cy, 18, '#fef08a', 30, 140, 80, 2, true);
  spawnParticles(world, cx, cy, 16, '#374151', 20, 90, -25, 3, false);

  emitSoundWave(world, cx, cy, 340, '#fb923c');

  const blastRadius = 92;
  for (const en of world.enemies) {
    if (en.state === 'dead') continue;
    const ex = en.x + en.w / 2;
    const ey = en.y + en.h / 2;
    const dist = Math.hypot(ex - cx, ey - cy);
    if (dist <= blastRadius) {
      const dmg = Math.round(135 * (1 - dist / (blastRadius + 24)));
      damageEnemy(world, en, dmg, ex > cx ? 190 : -190, false);
    }
  }

  const px = world.player.x + world.player.w / 2;
  const py = world.player.y + world.player.h / 2;
  const pDist = Math.hypot(px - cx, py - cy);
  if (pDist <= blastRadius * 0.72 && world.player.invulnTimer <= 0) {
    damagePlayer(world, 24);
  }

  for (let i = 0; i < world.barrels.length; i++) {
    if (i === barrelIndex || world.barrels[i].exploded) continue;
    const ob = world.barrels[i];
    if (Math.hypot(ob.x + ob.w / 2 - cx, ob.y + ob.h / 2 - cy) < 88) {
      triggerBarrelExplosion(world, i);
    }
  }
}

function damagePlayer(world: GameWorld, rawDmg: number): void {
  const p = world.player;
  if (p.invulnTimer > 0 || p.rollTimer > 0 || world.gameOver) return;
  if (world.mode === 'story' && world.inSaveRoom) return; // Safe Room protection!

  const armor = getArmorDef(p.armorTier);
  const dmg = Math.max(2, Math.round(rawDmg * (1 - armor.damageReduction)));

  p.hp = Math.max(0, p.hp - dmg);
  p.invulnTimer = 0.45;
  p.hitFlashTimer = 0.2;
  world.shakeTimer = 0.16;
  world.shakeIntensity = 3.5;
  audioEngine.playPlayerHurt();
  spawnParticles(world, p.x + p.w / 2, p.y + p.h / 2, 9, '#ef4444', 35, 110, 320, 2);
  addFloatingText(world, p.x + p.w / 2, p.y - 4, `-${dmg}`, '#f87171');
  if (p.hp <= 0) {
    world.gameOver = true;
  }
}

export function damageEnemy(
  world: GameWorld,
  en: EnemyEntity,
  dmg: number,
  knockbackVx: number,
  headshot: boolean,
  attackerFaction: Faction = 'player'
): void {
  if (en.state === 'dead') return;
  en.hp -= dmg;
  en.flashTimer = 0.12;
  en.vx += knockbackVx * (en.isBoss ? 0.25 : 0.7);
  if (!en.isBoss) {
    en.state = 'stagger';
    en.stateTimer = 0.2;
  }
  en.alertTargetX = world.player.x;

  const bloodColor = en.type === 'crimson-mutant' ? '#f43f5e' : en.faction === 'zombie' ? '#84cc16' : '#dc2626';
  spawnParticles(world, en.x + en.w / 2, en.y + en.h * 0.35, headshot ? 11 : 6, bloodColor, 30, 120, 340, 2);

  if (attackerFaction === 'player') {
    if (en.faction === 'zombie') {
      audioEngine.playZombieHit(en.type, headshot);
    } else {
      audioEngine.playHit(headshot);
    }
    addFloatingText(
      world,
      en.x + en.w / 2,
      en.y - 4,
      headshot ? `هدشات! -${dmg}` : `-${dmg}`,
      headshot ? '#fde047' : '#f8fafc'
    );
  }

  if (en.hp <= 0) {
    en.hp = 0;
    en.state = 'dead';
    en.stateTimer = 0;
    en.deathTimer = 0;
    if (en.faction === 'zombie') {
      audioEngine.playZombieDeath(en.type);
    }

    // Bloater toxic detonation & Crimson spore burst on death!
    if (en.type === 'zombie-bloater') {
      const bcx = en.x + en.w / 2;
      const bcy = en.y + en.h / 2;
      audioEngine.playExplosion();
      world.shakeTimer = Math.max(world.shakeTimer, 0.25);
      world.shakeIntensity = Math.max(world.shakeIntensity, 4.5);
      spawnParticles(world, bcx, bcy, 22, '#a3e635', 45, 165, 210, 2.8, true);
      spawnParticles(world, bcx, bcy, 12, '#f97316', 35, 130, 180, 2.5, true);
      world.acidPools.push({ x: bcx, y: world.season.groundY, radius: 24, life: 4.0, maxLife: 4.0 });
      const pDist = Math.hypot(world.player.x + world.player.w / 2 - bcx, world.player.y + world.player.h / 2 - bcy);
      if (pDist < 54 && world.player.invulnTimer <= 0) {
        damagePlayer(world, 18);
      }
      for (const other of world.enemies) {
        if (other === en || other.state === 'dead') continue;
        const od = Math.hypot(other.x + other.w / 2 - bcx, other.y + other.h / 2 - bcy);
        if (od < 58) {
          other.hp = Math.max(0, other.hp - 26);
          other.flashTimer = 0.14;
        }
      }
    } else if (en.type === 'crimson-mutant') {
      spawnParticles(world, en.x + en.w / 2, en.y + en.h / 2, 16, '#fb7185', 25, 95, 50, 2.2, true);
    }

    if (attackerFaction === 'player') {
      if (en.faction === 'zombie') world.player.killsZombies += 1;
      else world.player.killsSyndicate += 1;
      if (headshot) world.player.headshots += 1;

      const tpl = getEnemyTemplate(en.type);
      const reward = tpl.cashReward + (headshot ? 4 : 0);
      world.player.cash += reward;
      if (world.waveState) {
        world.waveState.waveScore += reward * 5;
      }
      addFloatingText(world, en.x + en.w / 2, en.y - 16, `+$${reward}`, '#4ade80');
    }

    if (en.dropsAmmo) {
      world.pickups.push({
        id: nextId('drop'),
        x: en.x + en.w / 2 - 7,
        y: en.y + en.h - 16,
        kind: en.dropsAmmo,
        amount: en.dropsAmount ?? 5,
        collected: false,
        bobOffset: Math.random() * 3,
      });
    } else if (en.faction === 'syndicate' && Math.random() < 0.55) {
      world.pickups.push({
        id: nextId('drop'),
        x: en.x + en.w / 2 - 7,
        y: en.y + en.h - 16,
        kind: 'ammo-revolver',
        amount: 4,
        collected: false,
        bobOffset: Math.random() * 3,
      });
    } else if (world.mode === 'waves' && Math.random() < 0.32) {
      const activeKind = `ammo-${world.player.activeWeapon}` as PickupItem['kind'];
      world.pickups.push({
        id: nextId('drop'),
        x: en.x + en.w / 2 - 7,
        y: en.y + en.h - 16,
        kind: Math.random() < 0.25 ? 'medkit' : activeKind,
        amount: Math.random() < 0.25 ? 25 : WEAPONS[world.player.activeWeapon].ammoPackAmount / 2,
        collected: false,
        bobOffset: Math.random() * 3,
      });
    }

    if (en.isBoss && world.mode === 'story') {
      world.bossDefeated = true;
      world.shakeTimer = 0.35;
      world.shakeIntensity = 5;
      addFloatingText(world, en.x + en.w / 2, en.y - 12, 'فرمانده سقوط کرد!', '#facc15');
      if (world.season.id === 'season4') {
        world.currentObjectiveFa = 'النا را نجات بده و راکتور پخش پادتن [E] را در انتهای برج فعال کن';
      } else {
        world.currentObjectiveFa = 'پرونده پاک‌سازی شد! به سمت خروجی مرحله در انتهای مسیر برو';
      }
    }
  }
}

export function solvePuzzleGate(world: GameWorld, gateId: string): void {
  const gate = world.gates.find((g) => g.id === gateId);
  if (!gate || gate.solved) return;
  gate.solved = true;
  gate.blocksPassage = false;
  world.activePuzzleGateId = null;
  audioEngine.playPuzzleSuccess();
  addFloatingText(world, gate.x + gate.w / 2, gate.y - 8, 'قفل باز شد!', '#34d399');
  spawnParticles(world, gate.x + gate.w / 2, gate.y + gate.h / 2, 16, '#34d399', 30, 120, 80, 2, true);

  if (world.season.id === 'season4' && gate.puzzleKind === 's4-cure') {
    world.levelCompleted = true;
    world.currentObjectiveFa = 'فرمول خاموشی فعال شد — بارانِ درمان بر ریون‌پورت می‌بارد!';
  } else if (world.season.bossId && !world.bossDefeated) {
    world.currentObjectiveFa = 'دروازه باز شد! به پیشروی ادامه بده و با فرمانده روبه‌رو شو';
  }
}

export function advanceDialogue(world: GameWorld): void {
  if (!world.activeDialogue) return;
  if (world.activeDialogue.length <= 1) {
    world.activeDialogue = null;
  } else {
    world.activeDialogue = world.activeDialogue.slice(1);
  }
}

export function trySwitchWeapon(player: PlayerState, weapon: WeaponId): boolean {
  if (!player.unlockedWeapons.includes(weapon)) return false;
  if (player.activeWeapon === weapon) return false;
  player.activeWeapon = weapon;
  player.reloadTimer = 0;
  return true;
}

export function startReload(player: PlayerState): boolean {
  const wpn = getEffectiveWeaponStats(player.activeWeapon, player.weaponLevels[player.activeWeapon]);
  if (player.reloadTimer > 0) return false;
  if (player.magAmmo[player.activeWeapon] >= wpn.magSize) return false;
  if (player.reserveAmmo[player.activeWeapon] <= 0) return false;
  player.reloadTimer = wpn.reloadTime;
  audioEngine.playReload();
  return true;
}

function finishReload(player: PlayerState): void {
  const id = player.activeWeapon;
  const wpn = getEffectiveWeaponStats(id, player.weaponLevels[id]);
  const needed = wpn.magSize - player.magAmmo[id];
  const take = Math.min(needed, player.reserveAmmo[id]);
  player.magAmmo[id] += take;
  player.reserveAmmo[id] -= take;
  player.reloadTimer = 0;
}

function performPlayerShoot(world: GameWorld): void {
  const p = world.player;
  const profile = DETECTIVES[p.detectiveId];
  const wpn = getEffectiveWeaponStats(p.activeWeapon, p.weaponLevels[p.activeWeapon]);
  if (p.fireCooldown > 0 || p.reloadTimer > 0 || p.rollTimer > 0) return;

  if (p.magAmmo[p.activeWeapon] <= 0) {
    if (p.reserveAmmo[p.activeWeapon] > 0) {
      startReload(p);
    } else {
      p.fireCooldown = 0.25;
      audioEngine.playEmptyClick();
      addFloatingText(world, p.x + p.w / 2, p.y - 6, 'خشاب خالی!', '#f87171');
    }
    return;
  }

  p.magAmmo[p.activeWeapon] -= 1;
  p.fireCooldown = wpn.fireCooldown;
  p.muzzleFlashTimer = 0.065;
  audioEngine.playShoot(p.activeWeapon);

  const gunOriginX = p.x + p.w / 2 + Math.cos(p.aimAngle) * 11;
  const gunOriginY = p.y + (p.crouching ? 8 : 11) + Math.sin(p.aimAngle) * 7;

  // Caliber-specific ballistic spread + dynamic recoil bloom!
  const crouchPrecision = p.crouching ? 0.6 : 1.0;
  const effectiveSpread = (wpn.spreadRad + p.recoilBloom) * crouchPrecision;

  for (let i = 0; i < wpn.pellets; i++) {
    const spread = (Math.random() - 0.5) * effectiveSpread * 2;
    const ang = p.aimAngle + spread;
    const speedJitter = p.activeWeapon === 'shotgun' ? 0.88 + Math.random() * 0.24 : 1.0;
    const spd = wpn.projectileSpeed * speedJitter;
    world.projectiles.push({
      id: nextId('pr'),
      ownerFaction: 'player',
      weaponId: p.activeWeapon,
      x: gunOriginX,
      y: gunOriginY,
      prevX: gunOriginX,
      prevY: gunOriginY,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      damage: wpn.damage,
      knockback: wpn.knockback,
      pierceLeft: wpn.pierce,
      life: p.activeWeapon === 'shotgun' ? 0.65 : 1.05,
      color: wpn.color,
      gravity: wpn.gravityScale * GRAVITY,
      baseSpeed: spd,
      hitIds: [],
    });
  }

  // Apply physical recoil bloom & slight knockback push on heavy calibers
  p.recoilBloom = Math.min(0.14, p.recoilBloom + wpn.bloomPerShot);
  if (wpn.recoilKick >= 3.0 && p.grounded) {
    p.vx -= Math.cos(p.aimAngle) * wpn.recoilKick * 8;
  }

  world.casings.push({
    x: p.x + p.w / 2,
    y: p.y + 10,
    vx: -p.facing * (35 + Math.random() * 35),
    vy: -85 - Math.random() * 45,
    rot: Math.random() * 6,
    life: 1.8,
    color: p.activeWeapon === 'shotgun' ? '#ef4444' : p.activeWeapon === 'silenced' ? '#cbd5e1' : '#facc15',
  });

  // Gunpowder smoke + muzzle flash sparks
  spawnParticles(world, gunOriginX, gunOriginY, 5, '#fef08a', 40, 120, 40, 1.5, true);
  spawnParticles(world, gunOriginX + Math.cos(p.aimAngle) * 4, gunOriginY + Math.sin(p.aimAngle) * 4, 3, '#94a3b8', 15, 45, -18, 1.8, false);
  world.shakeTimer = Math.max(
    world.shakeTimer,
    p.activeWeapon === 'shotgun' || p.activeWeapon === 'magnum' ? 0.14 : 0.06
  );
  world.shakeIntensity = Math.max(
    world.shakeIntensity,
    wpn.recoilKick
  );

  emitSoundWave(
    world,
    p.x + p.w / 2,
    p.y + p.h / 2,
    Math.round(wpn.noiseRadius * profile.noiseMult),
    p.activeWeapon === 'silenced' ? '#67e8f9' : '#fbbf24'
  );

  if (p.magAmmo[p.activeWeapon] === 0 && p.reserveAmmo[p.activeWeapon] > 0) {
    startReload(p);
  }
}

function performPlayerMelee(world: GameWorld): void {
  const p = world.player;
  const profile = DETECTIVES[p.detectiveId];
  const armor = getArmorDef(p.armorTier);
  if (p.meleeCooldown > 0 || p.rollTimer > 0) return;
  p.meleeTimer = 0.2;
  p.meleeCooldown = 0.42;
  audioEngine.playMelee();

  const reachX = p.facing === 1 ? p.x + p.w - 2 : p.x - 34;
  const reachW = 36;
  const reachY = p.y - 2;
  const reachH = p.h + 4;

  for (const en of world.enemies) {
    if (en.state === 'dead') continue;
    if (rectsOverlap(reachX, reachY, reachW, reachH, en.x, en.y, en.w, en.h)) {
      damageEnemy(world, en, profile.meleeDamage + armor.meleeBonus, p.facing * 175, false, 'player');
      en.state = 'stagger';
      en.stateTimer = 0.5;
    }
  }

  for (const cr of world.crates) {
    if (cr.hp > 0 && rectsOverlap(reachX, reachY, reachW, reachH, cr.x, cr.y, cr.w, cr.h)) {
      cr.hp -= 35;
      spawnParticles(world, cr.x + cr.w / 2, cr.y + cr.h / 2, 7, '#a16207', 35, 110, 320, 2);
    }
  }
}

export function stepWorld(world: GameWorld, input: InputState, rawDt: number): void {
  const dt = Math.min(0.05, Math.max(0.001, rawDt));
  world.time += dt;

  updateAtmosphere(world, dt);

  if (
    world.activePuzzleGateId ||
    world.activeShopId ||
    world.activeSaveRoomId ||
    world.activeDialogue ||
    world.gameOver ||
    world.levelCompleted
  ) {
    if (input.interactPressed && world.activeDialogue) {
      advanceDialogue(world);
    }
    return;
  }

  const p = world.player;
  const profile = DETECTIVES[p.detectiveId];
  const armor = getArmorDef(p.armorTier);
  const speedScale = profile.speedMult * (1 + armor.speedBonus);

  p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  p.meleeCooldown = Math.max(0, p.meleeCooldown - dt);
  p.meleeTimer = Math.max(0, p.meleeTimer - dt);
  p.rollCooldown = Math.max(0, p.rollCooldown - dt);
  p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
  p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);
  p.recoilBloom = Math.max(0, p.recoilBloom - dt * 0.18);
  p.noiseLevel = Math.max(0, p.noiseLevel - 28 * dt);
  p.stamina = Math.min(p.maxStamina, p.stamina + (34 + p.staminaLevel * 9) * dt);

  if (p.reloadTimer > 0) {
    p.reloadTimer -= dt;
    if (p.reloadTimer <= 0) {
      finishReload(p);
    }
  }

  if (input.weaponSwitch) {
    trySwitchWeapon(p, input.weaponSwitch);
  }
  if (input.flashlightPressed) {
    p.flashlightOn = !p.flashlightOn;
  }
  if (input.reloadPressed) {
    startReload(p);
  }

  const wantsCrouch = input.down && p.grounded && p.rollTimer <= 0;
  if (wantsCrouch && !p.crouching) {
    p.crouching = true;
    const diff = p.normalH - p.crouchH;
    p.y += diff;
    p.h = p.crouchH;
  } else if (!wantsCrouch && p.crouching) {
    p.crouching = false;
    const diff = p.normalH - p.crouchH;
    p.y -= diff;
    p.h = p.normalH;
  }

  if (input.rollPressed && p.rollCooldown <= 0 && p.stamina >= 32 && p.grounded) {
    p.stamina -= 32;
    p.rollTimer = 0.28;
    p.rollCooldown = 0.52;
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    const dir = input.left ? -1 : input.right ? 1 : p.facing;
    p.facing = dir;
    p.vx = dir * ROLL_SPEED * speedScale;
    spawnParticles(world, p.x + p.w / 2, p.y + p.h, 6, '#94a3b8', 20, 65, 90, 1.5);
  }

  if (p.rollTimer > 0) {
    p.rollTimer -= dt;
    p.vx = p.facing * ROLL_SPEED * speedScale;
  } else {
    let move = 0;
    if (input.left) move -= 1;
    if (input.right) move += 1;
    const spd = (p.crouching ? CROUCH_SPEED : BASE_PLAYER_SPEED) * speedScale;
    p.vx = move * spd;
    if (move !== 0 && !input.usingMouseAim) {
      p.facing = move > 0 ? 1 : -1;
    }
  }

  if (input.usingMouseAim && input.mouseWorldX !== null && input.mouseWorldY !== null) {
    const px = p.x + p.w / 2;
    const py = p.y + 10;
    const dx = input.mouseWorldX - px;
    const dy = input.mouseWorldY - py;
    p.aimAngle = Math.atan2(dy, dx);
    p.facing = dx >= 0 ? 1 : -1;
  } else {
    p.aimAngle = p.facing === 1 ? 0 : Math.PI;
  }

  if (p.grounded) p.coyoteTimer = 0.1;
  else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

  if (input.jumpPressed) p.jumpBufferTimer = 0.11;
  else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0 && !p.crouching) {
    p.vy = JUMP_VEL;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    spawnParticles(world, p.x + p.w / 2, p.y + p.h, 5, '#64748b', 15, 55, 160, 1.5);
  } else if (input.jumpPressed && input.down && p.grounded && p.y + p.h < world.season.groundY - 2) {
    // Drop down cleanly through one-way platforms or building roofs!
    const standingPlat = world.platforms.find(
      (plat) =>
        plat.oneWay &&
        p.x + p.w > plat.x + 2 &&
        p.x < plat.x + plat.w - 2 &&
        Math.abs(p.y + p.h - plat.y) <= 4
    );
    const standingRoof = world.buildings.find(
      (b) =>
        p.x + p.w > b.x + 2 &&
        p.x < b.x + b.w - 2 &&
        Math.abs(p.y + p.h - (b.y - b.h)) <= 4
    );
    if (standingPlat || standingRoof) {
      p.y += 6;
      p.vy = 55;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.jumpBufferTimer = 0;
    }
  }

  p.vy = Math.min(480, p.vy + GRAVITY * dt);

  p.x += p.vx * dt;
  p.x = Math.max(12, Math.min(world.season.worldWidth - p.w - 12, p.x));
  for (const gate of world.gates) {
    if (!gate.blocksPassage) continue;
    if (rectsOverlap(p.x, p.y, p.w, p.h, gate.x, gate.y, gate.w, gate.h)) {
      if (p.vx > 0) p.x = gate.x - p.w;
      else if (p.vx < 0) p.x = gate.x + gate.w;
    }
  }
  for (const door of world.doors) {
    if (door.isOpen) continue;
    if (rectsOverlap(p.x, p.y, p.w, p.h, door.x, door.y - door.h, door.w, door.h)) {
      if (p.vx > 0) p.x = door.x - p.w;
      else if (p.vx < 0) p.x = door.x + door.w;
    }
  }

  const prevBottom = p.y + p.h;
  p.y += p.vy * dt;
  p.grounded = false;

  const midX = p.x + p.w / 2;
  let snappedToStair = false;
  if (p.vy >= -25 && !input.down) {
    for (const st of world.stairs) {
      const minX = Math.min(st.x1, st.x2) - 4;
      const maxX = Math.max(st.x1, st.x2) + 4;
      if (midX < minX || midX > maxX) continue;
      const span = st.x2 - st.x1;
      const t = Math.abs(span) < 1 ? 0 : Math.max(0, Math.min(1, (midX - st.x1) / span));
      const stairY = st.y1 + (st.y2 - st.y1) * t;
      const movingUpDir = (st.x2 - st.x1) * p.vx > 0 || input.up;
      // Snap smoothly if walking onto stair base, descending onto stair top, or already on stair slope
      if (
        (prevBottom <= stairY + 11 && p.y + p.h >= stairY - 9) ||
        (movingUpDir && Math.abs(prevBottom - stairY) <= 14)
      ) {
        p.y = stairY - p.h;
        p.vy = 0;
        p.grounded = true;
        snappedToStair = true;
        break;
      }
    }
  }

  if (!snappedToStair) {
    if (p.y + p.h >= world.season.groundY) {
      p.y = world.season.groundY - p.h;
      p.vy = 0;
      p.grounded = true;
    } else if (p.vy >= 0) {
      let landed = false;
      for (const plat of world.platforms) {
        if (p.x + p.w > plat.x + 2 && p.x < plat.x + plat.w - 2) {
          if (prevBottom <= plat.y + 4 && p.y + p.h >= plat.y) {
            p.y = plat.y - p.h;
            p.vy = 0;
            p.grounded = true;
            landed = true;
            break;
          }
        }
      }
      if (!landed) {
        for (const b of world.buildings) {
          const roofY = b.y - b.h;
          if (p.x + p.w > b.x + 2 && p.x < b.x + b.w - 2) {
            if (prevBottom <= roofY + 5 && p.y + p.h >= roofY) {
              p.y = roofY - p.h;
              p.vy = 0;
              p.grounded = true;
              break;
            }
          }
        }
      }
    }
  }

  if (Math.abs(p.vx) > 8 && p.grounded) {
    p.animTime += dt * (p.crouching ? 5 : 9.5);
  } else {
    p.animTime += dt * 2.2;
  }

  if (input.meleePressed) {
    performPlayerMelee(world);
  } else if (input.shootPressed || (input.shootHeld && getEffectiveWeaponStats(p.activeWeapon, p.weaponLevels[p.activeWeapon]).autoFire)) {
    performPlayerShoot(world);
  } else if (input.shootHeld) {
    performPlayerShoot(world);
  }

  // Detect Resident Evil Save Room Sanctuary & Active Interior Building!
  const pxMid = p.x + p.w / 2;
  const insideSr = world.saveRooms.find((sr) => pxMid >= sr.x && pxMid <= sr.x + sr.w);
  world.inSaveRoom = Boolean(insideSr && (world.mode === 'story' || world.waveState?.phase === 'intermission'));
  const insideBldg = world.buildings.find(
    (b) => pxMid >= b.x + 2 && pxMid <= b.x + b.w - 2 && p.y + p.h <= b.y + 2 && p.y >= b.y - b.h + 4
  );
  world.activeBuildingId = insideBldg?.id ?? null;

  // Checkpoints!
  for (const cp of world.checkpoints) {
    if (!cp.reached && pxMid >= cp.x) {
      cp.reached = true;
      world.activeCheckpoint = { x: cp.x, y: cp.y, labelFa: cp.labelFa };
      audioEngine.playCheckpoint();
      addFloatingText(world, cp.x, cp.y - 38, `✓ ${cp.labelFa}`, '#34d399');
    }
  }

  // Pickups
  for (const pk of world.pickups) {
    if (pk.collected) continue;
    if (rectsOverlap(p.x, p.y, p.w, p.h, pk.x, pk.y, 14, 14)) {
      pk.collected = true;
      audioEngine.playPickup();
      if (pk.kind === 'medkit') {
        if (p.hp < p.maxHp) {
          p.hp = Math.min(p.maxHp, p.hp + pk.amount);
          addFloatingText(world, pk.x, pk.y - 6, `+${pk.amount} سلامت`, '#4ade80');
        } else {
          p.medkits = Math.min(6, p.medkits + 1);
          addFloatingText(world, pk.x, pk.y - 6, '+۱ پانسمان ذخیره در کوله', '#34d399');
        }
      } else if (pk.kind === 'cash-stash') {
        p.cash += pk.amount;
        addFloatingText(world, pk.x, pk.y - 6, `+$${pk.amount} پول`, '#4ade80');
      } else if (pk.kind.startsWith('unlock-')) {
        const wId = pk.kind.replace('unlock-', '') as WeaponId;
        if (!p.unlockedWeapons.includes(wId)) p.unlockedWeapons.push(wId);
        const eff = getEffectiveWeaponStats(wId, p.weaponLevels[wId]);
        if (p.magAmmo[wId] === 0) {
          p.magAmmo[wId] = eff.magSize;
        }
        p.reserveAmmo[wId] += pk.amount;
        p.activeWeapon = wId;
        addFloatingText(world, pk.x, pk.y - 6, `سلاح جدید به دست آمد: ${eff.shortNameFa}!`, '#38bdf8');
      } else {
        const wType = pk.kind.replace('ammo-', '') as WeaponId;
        p.reserveAmmo[wType] += pk.amount;
        addFloatingText(
          world,
          pk.x,
          pk.y - 6,
          `+${pk.amount} فشنگ ${WEAPONS[wType].caliberCode} (${WEAPONS[wType].shortNameFa})`,
          '#fde047'
        );
      }
    }
  }

  // Nearby interactables
  world.nearbyInteractable = null;
  for (const cl of world.clues) {
    if (cl.collected) continue;
    if (Math.hypot(pxMid - cl.x, p.y + p.h - cl.y) < 34) {
      world.nearbyInteractable = {
        kind: 'clue',
        id: cl.id,
        labelFa: `[E] بررسی سرنخ: ${cl.titleFa}`,
        labelEn: `[E] Inspect Clue: ${cl.titleFa}`,
      };
      break;
    }
  }
  if (!world.nearbyInteractable) {
    for (const sr of world.saveRooms) {
      if (Math.abs(pxMid - sr.typewriterX) < 30) {
        world.nearbyInteractable = {
          kind: 'saveroom',
          id: sr.id,
          labelFa: `[E] ماشین تایپ (${sr.labelFa})`,
          labelEn: `[E] Typewriter (${sr.hostBuildingTitleFa ?? sr.labelFa})`,
        };
        break;
      }
    }
  }
  if (!world.nearbyInteractable) {
    for (const shop of world.shops) {
      if (Math.abs(pxMid - shop.x) < 36) {
        world.nearbyInteractable = {
          kind: 'shop',
          id: shop.id,
          labelFa: `[E] فروشگاه تجهیزات: ${shop.titleFa}`,
          labelEn: `[E] Black Market: ${shop.vendorNameFa}`,
        };
        break;
      }
    }
  }
  if (!world.nearbyInteractable) {
    for (const cont of world.containers) {
      if (cont.searched) continue;
      const host = cont.buildingId ? world.buildings.find((b) => b.id === cont.buildingId) : null;
      const accessible =
        !host ||
        world.activeBuildingId === host.id ||
        world.doors.some((d) => d.buildingId === host.id && d.isOpen);
      if (accessible && Math.abs(pxMid - (cont.x + cont.w / 2)) < 26 && Math.abs(p.y + p.h - cont.y) < 28) {
        world.nearbyInteractable = {
          kind: 'container',
          id: cont.id,
          labelFa: `[E] جستجو: ${cont.labelFa}`,
          labelEn: `[E] Search: ${cont.labelEn}`,
        };
        break;
      }
    }
  }
  if (!world.nearbyInteractable) {
    for (const door of world.doors) {
      if (Math.abs(pxMid - (door.x + door.w / 2)) < 24 && Math.abs(p.y + p.h - door.y) < 22) {
        world.nearbyInteractable = {
          kind: 'door',
          id: door.id,
          labelFa: door.isOpen ? `[E] بستن ${door.labelFa}` : `[E] باز کردن ${door.labelFa}`,
          labelEn: door.isOpen ? `[E] Close ${door.labelEn}` : `[E] Open ${door.labelEn}`,
        };
        break;
      }
    }
  }
  if (!world.nearbyInteractable) {
    for (const gate of world.gates) {
      if (gate.solved) continue;
      if (Math.abs(pxMid - (gate.x + gate.w / 2)) < 42) {
        world.nearbyInteractable = {
          kind: 'gate',
          id: gate.id,
          labelFa: `[E] حل معما: ${gate.titleFa}`,
          labelEn: `[E] Hack / Unlock: ${gate.titleFa}`,
        };
        break;
      }
    }
  }
  if (
    !world.nearbyInteractable &&
    world.mode === 'story' &&
    world.season.westExit !== undefined &&
    world.season.westLink &&
    Math.abs(pxMid - world.season.westExit) < 34
  ) {
    world.nearbyInteractable = {
      kind: 'west-exit',
      labelFa: `[E] ◀ بازگشت به ${world.season.westLink.labelFa}`,
      labelEn: `[E] ◀ Travel West: ${world.season.westLink.labelEn}`,
    };
  }
  if (!world.nearbyInteractable && world.mode === 'story' && pxMid >= world.season.exitX - 36) {
    if (world.bossDefeated && world.gates.every((g) => !g.blocksPassage)) {
      world.nearbyInteractable = {
        kind: 'exit',
        labelFa: world.season.eastLink
          ? `[E] ▶ پایان پرونده / ورود به ${world.season.eastLink.labelFa}`
          : '[E] پایان مأموریت و رفتن به پروندهٔ بعدی',
        labelEn: world.season.eastLink
          ? `[E] ▶ Complete Case / Travel East: ${world.season.eastLink.labelEn}`
          : '[E] Complete Final Operation',
      };
    } else {
      world.promptHintFa = !world.bossDefeated
        ? 'ابتدا باید فرماندهٔ دشمن را شکست دهی!'
        : 'ابتدا دروازهٔ قفل‌شده را باز کن!';
    }
  } else if (pxMid < world.season.exitX - 50) {
    world.promptHintFa = null;
  }

  if (input.interactPressed && world.nearbyInteractable) {
    const inter = world.nearbyInteractable;
    if (inter.kind === 'clue') {
      const clue = world.clues.find((c) => c.id === inter.id);
      if (clue && !clue.collected) {
        clue.collected = true;
        p.cash += 25;
        audioEngine.playClue();
        addFloatingText(world, clue.x, clue.y - 26, 'سرنخ ثبت شد! +$25', '#38bdf8');
        world.activeDialogue = [
          {
            speakerFa: `پرونده: ${clue.titleFa}`,
            roleFa: 'ثبت در دفتر کارآگاه',
            portrait: p.detectiveId,
            textFa: clue.summaryFa,
          },
        ];
      }
    } else if (inter.kind === 'shop') {
      world.activeShopId = inter.id;
    } else if (inter.kind === 'saveroom') {
      world.activeSaveRoomId = inter.id;
    } else if (inter.kind === 'door') {
      const door = world.doors.find((d) => d.id === inter.id);
      if (door && !door.locked) {
        door.isOpen = !door.isOpen;
        audioEngine.playDoor(door.isOpen);
        addFloatingText(
          world,
          door.x + door.w / 2,
          door.y - door.h - 8,
          door.isOpen ? '🚪 در باز شد' : '🚪 در بسته شد',
          '#38bdf8'
        );
      }
    } else if (inter.kind === 'container') {
      const cont = world.containers.find((c) => c.id === inter.id);
      if (cont && !cont.searched) {
        cont.searched = true;
        audioEngine.playSearch();
        if (cont.rewardCash) {
          p.cash += cont.rewardCash;
          addFloatingText(world, cont.x + cont.w / 2, cont.y - 24, `+$${cont.rewardCash}`, '#4ade80');
        }
        if (cont.rewardMedkit) {
          if (p.hp < p.maxHp) {
            p.hp = Math.min(p.maxHp, p.hp + 45);
            addFloatingText(world, cont.x + cont.w / 2, cont.y - 24, '+۴۵ سلامت', '#4ade80');
          } else {
            p.medkits = Math.min(6, p.medkits + cont.rewardMedkit);
            addFloatingText(world, cont.x + cont.w / 2, cont.y - 24, `+${cont.rewardMedkit} پانسمان`, '#34d399');
          }
        }
        if (cont.rewardAmmoKind && cont.rewardAmmoAmount) {
          const wId = cont.rewardAmmoKind.replace('ammo-', '') as WeaponId;
          p.reserveAmmo[wId] += cont.rewardAmmoAmount;
          addFloatingText(
            world,
            cont.x + cont.w / 2,
            cont.y - 24,
            `+${cont.rewardAmmoAmount} ${WEAPONS[wId].caliberCode}`,
            '#fde047'
          );
        }
      }
    } else if (inter.kind === 'gate') {
      world.activePuzzleGateId = inter.id;
    } else if (inter.kind === 'west-exit') {
      world.westTransitionRequested = true;
    } else if (inter.kind === 'exit') {
      world.levelCompleted = true;
    }
  }

  if (world.mode === 'story') {
    for (const tr of world.triggers) {
      if (tr.triggered) continue;
      if (pxMid >= tr.x && pxMid <= tr.x + tr.w) {
        tr.triggered = true;
        if (tr.objectiveUpdateFa) {
          world.currentObjectiveFa = tr.objectiveUpdateFa;
        }
        if (tr.dialogue && tr.dialogue.length > 0) {
          world.activeDialogue = [...tr.dialogue];
        }
        if (tr.spawnWave) {
          for (const sp of tr.spawnWave) {
            world.enemies.push(spawnEnemy(sp.type, sp.x, sp.y, sp.patrolMinX, sp.patrolMaxX));
          }
        }
      }
    }
  } else {
    stepWaveDirector(world, dt);
  }

  stepEnemies(world, dt);
  stepProjectiles(world, dt);
  stepEffects(world, dt);

  const lookAhead = p.facing * 42;
  const targetCamX = Math.max(0, Math.min(world.season.worldWidth - VIEW_W, pxMid + lookAhead - VIEW_W * 0.44));
  world.cameraX += (targetCamX - world.cameraX) * Math.min(1, dt * 8);
  world.cameraY = 0;
}

function stepWaveDirector(world: GameWorld, dt: number): void {
  const ws = world.waveState;
  if (!ws || ws.phase !== 'combat') return;

  ws.spawnTimer += dt;
  const remainingQueue: typeof ws.pendingSpawns = [];
  const hpMult = 1 + Math.max(0, ws.waveNumber - 1) * 0.14;

  for (const sp of ws.pendingSpawns) {
    if (ws.spawnTimer >= sp.delay) {
      const en = spawnEnemy(sp.type, sp.x, world.season.groundY, 30, world.season.worldWidth - 30, undefined, undefined, hpMult);
      en.state = 'alert';
      en.alertTargetX = world.player.x;
      world.enemies.push(en);
    } else {
      remainingQueue.push(sp);
    }
  }
  ws.pendingSpawns = remainingQueue;

  const aliveCount = world.enemies.filter((e) => e.state !== 'dead').length;
  ws.enemiesRemaining = aliveCount + ws.pendingSpawns.length;

  if (ws.enemiesRemaining === 0) {
    ws.phase = 'intermission';
    const clearBonus = 55 + ws.waveNumber * 20;
    world.player.cash += clearBonus;
    world.player.hp = Math.min(world.player.maxHp, world.player.hp + 25);
    world.player.stamina = world.player.maxStamina;
    for (const sr of world.saveRooms) sr.restUsed = false;
    audioEngine.playWaveClear();
    addFloatingText(world, world.player.x + world.player.w / 2, world.player.y - 16, `✓ موج ${ws.waveNumber} پاک‌سازی شد! +$${clearBonus}`, '#34d399');
    world.currentObjectiveFa = `استراحت بین موج ${ws.waveNumber} و ${ws.waveNumber + 1} — تجهیزات بخر و «موج بعدی» را بزن`;
  }
}

function updateAtmosphere(world: GameWorld, dt: number): void {
  world.shakeTimer = Math.max(0, world.shakeTimer - dt);
  if (world.lightningAlpha > 0) {
    world.lightningAlpha = Math.max(0, world.lightningAlpha - dt * 2.4);
  }
  if (world.season.biome === 'rainy-alley' || world.season.biome === 'elysee-tower' || world.season.biome === 'toxic-harbor') {
    world.nextLightningTimer -= dt;
    if (world.nextLightningTimer <= 0) {
      world.lightningAlpha = 0.65;
      world.nextLightningTimer = 7 + Math.random() * 11;
      if (Math.random() < 0.65) audioEngine.playThunder();
    }
  }
}

function stepEnemies(world: GameWorld, dt: number): void {
  const p = world.player;
  const px = p.x + p.w / 2;
  const py = p.y + p.h / 2;
  const playerProtectedInSaveRoom = world.mode === 'story' && world.inSaveRoom;

  for (const en of world.enemies) {
    if (en.state === 'dead') {
      en.deathTimer = Math.min(1.0, en.deathTimer + dt);
      continue;
    }
    en.flashTimer = Math.max(0, en.flashTimer - dt);
    en.attackCooldown = Math.max(0, en.attackCooldown - dt);
    en.animTime += dt * (Math.abs(en.vx) > 5 ? 7.5 : 2.5);

    if (en.state === 'stagger') {
      en.stateTimer -= dt;
      en.vx *= 0.85;
      if (en.stateTimer <= 0) {
        en.state = 'alert';
      }
      applyEnemyPhysics(world, en, dt);
      continue;
    }

    const ex = en.x + en.w / 2;
    const ey = en.y + en.h / 2;

    let targetX = px;
    let targetY = py;
    let targetIsPlayer = !playerProtectedInSaveRoom;
    let bestDist = playerProtectedInSaveRoom ? 99999 : Math.hypot(px - ex, py - ey);

    for (const other of world.enemies) {
      if (other === en || other.state === 'dead' || other.faction === en.faction) continue;
      const ox = other.x + other.w / 2;
      const oy = other.y + other.h / 2;
      const od = Math.hypot(ox - ex, oy - ey);
      const rivalSense = en.faction === 'zombie' ? 210 : 185;
      if (od < rivalSense && od < bestDist * 0.92) {
        bestDist = od;
        targetX = ox;
        targetY = oy;
        targetIsPlayer = false;
      }
    }

    const dx = targetX - ex;
    const dy = targetY - ey;
    const absDx = Math.abs(dx);
    const sightRange =
      world.mode === 'waves'
        ? 9999
        : en.isBoss
        ? 340
        : en.faction === 'syndicate'
        ? 245
        : en.type === 'crimson-mutant'
        ? 210
        : 165;

    if (en.faction === 'zombie') {
      if (bestDist <= sightRange && Math.abs(dy) < 120) {
        en.state = 'alert';
        en.alertTargetX = targetX;
      }

      if (en.state === 'alert' && en.alertTargetX !== null && (targetIsPlayer || !playerProtectedInSaveRoom)) {
        en.stateTimer -= dt;
        const moveTarget = bestDist <= sightRange ? targetX : en.alertTargetX;
        const mDx = moveTarget - ex;
        en.facing = mDx >= 0 ? 1 : -1;

        const waveSpeedBoost = world.mode === 'waves' && world.waveState ? 1 + Math.min(0.45, (world.waveState.waveNumber - 1) * 0.04) : 1;
        // Distinct Zombie Behaviors & Locomotion!
        const isChargingBrute = en.type === 'zombie-brute' && absDx > 38 && absDx < 155 && Math.abs(dy) < 28;
        const moveSpeed =
          (en.type === 'zombie-stalker'
            ? 88
            : en.type === 'crimson-mutant'
            ? 76
            : isChargingBrute
            ? 78
            : en.type === 'zombie-brute'
            ? 46
            : en.type === 'zombie-riot'
            ? 48
            : en.type === 'zombie-bloater'
            ? 42
            : en.type === 'zombie-spitter'
            ? 44
            : 54) * waveSpeedBoost;

        // Stalkers leap up onto elevated platforms to pursue targets!
        if (en.type === 'zombie-stalker' && dy < -26 && absDx < 120 && en.vy === 0 && en.attackCooldown <= 0.35) {
          en.vy = -255;
        }
        // Crimson Mutants slowly regenerate unless killed!
        if (en.type === 'crimson-mutant' && en.hp < en.maxHp) {
          en.hp = Math.min(en.maxHp, en.hp + 2.5 * dt);
        }

        if (en.type === 'zombie-spitter' && bestDist < 170 && bestDist > 60 && Math.abs(dy) < 70) {
          en.vx = 0;
          if (en.attackCooldown <= 0) {
            en.attackCooldown = 2.0;
            const ang = Math.atan2(targetY - (en.y + 8), targetX - ex);
            world.projectiles.push({
              id: nextId('acid'),
              ownerFaction: 'zombie',
              x: ex + en.facing * 8,
              y: en.y + 8,
              prevX: ex,
              prevY: en.y + 8,
              vx: Math.cos(ang) * 210,
              vy: Math.sin(ang) * 210 - 35,
              damage: 14,
              knockback: 45,
              pierceLeft: 1,
              life: 1.4,
              color: '#84cc16',
              isAcid: true,
            });
          }
        } else if (absDx > 16) {
          en.vx = en.facing * moveSpeed;
        } else {
          en.vx = 0;
        }

        // Bloater detonates on close contact!
        if (en.type === 'zombie-bloater' && bestDist < 26 && Math.abs(dy) < 28) {
          damageEnemy(world, en, en.hp + 50, 0, false, 'zombie');
          continue;
        }

        if (bestDist < 24 && Math.abs(dy) < 28 && en.attackCooldown <= 0) {
          en.attackCooldown = en.type === 'zombie-stalker' || en.type === 'crimson-mutant' ? 0.72 : 1.05;
          const biteDmg = en.type === 'zombie-brute' ? 22 : en.type === 'crimson-mutant' ? 17 : en.type === 'zombie-riot' ? 16 : 13;
          if (targetIsPlayer) {
            damagePlayer(world, biteDmg);
          } else {
            const rival = world.enemies.find(
              (o) => o.state !== 'dead' && o.faction !== en.faction && Math.abs(o.x + o.w / 2 - targetX) < 16
            );
            if (rival) damageEnemy(world, rival, biteDmg, en.facing * 60, false, 'zombie');
          }
        }

        if (bestDist > sightRange && Math.abs(en.alertTargetX - ex) < 14 && en.stateTimer <= 0) {
          en.state = 'patrol';
        }
      } else {
        if (Math.abs(en.vx) < 5) en.vx = en.facing * 24;
        if (en.x <= en.patrolMinX) en.facing = 1;
        if (en.x >= en.patrolMaxX) en.facing = -1;
        en.vx = en.facing * 24;
      }
    } else {
      if (bestDist <= sightRange && Math.abs(dy) < 120) {
        en.facing = dx >= 0 ? 1 : -1;
        en.aimAngle = Math.atan2(targetY - (en.y + 10), targetX - ex);

        if (en.state === 'aiming') {
          en.vx = 0;
          en.stateTimer -= dt;
          if (en.stateTimer <= 0) {
            const shots = en.isBoss
              ? en.hp < en.maxHp * 0.5
                ? 3
                : 2
              : en.type === 'mafia-enforcer' || en.type === 'cartel-gunner'
              ? 2
              : 1;
            const spreadStep = 0.09;
            for (let s = 0; s < shots; s++) {
              const offset = (s - (shots - 1) / 2) * spreadStep;
              const ang = en.aimAngle + offset;
              world.projectiles.push({
                id: nextId('eb'),
                ownerFaction: 'syndicate',
                x: ex + en.facing * 10,
                y: en.y + 10,
                prevX: ex,
                prevY: en.y + 10,
                vx: Math.cos(ang) * (en.isBoss ? 320 : 280),
                vy: Math.sin(ang) * (en.isBoss ? 320 : 280),
                damage: en.isBoss ? 17 : en.type === 'cartel-gunner' || en.type === 'mafia-enforcer' ? 14 : 11,
                knockback: 60,
                pierceLeft: 1,
                life: 1.5,
                color: '#fb7185',
              });
            }
            audioEngine.playShoot(en.isBoss ? 'shotgun' : 'revolver');
            spawnParticles(world, ex + en.facing * 10, en.y + 10, 4, '#fda4af', 30, 85, 30, 1.5, true);
            en.state = 'alert';
            en.attackCooldown = en.isBoss ? 1.15 : 1.45;
          }
        } else {
          const idealMin = en.isBoss ? 85 : 95;
          const idealMax = en.isBoss ? 195 : 175;
          if (absDx < idealMin) {
            en.vx = -en.facing * (en.isBoss ? 58 : 48);
          } else if (absDx > idealMax) {
            en.vx = en.facing * (en.isBoss ? 68 : 54);
          } else {
            en.vx = 0;
          }

          if (en.attackCooldown <= 0 && absDx < sightRange) {
            en.state = 'aiming';
            en.stateTimer = en.isBoss ? 0.45 : 0.56;
          }
        }
      } else {
        en.state = 'patrol';
        if (en.x <= en.patrolMinX) en.facing = 1;
        if (en.x >= en.patrolMaxX) en.facing = -1;
        en.vx = en.facing * 32;
      }
    }

    applyEnemyPhysics(world, en, dt);
  }
}

function applyEnemyPhysics(world: GameWorld, en: EnemyEntity, dt: number): void {
  en.vy = Math.min(460, en.vy + GRAVITY * dt);
  en.x += en.vx * dt;
  en.x = Math.max(16, Math.min(world.season.worldWidth - en.w - 16, en.x));

  for (const gate of world.gates) {
    if (!gate.blocksPassage) continue;
    if (rectsOverlap(en.x, en.y, en.w, en.h, gate.x, gate.y, gate.w, gate.h)) {
      if (en.vx > 0) en.x = gate.x - en.w;
      else if (en.vx < 0) en.x = gate.x + gate.w;
    }
  }
  for (const door of world.doors) {
    if (door.isOpen) continue;
    if (rectsOverlap(en.x, en.y, en.w, en.h, door.x, door.y - door.h, door.w, door.h)) {
      if (en.vx > 0) en.x = door.x - en.w;
      else if (en.vx < 0) en.x = door.x + door.w;
    }
  }

  // Keep enemies out of Story Mode Save Room shelters!
  if (world.mode === 'story') {
    for (const sr of world.saveRooms) {
      if (en.x + en.w > sr.x && en.x < sr.x + sr.w) {
        const srMid = sr.x + sr.w / 2;
        const enMid = en.x + en.w / 2;
        if (en.vx > 0 || (en.vx === 0 && enMid < srMid)) {
          en.x = sr.x - en.w - 2;
          en.facing = -1;
        } else {
          en.x = sr.x + sr.w + 2;
          en.facing = 1;
        }
      }
    }
  }

  const prevBottom = en.y + en.h;
  en.y += en.vy * dt;
  const enMidX = en.x + en.w / 2;
  let onStair = false;
  if (en.vy >= -10) {
    const wantsClimb = world.player.y + world.player.h < en.y + en.h - 10;
    for (const st of world.stairs) {
      const minX = Math.min(st.x1, st.x2) - 4;
      const maxX = Math.max(st.x1, st.x2) + 4;
      if (enMidX < minX || enMidX > maxX) continue;
      const span = st.x2 - st.x1;
      const t = Math.abs(span) < 1 ? 0 : Math.max(0, Math.min(1, (enMidX - st.x1) / span));
      const stairY = st.y1 + (st.y2 - st.y1) * t;
      if (
        (prevBottom <= stairY + 10 && en.y + en.h >= stairY - 10) ||
        (wantsClimb && Math.abs(prevBottom - stairY) <= 13)
      ) {
        en.y = stairY - en.h;
        en.vy = 0;
        onStair = true;
        break;
      }
    }
  }

  if (!onStair) {
    if (en.y + en.h >= world.season.groundY) {
      en.y = world.season.groundY - en.h;
      en.vy = 0;
    } else if (en.vy >= 0) {
      let landed = false;
      for (const plat of world.platforms) {
        if (en.x + en.w > plat.x && en.x < plat.x + plat.w) {
          if (prevBottom <= plat.y + 4 && en.y + en.h >= plat.y) {
            en.y = plat.y - en.h;
            en.vy = 0;
            landed = true;
            break;
          }
        }
      }
      // Enemies share the player's 2.5D vertical geometry: they may stand on
      // building roofs instead of falling straight through them.
      if (!landed) {
        for (const b of world.buildings) {
          const roofY = b.y - b.h;
          if (en.x + en.w > b.x + 2 && en.x < b.x + b.w - 2) {
            if (prevBottom <= roofY + 5 && en.y + en.h >= roofY) {
              en.y = roofY - en.h;
              en.vy = 0;
              break;
            }
          }
        }
      }
    }
  }
}

function stepProjectiles(world: GameWorld, dt: number): void {
  const p = world.player;
  const profile = DETECTIVES[p.detectiveId];
  const remaining: typeof world.projectiles = [];

  for (const pr of world.projectiles) {
    pr.prevX = pr.x;
    pr.prevY = pr.y;
    if (pr.isAcid) {
      pr.vy += 220 * dt;
    } else if (pr.gravity) {
      pr.vy += pr.gravity * dt;
    }
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    pr.life -= dt;

    if (pr.life <= 0 || pr.y >= world.season.groundY || pr.x < 0 || pr.x > world.season.worldWidth) {
      if (pr.isAcid && pr.y >= world.season.groundY) {
        world.acidPools.push({ x: pr.x, y: world.season.groundY, radius: 16, life: 3.2, maxLife: 3.2 });
      }
      spawnParticles(world, pr.x, Math.min(pr.y, world.season.groundY), 4, pr.color, 20, 70, 200, 1.5, true);
      continue;
    }

    let consumed = false;

    for (const gate of world.gates) {
      if (gate.blocksPassage && rectsOverlap(pr.x - 2, pr.y - 2, 4, 4, gate.x, gate.y, gate.w, gate.h)) {
        spawnParticles(world, pr.x, pr.y, 4, '#94a3b8', 20, 80, 200, 1.5);
        consumed = true;
        break;
      }
    }
    if (consumed) continue;

    for (const door of world.doors) {
      if (!door.isOpen && rectsOverlap(pr.x - 2, pr.y - 2, 4, 4, door.x, door.y - door.h, door.w, door.h)) {
        spawnParticles(world, pr.x, pr.y, 4, '#78350f', 20, 75, 200, 1.5);
        consumed = true;
        break;
      }
    }
    if (consumed) continue;

    for (const cr of world.crates) {
      if (cr.hp > 0 && rectsOverlap(pr.x - 2, pr.y - 2, 4, 4, cr.x, cr.y, cr.w, cr.h)) {
        cr.hp -= pr.damage * (pr.weaponId === 'shotgun' ? 0.9 : 0.6);
        spawnParticles(world, pr.x, pr.y, 5, '#b45309', 25, 85, 250, 1.5);
        consumed = true;
        break;
      }
    }
    if (consumed) continue;

    for (let i = 0; i < world.barrels.length; i++) {
      const b = world.barrels[i];
      if (!b.exploded && rectsOverlap(pr.x - 2, pr.y - 2, 4, 4, b.x, b.y, b.w, b.h)) {
        b.hp -= pr.damage;
        spawnParticles(world, pr.x, pr.y, 6, '#fb923c', 30, 100, 160, 1.5, true);
        if (b.hp <= 0) {
          triggerBarrelExplosion(world, i);
        }
        consumed = true;
        break;
      }
    }
    if (consumed) continue;

    for (const en of world.enemies) {
      if (en.state === 'dead' || en.faction === pr.ownerFaction) continue;
      if (pr.hitIds?.includes(en.id)) continue;
      if (rectsOverlap(pr.x - 2, pr.y - 2, 4, 4, en.x, en.y, en.w, en.h)) {
        pr.hitIds?.push(en.id);
        const isHeadshot = pr.ownerFaction === 'player' && pr.y <= en.y + en.h * 0.34;
        const dir = pr.vx >= 0 ? 1 : -1;

        // Armor & Riot Shield Ballistics (Magnum AP pierces armor, non-headshot light rounds ricochet!)
        const hitFrontOfRiot = en.type === 'zombie-riot' && dir !== en.facing;
        const hitBruteChest = en.type === 'zombie-brute' && !isHeadshot;
        const isAP = pr.weaponId === 'magnum';
        let dmg = isHeadshot ? Math.round(pr.damage * profile.headshotMult) : pr.damage;

        // Shotgun distance falloff beyond close quarters
        if (pr.weaponId === 'shotgun' && pr.life < 0.36) {
          dmg = Math.max(5, Math.round(dmg * 0.65));
        }

        if ((hitFrontOfRiot || hitBruteChest) && !isHeadshot && !isAP && pr.ownerFaction === 'player') {
          dmg = Math.max(3, Math.round(dmg * 0.42));
          audioEngine.playArmorRicochet();
          spawnParticles(world, pr.x, pr.y, 7, hitFrontOfRiot ? '#38bdf8' : '#fef08a', 45, 135, 220, 1.5, true);
          addFloatingText(
            world,
            en.x + en.w / 2,
            en.y - 4,
            hitFrontOfRiot ? `🛡 سپر! -${dmg}` : `🛡 زره! -${dmg}`,
            hitFrontOfRiot ? '#7dd3fc' : '#94a3b8'
          );
          en.hp -= dmg;
          en.flashTimer = 0.08;
          if (en.hp <= 0) damageEnemy(world, en, 1, dir * pr.knockback, false, pr.ownerFaction);
        } else {
          if (isHeadshot && pr.ownerFaction === 'player') {
            spawnParticles(world, pr.x, pr.y, 6, '#fde047', 40, 110, 180, 1.5, true);
          }
          damageEnemy(world, en, dmg, dir * pr.knockback, isHeadshot, pr.ownerFaction);
        }

        pr.pierceLeft -= 1;
        if (pr.pierceLeft <= 0) {
          consumed = true;
          break;
        }
      }
    }
    if (consumed) continue;

    if (pr.ownerFaction !== 'player') {
      if (rectsOverlap(pr.x - 2, pr.y - 2, 4, 4, p.x, p.y, p.w, p.h)) {
        damagePlayer(world, pr.damage);
        continue;
      }
    }

    remaining.push(pr);
  }

  world.projectiles = remaining;
}

function stepEffects(world: GameWorld, dt: number): void {
  world.casings = world.casings.filter((c) => {
    c.vy += 450 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += 14 * dt;
    if (c.y >= world.season.groundY - 1) {
      c.y = world.season.groundY - 1;
      c.vy = -Math.abs(c.vy) * 0.35;
      c.vx *= 0.6;
    }
    c.life -= dt;
    return c.life > 0;
  });

  world.particles = world.particles.filter((pt) => {
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.y >= world.season.groundY) {
      pt.y = world.season.groundY;
      pt.vx *= 0.5;
      pt.vy = 0;
    }
    pt.life -= dt;
    return pt.life > 0;
  });

  world.soundWaves = world.soundWaves.filter((sw) => {
    sw.radius += 340 * dt;
    sw.alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
    return sw.radius < sw.maxRadius;
  });

  world.floatingTexts = world.floatingTexts.filter((ft) => {
    ft.y += ft.vy * dt;
    ft.life -= dt;
    return ft.life > 0;
  });

  // Update Acid Pools & damage player standing inside acid
  const px = world.player.x + world.player.w / 2;
  const py = world.player.y + world.player.h;
  world.acidPools = world.acidPools.filter((pool) => {
    pool.life -= dt;
    if (Math.abs(px - pool.x) < pool.radius && Math.abs(py - pool.y) < 8 && world.player.invulnTimer <= 0) {
      damagePlayer(world, 7);
    }
    return pool.life > 0;
  });
}

export function getClueHintSummary(world: GameWorld, clueIds: string[]): Array<{ titleFa: string; hintValueFa: string; found: boolean }> {
  return clueIds.map((id) => {
    const clue = world.clues.find((c) => c.id === id);
    if (!clue) return { titleFa: id, hintValueFa: '', found: false };
    return {
      titleFa: clue.titleFa,
      hintValueFa: clue.collected ? clue.hintValueFa : 'هنوز در صحنه بررسی نشده',
      found: clue.collected,
    };
  });
}

export type { ClueNode };
