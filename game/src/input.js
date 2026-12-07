// Keyboard + mouse input. Keys are read as a held set every frame; presses that
// mean something once (pass, shoot, confirm, pause, mute, restart) are queued as
// one-shot actions and drained by the loop. Mouse clicks pass toward the click.
export const ACTION_PASS = 1;
export const ACTION_SHOOT = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_RESTART = 32;

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let click = null;
  let clickFresh = false;

  function press(action) {
    queued |= action;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'KeyX' || event.code === 'Space') press(ACTION_PASS);
    else if (event.code === 'KeyC' || event.code === 'Enter') {
      // Enter confirms on menus; C shoots. Both share one action in play, and the
      // loop only honours the one that fits the screen it is on.
      press(ACTION_SHOOT | ACTION_CONFIRM);
    } else if (event.code === 'KeyP' || event.code === 'Escape') press(ACTION_PAUSE);
    else if (event.code === 'KeyM') press(ACTION_MUTE);
    else if (event.code === 'KeyR') press(ACTION_RESTART);
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
    clickFresh = true;
    press(ACTION_CONFIRM);
  });

  function direction() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const step = MOVE_KEYS[code];
      if (step) {
        x += step[0];
        y += step[1];
      }
    }
    if (x === 0 && y === 0) return { x: 0, y: 0 };
    const len = Math.hypot(x, y);
    return { x: x / len, y: y / len };
  }

  return {
    direction,
    sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    /** Put actions back for the match step to read (pass/shoot survive the menu). */
    requeue(actions) {
      queued |= actions;
    },
    takeClick() {
      if (!clickFresh) return null;
      clickFresh = false;
      return click;
    },
    hasClick() {
      return clickFresh;
    },
  };
}
