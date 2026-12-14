import React from 'react';
import { audioEngine } from '../engine/AudioEngine';
import { tr } from '../i18n/translations';
import { GameSettings } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onUpdate, onClose }) => {
  const lang = settings.language;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  return (
    <div className="noir-modal-backdrop" dir={dir} onClick={onClose}>
      <div className="noir-modal settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-cyan">⚙ {tr(lang, 'settingsBadge')}</span>
            <h2>{tr(lang, 'settingsTitle')}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>
            {tr(lang, 'close')} ✕
          </button>
        </div>

        <div className="settings-grid">
          {/* Language */}
          <div className="setting-card">
            <div className="sc-label">🌐 {tr(lang, 'languageLabel')}</div>
            <div className="lang-toggle-pair">
              <button
                className={`tab-btn ${lang === 'fa' ? 'active' : ''}`}
                onClick={() => onUpdate({ language: 'fa' })}
              >
                فارسی (RTL)
              </button>
              <button
                className={`tab-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => onUpdate({ language: 'en' })}
              >
                English (LTR)
              </button>
            </div>
          </div>

          {/* Audio Controls */}
          <div className="setting-card">
            <div className="sc-label">🔊 {tr(lang, 'audioSettings')}</div>
            <div className="setting-slider-row">
              <span>🎵 {tr(lang, 'musicVolume')}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.musicVolume * 100)}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  audioEngine.unlockAndPlay();
                  audioEngine.setMusicVolume(v);
                  onUpdate({ musicVolume: v });
                }}
              />
              <b dir="ltr">{Math.round(settings.musicVolume * 100)}%</b>
            </div>
            <div className="setting-slider-row">
              <span>🔫 {tr(lang, 'sfxVolume')}</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(settings.sfxVolume * 100)}
                onChange={(e) => {
                  const v = Number(e.target.value) / 100;
                  audioEngine.setSfxVolume(v);
                  onUpdate({ sfxVolume: v });
                }}
              />
              <b dir="ltr">{Math.round(settings.sfxVolume * 100)}%</b>
            </div>
            <button
              className={`btn-ghost full-w ${settings.muted ? 'btn-active-cyan' : ''}`}
              onClick={() => {
                const nextMute = !settings.muted;
                audioEngine.setMuted(nextMute);
                onUpdate({ muted: nextMute });
              }}
            >
              {settings.muted ? `🔇 ${tr(lang, 'unmuteAll')}` : `🔊 ${tr(lang, 'muteAll')}`}
            </button>
          </div>

          {/* Graphics & Atmosphere */}
          <div className="setting-card">
            <div className="sc-label">🌧 {tr(lang, 'graphicsLabel')}</div>
            <div className="setting-row-between">
              <span>{tr(lang, 'rainQuality')}</span>
              <div className="seg-group">
                {(['high', 'medium', 'off'] as const).map((q) => (
                  <button
                    key={q}
                    className={`tab-btn ${settings.rainQuality === q ? 'active' : ''}`}
                    onClick={() => onUpdate({ rainQuality: q })}
                  >
                    {tr(lang, q === 'high' ? 'qualHigh' : q === 'medium' ? 'qualMed' : 'qualOff')}
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-row-between">
              <span>{tr(lang, 'lightingQuality')}</span>
              <div className="seg-group">
                {(['high', 'low'] as const).map((q) => (
                  <button
                    key={q}
                    className={`tab-btn ${settings.lightingQuality === q ? 'active' : ''}`}
                    onClick={() => onUpdate({ lightingQuality: q })}
                  >
                    {tr(lang, q === 'high' ? 'qualHigh' : 'qualLow')}
                  </button>
                ))}
              </div>
            </div>

            <div className="setting-row-between">
              <span>{tr(lang, 'screenShake')}</span>
              <button
                className={`tab-btn ${settings.screenShake ? 'active' : ''}`}
                onClick={() => onUpdate({ screenShake: !settings.screenShake })}
              >
                {settings.screenShake ? tr(lang, 'on') : tr(lang, 'off')}
              </button>
            </div>

            <div className="setting-row-between">
              <span>{tr(lang, 'showMiniMap')}</span>
              <button
                className={`tab-btn ${settings.showMiniMap ? 'active' : ''}`}
                onClick={() => onUpdate({ showMiniMap: !settings.showMiniMap })}
              >
                {settings.showMiniMap ? tr(lang, 'on') : tr(lang, 'off')}
              </button>
            </div>
          </div>

          {/* Controls Cheat-sheet */}
          <div className="setting-card">
            <div className="sc-label">🎮 {tr(lang, 'controlsTitle')}</div>
            <div className="controls-cheatsheet">
              <div><kbd>A / D</kbd> — {tr(lang, 'ctrlMove')}</div>
              <div><kbd>W / Space</kbd> — {tr(lang, 'ctrlJump')}</div>
              <div><kbd>S / Ctrl</kbd> — {tr(lang, 'ctrlCrouch')}</div>
              <div><kbd>Shift</kbd> — {tr(lang, 'ctrlRoll')}</div>
              <div><kbd>LMB</kbd> — {tr(lang, 'ctrlShoot')}</div>
              <div><kbd>V</kbd> — {tr(lang, 'ctrlMelee')}</div>
              <div><kbd>R</kbd> — {tr(lang, 'ctrlReload')}</div>
              <div><kbd>E</kbd> — {tr(lang, 'ctrlInteract')}</div>
              <div><kbd>F</kbd> — {tr(lang, 'ctrlFlash')}</div>
              <div><kbd>1 - 5</kbd> — {tr(lang, 'ctrlWeapons')}</div>
              <div><kbd>M</kbd> — {tr(lang, 'ctrlMap')}</div>
              <div><kbd>Tab / I</kbd> — {tr(lang, 'ctrlInv')}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
