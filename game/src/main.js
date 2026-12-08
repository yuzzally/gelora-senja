// GELORA SENJA: one job — boot the game and run the loop. It wires input
// to the world, draws each frame, and exposes the live state for playtests.

import { VIEW } from './config.js';
import { createAudio, playClick, playPass, playWhistle, toggleMute } from './audio.js';
import { createInput, moveVector } from './input.js';
import { render } from './render.js';
import { stageShot, markShotReady } from './shots.js';
import {
  createState,
  humanMove,
  humanPass,
  humanShoot,
  humanTackle,
  matchMinute,
  resetPositions,
  startGame,
  step,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 7) || 7;

const state = createState(seed);
const audio = createAudio();
const input = createInput(canvas);

// What the playtest drives and reads. The game never reads this back.
window.__gp = {
  get screen() { return state.screen; },
  get score() { return { ...state.score }; },
  get half() { return state.half; },
  get minute() { return matchMinute(state); },
  get ball() {
    return {
      x: state.ball.x, y: state.ball.y, z: state.ball.z,
      owner: state.ball.owner ? `${state.ball.owner.team}#${state.ball.owner.number}` : null,
      speed: Math.hypot(state.ball.vx, state.ball.vy),
    };
  },
  get controlled() {
    const p = state.controlled;
    return p ? { team: p.team, number: p.number, role: p.role, x: p.x, y: p.y, stamina: p.stamina } : null;
  },
  get players() {
    return state.players.map((p) => ({ team: p.team, number: p.number, role: p.role, x: p.x, y: p.y }));
  },
  get stats() { return JSON.parse(JSON.stringify(state.stats)); },
  get ticker() { return state.ticker; },
  get goalFlash() { return state.goalFlash; },
  get winner() { return state.winner; },
  // Test hooks: the playtest stages real situations through the real code.
  debug: {
    setBall(x, y, vx = 0, vy = 0) {
      state.ball.owner = null;
      state.ball.x = x;
      state.ball.y = y;
      state.ball.vx = vx;
      state.ball.vy = vy;
      state.ball.z = 0;
      state.ball.vz = 0;
    },
    setClock(half, halfElapsed) {
      state.half = half;
      state.halfElapsed = halfElapsed;
      state.kickoffAt = 0;
      state.goalFlash = 0;
    },
    setScore(red, blue) {
      state.score.red = red;
      state.score.blue = blue;
    },
  },
};

input.onKey = (action) => {
  if (action === 'mute') {
    state.muted = toggleMute(audio);
    return;
  }
  if (action === 'restart') {
    if (state.screen !== 'title') {
      playClick(audio);
      startGame(state);
    }
    return;
  }
  if (action === 'start') {
    if (state.screen === 'title') {
      playWhistle(audio, 1);
      startGame(state);
    } else if (state.screen === 'fulltime') {
      playClick(audio);
      startGame(state);
    }
    return;
  }
  if (action === 'pause') {
    if (state.screen === 'play') state.screen = 'paused';
    else if (state.screen === 'paused') state.screen = 'play';
    return;
  }
  if (state.screen !== 'play') return;
  if (action === 'pass') humanPass(state, audio);
  if (action === 'tackle') humanTackle(state);
  if (action === 'shoot') state.shotCharging = true;
};

input.onClick = (x, y) => {
  if (state.screen === 'title') {
    playWhistle(audio, 1);
    startGame(state);
    return;
  }
  if (state.screen === 'fulltime') {
    playClick(audio);
    startGame(state);
    return;
  }
  if (state.screen !== 'play') return;
  // Click on the pitch: shoot toward the cursor (a pass if it is short,
  // a strike if it is far — the ball travels where the mouse points).
  if (state.ball.owner === state.controlled) {
    const dx = x - state.ball.x;
    const dy = y - state.ball.y;
    const power = Math.min(1, Math.hypot(dx, dy) / 500 + 0.25);
    humanShoot(state, power, audio, { x, y });
  }
};

window.addEventListener('keyup', (event) => {
  if (event.code === 'Space' && state.shotCharging) {
    state.shotCharging = false;
    if (state.screen === 'play' && state.ball.owner === state.controlled) {
      const power = Math.min(1, 0.25 + state.shotCharge / 0.9);
      humanShoot(state, power, audio);
    }
    state.shotCharge = 0;
  }
});

// A staged screenshot: freeze the world in its frame, paint once, signal.
const staged = stageShot(state, params);
if (staged) {
  render(ctx, state);
  markShotReady();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!staged) {
    const mv = moveVector(input);
    state.sprinting = input.keys.has('sprint');
    if (state.screen === 'play') {
      if (state.shotCharging) state.shotCharge += dt;
      humanMove(state, mv.x, mv.y, state.sprinting, dt);
      if (input.keys.has('shoot') && !state.shotCharging) state.shotCharging = true;
    }
    step(state, dt, audio);
    render(ctx, state);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
