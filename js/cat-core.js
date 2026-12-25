// ============================================================
// CAT WORLD · cat-core.js
// Cat movement helpers, need-based decision making and action starters.
// ============================================================
import {
  ALLEY, BOWLS, LANDMARKS, SLEEP_SPOTS, MAX_CATS, NURSERY_BOX, NURSING_SPOT,
  ageGroup, growthStageOf, clamp, lerpAngle,
  rnd, rndInt, pick, chance, weighted, hashStr, FUR_PALETTES,
} from './config.js';
import {
  catById, findSleepSpot, addLog, syncRecord, hasNewbornKittens,
} from './state.js';
import { bubble, note, sound, hearts, sparkles } from './fx.js';

export const isBusy = c => ['pet', 'adopt_wait', 'adopt_follow', 'mating', 'mate_approach', 'arrival', 'fight', 'reconcile', 'nursery_newborn', 'go_nurse', 'nursing'].includes(c.action)
  || c.action.startsWith('hunt_') || c.action.startsWith('play');

export const affinity = (a, b) => a.relationships?.[b.id] || 0;
export function changeAffinity(state, a, b, delta) {
  if (!a || !b || a === b) return;
  a.relationships[b.id] = clamp((a.relationships[b.id] || 0) + delta, -100, 100);
  b.relationships[a.id] = clamp((b.relationships[a.id] || 0) + delta * 0.8, -100, 100);
}

export function impulseJump(c, power = 1) {
  if (c.anim.jumpY <= 0.3) {
    const stage = growthStageOf(c);
    const agePower = stage === 'following' ? 0.55 : stage === 'independent' ? 0.78 : 1;
    c.anim.jumpY = 0.6 * agePower;
    c.anim.jumpV = 32 * power * agePower;
  }
}

export function faceToward(c, tx, ty, dt, speed = 9) {
  const ang = Math.atan2(ty - c.y, tx - c.x);
  c.facing = lerpAngle(c.facing, ang, clamp(dt * speed, 0, 1));
}

export function moveCat(state, c, tx, ty, dt, mult = 1, opts = {}) {
  const dx = tx - c.x, dy = ty - c.y;
  const len = Math.hypot(dx, dy);
  c.moving = false;
  if (len < 0.7) return true;
  faceToward(c, tx, ty, dt, opts.turnSpeed ?? 9);
  const stage = growthStageOf(c);
  let ageMult = 1;
  if (stage === 'following') ageMult = 0.64;
  else if (stage === 'independent') ageMult = 0.86;
  let sp = c.walkSpeed * mult * ageMult;
  if (c.pregnancy) {
    const prog = clamp(c.pregnancy.progress || 0, 0, 1);
    sp *= 1 - prog * 0.23;
  }
  if (c.needs.fatigue > 85) sp *= 0.82;
  if (opts.speed) sp = opts.speed * ageMult;
  const step = Math.min(len, sp * dt);
  let nx = c.x + (dx / len) * step;
  let ny = c.y + (dy / len) * step;
  if (opts.outside) {
    nx = clamp(nx, -34, 674);
    ny = clamp(ny, -14, 430);
  } else {
    nx = clamp(nx, ALLEY.x1, ALLEY.x2);
    ny = clamp(ny, ALLEY.y1, ALLEY.y2);
  }
  c.x = nx; c.y = ny;
  c.moving = true;
  c.walkPhase += dt * sp * 0.42;
  return len - step < 2.4;
}

function randomPoint() {
  return { x: rnd(58, 584), y: rnd(142, 370) };
}

export function startIdle(c, min = 1.4, max = 3.8) {
  c.action = 'idle';
  c.actionTimer = rnd(min, max);
  c.targetId = null;
  c.anim.crouch = 0;
  c.anim.headDip = 0;
  c.sleepSpotId = null;
}

