// ============================================================
// CAT WORLD · background.js
// Pre-rendered pixel-art alley: brick wall, cobblestone floor,
// dumpster, shelters, plants, burrows, entrances and decor.
// ============================================================
import { VIEW_W, VIEW_H, SLEEP_SPOTS, BURROWS, ENTRANCES } from './config.js';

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
function rng(seed) {
  let a = seed | 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawWall(ctx) {
  // mortar
  R(ctx, 0, 0, VIEW_W, 118, '#32272a');
  const rand = rng(7141);
  const brickCols = ['#6b473b', '#5d3c34', '#734f43', '#624036', '#563831', '#6f4a3f'];
  const bw = 22, bh = 8;
  for (let row = 0; row * bh < 106; row++) {
    const off = row % 2 ? -bw / 2 : 0;
    for (let x = off - bw; x < VIEW_W + bw; x += bw) {
      const v = rand();
      let col = brickCols[Math.floor(v * brickCols.length)];
      if (rand() < 0.08) col = '#7c5a4b';
      if (row > 8 && rand() < 0.2) col = rand() < 0.5 ? '#4c4a37' : '#524336';
      const bx = Math.round(x + 1), by = row * bh + 1;
      R(ctx, bx, by, bw - 2, bh - 2, col);
      R(ctx, bx, by, bw - 2, 1, 'rgba(255,220,190,0.10)');
      R(ctx, bx, by + bh - 3, bw - 2, 1, 'rgba(20,12,12,0.28)');
      if (rand() < 0.12) R(ctx, bx + 3 + rand() * 12, by + 2, 2, 1, 'rgba(20,12,12,0.3)');
    }
  }
  // darker top gradient
  const g = ctx.createLinearGradient(0, 0, 0, 110);
  g.addColorStop(0, 'rgba(8,12,16,0.55)');
  g.addColorStop(0.45, 'rgba(8,12,16,0.12)');
  g.addColorStop(1, 'rgba(8,12,16,0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, 110);

  // graffiti / texture patches
  const rand2 = rng(998);
  for (let i = 0; i < 26; i++) {
    const x = rand2() * 620, y = 18 + rand2() * 84;
    if (rand2() < 0.5) R(ctx, x, y, 1 + Math.floor(rand2() * 4), 1, 'rgba(40,28,26,0.45)');
    else R(ctx, x, y, 1, 2 + Math.floor(rand2() * 3), 'rgba(210,170,140,0.14)');
  }
  // moss creeping from ledge
  for (let i = 0; i < 40; i++) {
    const x = rand2() * VIEW_W;
    R(ctx, x, 98 + rand2() * 10, 2 + rand2() * 4, 2, 'rgba(88,112,66,0.55)');
  }

  // --- left small barred window (night glass) ---
  R(ctx, 22, 22, 46, 36, '#2c2622');
  R(ctx, 25, 25, 40, 30, '#1c2c3a');
  R(ctx, 27, 27, 16, 12, '#2b4357');
  R(ctx, 47, 27, 16, 12, '#294055');
  R(ctx, 27, 41, 16, 12, '#22384b');
  R(ctx, 47, 41, 16, 12, '#273d50');
  R(ctx, 35, 27, 1, 12, 'rgba(160,200,220,0.5)');
  R(ctx, 30, 30, 1, 1, '#c9dce8'); R(ctx, 55, 34, 1, 1, '#c9dce8'); R(ctx, 50, 45, 1, 1, '#c9dce8');
  for (let i = 0; i < 4; i++) R(ctx, 30 + i * 10, 25, 2, 30, '#3b2b22');
  R(ctx, 20, 57, 50, 4, '#52463c');
  R(ctx, 20, 57, 50, 1, '#7b6a58');

  // --- wooden door ---
  R(ctx, 134, 46, 56, 66, '#2f231d');
  R(ctx, 138, 50, 48, 62, '#6e4a32');
  for (let i = 0; i < 4; i++) {
    R(ctx, 140 + i * 12, 52, 10, 58, i % 2 ? '#775139' : '#69452e');
    R(ctx, 140 + i * 12, 52, 1, 58, 'rgba(30,18,12,0.4)');
    R(ctx, 140 + i * 12 + 9, 52, 1, 58, 'rgba(255,220,180,0.10)');
  }
  R(ctx, 138, 78, 48, 3, '#4a3022');
  R(ctx, 138, 104, 48, 4, '#4a3022');
  R(ctx, 174, 84, 4, 4, '#d9b25f');
  R(ctx, 175, 85, 2, 2, '#f3dc9a');
  // door plate / step
  R(ctx, 140, 40, 44, 8, '#3a2a22');
  R(ctx, 144, 42, 36, 4, '#c7a56b');
  R(ctx, 148, 43, 28, 1, '#5f4a2c');
  R(ctx, 148, 45, 20, 1, '#5f4a2c');
  R(ctx, 130, 111, 64, 4, '#555b55');
  R(ctx, 130, 111, 64, 1, '#7a8177');
  // little door lamp
  R(ctx, 160, 28, 3, 12, '#2a2622');
  R(ctx, 154, 24, 15, 6, '#d9a35b');
  R(ctx, 156, 25, 11, 4, '#ffe0a1');

  // --- warm window ---
  R(ctx, 214, 18, 70, 46, '#2a2f2e');
  R(ctx, 218, 22, 62, 38, '#f0bd6d');
  R(ctx, 220, 24, 58, 15, '#f7d089');
  R(ctx, 220, 41, 58, 17, '#e8ad5c');
  // curtains
  R(ctx, 218, 22, 12, 38, '#7d4a4f');
  R(ctx, 270, 22, 10, 38, '#7d4a4f');
  R(ctx, 230, 22, 5, 38, 'rgba(255,226,170,0.35)');
  R(ctx, 263, 22, 5, 38, 'rgba(255,226,170,0.35)');
  // plant silhouette on sill
  R(ctx, 246, 48, 8, 9, '#7b4c36');
  R(ctx, 244, 42, 4, 6, '#466b3e');
  R(ctx, 250, 40, 4, 8, '#3c5f38');
  R(ctx, 247, 39, 3, 4, '#57814a');
  R(ctx, 247, 53, 6, 3, '#f7d089');
  // mullions
  R(ctx, 248, 22, 3, 38, '#2a2f2e');
  R(ctx, 218, 39, 62, 3, '#2a2f2e');
  R(ctx, 210, 62, 78, 5, '#3a4544');
  R(ctx, 210, 62, 78, 1, '#66756f');
  R(ctx, 210, 67, 78, 2, 'rgba(10,14,14,0.35)');

  // --- poster ---
  R(ctx, 300, 30, 38, 42, '#2f2a25');
  R(ctx, 303, 33, 32, 36, '#e9dfc5');
  R(ctx, 306, 36, 26, 14, '#c96f52');
  // cat face doodle on poster
  ellipse(ctx, 319, 43, 7, 6, '#f6edd7');
  R(ctx, 313, 36, 3, 4, '#f6edd7'); R(ctx, 323, 36, 3, 4, '#f6edd7');
  R(ctx, 316, 42, 2, 2, '#2a2a2a'); R(ctx, 321, 42, 2, 2, '#2a2a2a');
  R(ctx, 318, 46, 2, 1, '#d98f8f');
  R(ctx, 306, 53, 26, 2, '#5b5a4a');
  R(ctx, 306, 57, 18, 2, '#5b5a4a');
  R(ctx, 306, 61, 23, 2, '#b85f4f');
  R(ctx, 304, 32, 3, 3, '#b9ab8a'); R(ctx, 331, 32, 3, 3, '#b9ab8a');
  R(ctx, 304, 67, 3, 3, '#b9ab8a'); R(ctx, 331, 67, 3, 3, '#b9ab8a');

  // --- neon "CATS" sign ---
  R(ctx, 356, 26, 54, 22, '#211a26');
  R(ctx, 358, 28, 50, 18, '#30243a');
  ctx.save();
  ctx.shadowColor = '#ff8fb3';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#ffc3d7';
  ctx.font = '800 12px "DM Mono", monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('CATS', 383, 37);
  ctx.restore();
  R(ctx, 360, 50, 2, 10, '#2a2a2a');
  R(ctx, 404, 50, 2, 10, '#2a2a2a');
  // tiny paw next to sign
  R(ctx, 415, 34, 3, 3, '#f3a2a5'); R(ctx, 412, 38, 3, 3, '#f3a2a5');
  R(ctx, 417, 39, 3, 3, '#f3a2a5'); R(ctx, 421, 37, 3, 3, '#f3a2a5');
  R(ctx, 417, 42, 6, 4, '#f3a2a5');

  // --- string lights along the top ---
  for (let x = 0; x < VIEW_W; x += 2) {
    const y = 6 + Math.sin(x * 0.03) * 4 + Math.sin(x * 0.011 + 1) * 2;
    R(ctx, x, y, 2, 1, '#1c1f20');
  }
  const bulbCols = ['#ffd98a', '#ff9fae', '#9fe3d0', '#ffc46b', '#c7b3ff', '#ffe6a3'];
  for (let i = 0; i < 26; i++) {
    const x = 12 + i * 24;
    const y = 6 + Math.sin(x * 0.03) * 4 + Math.sin(x * 0.011 + 1) * 2;
    const c = bulbCols[i % bulbCols.length];
    R(ctx, x - 1, y + 1, 2, 2, '#232728');
    ctx.save();
    ctx.globalAlpha = 0.25;
    ellipse(ctx, x, y + 5, 6, 6, c);
    ctx.restore();
    R(ctx, x - 2, y + 3, 4, 4, c);
    R(ctx, x - 1, y + 3, 2, 2, '#fff6df');
  }

  // --- downpipe on the right ---
  R(ctx, 620, 0, 8, 118, '#3b4446');
  R(ctx, 621, 0, 2, 118, '#5f6c6e');
  R(ctx, 625, 0, 2, 118, '#293133');
  R(ctx, 617, 34, 14, 4, '#2c3335');
  R(ctx, 617, 86, 14, 4, '#2c3335');

  // --- ledge / base of wall ---
  R(ctx, 0, 108, VIEW_W, 5, '#6a7168');
  R(ctx, 0, 108, VIEW_W, 1, '#8d9486');
  R(ctx, 0, 113, VIEW_W, 12, '#3a4242');
  for (let x = 0; x < VIEW_W; x += 34) {
    R(ctx, x + 1, 114, 32, 10, x % 68 ? '#3f4847' : '#444d4b');
    R(ctx, x + 1, 114, 32, 1, '#59635f');
    R(ctx, x, 110, 1, 15, 'rgba(20,26,26,0.5)');
  }
  // moss & weeds along ledge
  const rand3 = rng(552);
  for (let i = 0; i < 46; i++) {
    const x = rand3() * VIEW_W;
    const y = 109 + rand3() * 9;
    R(ctx, x, y, 2 + rand3() * 3, 1, rand3() < 0.5 ? '#5c7044' : '#4c5f3c');
  }
  // shadow under ledge onto the floor
  const sg = ctx.createLinearGradient(0, 124, 0, 140);
  sg.addColorStop(0, 'rgba(8,12,13,0.55)');
  sg.addColorStop(1, 'rgba(8,12,13,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 124, VIEW_W, 16);
}

function drawFloor(ctx) {
  R(ctx, 0, 124, VIEW_W, VIEW_H - 124, '#4a524f');
  const rand = rng(2024);
  const cols = ['#4d5652', '#48514e', '#525b57', '#454e4b', '#4f5854', '#4b5350'];
  const tw = 34, th = 20;
  for (let row = 0; row * th < VIEW_H - 120; row++) {
    const y = 126 + row * th;
    const off = row % 2 ? -tw / 2 : 0;
    for (let x = off - tw; x < VIEW_W + tw; x += tw) {
      const col = cols[Math.floor(rand() * cols.length)];
      const px = Math.round(x + 1);
      R(ctx, px, y, tw - 2, th - 2, col);
      R(ctx, px, y, tw - 2, 1, 'rgba(255,255,255,0.07)');
      R(ctx, px, y + th - 3, tw - 2, 1, 'rgba(10,16,16,0.24)');
      if (rand() < 0.3) {
        const cx = px + 4 + rand() * 20, cy = y + 4 + rand() * 10;
        R(ctx, cx, cy, 1 + rand() * 5, 1, 'rgba(24,30,29,0.35)');
        if (rand() < 0.4) R(ctx, cx + 2, cy + 2, 1, 2 + rand() * 2, 'rgba(24,30,29,0.3)');
      }
      if (rand() < 0.16) {
        const gx = px + 1 + rand() * 26;
        R(ctx, gx, y + 1, 2 + rand() * 4, 1, 'rgba(92,112,68,0.55)');
        R(ctx, gx + 2, y + 2, 1 + rand() * 3, 1, 'rgba(76,95,60,0.45)');
      }
      if (rand() < 0.07) {
        R(ctx, px + 6, y + 6, 3, 1, 'rgba(160,142,110,0.35)');
        R(ctx, px + 9, y + 9, 2, 1, 'rgba(160,142,110,0.25)');
      }
    }
  }
  // dirt patches near edges
  const dg = ctx.createRadialGradient(30, 380, 10, 30, 380, 110);
  dg.addColorStop(0, 'rgba(93,76,58,0.35)'); dg.addColorStop(1, 'rgba(93,76,58,0)');
  ctx.fillStyle = dg; ctx.fillRect(0, 270, 170, 130);
  const dg2 = ctx.createRadialGradient(612, 390, 10, 612, 390, 120);
  dg2.addColorStop(0, 'rgba(84,70,56,0.32)'); dg2.addColorStop(1, 'rgba(84,70,56,0)');
  ctx.fillStyle = dg2; ctx.fillRect(490, 270, 150, 130);

  // ---- puddles ----
  const puddle = (cx, cy, rx, ry) => {
    ctx.save();
    ellipse(ctx, cx + 1, cy + 2, rx + 2, ry + 1, 'rgba(18,25,27,0.5)');
    ellipse(ctx, cx, cy, rx, ry, '#31474f');
    ellipse(ctx, cx - 2, cy - 1, rx * 0.78, ry * 0.66, '#3e5a63');
    ellipse(ctx, cx - rx * 0.3, cy - ry * 0.2, rx * 0.38, ry * 0.28, '#6d9198');
    R(ctx, cx + rx * 0.2, cy + ry * 0.25, rx * 0.4, 1, 'rgba(240,193,109,0.45)');
    R(ctx, cx + rx * 0.34, cy + ry * 0.5, rx * 0.22, 1, 'rgba(240,193,109,0.3)');
    ctx.restore();
  };
  puddle(150, 184, 34, 11);
  puddle(514, 262, 22, 8);
  puddle(300, 384, 28, 7);

  // ---- chalk paw hopscotch near left ----
  ctx.save();
  ctx.globalAlpha = 0.32;
  for (let i = 0; i < 4; i++) {
    const x = 112 + i * 18, y = 224 + (i % 2) * 12;
    R(ctx, x, y, 2, 2, '#e9e2c8'); R(ctx, x + 4, y - 2, 2, 2, '#e9e2c8');
    R(ctx, x + 7, y, 2, 2, '#e9e2c8'); R(ctx, x + 3, y + 3, 3, 2, '#e9e2c8');
  }
  ctx.restore();

  // ---- newspaper & litter ----
  const paper = (x, y, w, h, rot = 0) => {
    R(ctx, x, y + 1, w, 1, 'rgba(10,14,14,0.4)');
    R(ctx, x, y, w, h, '#d5d2c2');
    R(ctx, x + 1, y + 1, w - 2, 2, '#8f948c');
    R(ctx, x + 2, y + 4, w - 5, 1, '#7b8079');
    R(ctx, x + 2, y + 6, w - 7, 1, '#8a8f87');
    R(ctx, x + 2, y + 8, w - 4, 1, '#8a8f87');
  };
  paper(420, 214, 20, 12);
  paper(574, 286, 16, 10);
  paper(36, 214, 14, 9);

  // bottle
  const bottle = (x, y) => {
    R(ctx, x, y + 5, 15, 1, 'rgba(8,12,12,0.35)');
    R(ctx, x, y, 4, 3, '#5f8a6a'); R(ctx, x + 3, y + 2, 10, 3, '#3f6f58');
    R(ctx, x + 3, y + 2, 10, 1, '#78a98a'); R(ctx, x + 11, y + 2, 2, 3, '#2c5342');
    R(ctx, x, y, 1, 3, '#9ac7a5');
  };
  bottle(118, 304);
  bottle(470, 366);
  // tin can
  R(ctx, 586, 268, 8, 1, 'rgba(8,12,12,0.35)');
  R(ctx, 585, 258, 8, 10, '#b9b6ad');
  R(ctx, 585, 258, 8, 2, '#e4e1d6'); R(ctx, 585, 266, 8, 2, '#8e8b83');
  R(ctx, 586, 261, 6, 4, '#c96f52'); R(ctx, 587, 262, 1, 2, '#f3d18d');
  // fishbone
  const bone = (x, y) => {
    ctx.save(); ctx.globalAlpha = 0.75;
    R(ctx, x, y, 12, 1, '#d9d4c0'); R(ctx, x + 2, y - 2, 1, 2, '#d9d4c0'); R(ctx, x + 5, y - 2, 1, 2, '#d9d4c0');
    R(ctx, x + 2, y + 1, 1, 2, '#d9d4c0'); R(ctx, x + 5, y + 1, 1, 2, '#d9d4c0');
    R(ctx, x - 2, y - 1, 3, 3, '#d9d4c0'); R(ctx, x + 12, y - 1, 2, 3, '#d9d4c0');
    ctx.restore();
  };
  bone(330, 176);
  bone(540, 214);

  // scattered leaves
  const randL = rng(88);
  for (let i = 0; i < 42; i++) {
    const x = 8 + randL() * 620, y = 132 + randL() * 262;
    const c = randL() < 0.5 ? '#6f7f45' : randL() < 0.5 ? '#8a7a42' : '#9c6a3f';
    R(ctx, x, y, 2 + randL() * 2, 1, c);
    R(ctx, x + 1, y + (randL() < 0.5 ? 1 : -1), 1, 1, c);
  }
  // a few pebbles
  for (let i = 0; i < 26; i++) {
    const x = 6 + randL() * 624, y = 130 + randL() * 264;
    R(ctx, x, y, 2, 1, '#707a74'); R(ctx, x, y + 1, 3, 1, '#343c3a');
  }
}

function drawBoxShelter(ctx, spot, opts) {
  const { palette, cushion, doodle } = opts;
  const x = spot.x, y = spot.y;
  const left = x - 22, top = y - 24;
  // shadow
  ctx.save();
  ctx.globalAlpha = 0.35;
  ellipse(ctx, x + 2, y + 5, 28, 7, '#0a1011');
  ctx.restore();
  // back wall
  R(ctx, left, top, 44, 14, palette.back);
  R(ctx, left, top, 44, 2, palette.backLight);
  R(ctx, left + 2, top + 3, 40, 1, palette.crease);
  // open flaps
  R(ctx, left - 4, top - 5, 20, 6, palette.flap);
  R(ctx, left - 4, top - 5, 20, 1, palette.flapLight);
  R(ctx, left + 26, top - 3, 20, 5, palette.flap);
  R(ctx, left + 26, top - 3, 20, 1, palette.flapLight);
  // side walls
  R(ctx, left, top + 12, 7, 15, palette.side);
  R(ctx, left, top + 12, 2, 15, palette.sideLight);
  R(ctx, left + 37, top + 12, 7, 15, palette.side);
  R(ctx, left + 42, top + 12, 2, 15, palette.sideDark);
  // interior dark
  R(ctx, left + 7, top + 13, 30, 12, palette.inside);
  R(ctx, left + 7, top + 13, 30, 2, 'rgba(0,0,0,0.3)');
  // cushion
  ellipse(ctx, x, y - 2, 15, 5.2, cushion.base);
  ellipse(ctx, x - 1, y - 3, 12, 3.5, cushion.light);
  R(ctx, x - 9, y - 3, 5, 1, cushion.stripe);
  R(ctx, x + 3, y - 2, 6, 1, cushion.stripe);
  // tape / labels on sides
  R(ctx, left + 1, top + 16, 5, 2, palette.tape);
  R(ctx, left + 38, top + 20, 4, 2, palette.tape);
  if (doodle) {
    R(ctx, left + 30, top + 4, 2, 2, palette.tape);
    R(ctx, left + 33, top + 3, 2, 2, palette.tape);
  }
}

function drawSheltersBack(ctx) {
  const card = {
    back: '#a5774a', backLight: '#c69a63', crease: 'rgba(50,30,14,0.45)',
    flap: '#bd8d58', flapLight: '#d8ad77', side: '#b0804f', sideLight: '#d2a069',
    sideDark: '#8c6239', inside: '#2f231c', tape: '#e3d2a4',
  };
  drawBoxShelter(ctx, SLEEP_SPOTS[0], {
    palette: card,
    cushion: { base: '#8a4f5e', light: '#b26d7c', stripe: '#d9a0a8' },
    doodle: true,
  });
  drawBoxShelter(ctx, SLEEP_SPOTS[1], {
    palette: { ...card, back: '#9c6f46', flap: '#b38350' },
    cushion: { base: '#3f6b6b', light: '#5f9391', stripe: '#a3cfc7' },
    doodle: false,
  });

  // ---- produce crate nook (back + interior) ----
  const crate = SLEEP_SPOTS[2];
  const cx = crate.x, cy = crate.y;
  R(ctx, cx - 21, cy + 4, 44, 5, 'rgba(8,12,12,0.35)');
  R(ctx, cx - 19, cy - 22, 38, 16, '#8a6239');
  R(ctx, cx - 17, cy - 20, 34, 13, '#2c231b');
  for (let i = 0; i < 4; i++) R(ctx, cx - 18 + i * 10, cy - 22, 2, 12, '#6d4c2c');
  // pillow
  ellipse(ctx, cx, cy - 3, 15, 5, '#c7b089');
  ellipse(ctx, cx - 1, cy - 4, 12, 3.4, '#e3d2ad');
  R(ctx, cx - 7, cy - 4, 4, 1, '#b89b6c');
  R(ctx, cx + 3, cy - 3, 5, 1, '#b89b6c');
  // side slats
  for (let i = 0; i < 3; i++) {
    R(ctx, cx - 21, cy - 16 + i * 7, 5, 5, i % 2 ? '#a67a49' : '#b98a55');
    R(ctx, cx + 16, cy - 16 + i * 7, 5, 5, i % 2 ? '#8f673c' : '#a67a49');
  }
  // side posts
  R(ctx, cx - 22, cy - 24, 4, 26, '#8a6239');
  R(ctx, cx - 22, cy - 24, 1, 26, '#c29360');
  R(ctx, cx + 18, cy - 24, 4, 26, '#74512f');
}

function drawDumpster(ctx) {
  // shadow
  ctx.save();
  ctx.globalAlpha = 0.45;
  ellipse(ctx, 538, 150, 86, 10, '#090f10');
  ctx.restore();
  // body
  const x = 466, y = 76, w = 142, h = 68;
  R(ctx, x, y, w, h, '#3f675c');
  R(ctx, x, y, w, 7, '#568274');
  R(ctx, x + 3, y + 7, w - 6, h - 12, '#456f63');
  R(ctx, x + 3, y + 7, w - 6, 3, '#5f8f80');
  R(ctx, x + 3, y + h - 12, w - 6, 7, '#2d4c44');
  // vertical ribs
  for (let i = 0; i < 6; i++) {
    const rx = x + 14 + i * 22;
    R(ctx, rx, y + 10, 3, h - 24, '#33564d');
    R(ctx, rx + 3, y + 10, 1, h - 24, '#639282');
  }
  // side rust + stains
  const rand = rng(404);
  for (let i = 0; i < 12; i++) {
    const rx = x + 8 + rand() * (w - 20), ry = y + 14 + rand() * (h - 26);
    R(ctx, rx, ry, 2 + rand() * 5, 1 + rand() * 2, rand() < 0.5 ? 'rgba(126,82,52,0.55)' : 'rgba(30,48,44,0.5)');
  }
  // lid
  R(ctx, x - 8, y - 14, w + 16, 12, '#2c473f');
  R(ctx, x - 8, y - 14, w + 16, 3, '#476c60');
  R(ctx, x - 4, y - 18, w + 8, 5, '#3a5a50');
  R(ctx, x - 4, y - 18, w + 8, 1, '#628f80');
  R(ctx, x + 26, y - 12, 12, 3, '#1f352f');
  R(ctx, x + w - 42, y - 12, 12, 3, '#1f352f');
  // front hinge detail
  R(ctx, x + 18, y - 3, 10, 4, '#233b35');
  R(ctx, x + w - 30, y - 3, 10, 4, '#233b35');
  // wheels
  const wheel = (wx) => {
    ellipse(ctx, wx, y + h + 1, 8, 7, '#1c2223');
    ellipse(ctx, wx, y + h, 6, 5.4, '#2f3738');
    ellipse(ctx, wx, y + h - 0.5, 2.6, 2.4, '#5d696a');
  };
  wheel(x + 22); wheel(x + w - 22);
  // small yellow hazard strip
  R(ctx, x + 6, y + 12, 4, 4, '#e3c063');
  R(ctx, x + w - 12, y + 12, 4, 4, '#e3c063');
  // graffiti heart+paw painted on the side
  const gx = x + 36, gy = y + 24;
  ctx.save();
  ctx.globalAlpha = 0.85;
  const pink = '#f3b2c0', cream = '#f0e6c2';
  R(ctx, gx, gy, 5, 5, pink); R(ctx, gx + 7, gy, 5, 5, pink);
  R(ctx, gx - 2, gy + 4, 16, 6, pink); R(ctx, gx, gy + 10, 12, 4, pink); R(ctx, gx + 3, gy + 14, 6, 3, pink);
  ctx.restore();
  // painted paw
  const px = x + 92, py = y + 30;
  R(ctx, px + 6, py + 8, 10, 9, cream);
  R(ctx, px, py + 3, 5, 6, cream); R(ctx, px + 7, py, 5, 6, cream);
  R(ctx, px + 14, py, 5, 6, cream); R(ctx, px + 21, py + 3, 5, 6, cream);
  ctx.save();
  ctx.globalAlpha = 0.6;
  R(ctx, px + 2, py + 22, 24, 2, '#f0e6c2');
  ctx.restore();
  // trash bag leaning on the dumpster
  const bag = (bx, by, s = 1) => {
    R(ctx, bx - 10 * s, by + 8 * s, 22 * s, 4 * s, 'rgba(8,12,12,0.4)');
    ellipse(ctx, bx, by + 2 * s, 13 * s, 11 * s, '#1f252b');
    ellipse(ctx, bx - 2 * s, by - 1 * s, 9 * s, 7.4 * s, '#2f3942');
    ellipse(ctx, bx - 4 * s, by - 4 * s, 4 * s, 3 * s, '#4b5a66');
    R(ctx, bx - 3 * s, by - 13 * s, 6 * s, 5 * s, '#1f252b');
    R(ctx, bx - 6 * s, by - 14 * s, 5 * s, 3 * s, '#2b343c');
    R(ctx, bx + 2 * s, by - 15 * s, 5 * s, 3 * s, '#2b343c');
    R(ctx, bx - 6 * s, by + 1 * s, 2 * s, 2 * s, '#586773');
  };
  bag(444, 150, 1.05);
  bag(428, 158, 0.78);
  bag(612, 163, 0.9);
  // cardboard scrap + bottle near dumpster
  R(ctx, 592, 210, 18, 10, '#b08352');
  R(ctx, 594, 212, 14, 2, '#8a6038');
  R(ctx, 596, 216, 8, 1, '#8a6038');
  // fish skeleton graffiti on floor? (skip)
}

function drawPlants(ctx) {
  // main potted plant near the wall
  const px = 368, py = 150;
  R(ctx, px - 16, py + 12, 38, 6, 'rgba(8,12,12,0.35)');
  // pot
  R(ctx, px - 10, py - 2, 22, 16, '#a85a3c');
  R(ctx, px - 10, py - 2, 22, 4, '#c97452');
  R(ctx, px - 12, py - 5, 26, 5, '#c97452');
  R(ctx, px - 12, py - 5, 26, 1, '#e39770');
  R(ctx, px + 4, py + 1, 6, 12, '#8c472f');
  R(ctx, px - 8, py + 4, 2, 8, '#b96a49');
  // stems + leaves
  const leaf = (lx, ly, lw, lh, col, col2) => {
    R(ctx, lx, ly, lw, lh, col);
    R(ctx, lx + 1, ly + 1, Math.max(1, lw - 3), 1, col2 || col);
  };
  R(ctx, px - 2, py - 26, 2, 22, '#3f6236');
  R(ctx, px + 4, py - 20, 2, 16, '#466b3a');
  leaf(px - 14, py - 28, 12, 5, '#3f6a3d', '#6a9a58');
  leaf(px + 2, py - 34, 14, 6, '#4c7c46', '#7fae6a');
  leaf(px - 20, py - 16, 14, 5, '#3a6038', '#5f8c50');
  leaf(px + 6, py - 20, 14, 5, '#56864b', '#8cba72');
  leaf(px - 10, py - 10, 10, 4, '#456f3e', '#6f9b5e');
  leaf(px + 8, py - 44, 8, 5, '#68975a', '#9bc486');
  leaf(px - 8, py - 38, 8, 5, '#58884d', '#8cb877');
  // small flowers
  const flower = (fx, fy, col) => {
    R(ctx, fx, fy, 2, 2, col); R(ctx, fx - 2, fy, 2, 2, col); R(ctx, fx + 2, fy, 2, 2, col);
    R(ctx, fx, fy - 2, 2, 2, col); R(ctx, fx, fy + 2, 2, 2, col); R(ctx, fx + 0.5, fy + 0.5, 1, 1, '#f7e08a');
  };
  flower(px - 8, py - 30, '#f3a2b0');
  flower(px + 14, py - 38, '#f7dc8f');
  flower(px + 12, py - 14, '#f3a2b0');
  // second small pot
  R(ctx, px + 24, py + 12, 20, 4, 'rgba(8,12,12,0.3)');
  R(ctx, px + 23, py + 2, 14, 11, '#8f5a45');
  R(ctx, px + 21, py - 1, 18, 4, '#b3735a');
  R(ctx, px + 21, py - 1, 18, 1, '#d3957c');
  leaf(px + 24, py - 9, 5, 9, '#4c7c46', '#7fae6a');
  leaf(px + 30, py - 12, 5, 12, '#5b8c52', '#8cba72');
  leaf(px + 20, py - 6, 5, 7, '#3f6a3d', '#6a9a58');
  flower(px + 32, py - 14, '#e7d38f');
  // grass tufts at the pot base
  for (let i = 0; i < 5; i++) {
    R(ctx, px - 22 + i * 5, py + 15 - (i % 2) * 2, 2, 4, '#577a45');
  }
}

function drawYarn(ctx) {
  const x = 398, y = 312;
  R(ctx, x - 8, y + 3, 18, 4, 'rgba(8,12,12,0.35)');
  // trailing thread
  R(ctx, x + 5, y + 2, 8, 1, '#e58f9d'); R(ctx, x + 12, y + 3, 8, 1, '#e58f9d');
  R(ctx, x + 19, y + 2, 6, 1, '#e58f9d'); R(ctx, x + 24, y + 1, 4, 1, '#e58f9d');
  // ball
  ellipse(ctx, x, y - 1, 8, 7.4, '#c9657c');
  ellipse(ctx, x - 1, y - 2, 6.4, 5.8, '#e88a9e');
  R(ctx, x - 6, y - 4, 5, 1, '#f3b6c2');
  R(ctx, x - 4, y + 1, 7, 1, '#b75a70');
  R(ctx, x - 1, y - 5, 1, 9, '#b75a70');
  R(ctx, x + 2, y + 4, 5, 2, '#e88a9e');
  // little bow on the yarn
  R(ctx, x - 8, y - 9, 4, 3, '#f3d18d'); R(ctx, x - 4, y - 8, 2, 2, '#f3d18d');
}

function drawBurrows(ctx) {
  BURROWS.forEach((b, i) => {
    const x = b.x, y = b.y;
    // disturbed dirt ring
    ellipse(ctx, x, y + 1, 12, 6, 'rgba(30,24,20,0.55)');
    ellipse(ctx, x, y, 9, 4.6, '#4a3b30');
    ellipse(ctx, x, y + 0.5, 7, 3.6, '#1a1512');
    ellipse(ctx, x, y + 1.2, 5, 2.3, '#0b0c0c');
    // cracked edges
    R(ctx, x - 13, y - 3, 3, 2, '#5e5040'); R(ctx, x + 10, y - 1, 3, 2, '#5e5040');
    R(ctx, x - 4, y - 6, 4, 2, '#5e5040'); R(ctx, x + 2, y + 4, 4, 2, '#3c2f26');
    R(ctx, x - 16, y - 1, 4, 1, '#33291f'); R(ctx, x + 12, y + 2, 4, 1, '#33291f');
    // tiny crumb / seed
    if (i % 2 === 0) R(ctx, x + 6, y + 5, 2, 1, '#c7a973');
  });
}

function drawEntranceMarks(ctx) {
  // soft light pools at each entrance and painted paw arrows
  ENTRANCES.forEach((e) => {
    ctx.save();
    const dirIn = e.id === 'west' ? 1 : e.id === 'east' ? -1 : 0;
    const dx = dirIn, dy = e.id === 'south' ? -1 : 0;
    if (dirIn !== 0) {
      const g = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, 62);
      g.addColorStop(0, 'rgba(190,220,190,0.20)'); g.addColorStop(1, 'rgba(190,220,190,0)');
      ctx.fillStyle = g;
      ctx.fillRect(e.x - 62, e.y - 62, 124, 124);
    } else {
      const g = ctx.createRadialGradient(e.x, e.y, 4, e.x, e.y, 60);
      g.addColorStop(0, 'rgba(190,220,190,0.18)'); g.addColorStop(1, 'rgba(190,220,190,0)');
      ctx.fillStyle = g;
      ctx.fillRect(e.x - 60, e.y - 60, 120, 120);
    }
    // arrows on the ground
    ctx.globalAlpha = 0.55;
    const arrow = (ax, ay) => {
      for (let k = 0; k < 3; k++) {
        const ox = ax + dx * k * 5, oy = ay + dy * k * 5;
        if (dirIn !== 0) {
          R(ctx, ox - dirIn * 2, oy - 3 + k, 2, 7 - k * 2, '#cfe3b0');
          R(ctx, ox + dirIn * 2, oy - 2 + k, 2, 5 - k * 2, '#cfe3b0');
        } else {
          R(ctx, ox - 3 + k, oy + 2, 7 - k * 2, 2, '#cfe3b0');
          R(ctx, ox - 2 + k, oy - 2, 5 - k * 2, 2, '#cfe3b0');
        }
      }
    };
    if (e.id === 'west') { arrow(34, e.y); arrow(46, e.y + 14); arrow(44, e.y - 13); }
    if (e.id === 'east') { arrow(606, e.y); arrow(594, e.y + 13); arrow(596, e.y - 12); }
    if (e.id === 'south') { arrow(e.x, 372); arrow(e.x - 16, 374); arrow(e.x + 16, 374); }
    ctx.restore();
  });
}

function drawLighting(ctx) {
  ctx.save();
  // window warmth
  let g = ctx.createRadialGradient(248, 44, 8, 248, 44, 120);
  g.addColorStop(0, 'rgba(255,196,110,0.22)');
  g.addColorStop(0.5, 'rgba(255,180,100,0.07)');
  g.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = g; ctx.fillRect(120, 0, 260, 220);
  // neon glow
  ctx.globalCompositeOperation = 'lighter';
  g = ctx.createRadialGradient(383, 38, 4, 383, 38, 70);
  g.addColorStop(0, 'rgba(255,130,180,0.20)');
  g.addColorStop(1, 'rgba(255,130,180,0)');
  ctx.fillStyle = g; ctx.fillRect(300, 0, 170, 120);
  // door lamp glow
  ctx.globalCompositeOperation = 'source-over';
  g = ctx.createRadialGradient(161, 28, 4, 161, 28, 90);
  g.addColorStop(0, 'rgba(255,210,130,0.25)');
  g.addColorStop(1, 'rgba(255,210,130,0)');
  ctx.fillStyle = g; ctx.fillRect(60, 0, 200, 160);
  // street lamp cone in the center-right (decorative light source)
  ctx.globalCompositeOperation = 'lighter';
  g = ctx.createRadialGradient(436, 86, 6, 436, 112, 150);
  g.addColorStop(0, 'rgba(255,214,140,0.20)');
  g.addColorStop(0.45, 'rgba(255,196,120,0.08)');
  g.addColorStop(1, 'rgba(255,196,120,0)');
  ctx.fillStyle = g; ctx.fillRect(280, 20, 320, 250);
  ctx.restore();
}

export function buildBackground() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  drawWall(ctx);
  drawFloor(ctx);
  drawDumpster(ctx);
  drawPlants(ctx);
  drawEntranceMarks(ctx);
  drawSheltersBack(ctx);
  drawYarn(ctx);
  drawBurrows(ctx);
  drawLighting(ctx);

  // gentle vignette baked into the background
  const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 190, VIEW_W / 2, VIEW_H / 2, 430);
  vg.addColorStop(0, 'rgba(5,10,12,0)');
  vg.addColorStop(1, 'rgba(5,10,12,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  return canvas;
}

// A little lamp fixture hung above the scene (drawn dynamically so it can sway).
export function drawLampFixture(ctx, t) {
  const sway = Math.sin(t * 0.9) * 0.04;
  ctx.save();
  ctx.translate(436, 0);
  ctx.rotate(sway);
  R(ctx, -1, 0, 2, 26, '#242b2c');
  R(ctx, -9, 24, 18, 5, '#2f4a44');
  R(ctx, -11, 28, 22, 4, '#42665d');
  R(ctx, -11, 28, 22, 1, '#6f998c');
  R(ctx, -5, 32, 10, 4, '#fff0c4');
  R(ctx, -3, 32, 6, 2, '#ffffff');
  ctx.restore();
}

// Foreground lip/wall of each sleeping shelter, depth-sorted with the cats.
export function drawShelterFront(ctx, spot, t) {
  const x = spot.x, y = spot.y;
  const left = x - 22;
  if (spot.id === 'crate-right') {
    const top = y + 1;
    // front slats of the crate
    for (let i = 0; i < 3; i++) {
      const sy = top + i * 4;
      R(ctx, x - 20, sy, 40, 3, i % 2 ? '#a67a49' : '#b98a55');
      R(ctx, x - 20, sy, 40, 1, '#d3a46e');
      R(ctx, x + 14, sy, 6, 3, i % 2 ? '#8f673c' : '#9e7345');
      R(ctx, x - 20, sy + 2, 40, 1, '#7c5a36');
    }
    R(ctx, x - 22, top - 2, 4, 14, '#8a6239');
    R(ctx, x - 22, top - 2, 1, 14, '#c29360');
    R(ctx, x + 18, top - 2, 4, 14, '#74512f');
    R(ctx, x + 18, top - 2, 1, 14, '#96693d');
    return;
  }
  const lipTop = y + 1;
  R(ctx, left - 4, lipTop, 52, 7, '#bd8c57');
  R(ctx, left - 4, lipTop, 52, 2, '#dab07a');
  R(ctx, left + 44, lipTop, 4, 7, '#966b40');
  R(ctx, left - 4, lipTop + 5, 52, 2, '#8c633b');
  // corrugated edge marks
  for (let i = 0; i < 6; i++) R(ctx, left + 2 + i * 8, lipTop + 2, 3, 1, 'rgba(100,66,34,0.4)');
  // marker doodle
  if (spot.id === 'box-top') {
    R(ctx, left + 16, lipTop + 2, 7, 2, '#f0d9a8');
    R(ctx, left + 18, lipTop + 1, 3, 4, '#f0d9a8');
  } else {
    R(ctx, left + 28, lipTop + 2, 8, 2, '#e6f0d2');
    R(ctx, left + 30, lipTop + 1, 1, 4, '#e6f0d2');
    R(ctx, left + 33, lipTop + 1, 1, 4, '#e6f0d2');
  }
  // masking tape X on the side
  R(ctx, x + 12, lipTop + 2, 5, 1, '#eadbb6');
  R(ctx, x + 14, lipTop + 1, 1, 4, '#eadbb6');
}


// ---------- Zone 2: cozy shelter interior ----------
export function buildShelterInterior() {
  const canvas = document.createElement('canvas');
  canvas.width = VIEW_W; canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  R(ctx, 0, 0, VIEW_W, VIEW_H, '#f0eee5');
  R(ctx, 0, 0, VIEW_W, 112, '#f7f5ed');
  R(ctx, 0, 0, VIEW_W, 8, '#d8d4c8');
  R(ctx, 0, 106, VIEW_W, 12, '#d4cfc1');
  R(ctx, 0, 114, VIEW_W, 286, '#a8754e');
  for (let row = 0; row < 18; row++) {
    const y = 116 + row * 16;
    R(ctx, 0, y, VIEW_W, 1, '#714a35');
    const offset = row % 2 ? 28 : 0;
    for (let x = -40 + offset; x < VIEW_W; x += 56) {
      R(ctx, x, y + 1, 1, 15, '#805438');
      R(ctx, x + 2, y + 2, 48, 1, 'rgba(255,220,174,.12)');
    }
  }
  R(ctx, 0, 108, VIEW_W, 5, '#b8b3a7');
  R(ctx, 0, 113, VIEW_W, 2, '#e8e3d8');
  // Wall art and window-side greenery.
  R(ctx, 38, 26, 48, 44, '#8b6b50'); R(ctx, 42, 30, 40, 36, '#d9e8d2');
  R(ctx, 48, 49, 10, 12, '#6e9b61'); R(ctx, 59, 43, 13, 18, '#4f8050');
  R(ctx, 104, 27, 42, 38, '#9b795c'); R(ctx, 108, 31, 34, 30, '#e9d8b9'); R(ctx, 118, 42, 13, 12, '#d28f86');
  // Sofa and cushions.
  R(ctx, 38, 148, 150, 65, '#4b3a36'); R(ctx, 43, 143, 140, 62, '#9b6d68');
  R(ctx, 49, 150, 128, 45, '#b98279'); R(ctx, 54, 155, 54, 34, '#d7a49a');
  R(ctx, 116, 155, 54, 34, '#d7a49a'); R(ctx, 109, 151, 3, 42, '#805753');
  R(ctx, 48, 198, 12, 8, '#5d443a'); R(ctx, 169, 198, 12, 8, '#5d443a');
  // Climbing tree, platforms, scratching posts and hanging toy.
  R(ctx, 474, 137, 100, 12, '#65452f'); R(ctx, 488, 150, 13, 70, '#b98b5e');
  for (let y = 155; y < 218; y += 7) R(ctx, 488, y, 13, 2, '#8d6749');
  R(ctx, 458, 169, 58, 9, '#765239'); R(ctx, 507, 213, 55, 9, '#765239');
  R(ctx, 454, 163, 64, 7, '#c49a69'); R(ctx, 503, 207, 63, 7, '#c49a69');
  R(ctx, 519, 147, 3, 24, '#e5c18a'); R(ctx, 515, 169, 10, 10, '#d9a35e');
  // Resting beds.
  R(ctx, 230, 150, 82, 50, '#654d45'); R(ctx, 234, 145, 74, 48, '#d5b4a0');
  R(ctx, 242, 153, 58, 33, '#ead3c1');
  R(ctx, 330, 302, 82, 48, '#6b5144'); R(ctx, 334, 298, 74, 45, '#93a6a0');
  R(ctx, 342, 306, 58, 30, '#c5d3c8');
  // Dedicated bathroom corner with two litter trays.
  R(ctx, 24, 274, 150, 104, '#d8d5cb'); R(ctx, 27, 277, 144, 98, '#eeeae0');
  R(ctx, 36, 292, 57, 43, '#82766b'); R(ctx, 39, 295, 51, 36, '#b7aa98'); R(ctx, 44, 301, 41, 24, '#e2d8c5');
  R(ctx, 105, 292, 57, 43, '#82766b'); R(ctx, 108, 295, 51, 36, '#b7aa98'); R(ctx, 113, 301, 41, 24, '#e2d8c5');
  R(ctx, 44, 340, 111, 2, '#b6aa98');
  // Catnip planter and enrichment toy.
  R(ctx, 426, 284, 54, 28, '#76513b'); R(ctx, 430, 279, 46, 12, '#b9875e');
  R(ctx, 448, 262, 5, 23, '#527849'); R(ctx, 435, 266, 15, 8, '#70965d');
  R(ctx, 451, 255, 18, 10, '#5e8752'); R(ctx, 460, 270, 14, 8, '#7fa56a');
  R(ctx, 532, 318, 18, 18, '#d9b65d'); R(ctx, 538, 312, 6, 7, '#f0d98b');
  // Food and water stations.
  R(ctx, 211, 236, 57, 35, '#805b43'); R(ctx, 217, 240, 45, 25, '#c7a17c');
  R(ctx, 278, 286, 57, 35, '#526e78'); R(ctx, 284, 290, 45, 25, '#8fc2cb');
  // Door and ceiling light.
  R(ctx, 575, 38, 42, 76, '#79543a'); R(ctx, 580, 43, 32, 68, '#a9794e');
  R(ctx, 606, 74, 3, 3, '#f1d18c'); R(ctx, 278, 24, 82, 7, '#b9b3a7');
  R(ctx, 295, 31, 48, 3, '#e8d9b4');
  return canvas;
}
