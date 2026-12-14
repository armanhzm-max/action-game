import React, { useEffect, useRef, useState } from 'react';
import { audioEngine, MUSIC_TRACKS } from '../engine/AudioEngine';
import { drawMainMenuScene, MAIN_MENU_SCENES } from '../engine/MainMenuScenes';
import { DETECTIVE_EN, getDistrictMeta, tr } from '../i18n/translations';
import { DETECTIVES } from '../story/campaignData';
import { CampaignProgress, Language, SaveRoomSnapshot } from '../types/game';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { SaveLoadModal } from './SaveLoadModal';

let lastPickedMenuScene = -1;
export function pickNextMenuSceneIndex(current?: number, total = MAIN_MENU_SCENES.length): number {
  if (total <= 1) return 0;
  const base = typeof current === 'number' ? current : lastPickedMenuScene;
  const next = ((base + 1) % total + total) % total;
  lastPickedMenuScene = next;
  return next;
}

interface MainMenuProps {
  lang: Language;
  progress: CampaignProgress;
  savedRun: SaveRoomSnapshot | null;
  onToggleLanguage: () => void;
  onContinueStory: () => void;
  onResumeSavedRun: () => void;
  onStartNewStory: () => void;
  onStartWaveMode: () => void;
  onOpenCaseBoard: () => void;
  onOpenWorldMap: () => void;
  onOpenAchievements: () => void;
  onOpenSettings: () => void;
  onOpenMusicMenu: () => void;
  onOpenCredits: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  lang,
  progress,
  savedRun,
  onToggleLanguage,
  onContinueStory,
  onResumeSavedRun,
  onStartNewStory,
  onStartWaveMode,
  onOpenCaseBoard,
  onOpenWorldMap,
  onOpenAchievements,
  onOpenSettings,
  onOpenMusicMenu,
  onOpenCredits,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [confirmReset, setConfirmReset] = useState(false);
  const [saveLoadOpen, setSaveLoadOpen] = useState(false);
  const [, setAudioTick] = useState(0);

  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  useEffect(() => {
    const unsub = audioEngine.subscribe(() => setAudioTick((t) => t + 1));
    return unsub;
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % MAIN_MENU_SCENES.length);
    }, 9500);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const t = (now - start) / 1000;
      drawMainMenuScene(ctx, sceneIdx, t, canvas.width, canvas.height);
      animId = requestAnimationFrame(frame);
    };

    animId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animId);
  }, [sceneIdx]);

  const scene = MAIN_MENU_SCENES[sceneIdx];
  const hasActiveDet = Boolean(progress.selectedDetective);
  const det = progress.selectedDetective ? DETECTIVES[progress.selectedDetective] : null;
  const detEn = progress.selectedDetective ? DETECTIVE_EN[progress.selectedDetective] : null;
  const musicOn = audioEngine.isMusicEnabled() && !audioEngine.isMuted();
  const trackMeta = MUSIC_TRACKS.find((t) => t.id === audioEngine.getCurrentTrack()) ?? MUSIC_TRACKS[0];

  const hasSavedOrOngoing = Boolean(savedRun || hasActiveDet);

  return (
    <div className="mainmenu-root" dir={dir} onPointerDown={() => audioEngine.unlockAndPlay()}>
      <canvas ref={canvasRef} width={480} height={270} className="mainmenu-bg-canvas" />
      <div className={`mainmenu-vignette ${dir}`} />

      <div className="mainmenu-shell">
        {/* Top slim utility bar */}
        <header className="mm-topbar-clean">
          <div className="mm-top-cluster">
            <span className="mm-scene-pill">
              <span className="mm-live-dot" /> {scene.titleFa}
            </span>
            <div className="mm-scene-dots">
              {MAIN_MENU_SCENES.map((sc, idx) => (
                <button
                  key={sc.id}
                  type="button"
                  className={`mm-dot ${idx === sceneIdx ? 'active' : ''}`}
                  onClick={() => setSceneIdx(idx)}
                  aria-label={sc.titleFa}
                />
              ))}
            </div>
          </div>

          <div className="mm-top-cluster">
            <button
              type="button"
              className="mm-pill-btn"
              onClick={onToggleLanguage}
              title={tr(lang, 'langLabel')}
            >
              🌐 {lang === 'fa' ? 'EN / فارسی' : 'FA / EN'}
            </button>
            <button
              type="button"
              className="mm-pill-btn"
              onClick={() => {
                audioEngine.unlockAndPlay();
                audioEngine.toggleMute();
              }}
            >
              {musicOn ? '🔊' : '🔇'} {trackMeta.titleFa.split('—')[0]}
            </button>
          </div>
        </header>

        {/* Left / Right Vertical Noir Menu Rail (leaving right/left rainy street scene wide open!) */}
        <div className="mm-vertical-layout">
          <aside className="mm-rail">
            <div className="mm-brand-block">
              <div className="mm-brand-eyebrow">RAVENPORT NOIR • CASE FILES</div>
              <h1 className="mm-title-hero">{tr(lang, 'gameTitle')}</h1>
              <div className="mm-subtitle-hero">{tr(lang, 'gameSubtitle')}</div>
            </div>

            {/* Active Detective Studio Preview Chip */}
            {det ? (
              <div className="mm-det-card" style={{ borderColor: det.accentColor }}>
                <div className="mm-det-canvas-box" style={{ borderColor: det.accentColor }}>
                  <CharacterPreviewCanvas detectiveId={det.id} width={66} height={74} />
                </div>
                <div className="mm-det-info">
                  <span className="mm-det-role" style={{ color: det.accentColor }}>
                    {lang === 'fa' ? det.titleFa : detEn?.title}
                  </span>
                  <strong>{lang === 'fa' ? det.nameFa : detEn?.name}</strong>
                  <div className="mm-det-stats">
                    <span>📂 {progress.completedSeasons.length}/5</span>
                    <span>🔍 {progress.collectedClues.length}/12</span>
                    <span>⚔️ W{progress.bestWaveReached || 0}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mm-newgame-banner">
                🕵 {lang === 'fa' ? 'یک کارآگاه انتخاب کن و وارد باران شو.' : 'Select a detective and step into the rain.'}
              </div>
            )}

            {/* Vertical Menu Action Stack */}
            <nav className="mm-menu-stack" aria-label={tr(lang, 'mainMenu')}>
              <button
                type="button"
                className={`mm-item-btn mm-save-load-entry ${savedRun ? 'hero-green' : ''}`}
                onClick={() => setSaveLoadOpen(true)}
              >
                <span className="mm-item-copy">
                  <span className="mm-action-icon" aria-hidden="true">▣</span>
                  <span>{lang === 'fa' ? 'مدیریت ذخیره‌ها' : 'Save / Load Game'}</span>
                </span>
                <small>{savedRun ? getDistrictMeta(savedRun.seasonId, lang).shortName : (lang === 'fa' ? 'جایگاه امن' : 'Safe room slot')}</small>
              </button>

              {hasSavedOrOngoing && (
                <button
                  type="button"
                  className="mm-item-btn hero-amber"
                  onClick={onContinueStory}
                >
                  <span>▶ {tr(lang, 'continueGame')}</span>
                  <small>{tr(lang, 'storyCampaign')}</small>
                </button>
              )}

              {!confirmReset ? (
                <button
                  type="button"
                  className={`mm-item-btn ${!hasSavedOrOngoing ? 'hero-amber' : ''}`}
                  onClick={() => (hasActiveDet ? setConfirmReset(true) : onStartNewStory())}
                >
                  <span>✚ {tr(lang, 'newGame')}</span>
                  <small>{tr(lang, 'characterSelect')}</small>
                </button>
              ) : (
                <div className="mm-confirm-box">
                  <span>{tr(lang, 'confirmNewStory')}</span>
                  <div className="mm-confirm-btns">
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        setConfirmReset(false);
                        onStartNewStory();
                      }}
                    >
                      {tr(lang, 'yesNewLine')}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => setConfirmReset(false)}
                    >
                      {tr(lang, 'cancel')}
                    </button>
                  </div>
                </div>
              )}

              <button type="button" className="mm-item-btn hero-crimson" onClick={onStartWaveMode}>
                <span>⚔️ {tr(lang, 'waveSurvival')}</span>
                <small>{progress.bestWaveReached > 0 ? `Max W${progress.bestWaveReached}` : 'Arcade'}</small>
              </button>

              <div className="mm-divider" />

              <div className="mm-mini-grid">
                <button type="button" className="mm-item-btn compact" onClick={onOpenWorldMap}>
                  <span>🗺 {tr(lang, 'worldMap')}</span>
                </button>
                <button type="button" className="mm-item-btn compact" onClick={onOpenCaseBoard}>
                  <span>🗂 {tr(lang, 'caseBoard')}</span>
                </button>
                <button type="button" className="mm-item-btn compact" onClick={onOpenAchievements}>
                  <span>🏆 {tr(lang, 'achievements')}</span>
                </button>
                <button type="button" className="mm-item-btn compact" onClick={onOpenSettings}>
                  <span>⚙ {tr(lang, 'settings')}</span>
                </button>
                <button type="button" className="mm-item-btn compact" onClick={onOpenMusicMenu}>
                  <span>🎵 {tr(lang, 'musicPlayer')}</span>
                </button>
                <button type="button" className="mm-item-btn compact" onClick={onOpenCredits}>
                  <span>ℹ {tr(lang, 'credits')}</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* Open Cinematic Showcase Space on opposite side */}
          <div className="mm-scene-caption">
            <div className="mm-caption-box">
              <strong>{scene.titleFa}</strong>
              <p>{scene.subtitleFa}</p>
            </div>
          </div>
        </div>
      </div>
      {saveLoadOpen && (
        <SaveLoadModal
          savedRun={savedRun}
          lang={lang}
          onLoad={() => {
            setSaveLoadOpen(false);
            onResumeSavedRun();
          }}
          onClose={() => setSaveLoadOpen(false)}
        />
      )}
    </div>
  );
};
