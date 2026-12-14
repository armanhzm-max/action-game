import React from 'react';
import { DialogueLine, Language, PortraitId } from '../types/game';
import { PixelPortrait } from './PixelPortrait';

interface DialogueOverlayProps {
  lines: DialogueLine[];
  lang?: Language;
  onAdvance: () => void;
}

const PORTRAIT_ACCENTS: Record<PortraitId, string> = {
  cole: '#f59e0b',
  dante: '#22d3ee',
  marlowe: '#ef4444',
  elena: '#67e8f9',
  vern: '#f43f5e',
  crane: '#2dd4bf',
  rico: '#fb923c',
  marcus: '#fb7185',
  salazar: '#dc2626',
  courier: '#94a3b8',
  radio: '#38bdf8',
};

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({ lines, lang = 'fa', onAdvance }) => {
  const current = lines[0];
  if (!current) return null;
  const accent = PORTRAIT_ACCENTS[current.portrait] ?? '#f59e0b';

  return (
    <div className="dialogue-overlay" dir={lang === 'fa' ? 'rtl' : 'ltr'} onClick={onAdvance}>
      <div className="dialogue-box" style={{ borderColor: accent }}>
        <div className="dialogue-portrait" style={{ borderColor: accent }}>
          <PixelPortrait portrait={current.portrait} size={62} />
        </div>
        <div className="dialogue-content">
          <div className="dialogue-speaker-row">
            <strong style={{ color: accent }}>{current.speakerFa}</strong>
            <span className="dialogue-role">{current.roleFa}</span>
          </div>
          <p className="dialogue-text">{current.textFa}</p>
          <div className="dialogue-hint">
            {lang === 'fa'
              ? `برای ادامه کلیک کن یا کلید [E] / [Space] را بزن (${lines.length} پیام)`
              : `Click or press [E] / [Space] to continue (${lines.length} left)`}
          </div>
        </div>
      </div>
    </div>
  );
};
