// Emberwild world: a seeded island of trees, rocks, berry bushes and ponds,
// the player, the wolves, and the survival simulation that ticks them.
import { WORLD, DAY, PLAYER, WOLF, GATHER, CRAFT, SCORE } from './config.js';
import { makeRandom, rangeRandom } from './random.js';

export const KIND_TREE = 'tree';
export const KIND_ROCK = 'rock';
export const KIND_BUSH = 'bush';
export const KIND_GRASS = 'grass';
export const KIND_POND = 'pond';
export const KIND_FIRE = 'campfire';
export const KIND_SHELTER = 'shelter';
export const KIND_WOLF = 'wolf';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1;
export const EVENT_NEW_DAY = 2;

export function phaseOf(timeOfDay) {
  if (timeOfDay < DAY.dawnEnd) return 'dawn';
  if (timeOfDay < DAY.dayEnd) return 'day';
  if (timeOfDay < DAY.duskEnd) return 'dusk';
  return 'night';
}

export function isNight(timeOfDay) {
  return phaseOf(timeOfDay) === 'night';
}

function scatter(rng, count, margin) {
  const spots = [];
  for (let i = 0; i < count; i += 1) {
    spots.push({
      x: rangeRandom(rng, margin, WORLD.width - margin),
      y: rangeRandom(rng, margin, WORLD.height - margin),
    });
  }
  return spots;
}

