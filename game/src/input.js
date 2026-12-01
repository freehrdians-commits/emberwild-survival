// Keyboard and mouse input for Emberwild: WASD/arrows to move, E to gather,
// Space or click to swing the axe, F to eat, 1-4 to build and cook, P to pause.
export function createInput(canvas) {
  const keys = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let mouseClicked = false;

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }
  function onKeyUp(event) {
    keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouseClicked = true;
    if (event.button === 0) event.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  function pressed(key) {
    return keys.has(key);
  }

  return {
    // A fresh movement vector each frame, normalised.
    moveVector() {
      let x = 0;
      let y = 0;
      if (pressed('a') || pressed('ArrowLeft')) x -= 1;
      if (pressed('d') || pressed('ArrowRight')) x += 1;
      if (pressed('w') || pressed('ArrowUp')) y -= 1;
      if (pressed('s') || pressed('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
      return { x, y };
    },
    // One-shot actions: each is true once per physical press.
    takeActions() {
      const actions = {
        gather: pressed('e'),
        attack: pressed(' ') || mouseClicked,
        eat: pressed('f'),
        craft: null,
        pause: pressed('p'),
        restart: pressed('r'),
      };
      if (pressed('1')) actions.craft = 'campfire';
      else if (pressed('2')) actions.craft = 'shelter';
      else if (pressed('3')) actions.craft = 'torch';
      else if (pressed('4')) actions.craft = 'meal';
      mouseClicked = false;
      return actions;
    },
    consume(keysToClear) {
      for (const key of keysToClear) keys.delete(key);
    },
    mouse() { return { x: mouseX, y: mouseY }; },
  };
}
