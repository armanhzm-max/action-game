import React from 'react';
import { tr } from '../i18n/translations';
import { Language } from '../types/game';

interface CreditsModalProps {
  lang: Language;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ lang, onClose }) => {
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  return (
    <div className="noir-modal-backdrop" dir={dir} onClick={onClose}>
      <div className="noir-modal credits-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-amber">🎬 {tr(lang, 'creditsBadge')}</span>
            <h2>{tr(lang, 'gameTitle')}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>
            {tr(lang, 'close')} ✕
          </button>
        </div>

        <div className="credits-stack">
          <div className="credit-row">
            <span>🎮 {tr(lang, 'creditsEngine')}</span>
            <strong>4x Ultra-Pixel Noir Canvas + Procedural WebAudio</strong>
          </div>
          <div className="credit-row">
            <span>🌆 {tr(lang, 'creditsWorld')}</span>
            <strong>{tr(lang, 'creditsWorldVal')}</strong>
          </div>
          <div className="credit-row">
            <span>🔫 {tr(lang, 'creditsCombat')}</span>
            <strong>{tr(lang, 'creditsCombatVal')}</strong>
          </div>
          <div className="credit-row">
            <span>🎵 {tr(lang, 'creditsAudio')}</span>
            <strong>7 Interactive Procedural Synth & Guitar Soundtracks</strong>
          </div>
          <div className="credit-row">
            <span>🌐 {tr(lang, 'creditsLocalization')}</span>
            <strong>Persian (RTL) & English (LTR) Live Switch</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