export function startWander(state, c, useFar = false) {
  let point = randomPoint();
  if (chance(0.22)) {
    const lm = pick(LANDMARKS);
    point = {
      x: clamp(lm.x + rnd(-30, 30), 46, 594),
      y: clamp(lm.y + rnd(30, 72), 130, 374),
    };
  }
  // Nursing mothers stay close to the nursery box between feedings.
  if (c.sex === 'f' && hasNewbornKittens(state, c)) {
    point = {
      x: clamp(NURSERY_BOX.x + rnd(-58, 58), ALLEY.x1 + 12, ALLEY.x2 - 12),
      y: clamp(NURSERY_BOX.y + rnd(26, 62), ALLEY.y1 + 12, ALLEY.y2 - 12),
    };
  }
  c.action = 'wander';
  c.actionTimer = rnd(6.5, 12.5);
  c.targetX = point.x; c.targetY = point.y;
  c.targetId = null;
  c.sleepSpotId = null;
  c.anim.crouch = 0;
  c.anim.headDip = 0;
  c.arrivalExplore = false;
}

export function startExplore(state, c) {
  startWander(state, c);
  c.actionTimer = rnd(9, 14);
}

export function startGroom(c) {
  c.action = 'groom';
  c.actionTimer = rnd(3.4, 5.6);
  c.targetId = null;
  c.anim.crouch = 0;
  c.anim.headDip = 0.3;
}

export function startSleep(state, c) {
  const spot = findSleepSpot(state, c);
  c.action = 'go_sleep';
  c.actionTimer = 13;
  c.targetSleepSpot = spot ? spot.id : null;
  if (spot) {
    c.targetX = clamp(spot.x + rnd(-7, 7), 44, 600);
    c.targetY = clamp(spot.y + rnd(-5, 5), 128, 376);
  } else {
    c.targetX = clamp(c.x + rnd(-16, 16), ALLEY.x1, ALLEY.x2);
    c.targetY = clamp(c.y + rnd(-8, 8), ALLEY.y1, ALLEY.y2);
  }
  c.targetId = null;
  c.anim.crouch = 0;
}

const BOWL_SLOTS = [0.15, 1.05, 1.95, 2.85, 3.75, 4.75];
function chooseBowlTarget(state, c, bowl, action) {
  const start = hashStr(c.id) % BOWL_SLOTS.length;
  let bestIdx = start, bestScore = Infinity;
  for (let k = 0; k < BOWL_SLOTS.length; k++) {
    const idx = (start + k) % BOWL_SLOTS.length;
    const a = BOWL_SLOTS[idx];
    const tx = bowl.x + Math.cos(a) * 28;
    const ty = bowl.y + Math.sin(a) * 20;
    let score = Math.hypot(tx - c.x, ty - c.y) * 0.06;
    for (const other of state.cats) {
      if (other === c) continue;
      if ((other.action === 'eat' || other.action === 'drink' || other.action === 'go_eat' || other.action === 'go_drink' || other.action === 'wait_food') && other.bowlSlot === idx && other.bowl === bowl.id) score += 4;
    }
    if (score < bestScore) { bestScore = score; bestIdx = idx; }
  }
  c.bowlSlot = bestIdx;
  c.bowl = bowl.id;
  const a = BOWL_SLOTS[bestIdx];
  c.targetX = clamp(bowl.x + Math.cos(a) * 28, 40, 600);
  c.targetY = clamp(bowl.y + Math.sin(a) * 20, 132, 378);
  c.action = action;
  c.actionTimer = 15;
  c.targetId = null;
  c.anim.crouch = 0;
  return bestIdx;
}

export function startEat(state, c) {
  chooseBowlTarget(state, c, BOWLS.food, 'go_eat');
  if (chance(0.35)) bubble(c, '🍽', 1.2);
}
export function startDrink(state, c) {
  chooseBowlTarget(state, c, BOWLS.water, 'go_drink');
  if (chance(0.3)) bubble(c, '💧', 1.2);
}

