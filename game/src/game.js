// Frostline Garden — game rules.
// One clear job: everything the player can do (plant, water, harvest,
// scarecrow, end the day) and everything the garden does back (growth, the
// rabbit, rain, frost, winning and losing). No drawing lives here.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS,
  HARVEST_GOAL, RABBIT_PATIENCE_DAYS, TANK_MAX, TANK_MORNING_REFILL,
  WATER_PER_BED,
} from './config.js';
import {
  bedAt, daysToFrost, freshState, goalReached, growDays, seasonOf,
} from './state.js';

// ---- tiny WebAudio blips (synthesised, no sound files) ----
let audioCtx = null;
export function blip(freq, ms = 90, type = 'sine', gain = 0.06) {
  try {
    audioCtx ??= new (window.AudioContext ?? window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + ms / 1000);
  } catch {
    // Audio is decoration; a blocked context never breaks the game.
  }
}

export function say(state, text, ms = 2600) {
  state.message = text;
  state.messageUntil = performance.now() + ms;
}

// ---- player actions ----
export function plant(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed || state.over) return false;
  if (bed.crop) {
    say(state, 'That bed is already planted!');
    return false;
  }
  const cropId = state.selectedCrop;
  if (state.seeds[cropId] <= 0) {
    say(state, `No ${CROPS[cropId].name} seeds left — buy more with coins! (B)`);
    return false;
  }
  state.seeds[cropId] -= 1;
  bed.crop = cropId;
  bed.age = 0;
  bed.plantedDay = state.day;
  bed.ready = false;
  blip(520, 80, 'triangle');
  say(state, `${CROPS[cropId].name} planted — water it so it grows!`);
  return true;
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.cost) {
    say(state, `Not enough coins for ${crop.name} seeds (🪙${crop.cost}).`);
    return false;
  }
  state.coins -= crop.cost;
  state.seeds[cropId] += 1;
  blip(660, 70, 'triangle');
  say(state, `Bought 1 ${crop.name} seed for 🪙${crop.cost}.`);
  return true;
}

export function water(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed || state.over) return false;
  if (!bed.crop) {
    say(state, 'Nothing planted here to water.');
    return false;
  }
  if (bed.wateredToday) {
    say(state, 'Already watered today — it will drink overnight.');
    return false;
  }
  if (state.water < WATER_PER_BED) {
    say(state, 'Tank is empty! It refills tomorrow morning.');
    return false;
  }
  state.water -= WATER_PER_BED;
  bed.moisture = Math.min(3, bed.moisture + 2);
  bed.wateredToday = true;
  blip(340, 140, 'sine', 0.05);
  return true;
}

export function harvest(state, col, row) {
  const bed = bedAt(state, col, row);
  if (!bed || state.over) return false;
  if (!bed.crop || !bed.ready) {
    say(state, bed.crop ? 'Not ripe yet — wait for READY!' : 'Nothing to harvest here.');
    return false;
  }
  const crop = CROPS[bed.crop];
  state.harvested += 1;
  state.harvestByCrop[bed.crop] += 1;
  state.coins += crop.value;
  const rect = bedRectFor(state, col, row);
  state.justHarvested = {
    text: `+1 ${crop.name}  🪙${crop.value}`,
    x: rect.x + rect.w / 2,
    y: rect.y + 20,
    at: performance.now(),
  };
  bed.crop = null;
  bed.age = 0;
  bed.moisture = 0;
  bed.ready = false;
  blip(780, 90, 'triangle');
  setTimeout(() => blip(980, 120, 'triangle'), 90);
  if (goalReached(state)) {
    state.over = true;
    state.won = true;
    blip(660, 200, 'triangle');
    setTimeout(() => blip(880, 300, 'triangle'), 150);
  } else {
    say(state, `${crop.name} harvested! ${state.harvested}/${HARVEST_GOAL} toward the goal.`);
  }
  return true;
}

