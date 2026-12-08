// GELORA SENJA: one job — every number that tunes the game.
// Pitch, teams, physics, match length and AI knobs live here and nowhere else.

export const VIEW = { width: 1280, height: 720 };

// The pitch sits inside the stands. Goals stand on the left and right ends.
export const PITCH = {
  left: 100,
  top: 118,
  right: 1180,
  bottom: 642,
  goalHalf: 52, // half the height of a goal mouth
  goalDepth: 16,
};

export const TEAMS = {
  red: {
    name: 'GELORA',
    full: 'Gelora Merah',
    color: '#e5484d',
    dark: '#8f1d22',
    trim: '#ffd166',
    home: 'left', // red defends the left goal in the first half
  },
  blue: {
    name: 'SAMUDRA',
    full: 'Samudra Biru',
    color: '#3a86ff',
    dark: '#123a7a',
    trim: '#ffffff',
    home: 'right',
  },
};

// A full match is 180 real seconds, shown as a 90-minute clock:
// two real seconds make one match minute, half-time at 45'.
export const MATCH = {
  realSeconds: 180,
  matchMinutes: 90,
  halfAt: 45,
  goalCelebrateSeconds: 2.6,
  halftimeSeconds: 3.5,
  kickoffSeconds: 1.2,
};

export const PHYSICS = {
  playerRadius: 12,
  playerSpeed: 208,
  sprintSpeed: 292,
  sprintDrain: 34, // stamina per second while sprinting
  staminaRegen: 16, // stamina per second otherwise
  ballRadius: 7,
  ballFriction: 1.15, // exponential damping per second on a loose ball
  ballMaxSpeed: 640,
  passSpeed: 520,
  shotSpeed: 620,
  shotChargeSeconds: 0.9, // hold Space this long for a full-power shot
  dribbleOffset: 16, // ball sits this far ahead of its carrier
  controlRadius: 20, // a loose ball this close is trapped
  controlMaxSpeed: 430, // a ball faster than this cannot be trapped
  tackleRadius: 24,
  tackleCooldown: 1.0,
  keeperCatchRadius: 24,
  keeperCatchMaxSpeed: 520,
};

// 5v5: goalkeeper, two defenders, one midfielder, one striker.
// Formation spots are fractions of the pitch: [x, y] with x 0..1 across the
// pitch from the team's own goal, y 0..1 top to bottom.
export const FORMATION = [
  { role: 'GK', spot: [0.04, 0.5], number: 1 },
  { role: 'DF', spot: [0.26, 0.26], number: 2 },
  { role: 'DF', spot: [0.26, 0.74], number: 3 },
  { role: 'MF', spot: [0.52, 0.5], number: 4 },
  { role: 'FW', spot: [0.76, 0.5], number: 9 },
];

export const AI = {
  thinkEvery: 0.15, // seconds between AI decisions
  pressDistance: 150, // an opponent this close to the carrier presses
  shootDistance: 300, // carrier inside this range of the goal shoots
  passWhenPressed: 90, // a presser this close makes the carrier pass
  supportDistance: 120, // teammates keep this far from the carrier
  keeperLine: 26, // keeper stands this far off the goal line
};

export const CROWD = {
  rows: 5,
  dotsPerRow: 150,
  excitementDecay: 0.25, // excitement per second after a goal
};
