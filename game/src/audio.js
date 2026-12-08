// GELORA SENJA: one job — every sound, synthesised in WebAudio.
// No audio files: whistle, kick, cheer, click and the full-time horn are
// all oscillators and filtered noise, made fresh at boot.

export function createAudio() {
  return {
    ctx: null,
    muted: false,
    master: null,
  };
}

function ensure(audio) {
  if (audio.ctx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
  } catch {
    return false;
  }
  return true;
}

function tone(audio, freq, seconds, type, gain, when = 0, slideTo = null) {
  if (!ensure(audio) || audio.muted) return;
  const t0 = audio.ctx.currentTime + when;
  const osc = audio.ctx.createOscillator();
  const g = audio.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(g);
  g.connect(audio.master);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.05);
}

function noiseBurst(audio, seconds, gain, filterFreq, when = 0) {
  if (!ensure(audio) || audio.muted) return;
  const t0 = audio.ctx.currentTime + when;
  const len = Math.max(1, Math.floor(audio.ctx.sampleRate * seconds));
  const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = audio.ctx.createBufferSource();
  src.buffer = buffer;
  const filter = audio.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.7;
  const g = audio.ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  src.connect(filter);
  filter.connect(g);
  g.connect(audio.master);
  src.start(t0);
}

// A boot being kicked: low thump, pitch falls with power.
export function playKick(audio, power = 0.5) {
  tone(audio, 150 + power * 60, 0.12, 'sine', 0.5 + power * 0.4, 0, 55);
  noiseBurst(audio, 0.06, 0.2, 900);
}

// A pass: a short soft tap.
export function playPass(audio) {
  tone(audio, 210, 0.07, 'triangle', 0.28, 0, 120);
}

// The referee's whistle: two blasts, or three short ones at full time.
export function playWhistle(audio, blasts = 2) {
  for (let i = 0; i < blasts; i += 1) {
    tone(audio, 2350, 0.22, 'square', 0.12, i * 0.3);
    tone(audio, 2480, 0.22, 'square', 0.08, i * 0.3);
  }
}

// The crowd roars when the ball crosses the line.
export function playCheer(audio) {
  noiseBurst(audio, 1.6, 0.5, 700);
  noiseBurst(audio, 1.1, 0.3, 1400, 0.08);
  tone(audio, 523, 0.5, 'sine', 0.06, 0.05, 784);
}

// The crowd's disappointed sigh when a shot misses.
export function playGroan(audio) {
  noiseBurst(audio, 0.7, 0.22, 420);
}

// A UI click.
export function playClick(audio) {
  tone(audio, 660, 0.05, 'sine', 0.2);
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  return audio.muted;
}
