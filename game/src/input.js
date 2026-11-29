// input.js — one keyboard, two chefs. Player 1 plays on the left hand
// (WASD + F/G/H), Player 2 on the right (arrows + comma/period/slash),
// so a versus match needs nothing but the keyboard the game already has.
//
// The module keeps two views of the keys: `down` (held right now) and
// `justPressed` (pressed since the last frame was consumed). The game loop
// calls consume() once per frame, after stepping, so an attack press is
// never read twice and never lost between frames.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  light: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  light: 'Comma',
  heavy: 'Period',
  special: 'Slash',
};

// Menu keys both players share.
export const MENU_KEYS = {
  confirm: ['Enter', 'Space'],
  back: ['Escape', 'Backspace'],
};

export function createInput() {
  return {
    down: new Set(),
    pressed: new Set(),
    anyPressed: false,
  };
}

// Wire the keyboard. `onFirstGesture` runs once, on the first keydown,
// so audio can start (browsers block sound before a gesture).
export function attachKeyboard(input, onFirstGesture) {
  let gestured = false;
  const down = (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (!e.repeat) {
      input.pressed.add(e.code);
      input.anyPressed = true;
    }
    input.down.add(e.code);
    if (!gestured) {
      gestured = true;
      if (onFirstGesture) onFirstGesture();
    }
  };
  const up = (e) => {
    input.down.delete(e.code);
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

// Read one player's held + just-pressed state from a key map.
export function playerInput(input, keys) {
  return {
    left: input.down.has(keys.left),
    right: input.down.has(keys.right),
    jump: input.pressed.has(keys.jump),
    block: input.down.has(keys.block),
    light: input.pressed.has(keys.light),
    heavy: input.pressed.has(keys.heavy),
    special: input.pressed.has(keys.special),
  };
}

// True when any of the given codes was pressed since the last consume.
export function anyOfPressed(input, codes) {
  return codes.some((c) => input.pressed.has(c));
}

// Clear the just-pressed set. Called once per frame, after the step.
export function consume(input) {
  input.pressed.clear();
  input.anyPressed = false;
}

// Test hook: pretend a key was pressed (used by the play check).
export function fakePress(input, code) {
  input.down.add(code);
  input.pressed.add(code);
  input.anyPressed = true;
}

export function fakeRelease(input, code) {
  input.down.delete(code);
}
