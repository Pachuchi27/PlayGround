// ============================================================
// CAT WORLD · render.js
// Composes the frame: cached alley background, ambient light,
// ground items, depth-sorted cats/visitors/shelter fronts,
// particles, bubbles and inspection labels.
// ============================================================
import { VIEW_W, VIEW_H, BOWLS, SLEEP_SPOTS, NURSERY_BOX } from './config.js';
import { buildBackground, buildShelterInterior, drawLampFixture, drawShelterFront } from './background.js';
import { drawCat, catTopOffset } from './sprites-cat.js';
import {
  drawVisitor, drawMouse, drawBowl, drawDonation, drawBubble, drawNameTag, drawParticle,
  drawNurseryBoxBack, drawNurseryBoxFront,
} from './sprites-world.js';

let backgrounds = null;

export function initRenderer() {
  if (!backgrounds) backgrounds = { alley: buildBackground(), shelter: buildShelterInterior() };
}

const ACTION_LABELS = {
  idle: 'relaxing', wander: 'exploring', arrival: 'arriving',
  go_eat: 'heading to food', eat: 'eating', beg_food: 'asking for food', wait_food: 'waiting for a turn',
  go_drink: 'heading to water', drink: 'drinking', beg_drink: 'asking for water',
  go_sleep: 'heading to nap', sleep: 'napping', groom: 'grooming',
  play: 'playing', play_chase: 'chasing a friend',
  social_approach: 'approaching a friend', social: 'socializing',
  fight: 'in a tussle', reconcile: 'making up', flee: 'startled',
  follow_parent: 'following mom', hunt_watch: 'watching a mouse', hunt_crouch: 'crouching…',
  hunt_stalk: 'stalking a mouse', hunt_pounce: 'pouncing!',
  mate_approach: 'approaching a mate', mating: 'sharing affection',
  pet: 'being petted', adopt_wait: 'meeting a visitor', adopt_follow: 'following a visitor',
  nursery_newborn: 'snuggled in the nursery box', go_nurse: 'going to nurse the kittens',
  nursing: 'nursing the kittens',
};
export function actionLabel(cat) {
  if (cat.action === 'social' && cat.socialKind) {
    return cat.socialKind === 'sniff' ? 'sniffing a friend' : cat.socialKind === 'purr' ? 'purring with a friend' : cat.socialKind === 'nuzzle' ? 'nuzzling a friend' : 'socializing';
  }
  return ACTION_LABELS[cat.action] || cat.action;
}

function ambient(ctx, t) {
  drawLampFixture(ctx, t);
  const flicker = 0.78 + 0.16 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.7);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(436, 82, 6, 436, 128, 158);
  g.addColorStop(0, `rgba(255,216,148,${0.15 * flicker})`);
  g.addColorStop(0.42, `rgba(255,196,118,${0.06 * flicker})`);
  g.addColorStop(1, 'rgba(255,196,118,0)');
  ctx.fillStyle = g;
  ctx.fillRect(270, 0, 330, 280);
  // drifting dust motes / fireflies in the light
  for (let i = 0; i < 16; i++) {
    const sx = ((i * 97) % 260) + 310;
    const sy = 70 + ((i * 53) % 150);
    const px = sx + Math.sin(t * 0.45 + i * 1.7) * 16;
    const py = sy + Math.cos(t * 0.38 + i * 2.3) * 11;
    const a = 0.16 + 0.2 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1));
    ctx.fillStyle = `rgba(255,236,180,${a})`;
    ctx.fillRect(Math.round(px), Math.round(py), i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
  }
  // fireflies near the plants
  for (let i = 0; i < 5; i++) {
    const px = 348 + Math.sin(t * 0.7 + i * 2.1) * 22 + i * 5;
    const py = 128 + Math.cos(t * 0.9 + i * 1.3) * 14 + i * 3;
    const a = 0.35 + 0.35 * Math.sin(t * 2.2 + i);
    ctx.fillStyle = `rgba(214,240,160,${Math.max(0, a)})`;
    ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
  }
  ctx.restore();
}

function drawHoverHint(ctx, text, x, y) {
  if (!text) return;
  ctx.save();
  ctx.font = '800 8px Nunito, system-ui, sans-serif';
  const w = Math.round(ctx.measureText(text).width) + 12;
  const bx = Math.round(clamp(x - w / 2, 4, VIEW_W - w - 4));
  const by = Math.round(clamp(y, 4, VIEW_H - 22));
  ctx.fillStyle = 'rgba(13,21,21,0.9)';
  ctx.fillRect(bx - 1, by - 1, w + 2, 17);
  ctx.fillStyle = '#2b3c38';
  ctx.fillRect(bx, by, w, 15);
  ctx.fillStyle = '#e6efcf';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + w / 2, by + 8);
  ctx.restore();
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

