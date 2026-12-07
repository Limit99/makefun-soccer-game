// The match: score, clock, kickoff after a goal, the GOAL! hold, full-time,
// and the running stats (shots, tackles, passes, possession, scorers).
import { GOAL_HOLD_SECONDS, MATCH_SECONDS, PITCH, STEP } from './config.js';
import { ACTION_PASS, ACTION_SHOOT } from './input.js';
import { createRandom } from './random.js';
import { createBall, EVENT_GOAL_AWAY, EVENT_GOAL_HOME, stepBall } from './ball.js';
import {
  ballOwner,
  createPlayers,
  doPass,
  doShoot,
  resetKickoff,
  stepControlled,
  stepSupport,
  stepTackles,
  stepTraps,
  updateControl,
} from './players.js';
import { stepTeamAI } from './ai.js';

export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_OVER = 'over';

export function createMatch(seed) {
  const state = {
    seed,
    random: createRandom(seed),
    time: 0,
    timeLeft: MATCH_SECONDS,
    phase: PHASE_PLAY,
    phaseT: 0,
    score: [0, 0],
    ball: createBall(),
    players: createPlayers(),
    poss: [0, 0],
    stats: {
      shots: [0, 0],
      tackles: [0, 0],
      passes: [0, 0],
    },
    scorers: [],
    lastShooter: null,
    prevOwner: null,
    crowd: 0,
    goalBanner: null,
    confetti: [],
    events: 0,
  };
  resetKickoff(state, 0);
  updateControl(state);
  return state;
}

/** Start a fresh match (same seed, same opening kickoff). */
export function resetMatch(state) {
  const fresh = createMatch(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

function spawnConfetti(state, team) {
  const cx = team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const cy = PITCH.y + PITCH.h / 2;
  for (let i = 0; i < 90; i += 1) {
    state.confetti.push({
      x: cx + (state.random() - 0.5) * 160,
      y: cy + (state.random() - 0.5) * 120,
      vx: (state.random() - 0.5) * 320,
      vy: -60 - state.random() * 260,
      hue: Math.floor(state.random() * 360),
      size: 3 + state.random() * 4,
      life: 1.6 + state.random() * 0.9,
    });
  }
}

function onGoal(state, team, audio) {
  state.score[team] += 1;
  const shooter = state.lastShooter !== null ? state.players[state.lastShooter] : null;
  const scorer = shooter && shooter.team === team
    ? shooter
    : state.players.find((p) => p.team === team && p.role === 'FW');
  const minute = Math.max(1, Math.ceil((MATCH_SECONDS - state.timeLeft) / 60));
  state.scorers.push({ team, name: scorer ? scorer.name : '—', minute });
  state.phase = PHASE_GOAL;
  state.phaseT = 0;
  state.goalBanner = { team, name: scorer ? scorer.name : '—' };
  state.crowd = 1;
  state.ball.owner = null;
  state.ball.vx *= 0.25;
  state.ball.vy *= 0.25;
  spawnConfetti(state, team);
  if (audio) {
    audio.cheer();
    audio.whistle(false);
  }
}

function stepConfetti(state, dt) {
  for (const c of state.confetti) {
    c.vy += 420 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 720);
}

/**
 * Advance the match one fixed step. `input` may be null (autopilot only).
 * `opts.autoHome` drives the home team with the AI too (screenshot scenes).
 * Returns an event bitmask for sounds the caller should play.
 */
export function stepMatch(state, input, audio, dt, opts) {
  const autoHome = !!(opts && opts.autoHome);
  state.events = 0;

  if (state.phase === PHASE_OVER) {
    stepConfetti(state, dt);
    state.crowd = Math.max(0, state.crowd - dt * 0.25);
    return 0;
  }

  if (state.phase === PHASE_GOAL) {
    state.phaseT += dt;
    state.time += dt;
    stepConfetti(state, dt);
    state.crowd = Math.max(0.25, state.crowd - dt * 0.3);
    if (state.phaseT >= GOAL_HOLD_SECONDS) {
      // The team that conceded kicks off.
      resetKickoff(state, state.goalBanner.team === 0 ? 1 : 0);
      state.goalBanner = null;
      state.phase = PHASE_PLAY;
      state.phaseT = 0;
      updateControl(state);
    }
    return 0;
  }

  // PHASE_PLAY
  state.time += dt;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  const ball = state.ball;
  if (ball.lastTouch === 0 || ball.lastTouch === 1) state.poss[ball.lastTouch] += dt;
  // How long the current owner has held the ball (tackle grace counts on it).
  if (ball.owner === state.prevOwner) ball.ownedT += dt;
  else {
    ball.ownedT = 0;
    state.prevOwner = ball.owner;
  }

  // Human input: pass / shoot / click-pass, only while the home team has it.
  if (input && !autoHome) {
    const actions = input.takeActions();
    const owner = ballOwner(state);
    if (owner && owner.team === 0) {
      if (actions & ACTION_PASS) {
        const dir = input.direction();
        const dx = dir.x !== 0 || dir.y !== 0 ? dir.x : owner.dirx;
        const dy = dir.x !== 0 || dir.y !== 0 ? dir.y : owner.diry;
        if (doPass(state, dx, dy) && audio) audio.pass();
      }
      if (actions & ACTION_SHOOT) {
        if (doShoot(state) && audio) audio.kick(1);
      }
    }
    const click = input.takeClick();
    if (click && owner && owner.team === 0) {
      const dx = click.x - owner.x;
      const dy = click.y - owner.y;
      const len = Math.hypot(dx, dy) || 1;
      if (doPass(state, dx / len, dy / len) && audio) audio.pass();
    }
  }

  // Players.
  if (autoHome) {
    stepTeamAI(state, 0, dt);
  } else {
    updateControl(state);
    stepControlled(state, input, dt);
    stepSupport(state, 0, dt, false);
  }
  stepTeamAI(state, 1, dt);
  stepTackles(state, dt);

  const ballEvents = stepBall(state, dt);
  if (ballEvents & EVENT_GOAL_HOME) onGoal(state, 0, audio);
  else if (ballEvents & EVENT_GOAL_AWAY) onGoal(state, 1, audio);
  else {
    if (ballEvents & 4 && audio) audio.bounce();
    if (ballEvents & 8 && audio) audio.bounce();
  }
  stepTraps(state);
  stepConfetti(state, dt);
  state.crowd = Math.max(0, state.crowd - dt * 0.12);

  if (state.timeLeft <= 0) {
    state.phase = PHASE_OVER;
    state.phaseT = 0;
    state.goalBanner = null;
    if (audio) audio.whistle(true);
  }
  return state.events;
}

/** Whole seconds left, for the clock. */
export function clockText(state) {
  const total = Math.ceil(state.timeLeft);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/** Possession share of `team` as a 0..100 number. */
export function possessionPct(state, team) {
  const total = state.poss[0] + state.poss[1];
  if (total <= 0) return team === 0 ? 50 : 50;
  return Math.round((state.poss[team] / total) * 100);
}

export { STEP };
