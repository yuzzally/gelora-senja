// GELORA SENJA: one job — paint everything. The dusk stadium, the marked
// pitch, both teams, the ball, the scoreboard and clock, the crowd, and every
// screen: title, half-time, goal flash and full-time. It never changes state.

import { PITCH, TEAMS, VIEW, MATCH } from './config.js';
import { matchMinute } from './world.js';
import { mulberry32 } from './random.js';

const CX = (PITCH.left + PITCH.right) / 2;
const CY = (PITCH.top + PITCH.bottom) / 2;

// The crowd is fixed at boot: seeded dots in the four stands, each with a
// colour, a phase and a seat, so every frame draws the same crowd.
const CROWD_COLORS = ['#ffd166', '#f4f1de', '#e07a5f', '#81b29a', '#f2cc8f', '#e63946', '#a8dadc', '#ff8fa3'];
const crowd = [];
{
  const rng = mulberry32(20261207);
  const seat = (x, y) => {
    crowd.push({
      x,
      y,
      color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
      phase: rng() * Math.PI * 2,
      size: 2 + rng() * 2.2,
    });
  };
  for (let x = 14; x < PITCH.left - 12; x += 9) {
    for (let y = 14; y < VIEW.height - 14; y += 9) seat(x + rng() * 4, y + rng() * 4);
  }
  for (let x = PITCH.right + 14; x < VIEW.width - 10; x += 9) {
    for (let y = 14; y < VIEW.height - 14; y += 9) seat(x + rng() * 4, y + rng() * 4);
  }
  for (let y = 12; y < PITCH.top - 16; y += 9) {
    for (let x = 14; x < VIEW.width - 14; x += 9) seat(x + rng() * 4, y + rng() * 4);
  }
  for (let y = PITCH.bottom + 16; y < VIEW.height - 10; y += 9) {
    for (let x = 14; x < VIEW.width - 14; x += 9) seat(x + rng() * 4, y + rng() * 4);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStands(ctx, state) {
  // Dusk sky over the bowl.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1b1740');
  sky.addColorStop(0.45, '#3b2a5e');
  sky.addColorStop(0.75, '#7a3b5e');
  sky.addColorStop(1, '#2a1b3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Floodlight glow in the four corners.
  const towers = [
    [64, 44], [VIEW.width - 64, 44], [64, VIEW.height - 44], [VIEW.width - 64, VIEW.height - 44],
  ];
  for (const [tx, ty] of towers) {
    const glow = ctx.createRadialGradient(tx, ty, 4, tx, ty, 130);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.55)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(tx - 130, ty - 130, 260, 260);
    ctx.fillStyle = '#f8f3d4';
    ctx.fillRect(tx - 16, ty - 6, 32, 12);
    ctx.fillStyle = '#2a2a3a';
    ctx.fillRect(tx - 2, ty + 6, 4, 26);
  }

  // The crowd, bouncing with the excitement of the match.
  const excitement = state.excitement;
  for (const dot of crowd) {
    const bounce = excitement > 0.45
      ? -Math.abs(Math.sin(state.time * 9 + dot.phase)) * excitement * 7
      : Math.sin(state.time * 1.4 + dot.phase) * 0.8;
    ctx.fillStyle = dot.color;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y + bounce, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The bowl rim around the pitch.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.left - 10, PITCH.top - 10, PITCH.right - PITCH.left + 20, PITCH.bottom - PITCH.top + 20);
}

function drawPitch(ctx) {
  // Mowing stripes across the grass.
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
    const x = PITCH.left + (i * (PITCH.right - PITCH.left)) / 12;
    ctx.fillRect(x, PITCH.top, (PITCH.right - PITCH.left) / 12 + 1, PITCH.bottom - PITCH.top);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(CX, PITCH.top);
  ctx.lineTo(CX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(CX, CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, six-yard boxes and arcs, both ends.
  for (const side of [1, -1]) {
    const gx = side === 1 ? PITCH.left : PITCH.right;
    const dir = side === 1 ? 1 : -1;
    ctx.strokeRect(
      side === 1 ? PITCH.left : PITCH.right - 168,
      CY - 132, 168, 264,
    );
    ctx.strokeRect(
      side === 1 ? PITCH.left : PITCH.right - 62,
      CY - 76, 62, 152,
    );
    ctx.beginPath();
    ctx.arc(gx + dir * 108, CY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(gx + dir * 118, CY, 62, side === 1 ? -0.93 : Math.PI - 0.93, side === 1 ? 0.93 : Math.PI + 0.93);
    ctx.stroke();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx, state) {
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.left : PITCH.right;
    const out = side === 'left' ? -1 : 1;
    // Net: a pale mesh behind the mouth.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(
      side === 'left' ? gx - PITCH.goalDepth : gx,
      CY - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2,
    );
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const ny = CY - PITCH.goalHalf + (i * PITCH.goalHalf * 2) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(gx + out * PITCH.goalDepth, ny);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, CY - PITCH.goalHalf);
    ctx.lineTo(gx + out * PITCH.goalDepth, CY - PITCH.goalHalf);
    ctx.lineTo(gx + out * PITCH.goalDepth, CY + PITCH.goalHalf);
    ctx.lineTo(gx, CY + PITCH.goalHalf);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(gx, CY - PITCH.goalHalf, 4, 0, Math.PI * 2);
    ctx.arc(gx, CY + PITCH.goalHalf, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  void state;
}

function drawPlayer(ctx, state, p) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + 9, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // The controlled player gets a white ring and a marker.
  if (p === state.controlled && state.screen === 'play') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30);
    ctx.lineTo(p.x - 6, p.y - 22);
    ctx.lineTo(p.x + 6, p.y - 22);
    ctx.closePath();
    ctx.fill();
  }
  // Body: kit colour, darker ring, number.
  ctx.fillStyle = team.color;
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Facing tick.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.facing) * 12, p.y + Math.sin(p.facing) * 12);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Stamina bar under the controlled player.
  if (p === state.controlled && state.screen === 'play') {
    const w = 34;
    const frac = Math.max(0, p.stamina / 100);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fillRect(p.x - w / 2, p.y + 20, w, 5);
    ctx.fillStyle = frac > 0.5 ? '#51cf66' : frac > 0.25 ? '#ffd166' : '#e5484d';
    ctx.fillRect(p.x - w / 2, p.y + 20, w * frac, 5);
  }
  // Shot-charge arc while Space is held.
  if (p === state.controlled && state.shotCharging && state.ball.owner === p) {
    const frac = Math.min(1, state.shotCharge / 0.9);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 21, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
}

function drawBall(ctx, state) {
  const b = state.ball;
  const scale = 1 + b.z / 260;
  // Shadow stays on the grass; the ball rises above it.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + 5, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = b.y - b.z;
  ctx.fillStyle = '#f8f9fa';
  ctx.strokeStyle = '#212529';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, by, 7 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Pentagon patches so the ball reads at speed.
  ctx.fillStyle = '#212529';
  ctx.beginPath();
  ctx.arc(b.x - 2, by - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x + 3, by + 2.5, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, state) {
  const minute = matchMinute(state);
  const halfLabel = state.half === 1 ? '1ST HALF' : '2ND HALF';
  const clock = state.screen === 'fulltime' ? "90'" : `${minute}'`;
  const w = 420;
  const x = CX - w / 2;
  const y = 10;
  ctx.fillStyle = 'rgba(10, 14, 34, 0.92)';
  roundRect(ctx, x, y, w, 58, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 58, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e5484d';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('GELORA', x + 132, y + 22);
  ctx.fillStyle = '#3a86ff';
  ctx.textAlign = 'left';
  ctx.fillText('SAMUDRA', x + w - 132, y + 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score.red} - ${state.score.blue}`, CX, y + 24);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`${clock}  •  ${halfLabel}`, CX, y + 48);
  // Kick and pass hints under the board, small.
  if (state.screen === 'play' && state.showHints) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.font = '13px sans-serif';
    ctx.fillText('WASD / arrows move  •  SPACE hold to shoot, release to strike  •  X pass  •  CLICK shoot at cursor  •  SHIFT sprint  •  P pause  •  M mute', CX, y + 76);
  }
}

function drawTicker(ctx, state) {
  const y = VIEW.height - 26;
  ctx.fillStyle = 'rgba(10, 14, 34, 0.88)';
  ctx.fillRect(0, y, VIEW.width, 26);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('▶', 16, y + 13);
  ctx.fillStyle = '#f1f3f5';
  ctx.font = '14px sans-serif';
  ctx.fillText(state.ticker, 40, y + 13);
}

function drawGoalFlash(ctx, state) {
  if (state.goalFlash <= 0) return;
  const t = MATCH.goalCelebrateSeconds - state.goalFlash;
  const pop = t < 0.25 ? t / 0.25 : 1;
  ctx.save();
  ctx.translate(CX, 300);
  ctx.scale(pop, pop);
  ctx.globalAlpha = Math.min(1, state.goalFlash * 2);
  ctx.fillStyle = 'rgba(10, 14, 34, 0.85)';
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOOOL!', 0, -12);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`${TEAMS[state.goalScorer].full}  •  ${state.score.red} - ${state.score.blue}`, 0, 32);
  ctx.restore();
}

function drawKickoff(ctx, state) {
  if (state.kickoffAt <= 0 || state.screen !== 'play') return;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(state.half === 1 && state.elapsed === 0 ? 'KICK-OFF' : 'PLAY RESUMES', CX, CY - 130);
}

function overlay(ctx, title, lines) {
  ctx.fillStyle = 'rgba(8, 10, 26, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(10, 14, 34, 0.94)';
  roundRect(ctx, CX - 340, 150, 680, 380, 18);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2.5;
  roundRect(ctx, CX - 340, 150, 680, 380, 18);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, CX, 205);
  ctx.fillStyle = '#f1f3f5';
  ctx.font = '20px sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, CX, 265 + i * 36);
  });
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(8, 10, 26, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('DERBY 5 LAWAN 5  •  DI BAWAH LAMPU SOROT', CX, 150);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px sans-serif';
  ctx.fillText('GELORA SENJA', CX, 225);
  ctx.fillStyle = '#e5484d';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('GELORA MERAH  vs  SAMUDRA BIRU', CX, 285);
  ctx.fillStyle = '#f1f3f5';
  ctx.font = '19px sans-serif';
  ctx.fillText('Kuasai bola, susun serangan, dan menangkan derby sebelum peluit panjang.', CX, 330);
  ctx.fillText('Satu pertandingan, 90 menit — dua babak, tanpa perpanjangan waktu.', CX, 360);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 21px sans-serif';
  const pulse = 0.75 + Math.sin(state.time * 3) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillText('Click or press ENTER to kick off', CX, 440);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / arrows move  •  SPACE hold to shoot  •  X pass  •  CLICK shoot at cursor', CX, 500);
  ctx.fillText('SHIFT sprint (drains stamina)  •  C tackle  •  P pause  •  M mute  •  R restart', CX, 526);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.font = '14px sans-serif';
  ctx.fillText('An original game — its own teams, art and sounds. No network, no build step.', CX, 580);
}

function drawHalftime(ctx, state) {
  overlay(ctx, 'HALF TIME', [
    `Gelora ${state.score.red}  -  ${state.score.blue} Samudra`,
    'Kedua tim bertukar sisi. Babak kedua segera dimulai.',
    '',
    'Tip: operan pendek membangun serangan — lari terus menguras stamina.',
  ]);
}

function drawFulltime(ctx, state) {
  const title = state.winner
    ? `${TEAMS[state.winner].name} WIN${state.winner === 'red' ? 'S' : 'S'} THE DERBY`
    : 'DERBY ENDS LEVEL';
  const s = state.stats;
  const possTotal = Math.max(1, s.red.possession + s.blue.possession);
  const possRed = Math.round((s.red.possession / possTotal) * 100);
  overlay(ctx, title, [
    `FULL TIME — Gelora ${state.score.red}  -  ${state.score.blue} Samudra`,
    '',
    `Shots   Gelora ${s.red.shots}  •  Samudra ${s.blue.shots}`,
    `Passes   Gelora ${s.red.passes}  •  Samudra ${s.blue.passes}`,
    `Possession   Gelora ${possRed}%  •  Samudra ${100 - possRed}%`,
    '',
    'Press R or click to play again',
  ]);
}

function drawPaused(ctx) {
  overlay(ctx, 'PAUSED', ['The derby waits for you.', '', 'Press P to resume  •  R to restart']);
}

export function render(ctx, state) {
  drawStands(ctx, state);
  drawPitch(ctx);
  drawGoals(ctx, state);
  // Players, far side first is unnecessary top-down: draw in team order.
  for (const p of state.players) drawPlayer(ctx, state, p);
  drawBall(ctx, state);
  drawScoreboard(ctx, state);
  drawTicker(ctx, state);
  drawGoalFlash(ctx, state);
  drawKickoff(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'halftime') drawHalftime(ctx, state);
  else if (state.screen === 'fulltime') drawFulltime(ctx, state);
  else if (state.screen === 'paused') drawPaused(ctx);
}