export function createWorld(seed) {
  const rng = makeRandom(seed);
  const nodes = [];
  for (const spot of scatter(rng, WORLD.treeCount, 70)) {
    nodes.push({ kind: KIND_TREE, x: spot.x, y: spot.y, hits: 0, alive: true, sway: rng() * Math.PI * 2 });
  }
  for (const spot of scatter(rng, WORLD.rockCount, 70)) {
    nodes.push({ kind: KIND_ROCK, x: spot.x, y: spot.y, hits: 0, alive: true, size: rangeRandom(rng, 16, 30) });
  }
  for (const spot of scatter(rng, WORLD.bushCount, 70)) {
    nodes.push({ kind: KIND_BUSH, x: spot.x, y: spot.y, hits: 0, alive: true, berries: 3 });
  }
  for (const spot of scatter(rng, WORLD.grassCount, 60)) {
    nodes.push({ kind: KIND_GRASS, x: spot.x, y: spot.y, hits: 0, alive: true });
  }
  for (const spot of scatter(rng, WORLD.pondCount, 220)) {
    nodes.push({ kind: KIND_POND, x: spot.x, y: spot.y, radius: rangeRandom(rng, 70, 120), alive: true });
  }
  return {
    seed,
    nodes,
    wolves: [],
    fires: [],
    shelters: [],
    player: {
      x: WORLD.width / 2, y: WORLD.height / 2,
      health: PLAYER.maxHealth, hunger: PLAYER.maxHunger,
      warmth: PLAYER.maxWarmth, stamina: PLAYER.maxStamina,
      facing: 1, moving: false, swingTimer: 0, hurtTimer: 0,
      hasTorch: false, attackCooldown: 0,
    },
    inventory: { wood: 0, stone: 0, berries: 0, fiber: 0, meat: 0 },
    gathered: 0,
    wolvesBeaten: 0,
    day: 1,
    timeOfDay: 0.12,
    elapsed: 0,
    score: 0,
    message: '',
    messageTimer: 0,
    nightSpawned: false,
    over: false,
  };
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function nearestNode(world, kind, x, y, maxDistance) {
  let best = null;
  let bestDistance = maxDistance;
  for (const node of world.nodes) {
    if (!node.alive || node.kind !== kind) continue;
    const d = distance(x, y, node.x, node.y);
    if (d < bestDistance) { best = node; bestDistance = d; }
  }
  return best;
}

export function nearestGatherable(world) {
  const p = world.player;
  let best = null;
  let bestDistance = GATHER.gatherRange;
  for (const node of world.nodes) {
    if (!node.alive) continue;
    if (node.kind !== KIND_TREE && node.kind !== KIND_ROCK && node.kind !== KIND_BUSH && node.kind !== KIND_GRASS) continue;
    const d = distance(p.x, p.y, node.x, node.y);
    if (d < bestDistance) { best = node; bestDistance = d; }
  }
  return best;
}

// The nearest gatherable at any distance, for steering toward it.
export function nearestResource(world) {
  const p = world.player;
  let best = null;
  let bestDistance = Infinity;
  for (const node of world.nodes) {
    if (!node.alive) continue;
    if (node.kind !== KIND_TREE && node.kind !== KIND_ROCK && node.kind !== KIND_BUSH && node.kind !== KIND_GRASS) continue;
    const d = distance(p.x, p.y, node.x, node.y);
    if (d < bestDistance) { best = node; bestDistance = d; }
  }
  return best;
}

function addToInventory(world, resource, amount) {
  world.inventory[resource] += amount;
  world.gathered += amount;
  world.score += amount * SCORE.perResource;
}

export function gather(world) {
  const node = nearestGatherable(world);
  const p = world.player;
  if (!node || p.attackCooldown > 0) return false;
  p.attackCooldown = PLAYER.attackCooldownSeconds;
  p.swingTimer = 0.25;
  node.hits += 1;
  if (node.kind === KIND_TREE && node.hits >= GATHER.hitsToFell) {
    node.alive = false;
    addToInventory(world, 'wood', GATHER.treeWood);
    world.message = `+${GATHER.treeWood} wood`;
  } else if (node.kind === KIND_ROCK && node.hits >= GATHER.hitsToFell) {
    node.alive = false;
    addToInventory(world, 'stone', GATHER.rockStone);
    world.message = `+${GATHER.rockStone} stone`;
  } else if (node.kind === KIND_BUSH) {
    node.alive = false;
    addToInventory(world, 'berries', GATHER.bushBerries);
    world.message = `+${GATHER.bushBerries} berries`;
  } else if (node.kind === KIND_GRASS) {
    node.alive = false;
    addToInventory(world, 'fiber', GATHER.grassFiber);
    world.message = `+${GATHER.grassFiber} fiber`;
  } else {
    world.message = 'Chop…';
  }
  world.messageTimer = 1.2;
  return true;
}

export function eatBerries(world) {
  if (world.inventory.berries < 1) { world.message = 'No berries — pick a bush!'; world.messageTimer = 1.5; return false; }
  world.inventory.berries -= 1;
  world.player.hunger = Math.min(PLAYER.maxHunger, world.player.hunger + 22);
  world.message = 'Ate berries (+22 food)';
  world.messageTimer = 1.2;
  return true;
}

export function canAfford(world, recipe) {
  return Object.keys(recipe).every((key) => key === 'label' || key === 'key' || world.inventory[key] >= recipe[key]);
}

export function craft(world, name) {
  const recipe = CRAFT[name];
  if (!recipe || !canAfford(world, recipe)) {
    world.message = `Need ${Object.keys(recipe).filter((k) => k !== 'label' && k !== 'key').map((k) => `${recipe[k]} ${k}`).join(', ')}`;
    world.messageTimer = 1.6;
    return false;
  }
  const p = world.player;
  if (name === 'campfire') {
    for (const key of Object.keys(recipe)) if (key !== 'label' && key !== 'key') world.inventory[key] -= recipe[key];
    world.fires.push({ x: p.x + p.facing * 44, y: p.y + 26, radius: 150, lit: true });
    world.message = 'Campfire built — warmth and light!';
  } else if (name === 'shelter') {
    for (const key of Object.keys(recipe)) if (key !== 'label' && key !== 'key') world.inventory[key] -= recipe[key];
    world.shelters.push({ x: p.x + p.facing * 60, y: p.y + 20 });
    world.message = 'Shelter built — sleep safe tonight';
  } else if (name === 'torch') {
    for (const key of Object.keys(recipe)) if (key !== 'label' && key !== 'key') world.inventory[key] -= recipe[key];
    p.hasTorch = true;
    world.message = 'Torch lit — the dark keeps its distance';
  } else if (name === 'meal') {
    if (!world.fires.length) { world.message = 'Cook at a campfire first!'; world.messageTimer = 1.6; return false; }
    for (const key of Object.keys(recipe)) if (key !== 'label' && key !== 'key') world.inventory[key] -= recipe[key];
    world.player.hunger = Math.min(PLAYER.maxHunger, world.player.hunger + 45);
    world.player.health = Math.min(PLAYER.maxHealth, world.player.health + 10);
    world.message = 'Cooked meal (+45 food, +10 health)';
  }
  world.messageTimer = 1.8;
  return true;
}

export function attack(world) {
  const p = world.player;
  if (p.attackCooldown > 0) return false;
  p.attackCooldown = PLAYER.attackCooldownSeconds;
  p.swingTimer = 0.25;
  let hit = false;
  for (const wolf of world.wolves) {
    if (!wolf.alive) continue;
    if (distance(p.x, p.y, wolf.x, wolf.y) < PLAYER.attackRange + WOLF.radius) {
      wolf.health -= PLAYER.attackDamage;
      wolf.knockX = (wolf.x - p.x) / Math.max(1, distance(p.x, p.y, wolf.x, wolf.y)) * 26;
      wolf.knockY = (wolf.y - p.y) / Math.max(1, distance(p.x, p.y, wolf.x, wolf.y)) * 26;
      hit = true;
      if (wolf.health <= 0) {
        wolf.alive = false;
        world.wolvesBeaten += 1;
        world.score += SCORE.perWolfDrivenOff;
        addToInventory(world, 'meat', 1);
        world.message = 'Wolf driven off! +1 meat';
        world.messageTimer = 1.4;
      }
    }
  }
  return hit;
}

function spawnNightWolves(world) {
  const rng = makeRandom(world.seed * 1000 + world.day * 77);
  const p = world.player;
  for (let i = 0; i < WOLF.spawnPerNight; i += 1) {
    const angle = rng() * Math.PI * 2;
    world.wolves.push({
      kind: KIND_WOLF, alive: true, health: WOLF.maxHealth,
      x: p.x + Math.cos(angle) * 520, y: p.y + Math.sin(angle) * 520,
      attackCooldown: 0, knockX: 0, knockY: 0, howlTimer: rangeRandom(rng, 0, 2),
    });
  }
  world.message = `Night ${world.day} — wolves howl in the dark!`;
  world.messageTimer = 2.5;
}

function nearFire(world) {
  const p = world.player;
  return world.fires.some((fire) => distance(p.x, p.y, fire.x, fire.y) < fire.radius);
}

function nearShelter(world) {
  const p = world.player;
  return world.shelters.some((s) => distance(p.x, p.y, s.x, s.y) < 90);
}

// One fixed simulation step. `move` is {x, y} in -1..1, `actions` holds
// booleans: gather, attack, eat, craft (a craft name or null).
export function stepWorld(world, dt, move, actions) {
  if (world.over) return EVENT_OVER;
  const p = world.player;
  let events = EVENT_NONE;

  world.elapsed += dt;
  const previousTime = world.timeOfDay;
  world.timeOfDay += dt / DAY.lengthSeconds;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
    world.score += SCORE.perDaySurvived;
    world.nightSpawned = false;
    world.message = `Day ${world.day} — you survived the night! (+${SCORE.perDaySurvived})`;
    world.messageTimer = 2.5;
    events |= EVENT_NEW_DAY;
  }
  const night = isNight(world.timeOfDay);
  if (night && !world.nightSpawned) {
    world.nightSpawned = true;
    spawnNightWolves(world);
  }
  if (!night) world.wolves = world.wolves.filter((w) => w.alive);

  // Movement, clamped to the island.
  const speed = p.stamina > 0 && (move.x !== 0 || move.y !== 0) ? PLAYER.speed : PLAYER.speed * 0.6;
  p.x = Math.min(WORLD.width - 24, Math.max(24, p.x + move.x * speed * dt));
  p.y = Math.min(WORLD.height - 24, Math.max(24, p.y + move.y * speed * dt));
  p.moving = move.x !== 0 || move.y !== 0;
  if (move.x !== 0) p.facing = move.x > 0 ? 1 : -1;
  if (p.moving) p.stamina = Math.max(0, p.stamina - dt * 6);
  else p.stamina = Math.min(PLAYER.maxStamina, p.stamina + dt * 12);

  if (actions.gather) gather(world);
  if (actions.attack) attack(world);
  if (actions.eat) eatBerries(world);
  if (actions.craft) craft(world, actions.craft);

  // Hunger, warmth and health.
  p.hunger = Math.max(0, p.hunger - PLAYER.hungerDrainPerSecond * dt);
  if (p.hunger <= 0) p.health -= PLAYER.starveDamagePerSecond * dt;
  const warm = nearFire(world) || nearShelter(world) || !night || p.hasTorch;
  if (night && !warm) {
    p.warmth = Math.max(0, p.warmth - dt * 4);
    if (p.warmth <= 0) p.health -= PLAYER.coldDamagePerSecond * dt;
  } else {
    p.warmth = Math.min(PLAYER.maxWarmth, p.warmth + dt * (nearFire(world) ? 14 : 5));
  }
  if (p.health <= 0) {
    p.health = 0;
    world.over = true;
    return EVENT_OVER;
  }

  // Wolves hunt.
  for (const wolf of world.wolves) {
    if (!wolf.alive) continue;
    wolf.howlTimer -= dt;
    const d = distance(p.x, p.y, wolf.x, wolf.y);
    const wolfSpeed = night ? WOLF.nightSpeed : WOLF.speed;
    if (d > 34) {
      wolf.x += ((p.x - wolf.x) / d) * wolfSpeed * dt + (wolf.knockX || 0);
      wolf.y += ((p.y - wolf.y) / d) * wolfSpeed * dt + (wolf.knockY || 0);
    }
    wolf.knockX = (wolf.knockX || 0) * 0.8;
    wolf.knockY = (wolf.knockY || 0) * 0.8;
    wolf.attackCooldown -= dt;
    if (d < 40 && wolf.attackCooldown <= 0) {
      wolf.attackCooldown = WOLF.attackCooldownSeconds;
      p.health -= WOLF.damage;
      p.hurtTimer = 0.4;
      world.message = 'A wolf bites you!';
      world.messageTimer = 1.2;
      if (p.health <= 0) { p.health = 0; world.over = true; return EVENT_OVER; }
    }
  }

  p.attackCooldown = Math.max(0, p.attackCooldown - dt);
  p.swingTimer = Math.max(0, p.swingTimer - dt);
  p.hurtTimer = Math.max(0, p.hurtTimer - dt);
  world.messageTimer = Math.max(0, world.messageTimer - dt);
  return events;
}
