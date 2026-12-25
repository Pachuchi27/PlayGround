// ============================================================
// CAT WORLD · sprites-cat.js
// Pixel-art procedural cat sprites: oval body, integrated head,
// independent animated tail & ears, moods, coats and genetics.
// ============================================================
import { BREEDS, clamp, hashStr, growthStageOf } from './config.js';

const _flip = new WeakMap();

const R = (ctx, x, y, w, h, c) => {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

function hexToRgb(hex) {
  let h = (hex || '#888888').replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const [r1, g1, b1] = hexToRgb(a), [r2, g2, b2] = hexToRgb(b);
  const c = v => Math.round(v).toString(16).padStart(2, '0');
  return '#' + c(r1 + (r2 - r1) * t) + c(g1 + (g2 - g1) * t) + c(b1 + (b2 - b1) * t);
}

function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
    const k = y / ry;
    const hw = rx * Math.sqrt(Math.max(0, 1 - k * k));
    if (hw < 0.45) continue;
    ctx.fillRect(Math.round(cx - hw), Math.round(cy + y), Math.max(1, Math.round(hw * 2)), 1);
  }
}

export function catScale(cat) {
  const breedSize = BREEDS[cat.breed]?.size || 1;
  const stage = growthStageOf(cat);
  const age = cat.ageDays || 0;
  // Four readable growth stages: tiny day-1 newborn, wobbly day-2 kitten,
  // day-3 kitten proportions, then full adult size from day 4 onward.
  let ageScale = 1;
  if (stage === 'newborn') ageScale = 0.40 + clamp(age, 0, 1) * 0.06;
  else if (stage === 'following') ageScale = 0.54 + clamp(age - 1, 0, 1) * 0.08;
  else if (stage === 'independent') ageScale = 0.70 + clamp(age - 2, 0, 1) * 0.10;
  return ageScale * (0.84 + breedSize * 0.42);
}

export function catTopOffset(cat) {
  const s = catScale(cat);
  if (cat.action === 'sleep') return 20 * s;
  return 31 * s;
}

