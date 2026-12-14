import { afterAll, describe, expect, it } from 'vitest';
import { audioEngine } from '../AudioEngine';

type GainCall = { method: string; args: number[] };

class FakeGainParam {
  readonly calls: GainCall[] = [];

  setValueAtTime(value: number, time: number): void {
    this.calls.push({ method: 'setValueAtTime', args: [value, time] });
  }

  linearRampToValueAtTime(value: number, time: number): void {
    this.calls.push({ method: 'linearRampToValueAtTime', args: [value, time] });
  }

  exponentialRampToValueAtTime(value: number, time: number): void {
    this.calls.push({ method: 'exponentialRampToValueAtTime', args: [value, time] });
  }

  setTargetAtTime(value: number, time: number): void {
    this.calls.push({ method: 'setTargetAtTime', args: [value, time] });
  }
}

class FakeGainNode {
  readonly param = new FakeGainParam();
  target: unknown = null;

  get gain(): FakeGainParam {
    return this.param;
  }

  connect(target: unknown): void {
    this.target = target;
  }
}

class FakeFilterNode {
  type = '';
  Q = { value: 0 };
  target: unknown = null;
  frequency = {
    setValueAtTime: (): void => undefined,
    exponentialRampToValueAtTime: (): void => undefined,
  };

  connect(target: unknown): void {
    this.target = target;
  }
}

class FakeOscillatorNode {
  type = '';
  target: unknown = null;
  frequency = {
    setValueAtTime: (): void => undefined,
    exponentialRampToValueAtTime: (): void => undefined,
  };

  connect(target: unknown): void {
    this.target = target;
  }

  start(): void {
    // no-op
  }

  stop(): void {
    // no-op
  }
}

class FakeBufferSourceNode {
  buffer: unknown = null;

  connect(): void {
    // no-op
  }

  start(): void {
    // no-op
  }
}

class FakeAudioContext {
  currentTime = 0;
  state = 'running';
  sampleRate = 44100;
  destination = {};
  readonly filters: FakeFilterNode[] = [];

  createOscillator(): FakeOscillatorNode {
    return new FakeOscillatorNode();
  }

  createBiquadFilter(): FakeFilterNode {
    const filter = new FakeFilterNode();
    this.filters.push(filter);
    return filter;
  }

  createGain(): FakeGainNode {
    return new FakeGainNode();
  }

  createBuffer(_channels: number, length: number): { getChannelData: () => Float32Array } {
    return { getChannelData: () => new Float32Array(length) };
  }

  createBufferSource(): FakeBufferSourceNode {
    return new FakeBufferSourceNode();
  }

  resume(): Promise<void> {
    return Promise.resolve();
  }
}

const fakeWindow = { AudioContext: FakeAudioContext, webkitAudioContext: undefined };
Object.defineProperty(globalThis, 'window', { configurable: true, value: fakeWindow });

afterAll(() => {
  delete (globalThis as { window?: unknown }).window;
});

function vocalPeakForLastHit(): number | undefined {
  const engine = audioEngine as unknown as { ctx: FakeAudioContext };
  const filter = engine.ctx.filters[engine.ctx.filters.length - 1];
  const gain = filter.target as FakeGainNode;
  const ramp = gain.param.calls.find((call) => call.method === 'linearRampToValueAtTime');
  return ramp?.args[0];
}

describe('AudioEngine SFX bus', () => {
  it('scales the zombie vocal layer by sfxVolume and silences it while muted', () => {
    audioEngine.setMuted(false);
    audioEngine.setSfxVolume(0.5);
    audioEngine.playZombieHit('zombie-shambler');
    expect(vocalPeakForLastHit()).toBeCloseTo(0.085, 4);

    const filtersBeforeMute = (audioEngine as unknown as { ctx: FakeAudioContext }).ctx.filters.length;
    audioEngine.setMuted(true);
    audioEngine.playZombieHit('zombie-shambler');
    expect((audioEngine as unknown as { ctx: FakeAudioContext }).ctx.filters.length).toBe(filtersBeforeMute);
    audioEngine.setMuted(false);

    audioEngine.setSfxVolume(1);
    audioEngine.playZombieHit('zombie-shambler');
    expect(vocalPeakForLastHit()).toBeCloseTo(0.17, 4);
  });
});