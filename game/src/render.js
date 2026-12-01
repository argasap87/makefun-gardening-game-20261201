// Frostline Garden — rendering.
// One clear job: draw the whole game on one canvas — sky, beds, sidebar,
// calendar strip, toolbar, rabbit, watering-can cursor and overlays. The
// layout constants are exported so input handling hit-tests the same rects.

import {
  CANVAS_H, CANVAS_W, CROP_ORDER, CROPS, DAYS_PER_SEASON, GRID_COLS,
  GRID_ROWS, HARVEST_GOAL, SEASONS, TANK_MAX, TOOLS,
} from './config.js';
import { daysToFrost, growthStage, seasonOf, seasonName } from './state.js';
import { drawCrop, drawSeedPacket, roundRect } from './plants.js';

// ---- layout (single source of truth for render + input) ----
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: CANVAS_W, h: 92 },
  garden: { x: 36, y: 108, cellW: 156, cellH: 100, gap: 8 },
  sidebar: { x: 872, y: 108, w: 372, h: 560 },
  toolbar: { x: 36, y: 688, w: 1208, h: 96 },
};

export function bedRect(col, row) {
  const g = LAYOUT.garden;
  return {
    x: g.x + col * (g.cellW + g.gap),
    y: g.y + row * (g.cellH + g.gap),
    w: g.cellW,
    h: g.cellH,
  };
}

export function bedFromPoint(px, py) {
  const g = LAYOUT.garden;
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const r = bedRect(col, row);
      if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) {
        return { col, row, index: row * GRID_COLS + col };
      }
    }
  }
  return null;
}

export function toolRects() {
  const t = LAYOUT.toolbar;
  const names = ['seed', 'water', 'harvest', 'scarecrow'];
  return names.map((name, i) => ({
    name,
    x: t.x + 16 + i * 118,
    y: t.y + 14,
    w: 106,
    h: 68,
  }));
}

export function endDayRect() {
  const t = LAYOUT.toolbar;
  return { x: t.x + t.w - 220, y: t.y + 14, w: 204, h: 68 };
}

export function seedRowRects() {
  const s = LAYOUT.sidebar;
  return CROP_ORDER.map((crop, i) => ({
    crop,
    x: s.x + 14,
    y: s.y + 268 + i * 56,
    w: s.w - 28,
    h: 48,
  }));
}

// ---- frame ----
export function render(ctx, state, ui, time) {
  drawSky(ctx, state, time);
  drawTopBar(ctx, state);
  drawGarden(ctx, state, ui, time);
  drawSidebar(ctx, state);
  drawToolbar(ctx, state, ui);
  drawRabbit(ctx, state, time);
  drawCursor(ctx, state, ui, time);
  drawToast(ctx, state, time);
  if (state.over) drawEndOverlay(ctx, state);
  if (state.justHarvested && time - state.justHarvested.at < 1200) {
    drawFloatText(ctx, state.justHarvested, time);
  }
}

function drawSky(ctx, state, time) {
  const season = SEASONS[seasonOf(state.day)];
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.45, '#e8f5d8');
  sky.addColorStop(1, '#c9e7a8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Sun with slow rays, top-left above the garden.
  const sx = 90, sy = 60;
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(sx, sy, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.7)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + time / 4000;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * 32, sy + Math.sin(a) * 32);
    ctx.lineTo(sx + Math.cos(a) * 42, sy + Math.sin(a) * 42);
    ctx.stroke();
  }

  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [bx, by, s] of [[420, 44, 1], [760, 30, 0.7], [1080, 56, 0.85]]) {
    const cx = ((bx + time / 90) % 1400) - 60;
    cloud(ctx, cx, by, s);
  }

  // Lawn.
  ctx.fillStyle = '#8bc34a';
  ctx.fillRect(0, 100, CANVAS_W, CANVAS_H - 100);
  ctx.fillStyle = '#7cb342';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % CANVAS_W;
    const gy = 120 + ((i * 97) % 660);
    ctx.fillRect(gx, gy, 26, 4);
  }
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.arc(x, y, 18 * s, 0, Math.PI * 2);
  ctx.arc(x + 20 * s, y - 8 * s, 14 * s, 0, Math.PI * 2);
  ctx.arc(x + 40 * s, y, 16 * s, 0, Math.PI * 2);
  ctx.fill();
}