function catColors(cat) {
  const ph = cat.phenotype, pal = ph.palette, sp = cat.special || ph.special;
  const c = {
    body: pal.base, dark: pal.baseDark, light: pal.baseLight, stripe: pal.stripe,
    belly: pal.baseLight, muzzle: pal.baseLight, ear: pal.base, earInner: pal.innerEar,
    ear2: null, tail: pal.base, tailRing: pal.baseLight, pattern: ph.pattern,
    pal, ph, sp, eye1: pal.eye1, eye2: pal.eye2, nose: pal.nose,
    white: pal.white, whiteShade: pal.whiteShade,
    orange: pal.orange, orangeDark: pal.orangeDark, orangeLight: pal.orangeLight,
    hairless: ph.furLength === 'hairless', fluffy: ph.furLength === 'long',
    point: pal.point, pointDark: pal.pointDark, pointBody: pal.pointBody,
  };
  if (sp === 'bbpelusa') {
    c.body = pal.white; c.dark = pal.whiteShade; c.light = '#fffdf5'; c.stripe = '#d7d4c8';
    c.belly = '#fffdf5'; c.muzzle = '#fffdf5';
    c.ear = pal.orange; c.earInner = '#f5b57b';
    c.tail = pal.orange; c.tailRing = pal.white; c.pattern = 'bbpelusa';
  } else if (ph.pattern === 'colorpoint') {
    c.body = pal.pointBody;
    c.dark = mix(pal.pointBody, pal.point, 0.34);
    c.light = mix(pal.pointBody, '#ffffff', 0.5);
    c.stripe = pal.point;
    c.belly = mix(pal.pointBody, '#ffffff', 0.3);
    c.muzzle = pal.point; c.ear = pal.point; c.earInner = mix(pal.point, '#d99a94', 0.45);
    c.tail = pal.point; c.tailRing = pal.pointDark; c.pattern = 'colorpoint';
  } else if (ph.pattern === 'van') {
    c.body = pal.white; c.dark = pal.whiteShade; c.light = '#fffdf5';
    c.belly = '#fffdf5'; c.muzzle = '#fffdf5'; c.ear = pal.base;
    c.ear2 = pal.base === pal.orange ? '#f0a561' : pal.orange;
    c.tail = pal.base; c.tailRing = pal.orange; c.patch = pal.base; c.pattern = 'van';
  } else if (ph.pattern === 'calico') {
    c.body = pal.white; c.dark = pal.whiteShade; c.light = '#fffdf5';
    c.belly = '#fffdf5'; c.muzzle = '#fffdf5'; c.ear = pal.base; c.ear2 = pal.orange;
    c.tail = pal.orange; c.tailRing = pal.base; c.patch = pal.base; c.patch2 = pal.orange;
    c.pattern = 'calico';
  } else if (ph.pattern === 'tortoiseshell') {
    c.patch = pal.orange; c.patch2 = pal.orangeDark; c.belly = mix(pal.base, pal.orangeLight, 0.35);
    c.muzzle = mix(pal.base, pal.orangeLight, 0.45); c.tailRing = pal.orange;
    c.pattern = 'tortoiseshell';
  } else if (ph.pattern === 'tuxedo' || ph.pattern === 'bicolor') {
    c.belly = pal.white; c.muzzle = pal.white; c.chest = pal.white;
    c.tailRing = ph.pattern === 'tuxedo' ? pal.whiteShade : pal.baseLight;
  } else if (ph.pattern === 'tabby') {
    c.belly = mix(pal.base, pal.white, 0.4); c.muzzle = mix(pal.base, pal.white, 0.5);
    c.tailRing = pal.stripe; c.light = mix(pal.base, pal.white, 0.22);
  } else if (ph.pattern === 'spotted') {
    c.belly = mix(pal.base, pal.white, 0.35); c.muzzle = mix(pal.base, pal.white, 0.45);
    c.tailRing = pal.stripe;
  }
  if (c.hairless) {
    c.body = mix(pal.base, '#e6a58e', 0.4);
    c.dark = mix(pal.baseDark, '#9c6658', 0.3);
    c.light = mix(pal.baseLight, '#f6c3ad', 0.5);
    c.belly = mix(pal.base, '#efb19a', 0.55);
    c.muzzle = mix(pal.baseLight, '#f6c3ad', 0.55);
    c.ear = mix(pal.base, '#e6a58e', 0.35);
    c.earInner = mix(pal.innerEar, '#f4b39f', 0.4);
    c.tailRing = mix(c.dark, '#b98070', 0.4);
  }
  return c;
}

