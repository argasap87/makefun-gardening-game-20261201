// Frostline Garden — input handling.
// One clear job: turn mouse and keyboard events into game actions. It owns
// the hit-testing (toolbar buttons, seed rows, beds) and the cursor position
// the renderer draws; the rules themselves live in game.js. State is reached
// through getState/setState so a restart can swap in a fresh run.

import { CROPS, CROP_ORDER } from './config.js';
import {
  buySeed, endDay, harvest, placeScarecrow, plant, restart, shooRabbit,
  water,
} from './game.js';
import { bedFromPoint, endDayRect, seedRowRects, toolRects } from './render.js';

// The live UI state the renderer reads: mouse position and hovered bed.
export function freshUi() {
  return { mouse: { x: null, y: null }, hoverBed: null };
}

function canvasPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function pointIn(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function attachInput(canvas, getState, setState, ui) {
  function bedUnder(point) {
    const state = getState();
    const hit = bedFromPoint(point.x, point.y);
    ui.hoverBed = hit ? state.beds[hit.index] : null;
    return hit;
  }

  canvas.addEventListener('mousemove', (event) => {
    const point = canvasPoint(event, canvas);
    ui.mouse = point;
    bedUnder(point);
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mouse = { x: null, y: null };
    ui.hoverBed = null;
  });

  canvas.addEventListener('click', (event) => {
    const point = canvasPoint(event, canvas);
    const state = getState();
    if (state.over) return;

    // Rabbit first: clicking the rabbit always shoos it.
    if (state.rabbit) {
      const rb = bedFromPoint(point.x, point.y);
      if (rb && rb.index === state.rabbit.bed) {
        shooRabbit(state);
        return;
      }
    }

    // Toolbar tools.
    for (const rect of toolRects()) {
      if (pointIn(point, rect)) {
        state.tool = rect.name;
        return;
      }
    }

    // End Day button.
    if (pointIn(point, endDayRect())) {
      endDay(state);
      return;
    }

    // Seed rows: pick the crop, or buy one more with a second click.
    for (const row of seedRowRects()) {
      if (pointIn(point, row)) {
        if (state.selectedCrop === row.crop && state.tool === 'seed') {
          buySeed(state, row.crop);
        } else {
          state.selectedCrop = row.crop;
          state.tool = 'seed';
        }
        return;
      }
    }

    // Beds: the active tool decides the action.
    const hit = bedUnder(point);
    if (!hit) return;
    if (state.tool === 'seed') plant(state, hit.col, hit.row);
    else if (state.tool === 'water') water(state, hit.col, hit.row);
    else if (state.tool === 'harvest') harvest(state, hit.col, hit.row);
    else if (state.tool === 'scarecrow') placeScarecrow(state, hit.col, hit.row);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (key === 'r') {
      setState(restart());
      return;
    }
    const state = getState();
    if (state.over) return;
    if (key === ' ') {
      event.preventDefault();
      endDay(state);
      return;
    }
    // Number keys pick a seed; letter keys pick a tool.
    const cropIndex = CROP_ORDER.findIndex((id) => CROPS[id].key === event.key);
    if (cropIndex >= 0) {
      state.selectedCrop = CROP_ORDER[cropIndex];
      state.tool = 'seed';
      return;
    }
    if (key === 'q') state.tool = 'seed';
    else if (key === 'w') state.tool = 'water';
    else if (key === 'h') state.tool = 'harvest';
    else if (key === 'c') state.tool = 'scarecrow';
    else if (key === 'b') buySeed(state, state.selectedCrop);
  });
}
