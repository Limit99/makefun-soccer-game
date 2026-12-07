// The screenshot scenes behind ?shot=start|play|goal|fulltime. Each one plays
// the real rules forward from a fresh match for a fixed stretch, both teams
// driven by the same AI that plays in the game, so the frame is what a real
// match really looks like — and the same seed always gives the same frame.
import { MATCH_SECONDS, STEP } from './config.js';
import { PHASE_GOAL, PHASE_OVER, PHASE_PLAY, createMatch, resetMatch, stepMatch } from './match.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 46;
const GOAL_LIMIT_SECONDS = 300;

/** Step the match with both teams on AI for `seconds` (or until it ends). */
function autoplay(match, seconds, stopOnGoal) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepMatch(match, null, null, STEP, { autoHome: true });
    if (match.phase === PHASE_OVER) break;
    if (stopOnGoal && match.phase === PHASE_GOAL) break;
  }
}

/**
 * Stage `name` on a fresh match and return the screen to draw over it.
 * start: the title over a live pitch. play: mid-match, ball in open play.
 * goal: the instant after a goal — banner up, crowd roaring, score changed.
 * fulltime: the final whistle, with the result on screen.
 */
export function stageShot(name, match) {
  resetMatch(match);
  if (name === 'start') {
    autoplay(match, START_SECONDS, false);
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    autoplay(match, PLAY_SECONDS, false);
    // If a goal froze the frame, play on past the restart so the cover shows
    // open play, not a banner.
    if (match.phase === PHASE_GOAL || match.phase === PHASE_OVER) {
      autoplay(match, 12, false);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    autoplay(match, GOAL_LIMIT_SECONDS, true);
    if (match.phase !== PHASE_GOAL) {
      // The AI never scored in the window: play on until it does, a little longer.
      autoplay(match, GOAL_LIMIT_SECONDS, true);
    }
    // Hold the banner mid-pop so the frame reads GOAL! at a glance.
    match.phaseT = 0.55;
    match.crowd = 1;
    return { screen: SCREEN_PLAY };
  }
  // fulltime: play the whole match out.
  autoplay(match, MATCH_SECONDS + 30, false);
  return { screen: match.phase === PHASE_OVER ? SCREEN_OVER : SCREEN_PLAY };
}

export { PHASE_GOAL, PHASE_OVER, PHASE_PLAY };
