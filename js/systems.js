// ============================================================
// CAT WORLD · systems.js
// Mice, donations, bowls, arrivals, reproduction and update loop.
// ============================================================
import {
  ALLEY, BOWLS, BURROWS, LANDMARKS, DONATION_SPOTS, ENTRANCES, MAX_CATS, UPGRADES,
  BREEDS, PURE_BREED_IDS, ORIGINS, WORLD_DAY_SECONDS, VIEW_W, VIEW_H,
  FOSTER_CAREGIVERS, FOSTER_HOMES, SKIN_TONES, HAIR_COLORS, SHIRT_COLORS, PANTS_COLORS,
  clamp, rnd, rndInt, pick, chance, weighted, lerpAngle, uid, ageGroup, ageLabel,
  clockParts, dayNumberAt, growthStageOf,
} from './config.js';
import { randomGenome, breedGenome } from './genetics.js';
import {
  catById, addCat, addLog, uniqueCatName, makeCat, syncRecord,
  createRecordFromCat, archiveFoster, describeCondition, addNotification, notifyEvent,
  hasNewbornKittens, isPregnant, getNewbornKittens,
} from './state.js';
import { bubble, note, sound, floatText, droplets, crumbs, sparkles, hearts } from './fx.js';
import { updateCat } from './cat-actions.js';
import { changeAffinity, triggerNearbySurprise } from './cat-core.js';
import { updateVisitors } from './visitors.js';

// ---------------- mice ----------------
export function updateMice(state, dt) {
  for (const mouse of state.mice) {
    if (mouse.state === 'hidden') {
      mouse.hiddenTimer -= dt;
      if (mouse.hiddenTimer <= 0) {
        const b = BURROWS[mouse.burrow];
        mouse.x = b.x + rnd(-5, 5); mouse.y = b.y + rnd(-5, 5);
        mouse.state = 'wander'; mouse.timer = rnd(1.4, 3.8);
        mouse.targetX = clamp(b.x + rnd(-26, 26), 42, 600);
        mouse.targetY = clamp(b.y + rnd(-20, 20), 125, 378);
        mouse.facing = rnd(-Math.PI, Math.PI);
      }
      continue;
    }
    const b = BURROWS[mouse.burrow];
    // threats: a stalking hunter or any nearby awake cat
    let threat = false;
    for (const c of state.cats) {
      if (c.action === 'sleep' || c.action === 'adopt_follow' || c.action === 'pet') continue;
      const d = Math.hypot(c.x - mouse.x, c.y - mouse.y);
      if (c.targetId === mouse.id && (c.action === 'hunt_stalk' || c.action === 'hunt_pounce') && d < 24) threat = true;
      if (d < 15) threat = true;
      if (threat) break;
    }
    if (mouse.state !== 'flee' && threat) {
      mouse.state = 'flee'; mouse.targetX = b.x; mouse.targetY = b.y; mouse.timer = 3.2;
    }
    if (mouse.state === 'flee') {
      const dx = b.x - mouse.x, dy = b.y - mouse.y, len = Math.hypot(dx, dy) || 1;
      mouse.facing = lerpAngle(mouse.facing, Math.atan2(dy, dx), clamp(dt * 14, 0, 1));
      const step = Math.min(len, 36 * dt);
      mouse.x += (dx / len) * step; mouse.y += (dy / len) * step;
      mouse.walkPhase += dt * 18;
      if (len < 7) {
        mouse.state = 'hidden'; mouse.hiddenTimer = rnd(8, 16);
        mouse.x = b.x; mouse.y = b.y;
      }
    } else {
      mouse.timer -= dt;
      const dx = mouse.targetX - mouse.x, dy = mouse.targetY - mouse.y, len = Math.hypot(dx, dy);
      if (len < 3 || mouse.timer <= 0) {
        if (chance(0.86)) {
          mouse.targetX = clamp(b.x + rnd(-42, 42), 40, 600);
          mouse.targetY = clamp(b.y + rnd(-32, 32), 125, 378);
          mouse.timer = rnd(1.6, 4.2);
        } else {
          mouse.state = 'hidden'; mouse.hiddenTimer = rnd(2.2, 5);
        }
      } else {
        mouse.facing = lerpAngle(mouse.facing, Math.atan2(dy, dx), clamp(dt * 7, 0, 1));
        const step = Math.min(len, 13 * dt);
        mouse.x += (dx / len) * step; mouse.y += (dy / len) * step;
        mouse.walkPhase += dt * 7;
      }
    }
  }
}

