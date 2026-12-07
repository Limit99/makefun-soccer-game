# ⚽ Kampung Kickoff

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/badge/best-soccer-game-20261207-1600/Limit99/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun reward](https://make.fun/badge/best-soccer-game-20261207-1600/Limit99/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original 5-a-side soccer game built for the [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) bounty on make.fun.

## The game

**Kampung FC** (red) takes on **Biru FC** (blue) in a 3-minute match on a full
marked pitch: two goals with nets, two teams of five, a ball with real
physics, a big scoreboard and a running clock. Control one player at a time —
the ring and arrow mark who you are — build the attack with passes, sprint
past defenders on stamina, and shoot for the far corner. The away AI presses,
tackles, passes between its own players and shoots when it smells a goal, and
both keepers track the ball and rush out to meet it. After every goal the
crowd erupts, confetti falls, and the conceding team kicks off again. At
full-time you get the result, the scorers, shots, passes and possession.

- **Real football flow** — dribble, pass to the best-placed teammate, shoot
  with lift, tackles that win the ball, keepers that save.
- **Stamina** — sprinting drains the bar under your player; it refills when
  you ease off, so a sprint is a decision, not a default.
- **Crowd & sound** — stands full of supporters who jump when a goal goes in,
  a WebAudio crowd bed, kicks, whistles and a goal roar. No audio files.
- **Complete match** — kickoff, goal restarts, a 3:00 clock, full-time screen
  with scorers and stats, instant restart with R.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network requests, no build step, no cookies — everything runs from
the files in `game/`.

| Input | Action |
|---|---|
| WASD / Arrows | Move the controlled player |
| X or Space | Pass to the best teammate in your direction |
| C or Enter | Shoot at the opponent's goal |
| Click | Pass toward the click |
| Shift | Sprint (uses stamina) |
| P | Pause |
| M | Mute |
| R | Restart after full-time |

## Files

- `game/index.html` — page and canvas
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded random helpers (one seed replays a match)
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — generated WebAudio sounds (no audio files)
- `game/src/pitch.js` — the marked pitch, goals, nets and the crowd
- `game/src/ball.js` — ball physics, post bounces, goal detection
- `game/src/players.js` — teams, movement, stamina, passing, shooting, tackling
- `game/src/ai.js` — the opponent AI and both keepers
- `game/src/match.js` — score, clock, kickoff, goal hold, full-time, stats
- `game/src/render.js` — canvas, HUD, scoreboard, title / goal / full-time screens
- `game/src/shots.js` — screenshot scenes (`?shot=start|play|goal|fulltime&seed=…`)
- `game/src/main.js` — game loop and screens

## Screenshots

Real renders of the game in a browser (see `shots.json` for the scene each one stages):

1. `1-play.jpg` — mid-match: the full pitch, both goals, both teams, the ball in play
2. `2-goal.jpg` — the moment after a goal: GOAL! banner, crowd roaring, score changed
3. `3-start.jpg` — the title screen over a live pitch
4. `4-fulltime.jpg` — full-time: the result, scorers and match stats

## License

MIT — see [LICENSE](LICENSE).
