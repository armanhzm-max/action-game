import React, { useState } from 'react';
import {
  buyArmorTier,
  buyShopAmmo,
  buyShopMedkit,
  buyShopWeapon,
  upgradeStamina,
  upgradeWeapon,
} from '../engine/GameSimulation';
import { tr, WEAPON_EN } from '../i18n/translations';
import {
  ARMOR_TIERS,
  getArmorDef,
  getEffectiveWeaponStats,
  STAMINA_UPGRADE_COSTS,
  WEAPON_UPGRADE_COSTS,
  WEAPONS,
} from '../story/campaignData';
import { ArmorTier, GameWorld, Language, ShopStationDef, WeaponId } from '../types/game';
import { AmmoPreviewCanvas, WeaponPreviewCanvas } from './WeaponPreviewCanvas';

interface ShopModalProps {
  world: GameWorld;
  shop: ShopStationDef;
  lang?: Language;
  onRefresh: () => void;
  onClose: () => void;
}

const ALL_WEAPONS: WeaponId[] = ['revolver', 'silenced', 'magnum', 'smg', 'shotgun'];

export const ShopModal: React.FC<ShopModalProps> = ({ world, shop, lang = 'fa', onRefresh, onClose }) => {
  const [tab, setTab] = useState<'weapons' | 'upgrades' | 'armor'>('weapons');
  const p = world.player;
  const armor = getArmorDef(p.armorTier);

  const act = (fn: () => boolean) => {
    if (fn()) onRefresh();
  };

  return (
    <div className="noir-modal-backdrop" dir={lang === 'fa' ? 'rtl' : 'ltr'} onClick={onClose}>
      <div className="noir-modal shop-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-amber">🛒 {shop.vendorNameFa}</span>
            <h2>{shop.titleFa}</h2>
          </div>
          <div className="shop-header-right">
            <div className="cash-pill" dir="ltr">💵 ${p.cash}</div>
            <button className="btn-ghost" onClick={onClose}>
              {tr(lang, 'close')} ✕
            </button>
          </div>
        </div>

        <div className="shop-player-bar">
          <span>♥ جان: <b>{Math.ceil(p.hp)}/{p.maxHp}</b></span>
          <span>🧥 لباس: <b style={{ color: armor.badgeColor }}>{armor.nameFa}</b></span>
          <span>⚡ استقامت: <b>سطح {p.staminaLevel + 1}</b></span>
          <button
            className="btn-primary btn-xs"
            disabled={p.cash < 35 || (p.hp >= p.maxHp && p.medkits >= 5)}
            onClick={() => act(() => buyShopMedkit(world))}
          >
            💊 {p.hp < p.maxHp ? 'درمان فوری (+۵۵ جان)' : `خرید پانسمان کیف (${p.medkits}/5)`} — $35
          </button>
        </div>

        <div className="tabs-group shop-tabs">
          <button className={`tab-btn ${tab === 'weapons' ? 'active' : ''}`} onClick={() => setTab('weapons')}>
            🔫 خرید اسلحه و مهمات
          </button>
          <button className={`tab-btn ${tab === 'upgrades' ? 'active' : ''}`} onClick={() => setTab('upgrades')}>
            ⬆ ارتقای سلاح‌ها (Lv.1–4)
          </button>
          <button className={`tab-btn ${tab === 'armor' ? 'active' : ''}`} onClick={() => setTab('armor')}>
            🧥 لباس‌های زرهی و استقامت
          </button>
        </div>

        {tab === 'weapons' && (
          <div className="shop-grid">
            {ALL_WEAPONS.map((wid) => {
              const owned = p.unlockedWeapons.includes(wid);
              const inStock = shop.stockWeapons.includes(wid);
              if (!owned && !inStock) return null;
              const base = WEAPONS[wid];
              const eff = getEffectiveWeaponStats(wid, p.weaponLevels[wid]);
              return (
                <div key={wid} className={`shop-card ${owned ? 'owned' : ''}`}>
                  <div className="sc-top">
                    <strong style={{ color: eff.color }}>
                      {lang === 'fa' ? eff.nameFa : WEAPON_EN[wid].name}
                    </strong>
                    {owned ? <span className="badge-green">{tr(lang, 'unlocked')} ✓</span> : <span className="badge-amber">${base.shopPrice}</span>}
                  </div>
                  <div className="sc-visual-row">
                    <WeaponPreviewCanvas weaponId={wid} level={p.weaponLevels[wid] ?? 1} width={92} height={42} />
                    <div className="sc-caliber-badge">
                      <AmmoPreviewCanvas weaponId={wid} size={24} />
                      <span dir="ltr">{eff.caliberCode}</span>
                    </div>
                  </div>
                  <div className="sc-stats">
                    آسیب: <b>{eff.damage}</b> • خشاب: <b>{eff.magSize}</b> • ذخیره ({eff.caliberCode}): <b dir="ltr">{p.reserveAmmo[wid]}</b>
                  </div>
                  {!owned ? (
                    <button
                      className={p.cash >= base.shopPrice ? 'btn-primary full-w' : 'btn-disabled full-w'}
                      disabled={p.cash < base.shopPrice}
                      onClick={() => act(() => buyShopWeapon(world, wid))}
                    >
                      خرید اسلحه (${base.shopPrice})
                    </button>
                  ) : (
                    <button
                      className={p.cash >= base.ammoPackPrice ? 'btn-ghost full-w' : 'btn-disabled full-w'}
                      disabled={p.cash < base.ammoPackPrice}
                      onClick={() => act(() => buyShopAmmo(world, wid))}
                    >
                      خرید +{base.ammoPackAmount} فشنگ {eff.caliberCode} (${base.ammoPackPrice})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'upgrades' && (
          <div className="shop-grid">
            {p.unlockedWeapons.map((wid) => {
              const curLv = p.weaponLevels[wid] ?? 1;
              const eff = getEffectiveWeaponStats(wid, curLv);
              const nextEff = curLv < 4 ? getEffectiveWeaponStats(wid, curLv + 1) : null;
              const cost = curLv < 4 ? WEAPON_UPGRADE_COSTS[curLv] : 0;
              return (
                <div key={wid} className="shop-card owned">
                  <div className="sc-top">
                    <strong style={{ color: eff.color }}>
                      {lang === 'fa' ? eff.nameFa : WEAPON_EN[wid].name}
                    </strong>
                    <span className="badge-cyan" dir="ltr">Lv.{curLv} / 4</span>
                  </div>
                  <div className="sc-stats">
                    آسیب: <b>{eff.damage}</b> {nextEff ? `← ${nextEff.damage}` : '(حداکثر)'} | خشاب:{' '}
                    <b>{eff.magSize}</b> {nextEff ? `← ${nextEff.magSize}` : ''}
                  </div>
                  {curLv < 4 ? (
                    <button
                      className={p.cash >= cost ? 'btn-primary full-w' : 'btn-disabled full-w'}
                      disabled={p.cash < cost}
                      onClick={() => act(() => upgradeWeapon(world, wid))}
                    >
                      ⬆ ارتقا به سطح {curLv + 1} (${cost})
                    </button>
                  ) : (
                    <div className="maxed-label">★ ارتقای کامل (حداکثر سطح)</div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'armor' && (
          <div className="shop-grid">
            {ARMOR_TIERS.filter((a) => a.tier > 0).map((tierDef) => {
              const owned = p.armorTier >= tierDef.tier;
              const isNext = p.armorTier === tierDef.tier - 1;
              return (
                <div key={tierDef.tier} className={`shop-card ${owned ? 'owned' : ''}`}>
                  <div className="sc-top">
                    <strong style={{ color: tierDef.badgeColor }}>{tierDef.nameFa}</strong>
                    {owned ? <span className="badge-green">پوشیده شده ✓</span> : <span className="badge-amber">${tierDef.cost}</span>}
                  </div>
                  <p className="sc-desc">{tierDef.descriptionFa}</p>
                  {owned ? (
                    <div className="maxed-label">✓ فعال روی کاراکتر</div>
                  ) : (
                    <button
                      className={p.cash >= tierDef.cost && isNext ? 'btn-primary full-w' : 'btn-disabled full-w'}
                      disabled={p.cash < tierDef.cost || !isNext}
                      onClick={() => act(() => buyArmorTier(world, tierDef.tier as ArmorTier))}
                    >
                      {!isNext ? 'ابتدا سطح قبل را بخر' : `خرید و پوشیدن ($${tierDef.cost})`}
                    </button>
                  )}
                </div>
              );
            })}

            <div className="shop-card owned">
              <div className="sc-top">
                <strong style={{ color: '#22d3ee' }}>⚡ تمرین بدنی و استقامت غلت</strong>
                <span className="badge-cyan" dir="ltr">Lv.{p.staminaLevel + 1} / 4</span>
              </div>
              <p className="sc-desc">
                افزایش سقف استقامت (+۲۲) و سرعت بازیابی آن برای غلت‌های پیاپی و فرار از محاصره.
              </p>
              {p.staminaLevel < 3 ? (
                <button
                  className={
                    p.cash >= STAMINA_UPGRADE_COSTS[p.staminaLevel] ? 'btn-primary full-w' : 'btn-disabled full-w'
                  }
                  disabled={p.cash < STAMINA_UPGRADE_COSTS[p.staminaLevel]}
                  onClick={() => act(() => upgradeStamina(world))}
                >
                  ⬆ ارتقای استقامت (${STAMINA_UPGRADE_COSTS[p.staminaLevel]})
                </button>
              ) : (
                <div className="maxed-label">★ حداکثر استقامت</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
