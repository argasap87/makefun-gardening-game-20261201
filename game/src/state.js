// Frostline Garden — game state.
// One clear job: the whole mutable state of a run (beds, water, day, season,
// inventory, rabbit, messages) and the tiny helpers that read it. No drawing
// and no input handling live here.

import {
  CROPS, CROP_ORDER, DAYS_PER_SEASON, GRID_COLS, GRID_ROWS,
  HARVEST_GOAL, START_COINS, TANK_MAX, TOTAL_DAYS,
} from './config.js';

// A bed is either empty dirt or a growing crop with its own soil moisture.
// Moisture carries between days: a well-watered bed keeps growing, a dry bed
// stalls. `wateredToday` stops the player watering the same bed twice a day.
export function emptyBed() {
  return { crop: null, age: 0, moisture: 0, wateredToday: false, ready: false };
}

export function freshState() {
  const beds = [];
  for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) beds.push(emptyBed());
  return {
    day: 1,
    coins: START_COINS,
    water: TANK_MAX,
    harvested: 0,
    harvestByCrop: Object.fromEntries(CROP_ORDER.map((c) => [c, 0])),
    seeds: { radish: 3, lettuce: 2, carrot: 2, tomato: 1, pumpkin: 1 },
    selectedCrop: 'radish',
    tool: 'seed',
    beds,
    rabbit: null, // { bed: index, daysLeft: number } when a rabbit visits
    scarecrows: [], // bed indexes holding a scarecrow
    over: false,
    won: false,
    message: 'Plant seeds, water them, harvest 8 crops before the frost!',
    messageUntil: 0,
    rainToday: false,
    justHarvested: null, // { crop, x, y, at } floating "+1" feedback
    dayFlash: 0,
  };
}

// Season of a day number: 1-7 Spring, 8-14 Summer, 15-21 Autumn, 22-28 Winter.
export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function seasonName(day) {
  return ['Spring', 'Summer', 'Autumn', 'Winter'][seasonOf(day)];
}

// Days left before the frost (day 22, the first day of Winter).
export function daysToFrost(day) {
  return Math.max(0, DAYS_PER_SEASON * 3 + 1 - day);
}

export function isFrostDay(day) {
  return day > TOTAL_DAYS - DAYS_PER_SEASON;
}

// A crop's real grow time on a given day: one day faster in its best season,
// one day slower in its worst, never below one day.
export function growDays(cropId, day) {
  const crop = CROPS[cropId];
  const season = seasonName(day);
  let days = crop.days;
  if (season === crop.best) days -= 1;
  if (season === crop.worst) days += 1;
  return Math.max(1, days);
}

// Growth stage 0..4 of a bed: seed, sprout, leafy, budding, ready.
export function growthStage(bed, day) {
  if (!bed.crop) return -1;
  if (bed.ready) return 4;
  const total = growDays(bed.crop, bed.plantedDay ?? day);
  const frac = Math.min(1, bed.age / total);
  if (frac <= 0.05) return 0;
  if (frac < 0.4) return 1;
  if (frac < 0.7) return 2;
  return 3;
}

export function goalReached(state) {
  return state.harvested >= HARVEST_GOAL;
}

export function bedAt(state, col, row) {
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return null;
  return state.beds[row * GRID_COLS + col];
}
