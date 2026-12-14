import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AchievementsModal } from './components/AchievementsModal';
import { CaseBoardModal } from './components/CaseBoardModal';
import { CreditsModal } from './components/CreditsModal';
import { CutscenePlayer } from './components/CutscenePlayer';
import { DetectiveSelectModal } from './components/DetectiveSelectModal';
import { GameCanvas } from './components/GameCanvas';
import { MainMenu } from './components/MainMenu';
import { MusicMenuModal } from './components/MusicMenuModal';
import { PauseModal } from './components/PauseModal';
import { SettingsModal } from './components/SettingsModal';
import { WorldMapModal } from './components/WorldMapModal';
import { audioEngine } from './engine/AudioEngine';
import { createSaveSnapshot } from './engine/GameSimulation';
import { CutsceneId } from './engine/PixelCutscenes';
import { SEASONS, WAVE_ARENA_SEASON } from './levels/seasons';
import {
  CampaignProgress,
  DetectiveId,
  GameMode,
  GameSettings,
  GameWorld,
  SaveRoomSnapshot,
  SeasonId,
} from './types/game';

const STORAGE_KEY = 'leaden_night_progress_v2';
const SAVEROOM_KEY = 'leaden_night_saveroom_v1';
const SETTINGS_KEY = 'leaden_night_settings_v1';
const SEASON_ORDER: SeasonId[] = ['season1', 'season2', 'season3', 'season4', 'season5'];

const DEFAULT_PROGRESS: CampaignProgress = {
  selectedDetective: null,
  unlockedSeasons: ['season1'],
  completedSeasons: [],
  collectedClues: [],
  totalZombiesKilled: 0,
  totalSyndicateKilled: 0,
  totalHeadshots: 0,
  freeExploreUnlocked: false,
  cureEndingAchieved: false,
  seenOutbreakPrologue: false,
  storyCash: 40,
  storyArmorTier: 0,
  storyStaminaLevel: 0,
  storyUnlockedWeapons: [],
  storyWeaponLevels: { revolver: 1, silenced: 1, magnum: 1, smg: 1, shotgun: 1 },
  bestWaveReached: 1,
};

const DEFAULT_SETTINGS: GameSettings = {
  language: 'fa',
  musicVolume: 0.72,
  sfxVolume: 0.85,
  muted: false,
  rainQuality: 'high',
  lightingQuality: 'high',
  resolutionScale: 'auto',
  screenShake: true,
  highContrastHud: false,
  touchControls: 'auto',
  showMiniMap: true,
};

