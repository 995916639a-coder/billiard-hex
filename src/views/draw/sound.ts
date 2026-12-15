import type { Tier } from "../../function/game";

let audio: AudioContext | undefined;
let current: GainNode | undefined;
let enabled = true;

export function soundEnabled() {
  return enabled;
}

function fadeOut() {
  if (!audio || !current) return;
  current.gain.setTargetAtTime(0, audio.currentTime, .012);
  current = undefined;
}

export function setSound(value: boolean) {
  enabled = value;
  if (!value) fadeOut();
  else playCue("ready", ["gold"]);
}

// Triggered only by a tap. Each cue gets its own bus so a fast pick can interrupt the deal.
export function playCue(cue: "deal" | "pick" | "ready", tiers: readonly Tier[]) {
  if (!enabled || !window.AudioContext) return;
  try {
    const ctx = audio ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    fadeOut();
    const bus = current = ctx.createGain();
    bus.gain.value = .52;
    bus.connect(ctx.destination);
    const start = ctx.currentTime;

    function note(at: number, hz: number, volume: number, length: number, endHz = hz, attack = .005) {
      const t = start + at;
      const source = ctx.createOscillator();
      const envelope = ctx.createGain();
      source.frequency.setValueAtTime(hz, t);
      source.frequency.exponentialRampToValueAtTime(endHz, t + length * .55);
      envelope.gain.setValueAtTime(0, t);
      envelope.gain.linearRampToValueAtTime(volume, t + attack);
      envelope.gain.exponentialRampToValueAtTime(.0001, t + length);
      source.connect(envelope).connect(bus);
      source.start(t);
      source.stop(t + length);
    }

    function chime(at: number, hz: number, strength: number) {
      note(at, hz, .23 * strength, 1.15);
      note(at, hz * 2.007, .105 * strength, .73);
      note(at, hz * 3.83, .057 * strength, .3);
      note(at + .092, hz * 1.498, .08 * strength, 1.35, hz * 1.5, .028);
    }

    if (cue === "ready") {
      chime(0, 660, .5);
      return;
    }

    const pick = cue === "pick";
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .52), ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const wind = ctx.createBufferSource();
    wind.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(pick ? 3600 : 300, start);
    filter.frequency.exponentialRampToValueAtTime(pick ? 260 : 2400, start + .36);
    const air = ctx.createGain();
    air.gain.setValueAtTime(0, start);
    air.gain.linearRampToValueAtTime(.49, start + (pick ? .012 : .15));
    air.gain.exponentialRampToValueAtTime(.0001, start + .51);
    wind.connect(filter).connect(air).connect(bus);
    wind.start(start);

    const resonance = { silver: 440, gold: 554.37, prismatic: 659.25 };
    if (pick) {
      const root = resonance[tiers[0]];
      note(0, 198, .8, .41, 44);
      note(.025, 330, .38, .25, 86);
      chime(.045, root, 1);
      chime(.15, root * 1.5, .68);
      chime(.245, root * 2, .44);
      note(.19, root / 2, .22, 1.35, root / 2, .08);
    } else {
      note(.12, 150, .48, .39, 52);
      tiers.forEach((tier, i) => chime(.14 + i * .115, resonance[tier] * [1, 1.25, 1.5][i], .61));
    }
  } catch {
    // A WebView without audio output must still allow drawing and selecting cards.
  }
}
