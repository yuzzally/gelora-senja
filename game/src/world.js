// GELORA SENJA: one job — the match itself. State, physics, AI, goals,
// the clock, stamina and the stats. Rendering never lives here.

import { AI, CROWD, FORMATION, MATCH, PHYSICS, PITCH, TEAMS } from './config.js';
import { mulberry32 } from './random.js';
import { playCheer, playGroan, playKick, playPass, playWhistle } from './audio.js';

export function goalX(team, half) {
  // Which end a team attacks: red attacks right in half 1, left in half 2.
  const attacksRight = team === 'red' ? half === 1 : half === 2;
  return attacksRight ? PITCH.right : PITCH.left;
}

export function ownGoalX(team, half) {
  return team === 'red'
    ? (half === 1 ? PITCH.left : PITCH.right)
    : (half === 1 ? PITCH.right : PITCH.left);
}

function makePlayer(team, index, half) {
  const def = FORMATION[index];
  const home = ownGoalX(team, half);
  const x = home === PITCH.left
    ? PITCH.left + (PITCH.right - PITCH.left) * def.spot[0]
    : PITCH.right - (PITCH.right - PITCH.left) * def.spot[0];
  return {
    team,
    index,
    role: def.role,
    number: def.number,
    x,
    y: PITCH.top + (PITCH.bottom - PITCH.top) * def.spot[1],
    vx: 0,
    vy: 0,
    facing: team === 'red' ? 0 : Math.PI,
    stamina: 100,
    tackleAt: -10,
    thinkAt: Math.random() * AI.thinkEvery,
    target: null,
    speed: 0,
  };
}

export function createState(seed = 7) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    screen: 'title', // title | play | paused | halftime | fulltime
    time: 0,
    frozen: false,
    elapsed: 0, // real seconds of play in the current half
    half: 1,
    halfElapsed: 0,
    score: { red: 0, blue: 0 },
    stats: {
      red: { shots: 0, passes: 0, possession: 0 },
      blue: { shots: 0, passes: 0, possession: 0 },
    },
    players: [],
    ball: { x: 640, y: 380, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: null },
    controlled: null, // the red player the human drives
    goalFlash: 0, // seconds left of the GOAL! banner
    goalScorer: null,
    kickoffAt: 0, // seconds left of the kick-off reset
    halftimeAt: 0,
    ticker: 'Selamat datang di Gelora Senja — derby 5 lawan 5 di bawah lampu sorot.',
    tickerAt: 0,
    excitement: 0.25, // crowd energy 0..1
    shotCharge: 0, // seconds Space has been held
    shotCharging: false,
    winner: null,
    muted: false,
    showHints: true,
    shotName: null,
  };
  resetPositions(state);
  state.controlled = nearestToBall(state, 'red');
  return state;
}

export function resetPositions(state, kickoffTeam = 'red') {
  state.players = [];
  for (let i = 0; i < FORMATION.length; i += 1) {
    state.players.push(makePlayer('red', i, state.half));
    state.players.push(makePlayer('blue', i, state.half));
  }
  state.ball.x = (PITCH.left + PITCH.right) / 2;
  state.ball.y = (PITCH.top + PITCH.bottom) / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = null;
  state.ball.lastTouch = null;
  state.kickoffTeam = kickoffTeam;
  state.kickoffAt = MATCH.kickoffSeconds;
  // The kick-off team puts a striker on the ball.
  const striker = state.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  if (striker) {
    striker.x = state.ball.x - (kickoffTeam === 'red' ? 26 : -26);
    striker.y = state.ball.y;
    state.ball.owner = striker;
    state.ball.lastTouch = striker;
    state.controlled = striker;
  }
  // The other team must stay outside the centre circle, like a real
  // kick-off: nobody crowds the ball, so no instant pass or tackle.
  const cx = (PITCH.left + PITCH.right) / 2;
  const cy = (PITCH.top + PITCH.bottom) / 2;
  for (const p of state.players) {
    if (p.team === kickoffTeam) continue;
    const dx = p.x - cx;
    const dy = p.y - cy;
    const d = Math.hypot(dx, dy);
    if (d < 130 && d > 0.01) {
      p.x = cx + (dx / d) * 130;
      p.y = cy + (dy / d) * 130;
      clampToPitch(p);
    }
  }
}

