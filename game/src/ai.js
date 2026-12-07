// The AI: one brain per team, mirrored. The carrier dribbles toward the
// opponent's goal, passes when pressed, shoots in range; the nearest
// outfielders press the carrier, the rest hold a shifted formation; the
// keeper tracks the ball along the line and rushes a loose ball near goal.
import { GOAL, KEEPER_RUSH, PITCH, PLAYER, SHOOT_RANGE } from './config.js';
import { ballOwner, doPass, doShoot, teamSpots } from './players.js';

function goalX(team) {
  return team === 0 ? PITCH.x + PITCH.w : PITCH.x;
}

function ownGoalX(team) {
  return team === 0 ? PITCH.x : PITCH.x + PITCH.w;
}

function distToGoal(p, team) {
  const cy = PITCH.y + PITCH.h / 2;
  return Math.hypot(goalX(team) - p.x, cy - p.y);
}

function stepKeeper(state, p, dt) {
  const ball = state.ball;
  const cy = PITCH.y + PITCH.h / 2;
  const line = ownGoalX(p.team) + (p.team === 0 ? 26 : -26);
  let tx = line;
  let ty = cy + (ball.y - cy) * 0.42;
  ty = Math.max(cy - GOAL.mouth / 2 + 6, Math.min(cy + GOAL.mouth / 2 - 6, ty));
  const ballToGoal = Math.abs(ball.x - ownGoalX(p.team));
  const ballComing = p.team === 0 ? ball.vx < -160 : ball.vx > 160;
  if (ball.owner === null && ballToGoal < KEEPER_RUSH && (ballComing || Math.hypot(ball.vx, ball.vy) < 120)) {
    tx = ball.x + (p.team === 0 ? 14 : -14);
    ty = ball.y;
  }
  // A shot flying at the goal: track the ball itself, so central shots can be
  // saved — only the corners stay out of reach. The keeper reacts late, at
  // the same pace as everyone else, so a well-placed shot still scores.
  const shotAtGoal = ball.owner === null && ballToGoal < 340 && ballComing;
  if (shotAtGoal) {
    ty = Math.max(cy - GOAL.mouth / 2 + 4, Math.min(cy + GOAL.mouth / 2 - 4, ball.y));
  }
  const speed = PLAYER.speed * 1.05;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    p.vx += ((dx / dist) * speed - p.vx) * Math.min(1, 10 * dt);
    p.vy += ((dy / dist) * speed - p.vy) * Math.min(1, 10 * dt);
  } else {
    p.vx *= Math.exp(-8 * dt);
    p.vy *= Math.exp(-8 * dt);
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = Math.max(PITCH.x + PLAYER.radius, Math.min(PITCH.x + PITCH.w - PLAYER.radius, p.x));
  p.y = Math.max(PITCH.y + PLAYER.radius, Math.min(PITCH.y + PITCH.h - PLAYER.radius, p.y));
}

