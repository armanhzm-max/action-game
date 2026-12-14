import { EnemyType, SeasonId, WeaponId } from '../types/game';

export type MusicTrackId =
  | 'menu-noir'
  | 'save-room'
  | 'season1-alley'
  | 'season2-metro'
  | 'season3-docks'
  | 'season4-cure'
  | 'season5-crimson';

export interface MusicTrackMeta {
  id: MusicTrackId;
  titleFa: string;
  stageFa: string;
  moodFa: string;
  descriptionFa: string;
  accentColor: string;
  tempoMs: number;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  {
    id: 'menu-noir',
    titleFa: 'بارانِ شبِ سربی',
    stageFa: 'منوی اصلی (صفحه نخست)',
    moodFa: 'نوار کارآگاهی • زیبا و مرموز',
    descriptionFa: 'آکوردهای پیانوی الکتریک جَز-نوار در گام رِ مینور، باس عمیق و زنگ‌های بارانی شبانه برای منوی اصلی.',
    accentColor: '#f59e0b',
    tempoMs: 420,
  },
  {
    id: 'save-room',
    titleFa: 'اتاق امن — نوار ماشین تایپ',
    stageFa: 'اتاق‌های امن (Save Room رزیدنت‌اویلی)',
    moodFa: 'آرامش‌بخش • امن و کمی غم‌انگیز',
    descriptionFa: 'ملودی نرم پیانو و چنگ در پناهگاه‌های امن و میان موج‌های بقا؛ جایی برای نفس کشیدن و ذخیرهٔ پرونده.',
    accentColor: '#34d399',
    tempoMs: 470,
  },
  {
    id: 'season1-alley',
    titleFa: 'نجوا در کوچهٔ خیس',
    stageFa: 'فصل ۱ — کوچهٔ ۱۴ ریون‌پورت',
    moodFa: 'ترسناک • تعلیق و کارآگاهی',
    descriptionFa: 'ضربان قلب در بیس بم، نت‌های پراکنده و مرموز پیانو و سایه‌های خوفناک در مه.',
    accentColor: '#38bdf8',
    tempoMs: 460,
  },
  {
    id: 'season2-metro',
    titleFa: 'زنگارِ متروی متروکه',
    stageFa: 'فصل ۲ — تونل‌های زیرزمینی',
    moodFa: 'بسیار ترسناک • خفقان و دلهره',
    descriptionFa: 'طنین سونار فلزی در تونل تاریک، زمزمهٔ ارواح آلوده و بیس صنعتی ترسناک.',
    accentColor: '#84cc16',
    tempoMs: 520,
  },
  {
    id: 'season3-docks',
    titleFa: 'مافیا و مه در اسکله',
    stageFa: 'فصل ۳ — بندرگاه سندیکای مورو',
    moodFa: 'اکشن نوار • پرتنش و سینمایی',
    descriptionFa: 'ریتم کنترباس پرهیجان کارآگاهی، آکوردهای برنجی تیره و تنش نبرد گنگ‌ها.',
    accentColor: '#fb7185',
    tempoMs: 340,
  },
  {
    id: 'season4-cure',
    titleFa: 'نور در آزمایشگاه طاعون',
    stageFa: 'فصل ۴ — برج الیزیوم (پایان درمان)',
    moodFa: 'زیبا و احساسی • امیدی در تاریکی',
    descriptionFa: 'آرپژهای کریستالی و ملودی احساسی در دو مینور و می بمل ماژور؛ لحظهٔ کشف پادتن و نجات شهر.',
    accentColor: '#22d3ee',
    tempoMs: 390,
  },
  {
    id: 'season5-crimson',
    titleFa: 'نفرین نیلوفر سرخ',
    stageFa: 'فصل ۵ — بندر نیو-آرکم',
    moodFa: 'تاریک و حماسی • نبرد نهایی',
    descriptionFa: 'گام شرقی-تاریک فریژین با کوبش سریع بیس و آکوردهای شوم برای رویارویی با بارون سالازار.',
    accentColor: '#ef4444',
    tempoMs: 310,
  },
];