export function startGame(state) {
  state.screen = 'play';
  state.elapsed = 0;
  state.halfElapsed = 0;
  state.half = 1;
  state.score = { red: 0, blue: 0 };
  state.stats = {
    red: { shots: 0, passes: 0, possession: 0 },
    blue: { shots: 0, passes: 0, possession: 0 },
  };
  state.goalFlash = 0;
  state.winner = null;
  state.ticker = 'Kick-off! Gelora Merah memulai derby dari tengah lapangan.';
  resetPositions(state, 'red');
}

export function matchMinute(state) {
  const total = (state.half - 1) * MATCH.halfAt + (state.halfElapsed / MATCH.realSeconds) * MATCH.matchMinutes;
  return Math.min(MATCH.matchMinutes, Math.floor(total));
}

export function nearestToBall(state, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (team && p.team !== team) continue;
    const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function formationSpot(state, player) {
  const def = FORMATION[player.index];
  const home = ownGoalX(player.team, state.half);
  const x = home === PITCH.left
    ? PITCH.left + (PITCH.right - PITCH.left) * def.spot[0]
    : PITCH.right - (PITCH.right - PITCH.left) * def.spot[0];
  const y = PITCH.top + (PITCH.bottom - PITCH.top) * def.spot[1];
  return { x, y };
}

function clampToPitch(p, margin = PHYSICS.playerRadius) {
  p.x = Math.max(PITCH.left + margin, Math.min(PITCH.right - margin, p.x));
  p.y = Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) return 0;
  const step = Math.min(d, speed * dt);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.facing = Math.atan2(dy, dx);
  return step / dt;
}

function ballSpeed(state) {
  return Math.hypot(state.ball.vx, state.ball.vy);
}

export function giveBall(state, player) {
  state.ball.owner = player;
  state.ball.lastTouch = player;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
}

function looseBall(state, vx, vy, vz = 0) {
  state.ball.owner = null;
  state.ball.vx = vx;
  state.ball.vy = vy;
  state.ball.vz = vz;
}

export function passBall(state, from, target) {
  const dx = target.x - state.ball.x;
  const dy = target.y - state.ball.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const lead = 0.25; // lead the receiver slightly
  const tx = target.x + (target.vx || 0) * lead;
  const ty = target.y + (target.vy || 0) * lead;
  const ddx = tx - state.ball.x;
  const ddy = ty - state.ball.y;
  const dd = Math.max(1, Math.hypot(ddx, ddy));
  const speed = Math.min(PHYSICS.passSpeed, 260 + d * 1.1);
  looseBall(state, (ddx / dd) * speed, (ddy / dd) * speed);
  state.ball.lastTouch = from;
  state.stats[from.team].passes += 1;
  from.facing = Math.atan2(ddy, ddx);
}

