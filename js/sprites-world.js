// ============================================================
// CAT WORLD · sprites-world.js
// Human visitors, mice, bowls, donations, bubbles and particles.
// ============================================================
import { clamp, hashStr, rnd, pick } from './config.js';
import { mix } from './sprites-cat.js';

const R = (ctx, x, y, w, h, c) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};
function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
    const k = y / ry;
    const hw = rx * Math.sqrt(Math.max(0, 1 - k * k));
    if (hw < 0.45) continue;
    ctx.fillRect(Math.round(cx - hw), Math.round(cy + y), Math.max(1, Math.round(hw * 2)), 1);
  }
}

// ---------------- human visitor ----------------
export function drawVisitor(ctx, v, t) {
  const flip = (v.dir || 1) < 0 ? -1 : 1;
  const sx = Math.round(v.x), sy = Math.round(v.y);
  const crouch = clamp(v.crouch || 0, 0, 1);
  ctx.save();
  ctx.globalAlpha = 0.28;
  ellipse(ctx, sx, sy + 1, 10, 3.6, '#0c1415');
  ctx.restore();

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(flip, 1);

  const a = v.appearance || {};
  const skin = a.skin || '#e4b594';
  const skinDark = mix(skin, '#5a3324', 0.22);
  const hair = a.hair || '#5a3a27';
  const shirt = a.shirt || '#6f9c8e';
  const shirtDark = mix(shirt, '#101818', 0.28);
  const pants = a.pants || '#3f5263';
  const shoes = '#242a2c';
  const walk = v.moving ? Math.sin(v.walkPhase || 0) : 0;
  const bob = v.moving ? Math.abs(Math.sin(v.walkPhase || 0)) * 1.4 : Math.sin(t * 2 + (hashStr(v.id) % 10)) * 0.35;

  const legH = 10 - crouch * 5.2;
  const shoeY = -2;
  const hipY = shoeY - legH;
  const torsoH = 13;
  const shoulderY = hipY - torsoH;
  const headR = 5.2;
  const headY = shoulderY - headR - 0.6 - bob;

  // legs
  if (crouch > 0.4) {
    R(ctx, -5, -3.2, 6, 3, pants);
    R(ctx, 1, -3.2, 6, 3, pants);
    R(ctx, -7, -2.2, 4, 2.2, shoes);
    R(ctx, 5, -2.2, 4, 2.2, shoes);
  } else {
    R(ctx, -4.2 + walk * 1.6, hipY, 3.1, legH - 1.5, pants);
    R(ctx, 1.1 - walk * 1.6, hipY, 3.1, legH - 1.5, pants);
    R(ctx, -4.6 + walk * 1.6, shoeY, 3.8, 2.2, shoes);
    R(ctx, 0.8 - walk * 1.6, shoeY, 3.8, 2.2, shoes);
  }

  // back arm (swing opposite to legs)
  R(ctx, -5.2, shoulderY + 2 - walk * 0.8, 2.2, 7.5, shirtDark);
  R(ctx, -5.2, shoulderY + 9.2 - walk * 0.8, 2.2, 2.4, skinDark);

  // torso
  R(ctx, -5.5, shoulderY + 1, 11, torsoH - 1, shirt);
  R(ctx, -5.5, shoulderY, 9, 2, shirt);
  R(ctx, -1.2, shoulderY, 8.2, 3, mix(shirt, '#ffffff', 0.16));
  R(ctx, -5.5, shoulderY + torsoH - 3, 11, 3, shirtDark);
  // collar / scarf / bag strap
  const acc = a.accessory || 'none';
  if (acc === 'scarf') {
    R(ctx, -4.5, shoulderY, 9, 2.6, '#d97762');
    R(ctx, 2.4, shoulderY + 1.6, 2.4, 6.5, '#c96652');
  } else if (acc === 'bag') {
    R(ctx, -5, shoulderY + 1, 1.4, 10, '#6a4a35');
    R(ctx, -7.2, shoulderY + 7.5, 4.2, 4.6, '#8a6044');
    R(ctx, -6.4, shoulderY + 6.6, 2.6, 1.2, '#6a4a35');
  } else {
    R(ctx, -2.6, shoulderY, 5.2, 1.2, shirtDark);
  }

  // front arm: reaches toward the cat while crouching / petting
  if (crouch > 0.4 || v.state === 'pet' || v.state === 'crouch') {
    const stroke = v.state === 'pet' ? Math.sin(t * 7) * 1.2 : 0;
    R(ctx, 2.5, shoulderY + 4.5, 7.2, 2.4, shirt);
    R(ctx, 8.4, shoulderY + 4 + stroke, 3.2, 2.6, skin);
    R(ctx, 10.6, shoulderY + 3 + stroke, 1.8, 1.2, skinDark);
    R(ctx, 11.2, shoulderY + 5.2 + stroke, 1.8, 1, skinDark);
  } else {
    R(ctx, 3, shoulderY + 2 + walk * 0.8, 2.3, 7.5, shirt);
    R(ctx, 3, shoulderY + 9.2 + walk * 0.8, 2.3, 2.4, skin);
  }

  // neck + head
  R(ctx, -1.6, headY + headR - 0.8, 3.4, 2.4, skinDark);
  ellipse(ctx, 0.6, headY, headR, headR * 1.06, skin);
  ellipse(ctx, 0.2, headY + 0.8, headR * 0.86, headR * 0.82, skin);
  // cheek highlight
  ctx.save();
  ctx.globalAlpha = 0.35;
  ellipse(ctx, 2, headY - 0.8, 2.4, 2.2, mix(skin, '#ffffff', 0.4));
  ctx.restore();
  // hair
  const hs = a.hairStyle || 'short';
  R(ctx, -3.6, headY - headR - 0.6, 8.2, 2.6, hair);
  R(ctx, -4.4, headY - headR + 0.6, 2.6, 4.6, hair);
  if (hs === 'bob') { R(ctx, -4.6, headY - 1, 2.4, 5.4, hair); R(ctx, 3.6, headY - headR, 2, 3.4, hair); }
  else if (hs === 'long') { R(ctx, -5.4, headY - 1.2, 2.8, 9, hair); R(ctx, -4.2, headY + 6.8, 2.2, 2, mix(hair, '#000000', 0.2)); }
  else if (hs === 'bun') { R(ctx, -2.4, headY - headR - 3, 3.4, 3, hair); R(ctx, -1.8, headY - headR - 2.2, 2.2, 2.2, mix(hair, '#ffffff', 0.12)); }
  else if (hs === 'cap') { R(ctx, -4.4, headY - headR - 1.4, 9, 2.4, '#d97762'); R(ctx, 3.6, headY - headR + 0.2, 4.2, 1.6, '#b85f4f'); }
  // eye + mouth
  R(ctx, 1.8, headY - 0.8, 1.5, 1.8, '#242a2a');
  R(ctx, 2.2, headY - 0.8, 1, 1, '#ffffff');
  if (crouch > 0.4 || v.state === 'pet') R(ctx, 1.8, headY + 2.2, 2.6, 1, '#7a4a42');
  else R(ctx, 2, headY + 2.2, 2, 1, '#8a5a50');
  ctx.save();
  ctx.globalAlpha = 0.5;
  R(ctx, -0.6, headY + 1.2, 2, 1, '#e58f8f');
  ctx.restore();
  // glasses
  if (acc === 'glasses') {
    R(ctx, 0.2, headY - 1.4, 6.2, 1, '#2a3134');
    R(ctx, 1.2, headY - 1.2, 4, 3, 'rgba(210,235,240,0.35)');
  } else if (acc === 'hat') {
    R(ctx, -5.6, headY - headR - 1.8, 11.6, 2.2, '#c9b07a');
    R(ctx, -3.4, headY - headR - 5.2, 7.2, 4, '#d8c18e');
    R(ctx, -3.4, headY - headR - 2.6, 7.2, 1.4, '#b85f4f');
  }
  ctx.restore();
}

