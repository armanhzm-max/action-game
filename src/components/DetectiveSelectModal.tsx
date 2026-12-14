import React, { useState } from 'react';
import { DETECTIVE_EN, tr, WEAPON_EN } from '../i18n/translations';
import { DETECTIVES, WEAPONS } from '../story/campaignData';
import { DetectiveId, Language } from '../types/game';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { PixelPortrait } from './PixelPortrait';
import { WeaponPreviewCanvas } from './WeaponPreviewCanvas';

interface DetectiveSelectModalProps {
  lang: Language;
  initialDetective: DetectiveId | null;
  onConfirm: (id: DetectiveId) => void;
  onCancel?: () => void;
}

const DETECTIVE_ORDER: DetectiveId[] = ['cole', 'dante', 'marlowe'];

export const DetectiveSelectModal: React.FC<DetectiveSelectModalProps> = ({
  lang,
  initialDetective,
  onConfirm,
  onCancel,
}) => {
  const [selected, setSelected] = useState<DetectiveId>(initialDetective ?? 'cole');
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const activeProfile = DETECTIVES[selected];

  return (
    <div className="caseboard-fullscreen" dir={dir}>
      <div className="noir-modal detective-select-modal">
        <div className="modal-header">
          <div>
            <span className="badge-amber">🕵 {tr(lang, 'characterSelect')}</span>
            <h1>{lang === 'fa' ? 'پروندهٔ کارآگاهان ریون‌پورت' : 'Ravenport Detective Dossier'}</h1>
          </div>
          {onCancel && (
            <button className="btn-ghost" onClick={onCancel}>
              {tr(lang, 'back')}
            </button>
          )}
        </div>

        <div className="detective-cards-grid">
          {DETECTIVE_ORDER.map((id) => {
            const d = DETECTIVES[id];
            const dEn = DETECTIVE_EN[id];
            const starter = WEAPONS[d.starterWeapon];
            const starterEn = WEAPON_EN[d.starterWeapon];
            const isActive = selected === id;
            return (
              <div
                key={id}
                className={`detective-card ${isActive ? 'active' : ''}`}
                style={{ borderColor: isActive ? d.accentColor : undefined }}
                onClick={() => setSelected(id)}
              >
                <div className="det-studio-row">
                  <div className="det-studio-canvas" style={{ borderColor: d.accentColor }}>
                    <CharacterPreviewCanvas detectiveId={id} width={104} height={116} />
                  </div>
                  <div className="det-studio-side">
                    <div className="det-portrait-frame" style={{ borderColor: d.accentColor }}>
                      <PixelPortrait portrait={id} size={52} />
                    </div>
                    <div className="det-wpn-mini">
                      <WeaponPreviewCanvas weaponId={d.starterWeapon} width={66} height={32} />
                    </div>
                  </div>
                </div>

                <div className="det-head-info">
                  <span className="det-codename" style={{ color: d.accentColor }}>
                    {lang === 'fa' ? d.codenameFa : dEn.codename}
                  </span>
                  <h3>{lang === 'fa' ? d.nameFa : dEn.name}</h3>
                  <div className="det-title">{lang === 'fa' ? d.titleFa : dEn.title}</div>
                </div>

                <p className="det-bio">{lang === 'fa' ? d.bioFa : dEn.bio}</p>

                <div className="det-stats">
                  <div className="det-stat-row">
                    <span>♥ {tr(lang, 'hp')}</span>
                    <div className="det-bar">
                      <div style={{ width: `${(d.maxHp / 130) * 100}%`, background: '#ef4444' }} />
                    </div>
                    <b>{d.maxHp}</b>
                  </div>
                  <div className="det-stat-row">
                    <span>⚡ {tr(lang, 'stamina')}</span>
                    <div className="det-bar">
                      <div style={{ width: `${(d.maxStamina / 130) * 100}%`, background: '#22d3ee' }} />
                    </div>
                    <b>{d.maxStamina}</b>
                  </div>
                  <div className="det-stat-row">
                    <span>🏃 {lang === 'fa' ? 'سرعت' : 'Speed'}</span>
                    <div className="det-bar">
                      <div style={{ width: `${(d.speedMult / 1.25) * 100}%`, background: '#f59e0b' }} />
                    </div>
                    <b>{Math.round(d.speedMult * 100)}%</b>
                  </div>
                  <div className="det-stat-row">
                    <span>🥊 {lang === 'fa' ? 'ضربه نزدیک' : 'Melee'}</span>
                    <div className="det-bar">
                      <div style={{ width: `${(d.meleeDamage / 40) * 100}%`, background: '#a855f7' }} />
                    </div>
                    <b>{d.meleeDamage}</b>
                  </div>
                </div>

                <div className="det-starter">
                  🔫 {lang === 'fa' ? starter.shortNameFa : starterEn.shortName}
                </div>
                <div className="det-perk">{lang === 'fa' ? d.perkSummaryFa : dEn.perk}</div>
              </div>
            );
          })}
        </div>

        <div className="det-footer">
          <button
            className="btn-primary mm-btn-hero"
            style={{ background: activeProfile.accentColor, borderColor: '#fffbeb', color: '#090d16' }}
            onClick={() => onConfirm(selected)}
          >
            {lang === 'fa'
              ? `ورود به باران با ${activeProfile.nameFa} ▶`
              : `Deploy as ${DETECTIVE_EN[selected].name} ▶`}
          </button>
        </div>
      </div>
    </div>
  );
};