export function pickSocialPartner(state, c, forPlay = false) {
  const blocked = new Set(['sleep', 'go_sleep', 'eat', 'go_eat', 'drink', 'go_drink', 'wait_food', 'beg_food', 'beg_drink', 'groom', 'fight', 'reconcile', 'mating', 'mate_approach', 'pet', 'adopt_wait', 'adopt_follow', 'arrival', 'play', 'play_chase', 'follow_parent', 'nursery_newborn', 'go_nurse', 'nursing']);
  const candidates = state.cats.filter(o => {
    if (o === c || blocked.has(o.action)) return false;
    if (o.action.startsWith('hunt_')) return false;
    if (forPlay && o.action === 'social') return false;
    return true;
  });
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    const sa = affinity(c, a) - Math.hypot(a.x - c.x, a.y - c.y) * 0.06 + rnd(0, 8);
    const sb = affinity(c, b) - Math.hypot(b.x - c.x, b.y - c.y) * 0.06 + rnd(0, 8);
    return sb - sa;
  });
  return candidates[Math.floor(rnd(0, Math.min(candidates.length, 3)))];
}

export function startPlay(state, c) {
  const partner = state.cats.length > 1 && !c.ageOnly ? pickSocialPartner(state, c, true) : null;
  const chaseChance = 0.38 + c.personality.active * 0.15;
  if (partner && chance(chaseChance)) {
    startPlayWithPartner(state, c, partner);
    return;
  }
  c.action = 'play';
  c.actionTimer = rnd(4.4, 5.8);
  c.playStepTimer = 0;
  c.targetId = null;
  c.sleepSpotId = null;
  c.anim.crouch = 0;
  c.anim.headDip = 0;
  const p = randomPoint();
  c.targetX = clamp(c.x + (p.x - c.x) * 0.35, 50, 590);
  c.targetY = clamp(c.y + (p.y - c.y) * 0.35, 138, 372);
}

export function startPlayWithPartner(state, a, b) {
  a.action = 'play_chase'; a.targetId = b.id; a.actionTimer = rnd(4.4, 5.6); a.playStepTimer = 0; a.anim.crouch = 0;
  b.action = 'play_chase'; b.targetId = a.id; b.actionTimer = a.actionTimer; b.playStepTimer = 0; b.anim.crouch = 0;
  bubble(a, '♪', 1.3); bubble(b, '♪', 1.3);
  changeAffinity(state, a, b, 3);
}

export function startFight(state, a, b, fx) {
  a.action = 'fight'; a.targetId = b.id; a.actionTimer = rnd(2.8, 3.8);
  b.action = 'fight'; b.targetId = a.id; b.actionTimer = a.actionTimer;
  a.reconcileWith = a.personality.social > 0.42 ? b.id : null;
  b.reconcileWith = b.personality.social > 0.42 ? a.id : null;
  a.anim.crouch = 0; b.anim.crouch = 0;
  bubble(a, '!', 1.3); bubble(b, '!', 1.3);
  changeAffinity(state, a, b, -12);
  if (chance(0.55)) addLog(state, '⚡', `${a.name} and ${b.name} hissed and tussled in the alley.`);
  triggerNearbySurprise(state, a, fx, 42);
  sound(fx, 'hiss');
}

export function startFlee(c, other) {
  const dx = c.x - other.x, dy = c.y - other.y;
  const len = Math.hypot(dx, dy) || 1;
  c.action = 'flee';
  c.targetId = other.id;
  c.actionTimer = 2.8;
  c.targetX = clamp(c.x + (dx / len) * 95, 45, 595);
  c.targetY = clamp(c.y + (dy / len) * 95, 135, 375);
  bubble(c, '!', 1.2);
}

export function startKittenFollow(c, parent) {
  c.action = 'follow_parent';
  c.targetId = parent.id;
  c.actionTimer = rnd(4.5, 9);
  c.anim.crouch = 0;
}

