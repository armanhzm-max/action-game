import React, { useState } from 'react';
import { startReload, trySwitchWeapon, useMedkitFromInventory } from '../engine/GameSimulation';
import { tr, WEAPON_EN } from '../i18n/translations';
import { getArmorDef, getEffectiveWeaponStats, WEAPONS } from '../story/campaignData';
import { GameWorld, Language, WeaponId } from '../types/game';
import { PixelPortrait } from './PixelPortrait';
import { AmmoPreviewCanvas, WeaponPreviewCanvas } from './WeaponPreviewCanvas';

interface InventoryModalProps {
  world: GameWorld;
  lang?: Language;
  onRefresh: () => void;
  onClose: () => void;
}

const WEAPON_ORDER: WeaponId[] = ['revolver', 'silenced', 'magnum', 'smg', 'shotgun'];

export const InventoryModal: React.FC<InventoryModalProps> = ({ world, lang = 'fa', onRefresh, onClose }) => {
  const p = world.player;
  const [inspectWeapon, setInspectWeapon] = useState<WeaponId>(p.activeWeapon);
  const armor = getArmorDef(p.armorTier);
  const collectedClues = world.clues.filter((c) => c.collected);

  const inspectedStats = getEffectiveWeaponStats(inspectWeapon, p.weaponLevels[inspectWeapon] ?? 1);
  const inspectedEn = WEAPON_EN[inspectWeapon];
  const inspectedOwned = p.unlockedWeapons.includes(inspectWeapon);

  const handleEquip = (wid: WeaponId) => {
    setInspectWeapon(wid);
    if (p.unlockedWeapons.includes(wid) && trySwitchWeapon(p, wid)) {
      onRefresh();
    }
  };

  const handleReload = () => {
    if (startReload(p)) {
      onRefresh();
    }
  };

  const handleUseMedkit = () => {
    if (useMedkitFromInventory(world)) {
      onRefresh();
    }
  };

  return (
    <div className="noir-modal-backdrop" dir={lang === 'fa' ? 'rtl' : 'ltr'} onClick={onClose}>
      <div className="noir-modal inventory-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="inv-header-title">
            <PixelPortrait portrait={p.detectiveId} size={46} />
            <div>
              <span className="badge-amber">🎒 {tr(lang, 'inventory')} [Tab / I]</span>
              <h2>{lang === 'fa' ? 'تجهیزات، سلاح‌ها و خزانهٔ مهمات تفکیک‌شده' : 'Tactical Gear, Weapons & Dedicated Calibers'}</h2>
            </div>
          </div>
          <div className="shop-header-right">
            <div className="cash-pill" dir="ltr">💵 ${p.cash}</div>
            <button className="btn-ghost" onClick={onClose}>
              {tr(lang, 'close')} ✕
            </button>
          </div>
        </div>

        {/* Interactive Rotating Weapon Inspector */}
        <div className="inv-inspect-banner">
          <div className="inv-inspect-turntable">
            <WeaponPreviewCanvas
              weaponId={inspectWeapon}
              level={p.weaponLevels[inspectWeapon] ?? 1}
              width={160}
              height={76}
              rotating
            />
          </div>
          <div className="inv-inspect-info">
            <div className="inv-inspect-top">
              <strong style={{ color: inspectedStats.color }}>
                {lang === 'fa' ? inspectedStats.nameFa : inspectedEn.name}
              </strong>
              <span className="badge-cyan" dir="ltr">
                Lv.{p.weaponLevels[inspectWeapon] ?? 1} • {inspectedStats.caliberCode}
              </span>
              {p.activeWeapon === inspectWeapon && (
                <span className="badge-green">{lang === 'fa' ? 'در دست' : 'Equipped'}</span>
              )}
              {!inspectedOwned && <span className="badge-red">{tr(lang, 'locked')}</span>}
            </div>
            <p className="inv-caliber-note">
              {lang === 'fa'
                ? `کالیبر اختصاصی: ${inspectedStats.caliberNameFa} — این فشنگ فقط به همین سلاح می‌خورد و با هیچ تفنگ دیگری مشترک نیست.`
                : `Dedicated caliber: ${inspectedEn.caliberName} — strictly separated from all other firearms.`}
            </p>
            <div className="inv-stats-pills">
              <span>آسیب: <b>{inspectedStats.damage}</b></span>
              <span>گلوله در شلیک: <b>{inspectedStats.pellets}</b></span>
              <span>خشاب: <b>{p.magAmmo[inspectWeapon]}/{inspectedStats.magSize}</b></span>
              <span>ذخیرهٔ کوله: <b dir="ltr">{p.reserveAmmo[inspectWeapon]}</b></span>
              <span>نفوذ: <b>{inspectedStats.pierce} هدف</b></span>
            </div>
            <div className="inv-inspect-actions">
              {inspectedOwned && p.activeWeapon !== inspectWeapon && (
                <button className="btn-primary btn-xs" onClick={() => handleEquip(inspectWeapon)}>
                  در دست گرفتن سلاح
                </button>
              )}
              {inspectedOwned && p.activeWeapon === inspectWeapon && (
                <button
                  className="btn-ghost btn-xs"
                  disabled={p.reserveAmmo[inspectWeapon] <= 0 || p.magAmmo[inspectWeapon] >= inspectedStats.magSize}
                  onClick={handleReload}
                >
                  🔄 پر کردن خشاب [R]
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="inv-sections-grid">
          {/* Section 1: Weapons Arsenal */}
          <div className="inv-section-box">
            <h3>🔫 سلاح‌های کارآگاهی (انتخاب / بازرسی)</h3>
            <div className="inv-weapon-list">
              {WEAPON_ORDER.map((wid, idx) => {
                const owned = p.unlockedWeapons.includes(wid);
                const active = p.activeWeapon === wid;
                const wpn = getEffectiveWeaponStats(wid, p.weaponLevels[wid] ?? 1);
                return (
                  <button
                    key={wid}
                    className={`inv-weapon-slot ${active ? 'active' : ''} ${inspectWeapon === wid ? 'inspecting' : ''} ${!owned ? 'locked' : ''}`}
                    onClick={() => handleEquip(wid)}
                  >
                    <WeaponPreviewCanvas weaponId={wid} level={p.weaponLevels[wid] ?? 1} width={76} height={36} />
                    <div className="inv-ws-meta">
                      <div className="inv-ws-name">
                        <span className="wpn-key" dir="ltr">[{idx + 1}]</span> {wpn.shortNameFa}
                      </div>
                      <div className="inv-ws-cal" dir="ltr">
                        {owned ? `${p.magAmmo[wid]} / ${p.reserveAmmo[wid]} • ${wpn.caliberCode}` : `قفل (${wpn.caliberCode})`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Dedicated Caliber Ammo Pouches (Strictly Separated!) */}
          <div className="inv-section-box">
            <h3>🔸 خشاب و فشنگ‌های مجزا (غیرقابل اشتراک)</h3>
            <div className="inv-ammo-grid">
              {WEAPON_ORDER.map((wid) => {
                const wpn = WEAPONS[wid];
                const owned = p.unlockedWeapons.includes(wid);
                const total = p.magAmmo[wid] + p.reserveAmmo[wid];
                return (
                  <div key={wid} className={`inv-ammo-pouch ${!owned ? 'dim' : ''}`}>
                    <AmmoPreviewCanvas weaponId={wid} size={32} />
                    <div className="inv-ammo-meta">
                      <strong dir="ltr">{wpn.caliberCode}</strong>
                      <span>فقط برای {wpn.shortNameFa}</span>
                    </div>
                    <div className="inv-ammo-count" dir="ltr">
                      <b>{total}</b>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 3: Armor, Medkits & Collected Case Clues */}
        <div className="inv-bottom-strip">
          <div className="inv-gear-card">
            <span className="badge-cyan">🛡 زره فعلی</span>
            <strong style={{ color: armor.badgeColor }}>{armor.nameFa}</strong>
            <small>{armor.descriptionFa}</small>
          </div>
          <div className="inv-medkit-card">
            <div>
              <span className="badge-green">💊 بسته‌های پانسمان در کیف</span>
              <div>
                تعداد: <b dir="ltr">{p.medkits}</b> عدد • جان فعلی:{' '}
                <b dir="ltr">{Math.ceil(p.hp)}/{p.maxHp}</b>
              </div>
            </div>
            <button
              className={p.medkits > 0 && p.hp < p.maxHp ? 'btn-primary btn-xs' : 'btn-disabled btn-xs'}
              disabled={p.medkits <= 0 || p.hp >= p.maxHp}
              onClick={handleUseMedkit}
            >
              مصرف پانسمان (+۵۰ جان) [H]
            </button>
          </div>
          <div className="inv-clues-card">
            <span className="badge-amber">🔍 مدارک پرونده ({collectedClues.length}/{world.clues.length})</span>
            <div className="inv-clues-pills">
              {collectedClues.length === 0 ? (
                <small>هنوز مدرکی در این صحنه جمع‌آوری نشده.</small>
              ) : (
                collectedClues.map((c) => <span key={c.id} className="clue-chip">{c.titleFa}</span>)
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
