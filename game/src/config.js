// Kampung Kickoff — every tuning number and colour in one place.
// The pitch is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The pitch rectangle, in logical pixels. Its centre is (640, 364). */
export const PITCH = { x: 72, y: 108, w: 1136, h: 512 };

/** Goal mouth: depth the ball can travel into the net, and mouth height. */
export const GOAL = { depth: 30, mouth: 150, crossbar: 42 };

/** A full match lasts 3 minutes of play clock. */
export const MATCH_SECONDS = 180;

/** Seconds the GOAL! banner holds the game before the restart kickoff. */
export const GOAL_HOLD_SECONDS = 2.6;

export const TEAMS = [
  {
    key: 'home',
    name: 'KAMPUNG FC',
    short: 'KPG',
    color: '#e63946',
    dark: '#8f1d27',
    trim: '#ffffff',
    keeper: '#facc15',
    names: ['Budi', 'Agus', 'Slamet', 'Joko', 'Rudi'],
  },
  {
    key: 'away',
    name: 'BIRU FC',
    short: 'BRU',
    color: '#2563eb',
    dark: '#163a8a',
    trim: '#ffffff',
    keeper: '#fb923c',
    names: ['Andi', 'Dedi', 'Eko', 'Fajar', 'Gilang'],
  },
];

/** Roles in a 5-a-side team: 1 keeper, 2 defenders, 1 midfielder, 1 forward. */
export const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];

export const PLAYER = {
  radius: 13,
  speed: 215,
  sprintMul: 1.38,
  dribbleMul: 0.92,
  accel: 2600,
  /** How close a defender must stay to a carrier, in seconds, to win the ball. */
  tackleSeconds: 0.8,
  /** Grace after gaining the ball: nobody can be tackled this soon. */
  tackleGrace: 0.9,
  tackleRadius: 27,
  /** A loose ball slower than this can be trapped by the nearest player. */
  trapSpeed: 430,
  trapRadius: 24,
  receiveRadius: 32,
};

export const BALL = {
  radius: 8,
  friction: 0.55,
  shotFriction: 0.28,
  passSpeed: 560,
  shotSpeed: 880,
  maxSpeed: 1150,
  gravity: 950,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 32,
  regenWalk: 14,
  regenIdle: 26,
};

/** How far from its goal the AI keeper may rush out to meet a loose ball. */
export const KEEPER_RUSH = 170;
/** Inside this distance from the goal the AI carrier takes a shot. */
export const SHOOT_RANGE = 330;

export const PALETTE = {
  backdrop: '#0d1f14',
  stand: '#12291b',
  grassA: '#3aa655',
  grassB: '#35994d',
  line: 'rgba(255,255,255,0.92)',
  net: 'rgba(255,255,255,0.55)',
  post: '#f8fafc',
  panel: 'rgba(8, 20, 12, 0.82)',
  text: '#f1f5f9',
  muted: '#a7c4ae',
  gold: '#facc15',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