function drawTail(ctx, cat, col, t, p) {
  const { rx, ry, bodyCY, phase, sleeping, mood, crouch } = p;
  const shape = col.ph.tailShape || 'long';
  let segs, segLen, thick;
  if (shape === 'short') { segs = 3; segLen = 2.7; thick = 4.6; }
  else if (shape === 'curl') { segs = 6; segLen = 2.5; thick = 3.1; }
  else if (shape === 'plume') { segs = 7; segLen = 2.9; thick = 5.6; }
  else { segs = 6; segLen = 2.9; thick = 3.1; }

  let base = -2.42, bend = 0.1, sway = 0.24, speed = 3.2;
  const chasing = cat.action === 'play_chase' || cat.action === 'flee';
  if (sleeping) { base = -3.02; bend = 0.52; sway = 0.04; speed = 1; segs = Math.max(3, segs - 1); }
  else if (mood === 'angry') { base = -2.28; bend = -0.04; sway = 0.6; speed = 9; }
  else if (mood === 'playful' || chasing) { base = -1.98; bend = 0.04; sway = 0.4; speed = chasing ? 8 : 5.4; }
  else if (mood === 'hunting') { base = -3.04; bend = 0.03; sway = 0.14; speed = 7.5; }
  else if (mood === 'surprised') { base = -2.02; bend = 0.0; sway = 0.08; speed = 9; }
  else if (mood === 'sleepy') { base = -2.86; bend = 0.3; sway = 0.1; speed = 1.4; }
  else if (mood === 'lonely' || mood === 'hungry' || mood === 'thirsty') { base = -2.96; bend = 0.32; sway = 0.08; speed = 1.4; }
  else if (mood === 'affectionate') { base = -2.14; bend = 0.08; sway = 0.32; speed = 3.4; }
  if (shape === 'curl' && !sleeping) bend += 0.56;
  if (shape === 'short') { base += 0.16; bend += 0.06; }
  const boost = (cat.anim.tailBoost || 0) * 0.14;
  const scaleDown = p.scale;
  thick *= scaleDown;
  segLen *= scaleDown;

  const rootX = -rx * 0.76;
  const rootY = bodyCY - ry * 0.28 + (sleeping ? ry * 0.42 : 0) + crouch * 0.8;
  let x = rootX, y = rootY;
  const pts = [{ x, y }];
  for (let i = 1; i <= segs; i++) {
    const ang = base + bend * i + Math.sin(t * (speed + boost * 8) + phase - i * 0.62) * (sway + boost) * ((i + 1) / segs);
    x += Math.cos(ang) * segLen;
    y += Math.sin(ang) * segLen;
    pts.push({ x, y });
  }
  for (let i = 1; i <= segs; i++) {
    const a = pts[i - 1], b = pts[i];
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    let color = col.tail;
    if (col.pattern === 'bbpelusa') color = i % 2 === 1 ? col.tail : col.tailRing;
    else if (col.pattern === 'colorpoint') color = i >= segs - 1 ? col.tailRing : col.tail;
    else if (col.pattern === 'tabby' || col.pattern === 'spotted') color = i % 3 === 0 ? col.tailRing : col.tail;
    else if (col.pattern === 'calico') color = i % 2 === 0 ? col.orange : col.ear;
    else if (col.pattern === 'tortoiseshell') color = i % 3 === 0 ? col.tailRing : col.tail;
    else if (col.pattern === 'van') color = i % 3 === 0 ? col.tailRing : col.tail;
    else if (shape === 'plume' && i % 2 === 1) color = col.light;
    const size = thick + (i === segs ? 0.6 : 0) + (shape === 'plume' && i > 1 ? 0.6 : 0);
    R(ctx, mx - size / 2, my - size / 2, size, size, color);
    R(ctx, b.x - size / 2, b.y - size / 2, size, size, color);
  }
}

function drawEar(ctx, ex, ey, side, col, h, w, shape, colorOuter, colorInner) {
  if (shape === 'fold') {
    R(ctx, ex - w / 2, ey - 3, w, 3, colorOuter);
    R(ctx, ex - w / 2 + 1, ey - 4, w - 2, 2, colorOuter);
    R(ctx, ex - w / 2 + (side > 0 ? 0 : 1), ey - 2, w - 2, 2, col.dark);
    R(ctx, ex - 1, ey - 2, 2, 2, colorInner);
    return;
  }
  if (shape === 'round') {
    const hh = Math.max(3, h * 0.72);
    R(ctx, ex - w / 2, ey - hh, w, hh, colorOuter);
    R(ctx, ex - w / 2 + 1, ey - hh - 1, w - 2, 1, colorOuter);
    R(ctx, ex - w / 2 + 1, ey - hh + 1, w - 2, 2, colorInner);
    return;
  }
  const tall = shape === 'tuft' ? h + 2 : h;
  for (let i = 0; i < tall; i++) {
    const k = 1 - i / tall;
    const ww = Math.max(2, Math.round(w * (0.35 + k * 0.65)));
    R(ctx, ex - ww / 2, ey - i, ww, 1, colorOuter);
  }
  if (shape === 'tuft') {
    R(ctx, ex - 1, ey - tall - 1, 2, 2, col.fluffy ? col.light : col.light);
    R(ctx, ex - 1, ey - tall, 1, 1, col.dark);
  }
  const innerH = Math.max(2, Math.round(tall * 0.42));
  R(ctx, ex - 1, ey - innerH, 2, innerH, colorInner);
}

