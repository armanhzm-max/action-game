export type SeasonId = 'season1' | 'season2' | 'season3' | 'season4' | 'season5';

export type Language = 'fa' | 'en';

export interface GameSettings {
  language: Language;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  muted: boolean;
  rainQuality: 'high' | 'medium' | 'off';
  lightingQuality: 'high' | 'low';
  resolutionScale: 'auto' | '720p' | '1080p';
  screenShake: boolean;
  highContrastHud: boolean;
  touchControls: 'auto' | 'on' | 'off';
  showMiniMap: boolean;
}

export type GameMode = 'story' | 'waves';

export type BiomeKind = 'rainy-alley' | 'dark-metro' | 'iron-docks' | 'elysee-tower' | 'toxic-harbor';

export type DetectiveId = 'cole' | 'dante' | 'marlowe';

export type WeaponId = 'revolver' | 'silenced' | 'magnum' | 'smg' | 'shotgun';

export type ArmorTier = 0 | 1 | 2 | 3;

export type EnemyType =
  | 'zombie-shambler'
  | 'zombie-stalker'
  | 'zombie-spitter'
  | 'zombie-brute'
  | 'zombie-riot'
  | 'zombie-bloater'
  | 'crimson-mutant'
  | 'gang-thug'
  | 'mafia-guard'
  | 'mafia-enforcer'
  | 'cartel-gunner'
  | 'boss-vern'
  | 'boss-crane'
  | 'boss-rico'
  | 'boss-marcus'
  | 'boss-salazar';

export type Faction = 'player' | 'zombie' | 'syndicate';

export type PuzzleKind =
  | 's1-cipher'
  | 's2-circuit'
  | 's3-radio'
  | 's4-cure'
  | 's5-harbor';

export type PortraitId =
  | 'cole'
  | 'dante'
  | 'marlowe'
  | 'courier'
  | 'elena'
  | 'vern'
  | 'crane'
  | 'rico'
  | 'marcus'
  | 'salazar'
  | 'radio';

export interface DetectiveProfile {
  id: DetectiveId;
  nameFa: string;
  codenameFa: string;
  titleFa: string;
  bioFa: string;
  perkSummaryFa: string;
  starterWeapon: WeaponId;
  maxHp: number;
  maxStamina: number;
  speedMult: number;
  headshotMult: number;
  meleeDamage: number;
  noiseMult: number;
  coatColor: string;
  accentColor: string;
}

export interface ArmorTierDef {
  tier: ArmorTier;
  nameFa: string;
  descriptionFa: string;
  cost: number;
  bonusHp: number;
  damageReduction: number;
  speedBonus: number;
  meleeBonus: number;
  coatColor: string;
  trimColor: string;
  badgeColor: string;
}

export interface WeaponStats {
  id: WeaponId;
  nameFa: string;
  shortNameFa: string;
  caliberCode: string;
  caliberNameFa: string;
  magSize: number;
  damage: number;
  pellets: number;
  spreadRad: number;
  fireCooldown: number;
  reloadTime: number;
  noiseRadius: number;
  projectileSpeed: number;
  gravityScale: number;
  recoilKick: number;
  bloomPerShot: number;
  knockback: number;
  pierce: number;
  color: string;
  autoFire?: boolean;
  shopPrice: number;
  ammoPackAmount: number;
  ammoPackPrice: number;
}

export interface Platform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  oneWay?: boolean;
  style?: 'brick' | 'metal' | 'concrete' | 'marble';
  supportKind?: 'scaffold' | 'balcony' | 'container' | 'catwalk' | 'interior-floor';
}

export interface StaircaseDef {
  id: string;
  x1: number; // bottom start X
  y1: number; // bottom Y (e.g. groundY 228)
  x2: number; // top end X (can be > x1 or < x1)
  y2: number; // top Y (e.g. 184)
  style: 'wood' | 'steel' | 'concrete' | 'marble';
}

export type BuildingKind =
  | 'hotel-lobby'
  | 'police-garage'
  | 'metro-station'
  | 'clinic-wing'
  | 'dock-office'
  | 'foundry-bay'
  | 'tower-suite'
  | 'harbor-cabin'
  | 'warehouse-arena';

