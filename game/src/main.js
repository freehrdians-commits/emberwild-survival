// Emberwild entry point: the game loop, the camera, the title / play /
// game-over screens, and the ?shot= staged scenes used for screenshots.
import { createWorld, stepWorld, EVENT_NEW_DAY, EVENT_OVER } from './world.js';
import { drawWorld, drawHud, drawTitle, drawGameOver, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '7');

const audio = createAudio();
const input = createInput(canvas);

let world = createWorld(seed);
let screen = SCREEN_TITLE;
let camera = { x: 0, y: 0 };
let paused = false;
let lastTime = performance.now();
let keysCleared = false;

function resize() {
  // Staged screenshots render at a fixed 1280x800 frame.
  if (shotName) {
    canvas.width = 1280;
    canvas.height = 800;
    canvas.style.width = '1280px';
    canvas.style.height = '800px';
    return;
  }
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  centreCamera();
  render(0);
} else {
  requestAnimationFrame(loop);
}

function centreCamera() {
  camera.x = Math.max(0, Math.min(2400 - canvas.width, world.player.x - canvas.width / 2));
  camera.y = Math.max(0, Math.min(1800 - canvas.height, world.player.y - canvas.height / 2));
}

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const actions = input.takeActions();

  if (screen === SCREEN_TITLE) {
    if (actions.attack || actions.gather) {
      screen = SCREEN_PLAY;
      audio.dawn();
      status.textContent = 'Day 1. Gather wood, stone, berries and fiber before night falls.';
    }
  } else if (screen === SCREEN_PLAY) {
    if (actions.pause) {
      paused = !paused;
      input.consume(['p']);
    }
    if (!paused) {
      const beforeHealth = world.player.health;
      const beforeDay = world.day;
      const events = stepWorld(world, dt, input.moveVector(), actions);
      if (world.player.health < beforeHealth) audio.hurt();
      if (actions.gather) audio.chop();
      if (actions.craft) audio.build();
      if (world.day > beforeDay) audio.dawn();
      if (events & EVENT_OVER) {
        screen = SCREEN_OVER;
        status.textContent = `Game over. You survived ${world.day - 1} nights with a score of ${world.score}.`;
      }
    }
    if (actions.restart) {
      world = createWorld(seed);
      screen = SCREEN_TITLE;
    }
    input.consume(['e', 'f', '1', '2', '3', '4', ' ']);
  } else if (screen === SCREEN_OVER) {
    if (actions.restart) {
      world = createWorld(seed);
      screen = SCREEN_TITLE;
      input.consume(['r']);
    }
  }

  centreCamera();
  render(now / 1000);
  requestAnimationFrame(loop);
}

function render(time) {
  drawWorld(ctx, world, camera, canvas.width, canvas.height, time);
  if (screen === SCREEN_PLAY) drawHud(ctx, world, canvas.width);
  else if (screen === SCREEN_TITLE) drawTitle(ctx, world, canvas.width, canvas.height);
  else if (screen === SCREEN_OVER) drawGameOver(ctx, world, canvas.width, canvas.height);
  if (paused && screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(6,12,8,0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 40px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Paused — press P to continue', canvas.width / 2, canvas.height / 2);
    ctx.textAlign = 'left';
  }
}