// Mother cat leaves whatever she was doing to return to the box and nurse.
export function startNursingTrip(state, mom, fx) {
  if (!mom) return false;
  mom.action = 'go_nurse';
  mom.actionTimer = 12;
  mom.targetId = null;
  mom.targetSleepSpot = null;
  mom.sleepSpotId = null;
  mom.targetX = NURSING_SPOT.x;
  mom.targetY = NURSING_SPOT.y;
  mom.anim.crouch = 0;
  mom.anim.headDip = 0;
  bubble(mom, '♪', 1.3);
  return true;
}

export function startHunt(state, c, fx) {
  const visible = state.mice.filter(m => m.state !== 'hidden');
  if (!visible.length) return false;
  let best = null, bestD = Infinity;
  for (const m of visible) {
    const d = Math.hypot(m.x - c.x, m.y - c.y);
    if (d < bestD && d < 230) { best = m; bestD = d; }
  }
  if (!best) return false;
  c.action = 'hunt_watch';
  c.targetId = best.id;
  c.actionTimer = rnd(0.65, 1.0);
  c.anim.crouch = 0;
  c.anim.headDip = 0;
  bubble(c, '!', 1.1);
  faceToward(c, best.x, best.y, 1, 1);
  return true;
}

export function triggerNearbySurprise(state, source, fx, radius = 75) {
  for (const c of state.cats) {
    if (c === source) continue;
    if (['sleep', 'pet', 'adopt_wait', 'adopt_follow', 'mating', 'arrival', 'nursery_newborn', 'go_nurse', 'nursing'].includes(c.action)) continue;
    if (Math.hypot(c.x - source.x, c.y - source.y) < radius && chance(0.62)) {
      c.anim.shock = 0.7;
      impulseJump(c, 0.6);
      bubble(c, '!', 1.1);
      faceToward(c, source.x, source.y, 1, 0.8);
    }
  }
}

