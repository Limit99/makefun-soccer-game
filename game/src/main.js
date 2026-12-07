// Kampung Kickoff — boot and the one loop: input is read every frame, the
// match advances in fixed 1/60 s steps (several in a slow frame, none in a
// fast one), and the renderer paints what is there. The game moves between
// four screens: title, play, paused and full-time.
//
// ?seed=N fixes the match. ?shot=start|play|goal|fulltime (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createAudio } from './audio.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PASS, ACTION_PAUSE, ACTION_RESTART, ACTION_SHOOT, createInput } from './input.js';
import { PHASE_OVER, createMatch, resetMatch, stepMatch } from './match.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const match = createMatch(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();

/** Plain data about the match, for playtests and screenshots to read. */
function snapshot(screen) {
  const controlled = match.players.find((p) => p.controlled) || null;
  return {
    screen,
    phase: match.phase,
    timeLeft: Math.round(match.timeLeft * 10) / 10,
    score: [...match.score],
    ball: {
      x: Math.round(match.ball.x),
      y: Math.round(match.ball.y),
      z: Math.round(match.ball.z),
      owner: match.ball.owner,
      speed: Math.round(Math.hypot(match.ball.vx, match.ball.vy)),
    },
    controlled: controlled ? { x: Math.round(controlled.x), y: Math.round(controlled.y), team: controlled.team, num: controlled.num } : null,
    shots: [...match.stats.shots],
    passes: [...match.stats.passes],
    tackles: [...match.stats.tackles],
    scorers: match.scorers.map((s) => ({ team: s.team, name: s.name, minute: s.minute })),
    crowd: Math.round(match.crowd * 100) / 100,
    banner: match.goalBanner,
  };
}

// The playtest reads the live game through this handle. (Camoufox runs page
// scripts in a realm page.evaluate cannot see, so the playtest imports this
// module from inside evaluate to reach the same handle there.)
window.__kampungKickoff = { match, snapshot, resetMatch, stepMatch };

function runShot(name) {
  const scene = stageShot(name, match);
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetMatch(match);
    accumulator = 0;
    input.takeActions(); // the key that started the game must not also shoot
    input.takeClick(); // a click that started the game must not also pass
    screen = SCREEN_PLAY;
    audio.unlock();
    audio.whistle(false);
    announce('Bermain. Kampung FC vs Biru FC.');
  }

  function handleActions() {
    const actions = input.takeActions();
    // Pass/shoot belong to the match step below; the menu keeps the rest.
    input.requeue(actions & (ACTION_PASS | ACTION_SHOOT));
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Bermain.');
    } else if (actions & ACTION_RESTART && screen === SCREEN_OVER) {
      startGame();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      // Attract mode: the two AIs play behind the title.
      while (accumulator >= STEP) {
        stepMatch(match, null, null, STEP, { autoHome: true });
        accumulator -= STEP;
        if (match.phase === PHASE_OVER) resetMatch(match);
      }
    } else if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        stepMatch(match, input, audio, STEP, {});
        accumulator -= STEP;
        if (match.phase === PHASE_OVER) screen = SCREEN_OVER;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(match, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  announce('Kampung Kickoff. Tekan Enter atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