export function placeScarecrow(state, col, row) {
  const index = row * GRID_COLS + col;
  if (state.over) return false;
  if (state.scarecrows.includes(index)) {
    say(state, 'A scarecrow already guards this bed.');
    return false;
  }
  if (state.coins < 3) {
    say(state, 'A scarecrow costs 🪙3.');
    return false;
  }
  state.coins -= 3;
  state.scarecrows.push(index);
  blip(440, 100, 'square', 0.04);
  say(state, 'Scarecrow up! The rabbit will keep its distance.');
  return true;
}

export function shooRabbit(state) {
  if (!state.rabbit) return false;
  state.rabbit = null;
  blip(900, 120, 'square', 0.05);
  say(state, 'Rabbit shooed! It hops off to bother someone else.');
  return true;
}

// Bed pixel rect, for the floating "+1" feedback. Kept here so the rules own
// the geometry they report; rendering owns the same numbers in render.js.
import { bedRect } from './render.js';
function bedRectFor(state, col, row) {
  return bedRect(col, row);
}

// ---- the day turn ----
export function endDay(state) {
  if (state.over) return;
  state.day += 1;
  state.dayFlash = performance.now();

  // Growth: a bed with moisture grows one day; dry soil stalls.
  for (const bed of state.beds) {
    bed.wateredToday = false;
    if (!bed.crop) continue;
    if (bed.moisture > 0) {
      bed.age += 1;
      bed.moisture -= 1;
    }
    if (!bed.ready && bed.age >= growDays(bed.crop, bed.plantedDay)) {
      bed.ready = true;
    }
  }

  // Morning refill, plus a chance of rain.
  state.water = Math.min(TANK_MAX, state.water + TANK_MORNING_REFILL);
  state.rainToday = Math.random() < 0.25;
  if (state.rainToday) {
    state.water = TANK_MAX;
    for (const bed of state.beds) {
      if (bed.crop) bed.moisture = Math.min(3, bed.moisture + 1);
    }
    say(state, '🌧 Rain overnight! Tank full, soil damp everywhere.');
  }

  // The rabbit: it may arrive, it may eat, it may leave.
  updateRabbit(state);

  // Frost ends the run on the first day of Winter.
  if (state.day > DAYS_PER_SEASON * 3) {
    state.over = true;
    state.won = goalReached(state);
    if (!state.won) say(state, '❄ The frost came. The garden sleeps.', 6000);
    return;
  }
  if (!state.rainToday) {
    const seasonChanged = (state.day - 1) % DAYS_PER_SEASON === 0 && state.day > 1;
    say(state, seasonChanged
      ? `🍂 A new season begins — ${['Spring', 'Summer', 'Autumn', 'Winter'][seasonOf(state.day)]}! ${daysToFrost(state.day)} days to frost.`
      : `Day ${state.day} — ${daysToFrost(state.day)} days to frost. Water your crops!`);
  }
  blip(300, 120, 'sine', 0.04);
}

function updateRabbit(state) {
  if (state.rabbit) {
    state.rabbit.daysLeft -= 1;
    if (state.rabbit.daysLeft <= 0) {
      // The rabbit eats a ready crop on its bed, then hops off.
      const bed = state.beds[state.rabbit.bed];
      if (bed.crop && bed.ready) {
        const name = CROPS[bed.crop].name;
        bed.crop = null;
        bed.age = 0;
        bed.ready = false;
        say(state, `🐇 The rabbit ate your ripe ${name}! Shoo it next time.`, 4000);
      }
      state.rabbit = null;
      return;
    }
  }
  // A new rabbit may arrive (never on a scarecrow bed, never twice at once).
  if (!state.rabbit && Math.random() < 0.35) {
    const candidates = state.beds
      .map((bed, i) => ({ bed, i }))
      .filter(({ bed, i }) => bed.crop && bed.ready && !state.scarecrows.includes(i));
    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      state.rabbit = { bed: pick.i, daysLeft: RABBIT_PATIENCE_DAYS };
      say(state, '🐇 A rabbit is nibbling your ripe crops! Click it!', 4000);
    }
  }
}

export function restart() {
  return freshState();
}

// Keep the crop order import used (seed shop cycles in this order).
export const SHOP_ORDER = CROP_ORDER;
