// audio.js — tiny WebAudio voice for Lantern Tide: cast whoosh, nibble blip,
// bite alarm, reel clicks, splash and the landed chime. No audio files.

let ctx = null;
let master = null;

export function wakeAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, lowpass) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.18, 2400); tone(520, 0.3, 'sine', 0.05, 180); },
  plop() { tone(340, 0.16, 'sine', 0.16, 90); noiseBurst(0.12, 0.1, 900); },
  nibble() { tone(880, 0.07, 'triangle', 0.08); },
  bite() { tone(1175, 0.12, 'square', 0.07); setTimeout(() => tone(1568, 0.18, 'square', 0.07), 90); },
  strike() { noiseBurst(0.2, 0.22, 1600); tone(220, 0.2, 'sawtooth', 0.05, 440); },
  reelTick() { tone(1900, 0.03, 'square', 0.025); },
  splash(big) { noiseBurst(big ? 0.5 : 0.25, big ? 0.3 : 0.16, 1100); },
  snap() { noiseBurst(0.08, 0.3, 4000); tone(1400, 0.25, 'sawtooth', 0.08, 300); },
  landed() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'triangle', 0.12), i * 95)); },
  coin() { tone(1568, 0.09, 'square', 0.05); setTimeout(() => tone(2093, 0.16, 'square', 0.05), 70); },
  denied() { tone(196, 0.18, 'square', 0.06); },
};
