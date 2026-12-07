// Keyboard and mouse input: arrows/WASD fly, E scans, Enter starts, R restarts, M mutes.
export function makeInput() {
  return {
    thrust: false, left: false, right: false, brake: false,
    scanQueued: false, startQueued: false, restartQueued: false, muteQueued: false,
    mouse: { x: 0, y: 0, clicked: false },
  };
}

const KEYMAP = {
  ArrowUp: 'thrust', KeyW: 'thrust',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowDown: 'brake', KeyS: 'brake',
};

export function bindInput(input, canvas, onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) { gestured = true; onFirstGesture(); }
  };
  window.addEventListener('keydown', (e) => {
    gesture();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    const field = KEYMAP[e.code];
    if (field) input[field] = true;
    if (e.code === 'KeyE' || e.code === 'Space') input.scanQueued = true;
    if (e.code === 'Enter') input.startQueued = true;
    if (e.code === 'KeyR') input.restartQueued = true;
    if (e.code === 'KeyM') input.muteQueued = true;
  });
  window.addEventListener('keyup', (e) => {
    const field = KEYMAP[e.code];
    if (field) input[field] = false;
  });
  canvas.addEventListener('pointerdown', (e) => {
    gesture();
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
    input.mouse.clicked = true;
  });
  window.addEventListener('blur', () => {
    input.thrust = input.left = input.right = input.brake = false;
  });
}

export function consumeQueued(input) {
  const q = {
    scan: input.scanQueued, start: input.startQueued,
    restart: input.restartQueued, mute: input.muteQueued,
  };
  input.scanQueued = input.startQueued = input.restartQueued = input.muteQueued = false;
  return q;
}
