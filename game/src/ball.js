// The ball: rolling friction, bounces off the boards and the posts, a little
// lift on a shot (a shadow stays on the grass), and goal detection when it
// crosses a goal line inside the mouth and under the crossbar.
import { BALL, GOAL, PITCH } from './config.js';

export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_POST = 4;
export const EVENT_BOUNCE = 8;

export function createBall() {
  return { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 0, ownedT: 0 };
}

export function ballCentre(state) {
  return { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };
}

/** Kick the ball toward (tx, ty) at `speed`, with an optional lift. */
export function kickBall(ball, tx, ty, speed, loft, team) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = loft || 0;
  ball.owner = null;
  if (team !== undefined) ball.lastTouch = team;
}

function postBounce(ball, px, py) {
  const dx = ball.x - px;
  const dy = ball.y - py;
  const dist = Math.hypot(dx, dy);
  const min = BALL.radius + 5;
  if (dist === 0 || dist >= min) return false;
  const nx = dx / dist;
  const ny = dy / dist;
  const dot = ball.vx * nx + ball.vy * ny;
  if (dot < 0) {
    ball.vx -= 2 * dot * nx;
    ball.vy -= 2 * dot * ny;
    ball.vx *= 0.82;
    ball.vy *= 0.82;
  }
  ball.x = px + nx * min;
  ball.y = py + ny * min;
  return true;
}

/** Advance the ball one fixed step. Returns an event bitmask. */
export function stepBall(state, dt) {
  const ball = state.ball;
  let events = 0;
  if (ball.owner !== null) {
    const owner = state.players[ball.owner];
    ball.x = owner.x + owner.dirx * 20;
    ball.y = owner.y + owner.diry * 20;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
    return 0;
  }

  const speed = Math.hypot(ball.vx, ball.vy);
  const drag = speed > 500 ? BALL.shotFriction : BALL.friction;
  const damp = Math.exp(-drag * dt);
  ball.vx *= damp;
  ball.vy *= damp;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Lift: rise, fall, and a soft bounce on landing.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= BALL.gravity * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 90) ball.vz = -ball.vz * 0.38;
      else ball.vz = 0;
    }
  }

  const cy = PITCH.y + PITCH.h / 2;
  const mouthTop = cy - GOAL.mouth / 2;
  const mouthBottom = cy + GOAL.mouth / 2;
  const inMouth = ball.y > mouthTop && ball.y < mouthBottom;
  const low = ball.z < GOAL.crossbar;

  // Goal: the ball's centre past the line inside the mouth, under the bar.
  if (ball.x < PITCH.x && inMouth && low) return EVENT_GOAL_AWAY;
  if (ball.x > PITCH.x + PITCH.w && inMouth && low) return EVENT_GOAL_HOME;

  // Boards: bounce everywhere except a mouth the ball can enter.
  if (ball.x - BALL.radius < PITCH.x && !(inMouth && low)) {
    ball.x = PITCH.x + BALL.radius;
    if (ball.vx < 0) {
      ball.vx = -ball.vx * 0.7;
      events |= EVENT_BOUNCE;
    }
  }
  if (ball.x + BALL.radius > PITCH.x + PITCH.w && !(inMouth && low)) {
    ball.x = PITCH.x + PITCH.w - BALL.radius;
    if (ball.vx > 0) {
      ball.vx = -ball.vx * 0.7;
      events |= EVENT_BOUNCE;
    }
  }
  if (ball.y - BALL.radius < PITCH.y) {
    ball.y = PITCH.y + BALL.radius;
    if (ball.vy < 0) {
      ball.vy = -ball.vy * 0.7;
      events |= EVENT_BOUNCE;
    }
  }
  if (ball.y + BALL.radius > PITCH.y + PITCH.h) {
    ball.y = PITCH.y + PITCH.h - BALL.radius;
    if (ball.vy > 0) {
      ball.vy = -ball.vy * 0.7;
      events |= EVENT_BOUNCE;
    }
  }

  // Posts: four circles the ball pings off.
  const posts = [
    [PITCH.x, mouthTop], [PITCH.x, mouthBottom],
    [PITCH.x + PITCH.w, mouthTop], [PITCH.x + PITCH.w, mouthBottom],
  ];
  for (const [px, py] of posts) {
    if (postBounce(ball, px, py)) events |= EVENT_POST;
  }
  if (speed > 500 && events & EVENT_POST) ball.vz = Math.max(ball.vz, 60);
  return events;
}
