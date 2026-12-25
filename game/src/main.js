// main.js — Nusantara Drift: Seven Lanterns. An open-world crossing
// of a fantasy Indonesian archipelago: walk the islands, sail between
// them, light seven lantern shrines, and discover every landmark.

import {
  WORLD, LANDMARKS, LANTERNS, VILLAGERS, PLAYER_START, BOAT_START,
  scatterNature, scatterCollectibles,
} from './world.js';
import {
  drawSea, drawIslands, drawReefs, drawNature, drawLandmark,
  drawLanternShrine, drawRouteLine, drawSeaRoutes, drawCollectible,
  drawBirds, drawDuskTint,
} from './render.js';
import {
  makePlayer, makeBoat, readInput, updatePlayer, toggleBoat,
  drawBoat, drawTraveller, drawVillager,
} from './player.js';
import {
  makeQuestState, currentObjective, checkLantern, checkDiscoveries,
  checkSpiceErrand, collectAt,
} from './quests.js';
import {
  drawTitleBanner, drawQuestCard, drawInventory, drawControlsHint,
  drawMinimap, drawCompass, drawToast, drawVictory,
} from './hud.js';
import {
  initAudio, chimeLantern, blipCollect, thudStep, splashBoard, fanfareVictory,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const view = { w: 1280, h: 720 };
canvas.width = view.w;
canvas.height = view.h;

let player = makePlayer(PLAYER_START);
let boat = makeBoat(BOAT_START);
let state = makeQuestState();
const nature = scatterNature();
const collectibles = scatterCollectibles();
const keys = new Set();
const mouse = { x: 0, y: 0, down: false };
let toast = '';
let toastUntil = 0;
let bigMap = false;
let sparks = [];
let stepTimer = 0;
const startedAt = performance.now();

// Screenshot poses: ?shot=cover|map|sail|temple stages the real game
// mid-journey so the maker's screenshots show a played world.
function stageShot(name) {
  if (name === 'cover') {
    state.lit[0] = true; state.lanternIndex = 1;
    state.discovered = new Set(['dock', 'market', 'terraces']);
    player.x = 1560; player.y = 1760; player.coins = 40; player.pearls = 2;
    boat.x = 1450; boat.y = 1920;
  } else if (name === 'map') {
    state.lit = [true, true, true, false, false, false, false];
    state.lanternIndex = 3;
    state.discovered = new Set(['dock', 'market', 'terraces', 'waterfall', 'volcano']);
    player.x = 3100; player.y = 1450; player.coins = 120; player.pearls = 5;
    boat.x = 3050; boat.y = 1620;
    bigMap = true;
  } else if (name === 'sail') {
    state.lit = [true, true, true, true, false, false, false];
    state.lanternIndex = 4;
    state.discovered = new Set(['dock', 'market', 'terraces', 'waterfall', 'volcano', 'temple']);
    boat.x = 3800; boat.y = 1560; boat.angle = 0.5;
    player.aboard = true; player.x = boat.x; player.y = boat.y;
    player.coins = 185; player.pearls = 7; player.spices = 3;
  } else if (name === 'temple') {
    state.lit = [true, true, true, true, true, true, true];
    state.lanternIndex = 7; state.finished = true;
    state.discovered = new Set(LANDMARKS.map((l) => l.id));
    state.delivered = 2;
    player.x = 4250; player.y = 2180;
    player.coins = 260; player.pearls = 11; player.spices = 6; player.gems = 3;
    boat.x = 4050; boat.y = 2420;
  }
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

function say(message, seconds = 4) {
  toast = message;
  toastUntil = performance.now() / 1000 + seconds;
}
if (!shot) say('Selamat datang di kepulauan! Nyalakan Lentera Dermaga di dekatmu.', 6);

addEventListener('keydown', (e) => {
  initAudio();
  const key = e.key.toLowerCase();
  keys.add(key);
  if (key === 'm') bigMap = !bigMap;
  if (key === 'e') { say(toggleBoat(player, boat)); splashBoard(); }
  if (key === 'f') talkToVillager();
  if (key === 'r' && state.finished) location.search = '';
  if (['arrowup', 'arrowdown', ' '].includes(key)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  initAudio();
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) * view.w / rect.width;
  mouse.y = (e.clientY - rect.top) * view.h / rect.height;
  mouse.down = true;
});
addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) * view.w / rect.width;
  mouse.y = (e.clientY - rect.top) * view.h / rect.height;
});
addEventListener('pointerup', () => { mouse.down = false; });

function talkToVillager() {
  let nearest = null;
  let best = 260;
  for (const villager of VILLAGERS) {
    const pos = villagerPos(villager, performance.now() / 1000);
    const dist = Math.hypot(player.x - pos.x, player.y - pos.y);
    if (dist < best) { best = dist; nearest = villager; }
  }
  say(nearest ? nearest.name + ': "' + nearest.line + '"'
    : 'Tidak ada orang di dekat sini. Tekan F di dekat penduduk.', 5);
}

function villagerPos(villager, t) {
  // Villagers stroll a small loop around their home.
  const a = t * 0.14 + villager.home[0] * 0.01;
  return {
    x: villager.home[0] + Math.cos(a) * 85,
    y: villager.home[1] + Math.sin(a * 1.3) * 55,
  };
}

function burstSparks(x, y) {
  for (let i = 0; i < 42; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 190;
    sparks.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 70,
      life: 1, size: 2.5 + Math.random() * 3.5,
    });
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  update(dt, t);
  draw(t);
  requestAnimationFrame(frame);
}