export interface BuildingShellDef {
  id: string;
  kind: BuildingKind;
  x: number;
  y: number; // bottom ground Y
  w: number;
  h: number;
  signText?: string;
  titleFa?: string;
  titleEn?: string;
  hasSecondFloor?: boolean;
  furnishings?: Array<'bookshelf' | 'sofa-window' | 'lockers' | 'sink' | 'training-dummy' | 'workbench' | 'bio-desk' | 'crates'>;
}

export interface DoorDef {
  id: string;
  buildingId: string;
  x: number;
  y: number; // bottom ground Y
  w: number;
  h: number;
  side: 'left' | 'right';
  isOpen: boolean;
  locked?: boolean;
  labelFa: string;
  labelEn: string;
}

export interface SearchableContainer {
  id: string;
  buildingId?: string;
  x: number;
  y: number; // bottom ground/floor Y
  w: number;
  h: number;
  kind: 'locker' | 'cabinet' | 'medbox' | 'supply-crate';
  searched: boolean;
  rewardCash?: number;
  rewardAmmoKind?: PickupItem['kind'];
  rewardAmmoAmount?: number;
  rewardMedkit?: number;
  labelFa: string;
  labelEn: string;
}

export interface DistrictLinkDef {
  targetSeasonId: SeasonId;
  spawnX: number;
  labelFa: string;
  labelEn: string;
  routeNameFa: string;
  routeNameEn: string;
}

export interface CoverCrate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  destructible?: boolean;
}

export interface StreetPropDef {
  id: string;
  kind: 'burned-car' | 'police-car' | 'dumpster' | 'vending' | 'tank-pod';
  x: number;
  y: number; // ground/foot y
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  labelFa: string;
  reached: boolean;
}

export type ShopVendorKind =
  | 'alley-broker'
  | 'metro-tech'
  | 'dock-smuggler'
  | 'tower-dealer'
  | 'harbor-gunsmith'
  | 'arena-quartermaster';

export type SaveRoomKeeperId =
  | 'curtis'
  | 'omar'
  | 'nadia'
  | 'helena'
  | 'chen'
  | 'tomas'
  | 'martha'
  | 'doc-reza'
  | 'sarge'
  | 'skipper'
  | 'armorer';

export interface ShopStationDef {
  id: string;
  x: number;
  y: number;
  vendorNameFa: string;
  titleFa: string;
  stockWeapons: WeaponId[];
  vendorKind?: ShopVendorKind;
}

export interface SaveRoomDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  typewriterX: number;
  labelFa: string;
  restUsed: boolean;
  hostBuildingTitleFa?: string;
  cornerSide?: 'left' | 'right';
  keeperId?: SaveRoomKeeperId;
  keeperNameFa?: string;
  keeperRoleFa?: string;
  keeperGreetingFa?: string;
}

export interface ExplosiveBarrel {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  exploded: boolean;
}

export interface PickupItem {
  id: string;
  x: number;
  y: number;
  kind:
    | 'ammo-revolver'
    | 'ammo-silenced'
    | 'ammo-magnum'
    | 'ammo-smg'
    | 'ammo-shotgun'
    | 'medkit'
    | 'cash-stash'
    | 'unlock-silenced'
    | 'unlock-magnum'
    | 'unlock-smg'
    | 'unlock-shotgun';
  amount: number;
  collected: boolean;
  bobOffset: number;
}

export interface ClueNode {
  id: string;
  x: number;
  y: number;
  titleFa: string;
  summaryFa: string;
  hintValueFa: string;
  category: 'evidence' | 'lore' | 'cure';
  collected: boolean;
}

export interface PuzzleGate {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  puzzleKind: PuzzleKind;
  titleFa: string;
  requiredClueIds: string[];
  solved: boolean;
  blocksPassage: boolean;
}

export interface LightSourceDef {
  x: number;
  y: number;
  radius: number;
  color: string;
  intensity: number;
  flicker?: boolean;
  kind: 'streetlamp' | 'neon' | 'alarm' | 'bio' | 'fire';
  labelText?: string;
}

export interface DialogueLine {
  speakerFa: string;
  roleFa: string;
  portrait: PortraitId;
  textFa: string;
}