// ---------------- donations & resources ----------------
function nearestPlaceName(x, y) {
  let best = LANDMARKS[0], bestD = Infinity;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - x, lm.y - y);
    if (d < bestD) { bestD = d; best = lm; }
  }
  return best.name.toLowerCase();
}

function spawnDonation(state, fx) {
  if (state.donations.length >= 5) return null;
  const busySpots = state.donations.map(d => d.x + ',' + d.y);
  const free = DONATION_SPOTS.filter(s => !busySpots.includes(s.x + ',' + s.y) && state.cats.every(c => Math.hypot(c.x - s.x, c.y - s.y) > 18));
  const spot = pick(free.length ? free : DONATION_SPOTS);
  const type = chance(0.58) ? 'food' : 'money';
  const amount = type === 'food' ? 1 : rndInt(4, 12);
  const d = {
    id: uid('don'), type, amount, x: spot.x + rnd(-5, 5), y: spot.y + rnd(-4, 4),
    life: 72, createdAt: state.elapsed,
  };
  state.donations.push(d);
  const place = nearestPlaceName(d.x, d.y);
  const text = type === 'food'
    ? `A food donation appeared near the ${place} — click it to collect!`
    : `A money donation appeared near the ${place} — click it to collect!`;
  addLog(state, type === 'food' ? '🥫' : '💵', text);
  addNotification(state, type === 'food' ? '🥫' : '💵', text, 'donation');
  note(fx, text, 'gold');
  sound(fx, 'donation');
  return d;
}

function updateDonations(state, dt, fx) {
  if (state.elapsed >= state.nextDonationAt) {
    spawnDonation(state, fx);
    state.nextDonationAt = state.elapsed + rnd(17, 29);
  }
  for (const d of state.donations) d.life -= dt;
  state.donations = state.donations.filter(d => d.life > 0);
}

export function collectDonation(state, id, fx) {
  const idx = state.donations.findIndex(d => d.id === id);
  if (idx < 0) return false;
  const d = state.donations[idx];
  state.donations.splice(idx, 1);
  if (d.type === 'food') {
    state.resources.foodBags += d.amount;
    floatText(fx, d.x, d.y - 14, `+${d.amount} food bag`, '#f3d18d');
    const text = `Collected ${d.amount} food bag${d.amount > 1 ? 's' : ''}! Refill the food bowl when you're ready.`;
    note(fx, text, 'gold');
    addLog(state, '🥫', `You collected ${d.amount} food bag${d.amount > 1 ? 's' : ''} from a donation.`);
    addNotification(state, '🥫', text, 'donation');
  } else {
    state.resources.money += d.amount;
    floatText(fx, d.x, d.y - 14, `+$${d.amount}`, '#d9ec9b');
    const text = `Collected $${d.amount} for alley improvements!`;
    note(fx, text, 'gold');
    addLog(state, '💵', `You collected a $${d.amount} donation for the alley.`);
    addNotification(state, '💵', text, 'donation');
  }
  sparkles(fx, d.x, d.y - 6, 5, d.type === 'food' ? '#f3d18d' : '#d9ec9b');
  sound(fx, 'pickup');
  return true;
}

export function refillWater(state, fx) {
  if (state.resources.waterBowl >= 99.5) { note(fx, 'The water bowl is already full.', 'soft'); return false; }
  state.resources.waterBowl = 100;
  const b = BOWLS.water;
  for (let i = 0; i < 8; i++) droplets(fx, b.x + rnd(-12, 12), b.y + rnd(-6, 4));
  addLog(state, '💧', 'You filled the water bowl with fresh, cool water.');
  note(fx, 'Fresh water is ready in the blue bowl!', 'soft');
  sound(fx, 'water');
  return true;
}

