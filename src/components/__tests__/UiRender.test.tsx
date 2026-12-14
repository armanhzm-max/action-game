import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialWorld } from '../../engine/GameSimulation';
import { SEASONS } from '../../levels/seasons';
import { CampaignProgress, GameSettings, Language, SaveRoomSnapshot } from '../../types/game';
import { AchievementsModal } from '../AchievementsModal';
import { CaseBoardModal } from '../CaseBoardModal';
import { CreditsModal } from '../CreditsModal';
import { DetectiveSelectModal } from '../DetectiveSelectModal';
import { HUD } from '../HUD';
import { InventoryModal } from '../InventoryModal';
import { MainMenu } from '../MainMenu';
import { MusicMenuModal } from '../MusicMenuModal';
import { PauseModal } from '../PauseModal';
import { SaveRoomModal } from '../SaveRoomModal';
import { SaveLoadModal } from '../SaveLoadModal';
import { SettingsModal } from '../SettingsModal';
import { ShopModal } from '../ShopModal';
import { WorldMapModal } from '../WorldMapModal';

const noop = () => {};

const SAMPLE_SAVE: SaveRoomSnapshot = {
  seasonId: 'season1',
  detectiveId: 'cole',
  saveRoomId: 'clinic-safe-room',
  saveRoomLabelFa: 'اتاق امن درمانگاه',
  savedAtIso: '2026-12-13T21:20:00.000Z',
  playerX: 240,
  playerY: 400,
  hp: 82,
  cash: 165,
  medkits: 1,
  armorTier: 1,
  staminaLevel: 1,
  activeWeapon: 'revolver',
  unlockedWeapons: ['revolver', 'silenced'],
  weaponLevels: { revolver: 2, silenced: 1, magnum: 1, smg: 1, shotgun: 1 },
  magAmmo: { revolver: 6, silenced: 10, magnum: 0, smg: 0, shotgun: 0 },
  reserveAmmo: { revolver: 18, silenced: 30, magnum: 0, smg: 0, shotgun: 0 },
  collectedClueIds: ['clue-s1-boots'],
  solvedGateIds: [],
  collectedPickupIds: [],
  deadEnemyIndices: [],
  bossDefeated: false,
};

const SAMPLE_PROGRESS: CampaignProgress = {
  selectedDetective: 'cole',
  unlockedSeasons: ['season1', 'season2'],
  completedSeasons: ['season1'],
  collectedClues: ['clue-s1-boots'],
  totalZombiesKilled: 14,
  totalSyndicateKilled: 6,
  totalHeadshots: 8,
  freeExploreUnlocked: false,
  cureEndingAchieved: false,
  seenOutbreakPrologue: true,
  storyCash: 165,
  storyArmorTier: 1,
  storyStaminaLevel: 1,
  storyUnlockedWeapons: ['revolver', 'silenced'],
  storyWeaponLevels: { revolver: 2, silenced: 1, magnum: 1, smg: 1, shotgun: 1 },
  bestWaveReached: 4,
};

function makeSettings(language: Language): GameSettings {
  return {
    language,
    musicVolume: 0.72,
    sfxVolume: 0.85,
    muted: false,
    rainQuality: 'high',
    lightingQuality: 'high',
    resolutionScale: 'auto',
    screenShake: true,
    highContrastHud: false,
    touchControls: 'auto',
    showMiniMap: true,
  };
}

