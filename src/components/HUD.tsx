import React, { useEffect, useState } from 'react';
import { audioEngine } from '../engine/AudioEngine';
import { getDistrictMeta, tr, WEAPON_EN } from '../i18n/translations';
import { DETECTIVES, getArmorDef, getEffectiveWeaponStats, WEAPONS } from '../story/campaignData';
import { GameSettings, GameWorld, WeaponId } from '../types/game';
import { MiniMapCanvas } from './MiniMapCanvas';
import { PixelPortrait } from './PixelPortrait';
import { AmmoPreviewCanvas, WeaponPreviewCanvas } from './WeaponPreviewCanvas';

interface HUDProps {
  world: GameWorld;
  settings: GameSettings;
  onSelectWeapon: (w: WeaponId) => void;
  onToggleFlashlight: () => void;
  onUseMedkit: () => void;
  onOpenInventory: () => void;
  onOpenWorldMap: () => void;
  onOpenPause: () => void;
  onOpenMusicMenu: () => void;
  onStartNextWave?: () => void;
  onOpenWaveShop?: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  world,
  settings,
  onSelectWeapon,
  onToggleFlashlight,
  onUseMedkit,
  onOpenInventory,
  onOpenWorldMap,
  onOpenPause,
  onOpenMusicMenu,
  onStartNextWave,
  onOpenWaveShop,
}) => {
  const [, setAudioTick] = useState(0);
  useEffect(() => audioEngine.subscribe(() => setAudioTick((t) => t + 1)), []);

  const lang = settings.language;
  const dir = lang === 'fa' ? 'rtl' : 'ltr';
  const p = world.player;
  const wpn = getEffectiveWeaponStats(p.activeWeapon, p.weaponLevels[p.activeWeapon]);
  const wpnEn = WEAPON_EN[p.activeWeapon];
  const detective = DETECTIVES[p.detectiveId];
  const armor = getArmorDef(p.armorTier);
  const mag = p.magAmmo[p.activeWeapon];
  const res = p.reserveAmmo[p.activeWeapon];
  const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
  const stamPct = Math.max(0, Math.min(100, (p.stamina / p.maxStamina) * 100));
  const foundClues = world.clues.filter((c) => c.collected).length;
  const totalClues = world.clues.length;

  const boss = world.enemies.find((e) => e.isBoss && e.state !== 'dead');
  const musicMuted = audioEngine.isMuted() || !audioEngine.isMusicEnabled();
  const ws = world.waveState;
  const wavesMode = world.mode === 'waves';
  const districtMeta = getDistrictMeta(world.season.id, lang);

  const interactLabel = world.nearbyInteractable
    ? lang === 'en' && world.nearbyInteractable.labelEn
      ? world.nearbyInteractable.labelEn
      : world.nearbyInteractable.labelFa
    : null;

  return (
    <div className={`hud-overlay ${settings.highContrastHud ? 'high-contrast' : ''}`} dir={dir}>
      {/* Top Row: Compact Modular HUD Corners */}
      <div className="hud-top">
        {/* Starting Edge: Detective + Health/Stamina + District Objective */}
        <div className="hud-cluster-start">
          <div className="hud-panel hud-health-card">
            <div className="hud-header-line">
              <div className="hud-portrait-mini" style={{ borderColor: detective.accentColor }}>
                <PixelPortrait portrait={detective.id} size={36} />
              </div>
              <div className="hud-vitals-col">
                <div className="hud-top-mini-meta">
                  <span className="hud-cash" dir="ltr">${p.cash}</span>
                  <span className="hud-armor-tag" style={{ color: armor.badgeColor }}>
                    🛡 {p.armorTier > 0 ? `Lv.${p.armorTier}` : '0'}
                  </span>
                  <span className="hud-location-tag">
                    {world.activeBuildingId ? `🏢 ${tr(lang, 'insideBuilding')}` : `🌧 ${tr(lang, 'streetOutside')}`}
                  </span>
                </div>

                <div className="bar-wrap hp-bar">
                  <div className="bar-fill hp" style={{ width: `${hpPct}%` }} />
                  <span className="bar-text">
                    ♥ {Math.ceil(p.hp)}/{p.maxHp}
                  </span>
                </div>
                <div className="bar-wrap stam-bar">
                  <div className="bar-fill stam" style={{ width: `${stamPct}%` }} />
                  <span className="bar-text">
                    ⚡ {Math.round(p.stamina)}
                  </span>
                </div>
              </div>
            </div>

            <div className="hud-medkit-mini-row">
              <button
                type="button"
                className="tool-btn compact"
                disabled={p.medkits <= 0 || p.hp >= p.maxHp}
                onClick={onUseMedkit}
                title={tr(lang, 'useMedkit')}
              >
                💊 {p.medkits} [H]
              </button>
              <button type="button" className="tool-btn accent compact" onClick={onOpenInventory}>
                🎒 [Tab]
              </button>
              <button
                type="button"
                className={`tool-btn compact ${p.flashlightOn ? 'on' : ''}`}
                onClick={onToggleFlashlight}
                title={tr(lang, 'flashlight')}
              >
                🔦 [F]
              </button>
            </div>
          </div>

          <div className="hud-panel hud-mission-card">
            <div className="mission-head">
              <span className="mission-label">
                {world.mode === 'waves'
                  ? `⚔️ ${tr(lang, 'wave')} ${ws?.waveNumber ?? 1}`
                  : districtMeta.title}
              </span>
              {world.mode === 'story' ? (
                <span className="clue-badge">
                  🔍 {foundClues}/{totalClues}
                </span>
              ) : (
                <span className="clue-badge" dir="ltr">
                  ★ {ws?.waveScore ?? 0}
                </span>
              )}
            </div>
            <div className="mission-text">{world.currentObjectiveFa}</div>
          </div>
        </div>

        {/* Center Status: Wave Counter / Save Room Shield / Boss Bar */}
        <div className="hud-center-col">
          {world.mode === 'waves' && ws && (
            <div className="hud-panel hud-wave-pill">
              <strong style={{ color: ws.phase === 'intermission' ? '#34d399' : '#f87171' }}>
                {ws.phase === 'intermission'
                  ? `☕ ${tr(lang, 'wave')} ${ws.waveNumber} ✓`
                  : `⚔️ ${tr(lang, 'wave')} ${ws.waveNumber} • ${ws.enemiesRemaining}`}
              </strong>
            </div>
          )}

          {world.inSaveRoom && (
            <div className="hud-saveroom-pill">
              🕯 {lang === 'fa' ? 'پناهگاه امن' : 'SAFE ROOM'}
            </div>
          )}

          {boss && Math.abs(boss.x - p.x) < 420 && (
            <div className="boss-bar-wrap">
              <div className="boss-name">{boss.nameFa}</div>
              <div className="boss-bar-bg">
                <div className="boss-bar-fill" style={{ width: `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Trailing Edge: Radar Mini-Map + Active Weapon & Caliber + System Controls */}
        <div className="hud-cluster-end">
          {settings.showMiniMap && (
            <div className="hud-panel hud-minimap-card">
              <MiniMapCanvas
                world={world}
                width={176}
                height={44}
                interactive={!wavesMode}
                onClick={wavesMode ? undefined : onOpenWorldMap}
                title={tr(lang, 'worldMap')}
              />
              <div className="minimap-footer">
                <span>{districtMeta.shortName}</span>
                {wavesMode ? (
                  <button
                    type="button"
                    className="mini-link-btn"
                    disabled
                    title={tr(lang, 'worldMapWaveLocked')}
                  >
                    🔒 [M]
                  </button>
                ) : (
                  <button type="button" className="mini-link-btn" onClick={onOpenWorldMap}>
                    🗺 [M]
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="hud-weapon-split-row">
            <div
              className="hud-panel hud-active-weapon-card"
              onClick={onOpenInventory}
              title={tr(lang, 'inventory')}
            >
              <div className="haw-label">
                <span className="haw-lv">Lv.{p.weaponLevels[p.activeWeapon]}</span>
                <span style={{ color: wpn.color }}>{wpn.caliberCode}</span>
              </div>
              <div className="haw-turntable">
                <WeaponPreviewCanvas weaponId={p.activeWeapon} level={p.weaponLevels[p.activeWeapon]} width={92} height={36} />
              </div>
              <div className="haw-name" style={{ color: wpn.color }}>
                {lang === 'fa' ? wpn.shortNameFa : wpnEn.shortName}
              </div>
            </div>

            <div className="hud-panel hud-ammo-card">
              <div className="hac-top">
                <AmmoPreviewCanvas weaponId={p.activeWeapon} size={22} />
                <div className="ammo-nums" dir="ltr">
                  <strong>{mag}</strong>/{res}
                </div>
              </div>
              <div className="bullets-pips" dir="ltr">
                {Array.from({ length: Math.min(10, wpn.magSize) }).map((_, idx) => {
                  const filled =
                    wpn.magSize <= 10 ? idx < mag : idx < Math.ceil((mag / wpn.magSize) * 10);
                  return <span key={idx} className={`bullet-pip ${filled ? 'full' : ''}`} />;
                })}
              </div>
              {p.reloadTimer > 0 && (
                <div className="reloading-txt">⏳ {lang === 'fa' ? 'خشاب...' : 'Reload...'}</div>
              )}
            </div>
          </div>

          <div className="hud-panel hud-arsenal-card">
            <div className="weapon-tabs">
              {(['revolver', 'silenced', 'magnum', 'smg', 'shotgun'] as WeaponId[]).map((wId, idx) => {
                const unlocked = p.unlockedWeapons.includes(wId);
                const active = p.activeWeapon === wId;
                const totalBullets = p.magAmmo[wId] + p.reserveAmmo[wId];
                return (
                  <button
                    key={wId}
                    type="button"
                    className={`wpn-tab ${active ? 'active' : ''} ${!unlocked ? 'locked' : ''}`}
                    disabled={!unlocked}
                    onClick={() => onSelectWeapon(wId)}
                    title={lang === 'fa' ? WEAPONS[wId].nameFa : WEAPON_EN[wId].name}
                  >
                    <span className="wpn-key">{idx + 1}</span>
                    <span className="wpn-tab-ammo" dir="ltr">
                      {unlocked ? totalBullets : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hud-panel hud-tools-card">
            {!settings.showMiniMap && !wavesMode && (
              <button type="button" className="tool-btn compact" onClick={onOpenWorldMap}>
                🗺 [M]
              </button>
            )}
            <button type="button" className="tool-btn compact" onClick={onOpenMusicMenu}>
              {musicMuted ? '🔇' : '🎵'}
            </button>
            <button type="button" className="tool-btn compact" onClick={onOpenPause}>
              ⏸ [Esc]
            </button>
          </div>
        </div>
      </div>

      {/* Wave Intermission Banner */}
      {world.mode === 'waves' && ws?.phase === 'intermission' && (
        <div className="wave-intermission-banner">
          <div className="wib-title">
            {lang === 'fa'
              ? `✓ موج ${ws.waveNumber} پاک‌سازی شد! آماده موج ${ws.waveNumber + 1} شو:`
              : `✓ Wave ${ws.waveNumber} Cleared! Prepare for Wave ${ws.waveNumber + 1}:`}
          </div>
          <div className="wib-actions">
            {onOpenWaveShop && (
              <button type="button" className="btn-primary" onClick={onOpenWaveShop}>
                🛒 {tr(lang, 'shopTitle')} [B]
              </button>
            )}
            {onStartNextWave && (
              <button type="button" className="btn-primary btn-cure" onClick={onStartNextWave}>
                ⚔️ {lang === 'fa' ? `شروع موج ${ws.waveNumber + 1}` : `Start Wave ${ws.waveNumber + 1}`} ▶
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom: Dynamic Interact Prompt + Clean Controls Hint */}
      <div className="hud-bottom">
        {interactLabel && <div className="interact-banner">{interactLabel}</div>}
        {!interactLabel && world.promptHintFa && (
          <div className="interact-banner warn">{world.promptHintFa}</div>
        )}
        <div className="controls-strip">
          <span><b>A/D</b> {lang === 'fa' ? 'حرکت' : 'Move'}</span>
          <span><b>Space</b> {lang === 'fa' ? 'پرش' : 'Jump'}</span>
          <span><b>Shift</b> {lang === 'fa' ? 'غلت' : 'Roll'}</span>
          <span><b>LMB</b> {lang === 'fa' ? 'شلیک' : 'Fire'}</span>
          <span><b>V</b> {lang === 'fa' ? 'ضربه' : 'Melee'}</span>
          <span><b>R</b> {lang === 'fa' ? 'خشاب' : 'Reload'}</span>
          <span><b>E</b> {lang === 'fa' ? 'در / جستجو' : 'Use / Open'}</span>
          <span><b>M</b> {lang === 'fa' ? 'نقشه' : 'Map'}</span>
        </div>
      </div>
    </div>
  );
};
