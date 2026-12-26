// ============================================================
// CAT WORLD · shelter.js
// Zone 2 (Refugio) state helpers: litter boxes, accidents,
// cleaning, click training, toys and zone transfers.
// ============================================================
import {
  ZONE_IDS, zoneBounds, clampToZone, LITTER_BOXES, SHELTER, SHELTER_CARRIER, SHELTER_ENTRANCE,
  LITTER_TRAINING, clamp, rnd, uid, pick,
} from './config.js';
import { catById, addLog, addNotification, notifyEvent, syncRecord } from './state.js';
import { bubble, note, sound, sparkles, floatText } from './fx.js';

export function getLitterBox(state, id) {
  return (state.shelter?.litterBoxes || []).find(b => b.id === id) || null;
}

export function litterBoxDirty(box) {
  return !!(box && (box.waste > 0 || box.cleanliness < 99));
}

export function cleanLitterBox(state, id, fx) {
  const box = getLitterBox(state, id);
  if (!box) return false;
  if (!litterBoxDirty(box)) {
    note(fx, `${box.name} is already clean.`, 'soft');
    return false;
  }
  const hadWaste = box.waste;
  box.waste = 0;
  box.cleanliness = 100;
  box.lastCleanedAt = state.elapsed;
  sparkles(fx, box.x, box.y - 4, 7, '#d9ec9b');
  floatText(fx, box.x, box.y - 18, 'clean!', '#d9ec9b');
  addLog(state, '🧹', `You cleaned the ${box.name}${hadWaste ? ` and removed ${hadWaste} waste${hadWaste > 1 ? 's' : ''}` : ''}. Fresh litter is ready.`);
  note(fx, `${box.name[0].toUpperCase() + box.name.slice(1)} is clean and ready for the cats.`, 'soft');
  sound(fx, 'click');
  return true;
}

export function cleanMess(state, id, fx) {
  const list = state.shelter?.messes || [];
  const idx = list.findIndex(m => m.id === id);
  if (idx < 0) return false;
  const [mess] = list.splice(idx, 1);
  sparkles(fx, mess.x, mess.y - 3, 6, '#d9ec9b');
  floatText(fx, mess.x, mess.y - 16, 'cleaned!', '#d9ec9b');
  addLog(state, '🧹', 'You cleaned up an outside accident in the shelter.');
  note(fx, 'Accident cleaned up. The shelter floor is fresh again.', 'soft');
  sound(fx, 'click');
  return true;
}

export function addLitterWaste(state, boxId, cat) {
  const box = getLitterBox(state, boxId);
  if (!box) return null;
  box.waste = clamp((box.waste || 0) + 1, 0, 5);
  box.cleanliness = clamp(100 - box.waste * 24, 0, 100);
  if (box.waste === 5) {
    addLog(state, '🧺', `The ${box.name} is getting very full — clean it soon or cats may avoid it.`);
  }
  return box;
}

export function addOutsideMess(state, x, y, cat) {
  if (!state.shelter) state.shelter = { litterBoxes: [], messes: [], toyPulses: {} };
  if (!Array.isArray(state.shelter.messes)) state.shelter.messes = [];
  const pos = clampToZone('shelter', x, y);
  const mess = {
    id: uid('mess'), x: pos.x, y: pos.y,
    catId: cat?.id || null, createdAt: state.elapsed, zone: 'shelter',
  };
  state.shelter.messes.push(mess);
  if (state.shelter.messes.length > 12) state.shelter.messes.shift();
  return mess;
}

// Clicking a cat while it is relieving itself outside the box interrupts the
// behavior and teaches it (persistent, incremental training + cooldown).
export function trainOutsideAccident(state, catId, fx) {
  const cat = catById(state, catId);
  if (!cat || cat.action !== 'outside_accident') return false;
  const gain = LITTER_TRAINING.correctionGain;
  const before = cat.litterTraining || 0;
  cat.litterTraining = clamp(before + gain, 0, LITTER_TRAINING.maxTraining);
  cat.accidentCooldown = Math.max(cat.accidentCooldown || 0, LITTER_TRAINING.correctionCooldown);
  cat.toiletCooldown = Math.max(cat.toiletCooldown || 0, 12);
  cat.action = 'idle';
  cat.actionTimer = rnd(1.4, 2.4);
  cat.targetId = null;
  cat.sleepSpotId = null;
  cat.anim.crouch = 0;
  cat.anim.shock = 0.9;
  bubble(cat, '!', 1.6);
  const pct = Math.round(cat.litterTraining * 100);
  floatText(fx, cat.x, cat.y - 20, `training ${pct}%`, '#d9ec9b');
  addLog(state, '🎓', `You gently interrupted ${cat.name} and guided them to the litter box. Litter training ${pct}% (they will be less likely to repeat it, especially for a while).`);
  note(fx, `${cat.name} was guided to the litter box. Training improved to ${pct}%.`, 'soft');
  sound(fx, 'reject');
  syncRecord(state, cat);
  return true;
}

export function chooseLitterBox(state, cat) {
  const boxes = state.shelter?.litterBoxes || [];
  if (!boxes.length) return null;
  let best = null, bestScore = Infinity;
  for (const box of boxes) {
    const dirtyPenalty = (box.cleanliness < LITTER_TRAINING.boxDirtyThreshold ? 140 : 0) + (box.waste || 0) * 18;
    const score = Math.hypot(box.x - cat.x, box.y - cat.y) + dirtyPenalty;
    if (score < bestScore) { bestScore = score; best = box; }
  }
  return best;
}

