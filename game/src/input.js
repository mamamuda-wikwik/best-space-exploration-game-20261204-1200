// STARLIGHT SALVAGE — keyboard and mouse input.
// Tracks which keys are held, and where the mouse is and what it
// clicked. The game reads this state each frame; nothing here moves
// the ship by itself.

import { KEYS } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
  let anyKey = false;

  function codeOf(event) {
    return event.code;
  }

  function onKeyDown(event) {
    // Space scrolls the page in a browser; the game owns it instead.
    if (event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    keys.add(codeOf(event));
    anyKey = true;
  }

  function onKeyUp(event) {
    keys.delete(codeOf(event));
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
    mouse.clicked = true;
    mouse.clickX = mouse.x;
    mouse.clickY = mouse.y;
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  // Is any of the codes in `list` held right now?
  function held(list) {
    return list.some((code) => keys.has(code));
  }

  return {
    // Raw held-key test.
    held,
    get thrust() {
      return held(KEYS.thrust);
    },
    get brake() {
      return held(KEYS.brake);
    },
    get left() {
      return held(KEYS.left);
    },
    get right() {
      return held(KEYS.right);
    },
    get survey() {
      return held(KEYS.survey);
    },
    get pulse() {
      return held(KEYS.pulse);
    },
    get pause() {
      return held(KEYS.pause);
    },
    get mute() {
      return held(KEYS.mute);
    },
    get start() {
      return held(KEYS.start);
    },
    get restart() {
      return held(KEYS.restart);
    },
    // True once after any key was pressed since the last check.
    takeAnyKey() {
      const was = anyKey;
      anyKey = false;
      return was;
    },
    mouse,
    // True once after a mouse click since the last check.
    takeClick() {
      const was = mouse.clicked;
      mouse.clicked = false;
      return was ? { x: mouse.clickX, y: mouse.clickY } : null;
    },
    // A key that was pressed this frame is still in the set until the
    // game consumes it with takeKey.
    takeKey(code) {
      if (!keys.has(code)) return false;
      keys.delete(code);
      return true;
    },
  };
}
