// render.js — draws the living world: sea, islands, landmarks,
// weather, day cycle. Everything is canvas shapes, no image files.

import { WORLD, ISLANDS, LANDMARKS, LANTERNS, SEA_ROUTES, REEFS, elevationAt } from './world.js';

const GROUND = {
  port: ['#e8d8a8', '#9ec97f', '#6fae5e'],
  terraces: ['#efe0ae', '#a8d86a', '#5da653'],
  jungle: ['#e6d49a', '#57a05a', '#2f7a44'],
  volcano: ['#d9c9a3', '#8a7a68', '#55483e'],
  temple: ['#ecdcb0', '#93c47d', '#5f9e57'],
  lighthouse: ['#eee2b4', '#a5cc84', '#74b06a'],
  sand: ['#f4e7bb', '#e9d894', '#cbb877'],
  spice: ['#ead9a6', '#7fbf6a', '#478a4e'],
};

export function drawSea(ctx, cam, view, t, dusk) {
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, dusk > 0.5 ? '#274b73' : '#2e7fb8');
  grad.addColorStop(1, dusk > 0.5 ? '#173a5e' : '#1d5f96');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  // Moving wave sparkles, tiled by world position.
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2;
  const step = 150;
  const x0 = Math.floor(cam.x / step) * step;
  const y0 = Math.floor(cam.y / step) * step;
  for (let x = x0; x < cam.x + view.w + step; x += step) {
    for (let y = y0; y < cam.y + view.h + step; y += step) {
      const ph = Math.sin(t * 1.6 + (x + y) * 0.01) * 14;
      ctx.beginPath();
      ctx.arc(x - cam.x + ph, y - cam.y, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
}

function islandPath(ctx, isl, cam, scale) {
  ctx.beginPath();
  for (let i = 0; i <= 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    const wob = 1 + isl.wobble * Math.sin(ang * 3 + isl.x) * 0.6
      + isl.wobble * Math.sin(ang * 5 + isl.y) * 0.4;
    const px = isl.x + Math.cos(ang) * isl.rx * wob * scale - cam.x;
    const py = isl.y + Math.sin(ang) * isl.ry * wob * scale - cam.y;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawIslands(ctx, cam, view) {
  for (const isl of ISLANDS) {
    if (isl.x + isl.rx < cam.x || isl.x - isl.rx > cam.x + view.w) continue;
    if (isl.y + isl.ry < cam.y || isl.y - isl.ry > cam.y + view.h) continue;
    const [sand, low, high] = GROUND[isl.kind];
    // Shallow turquoise shelf, then sand, then grass rising inland.
    ctx.fillStyle = 'rgba(94,209,196,0.55)';
    islandPath(ctx, isl, cam, 1.07); ctx.fill();
    ctx.fillStyle = sand;
    islandPath(ctx, isl, cam, 0.985); ctx.fill();
    ctx.fillStyle = low;
    islandPath(ctx, isl, cam, 0.9); ctx.fill();
    ctx.fillStyle = high;
    islandPath(ctx, isl, cam, 0.66); ctx.fill();
    if (isl.kind === 'terraces') drawTerraces(ctx, isl, cam);
    if (isl.kind === 'volcano') drawVolcano(ctx, isl, cam);
    // Island name, readable from the water.
    ctx.font = '700 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,252,240,0.92)';
    ctx.strokeStyle = 'rgba(40,60,40,0.55)';
    ctx.lineWidth = 4;
    const labelY = isl.y + isl.ry * 0.78 - cam.y;
    ctx.strokeText(isl.name, isl.x - cam.x, labelY);
    ctx.fillText(isl.name, isl.x - cam.x, labelY);
  }
}

function drawTerraces(ctx, isl, cam) {
  // Concentric rice-terrace rings, alternating water and green.
  for (let i = 0; i < 6; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(120,200,220,0.8)' : 'rgba(90,170,80,0.9)';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.ellipse(isl.x - cam.x, isl.y - cam.y,
      isl.rx * (0.78 - i * 0.1), isl.ry * (0.78 - i * 0.1), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawVolcano(ctx, isl, cam) {
  const x = isl.x - cam.x;
  const y = isl.y - cam.y - 40;
  ctx.fillStyle = '#6b5847';
  ctx.beginPath();
  ctx.moveTo(x - 260, y + 190); ctx.lineTo(x, y - 190); ctx.lineTo(x + 260, y + 190);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a7260';
  ctx.beginPath();
  ctx.moveTo(x - 260, y + 190); ctx.lineTo(x, y - 190); ctx.lineTo(x + 40, y + 190);
  ctx.closePath(); ctx.fill();
  // Glowing crater and a lava tongue.
  ctx.fillStyle = '#ff7a2f';
  ctx.beginPath(); ctx.ellipse(x, y - 182, 52, 15, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ff9a3c';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 170);
  ctx.quadraticCurveTo(x + 90, y - 40, x + 130, y + 150);
  ctx.stroke();
  // Smoke puffs.
  ctx.fillStyle = 'rgba(240,240,240,0.75)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + i * 26, y - 225 - i * 34, 24 + i * 9, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawReefs(ctx, cam) {
  for (const reef of REEFS) {
    ctx.fillStyle = 'rgba(190,225,215,0.5)';
    ctx.beginPath();
    ctx.arc(reef.x - cam.x, reef.y - cam.y, reef.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d8a84';
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const rx = reef.x + Math.cos(a) * reef.r * 0.55 - cam.x;
      const ry = reef.y + Math.sin(a) * reef.r * 0.55 - cam.y;
      ctx.beginPath();
      ctx.moveTo(rx - 16, ry + 10); ctx.lineTo(rx, ry - 20); ctx.lineTo(rx + 16, ry + 10);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawNature(ctx, cam, view, nature, t) {
  const sorted = nature
    .filter((n) => n.x > cam.x - 60 && n.x < cam.x + view.w + 60
      && n.y > cam.y - 60 && n.y < cam.y + view.h + 60)
    .sort((a, b) => a.y - b.y);
  for (const n of sorted) {
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    const s = n.size;
    const sway = Math.sin(t * 1.4 + n.sway) * 2;
    if (n.kind === 'tree' || n.kind === 'spiceTree') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(x + 6, y + 4, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6d4c2f';
      ctx.fillRect(x - 3 * s, y - 16 * s, 6 * s, 18 * s);
      ctx.fillStyle = n.kind === 'spiceTree' ? '#3e8e4f' : '#2e7d43';
      for (const [ox, oy, r] of [[0, -34, 24], [-17, -22, 17], [17, -22, 17]]) {
        ctx.beginPath(); ctx.arc(x + ox * s + sway, y + oy * s, r * s, 0, Math.PI * 2); ctx.fill();
      }
      if (n.kind === 'spiceTree') {
        ctx.fillStyle = '#e4572e';
        for (let i = 0; i < 6; i++) {
          ctx.beginPath();
          ctx.arc(x + Math.sin(i * 2.7 + n.sway) * 18 * s, y - 26 * s + Math.cos(i * 3.1) * 12 * s, 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (n.kind === 'palm') {
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 5 * s;
      ctx.beginPath(); ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 8 * s, y - 30 * s, x + 16 * s + sway, y - 52 * s); ctx.stroke();
      ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 4 * s;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + n.sway;
        ctx.beginPath();
        ctx.moveTo(x + 16 * s + sway, y - 52 * s);
        ctx.quadraticCurveTo(
          x + 16 * s + Math.cos(a) * 26 * s, y - 52 * s + Math.sin(a) * 12 * s - 8,
          x + 16 * s + Math.cos(a) * 40 * s, y - 52 * s + Math.sin(a) * 22 * s + 8);
        ctx.stroke();
      }
    } else if (n.kind === 'hut') {
      ctx.fillStyle = '#c9a86a'; ctx.fillRect(x - 22 * s, y - 20 * s, 44 * s, 24 * s);
      ctx.fillStyle = '#a8542e';
      ctx.beginPath();
      ctx.moveTo(x - 30 * s, y - 18 * s); ctx.lineTo(x, y - 46 * s); ctx.lineTo(x + 30 * s, y - 18 * s);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5d3d22'; ctx.fillRect(x - 6 * s, y - 14 * s, 12 * s, 18 * s);
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#8d9299';
      ctx.beginPath();
      ctx.moveTo(x - 18 * s, y + 8 * s); ctx.lineTo(x - 6 * s, y - 16 * s);
      ctx.lineTo(x + 12 * s, y - 12 * s); ctx.lineTo(x + 19 * s, y + 8 * s);
      ctx.closePath(); ctx.fill();
    } else if (n.kind === 'flower') {
      ctx.fillStyle = ['#ff7eb6', '#ffd166', '#c77dff'][Math.floor(n.sway) % 3];
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(x + Math.sin(i * 2.5 + n.sway) * 12, y + Math.cos(i * 2.1) * 8, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (n.kind === 'rice') {
      ctx.strokeStyle = '#7ec850'; ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath(); ctx.moveTo(x + i * 5, y);
        ctx.lineTo(x + i * 7 + sway, y - 15 * s); ctx.stroke();
      }
    }
  }
}

export function drawLandmark(ctx, lm, cam, t) {
  const x = lm.x - cam.x;
  const y = lm.y - cam.y;
  if (lm.kind === 'temple') {
    // Stepped stone temple with three towers.
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ['#9a8f7d', '#8a7f6d', '#7a6f5d', '#6a5f4d'][i];
      ctx.fillRect(x - 120 + i * 24, y + 60 - i * 34, 240 - i * 48, 36);
    }
    for (const ox of [-70, 0, 70]) {
      const h = ox === 0 ? 150 : 105;
      ctx.fillStyle = '#7d7264';
      ctx.beginPath();
      ctx.moveTo(x + ox - 30, y - 60); ctx.lineTo(x + ox, y - 60 - h); ctx.lineTo(x + ox + 30, y - 60);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(x + ox, y - 66 - h, 7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (lm.kind === 'lighthouse') {
    ctx.fillStyle = '#f4f1e8'; ctx.fillRect(x - 20, y - 150, 40, 155);
    ctx.fillStyle = '#d64545';
    ctx.fillRect(x - 20, y - 128, 40, 26); ctx.fillRect(x - 20, y - 76, 40, 26);
    ctx.fillStyle = '#333'; ctx.fillRect(x - 24, y - 168, 48, 20);
    // Rotating light beam.
    const a = t * 0.5;
    const grad = ctx.createLinearGradient(x, y - 158, x + Math.cos(a) * 420, y - 158 + Math.sin(a) * 140);
    grad.addColorStop(0, 'rgba(255,240,170,0.55)');
    grad.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - 158);
    ctx.lineTo(x + Math.cos(a - 0.09) * 430, y - 158 + Math.sin(a - 0.09) * 150);
    ctx.lineTo(x + Math.cos(a + 0.09) * 430, y - 158 + Math.sin(a + 0.09) * 150);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath(); ctx.arc(x, y - 158, 11, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === 'waterfall') {
    ctx.fillStyle = '#7a7f85';
    ctx.beginPath();
    ctx.moveTo(x - 90, y + 70); ctx.lineTo(x - 40, y - 130); ctx.lineTo(x + 50, y - 130); ctx.lineTo(x + 95, y + 70);
    ctx.closePath(); ctx.fill();
    const grad = ctx.createLinearGradient(x, y - 130, x, y + 80);
    grad.addColorStop(0, '#bfeaff'); grad.addColorStop(1, '#4fb3e3');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 24, y - 128, 48, 205);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      ctx.arc(x - 30 + (i * 17 + t * 60) % 62, y + 82 + Math.sin(t * 3 + i) * 5, 9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(90,190,230,0.65)';
    ctx.beginPath(); ctx.ellipse(x, y + 96, 95, 26, 0, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === 'market') {
    for (let i = 0; i < 5; i++) {
      const sx = x - 110 + i * 56;
      const sy = y + (i % 2) * 34;
      ctx.fillStyle = '#b08954'; ctx.fillRect(sx - 22, sy, 44, 26);
      ctx.fillStyle = ['#e4572e', '#f2b134', '#3e8e4f', '#7b5ea7', '#d64545'][i];
      ctx.beginPath();
      ctx.moveTo(sx - 28, sy); ctx.lineTo(sx, sy - 30); ctx.lineTo(sx + 28, sy);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(sx - 10, sy + 12, 7, 0, Math.PI * 2); ctx.arc(sx + 9, sy + 12, 7, 0, Math.PI * 2); ctx.fill();
    }
  } else if (lm.kind === 'dock') {
    ctx.fillStyle = '#8a6a42';
    ctx.fillRect(x - 130, y, 260, 26);
    ctx.fillStyle = '#6d5233';
    for (let i = 0; i < 9; i++) ctx.fillRect(x - 124 + i * 30, y, 5, 26);
    for (const ox of [-110, -40, 40, 110]) ctx.fillRect(x + ox, y + 20, 10, 34);
  } else if (lm.kind === 'ruins') {
    ctx.fillStyle = '#a79b86';
    for (const [ox, h] of [[-70, 80], [-25, 120], [25, 62], [70, 96]]) {
      ctx.fillRect(x + ox - 13, y - h, 26, h + 30);
      ctx.fillRect(x + ox - 18, y - h - 12, 36, 14);
    }
  } else if (lm.kind === 'grove' || lm.kind === 'terraces' || lm.kind === 'volcano') {
    // Terrain already tells this story; just a carved signpost.
    ctx.fillStyle = '#6d4c2f'; ctx.fillRect(x - 4, y - 46, 8, 50);
    ctx.fillStyle = '#c9a86a'; ctx.fillRect(x - 42, y - 72, 84, 28);
  }
  // Name plate under every landmark.
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  const label = lm.icon + ' ' + lm.name;
  const w = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(24,38,34,0.78)';
  ctx.beginPath(); ctx.roundRect(x - w / 2, y + 78, w, 28, 9); ctx.fill();
  ctx.fillStyle = '#fff8e6';
  ctx.fillText(label, x, y + 98);
}

export function drawLanternShrine(ctx, lantern, cam, lit, isTarget, t) {
  const x = lantern.x - cam.x;
  const y = lantern.y - cam.y;
  if (isTarget) {
    // Golden beacon so the objective reads across the water.
    const pulse = 1 + Math.sin(t * 3) * 0.12;
    ctx.strokeStyle = 'rgba(255,209,102,0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y - 30, 62 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.16)';
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 60); ctx.lineTo(x + 16, y - 60);
    ctx.lineTo(x + 44, y - 340); ctx.lineTo(x - 44, y - 340);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#7d7264';
  ctx.fillRect(x - 30, y + 18, 60, 16);
  ctx.fillRect(x - 20, y - 4, 40, 24);
  ctx.fillStyle = '#5d4a33';
  ctx.fillRect(x - 5, y - 58, 10, 56);
  // The lantern itself: dark until lit, then a warm flame.
  ctx.fillStyle = lit ? '#ffb703' : '#4a4238';
  ctx.beginPath(); ctx.roundRect(x - 19, y - 96, 38, 42, 8); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.moveTo(x - 27, y - 94); ctx.lineTo(x, y - 122); ctx.lineTo(x + 27, y - 94);
  ctx.closePath(); ctx.fill();
  if (lit) {
    const glow = ctx.createRadialGradient(x, y - 75, 4, x, y - 75, 95);
    glow.addColorStop(0, 'rgba(255,190,60,0.75)');
    glow.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - 75, 95, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(x, y - 75 + Math.sin(t * 7 + x) * 2, 8, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawRouteLine(ctx, from, to, cam, t) {
  // Dashed golden route from the player to the current objective,
  // with a travelling chevron so direction is unmistakable.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 13]);
  ctx.lineDashOffset = -t * 46;
  ctx.beginPath();
  ctx.moveTo(from.x - cam.x, from.y - cam.y);
  const mx = (from.x + to.x) / 2 - cam.x;
  const my = (from.y + to.y) / 2 - cam.y - 60;
  ctx.quadraticCurveTo(mx, my, to.x - cam.x, to.y - cam.y);
  ctx.stroke();
  ctx.restore();
}

export function drawSeaRoutes(ctx, cam) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.setLineDash([4, 14]);
  for (const route of SEA_ROUTES) {
    ctx.beginPath();
    route.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x - cam.x, y - cam.y);
      else ctx.lineTo(x - cam.x, y - cam.y);
    });
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCollectible(ctx, item, cam, t) {
  const x = item.x - cam.x;
  const y = item.y - cam.y + Math.sin(t * 2.4 + item.bob) * 5;
  const icons = { pearl: '🦪', spice: '🌶️', coin: '🪙', shell: '🐚', gem: '💎' };
  ctx.fillStyle = 'rgba(255,240,190,0.5)';
  ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.fill();
  ctx.font = '24px serif';
  ctx.textAlign = 'center';
  ctx.fillText(icons[item.kind], x, y + 8);
}

export function drawBirds(ctx, cam, view, t) {
  ctx.strokeStyle = 'rgba(30,45,60,0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 733 + t * (26 + i * 3)) % (WORLD.w + 400)) - 200 - cam.x;
    const by = 260 + i * 330 + Math.sin(t + i * 2) * 26 - cam.y;
    if (bx < -40 || bx > view.w + 40 || by < -40 || by > view.h + 40) continue;
    const flap = Math.sin(t * 9 + i * 2.2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 13, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 5, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 5, bx + 13, by + flap);
    ctx.stroke();
  }
}

export function drawDuskTint(ctx, view, dusk) {
  if (dusk <= 0.02) return;
  ctx.fillStyle = `rgba(38,32,86,${(dusk * 0.34).toFixed(3)})`;
  ctx.fillRect(0, 0, view.w, view.h);
  // Sunset band at the top of the screen.
  const grad = ctx.createLinearGradient(0, 0, 0, 190);
  grad.addColorStop(0, `rgba(255,140,66,${(dusk * 0.5).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(255,140,66,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, 190);
}

export { elevationAt };
