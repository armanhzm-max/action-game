import React, { useEffect, useState } from 'react';
import { audioEngine, MUSIC_TRACKS, MusicTrackId } from '../engine/AudioEngine';
import { tr } from '../i18n/translations';
import { Language } from '../types/game';

interface MusicMenuModalProps {
  lang?: Language;
  onClose: () => void;
}

export const MusicMenuModal: React.FC<MusicMenuModalProps> = ({ lang = 'fa', onClose }) => {
  const [, setTick] = useState(0);
  const [eq, setEq] = useState<number[]>(() => audioEngine.getEqualizerLevels());

  useEffect(() => {
    const unsub = audioEngine.subscribe(() => setTick((t) => t + 1));
    const timer = window.setInterval(() => {
      setEq([...audioEngine.getEqualizerLevels()]);
    }, 90);
    return () => {
      unsub();
      window.clearInterval(timer);
    };
  }, []);

  const currentTrack = audioEngine.getCurrentTrack();
  const musicOn = audioEngine.isMusicEnabled();
  const muted = audioEngine.isMuted();
  const autoByStage = audioEngine.isAutoByStage();
  const volume = audioEngine.getMusicVolume();
  const currentMeta = MUSIC_TRACKS.find((t) => t.id === currentTrack) ?? MUSIC_TRACKS[0];

  const handleSelectTrack = (id: MusicTrackId) => {
    audioEngine.selectTrack(id, true);
  };

  return (
    <div className="noir-modal-backdrop" dir={lang === 'fa' ? 'rtl' : 'ltr'} onClick={onClose}>
      <div className="noir-modal music-menu-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <span className="badge-amber">🎵 {tr(lang, 'musicPlayer')}</span>
            <h2>{lang === 'fa' ? '🎵 منوی آهنگ‌ها و موسیقی مراحل' : '🎵 Soundtrack Jukebox'}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>
            {tr(lang, 'close')} ✕
          </button>
        </div>

        {/* Now Playing Bar + Equalizer + Volume */}
        <div className="music-now-playing" style={{ borderColor: currentMeta.accentColor }}>
          <div className="music-np-left">
            <div className="eq-bars" aria-hidden="true">
              {eq.map((lvl, idx) => (
                <span
                  key={idx}
                  className="eq-bar"
                  style={{
                    height: `${Math.max(12, Math.round((musicOn && !muted ? lvl : 0.1) * 100))}%`,
                    background: currentMeta.accentColor,
                  }}
                />
              ))}
            </div>
            <div>
              <div className="music-np-label">در حال پخش:</div>
              <div className="music-np-title">{currentMeta.titleFa}</div>
              <div className="music-np-sub">{currentMeta.stageFa} — {currentMeta.moodFa}</div>
            </div>
          </div>

          <div className="music-np-controls">
            <button
              className="btn-primary"
              onClick={() => {
                audioEngine.unlockAndPlay();
                audioEngine.toggleMusic();
              }}
            >
              {musicOn && !muted ? '⏸ توقف موسیقی' : '▶ پخش موسیقی'}
            </button>
            <button
              className={`btn-ghost ${autoByStage ? 'btn-active-cyan' : ''}`}
              onClick={() => {
                audioEngine.unlockAndPlay();
                audioEngine.setAutoByStage(!autoByStage);
              }}
              title="تغییر خودکار آهنگ متناسب با منو و هر مرحله"
            >
              {autoByStage ? '✓ تغییر خودکار در هر مرحله' : '📌 حالت قفل دستی'}
            </button>
          </div>
        </div>

        <div className="music-volume-row">
          <span>🔊 حجم صدای موسیقی:</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            onChange={(e) => {
              audioEngine.unlockAndPlay();
              audioEngine.setMusicVolume(Number(e.target.value) / 100);
            }}
          />
          <strong dir="ltr">{Math.round(volume * 100)}%</strong>
          <button className="btn-ghost btn-xs" onClick={() => audioEngine.toggleMute()}>
            {muted ? '🔇 بی‌صدا فعال است (باز کردن)' : '🔊 کل صدا روشن'}
          </button>
        </div>

        <div className="music-tracks-grid">
          {MUSIC_TRACKS.map((tr) => {
            const active = tr.id === currentTrack;
            return (
              <div
                key={tr.id}
                className={`music-track-card ${active ? 'active' : ''}`}
                style={{ borderColor: active ? tr.accentColor : undefined }}
                onClick={() => handleSelectTrack(tr.id)}
              >
                <div className="mtc-top">
                  <span className="mtc-mood" style={{ color: tr.accentColor }}>{tr.moodFa}</span>
                  {active && <span className="badge-green">در حال انتخاب ✓</span>}
                </div>
                <h3>{tr.titleFa}</h3>
                <div className="mtc-stage">{tr.stageFa}</div>
                <p>{tr.descriptionFa}</p>
                <button
                  className={active ? 'btn-primary full-w' : 'btn-ghost full-w'}
                  style={active ? { borderColor: tr.accentColor } : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectTrack(tr.id);
                  }}
                >
                  {active ? '▶ در حال پخش / آزمایش' : '▶ پخش و انتخاب این آهنگ'}
                </button>
              </div>
            );
          })}
        </div>

        <div className="music-footer-note">
          💡 در حالت <b>«تغییر خودکار در هر مرحله»</b>، موسیقی صفحهٔ اول تم جَز-نوار زیبا پخش می‌کند و در مراحل بازی به تناسب فضا به تم‌های ترسناک، پرتنش یا احساسی (فصل ۴) تغییر می‌یابد.
        </div>
      </div>
    </div>
  );
};