// ---------------- mouse ----------------
export function drawMouse(ctx, m, t) {
  if (m.state === 'hidden') {
    // tiny peeking eyes at the burrow
    const blink = ((t * 0.7 + (hashStr(m.id) % 50) / 50) % 3.2) < 0.18;
    if (!blink) {
      const px = Math.round(m.x - 2), py = Math.round(m.y - 1);
      ctx.save();
      ctx.globalAlpha = 0.8;
      R(ctx, px, py, 1.6, 1.6, '#141819');
      R(ctx, px + 3.6, py, 1.6, 1.6, '#141819');
      R(ctx, px + 0.5, py + 0.3, 0.8, 0.8, '#e9e9df');
      R(ctx, px + 4.1, py + 0.3, 0.8, 0.8, '#e9e9df');
      ctx.restore();
    }
    return;
  }
  const sx = Math.round(m.x), sy = Math.round(m.y);
  const flip = Math.cos(m.facing || 0) < 0 ? -1 : 1;
  ctx.save();
  ctx.globalAlpha = 0.25;
  ellipse(ctx, sx, sy + 1.5, 6, 2.2, '#0c1415');
  ctx.restore();
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(flip, 1);
  const wig = m.state === 'flee' ? Math.sin(t * 30) * 0.6 : Math.sin(t * 7 + (m.walkPhase || 0)) * 0.3;
  const body = '#8f9399', dark = '#6a6e75', light = '#b6bac0';
  // tail
  R(ctx, -5.4, -1.8, 2.2, 1, '#e2a3a3');
  R(ctx, -7, -2.8 + wig, 2.2, 1, '#e2a3a3');
  R(ctx, -8.6, -2 + wig * 1.4, 2, 1, '#e2a3a3');
  // body
  ellipse(ctx, 0, -2.6, 4.6, 3.1, body);
  ellipse(ctx, -0.8, -1.2, 3.6, 1.6, dark);
  ellipse(ctx, -0.6, -3.8, 2.6, 1.1, light);
  // head
  ellipse(ctx, 4.2, -3.2, 2.7, 2.5, body);
  // ears
  R(ctx, 2.4, -6, 2.4, 2.4, dark);
  R(ctx, 2.9, -5.5, 1.3, 1.3, '#e7a2a5');
  R(ctx, 4.6, -6.2, 2.2, 2.2, body);
  R(ctx, 5, -5.7, 1.2, 1.2, '#e7a2a5');
  // eye + nose
  R(ctx, 4.8, -3.8, 1.2, 1.2, '#161a1b');
  R(ctx, 5.3, -3.6, 0.6, 0.6, '#ffffff');
  R(ctx, 6.6, -2.9, 1.2, 1.2, '#f0a3a8');
  // tiny feet
  R(ctx, -0.5, -0.8, 1.6, 1, '#e2a3a3');
  R(ctx, 2.4, -0.8, 1.6, 1, '#e2a3a3');
  ctx.restore();
}

