// The two teams: formations, movement, stamina, switching the controlled
// player, dribbling, passing, shooting, tackling and trapping the ball.
import { BALL, GOAL, PITCH, PLAYER, ROLES, STAMINA, TEAMS } from './config.js';
import { kickBall } from './ball.js';

export function formationSpot(team, role, ballX, ballY) {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  const dir = team === 0 ? 1 : -1;
  const shiftX = Math.max(-130, Math.min(130, (ballX - cx) * 0.22));
  const shiftY = Math.max(-60, Math.min(60, (ballY - cy) * 0.18));
  const x0 = PITCH.x;
  const x1 = PITCH.x + PITCH.w;
  switch (role) {
    case 'GK': return { x: team === 0 ? x0 + 34 : x1 - 34, y: cy + (ballY - cy) * 0.42 };
    case 'DF': return { x: team === 0 ? x0 + 300 + shiftX : x1 - 300 + shiftX, y: cy };
    case 'MF': return { x: cx - dir * 130 + shiftX, y: cy + shiftY };
    case 'FW': return { x: cx + dir * 190 + shiftX, y: cy + shiftY * 1.4 };
    default: return { x: cx, y: cy };
  }
}

/** Formation spots with the two defenders split across the pitch. */
export function teamSpots(team, ballX, ballY) {
  const cy = PITCH.y + PITCH.h / 2;
  const spots = ROLES.map((role) => formationSpot(team, role, ballX, ballY));
  // Defenders (index 1 and 2) split: one high, one low.
  spots[1].y = cy - 118 + (ballY - cy) * 0.15;
  spots[2].y = cy + 118 + (ballY - cy) * 0.15;
  return spots;
}

export function createPlayers() {
  const players = [];
  for (let team = 0; team < 2; team += 1) {
    const spots = teamSpots(team, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2);
    for (let i = 0; i < 5; i += 1) {
      players.push({
        index: players.length,
        team,
        role: ROLES[i],
        num: i + 1,
        name: TEAMS[team].names[i],
        x: spots[i].x,
        y: spots[i].y,
        vx: 0,
        vy: 0,
        dirx: team === 0 ? 1 : -1,
        diry: 0,
        stamina: STAMINA.max,
        controlled: false,
        receiver: false,
        tackleT: 0,
        aiT: 0,
      });
    }
  }
  return players;
}

export function controlledPlayer(state) {
  return state.players.find((p) => p.controlled) || null;
}

export function ballOwner(state) {
  return state.ball.owner === null ? null : state.players[state.ball.owner];
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER.radius, Math.min(PITCH.x + PITCH.w - PLAYER.radius, p.x));
  p.y = Math.max(PITCH.y + PLAYER.radius, Math.min(PITCH.y + PITCH.h - PLAYER.radius, p.y));
}

function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) {
    p.vx *= Math.exp(-8 * dt);
    p.vy *= Math.exp(-8 * dt);
    return;
  }
  const want = Math.min(speed, dist * 6);
  p.vx += ((dx / dist) * want - p.vx) * Math.min(1, 10 * dt);
  p.vy += ((dy / dist) * want - p.vy) * Math.min(1, 10 * dt);
  if (Math.hypot(p.vx, p.vy) > 12) {
    p.dirx = p.vx / Math.hypot(p.vx, p.vy);
    p.diry = p.vy / Math.hypot(p.vx, p.vy);
  }
}

function stepStamina(p, sprinting, moving, dt) {
  if (sprinting && moving && p.stamina > 0) p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
  else p.stamina = Math.min(STAMINA.max, p.stamina + (moving ? STAMINA.regenWalk : STAMINA.regenIdle) * dt);
}

/** Move the human-controlled player from the input direction. */
export function stepControlled(state, input, dt) {
  const p = controlledPlayer(state);
  if (!p) return;
  const dir = input.direction();
  const sprinting = input.sprinting() && p.stamina > 1;
  let speed = PLAYER.speed * (sprinting ? PLAYER.sprintMul : 1);
  if (state.ball.owner === p.index) speed *= PLAYER.dribbleMul;
  const moving = dir.x !== 0 || dir.y !== 0;
  p.vx += (dir.x * speed - p.vx) * Math.min(1, 12 * dt);
  p.vy += (dir.y * speed - p.vy) * Math.min(1, 12 * dt);
  if (moving) {
    p.dirx = dir.x;
    p.diry = dir.y;
  }
  stepStamina(p, sprinting, moving, dt);
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}

/** Support players drift to their formation spots, shifted toward the ball. */
export function stepSupport(state, team, dt, autopilot) {
  const ball = state.ball;
  const spots = teamSpots(team, ball.x, ball.y);
  for (const p of state.players) {
    if (p.team !== team || p.controlled || p.role === 'GK') continue;
    if (autopilot && ball.owner === p.index) continue; // the AI drives the carrier
    let target = spots[p.index % 5];
    if (p.receiver) target = { x: ball.x, y: ball.y };
    else if (ball.owner === null) {
      const d = Math.hypot(ball.x - p.x, ball.y - p.y);
      const nearest = state.players
        .filter((q) => q.team === team && q.role !== 'GK' && !q.controlled)
        .sort((a, b) => Math.hypot(ball.x - a.x, ball.y - a.y) - Math.hypot(ball.x - b.x, ball.y - b.y))[0];
      if (nearest === p && d < 260) target = { x: ball.x, y: ball.y };
    }
    const speed = PLAYER.speed * 0.82;
    moveToward(p, target.x, target.y, speed, dt);
    stepStamina(p, false, Math.hypot(p.vx, p.vy) > 30, dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampToPitch(p);
  }
}

/** Who controls the ball on the home team, and who chases when nobody does. */
export function updateControl(state) {
  const owner = ballOwner(state);
  for (const p of state.players) p.controlled = false;
  if (owner && owner.team === 0) {
    owner.controlled = true;
    return;
  }
  // Nearest home outfield player to the ball takes control.
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 0 || p.role === 'GK') continue;
    const d = Math.hypot(state.ball.x - p.x, state.ball.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) best.controlled = true;
}

