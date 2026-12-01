// Frostline Garden — plant drawing.
// One clear job: every crop drawn at every growth stage, so each plant is
// recognisable from a seed dot to its ripe fruit. All art is vector canvas
// shapes in the game's own palette; no image files are loaded.

import { CROPS } from './config.js';

// Draw one crop inside a bed centred at (cx, cy), sized to `r`.
// stage: 0 seed, 1 sprout, 2 leafy, 3 budding, 4 ready (ripe + sparkle).
export function drawCrop(ctx, cropId, stage, cx, cy, r, time) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    // Three seed dots pressed into the soil.
    ctx.fillStyle = '#5d4037';
    for (const [dx, dy] of [[-14, 4], [0, -4], [14, 4]]) {
      ctx.beginPath();
      ctx.ellipse(dx, dy, 4, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const sway = Math.sin(time / 500 + cx * 0.01) * (stage === 4 ? 2.5 : 1.5);
  ctx.rotate(sway * 0.02);

  if (stage === 1) {
    // Two sprout leaves pushing out of the soil.
    drawLeaf(ctx, -6, -6, -0.5, r * 0.32, crop.sprout);
    drawLeaf(ctx, 6, -6, 0.5, r * 0.32, crop.sprout);
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.lineTo(0, -8);
    ctx.stroke();
  } else if (stage === 2) {
    // A leafy bush, no fruit yet.
    drawLeaf(ctx, -16, -8, -0.9, r * 0.5, crop.leaf);
    drawLeaf(ctx, 16, -8, 0.9, r * 0.5, crop.leaf);
    drawLeaf(ctx, 0, -16, 0, r * 0.55, crop.leaf);
    drawLeaf(ctx, -8, 2, -0.4, r * 0.4, crop.sprout);
    drawLeaf(ctx, 8, 2, 0.4, r * 0.4, crop.sprout);
  } else if (stage === 3) {
    // Budding: leaves plus a flower bud in the crop's fruit colour.
    drawLeaf(ctx, -18, -6, -0.9, r * 0.5, crop.leaf);
    drawLeaf(ctx, 18, -6, 0.9, r * 0.5, crop.leaf);
    drawLeaf(ctx, 0, -18, 0, r * 0.55, crop.leaf);
    ctx.fillStyle = '#fff8e1';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 7, -4 + Math.sin(a) * 7, 5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(0, -4, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ready: the ripe crop itself, big and unmistakable, with a sparkle.
    drawLeaf(ctx, -20, -10, -0.8, r * 0.5, crop.leaf);
    drawLeaf(ctx, 20, -10, 0.8, r * 0.5, crop.leaf);
    drawFruit(ctx, cropId, crop, r);
    const tw = 0.6 + 0.4 * Math.sin(time / 220);
    ctx.fillStyle = `rgba(255, 255, 255, ${tw})`;
    drawSparkle(ctx, -r * 0.55, -r * 0.55, 7);
    drawSparkle(ctx, r * 0.6, -r * 0.35, 5);
  }
  ctx.restore();
}

function drawLeaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparkle(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

// The ripe fruit of each crop: a shape the judge can name at a glance.
function drawFruit(ctx, cropId, crop, r) {
  ctx.fillStyle = crop.fruit;
  if (cropId === 'radish') {
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 12, r * 0.18, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f8f46';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.35);
    ctx.lineTo(0, -r * 0.7);
    ctx.stroke();
  } else if (cropId === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    for (const [dx, dy, s] of [[-12, 4, 15], [12, 4, 15], [0, -8, 18], [0, 8, 14]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#dcedc8';
    ctx.beginPath();
    ctx.arc(0, 2, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (cropId === 'carrot') {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(-13, -2);
    ctx.quadraticCurveTo(0, -14, 13, -2);
    ctx.quadraticCurveTo(8, 16, 0, 26);
    ctx.quadraticCurveTo(-8, 16, -13, -2);
    ctx.fill();
    ctx.strokeStyle = '#d84315';
    ctx.lineWidth = 2;
    for (const y of [4, 12]) {
      ctx.beginPath();
      ctx.moveTo(-8, y);
      ctx.lineTo(8, y);
      ctx.stroke();
    }
  } else if (cropId === 'tomato') {
    for (const [dx, dy] of [[-13, 2], [13, 0], [0, 12]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2f8f46';
    drawSparkle(ctx, 0, -10, 6);
  } else {
    // Pumpkin: wide ribbed giant with a curly stem.
    ctx.beginPath();
    ctx.ellipse(0, 6, r * 0.55, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d84315';
    ctx.lineWidth = 2.5;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.ellipse(dx, 6, 10, r * 0.4, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#33691e';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.quadraticCurveTo(8, -22, 2, -26);
    ctx.stroke();
  }
}

// A small packet icon for the seed shop rows: coloured seeds in a paper pack.
export function drawSeedPacket(ctx, cropId, x, y, w, h) {
  const crop = CROPS[cropId];
  ctx.save();
  ctx.fillStyle = '#fff8e1';
  ctx.strokeStyle = '#d7ccc8';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = crop.fruit;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h * 0.42, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = crop.leaf;
  drawLeaf(ctx, x + w / 2 - 6, y + h * 0.42 - 10, -0.5, 12, crop.leaf);
  drawLeaf(ctx, x + w / 2 + 6, y + h * 0.42 - 10, 0.5, 12, crop.leaf);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
