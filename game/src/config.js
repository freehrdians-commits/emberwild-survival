// Emberwild tuning: every number that shapes the survival loop lives here,
// so the world, the render and the screenshot scenes all agree on one set.
export const WORLD = {
  width: 2400,
  height: 1800,
  treeCount: 46,
  rockCount: 22,
  bushCount: 26,
  grassCount: 90,
  pondCount: 3,
};

export const DAY = {
  // One full day lasts 100 seconds of play; night is the dangerous third.
  lengthSeconds: 100,
  dawnEnd: 0.08,
  dayEnd: 0.55,
  duskEnd: 0.68,
};

export const PLAYER = {
  radius: 16,
  speed: 175,
  maxHealth: 100,
  maxHunger: 100,
  maxWarmth: 100,
  maxStamina: 100,
  hungerDrainPerSecond: 0.55,
  starveDamagePerSecond: 2.5,
  coldDamagePerSecond: 2.0,
  attackRange: 58,
  attackDamage: 34,
  attackCooldownSeconds: 0.45,
};

export const WOLF = {
  radius: 15,
  speed: 132,
  nightSpeed: 158,
  maxHealth: 70,
  damage: 9,
  attackCooldownSeconds: 0.9,
  spawnPerNight: 3,
};

export const GATHER = {
  treeWood: 3,
  rockStone: 3,
  bushBerries: 2,
  grassFiber: 2,
  hitsToFell: 3,
  gatherRange: 64,
};

export const CRAFT = {
  campfire: { wood: 5, stone: 3, label: 'Campfire', key: '1' },
  shelter: { wood: 8, fiber: 4, label: 'Shelter', key: '2' },
  torch: { wood: 2, fiber: 1, label: 'Torch', key: '3' },
  meal: { berries: 3, label: 'Cooked Meal', key: '4' },
};

export const SCORE = {
  perDaySurvived: 100,
  perWolfDrivenOff: 25,
  perResource: 2,
};
