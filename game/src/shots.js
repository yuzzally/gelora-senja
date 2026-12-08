// GELORA SENJA: one job — deterministic screenshot staging.
// Read ?shot=cover|attack|goal|fulltime&seed=7 and put the game into the
// exact frame each screenshot needs, then the boot raises __shotReady.
// The game itself never depends on this file for play; it only stages states.

import { PITCH } from './config.js';
import { startGame } from './world.js';

// Put a player at an exact spot, facing a direction.
function place(state, team, role, x, y, facing = 0) {
  const p = state.players.find((q) => q.team === team && q.role === role);
  if (!p) return null;
  p.x = x;
  p.y = y;
  p.facing = facing;
  p.stamina = 100;
  return p;
}

function putBall(state, x, y, owner = null) {
  state.ball.x = x;
  state.ball.y = y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = owner;
  if (owner) state.ball.lastTouch = owner;
}

export function stageShot(state, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  state.time = 1.234;
  state.frozen = true;
  startGame(state);
  state.kickoffAt = 0; // staged mid-match frames are never a kick-off
  state.showHints = false;
  const midY = (PITCH.top + PITCH.bottom) / 2;

  if (shot === 'cover') {
    // The cover must show everything at once: the marked pitch, both goals,
    // both teams in red and blue, the ball mid-pass, and the scoreboard with
    // the clock — a match in full flow at 34 minutes, Gelora 1-0 up.
    state.halfElapsed = 34 * 2; // 34 match minutes into the first half
    state.score = { red: 1, blue: 0 };
    state.ticker = "34' — Gelora lead the derby 1-0. Samudra press for an equaliser.";
    place(state, 'red', 'FW', 760, 330, 0);
    place(state, 'red', 'MF', 640, 420, -0.4);
    place(state, 'red', 'DF', 420, 250, 0.3);
    place(state, 'red', 'DF', 430, 510, 0);
    place(state, 'red', 'GK', 128, midY, 0);
    place(state, 'blue', 'FW', 700, 470, Math.PI);
    place(state, 'blue', 'MF', 860, 330, Math.PI);
    place(state, 'blue', 'DF', 950, 250, Math.PI);
    place(state, 'blue', 'DF', 960, 500, Math.PI);
    place(state, 'blue', 'GK', 1152, midY - 20, Math.PI);
    const mf = state.players.find((p) => p.team === 'red' && p.role === 'MF');
    putBall(state, 700, 390); // loose, mid-pass between the midfielder and the striker
    state.controlled = mf;
    state.excitement = 0.55;
  } else if (shot === 'attack') {
    // The shot on goal, second half: red now attacks the LEFT goal, so the
    // striker winds up at the edge of the left box while Samudra's keeper
    // dives across and the crowd gets to its feet.
    state.half = 2;
    state.halfElapsed = 44; // 67 match minutes (45 + 22)
    state.score = { red: 1, blue: 0 };
    state.ticker = "67' — Gelora's number 9 shapes to shoot! The keeper comes off his line...";
    place(state, 'red', 'FW', 270, 360, Math.PI);
    place(state, 'red', 'MF', 400, 300, Math.PI);
    place(state, 'red', 'DF', 580, 480, Math.PI);
    place(state, 'red', 'DF', 640, 220, Math.PI);
    place(state, 'red', 'GK', 1152, midY, Math.PI);
    place(state, 'blue', 'GK', 130, 340, 0);
    place(state, 'blue', 'DF', 250, 260, 0);
    place(state, 'blue', 'DF', 240, 480, 0);
    place(state, 'blue', 'MF', 380, 440, 0);
    place(state, 'blue', 'FW', 500, 380, 0);
    const fw = state.players.find((p) => p.team === 'red' && p.role === 'FW');
    putBall(state, 254, 360, fw);
    state.controlled = fw;
    state.shotCharging = true;
    state.shotCharge = 0.6;
    state.excitement = 0.8;
  } else if (shot === 'goal') {
    // The moment after the ball crosses the line: GOOOL! on the board,
    // the crowd jumping, Gelora 2-1 up with twelve minutes to play.
    state.half = 2;
    state.halfElapsed = 66; // 78 match minutes
    state.score = { red: 2, blue: 1 };
    state.goalFlash = 2.2;
    state.goalScorer = 'red';
    state.ticker = "GOOOL! Gelora Merah restore the lead — 2-1, twelve minutes left!";
    state.excitement = 1;
    place(state, 'red', 'FW', 180, 350, 0.5);
    place(state, 'red', 'MF', 400, 300, 0);
    place(state, 'red', 'DF', 580, 480, 0);
    place(state, 'red', 'DF', 640, 220, 0);
    place(state, 'red', 'GK', 1152, midY, Math.PI);
    place(state, 'blue', 'GK', 130, 420, 0);
    place(state, 'blue', 'DF', 280, 260, 0);
    place(state, 'blue', 'DF', 260, 500, 0);
    place(state, 'blue', 'MF', 400, 440, 0);
    place(state, 'blue', 'FW', 520, 380, 0);
    putBall(state, PITCH.left - 8, midY + 6); // resting in the left net, past the line
    state.ball.z = 0;
  } else if (shot === 'fulltime') {
    // The end of the match: the full-time panel, the final score and the
    // match stats — proof the game can end.
    state.half = 2;
    state.halfElapsed = 90;
    state.score = { red: 2, blue: 1 };
    state.screen = 'fulltime';
    state.winner = 'red';
    state.stats = {
      red: { shots: 9, passes: 74, possession: 96 },
      blue: { shots: 6, passes: 58, possession: 84 },
    };
    state.ticker = 'Peluit panjang! Gelora Merah win the derby 2-1.';
    place(state, 'red', 'FW', 760, 330, 0);
    place(state, 'red', 'MF', 640, 420, -0.4);
    place(state, 'red', 'DF', 420, 250, 0.3);
    place(state, 'red', 'DF', 430, 510, 0);
    place(state, 'red', 'GK', 128, midY, 0);
    place(state, 'blue', 'FW', 700, 470, Math.PI);
    place(state, 'blue', 'MF', 860, 330, Math.PI);
    place(state, 'blue', 'DF', 950, 250, Math.PI);
    place(state, 'blue', 'DF', 960, 500, Math.PI);
    place(state, 'blue', 'GK', 1152, midY - 20, Math.PI);
    putBall(state, 640, 380);
  }
  return true;
}

// Raise the ready flag after the staged frame has painted.
export function markShotReady() {
  window.__shotReady = true;
}