// ---------------- bowls ----------------
const FOOD_CELLS = (() => {
  const cells = [];
  for (let gy = -1; gy <= 1; gy++) {
    for (let gx = -4; gx <= 4; gx++) {
      const x = gx * 2.7 + (gy % 2 ? 1.2 : 0), y = gy * 2.2;
      if ((x * x) / (11.5 * 11.5) + (y * y) / (4.4 * 4.4) < 1) cells.push({ x, y, kind: (gx + gy * 3 + 100) % 3, r: Math.abs(gx) + Math.abs(gy) });
    }
  }
  cells.sort((a, b) => a.r - b.r);
  return cells;
})();

export function drawBowl(ctx, kind, bowl, state, t, hovered) {
  const cx = bowl.x, cy = bowl.y;
  const level = clamp(kind === 'food' ? state.resources.foodBowl : state.resources.waterBowl, 0, 100) / 100;
  ctx.save();
  ctx.globalAlpha = 0.3;
  ellipse(ctx, cx, cy + 6, 19, 7.5, '#0b1213');
  ctx.restore();
  ctx.save();
  ctx.translate(cx, cy);

  if (kind === 'food') {
    // kibble
    const count = Math.round(level * FOOD_CELLS.length);
    for (let i = 0; i < count; i++) {
      const c = FOOD_CELLS[i];
      const col = c.kind === 0 ? '#c58f54' : c.kind === 1 ? '#a06b3b' : '#dcae70';
      R(ctx, c.x - 1.4, c.y - 1.5, 2.9, 2.5, col);
      R(ctx, c.x - 1.4, c.y - 1.5, 2.9, 1, mix(col, '#ffe1b0', 0.35));
      R(ctx, c.x + 0.6, c.y - 0.2, 1, 1, mix(col, '#4a2c16', 0.45));
    }
    // bowl body
    ellipse(ctx, 0, 3.5, 16.5, 8.2, '#7f3f2e');
    ellipse(ctx, 0, 0.5, 16, 8.6, '#c96a4d');
    ellipse(ctx, 0, -0.4, 16.3, 8.2, '#dd7d5d');
    ellipse(ctx, 0, 0.2, 13.4, 6.4, '#5e3126');
    ellipse(ctx, 0.4, 0.9, 12.6, 5.6, '#3b211b');
    // top rim highlight
    R(ctx, -12, -5.6, 9, 1.2, '#f0a27f');
    R(ctx, -14.6, -2.6, 2.4, 2.6, '#f0a27f');
    // kibble again slightly layered above the inner bowl base
    for (let i = 0; i < count; i++) {
      const c = FOOD_CELLS[i];
      const col = c.kind === 0 ? '#d19b5e' : c.kind === 1 ? '#ae7844' : '#e7ba7d';
      R(ctx, c.x - 1.3, c.y - 1.7, 2.7, 2.3, col);
      R(ctx, c.x - 1.3, c.y - 1.7, 2.7, 0.9, mix(col, '#ffe7bd', 0.4));
    }
  } else {
    // water bowl
    ellipse(ctx, 0, 3.5, 17, 8.2, '#3f6577');
    ellipse(ctx, 0, 0.5, 16.4, 8.6, '#6f9db3');
    ellipse(ctx, 0, -0.4, 16.8, 8.2, '#8ec0d3');
    ellipse(ctx, 0, 0.2, 13.6, 6.4, '#2d4c5b');
    ellipse(ctx, 0.3, 1.2, 12.8, 5.7, '#1d3541');
    // water with ripples
    if (level > 0.02) {
      const wry = 1.2 + level * 3.6;
      ellipse(ctx, 0.2, 2.9 - level * 1.6, 12.4, wry, '#4f95b1');
      ellipse(ctx, -0.4, 2.3 - level * 1.6, 11.2, wry * 0.72, '#76bdd6');
      const sh = Math.sin(t * 2.6) * 2.4;
      R(ctx, -6 + sh, 1.6 - level * 1.8, 5, 1.2, '#c4ecf5');
      R(ctx, 1 - sh, 3.2 - level * 1.6, 3.4, 1, '#a6dcea');
      if (level > 0.5) R(ctx, -2.8 + sh * 0.5, -0.2, 2.4, 1, '#e6fbff');
    } else {
      // empty indicator
      ctx.save();
      ctx.globalAlpha = 0.5;
      ellipse(ctx, 0, 1.8, 10, 4, '#2a3c45');
      ctx.restore();
    }
    R(ctx, -12, -5.6, 9, 1.2, '#c5ebf5');
    R(ctx, -14.8, -2.6, 2.3, 2.6, '#c5ebf5');
  }

  if (hovered) {
    ctx.strokeStyle = '#d9ec9b';
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 2]);
    ctx.beginPath();
    ctx.ellipse(0, 1, 22, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // little floating hint icon
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.font = '10px Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(kind === 'food' ? '🍽️' : '💧', cx, cy - 14 + Math.sin(t * 2 + (kind === 'food' ? 0 : 1.7)) * 1.4);
  ctx.restore();
}

