import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../engine/AudioEngine';
import {
  advanceDialogue,
  createInitialWorld,
  createSaveSnapshot,
  respawnAtCheckpoint,
  solvePuzzleGate,
  startNextWave,
  stepWorld,
  transitionWorldToDistrict,
  trySwitchWeapon,
  useMedkitFromInventory,
  VIEW_H,
  VIEW_W,
} from '../engine/GameSimulation';
import { ParallaxRenderer } from '../engine/ParallaxRenderer';
import { CutsceneId } from '../engine/PixelCutscenes';
import { getDistrictMeta, tr } from '../i18n/translations';
import { DETECTIVES, FUTURE_CASE_HOOK_FA } from '../story/campaignData';
import {
  CampaignProgress,
  DetectiveId,
  GameMode,
  GameSettings,
  GameWorld,
  InputState,
  SaveRoomSnapshot,
  SeasonDefinition,
  SeasonId,
  WeaponId,
} from '../types/game';
import { CutscenePlayer } from './CutscenePlayer';
import { DialogueOverlay } from './DialogueOverlay';
import { HUD } from './HUD';
import { InventoryModal } from './InventoryModal';
import { PuzzleModal } from './PuzzleModal';
import { SaveRoomModal } from './SaveRoomModal';
import { ShopModal } from './ShopModal';

interface GameCanvasProps {
  mode: GameMode;
  season: SeasonDefinition;
  detectiveId: DetectiveId;
  settings: GameSettings;
  carryOver?: Partial<CampaignProgress>;
  loadedSave?: SaveRoomSnapshot | null;
  districtCarry?: { prevWorld: GameWorld; spawnX: number } | null;
  playOutbreakBeforeIntro?: boolean;
  onOutbreakSeen?: () => void;
  hasNextSeason: boolean;
  onSeasonCompleted: (world: GameWorld) => void;
  onSaveRoomSnapshot: (snap: SaveRoomSnapshot) => void;
  onDistrictTransition: (prevWorld: GameWorld, targetSeasonId: SeasonId, spawnX: number) => void;
  onWaveProgress?: (waveNumber: number) => void;
  onNextSeason: (prevWorld: GameWorld) => void;
  onOpenBoard: () => void;
  onOpenWorldMap: () => void;
  onOpenPause: () => void;
  onOpenInventory?: () => void;
  onCloseInventory?: () => void;
  onToggleInventory?: () => void;
  inventoryOpen?: boolean;
  onSyncWorld?: (w: GameWorld) => void;
  onOpenMusicMenu: () => void;
  onBackToMainMenu: () => void;
  pausedByModal: boolean;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  mode,
  season,
  detectiveId,
  settings,
  carryOver,
  loadedSave,
  districtCarry,
  playOutbreakBeforeIntro = false,
  onOutbreakSeen,
  hasNextSeason,
  onSeasonCompleted,
  onSaveRoomSnapshot,
  onDistrictTransition,
  onWaveProgress,
  onNextSeason,
  onOpenBoard,
  onOpenWorldMap,
  onOpenPause,
  onOpenInventory = () => undefined,
  onCloseInventory = () => undefined,
  onToggleInventory = () => undefined,
  inventoryOpen = false,
  onSyncWorld,
  onOpenMusicMenu,
  onBackToMainMenu,
  pausedByModal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<ParallaxRenderer | null>(null);

  const buildWorldForRun = (): GameWorld => {
    if (districtCarry && mode === 'story') {
      return transitionWorldToDistrict(
        districtCarry.prevWorld,
        season,
        districtCarry.spawnX,
        loadedSave ?? undefined
      );
    }
    return createInitialWorld(season, detectiveId, {
      mode,
      carryOver,
      savedSnapshot: loadedSave ?? undefined,
    });
  };

  const worldRef = useRef<GameWorld>(buildWorldForRun());
  const completedReportedRef = useRef(false);
  const bestWaveSentRef = useRef(1);
  const westTransitionSentRef = useRef(false);