export function fillFood(state, fx) {
  if (state.resources.foodBowl >= 99.5) { note(fx, 'The food bowl is already full.', 'soft'); return false; }
  if (state.resources.foodBags <= 0) { note(fx, 'No food bags yet — collect a food donation from the alley first.', 'soft'); return false; }
  state.resources.foodBags--;
  state.resources.foodBowl = 100;
  const b = BOWLS.food;
  for (let i = 0; i < 8; i++) crumbs(fx, b.x + rnd(-12, 12), b.y + rnd(-5, 4));
  addLog(state, '🥣', 'You refilled the food bowl. A delicious smell drifts across the alley.');
  note(fx, 'Food bowl refilled! Hungry cats will find it soon.', 'gold');
  sound(fx, 'food');
  return true;
}

export function buyUpgrade(state, id, fx) {
  const item = UPGRADES[id];
  if (!item) return false;
  if (state.upgrades[id]) { note(fx, 'That improvement is already installed.', 'soft'); return false; }
  if (state.resources.money < item.price) { note(fx, `You need $${item.price} for ${item.name}.`, 'soft'); return false; }
  state.resources.money -= item.price;
  state.upgrades[id] = true;
  addLog(state, item.icon, `Alley improvement installed: ${item.name}.`);
  note(fx, `${item.name} installed! ${item.desc}`, 'gold');
  sound(fx, 'buy');
  return true;
}

// ---------------- spontaneous arrivals & player decisions ----------------
function arrivalOrigin(forceKitten, forceAdult) {
  if (forceKitten) return ORIGINS.find(o => o.id === 'kitten');
  if (forceAdult) {
    return weighted([
      { v: ORIGINS.find(o => o.id === 'stray'), w: 42 },
      { v: ORIGINS.find(o => o.id === 'abandoned'), w: 18 },
      { v: ORIGINS.find(o => o.id === 'lost'), w: 15 },
      { v: ORIGINS.find(o => o.id === 'hungry'), w: 15 },
      { v: ORIGINS.find(o => o.id === 'purebred'), w: 10 },
    ]);
  }
  return weighted([
    { v: ORIGINS.find(o => o.id === 'stray'), w: 28 },
    { v: ORIGINS.find(o => o.id === 'abandoned'), w: 16 },
    { v: ORIGINS.find(o => o.id === 'lost'), w: 14 },
    { v: ORIGINS.find(o => o.id === 'hungry'), w: 14 },
    { v: ORIGINS.find(o => o.id === 'kitten'), w: 15 },
    { v: ORIGINS.find(o => o.id === 'purebred'), w: 13 },
  ]);
}

function makeArrivalCat(state, entrance, opts = {}) {
  const origin = opts.origin || arrivalOrigin(opts.forceKitten, opts.forceAdult);
  let breed = opts.breed;
  if (!breed) breed = origin.id === 'purebred' || chance(0.27) ? pick(PURE_BREED_IDS) : 'mixed';
  const genome = breed === 'mixed' ? randomGenome() : breedGenome(breed);
  let ageDays;
  if (opts.forceKitten || origin.id === 'kitten') ageDays = rnd(1.05, 2.65);
  else if (opts.forceAdult) ageDays = rnd(35, 680);
  else ageDays = chance(0.14) ? rnd(1.05, 2.65) : rnd(28, 760);
  const sex = opts.sex || (chance(0.5) ? 'f' : 'm');
  const cat = makeCat({
    name: uniqueCatName(state), sex, breed, genome, gen: opts.gen ?? 0, ageDays,
    birthDay: state.day - Math.floor(ageDays),
    origin: origin.id, arrivedAtDay: state.day,
    x: entrance.x + rnd(-7, 7), y: entrance.y + rnd(-7, 7),
    action: 'arrival', actionTimer: 8,
    targetX: clamp(entrance.inside.x + rnd(-30, 30), ALLEY.x1 + 16, ALLEY.x2 - 16),
    targetY: clamp(entrance.inside.y + rnd(-22, 22), ALLEY.y1 + 12, ALLEY.y2 - 12),
    parents: opts.parents || [],
  });
  cat.facing = Math.atan2(entrance.inside.y - entrance.y, entrance.inside.x - entrance.x);
  cat.needs = {
    hunger: origin.id === 'hungry' ? rnd(68, 86) : rnd(26, 55),
    thirst: rnd(24, 58), fatigue: rnd(14, 46), boredom: rnd(28, 60),
    loneliness: rnd(28, 56), libido: ageDays >= 3 ? rnd(12, 38) : 0,
  };
  cat.arrivalExplore = true;
  return { cat, origin, breed };
}