interface TrackPattern {
  bass: number[];
  bassWave: OscillatorType;
  chordRoots: number[][];
  padWave: OscillatorType;
  lead: Array<number | null>;
  leadWave: OscillatorType;
  filterCutoff: number;
  creepyDissonance?: boolean;
  subPulse?: boolean;
}

const TRACK_PATTERNS: Record<MusicTrackId, TrackPattern> = {
  'menu-noir': {
    // Rich Dm9 -> Bbmaj7 -> Gm7 -> A7 noir progression
    bass: [73.42, 73.42, 110.0, 73.42, 58.27, 58.27, 87.31, 58.27, 98.0, 98.0, 73.42, 98.0, 110.0, 82.41, 65.41, 55.0],
    bassWave: 'triangle',
    chordRoots: [
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [233.08, 293.66, 349.23, 440.0], // Bbmaj7
      [196.0, 233.08, 293.66, 349.23], // Gm7
      [220.0, 277.18, 329.63, 392.0], // A7
    ],
    padWave: 'sine',
    lead: [587.33, null, 523.25, 440.0, 349.23, null, 392.0, 440.0, 523.25, null, 440.0, 392.0, 329.63, null, 277.18, 329.63],
    leadWave: 'triangle',
    filterCutoff: 980,
  },
  'save-room': {
    // Classic Resident Evil style soothing melancholic F#m -> D -> A -> E safe room arpeggio
    bass: [92.5, 0, 138.59, 0, 73.42, 0, 110.0, 0, 110.0, 0, 164.81, 0, 82.41, 0, 123.47, 0],
    bassWave: 'sine',
    chordRoots: [
      [185.0, 220.0, 277.18, 369.99], // F#m
      [146.83, 220.0, 293.66, 369.99], // Dmaj7
      [220.0, 277.18, 329.63, 440.0], // A
      [164.81, 207.65, 246.94, 329.63], // E
    ],
    padWave: 'sine',
    lead: [369.99, 440.0, 554.37, 440.0, 369.99, 440.0, 587.33, 440.0, 440.0, 554.37, 659.25, 554.37, 415.3, 493.88, 659.25, 493.88],
    leadWave: 'sine',
    filterCutoff: 1120,
  },
  'season1-alley': {
    // Scary sparse alley pulse
    bass: [65.41, 0, 65.41, 69.3, 65.41, 0, 61.74, 0, 65.41, 0, 77.78, 73.42, 65.41, 0, 58.27, 0],
    bassWave: 'sawtooth',
    chordRoots: [
      [261.63, 311.13, 392.0], // Cm
      [261.63, 277.18, 392.0], // C-Db eerie cluster
      [246.94, 293.66, 369.99],
      [261.63, 311.13, 369.99], // diminished horror
    ],
    padWave: 'triangle',
    lead: [783.99, null, null, 739.99, null, 622.25, null, null, 523.25, null, 554.37, null, null, 493.88, null, null],
    leadWave: 'sine',
    filterCutoff: 620,
    creepyDissonance: true,
    subPulse: true,
  },
  'season2-metro': {
    // Claustrophobic dark industrial F#m horror
    bass: [46.25, 46.25, 0, 49.0, 46.25, 0, 43.65, 0, 46.25, 46.25, 0, 55.0, 51.91, 0, 46.25, 0],
    bassWave: 'sawtooth',
    chordRoots: [
      [185.0, 220.0, 277.18], // F#m
      [196.0, 233.08, 293.66], // Gm clash
      [185.0, 220.0, 261.63], // F#dim
      [174.61, 207.65, 261.63], // Fm
    ],
    padWave: 'sawtooth',
    lead: [880.0, null, null, null, 932.33, null, null, 739.99, null, null, 659.25, null, null, null, 554.37, null],
    leadWave: 'sine',
    filterCutoff: 490,
    creepyDissonance: true,
    subPulse: true,
  },
  'season3-docks': {
    // Driving mafia noir action bass
    bass: [82.41, 82.41, 98.0, 110.0, 82.41, 123.47, 110.0, 98.0, 73.42, 73.42, 87.31, 98.0, 73.42, 110.0, 98.0, 82.41],
    bassWave: 'sawtooth',
    chordRoots: [
      [164.81, 196.0, 246.94], // Em
      [164.81, 196.0, 233.08], // Edim
      [146.83, 174.61, 220.0], // Dm
      [123.47, 155.56, 185.0], // B7
    ],
    padWave: 'triangle',
    lead: [329.63, 392.0, 493.88, null, 440.0, 392.0, 329.63, null, 293.66, 349.23, 440.0, null, 392.0, 349.23, 329.63, 246.94],
    leadWave: 'triangle',
    filterCutoff: 840,
  },
  'season4-cure': {
    // Beautiful emotional Cm -> Ab -> Eb -> Bb cure progression
    bass: [65.41, 130.81, 98.0, 130.81, 51.91, 103.83, 77.78, 103.83, 77.78, 155.56, 116.54, 155.56, 58.27, 116.54, 87.31, 116.54],
    bassWave: 'triangle',
    chordRoots: [
      [261.63, 311.13, 392.0, 466.16], // Cm7
      [207.65, 261.63, 311.13, 392.0], // Abmaj7
      [311.13, 392.0, 466.16, 587.33], // Ebmaj7
      [233.08, 293.66, 349.23, 466.16], // Bb
    ],
    padWave: 'sine',
    lead: [523.25, 622.25, 783.99, 622.25, 415.3, 523.25, 622.25, 523.25, 622.25, 783.99, 932.33, 783.99, 587.33, 698.46, 783.99, 698.46],
    leadWave: 'sine',
    filterCutoff: 1350,
  },
  'season5-crimson': {
    // Dark Phrygian dominant E-F-G#-Am final boss harbor showdown
    bass: [82.41, 82.41, 87.31, 82.41, 103.83, 87.31, 82.41, 73.42, 82.41, 82.41, 110.0, 103.83, 87.31, 82.41, 73.42, 65.41],
    bassWave: 'sawtooth',
    chordRoots: [
      [164.81, 207.65, 246.94], // E major (Phrygian dom)
      [174.61, 220.0, 261.63], // F major
      [196.0, 246.94, 293.66], // G
      [174.61, 207.65, 246.94], // ominous clash
    ],
    padWave: 'sawtooth',
    lead: [659.25, null, 698.46, 830.61, 698.46, 659.25, 587.33, 523.25, 659.25, 830.61, 880.0, null, 830.61, 698.46, 659.25, 493.88],
    leadWave: 'triangle',
    filterCutoff: 950,
    subPulse: true,
  },
};

