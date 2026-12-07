// Everything the eye sees: the pitch, the players, the ball, the HUD with the
// big scoreboard and clock, and the title / paused / goal / full-time screens.
import { BALL, FONT, GOAL, PALETTE, PITCH, TEAMS, VIEW } from './config.js';
import { drawPitch } from './pitch.js';
import { PHASE_GOAL, PHASE_OVER, clockText, possessionPct } from './match.js';
import { controlledPlayer } from './players.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawPlayer(p, time) {
    const team = TEAMS[p.team];
    const isKeeper = p.role === 'GK';
    const colour = isKeeper ? team.keeper : team.color;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 9, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled-player ring + marker.
    if (p.controlled) {
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
      ctx.stroke();
      const bob = Math.sin(time * 6) * 2;
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30 - bob);
      ctx.lineTo(p.x - 7, p.y - 40 - bob);
      ctx.lineTo(p.x + 7, p.y - 40 - bob);
      ctx.closePath();
      ctx.fill();
    }
    // Body.
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.dirx * 13, p.y + p.diry * 13);
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Stamina bar under the controlled player.
    if (p.controlled) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(p.x - 20, p.y + 20, 40, 6);
      ctx.fillStyle = p.stamina > 30 ? '#4ade80' : '#f87171';
      ctx.fillRect(p.x - 19, p.y + 21, 38 * (p.stamina / 100), 4);
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const lift = ball.z;
    // Shadow on the grass.
    const shadowScale = Math.max(0.45, 1 - lift / 260);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 4, 9 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    const y = ball.y - lift;
    // A pale halo keeps the ball readable at speed and at a glance.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.arc(ball.x, y, BALL.radius + 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(ball.x, y, BALL.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(ball.x - 2, y - 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + 3.5, y + 2.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x + 2, y - 4, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawConfetti(state) {
    for (const c of state.confetti) {
      ctx.fillStyle = `hsl(${c.hue} 85% 60%)`;
      ctx.fillRect(c.x - c.size / 2, c.y - c.size / 2, c.size, c.size * 0.6);
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function drawHUD(state) {
    const cx = VIEW.width / 2;
    const homePoss = possessionPct(state, 0);
    panel(cx - 250, 10, 500, 66);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = TEAMS[0].color;
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillText(TEAMS[0].short, cx - 196, 30);
    ctx.fillStyle = TEAMS[1].color;
    ctx.fillText(TEAMS[1].short, cx + 196, 30);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(`${state.score[0]} — ${state.score[1]}`, cx, 32);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(state.phase === PHASE_OVER ? 'FULL-TIME' : clockText(state), cx, 60);
    // Possession bar.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(cx - 150, 66, 300, 4);
    ctx.fillStyle = TEAMS[0].color;
    ctx.fillRect(cx - 150, 66, 300 * (homePoss / 100), 4);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${TEAMS[0].short} ${homePoss}%`, cx - 250, 86 - 12);
    ctx.textAlign = 'right';
    ctx.fillText(`${100 - homePoss}% ${TEAMS[1].short}`, cx + 250, 86 - 12);
    // Bottom control hint.
    ctx.fillStyle = 'rgba(8, 20, 12, 0.6)';
    ctx.fillRect(0, 692, VIEW.width, 28);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WASD / panah gerak  ·  X oper  ·  C tembak  ·  Shift sprint  ·  P jeda  ·  M suara', cx, 706);
  }

  function drawGoalBanner(state) {
    const b = state.goalBanner;
    if (!b) return;
    const pop = Math.min(1, state.phaseT * 4);
    const scale = 0.7 + 0.3 * pop;
    const cx = VIEW.width / 2;
    const cy = 300;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 92px ${FONT}`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText('GOAL!', 0, 0);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('GOAL!', 0, 0);
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${TEAMS[b.team].name} — ${b.name}`, 0, 66);
    ctx.restore();
  }

  function overlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(6, 16, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accent || PALETTE.gold;
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText(title, VIEW.width / 2, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `20px ${FONT}`;
    let y = 256;
    for (const line of lines) {
      ctx.fillText(line, VIEW.width / 2, y);
      y += 30;
    }
  }

  function drawTitle(state) {
    overlay('KAMPUNG KICKOFF', [
      'Sepak bola 5 lawan 5 — laga 3 menit, Kampung FC vs Biru FC',
      '',
      'WASD / panah — gerak      X — oper      C — tembak      Shift — sprint',
      'Klik mouse — oper ke arah klik      P — jeda      M — suara',
      '',
      'Cetak gol sebanyak-banyaknya sebelum peluit akhir!',
    ]);
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 4);
    ctx.fillStyle = `rgba(250, 204, 21, ${pulse})`;
    ctx.font = `bold 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('TEKAN ENTER ATAU KLIK UNTUK MULAI', VIEW.width / 2, 540);
  }

  function drawFullTime(state) {
    const homePoss = possessionPct(state, 0);
    const winner = state.score[0] === state.score[1]
      ? 'SERI!'
      : `${TEAMS[state.score[0] > state.score[1] ? 0 : 1].name} MENANG!`;
    const lines = [
      `${TEAMS[0].name}  ${state.score[0]} — ${state.score[1]}  ${TEAMS[1].name}`,
      '',
      winner,
    ];
    for (const s of state.scorers) {
      lines.push(`Gol ${s.minute}' — ${s.name} (${TEAMS[s.team].short})`);
    }
    if (state.scorers.length === 0) lines.push('Tidak ada gol — pertahanan terlalu rapat!');
    // Keep the panel on screen: show at most 5 scorers, then a summary line.
    const shown = lines.filter((l) => l.startsWith('Gol '));
    if (shown.length > 5) {
      const extra = shown.length - 5;
      lines.splice(3 + 5, extra, `…dan ${extra} gol lainnya`);
    }
    lines.push('');
    lines.push(`Tembakan: ${state.stats.shots[0]} — ${state.stats.shots[1]}    Operan: ${state.stats.passes[0]} — ${state.stats.passes[1]}`);
    lines.push(`Penguasaan bola: ${TEAMS[0].short} ${homePoss}% — ${100 - homePoss}% ${TEAMS[1].short}`);
    lines.push('');
    lines.push('Tekan R untuk main lagi');
    overlay('FULL-TIME', lines, '#ffffff');
  }

  function draw(state, screen) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawPitch(ctx, state, state.time);
    const sorted = [...state.players].sort((a, b) => a.y - b.y);
    for (const p of sorted) drawPlayer(p, state.time);
    drawBall(state);
    drawConfetti(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
      drawHUD(state);
    }
    if (state.phase === PHASE_GOAL) drawGoalBanner(state);
    if (screen === SCREEN_TITLE) drawTitle(state);
    else if (screen === SCREEN_PAUSED) {
      overlay('JEDA', ['Tekan P untuk lanjut bermain', 'M — suara'], '#ffffff');
    } else if (screen === SCREEN_OVER) drawFullTime(state);
  }

  return { draw };
}