/** Drive one whole team for a step. `team` 0 attacks right, 1 attacks left. */
export function stepTeamAI(state, team, dt) {
  const ball = state.ball;
  const owner = ballOwner(state);
  const cy = PITCH.y + PITCH.h / 2;
  const spots = teamSpots(team, ball.x, ball.y);
  const mates = state.players.filter((p) => p.team === team);

  for (const p of mates) {
    if (p.role === 'GK') {
      stepKeeper(state, p, dt);
      continue;
    }
    let tx;
    let ty;
    let speed = PLAYER.speed * 0.86;
    if (owner && owner.team === team && owner.index === p.index) {
      // The carrier: dribble at goal, veer away from the nearest foe.
      const gx = goalX(team);
      let dirX = gx - p.x;
      let dirY = cy - p.y;
      let foe = null;
      let foeD = Infinity;
      for (const q of state.players) {
        if (q.team === team) continue;
        const d = Math.hypot(q.x - p.x, q.y - p.y);
        if (d < foeD) {
          foeD = d;
          foe = q;
        }
      }
      if (foe && foeD < 120) {
        const awayX = p.x - foe.x;
        const awayY = p.y - foe.y;
        dirX += (awayX / (foeD || 1)) * 90;
        dirY += (awayY / (foeD || 1)) * 90;
      }
      const len = Math.hypot(dirX, dirY) || 1;
      tx = p.x + (dirX / len) * 60;
      ty = p.y + (dirY / len) * 60;
      speed = PLAYER.speed * PLAYER.dribbleMul;
      // One decision per cooldown, not one per frame: pressed hard? Pass to
      // the most open mate. In range? Shoot.
      p.aiT -= dt;
      if (p.aiT <= 0) {
        if (foe && foeD < 48) {
          const gx2 = goalX(team);
          doPass(state, gx2 - p.x, cy - p.y);
        } else if (distToGoal(p, team) < SHOOT_RANGE && Math.abs(p.y - cy) < 210) {
          doShoot(state);
        }
        p.aiT = 0.45 + state.random() * 0.45;
      }
    } else if (owner && owner.team === team) {
      // Support run: push up-field of the carrier, spread wide.
      const ahead = team === 0 ? 150 : -150;
      tx = owner.x + ahead * (p.role === 'FW' ? 1 : 0.45) + (p.index % 2 === 0 ? 60 : -60);
      ty = spots[p.index % 5].y;
      tx = Math.max(PITCH.x + 30, Math.min(PITCH.x + PITCH.w - 30, tx));
    } else if (owner && owner.team !== team) {
      // Defending: the nearest presses, the next cuts the lane, rest fall back.
      const pressers = mates
        .filter((q) => q.role !== 'GK')
        .sort((a, b) => Math.hypot(owner.x - a.x, owner.y - a.y) - Math.hypot(owner.x - b.x, owner.y - b.y));
      if (pressers[0] === p) {
        tx = owner.x + owner.dirx * 26;
        ty = owner.y + owner.diry * 26;
        speed = PLAYER.speed * 0.96;
      } else if (pressers[1] === p) {
        tx = (owner.x + goalX(team)) / 2;
        ty = (owner.y + cy) / 2;
      } else {
        tx = spots[p.index % 5].x;
        ty = spots[p.index % 5].y;
      }
    } else {
      // Loose ball: the nearest chases, the rest hold shape.
      const chasers = mates
        .filter((q) => q.role !== 'GK')
        .sort((a, b) => Math.hypot(ball.x - a.x, ball.y - a.y) - Math.hypot(ball.x - b.x, ball.y - b.y));
      if (chasers[0] === p) {
        tx = ball.x + ball.vx * 0.18;
        ty = ball.y + ball.vy * 0.18;
        speed = PLAYER.speed * 1.02;
      } else {
        tx = spots[p.index % 5].x;
        ty = spots[p.index % 5].y;
      }
    }
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4) {
      const want = Math.min(speed, dist * 6);
      p.vx += ((dx / dist) * want - p.vx) * Math.min(1, 10 * dt);
      p.vy += ((dy / dist) * want - p.vy) * Math.min(1, 10 * dt);
      p.dirx = p.vx / (Math.hypot(p.vx, p.vy) || 1);
      p.diry = p.vy / (Math.hypot(p.vx, p.vy) || 1);
    } else {
      p.vx *= Math.exp(-8 * dt);
      p.vy *= Math.exp(-8 * dt);
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(PITCH.x + PLAYER.radius, Math.min(PITCH.x + PITCH.w - PLAYER.radius, p.x));
    p.y = Math.max(PITCH.y + PLAYER.radius, Math.min(PITCH.y + PITCH.h - PLAYER.radius, p.y));
    if (p.stamina !== undefined) {
      p.stamina = Math.min(100, p.stamina + 12 * dt);
    }
  }
}
