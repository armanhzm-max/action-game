import React from 'react';
import { tr } from '../i18n/translations';
import { Language } from '../types/game';

interface PauseModalProps {
  lang: Language;
  onResume: () => void;
  onOpenWorldMap: () => void;
  onOpenInventory: () => void;
  onOpenBoard?: () => void;
  onOpenSettings: () => void;
  onOpenMusic: () => void;
  onOpenAchievements: () => void;
  onBackToMenu: () => void;
  worldMapDisabled?: boolean;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  lang,
  onResume,
  onOpenWorldMap,
  onOpenInventory,
  onOpenBoard = () => undefined,
  onOpenSettings,
  onOpenMusic,
  onOpenAchievements,
  onBackToMenu,
  worldMapDisabled = false,
}) => {
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  return (
    <div className="noir-modal-backdrop" dir={dir} onClick={onResume}>
      <div className="noir-modal pause-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-amber">⏸ {tr(lang, 'pausedBadge')}</span>
            <h2>{tr(lang, 'pauseTitle')}</h2>
          </div>
          <button className="btn-ghost" onClick={onResume}>
            ✕
          </button>
        </div>

        <div className="pause-menu-stack">
          <button className="btn-primary mm-btn-hero full-w" onClick={onResume}>
            ▶ {tr(lang, 'resumeGame')}
          </button>
          <button
            className="btn-ghost full-w"
            onClick={onOpenWorldMap}
            disabled={worldMapDisabled}
            title={worldMapDisabled ? tr(lang, 'worldMapWaveLocked') : undefined}
          >
            🗺 {tr(lang, 'worldMapBtn')} [M]
          </button>
          <button className="btn-ghost full-w" onClick={onOpenInventory}>
            🎒 {tr(lang, 'inventoryBtn')} [Tab]
          </button>
          <button className="btn-ghost full-w" onClick={onOpenBoard}>
            📋 {tr(lang, 'caseBoard')}
          </button>
          <button className="btn-ghost full-w" onClick={onOpenAchievements}>
            🏆 {tr(lang, 'achievementsBtn')}
          </button>
          <button className="btn-ghost full-w" onClick={onOpenSettings}>
            ⚙ {tr(lang, 'settingsBtn')}
          </button>
          <button className="btn-ghost full-w" onClick={onOpenMusic}>
            🎵 {tr(lang, 'musicMenuBtn')}
          </button>
          <button className="btn-ghost pause-exit-btn full-w" onClick={onBackToMenu}>
            🚪 {tr(lang, 'backToMenu')}
          </button>
        </div>
      </div>
    </div>
  );
};