function drawTopBar(ctx, state) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(62, 39, 35, 0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);

  // Title.
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌱 FROSTLINE GARDEN', 24, 40);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#d7ccc8';
  ctx.fillText('Season Sprint — harvest 8 crops before the first frost', 24, 66);

  // Season calendar strip: four seasons, seven day-pips each, today ringed.
  const calX = 470, calY = 14, calW = 380, calH = 64;
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  roundRect(ctx, calX, calY, calW, calH, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SEASON CALENDAR', calX + calW / 2, calY + 15);
  SEASONS.forEach((season, s) => {
    const sx = calX + 12 + s * 92;
    ctx.fillStyle = season.color;
    roundRect(ctx, sx, calY + 22, 82, 16, 5);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.fillText(season.name.toUpperCase(), sx + 41, calY + 33);
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dayNum = s * DAYS_PER_SEASON + d + 1;
      const px = sx + 8 + d * 10;
      const py = calY + 50;
      ctx.fillStyle = dayNum < state.day ? season.color : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
      if (dayNum === state.day) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });

  // Days-to-frost countdown.
  const frost = daysToFrost(state.day);
  ctx.textAlign = 'right';
  ctx.fillStyle = frost <= 3 ? '#ff8a65' : '#fff8e1';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`Days to Frost: ${frost}`, 1064, 38);
  ctx.fillStyle = '#d7ccc8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} of 28 · ${seasonName(state.day)}`, 1064, 62);

  // Harvest badge: the win condition, always visible.
  const bx = 1092, by = 14, bw = 164, bh = 64;
  ctx.fillStyle = state.harvested >= HARVEST_GOAL ? '#43a047' : '#f2b705';
  roundRect(ctx, bx, by, bw, bh, 10);
  ctx.fill();
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🧺 HARVEST GOAL', bx + bw / 2, by + 22);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${state.harvested} / ${HARVEST_GOAL}`, bx + bw / 2, by + 52);
}

function drawGarden(ctx, state, ui, time) {
  const g = LAYOUT.garden;
  const gw = 5 * (g.cellW + g.gap) - g.gap;
  const gh = 5 * (g.cellH + g.gap) - g.gap;
  // Fence around the beds.
  ctx.fillStyle = '#a1887f';
  roundRect(ctx, g.x - 12, g.y - 12, gw + 24, gh + 24, 14);
  ctx.fill();
  ctx.fillStyle = '#6d4c41';
  roundRect(ctx, g.x - 6, g.y - 6, gw + 12, gh + 12, 10);
  ctx.fill();

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const bed = state.beds[row * GRID_COLS + col];
      const r = bedRect(col, row);
      drawBed(ctx, bed, r, state, ui, time);
    }
  }
}