export interface TriggerZone {
  id: string;
  x: number;
  w: number;
  triggered: boolean;
  dialogue?: DialogueLine[];
  spawnWave?: Array<{
    type: EnemyType;
    x: number;
    y: number;
    patrolMinX?: number;
    patrolMaxX?: number;
  }>;
  objectiveUpdateFa?: string;
}

export interface EnemyEntity {
  id: string;
  type: EnemyType;
  faction: Faction;
  nameFa: string;
  isBoss: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  state: 'idle' | 'patrol' | 'alert' | 'aiming' | 'attack' | 'stagger' | 'dead';
  stateTimer: number;
  attackCooldown: number;
  aimAngle: number;
  alertTargetX: number | null;
  patrolMinX: number;
  patrolMaxX: number;
  animTime: number;
  flashTimer: number;
  deathTimer: number;
  dropsAmmo?: PickupItem['kind'];
  dropsAmount?: number;
  bossPhase?: number;
  spawnIndex?: number;
}

export interface Projectile {
  id: string;
  ownerFaction: Faction;
  weaponId?: WeaponId;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  damage: number;
  knockback: number;
  pierceLeft: number;
  life: number;
  color: string;
  gravity?: number;
  baseSpeed?: number;
  isAcid?: boolean;
  hitIds?: string[];
}

export interface AcidPool {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
}

export interface ShellCasing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  life: number;
  color: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  additive?: boolean;
}

export interface SoundWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface PlayerState {
  detectiveId: DetectiveId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  normalH: number;
  crouchH: number;
  facing: 1 | -1;
  aimAngle: number;
  grounded: boolean;
  crouching: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  armorTier: ArmorTier;
  staminaLevel: number;
  cash: number;
  medkits: number;
  recoilBloom: number;
  rollTimer: number;
  rollCooldown: number;
  invulnTimer: number;
  meleeTimer: number;
  meleeCooldown: number;
  fireCooldown: number;
  reloadTimer: number;
  flashlightOn: boolean;
  activeWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  magAmmo: Record<WeaponId, number>;
  reserveAmmo: Record<WeaponId, number>;
  animTime: number;
  hitFlashTimer: number;
  muzzleFlashTimer: number;
  noiseLevel: number;
  killsZombies: number;
  killsSyndicate: number;
  headshots: number;
}

export interface SeasonDefinition {
  id: SeasonId;
  seasonNumber: number;
  caseCode: string;
  titleFa: string;
  subtitleFa: string;
  locationFa: string;
  biome: BiomeKind;
  worldWidth: number;
  groundY: number;
  ambientDarkness: number;
  rainIntensity: number;
  fogColor: string;
  skyTopColor: string;
  skyBottomColor: string;
  accentColor: string;
  briefingFa: string[];
  epilogueFa: string[];
  initialObjectiveFa: string;
  startAmmo: Record<WeaponId, number>;
  startWeapons: WeaponId[];
  platforms: Platform[];
  stairs?: StaircaseDef[];
  buildings?: BuildingShellDef[];
  doors?: DoorDef[];
  containers?: SearchableContainer[];
  crates: CoverCrate[];
  props: StreetPropDef[];
  checkpoints: Array<{ id: string; x: number; y: number; labelFa: string }>;
  shops: ShopStationDef[];
  saveRooms: Array<Omit<SaveRoomDef, 'restUsed'>>;
  barrels: ExplosiveBarrel[];
  pickups: PickupItem[];
  clues: ClueNode[];
  gates: PuzzleGate[];
  lights: LightSourceDef[];
  enemies: Array<{
    type: EnemyType;
    x: number;
    y: number;
    patrolMinX?: number;
    patrolMaxX?: number;
    dropsAmmo?: PickupItem['kind'];
    dropsAmount?: number;
  }>;
  triggers: TriggerZone[];
  introDialogue: DialogueLine[];
  bossId?: EnemyType;
  westExit?: number;
  westLink?: DistrictLinkDef;
  eastLink?: DistrictLinkDef;
  exitX: number;
}

export interface WaveState {
  waveNumber: number;
  phase: 'combat' | 'intermission';
  enemiesTotal: number;
  enemiesRemaining: number;
  pendingSpawns: Array<{ type: EnemyType; x: number; delay: number }>;
  spawnTimer: number;
  waveScore: number;
}