function fillOriginText(template, cat, entrance, breed) {
  return template
    .replace('{name}', cat.name)
    .replace('{gate}', entrance.name)
    .replace('{breed}', BREEDS[breed]?.name || cat.breedName);
}

function makePending(state, cat, origin, entrance, breach, groupId, fx) {
  const originText = fillOriginText(origin.text, cat, entrance, breach);
  const condition = describeCondition(cat, origin.id);
  const pending = {
    id: uid('pending'),
    catId: cat.id,
    cat,
    originId: origin.id,
    originLabel: origin.label,
    originText,
    entranceId: entrance.id,
    condition,
    queuedAt: state.elapsed,
    groupId: groupId || null,
  };
  state.pendingArrivals.push(pending);
  const age = cat.ageDays < 3 ? ageLabel(cat.ageDays) : Math.floor(cat.ageDays) + ' days';
  const text = `${cat.name}, a ${cat.sex === 'f' ? 'female' : 'male'} ${cat.breedName} (${age} old), arrived through the ${entrance.name}. Accept them into the alley or send them to foster care.`;
  addNotification(state, '🐾', text, 'arrival', {
    pendingId: pending.id, catId: cat.id, tone: 'gold',
  });
  note(fx, `${cat.name} arrived and is waiting for your decision.`, 'gold');
  return pending;
}

export function spawnArrivalGroup(state, fx) {
  const occupied = state.cats.length + state.pendingArrivals.length;
  if (occupied >= MAX_CATS) return [];
  const entrance = pick(ENTRANCES);
  const room = MAX_CATS - occupied;
  const pair = room >= 2 && chance(0.3);
  const pending = [];

  if (pair && chance(0.45)) {
    // mother + kitten
    const groupId = uid('group');
    const momInfo = makeArrivalCat(state, entrance, { forceAdult: true, sex: 'f', origin: originForMother() });
    const kidInfo = makeArrivalCat(state, entrance, { forceKitten: true, gen: 1 });
    const mom = momInfo.cat, kid = kidInfo.cat;
    kid.motherId = mom.id; kid.parents = [mom.id, null];
    kid.x = clamp(mom.x + 11, 10, 630); kid.y = clamp(mom.y + 7, 110, 395);
    kid.targetX = clamp(entrance.inside.x + rnd(2, 28), ALLEY.x1 + 16, ALLEY.x2 - 16);
    kid.targetY = clamp(entrance.inside.y + rnd(-4, 22), ALLEY.y1 + 12, ALLEY.y2 - 12);
    mom.relationships[kid.id] = 65; kid.relationships[mom.id] = 72;
    mom.childrenIds = [kid.id];
    pending.push(makePending(state, mom, momInfo.origin, entrance, momInfo.breed, groupId, fx));
    pending.push(makePending(state, kid, kidInfo.origin, entrance, kidInfo.breed, groupId, fx));
    addLog(state, '🐾', `A mother cat, ${mom.name}, and her kitten ${kid.name} arrived through the ${entrance.name}. A decision is waiting.`);
  } else if (pair) {
    // two siblings
    const groupId = uid('sib');
    const parents = ['outside_' + groupId + '_a', 'outside_' + groupId + '_b'];
    const aInfo = makeArrivalCat(state, entrance, { parents });
    const bInfo = makeArrivalCat(state, entrance, { parents });
    const a = aInfo.cat, b = bInfo.cat;
    b.x = clamp(a.x + 12, 8, 632); b.y = clamp(a.y + 8, 108, 396);
    b.targetX = clamp(a.targetX + 22, ALLEY.x1 + 16, ALLEY.x2 - 16);
    b.targetY = clamp(a.targetY + 18, ALLEY.y1 + 12, ALLEY.y2 - 12);
    a.siblingsIds = [b.id]; b.siblingsIds = [a.id];
    a.litterId = groupId; b.litterId = groupId;
    a.litterSize = 2; b.litterSize = 2;
    a.relationships[b.id] = 30; b.relationships[a.id] = 30;
    pending.push(makePending(state, a, aInfo.origin, entrance, aInfo.breed, groupId, fx));
    pending.push(makePending(state, b, bInfo.origin, entrance, bInfo.breed, groupId, fx));
    addLog(state, '🐾', `Two siblings, ${a.name} and ${b.name}, arrived together through the ${entrance.name}. A decision is waiting for each.`);
  } else {
    const info = makeArrivalCat(state, entrance, {});
    const cat = info.cat;
    pending.push(makePending(state, cat, info.origin, entrance, info.breed, null, fx));
    addLog(state, info.origin.icon, fillOriginText(info.origin.text, cat, entrance, info.breed));
  }
  sound(fx, 'arrival');
  return pending.map(p => p.cat);
}