function drawBed(ctx, bed, r, state, ui, time) {
  // Soil mound, darker when moist.
  const moist = bed.moisture > 0;
  ctx.fillStyle = moist ? '#5d4037' : '#8d6e63';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = moist ? '#4e342e' : '#795548';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(r.x + 24 + i * 34, r.y + r.h - 18, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moisture drops.
  if (moist) {
    ctx.fillStyle = '#4fc3f7';
    for (let i = 0; i < Math.min(3, bed.moisture); i++) {
      ctx.beginPath();
      ctx.arc(r.x + 18 + i * 16, r.y + 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Hover ring for the bed under the mouse.
  if (ui.hoverBed === bed) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
    ctx.stroke();
  }

  if (bed.crop) {
    const stage = growthStage(bed, state.day);
    drawCrop(ctx, bed.crop, stage, r.x + r.w / 2, r.y + r.h / 2 + 8, 34, time);
    if (bed.ready) {
      ctx.fillStyle = '#ffeb3b';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const bounce = Math.sin(time / 200) * 2;
      ctx.fillText('READY!', r.x + r.w / 2, r.y + 20 + bounce);
    } else {
      // Growth pips under the plant.
      const total = 4;
      for (let i = 0; i < total; i++) {
        ctx.fillStyle = i < stage ? '#aed581' : 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.arc(r.x + r.w / 2 - 24 + i * 16, r.y + r.h - 12, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', r.x + r.w / 2, r.y + r.h / 2 + 10);
  }

  // Scarecrow standing guard on this bed.
  if (state.scarecrows.includes(state.beds.indexOf(bed))) drawScarecrow(ctx, r.x + r.w - 26, r.y + 18, 0.7);
}

function drawScarecrow(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 22);
  ctx.moveTo(-14, 0);
  ctx.lineTo(14, 0);
  ctx.stroke();
  ctx.fillStyle = '#fdd835';
  ctx.beginPath();
  ctx.arc(0, -18, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(-3, -20, 1.5, 0, Math.PI * 2);
  ctx.arc(3, -20, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e53935';
  ctx.fillRect(-13, -8, 26, 14);
  ctx.restore();
}

function drawSidebar(ctx, state) {
  const s = LAYOUT.sidebar;
  ctx.fillStyle = 'rgba(255, 248, 225, 0.96)';
  roundRect(ctx, s.x, s.y, s.w, s.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#d7ccc8';
  ctx.lineWidth = 2;
  roundRect(ctx, s.x, s.y, s.w, s.h, 14);
  ctx.stroke();

  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('💧 Water Tank', s.x + 16, s.y + 32);
  // Tank meter: blue fill + drops.
  const tx = s.x + 16, ty = s.y + 44, tw = s.w - 32, th = 26;
  ctx.fillStyle = '#bbdefb';
  roundRect(ctx, tx, ty, tw, th, 8);
  ctx.fill();
  ctx.fillStyle = '#1e88e5';
  const fillW = Math.max(0, (state.water / TANK_MAX) * tw);
  if (fillW > 4) {
    roundRect(ctx, tx, ty, fillW, th, 8);
    ctx.fill();
  }
  ctx.fillStyle = '#0d47a1';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.water} / ${TANK_MAX} water`, tx + tw / 2, ty + 19);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6d4c41';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Refills each morning · rain tops it up', s.x + 16, s.y + 92);

  // Harvest basket.
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('🧺 Harvest Basket', s.x + 16, s.y + 126);
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#6d4c41';
  ctx.fillText(`Coins: 🪙 ${state.coins}`, s.x + 16, s.y + 148);
  CROP_ORDER.forEach((cropId, i) => {
    const crop = CROPS[cropId];
    const y = s.y + 158 + i * 20;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(s.x + 24, y - 4, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3e2723';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`${crop.name}: ${state.harvestByCrop[cropId]} harvested`, s.x + 38, y);
  });

  // Seed packets.
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('🌱 Seed Packets  (keys 1–5)', s.x + 16, s.y + 262);
  seedRowRects().forEach((row) => {
    const crop = CROPS[row.crop];
    const selected = state.selectedCrop === row.crop && state.tool === 'seed';
    ctx.fillStyle = selected ? '#fff3e0' : '#ffffff';
    ctx.strokeStyle = selected ? '#ff9800' : '#d7ccc8';
    ctx.lineWidth = selected ? 3 : 1.5;
    roundRect(ctx, row.x, row.y, row.w, row.h, 8);
    ctx.fill();
    ctx.stroke();
    drawSeedPacket(ctx, row.crop, row.x + 8, row.y + 6, 40, 36);
    ctx.fillStyle = '#3e2723';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${crop.name} — ${crop.blurb}`, row.x + 56, row.y + 20);
    ctx.fillStyle = '#6d4c41';
    ctx.font = '12px system-ui, sans-serif';
    const seasonNote = crop.best === seasonName(state.day) ? ' ★ grows fast now!' : '';
    ctx.fillText(`${crop.days}d · 🪙${crop.cost} · owned ×${state.seeds[row.crop]}${seasonNote}`, row.x + 56, row.y + 37);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ff9800';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`[${crop.key}]`, row.x + row.w - 10, row.y + 20);
    ctx.textAlign = 'left';
  });
}

function drawToolbar(ctx, state, ui) {
  const t = LAYOUT.toolbar;
  ctx.fillStyle = 'rgba(62, 39, 35, 0.92)';
  roundRect(ctx, t.x, t.y, t.w, t.h, 14);
  ctx.fill();

  toolRects().forEach((rect) => {
    const tool = TOOLS[rect.name];
    const active = state.tool === rect.name;
    ctx.fillStyle = active ? '#ffb300' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.fillStyle = active ? '#3e2723' : '#fff8e1';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(toolIcon(rect.name), rect.x + rect.w / 2, rect.y + 28);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${tool.name} [${tool.hotkey}]`, rect.x + rect.w / 2, rect.y + 50);
  });

  // Hint line for the active tool.
  ctx.fillStyle = '#d7ccc8';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const hints = {
    seed: `Planting ${CROPS[state.selectedCrop].name} — click an empty bed (or a seed row).`,
    water: 'Watering can — click a bed to water it. Wet soil grows crops.',
    harvest: 'Basket — click a READY crop to harvest it.',
    scarecrow: 'Scarecrow — click a bed to guard it from the rabbit.',
  };
  ctx.fillText(hints[state.tool], t.x + 500, t.y + 40);
  ctx.fillText('Space: end day · R: restart', t.x + 500, t.y + 64);

  // End Day button.
  const e = endDayRect();
  ctx.fillStyle = '#43a047';
  roundRect(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day →', e.x + e.w / 2, e.y + 42);
}

function toolIcon(name) {
  return { seed: '🌱', water: '🚿', harvest: '🧺', scarecrow: '🧑‍🌾' }[name] ?? '•';
}

function drawRabbit(ctx, state, time) {
  if (!state.rabbit) return;
  const idx = state.rabbit.bed;
  const col = idx % GRID_COLS;
  const row = Math.floor(idx / GRID_COLS);
  const r = bedRect(col, row);
  const hop = Math.abs(Math.sin(time / 180)) * 8;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2 - hop;
  ctx.save();
  ctx.translate(cx, cy);
  // Grey bunny mid-hop, ears up.
  ctx.fillStyle = '#b0bec5';
  ctx.beginPath();
  ctx.ellipse(-8, -26, 5, 14, -0.15, 0, Math.PI * 2);
  ctx.ellipse(8, -26, 5, 14, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#cfd8dc';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(14, -14, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#263238';
  ctx.beginPath();
  ctx.arc(18, -17, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e57373';
  ctx.beginPath();
  ctx.arc(26, -12, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Alert banner above the garden.
  ctx.fillStyle = '#e53935';
  roundRect(ctx, 420, 116, 440, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🐇 A RABBIT is nibbling! Click it to shoo it away!', 640, 139);
}

function drawCursor(ctx, state, ui, time) {
  if (!ui.mouse || ui.mouse.x == null) return;
  const { x, y } = ui.mouse;
  if (state.tool === 'water') {
    // The watering can in hand, tilted, with falling drops.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.25);
    ctx.fillStyle = '#78909c';
    roundRect(ctx, -26, -14, 44, 26, 6);
    ctx.fill();
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(-26, -20, 44, 8);
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(18, -6);
    ctx.quadraticCurveTo(40, -2, 34, 12);
    ctx.stroke();
    ctx.fillStyle = '#90a4ae';
    ctx.beginPath();
    ctx.arc(34, 14, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#4fc3f7';
    for (let i = 0; i < 4; i++) {
      const dy = ((time / 12 + i * 14) % 44);
      ctx.beginPath();
      ctx.arc(x + 30 + (i % 2) * 8, y + 22 + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.tool === 'harvest') {
    ctx.font = '28px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🧺', x - 14, y + 10);
  } else if (state.tool === 'scarecrow') {
    drawScarecrow(ctx, x, y, 1);
  } else {
    ctx.font = '26px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🌱', x - 12, y + 8);
  }
}

function drawToast(ctx, state, time) {
  if (!state.message || time > state.messageUntil) return;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const w = ctx.measureText(state.message).width + 32;
  ctx.fillStyle = 'rgba(62, 39, 35, 0.92)';
  roundRect(ctx, (CANVAS_W - w) / 2, 648, w, 34, 9);
  ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.textAlign = 'center';
  ctx.fillText(state.message, CANVAS_W / 2, 671);
}

function drawFloatText(ctx, item, time) {
  const age = time - item.at;
  const rise = age / 25;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - age / 1200);
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(item.text, item.x, item.y - rise);
  ctx.restore();
}

function drawEndOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(38, 50, 56, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 640, h = 300, x = (CANVAS_W - w) / 2, y = 220;
  ctx.fillStyle = '#fff8e1';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = state.won ? '#43a047' : '#78909c';
  ctx.lineWidth = 5;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3e2723';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(state.won ? '🎉 HARVEST COMPLETE!' : '❄️ THE FROST CAME', x + w / 2, y + 76);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(
    state.won
      ? `You harvested ${state.harvested} crops with ${daysToFrost(state.day)} days to spare!`
      : `Only ${state.harvested} of ${HARVEST_GOAL} crops harvested. The garden sleeps.`,
    x + w / 2,
    y + 126,
  );
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#6d4c41';
  ctx.fillText(`Coins earned: 🪙 ${state.coins} · Days played: ${state.day}`, x + w / 2, y + 164);
  ctx.fillStyle = '#43a047';
  roundRect(ctx, x + w / 2 - 130, y + 196, 260, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('Play again  (R)', x + w / 2, y + 232);
}
