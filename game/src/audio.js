// audio.js — gentle generated sounds: waves, chimes, footsteps.
// WebAudio oscillators only, no audio files, starts on first input.

let ctx = null;
let master = null;

export function initAudio() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    startWaves();
  } catch (err) {
    ctx = null;
  }
}

function tone(freq, dur, type = 'sine', gain = 0.5, slideTo = null) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(g); g.connect(master);
  osc.start(); osc.stop(ctx.currentTime + dur);
}

// Looping filtered noise that breathes like surf on the beach.
function startWaves() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.03;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(); lfo.start();
}

export function chimeLantern() {
  [660, 880, 1108, 1318].forEach((f, i) => {
    setTimeout(() => tone(f, 0.9, 'sine', 0.4), i * 130);
  });
}

export function blipCollect() { tone(990, 0.16, 'triangle', 0.35, 1480); }
export function thudStep() { tone(120, 0.07, 'sine', 0.12, 80); }
export function splashBoard() { tone(320, 0.35, 'sine', 0.3, 140); }
export function fanfareVictory() {
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) => {
    setTimeout(() => tone(f, 0.7, 'triangle', 0.4), i * 170);
  });
}