function originForMother() {
  return chance(0.6) ? ORIGINS.find(o => o.id === 'stray') : ORIGINS.find(o => o.id === 'abandoned');
}

function updateArrivals(state, dt, fx) {
  if (state.elapsed >= state.nextArrivalAt) {
    const occupied = state.cats.length + state.pendingArrivals.length;
    if (occupied < MAX_CATS) spawnArrivalGroup(state, fx);
    const after = state.cats.length + state.pendingArrivals.length;
    if (after >= MAX_CATS) state.nextArrivalAt = state.elapsed + rnd(28, 44);
    else if (state.pendingArrivals.length >= 2 || after >= 9) state.nextArrivalAt = state.elapsed + rnd(54, 88);
    else state.nextArrivalAt = state.elapsed + rnd(32, 52);
  }
}

export function acceptPendingArrival(state, pendingId, fx) {
  const idx = state.pendingArrivals.findIndex(p => p.id === pendingId || p.catId === pendingId);
  if (idx < 0) return false;
  if (state.cats.length >= MAX_CATS) {
    note(fx, 'The alley is full right now — send this arrival to foster care or wait for a space.', 'soft');
    return false;
  }
  const [p] = state.pendingArrivals.splice(idx, 1);
  const cat = p.cat;
  const entrance = ENTRANCES.find(e => e.id === p.entranceId) || ENTRANCES[0];
  cat.action = 'arrival';
  cat.actionTimer = 8;
  cat.arrivalExplore = true;
  cat.sleepSpotId = null;
  cat.x = entrance.x + rnd(-5, 5);
  cat.y = entrance.y + rnd(-5, 5);
  cat.targetX = clamp(entrance.inside.x + rnd(-28, 28), ALLEY.x1 + 16, ALLEY.x2 - 16);
  cat.targetY = clamp(entrance.inside.y + rnd(-20, 20), ALLEY.y1 + 12, ALLEY.y2 - 12);
  cat.facing = Math.atan2(entrance.inside.y - cat.y, entrance.inside.x - cat.x);
  cat.origin = p.originId || cat.origin;
  cat.arrivedAtDay = state.day;
  addCat(state, cat);
  const rec = syncRecord(state, cat);
  const cp = clockParts(state.elapsed);
  rec.arrivalDecision = 'accepted';
  rec.arrivalDecisionDay = state.day;
  rec.condition = p.condition;
  rec.originText = p.originText;
  rec.arrivalHistory = Array.isArray(rec.arrivalHistory) ? rec.arrivalHistory : [];
  rec.arrivalHistory.push({
    type: 'accepted', day: cp.day, time: cp.text, at: state.elapsed,
    origin: cat.origin, entrance: entrance.name,
    text: `Arrived through the ${entrance.name}. Accepted into the alley by the player.`,
  });
  notifyEvent(state, fx, '✅', `${cat.name} was accepted into the alley and is now exploring. Welcome, ${cat.name}!`, 'arrival-decision', 'gold', { catId: cat.id });
  sound(fx, 'meow');
  return true;
}

