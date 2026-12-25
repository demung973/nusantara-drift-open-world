// hud.js — everything the player reads: title banner, quest card,
// minimap, full parchment map, compass, inventory and toasts.

import { WORLD, ISLANDS, LANDMARKS, LANTERNS, SEA_ROUTES } from './world.js';
import { currentObjective, scoreOf, rankTitle } from './quests.js';

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(20,34,32,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
}

export function drawTitleBanner(ctx, view) {
  panel(ctx, view.w / 2 - 330, 14, 660, 64);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 34px Georgia, serif';
  ctx.fillText('🏮 NUSANTARA DRIFT 🏮', view.w / 2, 52);
  ctx.fillStyle = '#eaf6f0';
  ctx.font = '600 15px Georgia, serif';
  ctx.fillText('Kepulauan Tujuh Lentera — dunia terbuka untuk dijelajahi', view.w / 2, 72);
}

export function drawQuestCard(ctx, state, player) {
  const objective = currentObjective(state);
  panel(ctx, 16, 92, 392, 140);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('🧭 MISI UTAMA', 34, 122);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 21px Georgia, serif';
  ctx.fillText(objective.title, 34, 150);
  ctx.fillStyle = '#cfe8dc';
  ctx.font = '500 15px Georgia, serif';
  wrapText(ctx, objective.text, 34, 173, 358, 19);
  // Lantern progress pips.
  for (let i = 0; i < LANTERNS.length; i++) {
    const x = 40 + i * 34;
    ctx.font = '20px serif';
    ctx.fillText(state.lit[i] ? '🏮' : '⚪', x, 222);
  }
  if (objective.target) {
    const dist = Math.round(Math.hypot(
      player.x - objective.target.x, player.y - objective.target.y) / 10);
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 16px Georgia, serif';
    ctx.fillText(dist + ' m', 300, 222);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawInventory(ctx, view, state, player) {
  panel(ctx, 16, view.h - 96, 470, 80);
  ctx.textAlign = 'left';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(
    `🪙 ${player.coins}   🦪 ${player.pearls}   🌶️ ${player.spices}   💎 ${player.gems}`
    + (state.carryingSpice ? '   🎒 sekarung cengkeh' : ''), 34, view.h - 62);
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.roundRect(34, view.h - 48, 250, 13, 6); ctx.fill();
  ctx.fillStyle = player.stamina > 25 ? '#7ec850' : '#e4572e';
  ctx.beginPath(); ctx.roundRect(34, view.h - 48, 250 * player.stamina / 100, 13, 6); ctx.fill();
  ctx.fillStyle = '#cfe8dc';
  ctx.font = '600 14px Georgia, serif';
  ctx.fillText('Stamina', 294, view.h - 37);
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('Skor ' + scoreOf(state, player) + ' · ' + rankTitle(scoreOf(state, player)),
    330, view.h - 62);
}

export function drawControlsHint(ctx, view, player) {
  panel(ctx, view.w - 416, view.h - 96, 400, 80);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eaf6f0';
  ctx.font = '600 15.5px Georgia, serif';
  ctx.fillText('WASD / tahan mouse — bergerak · Shift — lari', view.w - 398, view.h - 66);
  ctx.fillText(player.aboard
    ? 'E — turun ke darat · M — peta besar'
    : 'E — naik perahu · M — peta besar · F — bicara', view.w - 398, view.h - 42);
  ctx.fillStyle = '#ffd166';
  ctx.fillText(player.aboard ? '⛵ Sedang berlayar' : '🚶 Sedang berjalan kaki',
    view.w - 398, view.h - 20);
}

// The minimap always shows the whole archipelago: islands, sea
// routes, lanterns, the boat and you — the map matches the world.
export function drawMinimap(ctx, view, state, player, boat, big = false) {
  const w = big ? Math.min(980, view.w - 80) : 300;
  const h = w * WORLD.h / WORLD.w;
  const x = big ? (view.w - w) / 2 : view.w - w - 16;
  const y = big ? (view.h - h) / 2 : 92;
  const sx = (wx) => x + wx / WORLD.w * w;
  const sy = (wy) => y + wy / WORLD.h * h;
  // Parchment sea.
  ctx.fillStyle = big ? '#a8d8e8' : 'rgba(120,190,220,0.92)';
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 16); ctx.fill();
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = big ? 5 : 3;
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 16); ctx.stroke();
  for (const isl of ISLANDS) {
    ctx.fillStyle = isl.kind === 'volcano' ? '#9a7a5e' : '#7fbf6a';
    ctx.beginPath();
    ctx.ellipse(sx(isl.x), sy(isl.y), isl.rx / WORLD.w * w, isl.ry / WORLD.h * h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e8d8a8';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (big) {
      ctx.fillStyle = '#274b2e';
      ctx.font = '700 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(isl.name, sx(isl.x), sy(isl.y) + isl.ry / WORLD.h * h + 20);
    }
  }
  // Sailing lanes.
  ctx.strokeStyle = 'rgba(30,90,140,0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 6]);
  for (const route of SEA_ROUTES) {
    ctx.beginPath();
    route.forEach(([rx, ry], i) => {
      if (i === 0) ctx.moveTo(sx(rx), sy(ry)); else ctx.lineTo(sx(rx), sy(ry));
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  // Landmarks: named once discovered, a dot before that.
  for (const lm of LANDMARKS) {
    ctx.font = (big ? 21 : 15) + 'px serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.discovered.has(lm.id) || big ? lm.icon : '·', sx(lm.x), sy(lm.y) + 6);
    if (big && state.discovered.has(lm.id)) {
      ctx.fillStyle = '#274b2e';
      ctx.font = '600 13px Georgia, serif';
      ctx.fillText(lm.name, sx(lm.x), sy(lm.y) + 24);
    }
  }
  // Lanterns and the golden route to the current one.
  LANTERNS.forEach((lantern, i) => {
    ctx.font = (big ? 24 : 17) + 'px serif';
    ctx.fillText(state.lit[i] ? '🏮' : '○', sx(lantern.x), sy(lantern.y) + 7);
  });
  const objective = currentObjective(state);
  if (objective.target) {
    ctx.strokeStyle = '#e8a812';
    ctx.lineWidth = big ? 4 : 3;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(sx(player.x), sy(player.y));
    ctx.lineTo(sx(objective.target.x), sy(objective.target.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Boat and player markers.
  ctx.font = (big ? 24 : 17) + 'px serif';
  ctx.fillText('⛵', sx(boat.x), sy(boat.y) + 7);
  ctx.fillStyle = '#d64545';
  ctx.beginPath(); ctx.arc(sx(player.x), sy(player.y), big ? 9 : 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#274b2e';
  ctx.font = '800 ' + (big ? 22 : 15) + 'px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(big ? '🗺️ PETA KEPULAUAN — tekan M untuk tutup' : '🗺️ PETA (M)', x + 6, y + 24);
}

export function drawCompass(ctx, view, state, player) {
  const objective = currentObjective(state);
  if (!objective.target) return;
  const angle = Math.atan2(objective.target.y - player.y, objective.target.x - player.x);
  const cx = view.w / 2;
  const cy = 118;
  panel(ctx, cx - 46, cy - 26, 92, 52);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(-14, -11); ctx.lineTo(-7, 0); ctx.lineTo(-14, 11);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('tujuan', cx, cy + 42);
}

export function drawToast(ctx, view, toast) {
  if (!toast) return;
  ctx.font = '700 20px Georgia, serif';
  const w = ctx.measureText(toast).width + 56;
  panel(ctx, (view.w - w) / 2, view.h - 168, w, 48, 0.9);
  ctx.fillStyle = '#fff8e6';
  ctx.textAlign = 'center';
  ctx.fillText(toast, view.w / 2, view.h - 137);
}

export function drawVictory(ctx, view, state, player, t) {
  ctx.fillStyle = 'rgba(18,24,48,0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  panel(ctx, view.w / 2 - 360, view.h / 2 - 170, 720, 340, 0.94);
  ctx.textAlign = 'center';
  ctx.font = '64px serif';
  ctx.fillText('🏮🏮🏮🏮🏮🏮🏮', view.w / 2, view.h / 2 - 88);
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 42px Georgia, serif';
  ctx.fillText('TUJUH LENTERA MENYALA!', view.w / 2, view.h / 2 - 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 21px Georgia, serif';
  ctx.fillText('Kamu menyeberangi seluruh kepulauan, dengan kaki dan perahu.',
    view.w / 2, view.h / 2 + 4);
  ctx.fillText('Skor akhir ' + scoreOf(state, player) + ' — ' + rankTitle(scoreOf(state, player)),
    view.w / 2, view.h / 2 + 44);
  ctx.fillStyle = '#cfe8dc';
  ctx.font = '500 17px Georgia, serif';
  ctx.fillText('Tempat ditemukan ' + state.discovered.size + '/9 · Pengantaran rempah '
    + state.delivered + ' · Mutiara ' + player.pearls + ' · Permata ' + player.gems,
    view.w / 2, view.h / 2 + 80);
  ctx.fillText('Terus menjelajah, atau tekan R untuk berlayar lagi dari awal.',
    view.w / 2, view.h / 2 + 118);
  // Fireflies celebrating.
  ctx.fillStyle = 'rgba(255,220,120,0.9)';
  for (let i = 0; i < 40; i++) {
    const fx = (i * 271 + Math.sin(t * 1.3 + i) * 60 + view.w) % view.w;
    const fy = (i * 173 + Math.cos(t + i * 2) * 40 + view.h) % view.h;
    ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill();
  }
}
