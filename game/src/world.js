// world.js — the archipelago itself: islands, landmarks, routes, life.
// One seeded world, identical for every player, big enough to cross
// on foot and by boat: 5200 x 3400 world units of sea and land.

export const WORLD = { w: 5200, h: 3400 };

// Deterministic random so the world, its trees and its pearls are the
// same on every load and in every screenshot.
export function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Islands are ellipses with a wobbled coastline. `kind` drives the
// ground colours and what grows there.
export const ISLANDS = [
  { name: 'Pulau Pelabuhan', x: 900, y: 2300, rx: 620, ry: 430, kind: 'port', wobble: 0.16 },
  { name: 'Pulau Sawah', x: 1750, y: 1500, rx: 560, ry: 400, kind: 'terraces', wobble: 0.2 },
  { name: 'Pulau Rimba', x: 2600, y: 2300, rx: 700, ry: 480, kind: 'jungle', wobble: 0.24 },
  { name: 'Pulau Api', x: 3350, y: 1150, rx: 580, ry: 460, kind: 'volcano', wobble: 0.18 },
  { name: 'Pulau Candi', x: 4250, y: 2100, rx: 640, ry: 450, kind: 'temple', wobble: 0.15 },
  { name: 'Pulau Mercusuar', x: 4650, y: 800, rx: 380, ry: 300, kind: 'lighthouse', wobble: 0.14 },
  { name: 'Pulau Kecil', x: 1350, y: 700, rx: 340, ry: 260, kind: 'sand', wobble: 0.22 },
  { name: 'Pulau Rempah', x: 2450, y: 650, rx: 420, ry: 300, kind: 'spice', wobble: 0.2 },
];

// Named landmarks the player navigates by. Each lantern shrine is one
// stop on the main quest route.
export const LANDMARKS = [
  { id: 'dock', name: 'Dermaga Pelabuhan', x: 1180, y: 2480, icon: '⚓', kind: 'dock' },
  { id: 'market', name: 'Pasar Rempah', x: 820, y: 2180, icon: '🧺', kind: 'market' },
  { id: 'terraces', name: 'Sawah Terasering', x: 1750, y: 1480, icon: '🌾', kind: 'terraces' },
  { id: 'waterfall', name: 'Air Terjun Rimba', x: 2450, y: 2080, icon: '💧', kind: 'waterfall' },
  { id: 'volcano', name: 'Gunung Api', x: 3350, y: 1080, icon: '🌋', kind: 'volcano' },
  { id: 'temple', name: 'Candi Tujuh Lentera', x: 4250, y: 2020, icon: '🛕', kind: 'temple' },
  { id: 'lighthouse', name: 'Mercusuar Utara', x: 4650, y: 760, icon: '🗼', kind: 'lighthouse' },
  { id: 'ruins', name: 'Reruntuhan Kecil', x: 1350, y: 680, icon: '🏺', kind: 'ruins' },
  { id: 'grove', name: 'Kebun Cengkeh', x: 2450, y: 620, icon: '🌿', kind: 'grove' },
];

// The seven lantern shrines, in quest order: a route that crosses the
// whole map, alternating footpaths and open sea.
export const LANTERNS = [
  { name: 'Lentera Dermaga', x: 1180, y: 2400, island: 'Pulau Pelabuhan' },
  { name: 'Lentera Sawah', x: 1900, y: 1320, island: 'Pulau Sawah' },
  { name: 'Lentera Air Terjun', x: 2520, y: 2150, island: 'Pulau Rimba' },
  { name: 'Lentera Gunung Api', x: 3220, y: 1280, island: 'Pulau Api' },
  { name: 'Lentera Candi', x: 4250, y: 1920, island: 'Pulau Candi' },
  { name: 'Lentera Mercusuar', x: 4580, y: 860, island: 'Pulau Mercusuar' },
  { name: 'Lentera Rempah', x: 2450, y: 560, island: 'Pulau Rempah' },
];

// Sea routes drawn on the map between harbours: the suggested sailing
// lanes, with shallow reefs marked as hazards beside them.
export const SEA_ROUTES = [
  [[1180, 2560], [1500, 2050], [1750, 1850]],
  [[2050, 1750], [2350, 2050], [2600, 1980]],
  [[3000, 2050], [3200, 1600], [3300, 1500]],
  [[3800, 1500], [4050, 1850], [4180, 2250]],
  [[4480, 1850], [4620, 1250], [4650, 1050]],
  [[4400, 700], [3500, 480], [2750, 560]],
  [[2150, 620], [1600, 760], [1420, 900]],
  [[1200, 950], [1050, 1600], [1120, 2150]],
];