function makeCaregiver(name, cat) {
  const dir = chance(0.5) ? 1 : -1;
  return {
    id: uid('caregiver'),
    name,
    familyName: '',
    personality: { id: 'gentle', label: 'Foster caregiver', icon: '🤝', blurb: 'A patient foster caregiver.' },
    appearance: {
      skin: pick(SKIN_TONES), hair: pick(HAIR_COLORS), shirt: pick(SHIRT_COLORS),
      pants: pick(PANTS_COLORS), hairStyle: pick(['short', 'bob', 'long', 'bun', 'cap']),
      accessory: pick(['none', 'scarf', 'glasses', 'bag', 'hat']),
    },
    x: clamp(cat.x + dir * 18, 28, 612),
    y: cat.y + 2,
    facing: dir > 0 ? Math.PI : 0,
    dir,
    state: 'greet',
    timer: 1.6,
    walkPhase: rnd(0, 6),
    moving: false,
    crouch: 0,
    bubble: null,
    bubbleTimer: 0,
  };
}

export function fosterPendingArrival(state, pendingId, fx) {
  const idx = state.pendingArrivals.findIndex(p => p.id === pendingId || p.catId === pendingId);
  if (idx < 0) return false;
  const [p] = state.pendingArrivals.splice(idx, 1);
  const cat = p.cat;
  const entrance = ENTRANCES.find(e => e.id === p.entranceId) || ENTRANCES[0];
  const home = pick(FOSTER_HOMES);
  const caregiverName = pick(FOSTER_CAREGIVERS);
  const reason = 'Temporary foster care arranged after arriving in the alley; all needs will be looked after.';
  const { record, entry } = archiveFoster(state, cat, {
    home, caregiver: caregiverName, condition: p.condition, reason, entryOrigin: 'arrival decision',
  });
  record.arrivalDecision = 'foster';
  record.arrivalDecisionDay = state.day;
  record.originText = p.originText;
  record.condition = p.condition;
  // Small departure sequence with a caregiver leading the cat out.
  const caregiver = makeCaregiver(caregiverName, cat);
  const exit = entrance.id === 'west' ? { x: -30, y: 286 }
    : entrance.id === 'east' ? { x: VIEW_W + 30, y: 232 }
      : { x: 432, y: VIEW_H + 30 };
  const trip = {
    id: uid('fostertrip'),
    cat: { ...cat, anim: { ...cat.anim }, needs: { ...cat.needs }, relationships: undefined, bubble: '♥', bubbleTimer: 2.4, action: 'adopt_follow' },
    caregiver,
    home,
    entranceId: entrance.id,
    exit,
    stage: 'greet',
    timer: 1.5,
  };
  if (!Array.isArray(state.fosterTrips)) state.fosterTrips = [];
  state.fosterTrips.push(trip);
  const text = `${cat.name} is on the way to foster care with ${caregiverName} at the ${home}. They will be kept safe, warm and cared for.`;
  notifyEvent(state, fx, '🤝', text, 'foster', 'soft', { catId: cat.id, fosterEntryId: entry.id });
  hearts(fx, cat.x, cat.y - 12, 4, 12);
  sound(fx, 'purr');
  return true;
}

