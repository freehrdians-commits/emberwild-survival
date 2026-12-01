// Staged screenshot scenes for ?shot=start|play|night. Each one plays the real
// simulation forward from a fresh seeded world with a simple autopilot, so the
// frame is what a short game really looks like and the same seed always gives
// the same frame. Never edited, composited or borrowed: the canvas draws it.
import { createWorld, stepWorld, distance, nearestGatherable, nearestResource, craft, eatBerries, isNight } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const START_SECONDS = 4;
const PLAY_SECONDS = 38;
const NIGHT_SECONDS = 60;

// Walk toward the nearest gatherable and chop it; at night, stand by the fire.
function autopilot(world) {
  const p = world.player;
  if (isNight(world.timeOfDay) && world.fires.length) {
    const fire = world.fires[0];
    const dx = fire.x - p.x;
    const dy = fire.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 70) return { x: dx / d, y: dy / d };
    return { x: 0, y: 0 };
  }
  const node = nearestResource(world);
  if (!node) return { x: 0, y: 0 };
  const dx = node.x - p.x;
  const dy = node.y - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 46) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

function runFor(world, seconds, buildPlan) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const move = autopilot(world);
    const near = nearestGatherable(world);
    const wolfNear = world.wolves.some((w) => w.alive && distance(w.x, w.y, world.player.x, world.player.y) < 70);
    const actions = { gather: !!near && Math.hypot(near.x - world.player.x, near.y - world.player.y) < 48, attack: wolfNear, eat: false, craft: null };
    if (buildPlan) buildPlan(world, i);
    stepWorld(world, STEP, move, actions);
    if (world.over) break;
  }
}

// The play scene gathers by day, then builds a fire and a shelter at dusk.
function playPlan(world, stepIndex) {
  if (stepIndex === Math.floor(30 / STEP)) craft(world, 'campfire');
  if (stepIndex === Math.floor(31 / STEP)) craft(world, 'shelter');
  if (stepIndex === Math.floor(32 / STEP)) craft(world, 'torch');
}

// The night scene gathers, builds, then holds by the fire through the wolf hour.
function nightPlan(world, stepIndex) {
  playPlan(world, stepIndex);
  if (world.player.hunger < 60 && world.inventory.berries > 0) eatBerries(world);
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: dawn title over a fresh island. play: mid-day gathering with a
 * campfire and shelter already built. night: night wolves circling the fire.
 */
export function stageShot(name, world) {
  if (name === 'night') {
    runFor(world, NIGHT_SECONDS, nightPlan);
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, playPlan);
    return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  runFor(world, START_SECONDS, null);
  return { screen: SCREEN_TITLE };
}
