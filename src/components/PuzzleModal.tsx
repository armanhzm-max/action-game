import React, { useMemo, useState } from 'react';
import { getClueHintSummary } from '../engine/GameSimulation';
import { getPorts, INITIAL_CIRCUIT, isCircuitPowered, PipeCell } from '../engine/puzzleHelpers';
import { GameWorld, PuzzleGate } from '../types/game';

interface PuzzleModalProps {
  world: GameWorld;
  gate: PuzzleGate;
  onSolve: (gateId: string) => void;
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({ world, gate, onSolve, onClose }) => {
  const hints = useMemo(() => getClueHintSummary(world, gate.requiredClueIds), [world, gate.requiredClueIds]);

  // S1 Keypad
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // S2 Circuit + Blood Date Pin
  const [grid, setGrid] = useState<PipeCell[][]>(() =>
    INITIAL_CIRCUIT.map((row) => row.map((cell) => ({ ...cell })))
  );
  const circuitOk = useMemo(() => isCircuitPowered(grid), [grid]);
  const [s2Pin, setS2Pin] = useState('');

  // S3 Radio
  const [freq, setFreq] = useState(50);
  const [mod, setMod] = useState(15);
  const [bay, setBay] = useState<'A' | 'B' | 'C'>('A');

  // S4 Cure
  const [antibody, setAntibody] = useState(40);
  const [catalyst, setCatalyst] = useState(25);
  const [uvFreq, setUvFreq] = useState(55);

  // S5 Harbor Valves + Neutralizer Code
  const [valves, setValves] = useState<[boolean, boolean, boolean]>([true, false, true]); // true=باز, false=بسته -> target: [false, true, false]
  const [s5Code, setS5Code] = useState('');

  const handleS1Submit = () => {
    if (pin === '4729') {
      onSolve(gate.id);
    } else {
      setErrorMsg('رمز اشتباه است! سرنخ‌های کوچه را بررسی کن (رقم چکمه، پوکه و دیوارنگاره).');
    }
  };

  const rotateCell = (r: number, c: number) => {
    setGrid((prev) =>
      prev.map((row, ri) =>
        row.map((cell, ci) => (ri === r && ci === c ? { ...cell, rot: (cell.rot + 1) % 4 } : cell))
      )
    );
  };

  const handleS2Submit = () => {
    if (!circuitOk) {
      setErrorMsg('ابتدا با چرخاندن کاشی‌های مدار، جریان برق را از ورودی چپ به خروجی راست برقرار کن!');
      return;
    }
    if (s2Pin === '1048') {
      onSolve(gate.id);
    } else {
      setErrorMsg('کد تاریخ آزمایش خون نادرست است! پروندهٔ آزمایش خون النا در کلینیک را چک کن.');
    }
  };

  const radioLocked = Math.abs(freq - 72) <= 2 && Math.abs(mod - 35) <= 2 && bay === 'B';

  const handleS3Submit = () => {
    if (radioLocked) {
      onSolve(gate.id);
    } else {
      setErrorMsg('فرکانس یا بارانداز با سیگنال قاچاقچیان منطبق نیست! (سرنخ‌های اسکله را ببین)');
    }
  };

  const cureReady =
    Math.abs(antibody - 75) <= 5 && Math.abs(catalyst - 50) <= 5 && Math.abs(uvFreq - 90) <= 5;

  const handleS4Submit = () => {
    if (cureReady) {
      onSolve(gate.id);
    } else {
      setErrorMsg('نسبت ترکیب ناپایدار است! مقادیر دقیق فرمول خاموشی را تنظیم کن.');
    }
  };

  const valvesOk = !valves[0] && valves[1] && !valves[2];
  const handleS5Submit = () => {
    if (!valvesOk) {
      setErrorMsg('وضعیت شیرهای فشار مخازن نادرست است! بارنامهٔ اسکله را بررسی کن (A بسته، B باز، C بسته).');
      return;
    }
    if (s5Code === '894') {
      onSolve(gate.id);
    } else {
      setErrorMsg('کد حلال خنثی‌سازی اشتباه است! (کد سه‌رقمی را در اسکله پیدا کن).');
    }
  };

  // Build oscilloscope wave points for S3
  const targetWavePath = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= 240; x += 6) {
      const y = 26 + Math.sin(x * 0.072) * 14 * Math.cos(x * 0.035);
      pts.push(`${x === 0 ? 'M' : 'L'}${x},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const liveWavePath = useMemo(() => {
    const pts: string[] = [];
    for (let x = 0; x <= 240; x += 6) {
      const y = 26 + Math.sin(x * (freq / 1000)) * 14 * Math.cos(x * (mod / 1000));
      pts.push(`${x === 0 ? 'M' : 'L'}${x},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [freq, mod]);

  return (
    <div className="noir-modal-backdrop" dir="rtl">
      <div className="noir-modal puzzle-modal">
        <div className="modal-header">
          <div>
            <span className="badge-amber">تحقیق و معمای کارآگاهی</span>
            <h2>{gate.titleFa}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>
            بستن [Esc]
          </button>
        </div>

        {/* Collected Clues Strip */}
        <div className="clues-strip">
          <div className="clues-strip-title">یادداشت سرنخ‌های جمع‌آوری‌شده:</div>
          <div className="clues-grid">
            {hints.map((h, i) => (
              <div key={i} className={`clue-chip ${h.found ? 'found' : 'missing'}`}>
                <strong>{h.titleFa}</strong>
                <span>{h.hintValueFa}</span>
              </div>
            ))}
          </div>
        </div>

        {errorMsg && <div className="puzzle-error">{errorMsg}</div>}

        {gate.puzzleKind === 's1-cipher' && (
          <div className="puzzle-body">
            <p className="puzzle-desc">
              صفحه‌کلید رمزدار مخفیگاه کفتارها. چهار رقم به‌دست‌آمده از سرنخ‌های کوچه را وارد کن:
            </p>
            <div className="keypad-display" dir="ltr">
              {pin.padEnd(4, '_').split('').join(' ')}
            </div>
            <div className="keypad-grid" dir="ltr">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'OK'].map((k) => (
                <button
                  key={k}
                  className={`keypad-btn ${k === 'OK' ? 'ok' : k === 'C' ? 'clr' : ''}`}
                  onClick={() => {
                    setErrorMsg(null);
                    if (k === 'C') setPin('');
                    else if (k === 'OK') handleS1Submit();
                    else if (pin.length < 4) setPin((p) => p + k);
                  }}
                >
                  {k === 'OK' ? 'باز کردن' : k === 'C' ? 'پاک' : k}
                </button>
              ))}
            </div>
          </div>
        )}

