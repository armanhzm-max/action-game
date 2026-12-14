import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createInitialWorld } from '../../engine/GameSimulation';
import { SEASONS, WAVE_ARENA_SEASON } from '../../levels/seasons';
import { CampaignProgress, GameSettings, Language } from '../../types/game';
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
import { SettingsModal } from '../SettingsModal';
import { ShopModal } from '../ShopModal';
import { WorldMapModal } from '../WorldMapModal';

const noop = () => {};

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
          onOpenBoard={noop}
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

  it('keeps the district world map unreachable while playing Wave Survival', () => {
    const wavesWorld = createInitialWorld(WAVE_ARENA_SEASON, 'cole', { mode: 'waves' });
    wavesWorld.activeDialogue = null;
    const hudHtml = renderToStaticMarkup(
      <HUD
        world={wavesWorld}
        settings={makeSettings('en')}
        onSelectWeapon={noop}
        onToggleFlashlight={noop}
        onUseMedkit={noop}
        onOpenInventory={noop}
        onOpenWorldMap={noop}
        onOpenPause={noop}
        onOpenMusicMenu={noop}
      />
    );
    expect(hudHtml).toContain('minimap-btn-locked');
    expect(hudHtml).toContain('aria-disabled="true"');
    expect(hudHtml).toContain('disabled=""');

    const mapHtml = renderToStaticMarkup(
      <WorldMapModal
        lang="en"
        world={wavesWorld}
        progress={SAMPLE_PROGRESS}
        currentSeasonId="season3"
        onTravelToDistrict={noop}
        onClose={noop}
      />
    );
    expect(mapHtml).toContain('worldmap-wave-note');
    expect(mapHtml).toContain('The district world map is unavailable in Wave Survival.');
    expect(mapHtml).not.toContain('btn-cure');
  });
});