/** A defender glued to the carrier for a moment wins the ball. */
export function stepTackles(state, dt) {
  const owner = ballOwner(state);
  if (!owner) return;
  if (state.ball.ownedT < PLAYER.tackleGrace) return;
  for (const p of state.players) {
    if (p.team === owner.team) continue;
    const d = Math.hypot(owner.x - p.x, owner.y - p.y);
    if (d < PLAYER.tackleRadius) {
      p.tackleT += dt;
      if (p.tackleT >= PLAYER.tackleSeconds) {
        p.tackleT = 0;
        state.ball.owner = p.index;
        state.ball.lastTouch = p.team;
        state.stats.tackles[p.team] += 1;
        return;
      }
    } else {
      p.tackleT = Math.max(0, p.tackleT - dt * 2);
    }
  }
}

/** A loose ball is trapped by the first player close enough to a slow ball. */
export function stepTraps(state) {
  const ball = state.ball;
  if (ball.owner !== null) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  // A ball below head height can be trapped even when it is fast (a keeper
  // blocking a shot); only a ball sailing high over a player cannot.
  if (speed > PLAYER.trapSpeed && ball.z > 30) return;
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    const radius = p.receiver ? PLAYER.receiveRadius : PLAYER.trapRadius;
    const d = Math.hypot(ball.x - p.x, ball.y - p.y);
    if (d < radius && d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    ball.owner = best.index;
    ball.lastTouch = best.team;
    for (const p of state.players) p.receiver = false;
  }
}

/** Pass from the owner to the best teammate in the wanted direction. */
export function doPass(state, wantX, wantY) {
  const owner = ballOwner(state);
  if (!owner) return false;
  const mates = state.players.filter((p) => p.team === owner.team && p.index !== owner.index);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const dx = m.x - owner.x;
    const dy = m.y - owner.y;
    const dist = Math.hypot(dx, dy) || 1;
    const align = (dx * wantX + dy * wantY) / dist;
    const open = nearestFoeDistance(state, m.x, m.y);
    const score = align * 2 - dist / 420 + Math.min(open, 220) / 260 + (m.role === 'FW' ? 0.25 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return false;
  const lead = 0.22;
  kickBall(
    state.ball,
    best.x + best.vx * lead,
    best.y + best.vy * lead,
    BALL.passSpeed,
    26,
    owner.team,
  );
  best.receiver = true;
  state.stats.passes[owner.team] += 1;
  return true;
}

/** Shoot at the opponent's goal, aiming for the far corner from the shooter. */
export function doShoot(state) {
  const owner = ballOwner(state);
  if (!owner) return false;
  const cy = PITCH.y + PITCH.h / 2;
  const goalX = owner.team === 0 ? PITCH.x + PITCH.w : PITCH.x;
  const far = owner.y < cy ? cy + GOAL.mouth / 2 - 22 : cy - GOAL.mouth / 2 + 22;
  const near = owner.y < cy ? cy - GOAL.mouth / 2 + 22 : cy + GOAL.mouth / 2 - 22;
  const aimY = state.random() < 0.62 ? far : near;
  // Aim error: a shot can drift wide of the mouth and bounce off the wall.
  const aimWithError = aimY + (state.random() - 0.5) * 60;
  const dist = Math.hypot(goalX - owner.x, aimWithError - owner.y);
  const speed = Math.min(BALL.shotSpeed + dist * 0.25, BALL.maxSpeed);
  kickBall(state.ball, goalX, aimWithError, speed, 200 + state.random() * 90, owner.team);
  state.stats.shots[owner.team] += 1;
  state.lastShooter = owner.index;
  return true;
}

export function nearestFoeDistance(state, x, y) {
  let best = Infinity;
  const owner = ballOwner(state);
  const team = owner ? owner.team : 0;
  for (const p of state.players) {
    if (p.team === team) continue;
    best = Math.min(best, Math.hypot(p.x - x, p.y - y));
  }
  return best;
}

/** Reset every player to kickoff spots; `team` kicks off with the ball. */
export function resetKickoff(state, team) {
  const ball = state.ball;
  const spots = [teamSpots(0, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2), teamSpots(1, PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2)];
  for (const p of state.players) {
    const spot = spots[p.team][p.index % 5];
    p.x = spot.x;
    p.y = spot.y;
    p.vx = 0;
    p.vy = 0;
    p.dirx = p.team === 0 ? 1 : -1;
    p.diry = 0;
    p.stamina = Math.max(p.stamina, 60);
    p.controlled = false;
    p.receiver = false;
    p.tackleT = 0;
  }
  const kicker = state.players.find((p) => p.team === team && p.role === 'FW');
  kicker.x = PITCH.x + PITCH.w / 2 - (team === 0 ? 26 : -26);
  kicker.y = PITCH.y + PITCH.h / 2;
  kicker.dirx = team === 0 ? 1 : -1;
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.z = 0;
  ball.vz = 0;
  ball.owner = kicker.index;
  ball.lastTouch = team;
  ball.ownedT = 0;
  state.prevOwner = kicker.index;
}