export const REEFS = [
  { x: 1500, y: 2250, r: 90 }, { x: 2900, y: 1700, r: 110 },
  { x: 3950, y: 1300, r: 95 }, { x: 4550, y: 1500, r: 85 },
  { x: 3100, y: 600, r: 100 }, { x: 900, y: 1300, r: 90 },
];

// Coastline test: inside the wobbled ellipse means land.
export function islandAt(x, y) {
  for (const isl of ISLANDS) {
    const dx = (x - isl.x) / isl.rx;
    const dy = (y - isl.y) / isl.ry;
    const ang = Math.atan2(dy, dx);
    const wob = 1 + isl.wobble * Math.sin(ang * 3 + isl.x) * 0.6
      + isl.wobble * Math.sin(ang * 5 + isl.y) * 0.4;
    if (dx * dx + dy * dy < wob * wob * 0.82) return isl;
  }
  return null;
}

export function isLand(x, y) { return islandAt(x, y) !== null; }

// Height rises toward each island centre; the volcano is tallest.
export function elevationAt(x, y) {
  let best = 0;
  for (const isl of ISLANDS) {
    const dx = (x - isl.x) / isl.rx;
    const dy = (y - isl.y) / isl.ry;
    const d = Math.sqrt(dx * dx + dy * dy);
    const peak = isl.kind === 'volcano' ? 1 : isl.kind === 'jungle' ? 0.62 : 0.45;
    best = Math.max(best, Math.max(0, 1 - d) * peak);
  }
  return best;
}

// Scatter trees, rocks, palms and huts on land, once, from the seed.
export function scatterNature() {
  const rnd = seededRandom(20261226);
  const items = [];
  for (let i = 0; i < 5200 && items.length < 1500; i++) {
    const x = rnd() * WORLD.w;
    const y = rnd() * WORLD.h;
    const isl = islandAt(x, y);
    if (!isl) continue;
    const e = elevationAt(x, y);
    const roll = rnd();
    let kind = 'tree';
    if (isl.kind === 'volcano' && e > 0.55) kind = 'rock';
    else if (e < 0.12) kind = roll < 0.7 ? 'palm' : 'rock';
    else if (isl.kind === 'terraces') kind = roll < 0.25 ? 'tree' : 'rice';
    else if (isl.kind === 'spice') kind = roll < 0.6 ? 'spiceTree' : 'tree';
    else if (roll < 0.08) kind = 'hut';
    else if (roll < 0.16) kind = 'flower';
    items.push({ x, y, kind, size: 0.7 + rnd() * 0.7, sway: rnd() * 6.28 });
  }
  return items;
}

// Collectibles that reward leaving the route: pearls in the shallows,
// spice sacks inland, coins near ruins and markets.
export function scatterCollectibles() {
  const rnd = seededRandom(777001);
  const items = [];
  const kinds = ['pearl', 'spice', 'coin', 'shell', 'gem'];
  for (let i = 0; i < 900 && items.length < 90; i++) {
    const x = 200 + rnd() * (WORLD.w - 400);
    const y = 200 + rnd() * (WORLD.h - 400);
    const land = isLand(x, y);
    const kind = kinds[Math.floor(rnd() * kinds.length)];
    if ((kind === 'pearl' || kind === 'shell') && land) continue;
    if ((kind === 'spice' || kind === 'coin') && !land) continue;
    items.push({ x, y, kind, taken: false, bob: rnd() * 6.28 });
  }
  return items;
}

// Villagers who wander their home island and talk when approached.
export const VILLAGERS = [
  { name: 'Pak Nelayan', home: [980, 2380], line: 'Perahu di dermaga bisa kamu pakai. Tekan E untuk naik.' },
  { name: 'Bu Pasar', home: [860, 2140], line: 'Rempah dari kebun cengkeh laku mahal di pasar ini.' },
  { name: 'Petani Sawah', home: [1680, 1560], line: 'Lentera sawah ada di teras paling atas, ikuti garis rute.' },
  { name: 'Penjaga Rimba', home: [2700, 2380], line: 'Air terjun menyembunyikan mutiara di kolamnya.' },
  { name: 'Pendaki Api', home: [3280, 1320], line: 'Jangan berlayar dekat karang, perahumu bisa kandas.' },
  { name: 'Juru Kunci Candi', home: [4180, 2100], line: 'Tujuh lentera menyala, gerbang candi terbuka.' },
  { name: 'Penjaga Mercusuar', home: [4620, 830], line: 'Dari sini seluruh kepulauan terlihat saat senja.' },
];

export const BOAT_START = { x: 1240, y: 2560 };
export const PLAYER_START = { x: 1050, y: 2320 };