function drawEyes(ctx, cat, col, p, cx, cy) {
  const { headR, sleeping, mood, scale } = p;
  const hr = headR;
  const farX = cx + hr * 0.02, nearX = cx + hr * 0.64, ey = cy - hr * 0.06;
  let mode = 'open';
  const seed = (hashStr(cat.id) % 997) / 997;
  const blinking = !sleeping && ((p.t * 0.55 + seed * 4.2) % 3.9) < 0.12;
  const stage = growthStageOf(cat);
  if (sleeping || stage === 'newborn') mode = 'closed';
  else if (cat.action === 'groom' || cat.action === 'nursing') mode = 'happy';
  else if (mood === 'affectionate' && (cat.anim.purr > 0 || cat.action === 'pet' || cat.action === 'social' || cat.action === 'adopt_follow' || cat.action === 'mating')) mode = 'happy';
  else if (mood === 'surprised' || cat.anim.shock > 0.05) mode = 'wide';
  else if (mood === 'hunting' || (p.crouch > 0.45 && cat.action !== 'sleep')) mode = 'focus';
  else if (blinking) mode = 'closed';
  else if (cat.anim.purr > 1.2 && (mood === 'content' || mood === 'calm' || mood === 'playful')) mode = 'happy';

  const dark = '#252322';
  const drawEye = (x, color, isNear) => {
    const w = scale > 1.04 ? 3 : 2;
    if (mode === 'closed') {
      R(ctx, x - 0.5, ey + 1, w + 1, 1, dark);
      return;
    }
    if (mode === 'happy') {
      R(ctx, x - 0.5, ey + 1, w + 1, 1, dark);
      R(ctx, x - 0.5, ey, 1, 1, dark);
      R(ctx, x + w - 0.5, ey, 1, 1, dark);
      return;
    }
    if (mode === 'wide') {
      R(ctx, x - 1, ey - 1, w + 1, 4, color);
      R(ctx, x, ey, 1, 2, dark);
      R(ctx, x, ey, 1, 1, '#ffffff');
      return;
    }
    if (mode === 'focus') {
      R(ctx, x - 0.5, ey, w + 1, 2, color);
      R(ctx, x + (isNear ? 0.5 : 0.5), ey, 1, 2, dark);
      R(ctx, x - 0.5, ey - 1, w + 1, 1, mix(col.body, '#000000', 0.25));
      return;
    }
    R(ctx, x, ey, w, 3, color);
    R(ctx, x + (isNear ? 1 : 0.5), ey, 1, 3, dark);
    R(ctx, x + (isNear ? 0.5 : 0), ey, 1, 1, '#ffffff');
  };
  drawEye(farX, col.eye2 || col.eye1, false);
  drawEye(nearX, col.eye1, true);
}