function loadProgress(): CampaignProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      unlockedSeasons: parsed.unlockedSeasons?.length ? parsed.unlockedSeasons : ['season1'],
      storyWeaponLevels: {
        ...DEFAULT_PROGRESS.storyWeaponLevels,
        ...(parsed.storyWeaponLevels ?? {}),
      },
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function loadSaveSnapshot(): SaveRoomSnapshot | null {
  try {
    const raw = localStorage.getItem(SAVEROOM_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SaveRoomSnapshot;
  } catch {
    return null;
  }
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<GameSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

type AppScreen = 'mainmenu' | 'detective-select' | 'playing';

export const App: React.FC = () => {
  const [progress, setProgress] = useState<CampaignProgress>(loadProgress);
  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [saveSnapshot, setSaveSnapshot] = useState<SaveRoomSnapshot | null>(loadSaveSnapshot);
  const [loadedSaveForRun, setLoadedSaveForRun] = useState<SaveRoomSnapshot | null>(null);
  const [districtSnapshots, setDistrictSnapshots] = useState<Partial<Record<SeasonId, SaveRoomSnapshot>>>({});
  const [districtCarry, setDistrictCarry] = useState<{ prevWorld: GameWorld; spawnX: number } | null>(null);

  const [screen, setScreen] = useState<AppScreen>('mainmenu');
  const [gameMode, setGameMode] = useState<GameMode>('story');
  const [pendingModeAfterSelect, setPendingModeAfterSelect] = useState<GameMode>('story');
  const [activeSeasonId, setActiveSeasonId] = useState<SeasonId | null>(null);

  const [boardOpen, setBoardOpen] = useState(false);
  const [worldMapOpen, setWorldMapOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [musicMenuOpen, setMusicMenuOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [previewCutscene, setPreviewCutscene] = useState<CutsceneId | null>(null);

  const latestWorldRef = useRef<GameWorld | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
    audioEngine.setMusicVolume(settings.musicVolume);
    audioEngine.setSfxVolume(settings.sfxVolume);
    audioEngine.setMuted(settings.muted);
    document.documentElement.dir = settings.language === 'fa' ? 'rtl' : 'ltr';
    document.documentElement.lang = settings.language;
  }, [settings]);

  useEffect(() => {
    if (screen !== 'playing') {
      audioEngine.setStageContext('menu');
    } else if (gameMode === 'waves') {
      audioEngine.setStageContext('waves');
    } else if (activeSeasonId) {
      audioEngine.setStageContext(activeSeasonId);
    }
  }, [screen, gameMode, activeSeasonId]);

  const updateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const openInventory = useCallback(() => setInventoryOpen(true), []);
  const closeInventory = useCallback(() => setInventoryOpen(false), []);
  const toggleInventory = useCallback(() => setInventoryOpen((open) => !open), []);

  const getRecommendedSeason = (): SeasonId => {
    const nextUnfinished = SEASON_ORDER.find(
      (sid) =>
        (progress.freeExploreUnlocked || progress.unlockedSeasons.includes(sid)) &&
        !progress.completedSeasons.includes(sid)
    );
    if (nextUnfinished) return nextUnfinished;
    const lastUnlocked = [...SEASON_ORDER]
      .reverse()
      .find((sid) => progress.unlockedSeasons.includes(sid));
    return lastUnlocked ?? 'season1';
  };

  const handleConfirmDetective = (id: DetectiveId) => {
    setProgress((prev) => ({ ...prev, selectedDetective: id }));
    setLoadedSaveForRun(null);
    setDistrictCarry(null);
    setGameMode(pendingModeAfterSelect);
    setActiveSeasonId('season1');
    setBoardOpen(false);
    setScreen('playing');
  };

  const handleResetStoryline = () => {
    setProgress(DEFAULT_PROGRESS);
    setSaveSnapshot(null);
    setLoadedSaveForRun(null);
    setDistrictSnapshots({});
    setDistrictCarry(null);
    setInventoryOpen(false);
    latestWorldRef.current = null;
    try {
      localStorage.removeItem(SAVEROOM_KEY);
    } catch {
      // ignore
    }
    setActiveSeasonId(null);
    setBoardOpen(false);
    setWorldMapOpen(false);
    setPauseOpen(false);
    setPreviewCutscene(null);
    setPendingModeAfterSelect('story');
    setScreen('detective-select');
  };

  const handleSelectSeason = (id: SeasonId) => {
    setLoadedSaveForRun(districtSnapshots[id] ?? null);
    setDistrictCarry(null);
    setGameMode('story');
    setActiveSeasonId(id);
    setBoardOpen(false);
    setWorldMapOpen(false);
    setPauseOpen(false);
    setPreviewCutscene(null);
    setScreen('playing');
  };

  const handleStartWaves = () => {
    if (!progress.selectedDetective) {
      setPendingModeAfterSelect('waves');
      setScreen('detective-select');
      return;
    }
    setLoadedSaveForRun(null);
    setDistrictCarry(null);
    setInventoryOpen(false);
    latestWorldRef.current = null;
    setGameMode('waves');
    setActiveSeasonId('season3');
    setBoardOpen(false);
    setWorldMapOpen(false);
    setPauseOpen(false);
    setPreviewCutscene(null);
    setScreen('playing');
  };

  const handleLoadSaveRoom = () => {
    if (!saveSnapshot) return;
    setLoadedSaveForRun(saveSnapshot);
    setDistrictCarry(null);
    setGameMode('story');
    setActiveSeasonId(saveSnapshot.seasonId);
    setBoardOpen(false);
    setScreen('playing');
  };

  const handleSaveRoomSnapshot = useCallback((snap: SaveRoomSnapshot) => {
    setSaveSnapshot(snap);
    setDistrictSnapshots((prev) => ({ ...prev, [snap.seasonId]: snap }));
    try {
      localStorage.setItem(SAVEROOM_KEY, JSON.stringify(snap));
    } catch {
      // ignore
    }
    setProgress((prev) => ({
      ...prev,
      storyCash: snap.cash,
      storyArmorTier: snap.armorTier,
      storyStaminaLevel: snap.staminaLevel,
      storyUnlockedWeapons: [...snap.unlockedWeapons],
      storyWeaponLevels: { ...snap.weaponLevels },
    }));
  }, []);

  const handleDistrictTransition = useCallback(
    (prevWorld: GameWorld, targetSeasonId: SeasonId, spawnX: number) => {
      latestWorldRef.current = prevWorld;
      const snapshot = createSaveSnapshot(prevWorld, prevWorld.saveRooms[0]?.id ?? 'travel');
      setDistrictSnapshots((prev) => ({ ...prev, [prevWorld.season.id]: snapshot }));
      setLoadedSaveForRun(districtSnapshots[targetSeasonId] ?? null);
      setDistrictCarry({ prevWorld, spawnX });
      setProgress((prev) => ({
        ...prev,
        unlockedSeasons: Array.from(new Set([...prev.unlockedSeasons, targetSeasonId])),
        storyCash: prevWorld.player.cash,
        storyArmorTier: Math.max(prev.storyArmorTier, prevWorld.player.armorTier) as CampaignProgress['storyArmorTier'],
        storyStaminaLevel: Math.max(prev.storyStaminaLevel, prevWorld.player.staminaLevel),
        storyUnlockedWeapons: Array.from(new Set([...prev.storyUnlockedWeapons, ...prevWorld.player.unlockedWeapons])),
        storyWeaponLevels: { ...prevWorld.player.weaponLevels },
      }));
      setWorldMapOpen(false);
      setPauseOpen(false);
      setGameMode('story');
      setActiveSeasonId(targetSeasonId);
      setScreen('playing');
    },
    [districtSnapshots]
  );

  const handleWorldMapFastTravel = useCallback(
    (targetSeasonId: SeasonId) => {
      if (screen === 'playing') {
        // Wave Survival is an isolated arena; never let its shared season id
        // leak the player into the story campaign mid-run.
        if (gameMode === 'waves') return;
        if (latestWorldRef.current) {
          handleDistrictTransition(latestWorldRef.current, targetSeasonId, 88);
          return;
        }
      }
      if (!progress.selectedDetective) {
        setPendingModeAfterSelect('story');
        setWorldMapOpen(false);
        setScreen('detective-select');
        return;
      }
      handleSelectSeason(targetSeasonId);
    },
    [gameMode, handleDistrictTransition, progress.selectedDetective, screen]
  );

  const handleWaveProgress = useCallback((waveNum: number) => {
    setProgress((prev) =>
      waveNum > prev.bestWaveReached ? { ...prev, bestWaveReached: waveNum } : prev
    );
  }, []);

  const handleBackToMainMenu = () => {
    setBoardOpen(false);
    setWorldMapOpen(false);
    setPauseOpen(false);
    setInventoryOpen(false);
    setPreviewCutscene(null);
    latestWorldRef.current = null;
    setScreen('mainmenu');
  };

  const handleOutbreakSeen = useCallback(() => {
    setProgress((prev) => (prev.seenOutbreakPrologue ? prev : { ...prev, seenOutbreakPrologue: true }));
  }, []);

  const handleSeasonCompleted = useCallback((world: GameWorld) => {
    latestWorldRef.current = world;
    if (world.mode !== 'story') return;
    const sid = world.season.id;
    const idx = SEASON_ORDER.indexOf(sid);
    const nextSid = idx >= 0 && idx + 1 < SEASON_ORDER.length ? SEASON_ORDER[idx + 1] : null;
    const foundClues = world.clues.filter((c) => c.collected).map((c) => c.id);

    setProgress((prev) => {
      const unlocked = new Set(prev.unlockedSeasons);
      if (nextSid) unlocked.add(nextSid);
      const completed = new Set(prev.completedSeasons);
      completed.add(sid);
      const clues = new Set([...prev.collectedClues, ...foundClues]);
      const earnedWeapons = new Set([...prev.storyUnlockedWeapons, ...world.player.unlockedWeapons]);
      return {
        ...prev,
        unlockedSeasons: Array.from(unlocked),
        completedSeasons: Array.from(completed),
        collectedClues: Array.from(clues),
        totalZombiesKilled: prev.totalZombiesKilled + world.player.killsZombies,
        totalSyndicateKilled: prev.totalSyndicateKilled + world.player.killsSyndicate,
        totalHeadshots: prev.totalHeadshots + world.player.headshots,
        cureEndingAchieved: prev.cureEndingAchieved || sid === 'season4' || sid === 'season5',
        storyCash: world.player.cash,
        storyArmorTier: Math.max(prev.storyArmorTier, world.player.armorTier) as CampaignProgress['storyArmorTier'],
        storyStaminaLevel: Math.max(prev.storyStaminaLevel, world.player.staminaLevel),
        storyUnlockedWeapons: Array.from(earnedWeapons),
        storyWeaponLevels: { ...world.player.weaponLevels },
      };
    });
  }, []);

  const recommendedSeasonId = getRecommendedSeason();
  const currentIdx = activeSeasonId ? SEASON_ORDER.indexOf(activeSeasonId) : -1;
  const nextSeasonId =
    currentIdx >= 0 && currentIdx + 1 < SEASON_ORDER.length ? SEASON_ORDER[currentIdx + 1] : null;

  const anyModalBlockingGame =
    boardOpen ||
    worldMapOpen ||
    pauseOpen ||
    settingsOpen ||
    achievementsOpen ||
    creditsOpen ||
    musicMenuOpen ||
    Boolean(previewCutscene);

  return (
    <div className="app-shell">
      {screen === 'mainmenu' && (
        <MainMenu
          lang={settings.language}
          progress={progress}
          savedRun={saveSnapshot}
          onToggleLanguage={() =>
            updateSettings({ language: settings.language === 'fa' ? 'en' : 'fa' })
          }
          onContinueStory={() => {
            if (!progress.selectedDetective) {
              setPendingModeAfterSelect('story');
              setScreen('detective-select');
            } else {
              handleSelectSeason(recommendedSeasonId);
            }
          }}
          onResumeSavedRun={handleLoadSaveRoom}
          onStartNewStory={handleResetStoryline}
          onStartWaveMode={handleStartWaves}
          onOpenCaseBoard={() => setBoardOpen(true)}
          onOpenWorldMap={() => setWorldMapOpen(true)}
          onOpenAchievements={() => setAchievementsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenMusicMenu={() => setMusicMenuOpen(true)}
          onOpenCredits={() => setCreditsOpen(true)}
        />
      )}

      {screen === 'detective-select' && (
        <DetectiveSelectModal
          lang={settings.language}
          initialDetective={progress.selectedDetective}
          onConfirm={handleConfirmDetective}
          onCancel={() => setScreen('mainmenu')}
        />
      )}

      {screen === 'playing' && progress.selectedDetective && (
        <GameCanvas
          mode={gameMode}
          season={gameMode === 'waves' ? WAVE_ARENA_SEASON : SEASONS[activeSeasonId ?? 'season1']}
          detectiveId={progress.selectedDetective}
          settings={settings}
          carryOver={progress}
          loadedSave={loadedSaveForRun}
          districtCarry={districtCarry}
          playOutbreakBeforeIntro={!progress.seenOutbreakPrologue}
          onOutbreakSeen={handleOutbreakSeen}
          hasNextSeason={gameMode === 'story' && Boolean(nextSeasonId)}
          onSeasonCompleted={(w) => {
            latestWorldRef.current = w;
            handleSeasonCompleted(w);
          }}
          onSaveRoomSnapshot={handleSaveRoomSnapshot}
          onDistrictTransition={handleDistrictTransition}
          onWaveProgress={handleWaveProgress}
          onNextSeason={(prevW) => {
            if (nextSeasonId) {
              handleDistrictTransition(prevW, nextSeasonId, 88);
            }
          }}
          onOpenBoard={() => setBoardOpen(true)}
          onOpenWorldMap={() => setWorldMapOpen(true)}
          onOpenPause={() => setPauseOpen(true)}
          onOpenInventory={openInventory}
          onCloseInventory={closeInventory}
          onToggleInventory={toggleInventory}
          inventoryOpen={inventoryOpen}
          onSyncWorld={(w) => {
            latestWorldRef.current = w;
          }}
          onOpenMusicMenu={() => setMusicMenuOpen(true)}
          onBackToMainMenu={handleBackToMainMenu}
          pausedByModal={anyModalBlockingGame}
        />
      )}

      {pauseOpen && (
        <PauseModal
          lang={settings.language}
          onResume={() => setPauseOpen(false)}
          onOpenWorldMap={() => {
            setPauseOpen(false);
            setWorldMapOpen(true);
          }}
          worldMapDisabled={gameMode === 'waves'}
          onOpenInventory={() => {
            setPauseOpen(false);
            setInventoryOpen(true);
          }}
          onOpenBoard={() => {
            setPauseOpen(false);
            setBoardOpen(true);
          }}
          onOpenSettings={() => {
            setPauseOpen(false);
            setSettingsOpen(true);
          }}
          onOpenMusic={() => {
            setPauseOpen(false);
            setMusicMenuOpen(true);
          }}
          onOpenAchievements={() => {
            setPauseOpen(false);
            setAchievementsOpen(true);
          }}
          onBackToMenu={handleBackToMainMenu}
        />
      )}

      {worldMapOpen && (
        <WorldMapModal
          lang={settings.language}
          world={screen === 'playing' ? latestWorldRef.current : null}
          progress={progress}
          currentSeasonId={activeSeasonId ?? recommendedSeasonId}
          onTravelToDistrict={handleWorldMapFastTravel}
          onClose={() => setWorldMapOpen(false)}
        />
      )}

      {boardOpen && !previewCutscene && !musicMenuOpen && (
        <CaseBoardModal
          progress={progress}
          activeSeasonId={activeSeasonId}
          lang={settings.language}
          onSelectSeason={handleSelectSeason}
          onPlayCutscene={(cid) => {
            if (cid === 'outbreak-prologue') handleOutbreakSeen();
            setPreviewCutscene(cid);
          }}
          onToggleFreeExplore={() =>
            setProgress((prev) => ({ ...prev, freeExploreUnlocked: !prev.freeExploreUnlocked }))
          }
          onResetStoryline={handleResetStoryline}
          onOpenMusicMenu={() => setMusicMenuOpen(true)}
          onBackToMainMenu={handleBackToMainMenu}
          onClose={() => setBoardOpen(false)}
          isMainMenu={false}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {achievementsOpen && (
        <AchievementsModal
          lang={settings.language}
          progress={progress}
          onClose={() => setAchievementsOpen(false)}
        />
      )}

      {creditsOpen && (
        <CreditsModal lang={settings.language} onClose={() => setCreditsOpen(false)} />
      )}

      {musicMenuOpen && <MusicMenuModal lang={settings.language} onClose={() => setMusicMenuOpen(false)} />}

      {previewCutscene && (
        <CutscenePlayer
          cutsceneId={previewCutscene}
          onFinish={() => setPreviewCutscene(null)}
          finishLabelFa={settings.language === 'fa' ? 'بازگشت' : 'Back'}
        />
      )}
    </div>
  );
};

export default App;