export function updateFosterTrips(state, dt, fx) {
  if (!Array.isArray(state.fosterTrips) || !state.fosterTrips.length) return;
  for (const trip of [...state.fosterTrips]) {
    const cg = trip.caregiver, cat = trip.cat;
    if (trip.stage === 'greet') {
      trip.timer -= dt;
      cg.crouch = 1; cg.state = 'pet'; cg.moving = false;
      cg.dir = cat.x < cg.x ? -1 : 1;
      cg.facing = cg.dir < 0 ? Math.PI : 0;
      cat.moving = false;
      cat.action = 'pet';
      cat.facing = cat.x < cg.x ? 0 : Math.PI;
      const dx = cg.x - cat.x, len = Math.abs(dx);
      if (len > 22) cg.x += Math.sign(dx) * Math.min(len - 22, 42 * dt);
      if (chance(dt * 2.4)) hearts(fx, (cg.x + cat.x) / 2, Math.min(cg.y, cat.y) - 16, 1, 7);
      if (trip.timer <= 0) {
        trip.stage = 'leave';
        cg.crouch = 0; cg.state = 'leave'; cg.moving = true;
        cat.action = 'adopt_follow';
        cat.moving = true;
        addLog(state, '🚶', `${cg.name} is leading ${cat.name} safely to the ${trip.home}.`);
      }
      continue;
    }
    // Leaving the alley together toward the entrance.
    const dx = trip.exit.x - cg.x, dy = trip.exit.y - cg.y;
    const len = Math.hypot(dx, dy);
    cg.moving = true;
    if (len > 1) {
      const step = Math.min(len, 58 * dt);
      cg.x += (dx / len) * step; cg.y += (dy / len) * step;
      if (Math.abs(dx) > 0.5) cg.dir = dx < 0 ? -1 : 1;
      cg.facing = Math.atan2(dy, dx);
      cg.walkPhase += dt * 8.5;
    }
    const tx = cg.x - cg.dir * 20, ty = cg.y + 6;
    const cdx = tx - cat.x, cdy = ty - cat.y, clen = Math.hypot(cdx, cdy);
    if (clen > 1.5) {
      const step = Math.min(clen, 88 * dt);
      cat.x += (cdx / clen) * step; cat.y += (cdy / clen) * step;
      cat.facing = Math.atan2(cdy, cdx);
      cat.walkPhase += dt * 10;
      cat.moving = true;
    } else {
      cat.moving = false;
    }
    if (cat.bubbleTimer > 0) cat.bubbleTimer -= dt; else cat.bubble = null;
    const offscreen = cg.x < -28 || cg.x > VIEW_W + 28 || cg.y > VIEW_H + 28 || cg.y < -28;
    if (offscreen) {
      state.fosterTrips = state.fosterTrips.filter(t => t !== trip);
      addNotification(state, '🏠', `${cat.name} arrived safely at the ${trip.home} with ${cg.name}. Their identity, family tree and history are preserved.`, 'foster', { catId: cat.id });
    }
  }
}

// ---------------- reproduction ----------------
function areRelated(a, b) {
  if (a.motherId === b.id || a.fatherId === b.id || b.motherId === a.id || b.fatherId === a.id) return true;
  if (a.parents?.length && b.parents?.length) {
    for (const p of a.parents) if (p && b.parents.includes(p)) return true;
  }
  return false;
}

function geneticDiversity(a, b) {
  const loci = Object.keys(a.genome || {});
  if (!loci.length) return 0.5;
  let same = 0;
  for (const locus of loci) {
    const pa = a.genome[locus], pb = b.genome[locus];
    if (!pa || !pb) continue;
    const aSorted = pa.slice().sort().join('');
    const bSorted = pb.slice().sort().join('');
    if (aSorted === bSorted) same++;
  }
  return 0.45 + (1 - same / loci.length) * 0.5;
}

function compatibility(state, a, b) {
  const aff = (((a.relationships?.[b.id] || 0) + (b.relationships?.[a.id] || 0)) / 2);
  const socialSim = 1 - Math.abs(a.personality.social - b.personality.social) * 0.4;
  const affection = ((a.personality.affectionate || 0.5) + (b.personality.affectionate || 0.5)) / 2;
  const libido = ((a.needs.libido + b.needs.libido) / 2) / 100;
  const genetics = geneticDiversity(a, b);
  const related = areRelated(a, b);
  let total = clamp(aff / 60 * 0.28 + socialSim * 0.18 + affection * 0.14 + libido * 0.34 + genetics * 0.24 - (related ? 0.22 : 0), 0, 1);
  return { total, related, genetics };
}