export function drawCat(ctx, cat, t, opts = {}) {
  const ph = cat.phenotype;
  if (!ph) return;
  const col = catColors(cat);
  const scale = catScale(cat);
  const stage = growthStageOf(cat);
  const phase = cat.anim.bobPhase || 0;
  const mood = cat.mood || 'calm';
  const sleeping = cat.action === 'sleep';
  const crouch = clamp(cat.anim.crouch || 0, 0, 1.3);
  const dip = clamp(cat.anim.headDip || 0, 0, 1.2);
  const jumpY = cat.anim.jumpY || 0;

  // facing flip with hysteresis so the cat doesn't flicker near vertical
  const cos = Math.cos(cat.facing || 0);
  let flip = _flip.get(cat) || 1;
  if (cos > 0.18) flip = 1; else if (cos < -0.18) flip = -1;
  _flip.set(cat, flip);

  const sx = Math.round(cat.x), sy = Math.round(cat.y);

  // soft ground shadow
  ctx.save();
  ctx.globalAlpha = sleeping ? 0.32 : 0.26;
  ellipse(ctx, sx, sy + 1, (12 - crouch * 2 + (sleeping ? 2 : 0)) * scale, 4.2 * scale, '#0c1415');
  ctx.restore();

  ctx.save();
  let jitter = 0;
  if (cat.anim.purr > 0 && !cat.moving && !sleeping) jitter = Math.sin(t * 44 + phase) * 0.55;
  ctx.translate(sx + jitter, sy - jumpY);
  ctx.scale(flip, 1);

  const chase = cat.action === 'play_chase' || cat.action === 'flee' || cat.action === 'hunt_pounce';
  const bounce = cat.moving ? Math.abs(Math.sin(cat.walkPhase * 2)) * (chase ? 2.8 : 1.9) * scale : 0;
  const breathe = Math.sin(t * (sleeping ? 2 : 3.1) + phase) * (sleeping ? 0.45 : 0.3) * scale;
  const preg = cat.pregnancy ? clamp(cat.pregnancy.progress || 0, 0, 1) : 0;
  const rx0 = (12.6 - crouch * 1.1 + (sleeping ? 1.2 : 0)) * scale * (1 + breathe * 0.012);
  const ry0 = (8.3 - crouch * 1.15 - (sleeping ? 1.4 : 0)) * scale * (1 + breathe * 0.02);
  // Pregnant mothers show a belly that grows gradually over the day.
  const rx = rx0 * (1 + preg * 0.14);
  const ry = ry0 * (1 + preg * 0.34);
  const bodyCY = -ry - 2.6 + crouch * 2.4 + (sleeping ? 1.6 : 0) - bounce * 0.35;

  const kittenHead = stage === 'newborn' ? 2.2 : stage === 'following' ? 1.8 : stage === 'independent' ? 1.2 : 0;
  const headR = (7.2 + kittenHead) * scale;
  let headX = rx * 0.58 + headR * 0.24;
  let headY = bodyCY - ry * 0.58 - headR * 0.38 - bounce * 0.4;
  // head bob & head movements
  headY += Math.sin(t * 1.7 + phase) * 0.45 * scale;
  headX += Math.sin(t * 0.85 + phase * 2) * 0.4 * scale;
  if (mood === 'hunting') { headX += 1.2; headY += 1.4; }
  if (sleeping) { headX += 2.2; headY += ry * 0.72; }
  if (mood === 'surprised') { headY -= 0.8; }
  if (cat.action === 'social' && (cat.socialKind === 'nuzzle' || cat.socialKind === 'purr')) {
    headY += Math.sin(t * 7 + phase) * 0.8;
  }
  // head lowering for eating / drinking / grooming / petting
  headX += dip * 3.1 * scale;
  headY += dip * 8.6 * scale;
  if (cat.action === 'groom') { headX -= 2.2 * scale; headY += 1.2 * scale; }
  if (sleeping) headY = Math.min(headY, bodyCY + 1.5);

  const p = { rx, ry, bodyCY, headR, phase, t, scale, sleeping, mood, crouch };

  // tail behind everything
  drawTail(ctx, cat, col, t, p);

  // fluffy aura behind body for long-haired cats
  if (col.fluffy && !col.hairless) {
    R(ctx, -rx - 2.5 * scale, bodyCY - 1, 4 * scale, 6 * scale, col.body);
    R(ctx, -rx - 1 * scale, bodyCY + ry * 0.45, rx * 1.6, 3.2 * scale, col.body);
    R(ctx, -rx - 2 * scale, bodyCY + 1.5 * scale, 3.5 * scale, 4 * scale, col.light);
  }
  if (col.pattern === 'calico' || col.pattern === 'calico') {
    // tiny extra fluff is unnecessary, patterns are painted below
  }

  // ---- body ----
  ellipse(ctx, 0, bodyCY, rx, ry, col.body);
  // body patterns inside the silhouette
  if (col.pattern === 'tabby') {
    const xs = [-0.58, -0.2, 0.18, 0.5];
    for (const fx of xs) {
      const bx = rx * fx;
      const ky = bodyCY - ry * 0.92 * Math.sqrt(Math.max(0, 1 - (bx / rx) * (bx / rx)));
      const hgt = fy => bodyCY + ry * fy;
      R(ctx, bx, ky + 1, 2.3 * scale, Math.max(2, hgt(-0.15) - ky - 1), col.stripe);
    }
    R(ctx, -rx * 0.62, bodyCY + ry * 0.18, rx * 0.5, 1.4, col.stripe);
    R(ctx, rx * 0.02, bodyCY + ry * 0.3, rx * 0.42, 1.4, col.stripe);
  } else if (col.pattern === 'spotted') {
    const spots = [[-0.55, -0.35], [-0.18, -0.5], [0.22, -0.3], [-0.38, 0.12], [0.06, 0.06], [0.46, 0.02], [-0.08, 0.45]];
    for (const [fx, fy] of spots) {
      const s = (fx < 0 ? 2.4 : 2.1) * scale;
      R(ctx, rx * fx, bodyCY + ry * fy, s, s, col.stripe);
      R(ctx, rx * fx + 0.6, bodyCY + ry * fy + 0.6, s - 1.2, s - 1.2, col.dark);
    }
  } else if (col.pattern === 'calico') {
    ellipse(ctx, -rx * 0.38, bodyCY - ry * 0.2, rx * 0.42, ry * 0.62, col.patch2);
    ellipse(ctx, rx * 0.18, bodyCY + ry * 0.08, rx * 0.36, ry * 0.48, col.patch);
  } else if (col.pattern === 'tortoiseshell') {
    ellipse(ctx, -rx * 0.35, bodyCY - ry * 0.18, rx * 0.4, ry * 0.55, col.patch);
    ellipse(ctx, rx * 0.35, bodyCY + ry * 0.1, rx * 0.3, ry * 0.42, col.patch2);
  } else if (col.pattern === 'van') {
    ellipse(ctx, -rx * 0.62, bodyCY - ry * 0.25, rx * 0.32, ry * 0.5, col.patch);
    ellipse(ctx, -rx * 0.46, bodyCY + ry * 0.28, rx * 0.22, ry * 0.34, col.orange);
  }
  // belly / chest marking
  if (['tuxedo', 'bicolor', 'van', 'calico', 'bbpelusa'].includes(col.pattern)) {
    ellipse(ctx, rx * 0.38, bodyCY + ry * 0.28, rx * 0.48, ry * 0.6, col.belly);
  } else if (col.pattern === 'colorpoint') {
    ellipse(ctx, rx * 0.5, bodyCY + ry * 0.35, rx * 0.28, ry * 0.4, col.belly);
  } else {
    ellipse(ctx, rx * 0.32, bodyCY + ry * 0.42, rx * 0.55, ry * 0.38, col.belly);
  }
  if (preg > 0.08) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ellipse(ctx, rx * 0.22, bodyCY + ry * 0.32, rx * (0.30 + preg * 0.24), ry * (0.32 + preg * 0.22), col.belly);
    ctx.restore();
  }
  // shading: underside + top highlight
  ctx.save();
  ctx.globalAlpha = 0.55;
  ellipse(ctx, 0.5, bodyCY + ry * 0.7, rx * 0.88, ry * 0.34, col.dark);
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.5;
  ellipse(ctx, -rx * 0.14, bodyCY - ry * 0.52, rx * 0.55, ry * 0.26, col.light);
  ctx.restore();
  if (col.hairless) {
    R(ctx, -rx * 0.6, bodyCY - 1.5 * scale, rx * 1.15, 1, col.dark);
    R(ctx, -rx * 0.45, bodyCY + 2 * scale, rx * 0.95, 1, col.dark);
    R(ctx, -rx * 0.2, bodyCY + 4 * scale, rx * 0.7, 1, mix(col.dark, '#ffffff', 0.2));
  }
  if (col.pattern === 'calico' || col.pattern === 'tortoiseshell') {
    R(ctx, -rx * 0.42, bodyCY - ry * 0.3, 2.4 * scale, 1.2, col.dark);
  }

  // ---- ears (behind head top) ----
  const headTopX = headX, headTopY = headY - headR * 0.62;
  const earShape = col.ph.earShape || 'pointy';
  const earH = (earShape === 'fold' ? 3.2 : earShape === 'round' ? 5.4 : 6.4) * scale;
  const earW = (earShape === 'round' ? 5.6 : 5.2) * scale;
  let earPose = 1;
  if (mood === 'angry' || mood === 'surprised') earPose = 0.62;
  else if (sleeping) earPose = 0.8;
  else if (mood === 'hunting' || mood === 'playful' || mood === 'affectionate') earPose = 1.08;
  const tw = (cat.anim.earTwitch || 0) > 0 ? (cat.anim.earSide || 1) : 0;
  const earCosBack = col.ear2 && col.pattern === 'calico' ? col.ear2 : col.ear;
  const earCosFront = col.ear;
  const backEarX = headTopX - headR * 0.42;
  const frontEarX = headTopX + headR * 0.36;
  drawEar(ctx, backEarX + (tw < 0 ? -1 : 0), headTopY + 1 + (tw < 0 ? 1.4 : 0), -1, col, earH * earPose, earW, earShape,
    mix(earCosBack, '#000000', 0.1), col.earInner);
  drawEar(ctx, frontEarX + (tw > 0 ? 1 : 0) - (mood === 'angry' || mood === 'surprised' ? 1.2 : 0), headTopY + 1.5 + (tw > 0 ? 1.4 : 0), 1, col, earH * earPose, earW, earShape,
    earCosFront, col.earInner);

  // ---- head (integrated, overlapping front of body) ----
  ellipse(ctx, headX, headY, headR, headR * 0.94, col.body);
  // head coat markings
  if (col.pattern === 'calico') {
    ellipse(ctx, headX - headR * 0.3, headY - headR * 0.42, headR * 0.56, headR * 0.44, col.patch2);
    ellipse(ctx, headX + headR * 0.24, headY - headR * 0.5, headR * 0.42, headR * 0.32, col.patch);
    ellipse(ctx, headX + headR * 0.38, headY + headR * 0.36, headR * 0.62, headR * 0.5, col.muzzle);
  } else if (col.pattern === 'van') {
    ellipse(ctx, headX - headR * 0.28, headY - headR * 0.46, headR * 0.58, headR * 0.42, col.patch);
    ellipse(ctx, headX + headR * 0.4, headY + headR * 0.36, headR * 0.6, headR * 0.48, col.muzzle);
  } else if (col.pattern === 'colorpoint') {
    ellipse(ctx, headX + headR * 0.28, headY + headR * 0.26, headR * 0.76, headR * 0.58, col.muzzle);
    ellipse(ctx, headX - headR * 0.3, headY - headR * 0.42, headR * 0.34, headR * 0.32, col.light);
  } else if (col.pattern === 'tuxedo' || col.pattern === 'bicolor') {
    ellipse(ctx, headX + headR * 0.34, headY + headR * 0.34, headR * 0.62, headR * 0.52, col.muzzle);
    if (col.pattern === 'bicolor') R(ctx, headX + headR * 0.02, headY - headR * 0.72, 2, headR * 0.75, col.muzzle);
  } else if (col.pattern === 'bbpelusa' || col.pattern === 'tabby' || col.pattern === 'spotted' || col.pattern === 'solid' || col.pattern === 'tortoiseshell') {
    ellipse(ctx, headX + headR * 0.38, headY + headR * 0.35, headR * 0.55, headR * 0.44, col.muzzle);
    if (col.pattern === 'tabby') {
      R(ctx, headX - headR * 0.16, headY - headR * 0.8, 1.2, headR * 0.45, col.stripe);
      R(ctx, headX + headR * 0.04, headY - headR * 0.86, 1.2, headR * 0.5, col.stripe);
      R(ctx, headX + headR * 0.24, headY - headR * 0.8, 1.2, headR * 0.4, col.stripe);
    }
    if (col.pattern === 'tortoiseshell') {
      ellipse(ctx, headX + headR * 0.1, headY - headR * 0.42, headR * 0.42, headR * 0.34, col.patch);
    }
    if (col.pattern === 'spotted') {
      R(ctx, headX - headR * 0.45, headY - headR * 0.1, 1.6, 1.6, col.stripe);
      R(ctx, headX + headR * 0.1, headY - headR * 0.55, 1.5, 1.5, col.stripe);
    }
  }
  // head shading
  ctx.save();
  ctx.globalAlpha = 0.4;
  ellipse(ctx, headX + 0.4, headY + headR * 0.62, headR * 0.82, headR * 0.32, col.dark);
  ctx.restore();
  if (col.hairless) {
    R(ctx, headX - headR * 0.55, headY - headR * 0.42, headR * 0.9, 1, col.dark);
    R(ctx, headX - headR * 0.45, headY - headR * 0.2, headR * 0.6, 1, col.dark);
  }
  // fluffy cheek / chest ruff
  if (col.fluffy) {
    const r1 = 3 * scale;
    R(ctx, headX - headR * 0.95, headY + headR * 0.1, r1, r1, col.body);
    R(ctx, headX - headR * 0.76, headY + headR * 0.52, r1, r1 * 1.2, col.belly);
    R(ctx, headX + rx * 0.15, bodyCY + ry * 0.15, 3.4 * scale, 3 * scale, col.light);
    R(ctx, headX - rx * 0.1, bodyCY + ry * 0.5, 4 * scale, 2.6 * scale, col.belly);
  }

  // ---- face ----
  drawEyes(ctx, cat, col, { ...p, headX, headY }, headX, headY);
  const noseX = headX + headR * 0.6, noseY = headY + headR * 0.2;
  R(ctx, noseX, noseY, 2, 2, col.nose);
  R(ctx, noseX + 0.5, noseY + 2, 1, 2, mix(col.dark, '#000000', 0.25));
  if (cat.bubble === 'mew' || (stage !== 'adult' && !sleeping)) {
    R(ctx, noseX - 1, noseY + 2, 2, 2, mix(col.dark, '#442222', 0.4));
  }
  // whiskers (subtle)
  if (!sleeping) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    const wc = col.hairless ? '#f6e7dc' : '#f4f0e2';
    R(ctx, headX + headR * 0.82, headY + headR * 0.34, 5, 1, wc);
    R(ctx, headX + headR * 0.86, headY + headR * 0.58, 4.4, 1, wc);
    ctx.restore();
  }
  // tiny paws peeking under the body (no legs)
  if (!sleeping) {
    R(ctx, rx * 0.5, bodyCY + ry - 0.4, 3 * scale, 2 * scale, mix(col.belly, col.body, 0.3));
    R(ctx, rx * 0.1, bodyCY + ry - 0.2, 3 * scale, 2 * scale, mix(col.belly, col.body, 0.3));
  }

  // selected / hover ring around the cat
  if (opts.selected) {
    ctx.strokeStyle = '#d9ec9b';
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.ellipse(0, 2, rx + 8, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  } else if (opts.hovered) {
    ctx.strokeStyle = '#f3d18d';
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, 2, rx + 7, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}
