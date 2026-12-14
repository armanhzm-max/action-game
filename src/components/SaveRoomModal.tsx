import React, { useState } from 'react';
import { audioEngine } from '../engine/AudioEngine';
import { restInSaveRoom } from '../engine/GameSimulation';
import { tr } from '../i18n/translations';
import { DETECTIVES, getArmorDef, WEAPONS } from '../story/campaignData';
import { GameWorld, Language, SaveRoomDef } from '../types/game';
import { KeeperPortrait } from './KeeperPortrait';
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
    <div className="noir-modal-backdrop" dir={lang === 'fa' ? 'rtl' : 'ltr'} onClick={onClose}>
      <div className="noir-modal saveroom-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-green">
              🕯 {saveRoom.hostBuildingTitleFa ? `${saveRoom.hostBuildingTitleFa} — Safe Room` : tr(lang, 'safeRooms')}
            </span>
            <h2>{saveRoom.labelFa}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>
            {tr(lang, 'close')} ✕
          </button>
        </div>

        {saveRoom.keeperNameFa && (
          <div className="saveroom-toast" style={{ background: 'rgba(15, 23, 42, 0.85)', borderColor: '#34d399', color: '#e2e8f0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {saveRoom.keeperId && (
                <div className="det-portrait-frame sm" style={{ borderColor: '#34d399', flexShrink: 0 }}>
                  <KeeperPortrait keeperId={saveRoom.keeperId} size={56} />
                </div>
              )}
              <div>
                <strong style={{ color: '#6ee7b7' }}>👤 {saveRoom.keeperNameFa}</strong>{' '}
                <span style={{ opacity: 0.85, fontSize: '0.88em' }}>({saveRoom.keeperRoleFa})</span>
                {saveRoom.keeperGreetingFa && <div style={{ marginTop: 4 }}>{saveRoom.keeperGreetingFa}</div>}
              </div>
            </div>
          </div>
        )}

        <p className="saveroom-intro">
          دشمنان توان ورود به این پناهگاه امن را ندارند. می‌توانی وضعیت فعلی پرونده، اسلحه‌ها، لباس و پیشرفت مرحله را روی ماشین تایپ ذخیره کنی و از مأمور اتاق کمک بگیری.
        </p>

        <div className="saveroom-summary">
          <div className="det-portrait-frame sm" style={{ borderColor: detective.accentColor }}>
            <PixelPortrait portrait={detective.id} size={56} />
          </div>
          <div className="sr-stats-col">
            <div>
              <strong>{detective.nameFa}</strong> — {world.season.titleFa}
            </div>
            <div className="sr-meta">
              ♥ جان: <b>{Math.ceil(p.hp)}/{p.maxHp}</b> • 💵 پول: <b dir="ltr">${p.cash}</b> • 🧥 لباس:{' '}
              <b style={{ color: armor.badgeColor }}>{armor.nameFa}</b>
            </div>
            <div className="sr-weapons">
              🔫 زرادخانه:{' '}
              {p.unlockedWeapons.map((w) => `${WEAPONS[w].shortNameFa} (Lv.${p.weaponLevels[w]})`).join(' • ')}
            </div>
          </div>
        </div>

        {savedMsg && (
          <div className="saveroom-toast">
            ✓ صدای زنگ ماشین تایپ به صدا درآمد — پرونده با تمام تجهیزات در این اتاق امن ذخیره شد!
          </div>
        )}

        <div className="saveroom-actions">
          {world.mode === 'story' && (
            <button className="btn-primary btn-cure" onClick={handleSaveClick}>
              💾 ذخیرهٔ بازی روی نوار ماشین تایپ (Save Room)
            </button>
          )}
          <button
            className={saveRoom.restUsed ? 'btn-disabled' : 'btn-primary'}
            disabled={saveRoom.restUsed}
            onClick={handleRestClick}
          >
            {saveRoom.restUsed
              ? '✓ استراحت و مهمات اضطراری این اتاق دریافت شده'
              : `☕ استراحت و تدارکات از ${saveRoom.keeperNameFa ?? 'مأمور'} (+۵۵ جان + مهمات ${WEAPONS[p.activeWeapon].shortNameFa})`}
          </button>
          <button className="btn-ghost" onClick={onClose}>
            بازگشت به اتاق امن
          </button>
        </div>
      </div>
    </div>
  );
};