export interface SaveRoomSnapshot {
  seasonId: SeasonId;
  detectiveId: DetectiveId;
  saveRoomId: string;
  saveRoomLabelFa: string;
  savedAtIso: string;
  playerX: number;
  playerY: number;
  hp: number;
  cash: number;
  medkits?: number;
  armorTier: ArmorTier;
  staminaLevel: number;
  activeWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  weaponLevels: Record<WeaponId, number>;
  magAmmo: Record<WeaponId, number>;
  reserveAmmo: Record<WeaponId, number>;
  collectedClueIds: string[];
  solvedGateIds: string[];
  collectedPickupIds: string[];
  searchedContainerIds?: string[];
  openDoorIds?: string[];
  deadEnemyIndices: number[];
  bossDefeated: boolean;
}

export interface AchievementDef {
  id: string;
  titleFa: string;
  titleEn: string;
  descFa: string;
  descEn: string;
  icon: string;
  current: number;
  target: number;
  unlocked: boolean;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface GameWorld {
  mode: GameMode;
  season: SeasonDefinition;
  player: PlayerState;
  enemies: EnemyEntity[];
  platforms: Platform[];
  stairs: StaircaseDef[];
  buildings: BuildingShellDef[];
  doors: DoorDef[];
  containers: SearchableContainer[];
  crates: CoverCrate[];
  props: StreetPropDef[];
  checkpoints: CheckpointDef[];
  activeCheckpoint: { x: number; y: number; labelFa: string } | null;
  shops: ShopStationDef[];
  saveRooms: SaveRoomDef[];
  inSaveRoom: boolean;
  activeBuildingId: string | null;
  activeShopId: string | null;
  activeSaveRoomId: string | null;
  waveState: WaveState | null;
  barrels: ExplosiveBarrel[];
  pickups: PickupItem[];
  clues: ClueNode[];
  gates: PuzzleGate[];
  lights: LightSourceDef[];
  triggers: TriggerZone[];
  projectiles: Projectile[];
  acidPools: AcidPool[];
  casings: ShellCasing[];
  particles: Particle[];
  soundWaves: SoundWave[];
  floatingTexts: FloatingText[];
  cameraX: number;
  cameraY: number;
  shakeTimer: number;
  shakeIntensity: number;
  lightningAlpha: number;
  nextLightningTimer: number;
  time: number;
  currentObjectiveFa: string;
  activeDialogue: DialogueLine[] | null;
  activePuzzleGateId: string | null;
  bossDefeated: boolean;
  levelCompleted: boolean;
  westTransitionRequested: boolean;
  gameOver: boolean;
  promptHintFa: string | null;
  nearbyInteractable:
    | { kind: 'clue'; id: string; labelFa: string; labelEn?: string }
    | { kind: 'gate'; id: string; labelFa: string; labelEn?: string }
    | { kind: 'shop'; id: string; labelFa: string; labelEn?: string }
    | { kind: 'saveroom'; id: string; labelFa: string; labelEn?: string }
    | { kind: 'door'; id: string; labelFa: string; labelEn?: string }
    | { kind: 'container'; id: string; labelFa: string; labelEn?: string }
    | { kind: 'west-exit'; labelFa: string; labelEn?: string }
    | { kind: 'exit'; labelFa: string; labelEn?: string }
    | null;
}

export interface CampaignProgress {
  selectedDetective: DetectiveId | null;
  unlockedSeasons: SeasonId[];
  completedSeasons: SeasonId[];
  collectedClues: string[];
  totalZombiesKilled: number;
  totalSyndicateKilled: number;
  totalHeadshots: number;
  freeExploreUnlocked: boolean;
  cureEndingAchieved: boolean;
  seenOutbreakPrologue?: boolean;
  // Persistent campaign gear/upgrades earned across story seasons
  storyCash: number;
  storyArmorTier: ArmorTier;
  storyStaminaLevel: number;
  storyUnlockedWeapons: WeaponId[];
  storyWeaponLevels: Record<WeaponId, number>;
  bestWaveReached: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  shootHeld: boolean;
  shootPressed: boolean;
  meleePressed: boolean;
  rollPressed: boolean;
  reloadPressed: boolean;
  interactPressed: boolean;
  flashlightPressed: boolean;
  weaponSwitch: WeaponId | null;
  mouseWorldX: number | null;
  mouseWorldY: number | null;
  usingMouseAim: boolean;
}