// ---------------- decision engine ----------------
export function decideNextAction(state, c, fx) {
  if (['pet', 'adopt_wait', 'adopt_follow', 'mating', 'mate_approach', 'go_nurse', 'nursing', 'nursery_newborn'].includes(c.action)) return;
  const n = c.needs, p = c.personality;
  const others = state.cats.filter(o => o !== c);
  const up = state.upgrades;
  const stage = growthStageOf(c);
  const mom = c.motherId ? catById(state, c.motherId) : null;
  const hasMom = !!(mom && state.cats.includes(mom));

  // Day 1 newborns never choose actions: they stay in the box and wait for mom.
  if (stage === 'newborn') {
    c.action = 'nursery_newborn';
    c.actionTimer = rnd(1.2, 2.4);
    c.targetId = null;
    return;
  }

  // Day 2: short wobbly steps, following mother around as her main activity.
  if (stage === 'following') {
    if (n.fatigue > 74) { startSleep(state, c); return; }
    if (hasMom) {
      if (mom.action === 'sleep' && n.fatigue > 50 && chance(0.7)) { startSleep(state, c); return; }
      if (n.hunger > 74 && chance(0.4)) { startEat(state, c); return; }
      if (n.thirst > 72 && chance(0.35)) { startDrink(state, c); return; }
      if (chance(0.6 + p.affectionate * 0.22)) { startKittenFollow(c, mom); return; }
      if (chance(0.34)) { startPlay(state, c); return; }
      if (chance(0.14)) { startGroom(c); return; }
      startWander(state, c);
      return;
    }
    // Orphaned or separated following kitten: brave little explorer.
    if (n.hunger > 56 || (n.hunger > 40 && chance(0.32))) { startEat(state, c); return; }
    if (n.thirst > 56 || (n.thirst > 40 && chance(0.32))) { startDrink(state, c); return; }
    if (chance(0.4)) { startPlay(state, c); return; }
    if (chance(0.2)) { startGroom(c); return; }
    startWander(state, c);
    return;
  }

  // Day 3: independent kitten — explores, plays with siblings, keeps kitten proportions.
  if (stage === 'independent') {
    if (n.fatigue > 74) { startSleep(state, c); return; }
    if (n.hunger > 60 || (n.hunger > 42 && chance(0.32))) { startEat(state, c); return; }
    if (n.thirst > 58 || (n.thirst > 42 && chance(0.32))) { startDrink(state, c); return; }
    if (n.boredom > 36 && chance(0.58 + p.active * 0.15)) { startPlay(state, c); return; }
    if (n.loneliness > 58 && others.length && chance(0.55)) { startSocial(state, c); return; }
    if (hasMom && chance(0.14)) { startKittenFollow(c, mom); return; }
    if (chance(0.26)) { startPlay(state, c); return; }
    if (chance(0.18)) { startGroom(c); return; }
    startWander(state, c);
    return;
  }

  // Nursing mothers return to the box whenever the feeding cooldown is ready.
  if (c.sex === 'f' && hasNewbornKittens(state, c) && (c.nurseCooldown || 0) <= 0) {
    startNursingTrip(state, c, fx);
    return;
  }

  // Pregnant mothers get hungrier, tire faster and seek quiet corners.
  if (c.pregnancy) {
    const prog = c.pregnancy.progress || 0;
    if (n.fatigue > 60 || (prog > 0.7 && n.fatigue > 46)) { startSleep(state, c); return; }
    if (n.hunger > 48 || (n.hunger > 34 && chance(0.35))) { startEat(state, c); return; }
    if (n.thirst > 55 || (n.thirst > 40 && chance(0.3))) { startDrink(state, c); return; }
    if (prog > 0.55 && chance(0.45)) { startSleep(state, c); return; }
    if (chance(0.45 + p.groomer * 0.2)) { startGroom(c); return; }
    startWander(state, c);
    return;
  }

  if (n.fatigue > 82) { startSleep(state, c); return; }
  if (n.hunger > 68 || (n.hunger > 52 && chance(0.28))) { startEat(state, c); return; }
  if (n.thirst > 70 || (n.thirst > 52 && chance(0.22))) { startDrink(state, c); return; }
  if (n.loneliness > 66 && others.length && chance(0.58 + p.social * 0.28)) { startSocial(state, c); return; }
  if (n.boredom > 63) {
    if (chance(0.25 + p.hunter * 0.35) && startHunt(state, c, fx)) return;
    if (chance(0.52 + p.active * 0.22 + (up.playCrate ? 0.1 : 0))) { startPlay(state, c); return; }
    if (others.length && chance(0.4)) { startSocial(state, c); return; }
  }
  if (others.length && n.loneliness > 46 && chance(0.22 + p.social * 0.3)) { startSocial(state, c); return; }
  // idle hunting instinct: even well-fed cats stalk mice when the chance arises
  if ((c.huntCooldown || 0) <= 0 && state.mice.some(m => m.state !== 'hidden')) {
    const urge = 0.06 + p.hunter * 0.3 + (n.hunger > 35 ? 0.2 : 0) + (n.boredom > 45 ? 0.12 : 0);
    if (chance(urge) && startHunt(state, c, fx)) { c.huntCooldown = rnd(28, 62); return; }
    c.huntCooldown = rnd(4, 9);
  }
  if (n.boredom > 34 && chance(0.04 + p.hunter * 0.24) && startHunt(state, c, fx)) return;
  if (chance(0.15 + p.groomer * 0.18)) { startGroom(c); return; }
  if (chance(0.74)) startWander(state, c); else startIdle(c);
}

export function startSocial(state, c) {
  const other = pickSocialPartner(state, c, false);
  if (!other) { startWander(state, c); return; }
  c.action = 'social_approach';
  c.targetId = other.id;
  c.actionTimer = rnd(5.5, 8.5);
  c.targetX = other.x; c.targetY = other.y;
  c.anim.crouch = 0;
  c.anim.headDip = 0;
}
