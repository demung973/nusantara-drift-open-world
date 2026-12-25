// player.js — the traveller and the boat: movement with weight,
// terrain rules (walk on land, sail on sea), and their drawing.

import { isLand, WORLD } from './world.js';

export function makePlayer(start) {
  return {
    x: start.x, y: start.y, vx: 0, vy: 0,
    facing: 1, walkPhase: 0, moving: false,
    stamina: 100, coins: 0, pearls: 0, spices: 0, gems: 0,
    aboard: false,
  };
}

export function makeBoat(start) {
  return { x: start.x, y: start.y, vx: 0, vy: 0, angle: -0.4, wake: [] };
}

// Keyboard + mouse steering: WASD/arrows move, Shift runs or sails
// fast, holding the mouse walks toward the pointer.
export function readInput(keys, mouse, player, cam) {
  let dx = 0;
  let dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  if (mouse.down) {
    const wx = mouse.x + cam.x;
    const wy = mouse.y + cam.y;
    dx = wx - player.x;
    dy = wy - player.y;
    const len = Math.hypot(dx, dy);
    if (len < 24) { dx = 0; dy = 0; } else { dx /= len; dy /= len; }
  }
  const len = Math.hypot(dx, dy);
  if (len > 1) { dx /= len; dy /= len; }
  return { dx, dy, fast: keys.has('shift') };
}

export function updatePlayer(player, boat, input, dt) {
  const target = player.aboard ? boat : player;
  const baseSpeed = player.aboard ? 330 : 215;
  const canRun = player.stamina > 2;
  const speed = baseSpeed * (input.fast && canRun ? 1.65 : 1);
  // Acceleration and friction give movement its weight.
  target.vx += (input.dx * speed - target.vx) * Math.min(1, dt * 6);
  target.vy += (input.dy * speed - target.vy) * Math.min(1, dt * 6);
  const nx = target.x + target.vx * dt;
  const ny = target.y + target.vy * dt;
  // Terrain rules: feet stay on land, the hull stays on water.
  const allowed = player.aboard ? !isLand(nx, ny) : isLand(nx, ny);
  if (allowed) {
    target.x = Math.max(40, Math.min(WORLD.w - 40, nx));
    target.y = Math.max(40, Math.min(WORLD.h - 40, ny));
  } else if (player.aboard ? !isLand(nx, target.y) : isLand(nx, target.y)) {
    target.x = nx; target.vy *= 0.4;
  } else if (player.aboard ? !isLand(target.x, ny) : isLand(target.x, ny)) {
    target.y = ny; target.vx *= 0.4;
  } else {
    target.vx *= 0.5; target.vy *= 0.5;
  }
  if (player.aboard) {
    player.x = boat.x; player.y = boat.y;
    if (Math.hypot(boat.vx, boat.vy) > 24) {
      boat.angle = Math.atan2(boat.vy, boat.vx);
      boat.wake.push({ x: boat.x, y: boat.y, life: 1 });
      if (boat.wake.length > 60) boat.wake.shift();
    }
  }
  player.moving = Math.hypot(target.vx, target.vy) > 26;
  if (player.moving) {
    player.walkPhase += dt * (input.fast ? 13 : 9);
    if (Math.abs(target.vx) > 12) player.facing = target.vx > 0 ? 1 : -1;
  }
  // Stamina drains while running or rowing hard, refills at rest.
  if (input.fast && player.moving) player.stamina = Math.max(0, player.stamina - dt * 16);
  else player.stamina = Math.min(100, player.stamina + dt * 11);
  for (const w of boat.wake) w.life -= dt * 0.55;
  boat.wake = boat.wake.filter((w) => w.life > 0);
}

// Board or leave the boat when close enough to shore.
export function toggleBoat(player, boat) {
  if (player.aboard) {
    // Step ashore onto the nearest land within reach.
    for (let r = 30; r <= 190; r += 20) {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const x = boat.x + Math.cos(a) * r;
        const y = boat.y + Math.sin(a) * r;
        if (isLand(x, y)) {
          player.x = x; player.y = y; player.aboard = false;
          return 'Kamu turun ke darat.';
        }
      }
    }
    return 'Terlalu jauh dari daratan untuk turun.';
  }
  const dist = Math.hypot(player.x - boat.x, player.y - boat.y);
  if (dist < 230) {
    player.aboard = true;
    player.x = boat.x; player.y = boat.y;
    return 'Kamu naik perahu. Berlayarlah ke pulau berikutnya!';
  }
  return 'Perahumu ada di ' + Math.round(dist) + ' langkah dari sini.';
}

