// quests.js — the Seven Lanterns route, side errands, discoveries
// and scoring: the reasons to cross the whole archipelago.

import { LANTERNS, LANDMARKS } from './world.js';

export function makeQuestState() {
  return {
    lanternIndex: 0,
    lit: LANTERNS.map(() => false),
    discovered: new Set(),
    delivered: 0,
    carryingSpice: false,
    finished: false,
    startedAt: 0,
    messages: [],
  };
}

export function currentObjective(state) {
  if (state.finished) {
    return { title: 'Semua lentera menyala!', target: null,
      text: 'Kembali ke Candi Tujuh Lentera untuk merayakan.' };
  }
  const lantern = LANTERNS[state.lanternIndex];
  return {
    title: 'Nyalakan ' + lantern.name,
    target: lantern,
    text: 'Tujuan ' + (state.lanternIndex + 1) + ' dari 7 — ' + lantern.island
      + '. Ikuti garis emas, berlayar bila perlu.',
  };
}

// Walking up to the current shrine lights it, with a burst of sparks
// handled by the caller through the returned event.
export function checkLantern(state, player) {
  if (state.finished) return null;
  const lantern = LANTERNS[state.lanternIndex];
  const dist = Math.hypot(player.x - lantern.x, player.y - lantern.y);
  if (dist > 105 || player.aboard) return null;
  state.lit[state.lanternIndex] = true;
  state.lanternIndex += 1;
  if (state.lanternIndex >= LANTERNS.length) {
    state.finished = true;
    return { type: 'all-lit', lantern };
  }
  return { type: 'lit', lantern, next: LANTERNS[state.lanternIndex] };
}

// Landmarks register as discovered the first time you come close;
// the map fills in as you explore.
export function checkDiscoveries(state, player) {
  const found = [];
  for (const lm of LANDMARKS) {
    if (state.discovered.has(lm.id)) continue;
    if (Math.hypot(player.x - lm.x, player.y - lm.y) < 330) {
      state.discovered.add(lm.id);
      found.push(lm);
    }
  }
  return found;
}

// Side errand: pick up a spice sack at the clove grove, deliver it to
// the market, repeat. Rewards route choices between quest stops.
export function checkSpiceErrand(state, player) {
  const grove = LANDMARKS.find((l) => l.id === 'grove');
  const market = LANDMARKS.find((l) => l.id === 'market');
  if (!state.carryingSpice
    && Math.hypot(player.x - grove.x, player.y - grove.y) < 120 && !player.aboard) {
    state.carryingSpice = true;
    return 'Kamu mengambil sekarung cengkeh. Antar ke Pasar Rempah!';
  }
  if (state.carryingSpice
    && Math.hypot(player.x - market.x, player.y - market.y) < 140 && !player.aboard) {
    state.carryingSpice = false;
    state.delivered += 1;
    player.coins += 25;
    return 'Cengkeh terjual! +25 koin. Pengantaran ke-' + state.delivered + '.';
  }
  return null;
}

export function collectAt(player, collectibles) {
  const got = [];
  for (const item of collectibles) {
    if (item.taken) continue;
    if (Math.hypot(player.x - item.x, player.y - item.y) < 52) {
      item.taken = true;
      if (item.kind === 'pearl') player.pearls += 1;
      else if (item.kind === 'spice') player.spices += 1;
      else if (item.kind === 'gem') player.gems += 1;
      else player.coins += item.kind === 'coin' ? 10 : 4;
      got.push(item.kind);
    }
  }
  return got;
}

// Score rewards the full journey: lanterns first, then discovery,
// errands and treasure.
export function scoreOf(state, player) {
  const litCount = state.lit.filter(Boolean).length;
  return litCount * 300
    + state.discovered.size * 60
    + state.delivered * 120
    + player.pearls * 25
    + player.spices * 20
    + player.gems * 80
    + player.coins;
}

export function rankTitle(score) {
  if (score >= 3200) return 'Penjaga Tujuh Lentera';
  if (score >= 2400) return 'Nakhoda Kepulauan';
  if (score >= 1600) return 'Penjelajah Rempah';
  if (score >= 900) return 'Pengembara Pantai';
  return 'Anak Dermaga';
}
