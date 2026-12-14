import React, { useMemo } from 'react';
import { tr } from '../i18n/translations';
import { computeAchievements } from '../story/achievements';
import { CampaignProgress, Language } from '../types/game';

interface AchievementsModalProps {
  lang: Language;
  progress: CampaignProgress;
  onClose: () => void;
}

const RARITY_COLOR = {
  common: '#94a3b8',
  rare: '#38bdf8',
  epic: '#c084fc',
  legendary: '#facc15',
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  lang,
  progress,
  onClose,
}) => {
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const items = useMemo(() => computeAchievements(progress), [progress]);
  const unlockedCount = items.filter((a) => a.unlocked).length;

  return (
    <div className="noir-modal-backdrop" dir={dir} onClick={onClose}>
      <div className="noir-modal achievements-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-amber">
              🏆 {unlockedCount} / {items.length} {tr(lang, 'unlocked')}
            </span>
            <h2>{tr(lang, 'achievementsTitle')}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>
            {tr(lang, 'close')} ✕
          </button>
        </div>

        <div className="achievements-grid">
          {items.map((ach) => {
            const pct = Math.min(100, Math.round((ach.current / Math.max(1, ach.target)) * 100));
            const border = ach.unlocked ? RARITY_COLOR[ach.rarity] : '#273248';
            return (
              <div
                key={ach.id}
                className={`ach-card ${ach.unlocked ? 'unlocked' : 'locked'}`}
                style={{ borderColor: border }}
              >
                <div className="ach-icon" style={{ borderColor: border }}>
                  {ach.icon}
                </div>
                <div className="ach-body">
                  <div className="ach-top-row">
                    <strong>{lang === 'fa' ? ach.titleFa : ach.titleEn}</strong>
                    <span className="ach-rarity" style={{ color: RARITY_COLOR[ach.rarity] }}>
                      {ach.rarity.toUpperCase()}
                    </span>
                  </div>
                  <p>{lang === 'fa' ? ach.descFa : ach.descEn}</p>
                  <div className="ach-prog-row">
                    <div className="ach-bar-bg">
                      <div
                        className="ach-bar-fill"
                        style={{ width: `${pct}%`, background: RARITY_COLOR[ach.rarity] }}
                      />
                    </div>
                    <span dir="ltr">
                      {ach.current}/{ach.target}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
