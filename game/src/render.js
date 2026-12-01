// Emberwild rendering: one canvas, hand-drawn shapes, a day/night sky and
// firelight, and a HUD in the same wood-and-ember art as the world.
import { WORLD, PLAYER } from './config.js';
import { isNight, phaseOf, KIND_TREE, KIND_ROCK, KIND_BUSH, KIND_GRASS, KIND_POND } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const SKY = {
  dawn: { top: '#f7b267', bottom: '#ffe8b3', ground: '#7fae5a' },
  day: { top: '#7ec8f7', bottom: '#cfeeff', ground: '#69a84f' },
  dusk: { top: '#5b4a8a', bottom: '#f4845f', ground: '#5d8a48' },
  night: { top: '#060a1e', bottom: '#16224d', ground: '#2c4a2e' },
};

function lerp(a, b, t) { return a + (b - a) * t; }

function hexToRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mixSky(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${Math.round(lerp(ca[0], cb[0], t))},${Math.round(lerp(ca[1], cb[1], t))},${Math.round(lerp(ca[2], cb[2], t))})`;
}

// Sun/moon position and sky blend for a time of day in 0..1.
export function skyFor(timeOfDay) {
  const phase = phaseOf(timeOfDay);
  if (phase === 'dawn') return { ...SKY.dawn, light: 0.75, sunX: 0.12, sunY: 0.72, sun: '#ffd166' };
  if (phase === 'day') return { ...SKY.day, light: 1, sunX: 0.5, sunY: 0.16, sun: '#ffdf6b' };
  if (phase === 'dusk') return { ...SKY.dusk, light: 0.6, sunX: 0.88, sunY: 0.7, sun: '#ff9e5e' };
  return { ...SKY.night, light: 0.28, sunX: 0.72, sunY: 0.2, sun: '#e8ecff' };
}

function drawBar(ctx, x, y, width, height, fraction, fill, label) {
  ctx.fillStyle = 'rgba(10,16,12,0.72)';
  ctx.fillRect(x - 2, y - 2, width + 4, height + 4);
  ctx.fillStyle = '#20261f';
  ctx.fillRect(x, y, width, height);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width * Math.max(0, Math.min(1, fraction)), height);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + height - 4);
}

export function drawWorld(ctx, world, camera, width, height, time) {
  const sky = skyFor(world.timeOfDay);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, sky.top);
  gradient.addColorStop(1, sky.bottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // Ground, in world space.
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  ctx.fillStyle = sky.ground;
  ctx.fillRect(0, 0, WORLD.width, WORLD.height);
  // Soft grass mottling.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 260; i += 1) {
    const gx = ((i * 397) % WORLD.width);
    const gy = ((i * 733) % WORLD.height);
    ctx.beginPath();
    ctx.ellipse(gx, gy, 26 + (i % 5) * 8, 14 + (i % 3) * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const sorted = [...world.nodes].sort((a, b) => a.y - b.y);
  for (const node of sorted) {
    if (!node.alive) continue;
    if (node.kind === KIND_POND) {
      ctx.fillStyle = isNight(world.timeOfDay) ? '#1d3a5f' : '#4aa3df';
      ctx.beginPath();
      ctx.ellipse(node.x, node.y, node.radius, node.radius * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(node.x - node.radius * 0.2, node.y - 6, node.radius * 0.45, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === KIND_TREE) {
      const sway = Math.sin(time * 0.8 + node.sway) * 3;
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(node.x - 5, node.y - 8, 10, 26);
      ctx.fillStyle = node.hits > 0 ? '#3f7a2e' : '#2e7d32';
      ctx.beginPath();
      ctx.arc(node.x + sway, node.y - 26, 26, 0, Math.PI * 2);
      ctx.arc(node.x + sway - 16, node.y - 12, 18, 0, Math.PI * 2);
      ctx.arc(node.x + sway + 16, node.y - 12, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === KIND_ROCK) {
      ctx.fillStyle = '#8d9aa5';
      ctx.beginPath();
      ctx.moveTo(node.x - node.size, node.y + node.size * 0.6);
      ctx.lineTo(node.x - node.size * 0.4, node.y - node.size);
      ctx.lineTo(node.x + node.size * 0.7, node.y - node.size * 0.5);
      ctx.lineTo(node.x + node.size, node.y + node.size * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b8c4cd';
      ctx.beginPath();
      ctx.moveTo(node.x - node.size * 0.4, node.y - node.size);
      ctx.lineTo(node.x + node.size * 0.2, node.y - node.size * 0.7);
      ctx.lineTo(node.x - node.size * 0.1, node.y - node.size * 0.2);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === KIND_BUSH) {
      ctx.fillStyle = '#1b5e20';
      ctx.beginPath();
      ctx.arc(node.x, node.y - 6, 20, 0, Math.PI * 2);
      ctx.arc(node.x - 14, node.y, 13, 0, Math.PI * 2);
      ctx.arc(node.x + 14, node.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e53935';
      for (let b = 0; b < node.berries; b += 1) {
        ctx.beginPath();
        ctx.arc(node.x - 10 + b * 10, node.y - 10 + (b % 2) * 8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (node.kind === KIND_GRASS) {
      ctx.strokeStyle = '#c9a227';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(node.x - 6, node.y);
      ctx.lineTo(node.x - 8, node.y - 12);
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(node.x, node.y - 15);
      ctx.moveTo(node.x + 6, node.y);
      ctx.lineTo(node.x + 8, node.y - 12);
      ctx.stroke();
    }
  }

  // Campfires and shelters.
  for (const fire of world.fires) {
    const flicker = 1 + Math.sin(time * 9 + fire.x) * 0.12;
    const glow = ctx.createRadialGradient(fire.x, fire.y, 8, fire.x, fire.y, fire.radius * flicker);
    glow.addColorStop(0, 'rgba(255,170,40,0.5)');
    glow.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y, fire.radius * flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.beginPath();
    ctx.arc(fire.x, fire.y + 4, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y - 26 * flicker);
    ctx.lineTo(fire.x - 11, fire.y + 4);
    ctx.lineTo(fire.x + 11, fire.y + 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe082';
    ctx.beginPath();
    ctx.moveTo(fire.x, fire.y - 14);
    ctx.lineTo(fire.x - 6, fire.y + 4);
    ctx.lineTo(fire.x + 6, fire.y + 4);
    ctx.closePath();
    ctx.fill();
  }
  for (const shelter of world.shelters) {
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(shelter.x - 42, shelter.y + 18);
    ctx.lineTo(shelter.x, shelter.y - 34);
    ctx.lineTo(shelter.x + 42, shelter.y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(shelter.x - 10, shelter.y - 2, 20, 20);
  }

  // Wolves, grey and red-eyed, with a howl puff.
  for (const wolf of world.wolves) {
    if (!wolf.alive) continue;
    ctx.fillStyle = '#5d6d7e';
    ctx.beginPath();
    ctx.ellipse(wolf.x, wolf.y, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(wolf.x + 18, wolf.y - 10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(wolf.x + 12, wolf.y - 18);
    ctx.lineTo(wolf.x + 16, wolf.y - 28);
    ctx.lineTo(wolf.x + 20, wolf.y - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.arc(wolf.x + 21, wolf.y - 11, 2.5, 0, Math.PI * 2);
    ctx.fill();
    if (wolf.howlTimer > 0 && wolf.howlTimer < 0.6) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('Awooo!', wolf.x + 20, wolf.y - 34);
    }
  }

  // The player: a hooded survivor with an axe.
  const p = world.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.hurtTimer > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#37474f';
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb74d';
  ctx.beginPath();
  ctx.arc(0, -4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8d6e63';
  ctx.beginPath();
  ctx.arc(0, -8, 11, Math.PI, 0);
  ctx.fill();
  if (p.swingTimer > 0) {
    ctx.strokeStyle = '#b0bec5';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.facing * 14, -6);
    ctx.lineTo(p.facing * 34, -26);
    ctx.stroke();
  }
  if (p.hasTorch) {
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 120);
    glow.addColorStop(0, 'rgba(255,190,80,0.4)');
    glow.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.restore();

  // Night darkness: a radial veil that stays clear around the player, the
  // torch and each campfire, so the light reads against the dark.
  if (isNight(world.timeOfDay)) {
    const px = p.x - camera.x;
    const py = p.y - camera.y;
    const veil = ctx.createRadialGradient(px, py, 60, px, py, 620);
    veil.addColorStop(0, 'rgba(4,8,26,0)');
    veil.addColorStop(0.55, 'rgba(4,8,26,0.35)');
    veil.addColorStop(1, 'rgba(4,8,26,0.66)');
    ctx.fillStyle = veil;
    ctx.fillRect(0, 0, width, height);
    for (const fire of world.fires) {
      const fx = fire.x - camera.x;
      const fy = fire.y - camera.y;
      const glow = ctx.createRadialGradient(fx, fy, 10, fx, fy, fire.radius + 60);
      glow.addColorStop(0, 'rgba(255,180,60,0.28)');
      glow.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy, fire.radius + 60, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun or moon in the sky.
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(width * sky.sunX, height * sky.sunY * 0.5 + 30, isNight(world.timeOfDay) ? 22 : 30, 0, Math.PI * 2);
  ctx.fill();
  if (isNight(world.timeOfDay)) {
    ctx.fillStyle = 'rgba(6,10,30,0.5)';
    ctx.beginPath();
    ctx.arc(width * sky.sunX + 10, height * sky.sunY * 0.5 + 24, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawHud(ctx, world, width) {
  const p = world.player;
  ctx.fillStyle = 'rgba(10,16,12,0.78)';
  ctx.fillRect(0, 0, width, 58);
  drawBar(ctx, 16, 12, 170, 16, p.health / PLAYER.maxHealth, '#e53935', `❤ ${Math.ceil(p.health)}`);
  drawBar(ctx, 200, 12, 170, 16, p.hunger / PLAYER.maxHunger, '#ff9800', `🍖 ${Math.ceil(p.hunger)}`);
  drawBar(ctx, 384, 12, 170, 16, p.warmth / PLAYER.maxWarmth, '#ff7043', `🔥 ${Math.ceil(p.warmth)}`);
  drawBar(ctx, 568, 12, 120, 16, p.stamina / PLAYER.maxStamina, '#4caf50', `⚡ ${Math.ceil(p.stamina)}`);
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  const phase = phaseOf(world.timeOfDay);
  const clockHour = Math.floor(6 + world.timeOfDay * 24) % 24;
  ctx.fillText(`Day ${world.day}  •  ${phase} ${String(clockHour).padStart(2, '0')}:00  •  Score ${world.score}`, width - 16, 26);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfd8dc';
  ctx.fillText('WASD move  •  E gather  •  Space/click swing axe  •  F eat  •  1 campfire  2 shelter  3 torch  4 cook', width - 16, 46);

  // Inventory bar.
  const inv = world.inventory;
  const items = [
    ['🪵 Wood', inv.wood],
    ['🪨 Stone', inv.stone],
    ['🫐 Berries', inv.berries],
    ['🌾 Fiber', inv.fiber],
    ['🍖 Meat', inv.meat],
  ];
  ctx.fillStyle = 'rgba(10,16,12,0.78)';
  ctx.fillRect(16, 66, 118 * items.length + 8, 34);
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  items.forEach(([label, count], i) => {
    ctx.fillStyle = '#fff';
    ctx.fillText(`${label} ${count}`, 28 + i * 118, 88);
  });

  // Build menu.
  const recipes = [
    ['1', 'Campfire', `🪵5 🪨3`],
    ['2', 'Shelter', `🪵8 🌾4`],
    ['3', 'Torch', `🪵2 🌾1`],
    ['4', 'Cook meal', `🫐3 @fire`],
  ];
  ctx.fillStyle = 'rgba(10,16,12,0.66)';
  ctx.fillRect(16, 108, 210, 24 + recipes.length * 22);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe082';
  ctx.fillText('BUILD  (press key)', 26, 128);
  ctx.font = '13px system-ui, sans-serif';
  recipes.forEach(([key, label, cost], i) => {
    ctx.fillStyle = '#eceff1';
    ctx.fillText(`[${key}] ${label} — ${cost}`, 26, 150 + i * 22);
  });

  if (world.messageTimer > 0) {
    ctx.fillStyle = 'rgba(10,16,12,0.8)';
    const text = world.message;
    ctx.font = 'bold 16px system-ui, sans-serif';
    const w = ctx.measureText(text).width + 28;
    ctx.fillRect((width - w) / 2, 66, w, 32);
    ctx.fillStyle = '#ffe082';
    ctx.textAlign = 'center';
    ctx.fillText(text, width / 2, 88);
    ctx.textAlign = 'left';
  }
}

export function drawTitle(ctx, world, width, height) {
  ctx.fillStyle = 'rgba(6,12,8,0.55)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb74d';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('EMBERWILD', width / 2, height * 0.34);
  ctx.fillStyle = '#fff3e0';
  ctx.font = '24px Georgia, serif';
  ctx.fillText('Survive the Long Night', width / 2, height * 0.34 + 42);
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#cfd8dc';
  ctx.fillText('Gather wood, stone, berries and fiber by day. Build a campfire and a shelter.', width / 2, height * 0.34 + 92);
  ctx.fillText('When night falls the wolves come — stay warm, stay fed, stay alive.', width / 2, height * 0.34 + 120);
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Press ENTER or click to begin', width / 2, height * 0.34 + 172);
  ctx.fillStyle = '#b0bec5';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('WASD move  •  E gather  •  Space swing axe  •  F eat berries  •  1-4 build & cook', width / 2, height * 0.34 + 204);
  ctx.textAlign = 'left';
}

export function drawGameOver(ctx, world, width, height) {
  ctx.fillStyle = 'rgba(10,4,4,0.72)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ef5350';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE WILD CLAIMS YOU', width / 2, height * 0.4);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`You survived ${world.day - 1} night${world.day - 1 === 1 ? '' : 's'}  •  Score ${world.score}  •  ${world.wolvesBeaten} wolves driven off`, width / 2, height * 0.4 + 48);
  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('Press R to try again', width / 2, height * 0.4 + 92);
  ctx.textAlign = 'left';
}
