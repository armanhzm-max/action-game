import React, { useState } from 'react';
import { CutsceneId } from '../engine/PixelCutscenes';
import { tr } from '../i18n/translations';
import { DETECTIVES, FUTURE_CASE_HOOK_FA, SEASON_METADATA, STORY_CODEX } from '../story/campaignData';
import { CampaignProgress, Language, SeasonId } from '../types/game';
import { PixelPortrait } from './PixelPortrait';

interface CaseBoardModalProps {
  progress: CampaignProgress;
  activeSeasonId: SeasonId | null;
  lang?: Language;
  onSelectSeason: (id: SeasonId) => void;
  onPlayCutscene: (id: CutsceneId) => void;
  onToggleFreeExplore: () => void;
  onResetStoryline: () => void;
  onOpenMusicMenu?: () => void;
  onBackToMainMenu?: () => void;
  onClose?: () => void;
  isMainMenu?: boolean;
}

export const CaseBoardModal: React.FC<CaseBoardModalProps> = ({
  progress,
  activeSeasonId,
  lang = 'fa',
  onSelectSeason,
  onPlayCutscene,
  onToggleFreeExplore,
  onResetStoryline,
  onOpenMusicMenu,
  onBackToMainMenu,
  onClose,
  isMainMenu = false,
}) => {
  const [tab, setTab] = useState<'board' | 'codex'>('board');
  const [confirmReset, setConfirmReset] = useState(false);

  const detective = progress.selectedDetective ? DETECTIVES[progress.selectedDetective] : DETECTIVES.cole;

  const isUnlocked = (id: SeasonId) =>
    progress.freeExploreUnlocked || progress.unlockedSeasons.includes(id);

  return (
    <div className={isMainMenu ? 'caseboard-fullscreen' : 'noir-modal-backdrop'} dir={lang === 'fa' ? 'rtl' : 'ltr'}>
      <div className="noir-modal caseboard-modal">
        <div className="modal-header">
          <div className="board-detective-banner">
            <div className="det-portrait-frame sm" style={{ borderColor: detective.accentColor }}>
              <PixelPortrait portrait={detective.id} size={52} />
            </div>
            <div>
              <span className="badge-crimson">{detective.nameFa} ({detective.codenameFa})</span>
              <h1>{tr(lang, 'caseBoard')}</h1>
            </div>
          </div>
          <div className="header-actions">
            <div className="tabs-group">
              <button
                className={`tab-btn ${tab === 'board' ? 'active' : ''}`}
                onClick={() => setTab('board')}
              >
                تابلوی فصل‌ها و پرونده‌ها
              </button>
              <button
                className={`tab-btn ${tab === 'codex' ? 'active' : ''}`}
                onClick={() => setTab('codex')}
              >
                بایگانی داستان و اسرار بیماری ({STORY_CODEX.length})
              </button>
            </div>
            {onOpenMusicMenu && (
              <button className="btn-ghost" onClick={onOpenMusicMenu}>
                🎵 منوی آهنگ‌ها
              </button>
            )}
            {onBackToMainMenu && (
              <button className="btn-ghost" onClick={onBackToMainMenu}>
                🏠 منوی اصلی
              </button>
            )}
            {onClose && (
              <button className="btn-ghost" onClick={onClose}>
                بازگشت به بازی
              </button>
            )}
          </div>
        </div>

        {tab === 'board' && (
          <>
            <div className="board-stats-bar">
              <button
                className="btn-cutscene-hero"
                onClick={() => onPlayCutscene('outbreak-prologue')}
              >
                🎬 تماشای صحنهٔ شیوع ویروس
              </button>
              <div className="stat-pill">زامبی‌ها: <strong>{progress.totalZombiesKilled}</strong></div>
              <div className="stat-pill">گنگ و مافیا: <strong>{progress.totalSyndicateKilled}</strong></div>
              <div className="stat-pill">
                وضعیت بیماری:{' '}
                <strong className={progress.cureEndingAchieved ? 'text-cyan' : 'text-amber'}>
                  {progress.cureEndingAchieved ? 'ریون‌پورت نجات یافت ✓' : 'در حال تحقیق…'}
                </strong>
              </div>
              <button className="btn-toggle-explore" onClick={onToggleFreeExplore}>
                {progress.freeExploreUnlocked ? '🔓 همهٔ فصل‌ها باز است' : '🔒 باز کردن همهٔ فصل‌ها'}
              </button>
              {!confirmReset ? (
                <button
                  className="btn-ghost btn-reset-story"
                  onClick={() => setConfirmReset(true)}
                  title="کارآگاه در طول یک خط داستانی قابل تغییر نیست—برای تغییر باید خط جدید بسازید"
                >
                  🔄 خط داستانی جدید (تغییر کارآگاه)
                </button>
              ) : (
                <div className="confirm-reset-pill">
                  <span>پاک کردن پیشرفت و انتخاب کارآگاه جدید؟</span>
                  <button className="btn-danger-sm" onClick={onResetStoryline}>بله</button>
                  <button className="btn-ghost btn-xs" onClick={() => setConfirmReset(false)}>لغو</button>
                </div>
              )}
            </div>

            <div className="corkboard-grid">
              {SEASON_METADATA.map((meta) => {
                const unlocked = isUnlocked(meta.id);
                const done = progress.completedSeasons.includes(meta.id);
                const current = activeSeasonId === meta.id;
                const introCutscene = `${meta.id}-intro` as CutsceneId;
                return (
                  <div
                    key={meta.id}
                    className={`case-card ${unlocked ? 'unlocked' : 'locked'} ${done ? 'completed' : ''} ${
                      current ? 'current' : ''
                    }`}
                  >
                    <div className="case-pin" />
                    <div className="case-card-top">
                      <span className="case-code" dir="ltr">{meta.caseCode}</span>
                      {done && <span className="badge-green">تکمیل شد ✓</span>}
                      {!done && unlocked && <span className="badge-amber">قابل بازی</span>}
                      {!unlocked && <span className="badge-locked">قفل</span>}
                    </div>
                    <h3>{meta.titleFa}</h3>
                    <div className="case-subtitle">{meta.subtitleFa}</div>
                    <div className="case-location">📍 {meta.locationFa}</div>
                    <p className="case-teaser">{meta.teaserFa}</p>
                    <div className="case-card-actions">
                      <button
                        className={unlocked ? 'btn-primary full-w' : 'btn-disabled full-w'}
                        disabled={!unlocked}
                        onClick={() => onSelectSeason(meta.id)}
                      >
                        {!unlocked
                          ? 'ابتدا فصل قبل را تمام کن'
                          : done
                          ? 'بازپخش پرونده'
                          : 'شروع مأموریت'}
                      </button>
                      {unlocked && (
                        <button
                          className="btn-ghost btn-sm-cutscene"
                          onClick={() => onPlayCutscene(introCutscene)}
                          title="تماشای تصاویر پیکسلی داستانی این فصل"
                        >
                          🎬
                        </button>
                      )}
                    </div>
                    {(meta.id === 'season4' || meta.id === 'season5') &&
                      (done || progress.freeExploreUnlocked) && (
                        <button
                          className="btn-ghost btn-outro-replay"
                          onClick={() =>
                            onPlayCutscene(meta.id === 'season4' ? 'season4-outro' : 'season5-outro')
                          }
                        >
                          🌅 تماشای سکانس پایانی {meta.seasonNumber === 4 ? 'درمان ریون‌پورت' : 'پایان حماسه'}
                        </button>
                      )}
                  </div>
                );
              })}
            </div>

            <div className="future-hook-banner">
              <strong>یادداشت پایانی پرونده:</strong> {FUTURE_CASE_HOOK_FA}
            </div>
          </>
        )}

        {tab === 'codex' && (
          <div className="codex-list">
            {STORY_CODEX.map((entry) => {
              const visible =
                !entry.seasonRequired ||
                progress.freeExploreUnlocked ||
                progress.unlockedSeasons.includes(entry.seasonRequired) ||
                progress.completedSeasons.includes(entry.seasonRequired);

              return (
                <div key={entry.id} className={`codex-card ${visible ? '' : 'classified'}`}>
                  <div className="codex-cat">{entry.categoryFa}</div>
                  <h3>{visible ? entry.titleFa : 'پروندهٔ طبقه‌بندی‌شده [محرمانه]'}</h3>
                  <p>
                    {visible
                      ? entry.bodyFa
                      : 'برای خواندن این پرونده به فصل مربوطه برسید یا گزینهٔ «باز کردن همهٔ فصل‌ها» را فعال کنید.'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