export function trackForStage(ctx: 'menu' | 'waves' | SeasonId): MusicTrackId {
  switch (ctx) {
    case 'menu':
      return 'menu-noir';
    case 'waves':
      return 'season3-docks';
    case 'season1':
      return 'season1-alley';
    case 'season2':
      return 'season2-metro';
    case 'season3':
      return 'season3-docks';
    case 'season4':
      return 'season4-cure';
    case 'season5':
      return 'season5-crimson';
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicEnabled = true;
  private autoByStage = true;
  private musicVolume = 0.72;
  private sfxVolume = 0.85;
  private currentTrack: MusicTrackId = 'menu-noir';
  private stageContext: 'menu' | 'waves' | SeasonId = 'menu';
  private inSaveRoom = false;

  private rainGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private rainStarted = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private equalizerLevels: number[] = [0.2, 0.35, 0.25, 0.4, 0.3, 0.25, 0.15, 0.2];
  private listeners = new Set<() => void>();

  public subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public isAutoByStage(): boolean {
    return this.autoByStage;
  }

  public getCurrentTrack(): MusicTrackId {
    return this.currentTrack;
  }

  public getMusicVolume(): number {
    return this.musicVolume;
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(vol: number): void {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.notify();
  }

  public getEqualizerLevels(): number[] {
    return this.equalizerLevels;
  }

  public isAudioRunning(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running' && this.musicEnabled && !this.muted);
  }

  public unlockAndPlay(): void {
    this.ensureContext();
    this.notify();
  }

  private computeTargetMusicGain(): number {
    if (this.muted || !this.musicEnabled) return 0;
    return 0.08 * this.musicVolume;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(mute ? 0 : 0.036, this.ctx.currentTime, 0.05);
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.computeTargetMusicGain(), this.ctx.currentTime, 0.08);
    }
    this.notify();
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.ensureContext();
    }
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.computeTargetMusicGain(), this.ctx.currentTime, 0.08);
    }
    this.notify();
    return this.musicEnabled;
  }

  public setMusicVolume(vol: number): void {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.computeTargetMusicGain(), this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  public setAutoByStage(auto: boolean): void {
    this.autoByStage = auto;
    if (auto) {
      this.applyTrack(this.inSaveRoom ? 'save-room' : trackForStage(this.stageContext));
    }
    this.notify();
  }

  public setStageContext(stage: 'menu' | 'waves' | SeasonId): void {
    this.stageContext = stage;
    if (stage === 'menu') {
      this.inSaveRoom = false;
    }
    if (this.autoByStage) {
      this.applyTrack(this.inSaveRoom ? 'save-room' : trackForStage(stage));
    }
    this.notify();
  }

  public setInSaveRoom(inRoom: boolean): void {
    if (this.inSaveRoom === inRoom) return;
    this.inSaveRoom = inRoom;
    if (this.autoByStage) {
      this.applyTrack(inRoom ? 'save-room' : trackForStage(this.stageContext));
    }
    this.notify();
  }

  public selectTrack(trackId: MusicTrackId, disableAuto = true): void {
    if (disableAuto) {
      this.autoByStage = false;
    }
    this.musicEnabled = true;
    this.muted = false;
    this.ensureContext();
    this.applyTrack(trackId);
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.computeTargetMusicGain(), this.ctx.currentTime, 0.05);
    }
    this.notify();
  }

  private applyTrack(trackId: MusicTrackId): void {
    if (this.currentTrack === trackId && this.musicTimer !== null) return;
    this.currentTrack = trackId;
    this.musicStep = 0;
    if (this.musicFilter && this.ctx) {
      const pat = TRACK_PATTERNS[trackId];
      this.musicFilter.frequency.setTargetAtTime(pat.filterCutoff, this.ctx.currentTime, 0.15);
    }
    if (this.ctx && this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
      this.startMusicSequencer();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.rainStarted) {
      this.startRainAmbience();
      this.startMusicSequencer();
    }
    return this.ctx;
  }

  private startRainAmbience(): void {
    if (!this.ctx || this.rainStarted) return;
    this.rainStarted = true;
    try {
      const sampleRate = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < data.length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = lastOut * 2.2 + white * 0.14;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1150;
      filter.Q.value = 0.65;

      const gain = this.ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.036;
      this.rainGain = gain;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      src.start();
    } catch {
      // Ignore audio init limitations
    }
  }

  private startMusicSequencer(): void {
    if (!this.ctx || this.musicTimer !== null || typeof window === 'undefined') return;
    try {
      if (!this.musicGain || !this.musicFilter) {
        const gain = this.ctx.createGain();
        gain.gain.value = this.computeTargetMusicGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = TRACK_PATTERNS[this.currentTrack].filterCutoff;
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        this.musicGain = gain;
        this.musicFilter = filter;
      }

      const meta = MUSIC_TRACKS.find((t) => t.id === this.currentTrack) ?? MUSIC_TRACKS[0];

      this.musicTimer = window.setInterval(() => {
        if (!this.ctx || this.muted || !this.musicEnabled || !this.musicGain || !this.musicFilter) {
          this.equalizerLevels = this.equalizerLevels.map(() => 0.08);
          return;
        }
        if (this.ctx.state !== 'running') return;

        const now = this.ctx.currentTime;
        const pat = TRACK_PATTERNS[this.currentTrack];
        const step = this.musicStep++;
        const idx = step % pat.bass.length;
        const bassFreq = pat.bass[idx];

        // 1) Bass voice
        if (bassFreq > 0) {
          const osc = this.ctx.createOscillator();
          osc.type = pat.bassWave;
          osc.frequency.setValueAtTime(bassFreq, now);
          const noteGain = this.ctx.createGain();
          noteGain.gain.setValueAtTime(0.001, now);
          noteGain.gain.linearRampToValueAtTime(0.42, now + 0.025);
          noteGain.gain.exponentialRampToValueAtTime(0.001, now + meta.tempoMs / 1000 * 0.92);
          osc.connect(noteGain);
          noteGain.connect(this.musicFilter);
          osc.start(now);
          osc.stop(now + meta.tempoMs / 1000);
        }

        // 2) Warm / Eerie chord pad every 4 steps
        if (idx % 4 === 0) {
          const chord = pat.chordRoots[Math.floor(idx / 4) % pat.chordRoots.length];
          for (const cFreq of chord) {
            const padOsc = this.ctx.createOscillator();
            padOsc.type = pat.padWave;
            padOsc.frequency.setValueAtTime(cFreq, now);
            const padGain = this.ctx.createGain();
            padGain.gain.setValueAtTime(0.001, now);
            padGain.gain.linearRampToValueAtTime(0.11, now + 0.2);
            padGain.gain.exponentialRampToValueAtTime(0.001, now + (meta.tempoMs / 1000) * 3.9);
            padOsc.connect(padGain);
            padGain.connect(this.musicFilter);
            padOsc.start(now);
            padOsc.stop(now + (meta.tempoMs / 1000) * 4.0);
          }
        }

        // 3) Melodic / Haunting Lead voice
        const leadFreq = pat.lead[idx];
        if (leadFreq) {
          const lOsc = this.ctx.createOscillator();
          lOsc.type = pat.leadWave;
          const detuned = pat.creepyDissonance ? leadFreq * (1 + Math.sin(step * 0.8) * 0.004) : leadFreq;
          lOsc.frequency.setValueAtTime(detuned, now);
          const lGain = this.ctx.createGain();
          lGain.gain.setValueAtTime(0.001, now);
          lGain.gain.linearRampToValueAtTime(0.18, now + 0.02);
          lGain.gain.exponentialRampToValueAtTime(0.001, now + (meta.tempoMs / 1000) * 1.45);
          lOsc.connect(lGain);
          lGain.connect(this.musicFilter);
          lOsc.start(now);
          lOsc.stop(now + (meta.tempoMs / 1000) * 1.5);
        }

        // 4) Heartbeat sub pulse for horror/boss tracks
        if (pat.subPulse && idx % 4 === 0) {
          const sub = this.ctx.createOscillator();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(62, now);
          sub.frequency.exponentialRampToValueAtTime(28, now + 0.24);
          const sGain = this.ctx.createGain();
          sGain.gain.setValueAtTime(0.32, now);
          sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
          sub.connect(sGain);
          sGain.connect(this.musicGain);
          sub.start(now);
          sub.stop(now + 0.28);
        }

        // Update animated visualizer levels
        this.equalizerLevels = this.equalizerLevels.map((_, bi) => {
          const base = bassFreq > 0 ? 0.35 : 0.14;
          const mel = leadFreq ? 0.42 : 0.1;
          const wave = Math.abs(Math.sin(step * 0.85 + bi * 0.9)) * 0.35;
          return Math.min(1, base + (bi > 3 ? mel : 0.15) + wave);
        });
      }, meta.tempoMs);
    } catch {
      // Ignore
    }
  }

  private noiseBurst(duration: number, freq: number, q: number, gainPeak: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq, now);
    filter.Q.value = q;

    const gain = ctx.createGain();
    const scaledPeak = Math.max(0.0005, gainPeak * (this.muted ? 0 : this.sfxVolume));
    gain.gain.setValueAtTime(scaledPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  private tone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    const gain = ctx.createGain();
    const scaledPeak = Math.max(0.0005, gainPeak * (this.muted ? 0 : this.sfxVolume));
    gain.gain.setValueAtTime(scaledPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playShoot(weapon: WeaponId): void {
    if (weapon === 'revolver') {
      this.noiseBurst(0.19, 2350, 1.3, 0.26);
      this.tone('triangle', 240, 46, 0.15, 0.24);
      this.tone('sine', 850, 290, 0.04, 0.08);
    } else if (weapon === 'silenced') {
      this.noiseBurst(0.065, 1450, 2.2, 0.11);
      this.tone('sine', 460, 130, 0.055, 0.09);
    } else if (weapon === 'magnum') {
      this.noiseBurst(0.28, 2600, 0.9, 0.36);
      this.tone('sawtooth', 180, 32, 0.24, 0.28);
      this.tone('triangle', 480, 95, 0.11, 0.14, 0.01);
    } else if (weapon === 'smg') {
      this.noiseBurst(0.075, 2250, 1.5, 0.16);
      this.tone('square', 325, 86, 0.055, 0.11);
    } else {
      this.noiseBurst(0.32, 1850, 0.8, 0.34);
      this.tone('sawtooth', 160, 34, 0.25, 0.26);
      // Pump-action rack sound after blast
      this.tone('square', 920, 520, 0.045, 0.055, 0.22);
      this.tone('square', 640, 980, 0.04, 0.05, 0.28);
    }
  }

  public playEmptyClick(): void {
    this.tone('square', 980, 620, 0.035, 0.08);
  }

  public playReload(): void {
    this.tone('triangle', 420, 680, 0.07, 0.08, 0.02);
    this.tone('triangle', 680, 920, 0.06, 0.09, 0.16);
  }

  public playMelee(): void {
    this.noiseBurst(0.09, 950, 1.0, 0.15);
    this.tone('triangle', 260, 80, 0.09, 0.15);
  }

  public playHit(headshot = false): void {
    if (headshot) {
      this.tone('square', 1180, 1760, 0.08, 0.12);
      this.noiseBurst(0.08, 2600, 1.4, 0.15);
    } else {
      this.noiseBurst(0.06, 1100, 1.0, 0.1);
      this.tone('sine', 160, 70, 0.06, 0.1);
    }
  }

  public playArmorRicochet(): void {
    // Crisp metallic bullet deflection ping against Riot Shield / Brute Steel Plate
    this.tone('triangle', 2150, 1340, 0.09, 0.13);
    this.tone('sine', 3100, 1900, 0.07, 0.09, 0.01);
    this.noiseBurst(0.04, 3200, 3.0, 0.11);
  }

  public playZombieHit(zombieType: EnemyType, headshot = false): void {
    const ctx = this.ensureContext();
    if (!ctx) {
      this.playHit(headshot);
      return;
    }

    // 1) Wet organic flesh thud impact
    this.noiseBurst(0.075, headshot ? 2100 : 880, 1.2, headshot ? 0.19 : 0.14);
    this.tone('sine', headshot ? 210 : 128, 52, 0.08, 0.16);

    if (headshot) {
      // Bone/skull crack crunch
      this.noiseBurst(0.09, 2900, 1.4, 0.18);
      this.tone('square', 890, 380, 0.045, 0.1);
    }

    // 2) Authentic layered Zombie vocal throat groan / shriek!
    const now = ctx.currentTime + 0.02;
    const isHeavy = zombieType === 'zombie-brute' || zombieType === 'zombie-bloater' || zombieType === 'zombie-riot';
    const isShriek = zombieType === 'zombie-stalker' || zombieType === 'crimson-mutant';

    const baseStart = isHeavy ? 86 : isShriek ? 235 : 138;
    const baseEnd = isHeavy ? 46 : isShriek ? 125 : 74;
    const dur = headshot ? 0.14 : isHeavy ? 0.28 : 0.21;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(baseStart * (0.94 + Math.random() * 0.12), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(32, baseEnd), now + dur);

    // Sub-harmonic gravel rasp
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(baseStart * 0.52, now);
    sub.frequency.exponentialRampToValueAtTime(Math.max(24, baseEnd * 0.5), now + dur);

    // Throat formant bandpass filter (makes it sound guttural rather than synthetic!)
    const throat = ctx.createBiquadFilter();
    throat.type = 'bandpass';
    throat.frequency.setValueAtTime(isHeavy ? 320 : isShriek ? 760 : 480, now);
    throat.frequency.exponentialRampToValueAtTime(isHeavy ? 180 : 320, now + dur);
    throat.Q.value = 2.6;

    // Route the vocal layer through the same SFX bus scaling as every other
    // procedural effect so mute and sfxVolume apply to zombie throat sounds too.
    const vocalPeak = Math.max(0.0005, (headshot ? 0.13 : 0.17) * (this.muted ? 0 : this.sfxVolume));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vocalPeak, now + 0.022);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(throat);
    sub.connect(throat);
    throat.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + dur + 0.02);
    sub.stop(now + dur + 0.02);
  }

  public playZombieDeath(zombieType: EnemyType): void {
    const isHeavy = zombieType === 'zombie-brute' || zombieType === 'zombie-bloater';
    const startF = isHeavy ? 95 : zombieType === 'zombie-stalker' ? 210 : 145;
    this.tone('sawtooth', startF, 34, isHeavy ? 0.42 : 0.3, 0.14);
    this.noiseBurst(0.14, 340, 0.9, 0.15, );
  }

  public playPlayerHurt(): void {
    this.tone('sawtooth', 140, 52, 0.18, 0.18);
    this.noiseBurst(0.12, 800, 0.8, 0.14);
  }

  public playExplosion(): void {
    this.noiseBurst(0.55, 650, 0.7, 0.34);
    this.tone('sawtooth', 120, 24, 0.45, 0.28);
  }

  public playPickup(): void {
    this.tone('triangle', 540, 880, 0.09, 0.1);
    this.tone('triangle', 880, 1180, 0.09, 0.09, 0.07);
  }

  public playCheckpoint(): void {
    this.tone('sine', 523, 659, 0.15, 0.11, 0);
    this.tone('sine', 784, 1046, 0.22, 0.11, 0.12);
  }

  public playClue(): void {
    this.tone('sine', 440, 660, 0.18, 0.11);
    this.tone('sine', 660, 990, 0.22, 0.1, 0.12);
  }

  public playPuzzleSuccess(): void {
    this.tone('triangle', 392, 523, 0.14, 0.12, 0);
    this.tone('triangle', 523, 659, 0.14, 0.12, 0.1);
    this.tone('triangle', 659, 784, 0.24, 0.14, 0.2);
  }

  public playThunder(): void {
    this.noiseBurst(0.75, 220, 0.5, 0.14);
    this.tone('sine', 62, 32, 0.65, 0.12);
  }

  public playTypewriter(): void {
    this.noiseBurst(0.03, 2400, 1.5, 0.12);
    this.tone('square', 920, 420, 0.03, 0.08, 0.02);
    this.noiseBurst(0.03, 2200, 1.5, 0.12);
    this.tone('sine', 1568, 1568, 0.25, 0.12, 0.18); // Classic carriage bell ding!
  }

  public playPurchase(): void {
    this.tone('triangle', 880, 1318, 0.08, 0.12, 0);
    this.tone('triangle', 1318, 1760, 0.14, 0.11, 0.07);
  }

  public playUpgrade(): void {
    this.tone('square', 440, 660, 0.07, 0.09, 0);
    this.tone('triangle', 660, 990, 0.1, 0.11, 0.06);
    this.tone('sine', 990, 1320, 0.18, 0.12, 0.13);
  }

  public playWaveStart(): void {
    this.tone('sawtooth', 180, 260, 0.35, 0.16, 0);
    this.tone('sawtooth', 260, 320, 0.45, 0.14, 0.22);
  }

  public playWaveClear(): void {
    this.tone('triangle', 440, 554, 0.12, 0.11, 0);
    this.tone('triangle', 554, 659, 0.12, 0.11, 0.1);
    this.tone('triangle', 659, 880, 0.28, 0.13, 0.2);
  }

  public playDoor(open = true): void {
    this.noiseBurst(0.09, open ? 650 : 420, 1.2, 0.14);
    this.tone('triangle', open ? 190 : 280, open ? 320 : 140, 0.11, 0.1, 0.02);
  }

  public playSearch(): void {
    this.noiseBurst(0.07, 1300, 1.0, 0.1);
    this.tone('sine', 520, 780, 0.08, 0.08, 0.04);
  }
}

export const audioEngine = new SoundEngine();