export function shouldHaveAccident(state, cat) {
  // A correction gives a temporary guaranteed litter-box preference.
  if ((cat.accidentCooldown || 0) > 0) return false;
  const boxes = state.shelter?.litterBoxes || [];
  if (!boxes.length) return true;
  const clean = boxes.some(b => b.cleanliness >= LITTER_TRAINING.boxDirtyThreshold && b.waste < 4);
  const training = clamp(cat.litterTraining || 0, 0, 1);
  let chance = LITTER_TRAINING.baseAccidentChance * (1 - training * 0.82);
  if (!clean) chance += LITTER_TRAINING.dirtyWastePenalty * 2.4;
  else if (boxes.every(b => b.cleanliness < 55)) chance += LITTER_TRAINING.dirtyWastePenalty;
  // Bold / independent cats are a little more likely to test boundaries.
  chance += ((cat.personality?.bold || 0) - 0.5) * 0.05;
  if (cat.ageDays < 3) chance += 0.05;
  return Math.random() < clamp(chance, 0.01, 0.55);
}

export function pickAccidentSpot(state, cat) {
  const b = zoneBounds('shelter');
  let best = null, bestScore = -Infinity;
  for (let i = 0; i < 9; i++) {
    const p = { x: rnd(b.x1 + 18, b.x2 - 18), y: rnd(b.y1 + 18, b.y2 - 18) };
    let score = rnd(0, 10);
    for (const box of state.shelter?.litterBoxes || []) {
      score += Math.min(30, Math.hypot(p.x - box.x, p.y - box.y) * 0.2);
    }
    if (Math.hypot(p.x - SHELTER_CARRIER.x, p.y - SHELTER_CARRIER.y) < 38) score -= 18;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best || { x: cat.x + 16, y: cat.y + 8 };
}

export function pulseToy(state, toyId) {
  if (!state.shelter) state.shelter = { litterBoxes: [], messes: [], toyPulses: {} };
  if (!state.shelter.toyPulses) state.shelter.toyPulses = {};
  state.shelter.toyPulses[toyId] = state.elapsed;
}

export function toyIsActive(state, toyId, cats = []) {
  if ((state.shelter?.toyPulses?.[toyId] || -99) > state.elapsed - 1.2) return true;
  return cats.some(c => c.zone === 'shelter' && c.action === 'play' && c.playToyId === toyId)
    || state.cats.some(c => c.zone === 'shelter' && c.action === 'play' && c.playToyId === toyId);
}

export function interactWithToy(state, toyId, fx) {
  pulseToy(state, toyId);
  const names = { 'feather-wand': 'feather wand', 'crinkle-ball': 'crinkle ball', 'play-tunnel': 'play tunnel' };
  const label = names[toyId] || 'toy';
  const toy = (state.zone === 'shelter' ? (state.__toyLookup || null) : null);
  note(fx, `You wiggled the ${label}. Playful cats nearby may come to investigate!`, 'soft');
  sound(fx, 'click');
  return true;
}

export function moveCatToZone(state, catId, zone, fx) {
  if (!ZONE_IDS.includes(zone)) return false;
  const cat = catById(state, catId);
  if (!cat || cat.zone === zone) return false;
  if (['adopt_follow', 'mating', 'mate_approach', 'pet', 'adopt_wait', 'outside_accident', 'use_litter'].includes(cat.action)) {
    note(fx, `${cat.name} is busy right now and can't move zones.`, 'soft');
    return false;
  }
  cat.zone = zone;
  cat.action = 'arrival';
  cat.actionTimer = 6;
  cat.targetId = null;
  cat.sleepSpotId = null;
  cat.moving = false;
  cat.anim.crouch = 0;
  if (zone === 'shelter') {
    cat.x = SHELTER_CARRIER.x + rnd(-4, 4);
    cat.y = SHELTER_CARRIER.y + 4;
    cat.targetX = rnd(SHELTER.x1 + 60, SHELTER.x2 - 60);
    cat.targetY = rnd(SHELTER.y1 + 50, SHELTER.y2 - 30);
    addLog(state, '🏠', `${cat.name} walked through the shelter door and is exploring the new shelter.`);
    notifyEvent(state, fx, '🏠', `${cat.name} moved into the Shelter (Refugio).`, 'zone', 'soft', { catId: cat.id });
  } else {
    const b = zoneBounds('alley');
    cat.x = 76; cat.y = 286;
    cat.targetX = rnd(b.x1 + 80, b.x2 - 80);
    cat.targetY = rnd(b.y1 + 50, b.y2 - 40);
    addLog(state, '🌃', `${cat.name} left the shelter and walked back into the alley.`);
    notifyEvent(state, fx, '🌃', `${cat.name} moved back to the Alley.`, 'zone', 'soft', { catId: cat.id });
  }
  syncRecord(state, cat);
  // Any visitor waiting for this cat should refresh their choice.
  for (const v of state.visitors || []) {
    if (v.targetCatId === cat.id && v.state === 'waiting') {
      v.targetCatId = null; v.state = 'browse'; v.timer = 0;
    }
  }
  return true;
}