// Tropical rain showers sweep through every few minutes, slanting
// across the sea and dimming the light while they pass.
function drawRainShower(t) {
  const cycle = (t % 180) / 180;
  const strength = Math.max(0, Math.sin(cycle * Math.PI * 2 - 2.4));
  if (strength < 0.55 || shot) return;
  ctx.fillStyle = `rgba(40,60,90,${((strength - 0.55) * 0.35).toFixed(3)})`;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.strokeStyle = 'rgba(200,225,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 130; i++) {
    const rx = (i * 173 + t * 620) % (view.w + 120) - 60;
    const ry = (i * 291 + t * 980) % (view.h + 60) - 30;
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 9, ry + 26);
  }
  ctx.stroke();
}

function update(dt, t) {
  const cam = camera();
  const input = readInput(keys, mouse, player, cam);
  updatePlayer(player, boat, input, dt);
  if (player.moving && !player.aboard) {
    stepTimer -= dt;
    if (stepTimer <= 0) { thudStep(); stepTimer = 0.34; }
  }
  const lanternEvent = checkLantern(state, player);
  if (lanternEvent) {
    burstSparks(lanternEvent.lantern.x, lanternEvent.lantern.y - 70);
    if (lanternEvent.type === 'all-lit') {
      say('🏮 TUJUH LENTERA MENYALA! Kepulauan terang kembali!', 8);
      fanfareVictory();
    } else {
      say('🏮 ' + lanternEvent.lantern.name + ' menyala! Berikutnya: '
        + lanternEvent.next.name + ' di ' + lanternEvent.next.island + '.', 6);
      chimeLantern();
    }
  }
  for (const lm of checkDiscoveries(state, player)) {
    say(lm.icon + ' Tempat ditemukan: ' + lm.name + ' (+60 skor)', 4);
  }
  const errand = checkSpiceErrand(state, player);
  if (errand) say(errand, 5);
  const got = collectAt(player, collectibles);
  if (got.length) {
    blipCollect();
    say('Kamu memungut: ' + got.join(', ') + '!', 2.5);
  }
  for (const s of sparks) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 190 * dt; s.life -= dt * 0.8;
  }
  sparks = sparks.filter((s) => s.life > 0);
  if (toast && t > toastUntil) toast = '';
}

function camera() {
  return {
    x: Math.max(0, Math.min(WORLD.w - view.w, player.x - view.w / 2)),
    y: Math.max(0, Math.min(WORLD.h - view.h, player.y - view.h / 2)),
  };
}

function draw(t) {
  const cam = camera();
  // A slow day cycle: golden dusk rolls over the sea and back.
  const cycle = ((performance.now() - startedAt) / 1000 % 240) / 240;
  const dusk = shot === 'sail' || shot === 'temple' ? 0.85
    : Math.max(0, Math.sin(cycle * Math.PI * 2 - 1.2)) * 0.9;
  drawSea(ctx, cam, view, t, dusk);
  drawSeaRoutes(ctx, cam);
  drawReefs(ctx, cam);
  drawIslands(ctx, cam, view);
  for (const item of collectibles) {
    if (!item.taken
      && item.x > cam.x - 40 && item.x < cam.x + view.w + 40
      && item.y > cam.y - 40 && item.y < cam.y + view.h + 40) {
      drawCollectible(ctx, item, cam, t);
    }
  }
  drawNature(ctx, cam, view, nature, t);
  for (const lm of LANDMARKS) {
    if (lm.x > cam.x - 260 && lm.x < cam.x + view.w + 260
      && lm.y > cam.y - 320 && lm.y < cam.y + view.h + 200) {
      drawLandmark(ctx, lm, cam, t);
    }
  }
  LANTERNS.forEach((lantern, i) => {
    drawLanternShrine(ctx, lantern, cam, state.lit[i],
      i === state.lanternIndex && !state.finished, t);
  });
  const objective = currentObjective(state);
  if (objective.target) drawRouteLine(ctx, player, objective.target, cam, t);
  for (const villager of VILLAGERS) {
    const pos = villagerPos(villager, t);
    if (pos.x > cam.x - 80 && pos.x < cam.x + view.w + 80
      && pos.y > cam.y - 120 && pos.y < cam.y + view.h + 80) {
      drawVillager(ctx, villager, pos, cam, t);
    }
  }
  drawBoat(ctx, boat, cam, t, player.aboard);
  drawTraveller(ctx, player, cam, t);
  for (const s of sparks) {
    ctx.fillStyle = `rgba(255,205,80,${s.life.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(s.x - cam.x, s.y - cam.y, s.size, 0, Math.PI * 2); ctx.fill();
  }
  drawBirds(ctx, cam, view, t);
  drawRainShower(t);
  drawDuskTint(ctx, view, dusk);
  // HUD last, always readable.
  drawTitleBanner(ctx, view);
  drawQuestCard(ctx, state, player);
  drawMinimap(ctx, view, state, player, boat, false);
  drawCompass(ctx, view, state, player);
  drawInventory(ctx, view, state, player);
  drawControlsHint(ctx, view, player);
  drawToast(ctx, view, toast);
  if (bigMap) {
    ctx.fillStyle = 'rgba(16,28,36,0.55)';
    ctx.fillRect(0, 0, view.w, view.h);
    drawMinimap(ctx, view, state, player, boat, true);
  }
  if (state.finished && shot !== 'map') drawVictory(ctx, view, state, player, t);
}

requestAnimationFrame(frame);