// ---------------- donations ----------------
export function drawDonation(ctx, d, t, hovered) {
  const bob = Math.sin(t * 3.1 + d.x * 0.1) * 2.2;
  const pulse = 0.5 + 0.5 * Math.sin(t * 4 + d.y * 0.07);
  const sx = Math.round(d.x), sy = Math.round(d.y + bob);
  ctx.save();
  ctx.globalAlpha = 0.25;
  ellipse(ctx, d.x, d.y + 6, 12, 4.6, '#0b1213');
  ctx.globalAlpha = 1;
  // glow ring on the ground
  ctx.strokeStyle = d.type === 'food' ? '#f3d18d' : '#d9ec9b';
  ctx.globalAlpha = 0.35 + pulse * 0.45;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(d.x, d.y + 5, 11 + pulse * 4, 5 + pulse * 1.8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.translate(sx, sy);
  if (d.type === 'food') {
    const bag = '#d9a45b', bagDark = '#a9763a', bagLight = '#f0c27e';
    R(ctx, -6, -10, 12, 13, bag);
    R(ctx, -6, -10, 3, 13, bagDark);
    R(ctx, -4, -8, 8, 2, bagLight);
    R(ctx, -5, -12, 10, 3, bagDark);
    R(ctx, -2, -13, 4, 2, '#c98f4b');
    // label + paw
    R(ctx, -3.4, -5, 7, 6, '#f6efd9');
    R(ctx, -1, -3.6, 2, 2, '#7a5232');
    R(ctx, -2.4, -1.6, 1.2, 1.4, '#7a5232');
    R(ctx, 0, -1.9, 1.6, 1.6, '#7a5232');
    R(ctx, 1.6, -1.2, 1, 1.2, '#7a5232');
  } else {
    const g1 = '#7fae6a', g2 = '#5f8f50', gLight = '#b9d99c';
    R(ctx, -8, -5, 16, 9, g1);
    R(ctx, -8, -5, 16, 1.4, gLight);
    R(ctx, -8, 2.4, 16, 1.6, g2);
    R(ctx, -8, -5, 1.6, 9, g2);
    R(ctx, 6.4, -5, 1.6, 9, g2);
    ellipse(ctx, 0, -0.6, 3.1, 3.1, g2);
    ellipse(ctx, 0, -0.6, 2.2, 2.2, gLight);
    R(ctx, -0.6, -1.6, 1.2, 3, '#4c7440');
    R(ctx, -1.6, -0.8, 3, 1.2, '#4c7440');
    R(ctx, -8, 0.4, 16, 1.4, '#f0e5b8');
  }
  // sparkle at corner
  const sp = Math.sin(t * 5 + d.x);
  if (sp > 0.3) {
    R(ctx, 7, -12, 1.4, 1.4, '#fff6c8');
    R(ctx, 6.4, -11.4, 2.6, 0.6, '#fff6c8');
    R(ctx, 6.4, -12, 0.6, 2.6, '#fff6c8');
  }
  ctx.restore();

  if (hovered) {
    ctx.strokeStyle = '#f3d18d';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.ellipse(d.x, d.y + 5, 16, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // bounce arrow
  ctx.save();
  ctx.globalAlpha = 0.7 + pulse * 0.3;
  R(ctx, d.x - 3, d.y - 25 - pulse * 2, 2, 3, '#fff3c4');
  R(ctx, d.x + 1, d.y - 25 - pulse * 2, 2, 3, '#fff3c4');
  R(ctx, d.x - 2, d.y - 23 - pulse * 2, 4, 2, '#fff3c4');
  R(ctx, d.x - 1, d.y - 22 - pulse * 2, 2, 1, '#fff3c4');
  ctx.restore();
}

// ---------------- shared nursery box ----------------
export function drawNurseryBoxBack(ctx, box, state, t) {
  const x = Math.round(box.x), y = Math.round(box.y);
  const w = box.w, h = box.h;
  const left = x - w / 2, top = y - h / 2;
  ctx.save();
  ctx.globalAlpha = 0.28;
  ellipse(ctx, x, y + h / 2 + 1, w / 2 + 5, 7, '#0b1213');
  ctx.restore();
  // cardboard outer walls
  R(ctx, left - 2, top + 3, w + 4, h - 4, '#7f5837');
  R(ctx, left - 1, top + 1, w + 2, h - 5, '#bd8a55');
  R(ctx, left, top + 2, w, h - 9, '#d0a06a');
  // open top rim and soft bedding inside
  R(ctx, left + 3, top + 4, w - 6, h - 13, '#3b2a20');
  R(ctx, left + 4, top + 5, w - 8, h - 15, '#51392a');
  R(ctx, left + 8, top + h - 15, w - 16, 6, '#dccaa6');
  R(ctx, left + 10, top + h - 16, w - 20, 2, '#f0e2c4');
  R(ctx, left + 16, top + h - 15, 8, 1, '#c7b18a');
  // folded side flaps
  R(ctx, left - 5, top + 2, 8, 5, '#d9aa72');
  R(ctx, left - 5, top + 2, 8, 1, '#efc690');
  R(ctx, left + w - 3, top + 2, 8, 5, '#c99961');
  R(ctx, left + w - 3, top + 2, 8, 1, '#e4ba83');
  // hand-drawn paw/heart mark on the back inner wall
  R(ctx, left + 10, top + 7, 5, 2, '#e8d6ae');
  R(ctx, left + 12, top + 5, 1, 3, '#e8d6ae');
  R(ctx, left + 11, top + 9, 3, 1, '#e8d6ae');
}

export function drawNurseryBoxFront(ctx, box, state, t) {
  const x = Math.round(box.x), y = Math.round(box.y);
  const w = box.w, h = box.h;
  const left = x - w / 2, top = y - h / 2;
  const lipTop = top + h - 11;
  // front wall hides the lower part of kittens nestled inside
  R(ctx, left - 4, lipTop, w + 8, 12, '#bd8c57');
  R(ctx, left - 4, lipTop, w + 8, 2, '#dab07a');
  R(ctx, left - 4, lipTop + 10, w + 8, 2, '#8c633b');
  R(ctx, left + w + 1, lipTop, 3, 12, '#9a6d41');
  // corrugation + little label + tape
  for (let i = 0; i < 7; i++) R(ctx, left + 2 + i * 8, lipTop + 3, 3, 1, 'rgba(100,66,34,0.42)');
  R(ctx, x - 9, lipTop + 4, 18, 5, '#efe2bd');
  R(ctx, x - 6, lipTop + 6, 5, 1, '#8a6044');
  R(ctx, x + 1, lipTop + 5, 5, 3, '#d58d68');
  R(ctx, x + 2, lipTop + 6, 3, 1, '#f6ead0');
}

// ---------------- bubbles & labels ----------------
export function drawBubble(ctx, x, y, text, tone = 'cream') {
  ctx.save();
  ctx.font = '800 8px Nunito, system-ui, sans-serif';
  const tw = Math.max(12, ctx.measureText(text).width + 8);
  const h = 14;
  let bx = Math.round(clamp(x - tw / 2, 3, 640 - tw - 3));
  let by = Math.round(clamp(y - h, 3, 400 - h - 6));
  const bg = tone === 'dark' ? '#162426' : '#f6f0db';
  const fg = tone === 'dark' ? '#f2f2df' : '#26322d';
  const edge = tone === 'dark' ? '#e3e7c7' : '#1d2825';
  R(ctx, bx - 1, by, tw + 2, h, edge);
  R(ctx, bx, by - 1, tw, h + 2, edge);
  R(ctx, bx, by, tw, h, bg);
  // tail
  const tx = Math.round(clamp(x - bx, 6, tw - 6));
  R(ctx, bx + tx - 2, by + h, 4, 2, edge);
  R(ctx, bx + tx - 1, by + h + 2, 2, 2, edge);
  R(ctx, bx + tx - 1, by + h, 2, 2, bg);
  if (tone === 'dark') {
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + tw / 2, by + h / 2 + 0.5);
  } else {
    ctx.fillStyle = '#d05d5d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (text === '♥' || text === '!') { ctx.fillStyle = '#d05d5d'; }
    ctx.fillText(text, bx + tw / 2, by + h / 2 + 0.5);
  }
  ctx.restore();
}

export function drawNameTag(ctx, x, y, text, sub = '', selected = false) {
  ctx.save();
  ctx.font = '800 8px Nunito, system-ui, sans-serif';
  const tw = Math.max(ctx.measureText(text).width, sub ? 7 : 0) + 10;
  const w = Math.round(tw) + (sub ? ctx.measureText(sub).width + 10 : 0);
  const h = 14;
  const bx = Math.round(clamp(x - w / 2, 3, 640 - w - 3));
  let by = Math.round(y - h - 8);
  if (by < 3) by = 3;
  if (selected) {
    R(ctx, bx - 1, by - 1, w + 2, h + 2, '#d9ec9b');
    R(ctx, bx, by, w, h, '#22322d');
    ctx.fillStyle = '#e9f4c9';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 5, by + h / 2 + 0.5);
    if (sub) {
      ctx.fillStyle = '#a9c77b';
      ctx.font = '600 7px "DM Mono", monospace';
      ctx.fillText(sub, bx + ctx.measureText(text).width + 12, by + h / 2 + 0.5);
    }
  } else {
    ctx.globalAlpha = 0.92;
    R(ctx, bx - 1, by, w + 2, h, '#14201f');
    R(ctx, bx, by, w, h - 1, '#1d2d2d');
    ctx.fillStyle = '#e4ecd6';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 5, by + h / 2 + 0.2);
  }
  ctx.restore();
}