function bestPassTarget(state, from) {
  let best = null;
  let bestScore = -Infinity;
  for (const p of state.players) {
    if (p.team !== from.team || p === from) continue;
    const dx = p.x - from.x;
    const dy = p.y - from.y;
    const d = Math.hypot(dx, dy);
    const towardGoal = Math.cos(Math.atan2(dy, dx) - from.facing);
    // Prefer a team-mate ahead of the ball, in space, in the facing cone.
    const nearestFoe = Math.min(...state.players.filter((q) => q.team !== from.team).map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
    const score = towardGoal * 2 + nearestFoe / 100 - d / 400;
    if (score > bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}

export function shootBall(state, from, power, audio) {
  const gx = goalX(from.team, state.half);
  const gy = (PITCH.top + PITCH.bottom) / 2;
  // Aim inside the mouth, biased by how long the shot was charged.
  const spread = (1 - power) * 34;
  const aimY = gy + (state.rng() * 2 - 1) * (PITCH.goalHalf - 12 - spread * 0);
  const dx = gx - state.ball.x;
  const dy = aimY - state.ball.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const speed = 380 + power * (PHYSICS.shotSpeed - 380);
  looseBall(state, (dx / d) * speed, (dy / d) * speed, 90 + power * 160);
  state.ball.lastTouch = from;
  state.stats[from.team].shots += 1;
  from.facing = Math.atan2(dy, dx);
  if (audio) playKick(audio, power);
}

function shootTowardPoint(state, from, tx, ty, power, audio) {
  const dx = tx - state.ball.x;
  const dy = ty - state.ball.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const speed = 380 + power * (PHYSICS.shotSpeed - 380);
  looseBall(state, (dx / d) * speed, (dy / d) * speed, 60 + power * 120);
  state.ball.lastTouch = from;
  state.stats[from.team].shots += 1;
  from.facing = Math.atan2(dy, dx);
  if (audio) playKick(audio, power);
}

function tackle(state, defender, carrier) {
  if (state.time - defender.tackleAt < PHYSICS.tackleCooldown) return;
  defender.tackleAt = state.time;
  const angle = state.rng() * Math.PI * 2;
  const speed = 260 + state.rng() * 120;
  looseBall(state, Math.cos(angle) * speed, Math.sin(angle) * speed);
  state.ticker = `${nameOf(defender)} merebut bola dari ${nameOf(carrier)}!`;
}

function nameOf(player) {
  return `${TEAMS[player.team].name} #${player.number}`;
}

function setTicker(state, text) {
  state.ticker = text;
  state.tickerAt = state.time;
}

// ---- human input: called from input.js via main.js each frame ----

export function humanMove(state, mx, my, sprinting, dt) {
  const p = state.controlled;
  if (!p || state.screen !== 'play') return;
  const speed = sprinting && p.stamina > 1 ? PHYSICS.sprintSpeed : PHYSICS.playerSpeed;
  const tired = p.stamina < 25 ? 0.82 : 1;
  // Aim well past the player: moveToward stops within 2px of its target.
  p.speed = moveToward(p, p.x + mx * 100, p.y + my * 100, speed * tired, dt);
  if (mx !== 0 || my !== 0) p.facing = Math.atan2(my, mx);
  if (sprinting && (mx !== 0 || my !== 0)) {
    p.stamina = Math.max(0, p.stamina - PHYSICS.sprintDrain * dt);
  }
  clampToPitch(p);
}

export function humanPass(state, audio) {
  const p = state.controlled;
  if (!p || state.screen !== 'play' || state.ball.owner !== p) return false;
  const target = bestPassTarget(state, p);
  if (!target) return false;
  passBall(state, p, target);
  if (audio) playPass(audio);
  return true;
}

export function humanShoot(state, power, audio, point = null) {
  const p = state.controlled;
  if (!p || state.screen !== 'play' || state.ball.owner !== p) return false;
  if (point) shootTowardPoint(state, p, point.x, point.y, power, audio);
  else shootBall(state, p, power, audio);
  return true;
}

export function humanTackle(state) {
  const p = state.controlled;
  if (!p || state.screen !== 'play' || state.ball.owner === p) return;
  const carrier = state.ball.owner;
  if (!carrier || carrier.team === p.team) return;
  const d = Math.hypot(carrier.x - p.x, carrier.y - p.y);
  if (d < PHYSICS.tackleRadius + 6) tackle(state, p, carrier);
}

// ---- the goal, the clock and the end of the match ----

function registerGoal(state, team, audio) {
  state.score[team] += 1;
  state.goalFlash = MATCH.goalCelebrateSeconds;
  state.goalScorer = team;
  state.excitement = 1;
  const other = team === 'red' ? 'blue' : 'red';
  setTicker(state, `GOOOL! ${TEAMS[team].full} mencetak gol! Skor ${state.score.red} - ${state.score.blue}.`);
  if (audio) {
    playCheer(audio);
    playWhistle(audio, 1);
  }
  state.ball.owner = null;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.kickoffAt = MATCH.goalCelebrateSeconds;
  state.kickoffTeam = other;
}

function endHalf(state, audio) {
  if (state.half === 1) {
    state.screen = 'halftime';
    state.halftimeAt = MATCH.halftimeSeconds;
    state.half = 2;
    setTicker(state, 'Babak pertama usai — istirahat sejenak, kedua tim bertukar sisi.');
    if (audio) playWhistle(audio, 2);
  } else {
    state.screen = 'fulltime';
    state.winner = state.score.red === state.score.blue
      ? null
      : (state.score.red > state.score.blue ? 'red' : 'blue');
    setTicker(state, state.winner
      ? `Peluit panjang! ${TEAMS[state.winner].full} memenangi derby ${state.score.red} - ${state.score.blue}.`
      : `Peluit panjang! Derby berakhir imbang ${state.score.red} - ${state.score.blue}.`);
    if (audio) playWhistle(audio, 3);
  }
}

// ---- AI: one decision per think tick, steering every frame ----

function aiThink(state, p, dt) {
  const ball = state.ball;
  const carrier = ball.owner;
  const gx = goalX(p.team, state.half);
  const gy = (PITCH.top + PITCH.bottom) / 2;
  const ownGx = ownGoalX(p.team, state.half);
  const distBall = Math.hypot(p.x - ball.x, p.y - ball.y);
  const isKeeper = p.role === 'GK';

  if (isKeeper) {
    // The keeper shadows the ball along the goal line and dives at shots.
    const ty = Math.max(PITCH.top + 30, Math.min(PITCH.bottom - 30,
      (PITCH.top + PITCH.bottom) / 2 + (ball.y - (PITCH.top + PITCH.bottom) / 2) * 0.55));
    const kx = ownGx === PITCH.left ? PITCH.left + AI.keeperLine : PITCH.right - AI.keeperLine;
    let speed = PHYSICS.playerSpeed * 0.9;
    if (!carrier && ballSpeed(state) > 420) speed = PHYSICS.sprintSpeed; // diving at a shot
    p.speed = moveToward(p, kx, ty, speed, dt);
    clampToPitch(p);
    return;
  }

  if (carrier === p) {
    // With the ball: drive at the goal, shoot in range, pass when pressed.
    const dGoal = Math.hypot(gx - p.x, gy - p.y);
    const nearestFoe = Math.min(...state.players.filter((q) => q.team !== p.team)
      .map((q) => Math.hypot(q.x - p.x, q.y - p.y)));
    if (dGoal < AI.shootDistance && Math.abs(p.y - gy) < 200) {
      shootBall(state, p, 0.55 + state.rng() * 0.45, null);
      return;
    }
    if (nearestFoe < AI.passWhenPressed) {
      const target = bestPassTarget(state, p);
      if (target) {
        passBall(state, p, target);
        return;
      }
    }
    p.speed = moveToward(p, gx, gy + (p.y - gy) * 0.4, PHYSICS.playerSpeed * 0.92, dt);
    clampToPitch(p);
    return;
  }

  if (carrier && carrier.team === p.team) {
    // A team-mate has it: spread out, offer a lane, stay ahead of the ball.
    const spot = formationSpot(state, p);
    const ahead = goalX(p.team, state.half) === PITCH.right ? 1 : -1;
    const tx = Math.max(PITCH.left + 40, Math.min(PITCH.right - 40, spot.x + ahead * 70));
    const ty = Math.max(PITCH.top + 30, Math.min(PITCH.bottom - 30, spot.y + (ball.y - spot.y) * 0.25));
    // Do not crowd the carrier.
    const dCarrier = Math.hypot(p.x - carrier.x, p.y - carrier.y);
    const fx = dCarrier < AI.supportDistance ? tx + (p.x - carrier.x) * 0.6 : tx;
    const fy = dCarrier < AI.supportDistance ? ty + (p.y - carrier.y) * 0.6 : ty;
    p.speed = moveToward(p, fx, fy, PHYSICS.playerSpeed * 0.85, dt);
    clampToPitch(p);
    return;
  }

  // The other team has it, or the ball is loose: press and win it back.
  const closestMate = state.players
    .filter((q) => q.team === p.team && q.role !== 'GK')
    .reduce((best, q) => (Math.hypot(q.x - ball.x, q.y - ball.y) < Math.hypot(best.x - ball.x, best.y - ball.y) ? q : best), p);
  if (closestMate === p || distBall < AI.pressDistance) {
    p.speed = moveToward(p, ball.x, ball.y, PHYSICS.sprintSpeed * 0.92, dt);
    if (carrier && carrier.team !== p.team && distBall < PHYSICS.tackleRadius) {
      tackle(state, p, carrier);
    }
  } else {
    // Second wave: fall back toward our goal, goal-side of the ball.
    const spot = formationSpot(state, p);
    const gx2 = ownGoalX(p.team, state.half);
    const tx = spot.x * 0.6 + gx2 * 0.4 + (ball.x - spot.x) * 0.2;
    const ty = spot.y * 0.7 + ball.y * 0.3;
    p.speed = moveToward(p, tx, ty, PHYSICS.playerSpeed * 0.8, dt);
  }
  clampToPitch(p);
}

// ---- the frame step ----

export function step(state, dt, audio) {
  if (state.frozen) return;
  state.time += dt;
  if (state.screen === 'title' || state.screen === 'fulltime') {
    // Idle drift behind the panels: the crowd still breathes.
    state.excitement = Math.max(0.2, state.excitement - CROWD.excitementDecay * dt * 0.2);
    return;
  }
  if (state.screen === 'paused') return;
  if (state.screen === 'halftime') {
    state.halftimeAt -= dt;
    if (state.halftimeAt <= 0) {
      state.screen = 'play';
      state.halfElapsed = 0;
      resetPositions(state, 'blue');
      if (audio) playWhistle(audio, 1);
    }
    return;
  }

  // The match clock runs only while the ball is live.
  if (state.kickoffAt > 0) {
    state.kickoffAt -= dt;
  } else {
    state.halfElapsed += dt;
    state.elapsed += dt;
    const halfEnd = (MATCH.realSeconds / 2);
    if (state.halfElapsed >= halfEnd) {
      state.halfElapsed = halfEnd;
      endHalf(state, audio);
      if (state.screen !== 'play') return;
    }
  }

  if (state.goalFlash > 0) {
    state.goalFlash -= dt;
    if (state.goalFlash <= 0 && state.kickoffAt <= 0) {
      resetPositions(state, state.kickoffTeam || 'blue');
    }
  }
  state.excitement = Math.max(0.22, state.excitement - 0.25 * dt);

  const carrier = state.ball.owner;
  if (carrier) {
    state.stats[carrier.team].possession += dt;
    // The ball rides ahead of its carrier.
    const bx = carrier.x + Math.cos(carrier.facing) * PHYSICS.dribbleOffset;
    const by = carrier.y + Math.sin(carrier.facing) * PHYSICS.dribbleOffset;
    state.ball.x = Math.max(PITCH.left + 4, Math.min(PITCH.right - 4, bx));
    state.ball.y = Math.max(PITCH.top + 4, Math.min(PITCH.bottom - 4, by));
  } else {
    // A loose ball: friction, walls, and the goal mouths.
    const damp = Math.exp(-PHYSICS.ballFriction * dt);
    state.ball.vx *= damp;
    state.ball.vy *= damp;
    state.ball.x += state.ball.vx * dt;
    state.ball.y += state.ball.vy * dt;
    if (state.ball.z > 0 || state.ball.vz > 0) {
      state.ball.vz -= 520 * dt;
      state.ball.z += state.ball.vz * dt;
      if (state.ball.z <= 0) {
        state.ball.z = 0;
        state.ball.vz = 0;
      }
    }
    const cy = (PITCH.top + PITCH.bottom) / 2;
    const inMouth = Math.abs(state.ball.y - cy) < PITCH.goalHalf;
    // Goal line: inside the mouth the ball flies in, outside it bounces.
    // Which team scores depends on the half: the sides swap at half-time.
    if (state.ball.x < PITCH.left) {
      if (inMouth && state.ball.vx < 0) {
        registerGoal(state, state.half === 1 ? 'blue' : 'red', audio);
        return;
      }
      state.ball.x = PITCH.left;
      state.ball.vx = Math.abs(state.ball.vx) * 0.55;
    }
    if (state.ball.x > PITCH.right) {
      if (inMouth && state.ball.vx > 0) {
        registerGoal(state, state.half === 1 ? 'red' : 'blue', audio);
        return;
      }
      state.ball.x = PITCH.right;
      state.ball.vx = -Math.abs(state.ball.vx) * 0.55;
    }
    if (state.ball.y < PITCH.top) {
      state.ball.y = PITCH.top;
      state.ball.vy = Math.abs(state.ball.vy) * 0.55;
    }
    if (state.ball.y > PITCH.bottom) {
      state.ball.y = PITCH.bottom;
      state.ball.vy = -Math.abs(state.ball.vy) * 0.55;
    }
    if (ballSpeed(state) < 8) {
      state.ball.vx = 0;
      state.ball.vy = 0;
    }
    // Anyone close enough traps a catchable loose ball.
    if (state.ball.z === 0) {
      let best = null;
      let bestD = Infinity;
      for (const p of state.players) {
        const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      const keeper = best && best.role === 'GK';
      const radius = keeper ? PHYSICS.keeperCatchRadius : PHYSICS.controlRadius;
      const maxSpeed = keeper ? PHYSICS.keeperCatchMaxSpeed : PHYSICS.controlMaxSpeed;
      if (best && bestD < radius && ballSpeed(state) < maxSpeed) {
        giveBall(state, best);
        if (keeper) {
          // A keeper who catches it distributes up the pitch after a beat.
          best.thinkAt = state.time + 0.8;
        }
      }
    }
  }

  // Stamina recovers when not sprinting.
  for (const p of state.players) {
    if (p !== state.controlled || !state.sprinting) {
      p.stamina = Math.min(100, p.stamina + PHYSICS.staminaRegen * dt);
    }
  }

  // AI for everyone except the human-controlled red player.
  for (const p of state.players) {
    if (p === state.controlled) continue;
    p.thinkAt -= dt;
    aiThink(state, p, dt);
    // Keep team-mates from standing on each other.
    for (const q of state.players) {
      if (q === p) continue;
      const dx = p.x - q.x;
      const dy = p.y - q.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < PHYSICS.playerRadius * 2) {
        const push = (PHYSICS.playerRadius * 2 - d) / 2;
        p.x += (dx / d) * push;
        p.y += (dy / d) * push;
      }
    }
    clampToPitch(p);
  }

  // The human tackles by running into the carrier, the same as the AI:
  // contact inside the tackle radius pokes the ball loose (cooldown-gated).
  const liveCarrier = state.ball.owner;
  const ctrl = state.controlled;
  if (liveCarrier && ctrl && liveCarrier.team !== ctrl.team) {
    const dCtrl = Math.hypot(liveCarrier.x - ctrl.x, liveCarrier.y - ctrl.y);
    if (dCtrl < PHYSICS.tackleRadius) tackle(state, ctrl, liveCarrier);
  }

  // The human's team-mate is the red player nearest the ball; switch when
  // the ball changes hands and the current one is far away.
  if (state.screen === 'play') {
    const near = nearestToBall(state, 'red');
    const cur = state.controlled;
    if (near && cur && near !== cur) {
      const dNear = Math.hypot(near.x - state.ball.x, near.y - state.ball.y);
      const dCur = Math.hypot(cur.x - state.ball.x, cur.y - state.ball.y);
      if (dNear + 40 < dCur) state.controlled = near;
    }
  }
}

// Goal helpers for the HUD and the staged shots.
export function scoreLine(state) {
  return `${state.score.red} - ${state.score.blue}`;
}
