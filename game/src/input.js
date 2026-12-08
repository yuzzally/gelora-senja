// GELORA SENJA: one job — keyboard and mouse, turned into game intents.
// It owns no game logic: it reports held keys and clicks, main.js acts.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 640, y: 360, down: false, clicked: null },
    onKey: null, // (code) => void, for one-press actions
    onClick: null, // (x, y) => void
  };

  const KEYMAP = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    ShiftLeft: 'sprint',
    ShiftRight: 'sprint',
    Space: 'shoot',
    KeyX: 'pass',
    KeyC: 'tackle',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
    Enter: 'start',
  };

  window.addEventListener('keydown', (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (action === 'shoot' || action === 'start') event.preventDefault();
    if (event.repeat) return;
    input.keys.add(action);
    if (input.onKey) input.onKey(action);
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) input.keys.delete(action);
  });
  window.addEventListener('blur', () => input.keys.clear());

  function toGame(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', (event) => {
    const p = toGame(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = toGame(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    input.mouse.clicked = p;
    if (input.onClick) input.onClick(p.x, p.y);
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });

  return input;
}

// The movement vector from the held keys, normalised.
export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('left')) x -= 1;
  if (input.keys.has('right')) x += 1;
  if (input.keys.has('up')) y -= 1;
  if (input.keys.has('down')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}