describe('UI Components SSR & Bilingual Rendering (FA/EN)', () => {
  for (const lang of ['fa', 'en'] as const) {
    it(`renders all Stage 4 menus, HUD, and modals cleanly in ${lang}`, () => {
      const settings = makeSettings(lang);
      const world = createInitialWorld(SEASONS.season1, 'cole', { carryOver: SAMPLE_PROGRESS });
      world.activeDialogue = null;
      world.nearbyInteractable = {
        kind: 'door',
        id: 'd1',
        labelFa: '[E] باز کردن در کلانتری',
        labelEn: '[E] Open Precinct Door',
      };

      const menuHtml = renderToStaticMarkup(
        <MainMenu
          lang={lang}
          progress={SAMPLE_PROGRESS}
          savedRun={null}
          onToggleLanguage={noop}
          onContinueStory={noop}
          onResumeSavedRun={noop}
          onStartNewStory={noop}
          onStartWaveMode={noop}
          onOpenCaseBoard={noop}
          onOpenWorldMap={noop}
          onOpenAchievements={noop}
          onOpenSettings={noop}
          onOpenMusicMenu={noop}
          onOpenCredits={noop}
        />
      );
      expect(menuHtml).toContain(`dir="${lang === 'fa' ? 'rtl' : 'ltr'}"`);
      expect(menuHtml).toContain('mm-rail');

      const detHtml = renderToStaticMarkup(
        <DetectiveSelectModal lang={lang} initialDetective="cole" onConfirm={noop} onCancel={noop} />
      );
      expect(detHtml).toContain('detective-cards-grid');

      const hudHtml = renderToStaticMarkup(
        <HUD
          world={world}
          settings={settings}
          onSelectWeapon={noop}
          onToggleFlashlight={noop}
          onUseMedkit={noop}
          onOpenInventory={noop}
          onOpenWorldMap={noop}
          onOpenPause={noop}
          onOpenMusicMenu={noop}
        />
      );
      expect(hudHtml).toContain(lang === 'en' ? '[E] Open Precinct Door' : '[E] باز کردن در کلانتری');
      expect(hudHtml).toContain('minimap-btn');

      const mapHtml = renderToStaticMarkup(
        <WorldMapModal
          lang={lang}
          world={world}
          progress={SAMPLE_PROGRESS}
          currentSeasonId="season1"
          onTravelToDistrict={noop}
          onClose={noop}
        />
      );
      expect(mapHtml).toContain('worldmap-transit-line');

      const pauseHtml = renderToStaticMarkup(
        <PauseModal
          lang={lang}
          onResume={noop}
          onOpenWorldMap={noop}
          onOpenInventory={noop}
          onOpenSettings={noop}
          onOpenMusic={noop}
          onOpenAchievements={noop}
          onBackToMenu={noop}
        />
      );
      expect(pauseHtml).toContain('pause-menu-stack');

      const settingsHtml = renderToStaticMarkup(
        <SettingsModal settings={settings} onUpdate={noop} onClose={noop} />
      );
      expect(settingsHtml).toContain('settings-grid');

      const achHtml = renderToStaticMarkup(
        <AchievementsModal lang={lang} progress={SAMPLE_PROGRESS} onClose={noop} />
      );
      expect(achHtml).toContain('achievements-grid');

      const credHtml = renderToStaticMarkup(<CreditsModal lang={lang} onClose={noop} />);
      expect(credHtml).toContain('credits-stack');

      const invHtml = renderToStaticMarkup(
        <InventoryModal world={world} lang={lang} onRefresh={noop} onClose={noop} />
      );
      expect(invHtml).toContain('inventory-modal');

      const shopHtml = renderToStaticMarkup(
        <ShopModal world={world} shop={world.shops[0]} lang={lang} onRefresh={noop} onClose={noop} />
      );
      expect(shopHtml).toContain('shop-modal');

      const srHtml = renderToStaticMarkup(
        <SaveRoomModal
          world={world}
          saveRoom={world.saveRooms[0]}
          lang={lang}
          onSaveGame={noop}
          onRefresh={noop}
          onClose={noop}
        />
      );
      expect(srHtml).toContain('saveroom-modal');
      const saveLoadHtml = renderToStaticMarkup(
        <SaveLoadModal savedRun={SAMPLE_SAVE} lang={lang} onLoad={noop} onClose={noop} />
      );
      expect(saveLoadHtml).toContain('save-load-modal');
      expect(saveLoadHtml).toContain('aria-modal="true"');
      expect(saveLoadHtml).toContain(lang === 'en' ? 'Load saved case' : 'بارگذاری پرونده');
      expect(saveLoadHtml).not.toContain('disabled=""');
      const emptySaveLoadHtml = renderToStaticMarkup(
        <SaveLoadModal savedRun={null} lang={lang} onLoad={noop} onClose={noop} />
      );
      expect(emptySaveLoadHtml).toContain(lang === 'en' ? 'No case file saved yet' : 'هنوز پرونده‌ای ذخیره نشده');
      expect(emptySaveLoadHtml).toContain('disabled=""');

      const boardHtml = renderToStaticMarkup(
        <CaseBoardModal
          progress={SAMPLE_PROGRESS}
          activeSeasonId="season1"
          lang={lang}
          onSelectSeason={noop}
          onPlayCutscene={noop}
          onToggleFreeExplore={noop}
          onResetStoryline={noop}
          onClose={noop}
        />
      );
      expect(boardHtml).toContain('caseboard-modal');

      const musicHtml = renderToStaticMarkup(<MusicMenuModal lang={lang} onClose={noop} />);
      expect(musicHtml).toContain('music-menu-modal');
    });
  }
});