        {gate.puzzleKind === 's2-circuit' && (
          <div className="puzzle-body">
            <p className="puzzle-desc">
              ۱) روی کاشی‌های مدار کلیک کن تا برق از <strong>ورودی (چپ بالا)</strong> به{' '}
              <strong>خروجی (راست پایین)</strong> برسد:
            </p>
            <div className="circuit-wrapper" dir="ltr">
              <div className="circuit-port">IN ⚡</div>
              <div className="circuit-grid">
                {grid.map((row, r) =>
                  row.map((cell, c) => {
                    const ports = getPorts(cell);
                    return (
                      <button
                        key={`${r}-${c}`}
                        className={`circuit-cell ${circuitOk ? 'powered' : ''}`}
                        onClick={() => rotateCell(r, c)}
                        title="چرخش ۹۰ درجه"
                      >
                        <svg viewBox="0 0 40 40" width="48" height="48">
                          <rect x="0" y="0" width="40" height="40" fill="none" />
                          {ports[0] && (
                            <line x1="20" y1="20" x2="20" y2="0" stroke="currentColor" strokeWidth="6" />
                          )}
                          {ports[1] && (
                            <line x1="20" y1="20" x2="40" y2="20" stroke="currentColor" strokeWidth="6" />
                          )}
                          {ports[2] && (
                            <line x1="20" y1="20" x2="20" y2="40" stroke="currentColor" strokeWidth="6" />
                          )}
                          {ports[3] && (
                            <line x1="20" y1="20" x2="0" y2="20" stroke="currentColor" strokeWidth="6" />
                          )}
                          <circle cx="20" cy="20" r="5" fill="currentColor" />
                        </svg>
                      </button>
                    );
                  })
                )}
              </div>
              <div className={`circuit-port ${circuitOk ? 'on' : ''}`}>OUT {circuitOk ? '✓' : '🔒'}</div>
            </div>

            <div className="s2-pin-row">
              <label>۲) کد پروندهٔ آزمایش خون النا (۴ رقم):</label>
              <input
                type="text"
                dir="ltr"
                maxLength={4}
                value={s2Pin}
                onChange={(e) => {
                  setErrorMsg(null);
                  setS2Pin(e.target.value.replace(/\D/g, ''));
                }}
                placeholder="----"
                className="noir-input"
              />
              <button className="btn-primary" onClick={handleS2Submit}>
                تأیید و بازگشایی قرنطینه
              </button>
            </div>
          </div>
        )}

        {gate.puzzleKind === 's3-radio' && (
          <div className="puzzle-body">
            <p className="puzzle-desc">
              سیگنال آبی را روی موج هدفِ نارنجی قاچاقچیان منطبق کن و بارانداز صحیح را انتخاب کن:
            </p>
            <div className="oscilloscope" dir="ltr">
              <svg viewBox="0 0 240 52" width="100%" height="84">
                <path d={targetWavePath} fill="none" stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="2" />
                <path d={liveWavePath} fill="none" stroke={radioLocked ? '#34d399' : '#38bdf8'} strokeWidth="2.4" />
              </svg>
            </div>
            <div className="sliders-box">
              <div className="slider-row">
                <span>فرکانس پایه: <strong>{freq} MHz</strong></span>
                <input type="range" min={30} max={100} value={freq} onChange={(e) => setFreq(Number(e.target.value))} />
              </div>
              <div className="slider-row">
                <span>مدولاسیون موج: <strong>{mod} kHz</strong></span>
                <input type="range" min={10} max={70} value={mod} onChange={(e) => setMod(Number(e.target.value))} />
              </div>
              <div className="bay-row">
                <span>بارانداز مقصد کاروان:</span>
                {(['A', 'B', 'C'] as const).map((b) => (
                  <button
                    key={b}
                    className={`bay-btn ${bay === b ? 'active' : ''}`}
                    onClick={() => setBay(b)}
                  >
                    بارانداز {b}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn-primary" onClick={handleS3Submit}>
              {radioLocked ? 'سیگنال قفل شد — باز کردن دروازه!' : 'بررسی و ارسال سیگنال'}
            </button>
          </div>
        )}

        {gate.puzzleKind === 's4-cure' && (
          <div className="puzzle-body">
            <p className="puzzle-desc">
              دستگاه سنتز اتمسفری برج الیزه! غلظت سه جزء کلیدی «فرمول خاموشی» را تنظیم کن تا بارانِ درمان در آسمان ریون‌پورت پخش شود:
            </p>
            <div className="cure-status-bar">
              <span>پایداری واکنش درمان:</span>
              <strong className={cureReady ? 'text-cyan' : 'text-amber'}>
                {cureReady ? 'پایدار و آمادهٔ شلیک اتمسفری ✓' : 'در حال کالیبراسیون…'}
              </strong>
            </div>
            <div className="sliders-box">
              <div className="slider-row">
                <span>۱. پادتن خالص خونِ النا: <strong>{antibody}٪</strong></span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={antibody}
                  onChange={(e) => setAntibody(Number(e.target.value))}
                />
              </div>
              <div className="slider-row">
                <span>۲. کاتالیزور حرارتی وکتور: <strong>{catalyst}٪</strong></span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={catalyst}
                  onChange={(e) => setCatalyst(Number(e.target.value))}
                />
              </div>
              <div className="slider-row">
                <span>۳. فرکانس تشدید ماوراءبنفش (UV): <strong>{uvFreq}٪</strong></span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={uvFreq}
                  onChange={(e) => setUvFreq(Number(e.target.value))}
                />
              </div>
            </div>
            <button className={`btn-primary ${cureReady ? 'btn-cure' : ''}`} onClick={handleS4Submit}>
              فعال‌سازی برج و توقف بیماری نیلوفر سیاه!
            </button>
          </div>
        )}

        {gate.puzzleKind === 's5-harbor' && (
          <div className="puzzle-body">
            <p className="puzzle-desc">
              ۱) وضعیت شیرهای فشار مخازن کشتی را مطابق بارنامهٔ اسکله تنظیم کن و ۲) کد تخریب حرارتی را وارد کن:
            </p>
            <div className="valves-row">
              {(['شیر A', 'شیر B', 'شیر C'] as const).map((label, idx) => {
                const isOpen = valves[idx];
                return (
                  <button
                    key={label}
                    className={`valve-btn ${isOpen ? 'open' : 'closed'}`}
                    onClick={() => {
                      setErrorMsg(null);
                      setValves((prev) => {
                        const next = [...prev] as [boolean, boolean, boolean];
                        next[idx] = !next[idx];
                        return next;
                      });
                    }}
                  >
                    <strong>{label}</strong>
                    <span>{isOpen ? 'باز 🟢' : 'بسته 🔴'}</span>
                  </button>
                );
              })}
            </div>
            <div className="s2-pin-row">
              <label>۲) کد تزریق حلال خنثی‌کننده (۳ رقم):</label>
              <input
                type="text"
                dir="ltr"
                maxLength={3}
                value={s5Code}
                onChange={(e) => {
                  setErrorMsg(null);
                  setS5Code(e.target.value.replace(/\D/g, ''));
                }}
                placeholder="---"
                className="noir-input"
              />
              <button className="btn-primary" onClick={handleS5Submit}>
                تزریق حلال و باز کردن دروازهٔ عرشه
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