  const [cutsceneQueue, setCutsceneQueue] = useState<CutsceneId[]>(() => {
    if (mode === 'waves' || loadedSave || districtCarry) return [];
    return playOutbreakBeforeIntro && season.id === 'season1'
      ? ['outbreak-prologue', 'season1-intro']
      : [`${season.id}-intro` as CutsceneId];
  });
  const [outroPlayed, setOutroPlayed] = useState(false);
  const [, setHudTick] = useState(0);
  const [touchDevice] = useState(() =>
    typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)
  );

  const activeCutscene = cutsceneQueue[0] ?? null;
  const lang = settings.language;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  const inputRef = useRef<InputState>({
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
  });

  const mouseScreenRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const nextWorld = districtCarry && mode === 'story'
      ? transitionWorldToDistrict(
          districtCarry.prevWorld,
          season,
          districtCarry.spawnX,
          loadedSave ?? undefined
        )
      : createInitialWorld(season, detectiveId, {
          mode,
          carryOver,
          savedSnapshot: loadedSave ?? undefined,
        });

    worldRef.current = nextWorld;
    completedReportedRef.current = nextWorld.levelCompleted;
    westTransitionSentRef.current = false;
    bestWaveSentRef.current = 1;
    setOutroPlayed(false);
    setCutsceneQueue(() => {
      if (mode === 'waves' || loadedSave || districtCarry) return [];
      return playOutbreakBeforeIntro && season.id === 'season1'
        ? ['outbreak-prologue', 'season1-intro']
        : [`${season.id}-intro` as CutsceneId];
    });
    audioEngine.setStageContext(mode === 'waves' ? 'waves' : season.id);
    audioEngine.setInSaveRoom(Boolean(loadedSave));
    setHudTick((t) => t + 1);
    return () => {
      audioEngine.setInSaveRoom(false);
    };
  }, [carryOver, detectiveId, districtCarry, loadedSave, mode, playOutbreakBeforeIntro, season]);

  const handleCutsceneFinish = () => {
    if (activeCutscene === 'outbreak-prologue' && onOutbreakSeen) {
      onOutbreakSeen();
    }
    if (activeCutscene === 'season4-outro' || activeCutscene === 'season5-outro') {
      setOutroPlayed(true);
    }
    setCutsceneQueue((q) => q.slice(1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        if (!activeCutscene && !pausedByModal) {
          onToggleInventory();
        }
        return;
      }

      if (e.code === 'KeyI' && !activeCutscene && !pausedByModal) {
        e.preventDefault();
        onToggleInventory();
        return;
      }

      if (e.code === 'KeyM' && !activeCutscene && !pausedByModal && mode === 'story') {
        e.preventDefault();
        onSyncWorld?.(worldRef.current);
        onOpenWorldMap();
        return;
      }

      if (inventoryOpen) {
        if (e.key === 'Escape') {
          onCloseInventory();
        }
        return;
      }

      if (activeCutscene || pausedByModal) return;

      const w = worldRef.current;
      if (w.activePuzzleGateId || w.activeShopId || w.activeSaveRoomId) {
        if (e.key === 'Escape') {
          w.activePuzzleGateId = null;
          w.activeShopId = null;
          w.activeSaveRoomId = null;
          setHudTick((t) => t + 1);
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        onSyncWorld?.(worldRef.current);
        onOpenPause();
        return;
      }

      if (w.activeDialogue) {
        if (e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          advanceDialogue(w);
          setHudTick((t) => t + 1);
        }
        return;
      }

      if (e.code === 'KeyB' && w.mode === 'waves' && w.waveState?.phase === 'intermission' && w.shops[0]) {
        w.activeShopId = w.shops[0].id;
        setHudTick((t) => t + 1);
        return;
      }

      const inp = inputRef.current;
      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          inp.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          inp.right = true;
          break;
        case 'KeyW':
        case 'ArrowUp':
        case 'Space':
          e.preventDefault();
          inp.up = true;
          inp.jumpPressed = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          e.preventDefault();
          inp.down = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          inp.rollPressed = true;
          break;
        case 'KeyJ':
          inp.shootHeld = true;
          inp.shootPressed = true;
          break;
        case 'KeyK':
        case 'KeyV':
          inp.meleePressed = true;
          break;
        case 'KeyR':
          inp.reloadPressed = true;
          break;
        case 'KeyE':
          inp.interactPressed = true;
          break;
        case 'KeyF':
          inp.flashlightPressed = true;
          break;
        case 'KeyH':
          if (useMedkitFromInventory(w)) {
            setHudTick((t) => t + 1);
          }
          break;
        case 'Digit1':
          inp.weaponSwitch = 'revolver';
          break;
        case 'Digit2':
          inp.weaponSwitch = 'silenced';
          break;
        case 'Digit3':
          inp.weaponSwitch = 'magnum';
          break;
        case 'Digit4':
          inp.weaponSwitch = 'smg';
          break;
        case 'Digit5':
          inp.weaponSwitch = 'shotgun';
          break;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const inp = inputRef.current;
      switch (e.code) {
        case 'KeyA':
        case 'ArrowLeft':
          inp.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          inp.right = false;
          break;
        case 'KeyW':
        case 'ArrowUp':
        case 'Space':
          inp.up = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          inp.down = false;
          break;
        case 'KeyJ':
          inp.shootHeld = false;
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    activeCutscene,
    inventoryOpen,
    mode,
    onCloseInventory,
    onOpenPause,
    onOpenWorldMap,
    onSyncWorld,
    onToggleInventory,
    pausedByModal,
  ]);

  useEffect(() => {
    if (!rendererRef.current) {
      rendererRef.current = new ParallaxRenderer();
    }
    let animId = 0;
    let lastTime = performance.now();
    let hudAccumulator = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const world = worldRef.current;
      const inp = inputRef.current;

      if (!activeCutscene && !pausedByModal && !inventoryOpen) {
        if (inp.usingMouseAim && mouseScreenRef.current) {
          inp.mouseWorldX = mouseScreenRef.current.x + world.cameraX;
          inp.mouseWorldY = mouseScreenRef.current.y + world.cameraY;
        }

        stepWorld(world, inp, dt);
        audioEngine.setInSaveRoom(world.inSaveRoom);

        inp.jumpPressed = false;
        inp.shootPressed = false;
        inp.meleePressed = false;
        inp.rollPressed = false;
        inp.reloadPressed = false;
        inp.interactPressed = false;
        inp.flashlightPressed = false;
        inp.weaponSwitch = null;

        if (world.westTransitionRequested && !westTransitionSentRef.current && world.season.westLink) {
          westTransitionSentRef.current = true;
          world.westTransitionRequested = false;
          onDistrictTransition(world, world.season.westLink.targetSeasonId, world.season.westLink.spawnX);
        }

        if (world.waveState && onWaveProgress && world.waveState.waveNumber > bestWaveSentRef.current) {
          bestWaveSentRef.current = world.waveState.waveNumber;
          onWaveProgress(world.waveState.waveNumber);
        }

        if (world.levelCompleted && !completedReportedRef.current) {
          completedReportedRef.current = true;
          onSeasonCompleted(world);
          if (world.season.id === 'season4') {
            setCutsceneQueue(['season4-outro']);
          } else if (world.season.id === 'season5') {
            setCutsceneQueue(['season5-outro']);
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas && rendererRef.current) {
        rendererRef.current.render(
          canvas,
          world,
          mouseScreenRef.current,
          inp.usingMouseAim,
          dt,
          {
            rainQuality: settings.rainQuality,
            lightingQuality: settings.lightingQuality,
            screenShake: settings.screenShake,
          }
        );
      }

      hudAccumulator += dt;
      if (hudAccumulator >= 0.08) {
        hudAccumulator = 0;
        setHudTick((t) => (t + 1) % 100000);
      }

      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [
    activeCutscene,
    inventoryOpen,
    onDistrictTransition,
    onSeasonCompleted,
    onWaveProgress,
    pausedByModal,
    settings.lightingQuality,
    settings.rainQuality,
    settings.screenShake,
  ]);

  const updateMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    const sy = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    mouseScreenRef.current = { x: sx, y: sy };
    inputRef.current.usingMouseAim = true;
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    updateMousePos(e);
    if (activeCutscene || pausedByModal) return;
    const w = worldRef.current;
    if (w.activeDialogue || w.activePuzzleGateId || w.activeShopId || w.activeSaveRoomId || w.gameOver || w.levelCompleted) return;
    if (e.button === 0) {
      inputRef.current.shootHeld = true;
      inputRef.current.shootPressed = true;
    } else if (e.button === 2) {
      inputRef.current.meleePressed = true;
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button === 0) {
      inputRef.current.shootHeld = false;
    }
  };

  const handleCheckpointContinue = () => {
    if (respawnAtCheckpoint(worldRef.current)) {
      setHudTick((t) => t + 1);
    }
  };

  const handleRetry = () => {
    worldRef.current = createInitialWorld(season, detectiveId, { mode, carryOver });
    completedReportedRef.current = false;
    westTransitionSentRef.current = false;
    bestWaveSentRef.current = 1;
    setOutroPlayed(false);
    setHudTick((t) => t + 1);
  };

  const world = worldRef.current;
  const detective = DETECTIVES[detectiveId];
  const activeGate = world.activePuzzleGateId
    ? world.gates.find((g) => g.id === world.activePuzzleGateId) ?? null
    : null;
  const activeShop = world.activeShopId
    ? world.shops.find((s) => s.id === world.activeShopId) ?? null
    : null;
  const activeSaveRoom = world.activeSaveRoomId
    ? world.saveRooms.find((s) => s.id === world.activeSaveRoomId) ?? null
    : null;

  const hasOutro = mode === 'story' && (season.id === 'season4' || season.id === 'season5');
  const showVictoryModal = world.levelCompleted && !activeCutscene && (!hasOutro || outroPlayed);
  const showTouchControls =
    settings.touchControls === 'on' || (settings.touchControls === 'auto' && touchDevice);

  return (
    <div className="game-stage">
      <div className="viewport-frame">
        <canvas
          ref={canvasRef}
          width={VIEW_W * 4}
          height={VIEW_H * 4}
          className="pixel-canvas"
          onMouseMove={updateMousePos}
          onMouseDown={handleCanvasMouseDown}
          onMouseUp={handleCanvasMouseUp}
          onMouseLeave={() => {
            inputRef.current.shootHeld = false;
          }}
          onContextMenu={(e) => e.preventDefault()}
        />

        {!activeCutscene && (
          <HUD
            world={world}
            settings={settings}
            onSelectWeapon={(w: WeaponId) => {
              trySwitchWeapon(world.player, w);
              setHudTick((t) => t + 1);
            }}
            onToggleFlashlight={() => {
              world.player.flashlightOn = !world.player.flashlightOn;
              setHudTick((t) => t + 1);
            }}
            onUseMedkit={() => {
              if (useMedkitFromInventory(world)) setHudTick((t) => t + 1);
            }}
            onOpenInventory={onOpenInventory}
            onOpenWorldMap={() => {
              onSyncWorld?.(world);
              onOpenWorldMap();
            }}
            onOpenPause={() => {
              onSyncWorld?.(world);
              onOpenPause();
            }}
            onOpenMusicMenu={onOpenMusicMenu}
            onOpenWaveShop={() => {
              if (world.shops[0]) {
                world.activeShopId = world.shops[0].id;
                setHudTick((t) => t + 1);
              }
            }}
            onStartNextWave={() => {
              startNextWave(world);
              setHudTick((t) => t + 1);
            }}
          />
        )}

        {showTouchControls && !activeCutscene && !pausedByModal && (
          <div className="touch-pad-overlay">
            <div className="touch-left">
              <button
                type="button"
                className="touch-btn"
                onTouchStart={() => { inputRef.current.left = true; }}
                onTouchEnd={() => { inputRef.current.left = false; }}
              >
                ◀
              </button>
              <button
                type="button"
                className="touch-btn"
                onTouchStart={() => { inputRef.current.right = true; }}
                onTouchEnd={() => { inputRef.current.right = false; }}
              >
                ▶
              </button>
            </div>
            <div className="touch-right">
              <button
                type="button"
                className="touch-btn"
                onTouchStart={() => { inputRef.current.jumpPressed = true; }}
              >
                ⬆
              </button>
              <button
                type="button"
                className="touch-btn fire"
                onTouchStart={() => {
                  inputRef.current.shootHeld = true;
                  inputRef.current.shootPressed = true;
                }}
                onTouchEnd={() => { inputRef.current.shootHeld = false; }}
              >
                🔫
              </button>
              <button
                type="button"
                className="touch-btn"
                onTouchStart={() => { inputRef.current.interactPressed = true; }}
              >
                E
              </button>
            </div>
          </div>
        )}

        {!activeCutscene && world.activeDialogue && !world.activePuzzleGateId && !activeShop && !activeSaveRoom && (
          <DialogueOverlay
            lines={world.activeDialogue}
            lang={lang}
            onAdvance={() => {
              advanceDialogue(world);
              setHudTick((t) => t + 1);
            }}
          />
        )}

        {activeGate && (
          <PuzzleModal
            world={world}
            gate={activeGate}
            onSolve={(gid) => {
              solvePuzzleGate(world, gid);
              setHudTick((t) => t + 1);
            }}
            onClose={() => {
              world.activePuzzleGateId = null;
              setHudTick((t) => t + 1);
            }}
          />
        )}

        {activeShop && (
          <ShopModal
            world={world}
            shop={activeShop}
            lang={lang}
            onRefresh={() => setHudTick((t) => t + 1)}
            onClose={() => {
              world.activeShopId = null;
              setHudTick((t) => t + 1);
            }}
          />
        )}

        {inventoryOpen && (
          <InventoryModal
            world={world}
            lang={lang}
            onRefresh={() => setHudTick((t) => t + 1)}
            onClose={onCloseInventory}
          />
        )}

        {activeSaveRoom && (
          <SaveRoomModal
            world={world}
            saveRoom={activeSaveRoom}
            lang={lang}
            onSaveGame={() => {
              const snap = createSaveSnapshot(world, activeSaveRoom.id);
              onSaveRoomSnapshot(snap);
            }}
            onRefresh={() => setHudTick((t) => t + 1)}
            onClose={() => {
              world.activeSaveRoomId = null;
              setHudTick((t) => t + 1);
            }}
          />
        )}

        {activeCutscene && !pausedByModal && (
          <CutscenePlayer
            cutsceneId={activeCutscene}
            onFinish={handleCutsceneFinish}
            finishLabelFa={
              activeCutscene === 'outbreak-prologue'
                ? 'ادامه به فصل ۱'
                : activeCutscene === 'season4-outro' || activeCutscene === 'season5-outro'
                ? 'پایان پرونده'
                : 'شروع مأموریت'
            }
          />
        )}

        {world.gameOver && (
          <div className="noir-modal-backdrop" dir={dir}>
            <div className="noir-modal end-modal fail">
              <span className="badge-crimson">
                {mode === 'waves'
                  ? lang === 'fa' ? 'پایان مقاومت در آرنا' : 'Arena Fallen'
                  : lang === 'fa' ? 'پرونده ناتمام ماند' : 'Operation Failed'}
              </span>
              <h2>
                {lang === 'fa'
                  ? `کارآگاه ${detective.nameFa} سقوط کرد`
                  : `Detective ${detective.nameFa} Down`}
              </h2>
              {mode === 'waves' && world.waveState ? (
                <div className="end-stats-row">
                  <span>⚔️ {tr(lang, 'wave')}: <strong>{world.waveState.waveNumber}</strong></span>
                  <span>🏆 {tr(lang, 'score')}: <strong dir="ltr">{world.waveState.waveScore}</strong></span>
                  <span>🧟 {world.player.killsZombies}</span>
                  <span>🔫 {world.player.killsSyndicate}</span>
                </div>
              ) : (
                <p>
                  {lang === 'fa'
                    ? 'تاریکی امشب برنده شد… اما می‌توانی از آخرین چک‌پوینت یا اتاق امن دوباره تلاش کنی.'
                    : 'The darkness prevailed tonight — reload at your last checkpoint or restart the district.'}
                </p>
              )}
              <div className="briefing-actions">
                {mode === 'story' && world.activeCheckpoint && (
                  <button className="btn-primary btn-cure" onClick={handleCheckpointContinue}>
                    ✓ {world.activeCheckpoint.labelFa}
                  </button>
                )}
                <button className="btn-primary" onClick={handleRetry}>
                  {tr(lang, 'restartDistrict')}
                </button>
                {mode === 'story' && (
                  <button className="btn-ghost" onClick={onOpenBoard}>
                    {tr(lang, 'caseBoard')}
                  </button>
                )}
                <button className="btn-ghost" onClick={onBackToMainMenu}>
                  🏠 {tr(lang, 'mainMenu')}
                </button>
              </div>
            </div>
          </div>
        )}

        {showVictoryModal && (
          <div className="noir-modal-backdrop" dir={dir}>
            <div className="noir-modal end-modal victory">
              <span className={season.id === 'season4' || season.id === 'season5' ? 'badge-cyan' : 'badge-green'}>
                {tr(lang, 'completed')} ✓
              </span>
              <h2>{getDistrictMeta(season.id, lang).title}</h2>
              <div className="briefing-lines">
                {season.epilogueFa.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
              <div className="end-stats-row">
                <span>🧟 {world.player.killsZombies}</span>
                <span>🔫 {world.player.killsSyndicate}</span>
                <span>🎯 {world.player.headshots}</span>
                <span>💵 <strong dir="ltr">${world.player.cash}</strong></span>
              </div>
              {season.id === 'season5' && (
                <div className="future-hook-banner">{FUTURE_CASE_HOOK_FA}</div>
              )}
              <div className="briefing-actions">
                {hasNextSeason && season.eastLink ? (
                  <button className="btn-primary" onClick={() => onNextSeason(world)}>
                    {lang === 'fa'
                      ? `عبور به ${season.eastLink.labelFa} ◀`
                      : `Enter ${season.eastLink.labelEn} ▶`}
                  </button>
                ) : (
                  <button className="btn-primary" onClick={onOpenBoard}>
                    {tr(lang, 'caseBoard')}
                  </button>
                )}
                <button className="btn-ghost" onClick={handleRetry}>
                  {tr(lang, 'restartDistrict')}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
