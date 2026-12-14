import React, { useEffect } from 'react';
import { DETECTIVE_EN, getDistrictMeta } from '../i18n/translations';
import { DETECTIVES, WEAPONS } from '../story/campaignData';
import { Language, SaveRoomSnapshot } from '../types/game';

interface SaveLoadModalProps {
  savedRun: SaveRoomSnapshot | null;
  lang: Language;
  onLoad: () => void;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({ savedRun, lang, onLoad, onClose }) => {
  const isFa = lang === 'fa';
  const detective = savedRun ? DETECTIVES[savedRun.detectiveId] : null;
  const district = savedRun ? getDistrictMeta(savedRun.seasonId, lang) : null;
  const weapon = savedRun ? WEAPONS[savedRun.activeWeapon] : null;
  const savedAt = savedRun ? new Date(savedRun.savedAtIso) : null;
  const formattedDate = savedAt && !Number.isNaN(savedAt.getTime())
    ? new Intl.DateTimeFormat(isFa ? 'fa-IR' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(savedAt)
    : (isFa ? 'زمان نامشخص' : 'Unknown time');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="noir-modal-backdrop save-load-backdrop" dir={isFa ? 'rtl' : 'ltr'} onClick={onClose}>
      <section
        className="noir-modal save-load-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-load-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <div>
            <span className="badge-cyan">{isFa ? '▣  بایگانی پرونده' : '▣  CASE ARCHIVE'}</span>
            <h2 id="save-load-title">{isFa ? 'ذخیره و ادامهٔ پرونده' : 'Save & Load Case'}</h2>
            <p className="save-load-lede">
              {isFa ? 'پیشرفت ذخیره‌شدهٔ خود را از آخرین اتاق امن بازیابی کن.' : 'Resume your progress from the most recent safe room.'}
            </p>
          </div>
          <button className="btn-ghost save-load-close" type="button" onClick={onClose} aria-label={isFa ? 'بستن' : 'Close'}>✕</button>
        </div>

        <div className={`save-slot-card ${savedRun ? 'has-save' : 'empty'}`}>
          <div className="save-slot-index"><span>{savedRun ? '01' : '—'}</span><small>{isFa ? 'جایگاه' : 'SLOT'}</small></div>
          {savedRun && detective && district && weapon ? (
            <div className="save-slot-details">
              <div className="save-slot-heading">
                <div>
                  <span className="save-slot-label">{isFa ? 'آخرین پروندهٔ ذخیره‌شده' : 'LATEST SAFE ROOM SAVE'}</span>
                  <h3>{district.shortName}</h3>
                </div>
                <span className="save-ready"><i />{isFa ? 'آمادهٔ ادامه' : 'READY TO RESUME'}</span>
              </div>
              <div className="save-slot-meta">
                <span><b>{isFa ? 'کارآگاه' : 'DETECTIVE'}</b>{isFa ? detective.nameFa : DETECTIVE_EN[savedRun.detectiveId].name}</span>
                <span><b>{isFa ? 'جان' : 'HEALTH'}</b><span dir="ltr">{Math.ceil(savedRun.hp)} / 100</span></span>
                <span><b>{isFa ? 'موجودی' : 'CASH'}</b><span dir="ltr">${savedRun.cash}</span></span>
                <span><b>{isFa ? 'سلاح' : 'WEAPON'}</b>{isFa ? weapon.shortNameFa : weapon.caliberCode}</span>
              </div>
              <div className="save-slot-foot"><span>◷ {formattedDate}</span><span>{isFa ? savedRun.saveRoomLabelFa : 'Safe room checkpoint'}</span></div>
            </div>
          ) : (
            <div className="save-slot-details save-empty-copy">
              <span className="save-slot-label">{isFa ? 'جایگاه خالی' : 'EMPTY SLOT'}</span>
              <h3>{isFa ? 'هنوز پرونده‌ای ذخیره نشده' : 'No case file saved yet'}</h3>
              <p>{isFa ? 'برای ذخیرهٔ بازی، به اتاق امن برو و از ماشین تایپ استفاده کن.' : 'Visit a safe room and use its typewriter to create a save.'}</p>
            </div>
          )}
        </div>

        <div className="save-load-actions">
          <button type="button" className="btn-primary save-load-primary" onClick={onLoad} disabled={!savedRun}>
            <span aria-hidden="true">▶</span> {isFa ? 'بارگذاری پرونده' : 'Load saved case'}
          </button>
          <button type="button" className="btn-ghost" onClick={onClose}>{isFa ? 'بازگشت به منو' : 'Back to menu'}</button>
        </div>
        <div className="save-load-note"><span>◆</span>{isFa ? 'ذخیرهٔ جدید از اتاق امن، جایگاه قبلی را به‌روزرسانی می‌کند.' : 'Saving at a safe room updates this single checkpoint slot.'}</div>
      </section>
    </div>
  );
};
