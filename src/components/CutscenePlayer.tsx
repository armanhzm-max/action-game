import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../engine/AudioEngine';
import { CUTSCENES, CutsceneId } from '../engine/PixelCutscenes';

interface CutscenePlayerProps {
  cutsceneId: CutsceneId;
  onFinish: () => void;
  finishLabelFa?: string;
}

export const CutscenePlayer: React.FC<CutscenePlayerProps> = ({
  cutsceneId,
  onFinish,
  finishLabelFa = 'ورود به مأموریت',
}) => {
  const sequence = CUTSCENES[cutsceneId];
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const slideElapsedRef = useRef(0);
  const playedSfxIdxRef = useRef(-1);

  const currentSlide = sequence.slides[slideIdx] ?? sequence.slides[0];

  // Reset when cutsceneId changes
  useEffect(() => {
    setSlideIdx(0);
    setProgress(0);
    slideElapsedRef.current = 0;
    playedSfxIdxRef.current = -1;
  }, [cutsceneId]);

  // Trigger sfx hint on slide entry
  useEffect(() => {
    if (playedSfxIdxRef.current === slideIdx) return;
    playedSfxIdxRef.current = slideIdx;
    const hint = currentSlide.sfxHint;
    if (hint === 'thunder') audioEngine.playThunder();
    else if (hint === 'shot') audioEngine.playShoot('revolver');
    else if (hint === 'reload') audioEngine.playReload();
    else if (hint === 'clue') audioEngine.playClue();
    else if (hint === 'cure') audioEngine.playPuzzleSuccess();
  }, [currentSlide, slideIdx]);

  // Animation & Auto-advance Loop
  useEffect(() => {
    let animId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!paused) {
        slideElapsedRef.current += dt;
        const dur = currentSlide.durationSec;
        const pct = Math.min(1, slideElapsedRef.current / dur);
        setProgress(pct);

        if (slideElapsedRef.current >= dur) {
          if (slideIdx + 1 < sequence.slides.length) {
            slideElapsedRef.current = 0;
            setSlideIdx((s) => s + 1);
          } else {
            onFinish();
            return;
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          ctx.save();
          ctx.scale(2, 2);
          currentSlide.render(ctx, slideElapsedRef.current, 320, 180);

          // Crisp brief film-cut fade-in at start of each slide
          if (slideElapsedRef.current < 0.25) {
            ctx.fillStyle = `rgba(0, 0, 0, ${1 - slideElapsedRef.current / 0.25})`;
            ctx.fillRect(0, 0, 320, 180);
          }
          ctx.restore();
        }
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [currentSlide, onFinish, paused, sequence.slides.length, slideIdx]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFinish();
      } else if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowLeft') {
        e.preventDefault();
        if (slideIdx + 1 < sequence.slides.length) {
          slideElapsedRef.current = 0;
          setSlideIdx((s) => s + 1);
        } else {
          onFinish();
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (slideIdx > 0) {
          slideElapsedRef.current = 0;
          setSlideIdx((s) => s - 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onFinish, sequence.slides.length, slideIdx]);

  const goNext = () => {
    if (slideIdx + 1 < sequence.slides.length) {
      slideElapsedRef.current = 0;
      setSlideIdx((s) => s + 1);
    } else {
      onFinish();
    }
  };

  const goPrev = () => {
    if (slideIdx > 0) {
      slideElapsedRef.current = 0;
      setSlideIdx((s) => s - 1);
    }
  };

  return (
    <div className="noir-modal-backdrop cutscene-backdrop" dir="rtl">
      <div className="cutscene-shell">
        <div className="cutscene-topbar">
          <div className="cutscene-title-wrap">
            <span className="badge-crimson">روایت سینمایی پیکسلی</span>
            <strong>{sequence.titleFa}</strong>
          </div>
          <div className="cutscene-controls">
            <span className="slide-counter" dir="ltr">
              {slideIdx + 1} / {sequence.slides.length}
            </span>
            <button className="tool-btn" onClick={() => setPaused((p) => !p)}>
              {paused ? '▶ ادامه' : '⏸ مکث'}
            </button>
            <button className="tool-btn" onClick={goPrev} disabled={slideIdx === 0}>
              قبلی
            </button>
            <button className="tool-btn" onClick={goNext}>
              {slideIdx + 1 < sequence.slides.length ? 'بعدی ←' : finishLabelFa}
            </button>
            <button className="btn-primary cutscene-skip" onClick={onFinish}>
              رد کردن و {finishLabelFa} [Esc]
            </button>
          </div>
        </div>

        <div className="cutscene-stage" onClick={goNext} title="برای رفتن به تصویر بعدی کلیک کن">
          <canvas ref={canvasRef} width={640} height={360} className="cutscene-canvas" />
          <div className="cutscene-caption-overlay">
            <div className="cutscene-caption-title">{currentSlide.captionTitleFa}</div>
            <p className="cutscene-caption-text">{currentSlide.captionTextFa}</p>
          </div>
        </div>

        {/* Sequential slide progress bars */}
        <div className="cutscene-timeline" dir="ltr">
          {sequence.slides.map((s, idx) => {
            const fill = idx < slideIdx ? 100 : idx > slideIdx ? 0 : Math.round(progress * 100);
            return (
              <button
                key={s.id}
                className={`timeline-seg ${idx === slideIdx ? 'active' : ''}`}
                onClick={() => {
                  slideElapsedRef.current = 0;
                  setSlideIdx(idx);
                }}
              >
                <div className="timeline-fill" style={{ width: `${fill}%` }} />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