export function renderWorld(ctx, state, fx, t, hover = {}) {
  if (!backgrounds) initRenderer();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.drawImage(backgrounds[state.zone === 'shelter' ? 'shelter' : 'alley'], 0, 0);
  if (state.zone !== 'shelter') ambient(ctx, t);

  // ground-level interactive objects
  drawBowl(ctx, 'food', BOWLS.food, state, t, hover.bowl === 'food');
  drawBowl(ctx, 'water', BOWLS.water, state, t, hover.bowl === 'water');
  drawNurseryBoxBack(ctx, NURSERY_BOX, state, t);
  for (const d of state.donations) drawDonation(ctx, d, t, hover.donationId === d.id);
  for (const m of state.mice) drawMouse(ctx, m, t);

  // depth-sorted sprites and shelter fronts
  const drawables = [];
  for (const c of state.cats) {
    if (!state.cats.includes(c)) continue;
    drawables.push({
      y: c.y,
      draw: () => drawCat(ctx, c, t, {
        selected: state.selectedId === c.id,
        hovered: hover.catId === c.id,
      }),
    });
  }
  for (const p of state.pendingArrivals || []) {
    const c = p?.cat;
    if (!c) continue;
    drawables.push({
      y: c.y,
      draw: () => drawCat(ctx, c, t, {
        selected: false,
        hovered: hover.pendingId === p.id,
      }),
    });
  }
  for (const trip of state.fosterTrips || []) {
    if (trip.cat) drawables.push({ y: trip.cat.y, draw: () => drawCat(ctx, trip.cat, t, {}) });
    if (trip.caregiver) drawables.push({ y: trip.caregiver.y, draw: () => drawVisitor(ctx, trip.caregiver, t) });
  }
  for (const v of state.visitors) {
    drawables.push({ y: v.y, draw: () => drawVisitor(ctx, v, t) });
  }
  for (const spot of SLEEP_SPOTS) {
    drawables.push({ y: spot.y + 6, draw: () => drawShelterFront(ctx, spot, t) });
  }
  drawables.push({
    y: NURSERY_BOX.y + NURSERY_BOX.h / 2,
    draw: () => drawNurseryBoxFront(ctx, NURSERY_BOX, state, t),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // particles over sprites (hearts, sparkles, floating pickups)
  if (fx && fx.particles) for (const p of fx.particles) drawParticle(ctx, p, t);

  // speech bubbles & name tags
  for (const c of state.cats) {
    if (!state.cats.includes(c)) continue;
    const jump = c.anim.jumpY || 0;
    const top = c.y - jump - catTopOffset(c);
    let labelY = top - 6;
    if (c.bubble && c.bubbleTimer > 0) {
      drawBubble(ctx, c.x, labelY, c.bubble, 'cream');
      labelY -= 16;
    }
    const selected = state.selectedId === c.id;
    const hovered = hover.catId === c.id;
    if (selected) drawNameTag(ctx, c.x, labelY, c.name, actionLabel(c), true);
    else if (hovered) drawNameTag(ctx, c.x, labelY, c.name, '', false);
  }
  for (const p of state.pendingArrivals || []) {
    const c = p?.cat;
    if (!c) continue;
    const top = c.y - (c.anim?.jumpY || 0) - catTopOffset(c);
    let labelY = top - 6;
    drawBubble(ctx, c.x, labelY, '?', 'cream');
    labelY -= 16;
    drawNameTag(ctx, c.x, labelY, `${c.name} · waiting`, '', false);
  }
  for (const trip of state.fosterTrips || []) {
    if (!trip.cat || !trip.caregiver) continue;
    const c = trip.cat;
    if (c.bubble && c.bubbleTimer > 0) drawBubble(ctx, c.x, c.y - catTopOffset(c) - 6, c.bubble, 'cream');
    drawNameTag(ctx, trip.caregiver.x, trip.caregiver.y - 36, trip.caregiver.name, '', false);
  }
  for (const v of state.visitors) {
    const top = v.y - (v.crouch > 0.4 ? 28 : 40);
    if (v.bubble && v.bubbleTimer > 0) drawBubble(ctx, v.x, top - 4, v.bubble, 'cream');
  }

  // hover hints
  if (hover.donation) {
    const d = hover.donation;
    drawHoverHint(ctx, d.type === 'food' ? 'Click to collect food bag' : `Click to collect $${d.amount}`, d.x, d.y - 34);
  }
  if (hover.bowl) {
    const b = BOWLS[hover.bowl];
    const hint = hover.bowl === 'food' ? 'Click to refill food bowl' : 'Click to refill water bowl';
    drawHoverHint(ctx, hint, b.x, b.y - 36);
  }
  if (hover.pending) {
    const c = hover.pending.cat;
    drawHoverHint(ctx, 'Click to accept or foster', c.x, c.y - catTopOffset(c) - 42);
  }
  if (hover.catId && !state.visitors.some(v => v.state === 'waiting')) {
    // subtle: already have name tag
  }
}
