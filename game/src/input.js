// Pilot input: keyboard, mouse steering and touch drag all feed one
// control state, so the flight model never cares which device is flying.

export function createInput(canvas, onFirstGesture) {
  const keys = new Set();
  const state = {
    bank: 0, // -1 left .. 1 right
    pitch: 0, // -1 descend .. 1 climb
    throttleDelta: 0,
    brake: false,
    pointerActive: false,
    pointerBank: 0,
    pointerPitch: 0,
    pressed: new Set(),
  };
  let gestured = false;
  const gesture = () => {
    if (!gestured) {
      gestured = true;
      if (onFirstGesture) onFirstGesture();
    }
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (!keys.has(key)) state.pressed.add(key);
    keys.add(key);
    gesture();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  const pointerToControls = (event) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    state.pointerBank = Math.max(-1, Math.min(1, nx * 1.25));
    state.pointerPitch = Math.max(-1, Math.min(1, -ny * 1.15));
  };
  canvas.addEventListener('pointerdown', (event) => {
    state.pointerActive = true;
    canvas.setPointerCapture(event.pointerId);
    pointerToControls(event);
    gesture();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (state.pointerActive) pointerToControls(event);
  });
  const release = () => {
    state.pointerActive = false;
    state.pointerBank = 0;
    state.pointerPitch = 0;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    state.throttleDelta += event.deltaY < 0 ? 0.06 : -0.06;
    gesture();
  }, { passive: false });

  function poll(dt) {
    let bank = 0;
    let pitch = 0;
    if (keys.has('arrowleft') || keys.has('a')) bank -= 1;
    if (keys.has('arrowright') || keys.has('d')) bank += 1;
    if (keys.has('arrowup') || keys.has('w')) pitch += 1;
    if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
    if (state.pointerActive) {
      bank = state.pointerBank;
      pitch = state.pointerPitch;
    }
    state.bank = bank;
    state.pitch = pitch;
    if (keys.has('shift')) state.throttleDelta += dt * 0.55;
    if (keys.has('control') || keys.has('c')) state.throttleDelta -= dt * 0.55;
    if (keys.has('q')) state.throttleDelta -= dt * 0.4;
    if (keys.has('e')) state.throttleDelta += dt * 0.4;
    state.brake = keys.has(' ') || keys.has('b');
    return state;
  }

  function consumeThrottle() {
    const delta = state.throttleDelta;
    state.throttleDelta = 0;
    return delta;
  }

  function wasPressed(...names) {
    return names.some((name) => state.pressed.has(name));
  }

  function endFrame() {
    state.pressed.clear();
  }

  return { poll, consumeThrottle, wasPressed, endFrame, state };
}