// ---------------- particles ----------------
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
function drawPixelHeart(ctx, x, y, cell, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  const ox = Math.round(x - (7 * cell) / 2), oy = Math.round(y - (6 * cell) / 2);
  for (let r = 0; r < HEART.length; r++) {
    for (let c = 0; c < HEART[r].length; c++) {
      if (HEART[r][c] === 'X') ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
    }
  }
  ctx.restore();
}

export function drawParticle(ctx, p, t) {
  const a = clamp(p.life / p.maxLife, 0, 1);
  if (p.type === 'heart') {
    const cell = p.size >= 1.7 ? 2 : p.size >= 1.1 ? 2 : 1;
    const fade = clamp(a * 2.2, 0, 1);
    drawPixelHeart(ctx, p.x, p.y, cell, p.color, fade);
    ctx.save();
    ctx.globalAlpha = fade * 0.7;
    R(ctx, p.x - cell * 1.5, p.y - cell * 1.6, cell, cell, '#fff3f5');
    ctx.restore();
  } else if (p.type === 'sparkle') {
    const s = Math.max(1, Math.round(p.size * 1.5));
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    const x = Math.round(p.x), y = Math.round(p.y);
    ctx.fillRect(x - s * 2, y - s / 2, s * 4 + 1, s);
    ctx.fillRect(x - s / 2, y - s * 2, s, s * 4 + 1);
    ctx.globalAlpha = a * 0.6;
    ctx.fillRect(x - s, y - s, s * 2 + 1, s * 2 + 1);
    ctx.restore();
  } else if (p.type === 'dot') {
    ctx.save();
    ctx.globalAlpha = clamp(a * 1.6, 0, 1);
    const s = Math.max(1, Math.round(p.size));
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(p.x), Math.round(p.y), s, s);
    ctx.restore();
  } else if (p.type === 'zzz') {
    ctx.save();
    ctx.globalAlpha = clamp(a * 1.3, 0, 1) * 0.9;
    ctx.fillStyle = p.color;
    ctx.font = `800 ${Math.round(8 + (1 - a) * 5)}px Nunito, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(p.text === 'z' ? 'z' : p.text, p.x, p.y);
    ctx.restore();
  } else if (p.type === 'float') {
    ctx.save();
    ctx.globalAlpha = clamp(a * 1.7, 0, 1);
    ctx.font = '800 9px Nunito, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = 'rgba(13,21,21,0.85)';
    ctx.strokeText(p.text, p.x, p.y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }
}