export function drawBoat(ctx, boat, cam, t, aboard) {
  const x = boat.x - cam.x;
  const y = boat.y - cam.y + Math.sin(t * 2.1) * 3;
  // Wake trail behind the hull.
  for (const w of boat.wake) {
    ctx.fillStyle = `rgba(255,255,255,${(w.life * 0.4).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(w.x - cam.x, w.y - cam.y, 30 * (1.4 - w.life), 11 * (1.4 - w.life), boat.angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(boat.angle);
  // Hull with painted stripe, mast and a striped sail.
  ctx.fillStyle = '#7a4a26';
  ctx.beginPath();
  ctx.moveTo(-52, -17); ctx.lineTo(38, -17); ctx.lineTo(62, 0); ctx.lineTo(38, 17); ctx.lineTo(-52, 17);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8642f';
  ctx.fillRect(-52, -17, 104, 8);
  ctx.fillStyle = '#e4572e';
  ctx.fillRect(-52, 9, 104, 6);
  ctx.fillStyle = '#5d3d22';
  ctx.fillRect(-3, -64, 6, 66);
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.moveTo(4, -62); ctx.lineTo(4, -6); ctx.lineTo(48, -6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath();
  ctx.moveTo(4, -44); ctx.lineTo(4, -24); ctx.lineTo(32, -24); ctx.lineTo(18, -44);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2b134';
  ctx.beginPath();
  ctx.moveTo(0, -64); ctx.lineTo(26, -56); ctx.lineTo(0, -48);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (!aboard) {
    ctx.font = '700 16px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,38,34,0.8)';
    ctx.beginPath(); ctx.roundRect(x - 86, y - 108, 172, 27, 9); ctx.fill();
    ctx.fillStyle = '#fff8e6';
    ctx.fillText('⛵ Perahu — tekan E', x, y - 89);
  }
}

export function drawTraveller(ctx, player, cam, t) {
  if (player.aboard) return; // the sailor is drawn with the boat
  const x = player.x - cam.x;
  const y = player.y - cam.y;
  const step = player.moving ? Math.sin(player.walkPhase) : 0;
  const bob = player.moving ? Math.abs(Math.cos(player.walkPhase)) * 4 : Math.sin(t * 2) * 1.2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 26, 19, 7, 0, 0, Math.PI * 2); ctx.fill();
  // Legs mid-stride.
  ctx.strokeStyle = '#4a3b5c';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 4 - bob);
  ctx.lineTo(x + step * 13 * player.facing, y + 25);
  ctx.moveTo(x, y + 4 - bob);
  ctx.lineTo(x - step * 13 * player.facing, y + 25);
  ctx.stroke();
  // Batik shirt body and swinging arms.
  ctx.fillStyle = '#0e7c86';
  ctx.beginPath(); ctx.roundRect(x - 14, y - 26 - bob, 28, 34, 9); ctx.fill();
  ctx.fillStyle = '#f2b134';
  ctx.fillRect(x - 14, y - 8 - bob, 28, 6);
  ctx.strokeStyle = '#c68642';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 20 - bob);
  ctx.lineTo(x - 20 - step * 8, y + 2 - bob);
  ctx.moveTo(x + 13, y - 20 - bob);
  ctx.lineTo(x + 20 + step * 8, y + 2 - bob);
  ctx.stroke();
  // Head with a woven cap and a cheerful face.
  ctx.fillStyle = '#c68642';
  ctx.beginPath(); ctx.arc(x, y - 40 - bob, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.arc(x, y - 46 - bob, 15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 19, y - 48 - bob, 38, 5);
  ctx.fillStyle = '#2b2118';
  ctx.beginPath();
  ctx.arc(x - 5 + player.facing * 3, y - 40 - bob, 2.1, 0, Math.PI * 2);
  ctx.arc(x + 5 + player.facing * 3, y - 40 - bob, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + player.facing * 3, y - 35 - bob, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  // Backpack with a rolled map.
  ctx.fillStyle = '#a8542e';
  ctx.beginPath(); ctx.roundRect(x - player.facing * 20 - 7, y - 24 - bob, 14, 22, 5); ctx.fill();
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(x - player.facing * 20 - 3, y - 36 - bob, 6, 14);
}

export function drawVillager(ctx, villager, pos, cam, t) {
  const x = pos.x - cam.x;
  const y = pos.y - cam.y;
  const bob = Math.sin(t * 3 + villager.home[0]) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 22, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7b5ea7';
  ctx.beginPath(); ctx.roundRect(x - 12, y - 20 - bob, 24, 42, 10); ctx.fill();
  ctx.fillStyle = '#c68642';
  ctx.beginPath(); ctx.arc(x, y - 32 - bob, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b134';
  ctx.beginPath(); ctx.ellipse(x, y - 42 - bob, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(24,38,34,0.75)';
  const w = ctx.measureText(villager.name).width + 16;
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 76 - bob, w, 22, 8); ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.fillText(villager.name, x, y - 60 - bob);
}