function tryReproduction(state, female, fx) {
  if (state.cats.length >= MAX_CATS) return false;
  if (female.pregnancy || isPregnant(female) || hasNewbornKittens(state, female)) return false;
  if (growthStageOf(female) !== 'adult') return false;
  if (['sleep', 'go_sleep', 'eat', 'drink', 'fight', 'reconcile', 'pet', 'adopt_wait', 'adopt_follow', 'mating', 'mate_approach', 'arrival', 'go_nurse', 'nursing'].includes(female.action)) return false;
  const candidates = state.cats.filter(m =>
    m !== female && m.sex === 'm' && growthStageOf(m) === 'adult' && m.mateCooldown <= 0
    && m.needs.libido >= 40
    && !['sleep', 'go_sleep', 'eat', 'drink', 'fight', 'reconcile', 'pet', 'adopt_wait', 'adopt_follow', 'mating', 'mate_approach', 'arrival', 'go_nurse', 'nursing'].includes(m.action)
    && !isHunting(m));
  if (!candidates.length) return false;
  let best = null, bestCompat = null, bestScore = -1;
  for (const m of candidates) {
    const comp = compatibility(state, female, m);
    if (comp.total > bestScore) { bestScore = comp.total; best = m; bestCompat = comp; }
  }
  if (!best || bestScore < 0.42) return false;
  if (!chance(0.28 + bestScore * 0.62)) return false;
  female.action = 'mate_approach'; female.targetId = best.id; female.actionTimer = 11; female.litterDone = false;
  best.action = 'mate_approach'; best.targetId = female.id; best.actionTimer = 11; best.litterDone = false;
  female.anim.crouch = 0; best.anim.crouch = 0;
  bubble(female, '♥', 1.7); bubble(best, '♥', 1.7);
  changeAffinity(state, female, best, 5);
  addLog(state, '💗', `${female.name} and ${best.name} seem drawn to each other…`);
  note(fx, `${female.name} and ${best.name} are spending time together. 💗`, 'soft');
  sound(fx, 'purr');
  return true;
}
const isHunting = c => c.action.startsWith('hunt_');

function updateReproduction(state, dt, fx) {
  for (const c of [...state.cats]) {
    if (c.sex !== 'f' || c.mateCooldown > 0) continue;
    if (c.pregnancy || hasNewbornKittens(state, c) || growthStageOf(c) !== 'adult') continue;
    if (state.elapsed < c.nextReproCheck) continue;
    c.nextReproCheck = state.elapsed + rnd(60, 180);
    if (c.needs.libido >= 45) tryReproduction(state, c, fx);
  }
}

// ---------------- separation & main update ----------------
function separateCats(state) {
  const skip = new Set(['sleep', 'go_sleep', 'eat', 'go_eat', 'drink', 'go_drink', 'wait_food', 'beg_food', 'beg_drink', 'social', 'social_approach', 'fight', 'reconcile', 'mating', 'mate_approach', 'pet', 'adopt_wait', 'adopt_follow', 'arrival', 'play_chase', 'play', 'follow_parent', 'nursery_newborn', 'go_nurse', 'nursing']);
  for (let i = 0; i < state.cats.length; i++) {
    const a = state.cats[i];
    if (skip.has(a.action) || a.action.startsWith('hunt_')) continue;
    for (let j = i + 1; j < state.cats.length; j++) {
      const b = state.cats[j];
      if (skip.has(b.action) || b.action.startsWith('hunt_')) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0.1 && d < 13) {
        const push = (13 - d) * 0.5;
        const nx = dx / d, ny = dy / d;
        a.x = clamp(a.x - nx * push, ALLEY.x1, ALLEY.x2);
        a.y = clamp(a.y - ny * push, ALLEY.y1, ALLEY.y2);
        b.x = clamp(b.x + nx * push, ALLEY.x1, ALLEY.x2);
        b.y = clamp(b.y + ny * push, ALLEY.y1, ALLEY.y2);
      }
    }
  }
}

export function updateSimulation(state, dt, fx) {
  state.elapsed += dt;
  state.day = dayNumberAt(state.elapsed);

  for (const c of [...state.cats]) {
    if (state.cats.includes(c)) updateCat(state, c, dt, fx);
  }
  separateCats(state);
  updateMice(state, dt);
  updateDonations(state, dt, fx);
  updateArrivals(state, dt, fx);
  updateVisitors(state, dt, fx);
  updateFosterTrips(state, dt, fx);
  updateReproduction(state, dt, fx);

  if (state.upgrades.fountain) {
    state.resources.waterBowl = Math.min(100, state.resources.waterBowl + dt * 1.05);
  }
  state.resources.foodBowl = clamp(state.resources.foodBowl, 0, 100);
  state.resources.waterBowl = clamp(state.resources.waterBowl, 0, 100);
}
