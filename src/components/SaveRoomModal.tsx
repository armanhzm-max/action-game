import React, { useState } from 'react';
import { audioEngine } from '../engine/AudioEngine';
import { restInSaveRoom } from '../engine/GameSimulation';
import { DETECTIVE_EN, getDistrictMeta, tr, WEAPON_EN } from '../i18n/translations';
import { DETECTIVES, getArmorDef, WEAPONS } from '../story/campaignData';
import { GameWorld, Language, SaveRoomDef } from '../types/game';
import { PixelPortrait } from './PixelPortrait';

interface SaveRoomModalProps {
  world: GameWorld;
  saveRoom: SaveRoomDef;
  lang?: Language;
  onSaveGame: () => void;
  onRefresh: () => void;
  onClose: () => void;
}

export const SaveRoomModal: React.FC<SaveRoomModalProps> = ({
  world,
  saveRoom,
  lang = 'fa',
  onSaveGame,
  onRefresh,
  onClose,
}) => {
  const [savedMsg, setSavedMsg] = useState(false);
  const p = world.player;
  const detective = DETECTIVES[p.detectiveId];
  const armor = getArmorDef(p.armorTier);
  const isFa = lang === 'fa';
  const district = getDistrictMeta(world.season.id, lang);

  const handleSaveClick = () => {
    audioEngine.playTypewriter();
    onSaveGame();
    setSavedMsg(true);
    onRefresh();
  };

  const handleRestClick = () => {
    if (restInSaveRoom(world, saveRoom.id)) {
      onRefresh();
    }
  };

  return (
    <div className="noir-modal-backdrop menu-modal-backdrop" dir={isFa ? 'rtl' : 'ltr'} onClick={onClose}>
      <div className="noir-modal saveroom-modal menu-surface" role="dialog" aria-modal="true" aria-labelledby="save-room-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-green">🕯 {isFa ? (saveRoom.hostBuildingTitleFa ? `${saveRoom.hostBuildingTitleFa} — اتاق امن` : tr(lang, 'safeRooms')) : 'SAFE ROOM • CHECKPOINT'}</span>
            <h2 id="save-room-title">{isFa ? saveRoom.labelFa : `${district.shortName} Safe Room`}</h2>
            <p className="menu-modal-kicker">{isFa ? 'نقطهٔ امن برای ثبت پیشرفت و بازیابی تدارکات.' : 'Secure your progress and restock before heading back into the storm.'}</p>
          </div>
          <button className="btn-ghost menu-close" type="button" onClick={onClose} aria-label={tr(lang, 'close')}>✕</button>
        </div>

        {saveRoom.keeperNameFa && (
          <div className="saveroom-toast">
            <div>
              <strong>👤 {isFa ? saveRoom.keeperNameFa : 'Safehouse Keeper'}</strong>{' '}
              <span>({isFa ? saveRoom.keeperRoleFa : 'Ravenport safe room attendant'})</span>
            </div>
            <div className="saveroom-keeper-greeting">{isFa ? (saveRoom.keeperGreetingFa ?? 'پناهگاه امن است؛ کمی نفس بگیر.') : 'You are safe here. Take a breath before the next run.'}</div>
          </div>
        )}

        <p className="saveroom-intro">
          {isFa
            ? 'دشمنان توان ورود به این پناهگاه امن را ندارند. وضعیت فعلی پرونده و تجهیزاتت را با ماشین تایپ ذخیره کن و از مأمور اتاق کمک بگیر.'
            : 'The infected cannot reach this shelter. Record your current case and equipment at the typewriter, then recover before returning to the streets.'}
        </p>

        <div className="saveroom-summary">
          <div className="det-portrait-frame sm" style={{ borderColor: detective.accentColor }}>
            <PixelPortrait portrait={detective.id} size={56} />
          </div>
          <div className="sr-stats-col">
            <div>
              <strong>{isFa ? detective.nameFa : DETECTIVE_EN[detective.id].name}</strong> — {isFa ? world.season.titleFa : district.title}
            </div>
            <div className="sr-meta">
              ♥ {isFa ? 'جان' : 'Health'}: <b>{Math.ceil(p.hp)}/{p.maxHp}</b> • 💵 {isFa ? 'پول' : 'Cash'}: <b dir="ltr">${p.cash}</b> • 🧥 {isFa ? 'زره' : 'Armor'}:{' '}
              <b style={{ color: armor.badgeColor }}>{isFa ? armor.nameFa : `Tier ${p.armorTier}`}</b>
            </div>
            <div className="sr-weapons">
              🔫 {isFa ? 'زرادخانه' : 'Arsenal'}:{' '}
              {p.unlockedWeapons.map((w) => `${isFa ? WEAPONS[w].shortNameFa : WEAPON_EN[w].shortName} (Lv.${p.weaponLevels[w]})`).join(' • ')}
            </div>
          </div>
        </div>

        {savedMsg && (
          <div className="saveroom-toast saveroom-success" role="status">
            ✓ {isFa ? 'پرونده و تجهیزات در این جایگاه امن ذخیره شد.' : 'Case and equipment saved to this safe-room checkpoint.'}
          </div>
        )}

        <div className="saveroom-actions">
          {world.mode === 'story' && (
            <button className="btn-primary btn-cure" type="button" onClick={handleSaveClick}>
              💾 {isFa ? 'ذخیرهٔ پرونده روی نوار ماشین‌تحریر' : 'Save case at the typewriter'}
            </button>
          )}
          <button
            className={saveRoom.restUsed ? 'btn-disabled' : 'btn-primary'}
            type="button"
            disabled={saveRoom.restUsed}
            onClick={handleRestClick}
          >
            {saveRoom.restUsed
              ? `✓ ${isFa ? 'تدارکات این اتاق دریافت شده' : 'This room has already been used'}`
              : `☕ ${isFa ? `استراحت و تدارکات (+۵۵ جان + مهمات ${WEAPONS[p.activeWeapon].shortNameFa})` : `Rest & resupply (+55 health + ${WEAPON_EN[p.activeWeapon].shortName} ammo)`}`}
          </button>
          <button className="btn-ghost" type="button" onClick={onClose}>
            {isFa ? 'بازگشت به اتاق امن' : 'Return to game'}
          </button>
        </div>
      </div>
    </div>
  );
};
