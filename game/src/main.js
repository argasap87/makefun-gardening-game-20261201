// Frostline Garden — bootstrap.
// One clear job: wire the canvas, the state, the input and the render loop
// together, and pick either a fresh run or a screenshot preset from the URL.

import { CANVAS_H, CANVAS_W } from './config.js';
import { attachInput, freshUi } from './input.js';
import { render } from './render.js';
import { presetState } from './shots.js';
import { freshState } from './state.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
let state;
const ui = freshUi();
if (shot) {
  // Screenshots show only the game itself, no page chrome.
  document.getElementById('help').style.display = 'none';
  const preset = presetState(shot);
  state = preset.state;
  if (preset.cursor) ui.mouse = preset.cursor;
} else {
  state = freshState();
  state.messageUntil = performance.now() + 6000;
}

const getState = () => state;
const setState = (next) => {
  state = next;
};

attachInput(canvas, getState, setState, ui);

function frame(time) {
  render(ctx, getState(), ui, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
