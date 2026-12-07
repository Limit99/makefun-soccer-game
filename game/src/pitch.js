// Drawing the pitch, the goals and the stands. The crowd is a fixed set of
// dots around the pitch (seeded once, so every load looks the same); when the
// crowd excitement rises — after a goal — the dots jump and brighten.
import { GOAL, PALETTE, PITCH } from './config.js';
import { createRandom } from './random.js';

const CROWD_DOTS = [];
{
  const random = createRandom(20261207);
  const strips = [
    { x0: 8, y0: 8, x1: 1272, y1: 96 },
    { x0: 8, y0: 632, x1: 1272, y1: 712 },
    { x0: 8, y0: 108, x1: 60, y1: 620 },
    { x0: 1220, y0: 108, x1: 1272, y1: 620 },
  ];
  for (const strip of strips) {
    for (let x = strip.x0 + 4; x < strip.x1; x += 13) {
      for (let y = strip.y0 + 5; y < strip.y1; y += 12) {
        CROWD_DOTS.push({
          x: x + random() * 7,
          y: y + random() * 6,
          hue: Math.floor(random() * 360),
          phase: random() * Math.PI * 2,
          size: 2.4 + random() * 1.8,
        });
      }
    }
  }
}

function drawCrowd(ctx, time, excitement) {
  for (let i = 0; i < CROWD_DOTS.length; i += 1) {
    const dot = CROWD_DOTS[i];
    const jump = excitement * Math.abs(Math.sin(time * 9 + dot.phase)) * 7;
    const light = 42 + excitement * 34;
    ctx.fillStyle = `hsl(${dot.hue} 55% ${light}%)`;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGoal(ctx, side) {
  // side: -1 is the home (left) goal, +1 the away (right) goal.
  const x0 = side < 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
  const top = PITCH.y + PITCH.h / 2 - GOAL.mouth / 2;
  const bottom = top + GOAL.mouth;
  // Net: a translucent box behind the line, with a mesh.
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(x0, top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = PALETTE.net;
  ctx.lineWidth = 1;
  for (let x = x0 + 7; x <= x0 + GOAL.depth; x += 7) {
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
  }
  for (let y = top + 7; y <= bottom; y += 7) {
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + GOAL.depth, y);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.fillStyle = PALETTE.post;
  ctx.fillRect(PITCH.x + (side < 0 ? -5 : -1), top - 3, 6, 6);
  ctx.fillRect(PITCH.x + (side < 0 ? -5 : -1), bottom - 3, 6, 6);
  ctx.fillRect(side < 0 ? PITCH.x - 3 : PITCH.x + PITCH.w - 3, top, 6, GOAL.mouth);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Paint the whole backdrop: stands, crowd, grass, markings and goals. */
export function drawPitch(ctx, state, time) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, 1280, 100);
  ctx.fillRect(0, 628, 1280, 92);
  ctx.fillRect(0, 100, 60, 528);
  ctx.fillRect(1220, 100, 60, 528);
  drawCrowd(ctx, time, state.crowd);

  // Grass with mowing stripes.
  const stripeW = PITCH.w / 14;
  for (let i = 0; i < 14; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(PITCH.x + i * stripeW, PITCH.y, stripeW + 1, PITCH.h);
  }

  // Markings.
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  line(ctx, cx, PITCH.y, cx, PITCH.y + PITCH.h);
  ctx.beginPath();
  ctx.arc(cx, cy, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    const edge = side < 0 ? PITCH.x : PITCH.x + PITCH.w;
    const boxW = 150;
    const boxH = 300;
    const sixW = 62;
    const sixH = 184;
    ctx.strokeRect(side < 0 ? edge : edge - boxW, cy - boxH / 2, boxW, boxH);
    ctx.strokeRect(side < 0 ? edge : edge - sixW, cy - sixH / 2, sixW, sixH);
    ctx.beginPath();
    ctx.arc(edge + side * 104, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Corner arcs.
    ctx.beginPath();
    ctx.arc(edge, PITCH.y, 14, side < 0 ? 0 : Math.PI / 2, side < 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(edge, PITCH.y + PITCH.h, 14, side < 0 ? -Math.PI / 2 : Math.PI, side < 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }

  drawGoal(ctx, -1);
  drawGoal(ctx, 1);
}
