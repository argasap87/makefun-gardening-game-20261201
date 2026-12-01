// Frostline Garden — screenshot presets.
// One clear job: deterministic garden states for the maker's screenshots, so
// every shot shows the game itself at its best. A `?shot=<name>` query picks
// one; without it the game opens as a fresh Day 1 run. These states are built
// only from the game's own rules (plant, water, harvest counters), never from
// pasted images.

import { CROPS } from './config.js';
import { freshState } from './state.js';

// Plant a bed directly: crop, age in days, moisture, and whether it is ripe.
function setBed(state, index, cropId, age, moisture, ready) {
  const bed = state.beds[index];
  bed.crop = cropId;
  bed.age = age;
  bed.plantedDay = 1;
  bed.moisture = moisture;
  bed.ready = ready;
  bed.wateredToday = moisture > 0;
}

// A dense, mixed-stage garden: every crop at every stage, for the cover.
function coverGarden(state) {
  // Row 0: radish at seed, sprout, leafy, budding, ready.
  setBed(state, 0, 'radish', 0, 2, false);
  setBed(state, 1, 'radish', 1, 2, false);
  setBed(state, 2, 'radish', 1, 1, false);
  setBed(state, 3, 'radish', 2, 1, false);
  setBed(state, 4, 'radish', 2, 2, true);
  // Row 1: lettuce and carrot climbing.
  setBed(state, 5, 'lettuce', 1, 2, false);
  setBed(state, 6, 'lettuce', 2, 2, false);
  setBed(state, 7, 'lettuce', 3, 1, true);
  setBed(state, 8, 'carrot', 2, 2, false);
  setBed(state, 9, 'carrot', 3, 1, false);
  // Row 2: tomato vines and a pumpkin giant.
  setBed(state, 10, 'tomato', 2, 2, false);
  setBed(state, 11, 'tomato', 4, 2, false);
  setBed(state, 12, 'tomato', 5, 1, true);
  setBed(state, 13, 'pumpkin', 4, 2, false);
  setBed(state, 14, 'pumpkin', 6, 2, false);
  // Row 3: a second wave of young crops.
  setBed(state, 15, 'carrot', 1, 2, false);
  setBed(state, 16, 'lettuce', 0, 2, false);
  setBed(state, 17, 'radish', 1, 2, false);
  setBed(state, 18, 'tomato', 3, 1, false);
  setBed(state, 19, 'pumpkin', 7, 1, true);
  // Row 4: one empty bed (room to plant) and a scarecrow guard.
  setBed(state, 20, 'lettuce', 2, 1, false);
  setBed(state, 21, 'carrot', 4, 2, true);
  setBed(state, 23, 'radish', 2, 2, true);
  setBed(state, 24, 'tomato', 1, 2, false);
  state.scarecrows = [22];
}

export function presetState(shot) {
  const state = freshState();
  if (shot === 'cover') {
    state.day = 16; // mid Autumn, 6 days to frost
    state.coins = 41;
    state.water = 8;
    state.harvested = 3;
    state.harvestByCrop = { radish: 2, lettuce: 1, carrot: 0, tomato: 0, pumpkin: 0 };
    state.seeds = { radish: 2, lettuce: 2, carrot: 1, tomato: 2, pumpkin: 1 };
    state.selectedCrop = 'tomato';
    state.tool = 'water';
    coverGarden(state);
    state.message = 'Six days to frost — water everything, harvest what is ripe!';
    state.messageUntil = Number.POSITIVE_INFINITY;
    return { state, cursor: { x: 560, y: 330 } };
  }
  if (shot === 'inventory') {
    state.day = 9; // early Summer
    state.coins = 58;
    state.water = 4;
    state.harvested = 5;
    state.harvestByCrop = { radish: 2, lettuce: 1, carrot: 1, tomato: 1, pumpkin: 0 };
    state.seeds = { radish: 4, lettuce: 3, carrot: 2, tomato: 2, pumpkin: 1 };
    state.selectedCrop = 'pumpkin';
    state.tool = 'seed';
    coverGarden(state);
    state.message = 'Basket filling up — pumpkin is the big payday!';
    state.messageUntil = Number.POSITIVE_INFINITY;
    return { state, cursor: { x: 1060, y: 560 } };
  }
  if (shot === 'calendar') {
    state.day = 15; // first day of Autumn, season just turned
    state.coins = 33;
    state.water = 11;
    state.harvested = 6;
    state.harvestByCrop = { radish: 2, lettuce: 1, carrot: 2, tomato: 1, pumpkin: 0 };
    state.seeds = { radish: 1, lettuce: 1, carrot: 2, tomato: 1, pumpkin: 2 };
    state.selectedCrop = 'carrot';
    state.tool = 'seed';
    coverGarden(state);
    state.message = '🍂 Autumn begins — carrots and pumpkins grow fast now!';
    state.messageUntil = Number.POSITIVE_INFINITY;
    return { state, cursor: { x: 300, y: 250 } };
  }
  if (shot === 'rabbit') {
    state.day = 18; // mid Autumn, 3 days to frost
    state.coins = 47;
    state.water = 9;
    state.harvested = 7;
    state.harvestByCrop = { radish: 3, lettuce: 1, carrot: 2, tomato: 1, pumpkin: 0 };
    state.seeds = { radish: 2, lettuce: 1, carrot: 1, tomato: 1, pumpkin: 1 };
    state.selectedCrop = 'radish';
    state.tool = 'harvest';
    coverGarden(state);
    // The rabbit sits on a ripe tomato bed, one day from eating it.
    state.rabbit = { bed: 12, daysLeft: 1 };
    state.message = '🐇 A rabbit is nibbling! Click it to shoo it away!';
    state.messageUntil = Number.POSITIVE_INFINITY;
    return { state, cursor: { x: 640, y: 420 } };
  }
  return { state, cursor: null };
}

// The crop names here are the game's own; CROPS is referenced so the module
// stays honest about where the content comes from.
export const SHOT_CROPS = Object.keys(CROPS);
