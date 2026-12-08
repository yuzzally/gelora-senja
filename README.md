# gelora-senja

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/yuzzally/gelora-senja/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/yuzzally/gelora-senja/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

GELORA SENJA — an original 5v5 floodlit derby for make.fun's `best-soccer-game-20261207-1600` bounty ($100). Gelora Merah vs Samudra Biru under the floodlights at dusk: a full 90-minute match (two halves, half-time swap, full-time whistle), played top-down on a marked pitch with two goals, a live scoreboard and clock, and a crowd that jumps when the ball crosses the line. You control the red player nearest the ball; your team-mates spread out, the blue side presses, and the keepers dive at shots.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step, no files beyond `game/`.

- **WASD / arrow keys** — move the controlled player (white ring + gold marker). Control switches to the red player nearest the ball.
- **SPACE (hold, release)** — charge and strike a shot at goal; longer hold, harder shot, and the ball rises.
- **X** — pass to the best team-mate in your facing cone.
- **Click on the pitch** — shoot toward the cursor: a pass when it is short, a strike when it is far.
- **C** — tackle when close to the ball carrier.
- **SHIFT** — sprint; it drains stamina (the bar under your player), and a tired player runs slower.
- **P** pause · **M** mute · **R** restart · **Enter / click** kick off.

## The match

- **90 minutes in 3 real minutes** — the clock counts 0' to 90', half-time at 45' with the teams swapping ends, full-time whistle and a result screen with shots, passes and possession.
- **Goals register** — the scoreboard updates, the crowd roars, "GOOOL!" flashes, and play restarts from kick-off.
- **Keepers dive** — they shadow the ball along the line and throw themselves at fast shots; a caught ball is distributed up the pitch.
- **Stamina matters** — sprinting wins a chase but leaves you slow for the next one; short passes build a move better than chasing the ball.

## Run it

```sh
node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts` (unchanged). Set `MAKEFUN_OUTPUT_DIR` to choose where it writes.

## Files

- `game/index.html` + `game/src/` — the game, plain ES modules, no library, all art drawn in canvas code, all sound synthesised in WebAudio: `config` (numbers + teams + formations), `random` (seeded RNG), `audio` (synth whistle, kick, cheer), `world` (state + physics + AI + clock + goals), `render` (the dusk stadium, pitch, crowd, scoreboard, screens), `input` (keyboard + mouse), `shots` (deterministic screenshot staging), `main` (boot + loop)
- `screenshots/` — 4 real renders of the game (cover at 34', the shot at 67', the goal at 78', full time 2-1)
- `main.ts` — the hand-in program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?ref=fsk7668w&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
