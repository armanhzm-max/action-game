import React, { useEffect } from 'react';
import { tr } from '../i18n/translations';
import { Language } from '../types/game';

interface PauseModalProps {
  lang: Language;
  onResume: () => void;
  onOpenWorldMap: () => void;
  onOpenInventory: () => void;
  onOpenSettings: () => void;
  onOpenMusic: () => void;
  onOpenAchievements: () => void;
  onBackToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  lang,
  onResume,
  onOpenWorldMap,
  onOpenInventory,
  onOpenSettings,
  onOpenMusic,
  onOpenAchievements,
  onBackToMenu,
}) => {
  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onResume();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onResume]);

  return (
    <div className="noir-modal-backdrop menu-modal-backdrop" dir={dir} onClick={onResume}>
      <div className="noir-modal pause-modal menu-surface" role="dialog" aria-modal="true" aria-labelledby="pause-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header pause-header">
          <div>
            <span className="badge-amber">⏸ {tr(lang, 'pausedBadge')}</span>
            <h2 id="pause-title">{tr(lang, 'pauseTitle')}</h2>
            <p className="menu-modal-kicker">{lang === 'fa' ? 'باران هنوز می‌بارد. پرونده منتظر توست.' : 'The rain keeps falling. Your case is waiting.'}</p>
          </div>
          <button className="btn-ghost menu-close" type="button" onClick={onResume} aria-label={lang === 'fa' ? 'ادامهٔ بازی' : 'Resume game'}>✕</button>
        </div>

        <div className="pause-status-strip"><span className="pause-status-light" />{lang === 'fa' ? 'بازی متوقف شده' : 'GAME PAUSED'}<span className="pause-status-hint">ESC {lang === 'fa' ? 'برای ادامه' : 'TO RESUME'}</span></div>
        <div className="pause-menu-stack">
          <button className="btn-primary mm-btn-hero full-w pause-resume-btn" type="button" onClick={onResume}>
            <span className="pause-action-icon">▶</span><span>{tr(lang, 'resumeGame')}</span><kbd>ESC</kbd>
          </button>
          <button className="btn-ghost full-w pause-action-btn" type="button" onClick={onOpenWorldMap}><span className="pause-action-icon">⌖</span><span>{tr(lang, 'worldMapBtn')}</span><kbd>M</kbd></button>
          <button className="btn-ghost full-w pause-action-btn" type="button" onClick={onOpenInventory}><span className="pause-action-icon">▤</span><span>{tr(lang, 'inventoryBtn')}</span><kbd>TAB</kbd></button>
          <button className="btn-ghost full-w pause-action-btn" type="button" onClick={onOpenAchievements}><span className="pause-action-icon">◇</span><span>{tr(lang, 'achievementsBtn')}</span><span className="pause-action-arrow">›</span></button>
          <button className="btn-ghost full-w pause-action-btn" type="button" onClick={onOpenSettings}><span className="pause-action-icon">⚙</span><span>{tr(lang, 'settingsBtn')}</span><span className="pause-action-arrow">›</span></button>
          <button className="btn-ghost full-w pause-action-btn" type="button" onClick={onOpenMusic}><span className="pause-action-icon">♫</span><span>{tr(lang, 'musicMenuBtn')}</span><span className="pause-action-arrow">›</span></button>
          <button className="btn-ghost pause-exit-btn full-w pause-action-btn" type="button" onClick={onBackToMenu}><span className="pause-action-icon">↩</span><span>{tr(lang, 'backToMenu')}</span><span className="pause-action-arrow">›</span></button>
        </div>
      </div>
    </div>
  );
};
