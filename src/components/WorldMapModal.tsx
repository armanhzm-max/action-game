import React from 'react';
import { getDistrictMeta, tr } from '../i18n/translations';
import { SEASONS } from '../levels/seasons';
import { CampaignProgress, GameWorld, Language, SeasonId } from '../types/game';

interface WorldMapModalProps {
  lang: Language;
  world: GameWorld | null;
  progress: CampaignProgress;
  currentSeasonId: SeasonId;
  onTravelToDistrict: (seasonId: SeasonId) => void;
  onClose: () => void;
}

const DISTRICT_ORDER: SeasonId[] = ['season1', 'season2', 'season3', 'season4', 'season5'];

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  lang,
  world,
  progress,
  currentSeasonId,
  onTravelToDistrict,
  onClose,
}) => {
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const waveMode = world?.mode === 'waves';

  return (
    <div className="noir-modal-backdrop" dir={dir} onClick={onClose}>
      <div className="noir-modal worldmap-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-cyan">🗺 {tr(lang, 'worldMapBadge')}</span>
            <h2>{tr(lang, 'worldMapTitle')}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>
            {tr(lang, 'close')} ✕
          </button>
        </div>

        <p className="worldmap-sub">{tr(lang, 'worldMapSubtitle')}</p>

        {waveMode && (
          <p className="worldmap-wave-note" role="status">
            🔒 {tr(lang, 'worldMapWaveLocked')}
          </p>
        )}

        <div className="worldmap-transit-line">
          {DISTRICT_ORDER.map((sid, idx) => {
            const season = SEASONS[sid];
            const meta = getDistrictMeta(sid, lang);
            const isCurrent = sid === currentSeasonId && world !== null && !waveMode;
            const unlocked = progress.freeExploreUnlocked || progress.unlockedSeasons.includes(sid);
            const completed = progress.completedSeasons.includes(sid);
            const canTravel = !waveMode && unlocked && !isCurrent;

            const clueCount = season.clues.length;
            const foundCount = isCurrent && world
              ? world.clues.filter((c) => c.collected).length
              : season.clues.filter((c) => progress.collectedClues.includes(c.id)).length;

            return (
              <React.Fragment key={sid}>
                <div
                  className={`wm-node ${isCurrent ? 'current' : ''} ${completed ? 'completed' : ''} ${
                    !unlocked ? 'locked' : ''
                  }`}
                >
                  <div className="wm-node-top">
                    <span className="wm-code">{season.caseCode}</span>
                    {isCurrent ? (
                      <span className="badge-amber">{tr(lang, 'currentLocation')}</span>
                    ) : completed ? (
                      <span className="badge-green">{tr(lang, 'completed')}</span>
                    ) : unlocked ? (
                      <span className="badge-cyan">{tr(lang, 'unlocked')}</span>
                    ) : (
                      <span className="badge-locked">🔒 {tr(lang, 'locked')}</span>
                    )}
                  </div>

                  <h3>{meta.title}</h3>
                  <div className="wm-loc">{meta.location}</div>

                  <div className="wm-links-meta">
                    {season.westLink && (
                      <span>◀ {lang === 'fa' ? season.westLink.routeNameFa : season.westLink.routeNameEn}</span>
                    )}
                    {season.eastLink && (
                      <span>▶ {lang === 'fa' ? season.eastLink.routeNameFa : season.eastLink.routeNameEn}</span>
                    )}
                  </div>

                  <div className="wm-stats-row">
                    <span>🔍 {foundCount}/{clueCount}</span>
                    <span>📏 {season.worldWidth}m</span>
                  </div>

                  <button
                    className={
                      isCurrent ? 'btn-disabled full-w' : canTravel ? 'btn-primary btn-cure full-w' : 'btn-disabled full-w'
                    }
                    disabled={!canTravel}
                    onClick={() => onTravelToDistrict(sid)}
                  >
                    {isCurrent
                      ? tr(lang, 'youAreHere')
                      : unlocked
                      ? `${tr(lang, 'fastTravel')} ▶`
                      : tr(lang, 'locked')}
                  </button>
                </div>

                {idx < DISTRICT_ORDER.length - 1 && (
                  <div className={`wm-connector ${progress.unlockedSeasons.includes(DISTRICT_ORDER[idx + 1]) || progress.freeExploreUnlocked ? 'active' : ''}`}>
                    <span>⟷</span>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
