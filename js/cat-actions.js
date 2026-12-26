// ============================================================
// CAT WORLD · cat-actions.js
// Per-frame cat simulation: needs, moods and behavior handlers.
// ============================================================
import {
  ALLEY, BOWLS, BURROWS, DAY_SECONDS, WORLD_DAY_SECONDS, MAX_CATS, NURSERY_BOX, NURSING_SPOT,
  GROWTH_STAGE_LABELS, PREGNANCY_SECONDS, LITTER_MIN, LITTER_MAX,
  zoneBounds, zoneBowls, clampToZone, nurseryBoxFor, nursingSpotFor,
  LITTER_TRAINING, HEAT_INTERVAL_SECONDS, HEAT_DURATION_SECONDS,
  clamp, lerp, rnd, rndInt, pick, chance, weighted, ageGroup, ageLabel,
  growthStageForAge, growthStageOf, clockParts, dayNumberAt, uid,
} from './config.js';
import { LOCI, inheritGenome, genomeSignature, randomGenome } from './genetics.js';
import {
  catById, addLog, createKitten, syncRecord, hasNewbornKittens, getNewbornKittens,
  notifyEvent, addNotification, isPregnant,
} from './state.js';
import { addLitterWaste, addOutsideMess, chooseLitterBox } from './shelter.js';
import {
  bubble, note, sound, hearts, heartsBig, sparkles, crumbs, droplets, zzz,
} from './fx.js';
import {
  isBusy, affinity, changeAffinity, impulseJump, faceToward, moveCat,
  startIdle, startWander, startGroom, startSleep, startPlay, startPlayWithPartner,
  startFight, startFlee, startKittenFollow, startHunt, startSocial, decideNextAction,
  triggerNearbySurprise, startNursingTrip, startLitterTrip, startAccidentTrip, startHeatPursuit,
} from './cat-core.js';

function finishAction(c, delay = 0.6) {
  c.action = 'idle';
  c.actionTimer = delay;
  c.targetId = null;
  c.sleepSpotId = null;
  c.playToyId = null;
  c.litterBoxId = null;
  c.anim.crouch = 0;
  c.anim.headDip = 0;
}

function uniqueLitterGenome(mom, dad, seen) {
  let genome = inheritGenome(mom, dad);
  let sig = genomeSignature(genome);
  let attempts = 0;
  while (seen.has(sig) && attempts++ < 80) {
    genome = inheritGenome(mom, dad);
    sig = genomeSignature(genome);
  }
  // Extremely unlikely fallback: nudge one inherited allele until unique.
  let guard = 0;
  while (seen.has(sig) && guard++ < 400) {
    const locus = pick(Object.keys(LOCI));
    const alleles = LOCI[locus].alleles;
    const other = pick(alleles);
    if (other && !genome[locus].includes(other)) genome[locus] = [genome[locus][0], other];
    else if (other) genome[locus] = [other, other];
    sig = genomeSignature(genome);
  }
  seen.add(sig);
  return genome;
}

export function createLitter(state, mom, dad, fx, opts = {}) {
  if (!mom) return [];
  const resolvedFather = (dad && dad.genome) ? dad
    : (dad?.id && state.records?.[dad.id]) ? state.records[dad.id]
      : dad || null;
  const father = resolvedFather && resolvedFather.genome ? resolvedFather : {
    id: resolvedFather?.id || 'unknown_father',
    name: resolvedFather?.name || 'Unknown father',
    breed: resolvedFather?.breed || 'mixed',
    gen: resolvedFather?.gen || 0,
    genome: randomGenome(),
    phenotype: resolvedFather?.phenotype || null,
    relationships: {},
  };
  const count = Number.isFinite(opts.count)
    ? clamp(Math.round(opts.count), LITTER_MIN, LITTER_MAX)
    : rndInt(LITTER_MIN, LITTER_MAX);
  const litterId = opts.litterId || uid('litter');
  const bornAt = Number.isFinite(opts.birthAt) ? opts.birthAt : state.elapsed;
  const cp = clockParts(bornAt);
  const bornDay = dayNumberAt(bornAt);
  const seen = new Set();
  const kids = [];
  for (let i = 0; i < count; i++) {
    const genome = uniqueLitterGenome(mom, father, seen);
    const sex = chance(0.5) ? 'm' : 'f';
    const kid = createKitten(state, mom, father, {
      genome, sex, litterId, litterSize: count, index: i,
      birthAt: bornAt, birthDay: bornDay,
    });
    kids.push(kid);
  }
  // Littermates share a nursery box, a litter record and sibling bonds.
  for (const k of kids) {
    k.siblingsIds = kids.filter(o => o !== k).map(o => o.id);
    const box = nurseryBoxFor(mom.zone);
    k.action = 'nursery_newborn';
    k.actionTimer = rnd(1, 2.5);
    k.targetId = null;
    k.sleepSpotId = null;
    k.homeX = k.x;
    k.homeY = k.y;
    for (const other of kids) {
      if (other === k) continue;
      k.relationships[other.id] = Math.max(k.relationships[other.id] || 0, rnd(8, 16));
    }
    syncRecord(state, k);
  }
  state.litters = state.litters || {};
  const box = nurseryBoxFor(mom.zone);
  const nursingSpot = nursingSpotFor(mom.zone);
  const bounds = zoneBounds(mom.zone);
  state.litters[litterId] = {
    id: litterId,
    motherId: mom.id,
    motherName: mom.name,
    fatherId: father.id,
    fatherName: father.name,
    bornAt,
    day: bornDay,
    time: cp.text,
    size: count,
    kittenIds: kids.map(k => k.id),
    boxId: box.id,
    zone: mom.zone || 'alley',
  };
  state.born = (state.born || 0) + count;

  const preg = opts.pregnancy || mom.pregnancy;
  mom.pregnancy = null;
  mom.mateCooldown = 120;
  mom.needs.libido = 0;
  mom.needs.fatigue = Math.min(100, mom.needs.fatigue + 14);
  mom.nurseCooldown = 0;
  mom.anim.purr = 2.6;
  mom.anim.crouch = 0;
  mom.action = 'nursing';
  mom.actionTimer = rnd(5, 7);
  mom.targetId = null;
  mom.sleepSpotId = null;
  mom.targetX = nursingSpot.x;
  mom.targetY = nursingSpot.y;
  mom.x = clamp(nursingSpot.x, bounds.x1, bounds.x2);
  mom.y = clamp(nursingSpot.y, bounds.y1, bounds.y2);
  faceToward(mom, box.x, box.y, 1, 1);
  mom.litterHistory = Array.isArray(mom.litterHistory) ? mom.litterHistory : [];
  mom.litterHistory.push({
    litterId, fatherId: father.id, fatherName: father.name, bornAt, day: bornDay, time: cp.text,
    size: count, kittenIds: kids.map(k => k.id),
  });
  if (Array.isArray(mom.pregnancyHistory) && mom.pregnancyHistory.length) {
    const target = [...mom.pregnancyHistory].reverse().find(e => e.status === 'expecting');
    if (target) {
      target.status = 'birthed';
      target.birthAt = bornAt;
      target.birthDay = bornDay;
      target.birthTime = cp.text;
      target.litterId = litterId;
      target.litterSize = count;
      target.kittenIds = kids.map(k => k.id);
    }
  } else if (preg) {
    mom.pregnancyHistory = [{
      fatherId: preg.fatherId || father.id, fatherName: preg.fatherName || father.name,
      conceivedAt: preg.conceivedAt, dueAt: preg.dueAt, dueDay: preg.dueDay,
      status: 'birthed', birthAt: bornAt, birthDay: bornDay, birthTime: cp.text,
      litterId, litterSize: count, kittenIds: kids.map(k => k.id),
    }];
  }
  syncRecord(state, mom);
  if (state.cats.includes(father)) {
    father.mateCooldown = 120;
    father.needs.libido = 0;
    father.litterHistory = Array.isArray(father.litterHistory) ? father.litterHistory : [];
    father.litterHistory.push({ litterId, motherId: mom.id, motherName: mom.name, bornAt, day: bornDay, time: cp.text, size: count, kittenIds: kids.map(k => k.id) });
    syncRecord(state, father);
  }
  const names = kids.map(k => k.name).join(', ');
  const fatherBit = father.name && father.name !== 'Unknown father' ? ` with ${father.name}` : '';
  const text = `${mom.name} gave birth to ${count === 1 ? '1 healthy kitten' : count + ' healthy kittens'}${fatherBit}: ${names}.`;
  notifyEvent(state, fx, '🎉', text, 'birth', 'gold', { catId: mom.id, litterId, count });
  sound(fx, 'litter');
  if (fx && fx.onLitter) fx.onLitter(mom, father, kids);
  hearts(fx, mom.x, mom.y - 8, 9, 22);
  for (const k of kids) bubble(k, 'mew', 2);
  return kids;
}

export function startPregnancy(state, mom, dad, fx) {
  if (!mom || mom.sex !== 'f' || mom.pregnancy) return null;
  const father = (dad && dad.genome) ? dad : (dad?.id && state.records?.[dad.id]) ? state.records[dad.id] : dad || null;
  const conceivedAt = state.elapsed;
  const dueAt = conceivedAt + PREGNANCY_SECONDS;
  const cp = clockParts(conceivedAt);
  const dueCp = clockParts(dueAt);
  const pregnancy = {
    fatherId: father?.id || null,
    fatherName: father?.name || null,
    conceivedAt, dueAt, dueDay: dayNumberAt(dueAt), dueTime: dueCp.text,
    status: 'expecting', progress: 0,
  };
  mom.pregnancy = pregnancy;
  mom.pregnancyHistory = Array.isArray(mom.pregnancyHistory) ? mom.pregnancyHistory : [];
  mom.pregnancyHistory.push({
    fatherId: pregnancy.fatherId, fatherName: pregnancy.fatherName,
    conceivedAt, day: dayNumberAt(conceivedAt), time: cp.text,
    dueAt, dueDay: pregnancy.dueDay, dueTime: dueCp.text, status: 'expecting',
  });
  mom.needs.libido = 0;
  mom.mateCooldown = 120;
  syncRecord(state, mom);
  const fatherLine = father?.name ? `The father is ${father.name}.` : 'The father is unknown.';
  const text = `${mom.name} is pregnant! ${fatherLine} A litter is expected on Day ${pregnancy.dueDay} at ${dueCp.text}.`;
  notifyEvent(state, fx, '💗', text, 'pregnancy', 'soft', { catId: mom.id, fatherId: pregnancy.fatherId, dueDay: pregnancy.dueDay });
  bubble(mom, '♥', 2);
  sound(fx, 'purr');
  return pregnancy;
}

function advanceGrowthStage(state, cat, stage, fx) {
  if (!stage || stage === cat.growthStage) return;
  const cp = clockParts(state.elapsed);
  cat.growthStage = stage;
  cat.growthHistory = Array.isArray(cat.growthHistory) ? cat.growthHistory : [];
  if (!cat.growthHistory.some(e => e.stage === stage)) {
    cat.growthHistory.push({
      stage, label: GROWTH_STAGE_LABELS[stage], day: cp.day, time: cp.text, at: state.elapsed,
    });
  }
  if (stage === 'following' || stage === 'independent' || stage === 'adult') {
    cat.action = 'idle'; cat.actionTimer = rnd(0.3, 1.0); cat.targetId = null; cat.sleepSpotId = null;
    cat.anim.crouch = 0;
  }
  if (stage === 'adult' && (cat.needs.libido || 0) < 10) cat.needs.libido = 10;
  syncRecord(state, cat);
  const mom = cat.motherId ? (catById(state, cat.motherId) || state.records?.[cat.motherId]) : null;
  let text;
  if (stage === 'following') {
    text = `${cat.name} reached Day 2 — now walking with short, wobbly steps and following ${mom?.name || 'mom'} around.`;
  } else if (stage === 'independent') {
    text = `${cat.name} reached Day 3 — now an independent kitten exploring, playing with siblings and keeping kitten proportions.`;
  } else {
    text = `${cat.name} reached Day 4 and has grown into an adult cat with full adult size and behavior!`;
  }
  notifyEvent(state, fx, stage === 'adult' ? '🌱' : '🐾', text, 'growth', stage === 'adult' ? 'gold' : 'soft', { catId: cat.id, stage, litterId: cat.litterId || null });
  if (fx && fx.particles) sparkles(fx, cat.x, cat.y - 10, 4, '#d9ec9b');
}

function deliverLitter(state, mom, fx) {
  const preg = mom.pregnancy;
  if (!preg) return [];
  const father = preg.fatherId ? (catById(state, preg.fatherId) || state.records?.[preg.fatherId]) : null;
  return createLitter(state, mom, father || { id: preg.fatherId || 'unknown_father', name: preg.fatherName || 'Unknown father', breed: 'mixed', gen: 0, genome: randomGenome(), relationships: {} }, fx, { pregnancy: preg });
}

function beginSocial(state, c, other, fx) {
  if (!other || ['sleep', 'pet', 'adopt_wait', 'adopt_follow', 'mating', 'mate_approach', 'fight', 'reconcile', 'social', 'social_approach'].includes(other.action)
    || other.action.startsWith('hunt_')) {
    finishAction(c, 0.4); return;
  }
  const aff = affinity(c, other);
  let kind;
  if (aff <= -22 && chance(0.55)) kind = 'fight';
  else {
    kind = weighted([
      { v: 'sniff', w: 30 },
      { v: 'purr', w: 16 + c.personality.affectionate * 18 + (aff > 12 ? 10 : 0) },
      { v: 'play', w: 10 + c.personality.active * 18 + (aff > 8 ? 10 : 0) },
      { v: 'nuzzle', w: 9 + c.personality.social * 14 + (aff > 18 ? 12 : 0) },
      { v: 'fight', w: aff < -10 ? 14 : 3 + c.personality.bold * 3 },
    ]);
  }
  if (kind === 'fight') {
    if (startFight(state, c, other, fx)) return;
    kind = 'sniff';
  }
  if (kind === 'play') { startPlayWithPartner(state, c, other); return; }
  const dur = rnd(2.6, 4.3);
  for (const x of [c, other]) {
    x.action = 'social'; x.socialKind = kind;
    x.targetId = x === c ? other.id : c.id;
    x.actionTimer = dur;
    x.anim.crouch = kind === 'nuzzle' ? 0.15 : 0;
    x.anim.headDip = 0;
  }
  changeAffinity(state, c, other, kind === 'sniff' ? 5 : kind === 'purr' ? 7 : 9);
  for (const x of [c, other]) {
    x.needs.loneliness = Math.max(0, x.needs.loneliness - 24);
    x.needs.boredom = Math.max(0, x.needs.boredom - 10);
    if (kind === 'purr') { x.anim.purr = Math.max(x.anim.purr, 2.4); bubble(x, '♪', 1.4); }
    else if (kind === 'nuzzle') { x.anim.purr = Math.max(x.anim.purr, 2); bubble(x, '♥', 1.4); }
    else bubble(x, '…', 1.2);
  }
  if (kind === 'purr' || kind === 'nuzzle') hearts(fx, (c.x + other.x) / 2, (c.y + other.y) / 2 - 12, 4, 12);
  else sparkles(fx, (c.x + other.x) / 2, (c.y + other.y) / 2 - 8, 2, '#e7edcf');
  if (chance(0.55)) {
    addLog(state, kind === 'purr' ? '🎵' : kind === 'sniff' ? '👃' : '💞',
      `${c.name} and ${other.name} ${kind === 'sniff' ? 'sniffed each other curiously' : kind === 'purr' ? 'purred together' : 'nuzzled warmly'}.`);
  }
}

function resolveHunt(state, c, mouse, fx) {
  const ok = mouse && mouse.state !== 'hidden' && Math.hypot(mouse.x - c.x, mouse.y - c.y) < 34
    && chance(c.huntSuccess ?? 0.5);
  if (ok) {
    state.hunts = (state.hunts || 0) + 1;
    const b = BURROWS[mouse.burrow];
    mouse.state = 'hidden'; mouse.hiddenTimer = rnd(17, 30);
    mouse.x = b.x; mouse.y = b.y;
    c.needs.hunger = Math.max(0, c.needs.hunger - 38);
    c.needs.boredom = Math.max(0, c.needs.boredom - 36);
    c.needs.loneliness = Math.max(0, c.needs.loneliness - 4);
    c.anim.purr = 2; c.anim.tailBoost = 2;
    bubble(c, '♪', 2);
    hearts(fx, c.x, c.y - 10, 5, 12);
    sparkles(fx, c.x, c.y - 8, 4, '#f3d18d');
    addLog(state, '🐭', `${c.name} caught a mouse near the ${b.name}!`);
    note(fx, `${c.name} caught a mouse! 🐭`, 'gold');
    sound(fx, 'hunt');
    if (fx.onHunt) fx.onHunt(c);
    finishAction(c, 1.0);
  } else {
    c.anim.shock = 0.5;
    bubble(c, '?', 1.3);
    if (mouse && mouse.state !== 'hidden') mouse.state = 'flee';
    sparkles(fx, c.x, c.y - 5, 2, '#d9ec9b');
    finishAction(c, 0.7);
  }
}

function updateHeatState(state, c, dt, fx) {
  if (c.sex !== 'f' || growthStageOf(c) !== 'adult') {
    if (c.heat) c.heat = null;
    return;
  }
  const eligible = !c.pregnancy && !hasNewbornKittens(state, c);
  if (c.heat?.active) {
    if (state.elapsed >= c.heat.endsAt || !eligible) {
      const wasPursuing = c.action === 'heat_pursue';
      c.heat = null;
      c.heatLastTargetId = null;
      c.heatPursuitCooldown = 0;
      if (wasPursuing) finishAction(c, 0.5);
      if (eligible) c.nextHeatAt = state.elapsed + HEAT_INTERVAL_SECONDS;
      if (wasPursuing) bannerHeatEnd(state, c);
    } else if (chance(dt * 0.9)) {
      hearts(fx, c.x, c.y - 14, 1, 7);
    }
  } else if (eligible) {
    if (!Number.isFinite(c.nextHeatAt)) c.nextHeatAt = state.elapsed + HEAT_INTERVAL_SECONDS;
    if (state.elapsed >= c.nextHeatAt) {
      c.heat = { active: true, startedAt: state.elapsed, endsAt: state.elapsed + HEAT_DURATION_SECONDS };
      c.nextHeatAt = c.heat.startedAt + HEAT_INTERVAL_SECONDS;
      c.heatPursuitCooldown = rnd(0.5, 1.8);
      c.heatLastTargetId = null;
      bubble(c, '♥', 1.7);
      addLog(state, '💗', `${c.name} entered heat and will seek out a nearby male.`);
      addNotification(state, '💗', `${c.name} has entered heat. She will pursue an eligible male in short bursts.`, 'heat', { catId: c.id });
    }
  }
}

function bannerHeatEnd(state, c) {
  if (chance(0.5)) addLog(state, '💗', `${c.name}'s heat has ended and she settles back into her routine.`);
}

export function updateCat(state, c, dt, fx) {
  // age & growth — all stages run from the internal world clock (ageDays).
  c.ageDays += dt / DAY_SECONDS;
  const nextStage = growthStageForAge(c.ageDays);
  if (nextStage !== c.growthStage) advanceGrowthStage(state, c, nextStage, fx);

  // timers & animation state
  c.bubbleTimer = Math.max(0, (c.bubbleTimer || 0) - dt);
  if (c.bubbleTimer <= 0) c.bubble = null;
  c.actionTimer = Math.max(0, (c.actionTimer || 0) - dt);
  c.mateCooldown = Math.max(0, (c.mateCooldown || 0) - dt);
  c.huntCooldown = Math.max(0, (c.huntCooldown || 0) - dt);
  c.nurseCooldown = Math.max(0, (c.nurseCooldown || 0) - dt);
  c.fightCooldown = Math.max(0, (c.fightCooldown || 0) - dt);
  c.accidentCooldown = Math.max(0, (c.accidentCooldown || 0) - dt);
  c.toiletCooldown = Math.max(0, (c.toiletCooldown || 0) - dt);
  c.heatPursuitCooldown = Math.max(0, (c.heatPursuitCooldown || 0) - dt);
  updateHeatState(state, c, dt, fx);
  c.moving = false;

  if (c.anim.jumpY > 0 || c.anim.jumpV !== 0) {
    c.anim.jumpY += c.anim.jumpV * dt;
    c.anim.jumpV -= 60 * dt;
    if (c.anim.jumpY <= 0) { c.anim.jumpY = 0; c.anim.jumpV = 0; }
  }
  c.anim.headDip = Math.max(0, c.anim.headDip - dt * 3.4);
  c.anim.crouch = Math.max(0, c.anim.crouch - dt * 3);
  c.anim.purr = Math.max(0, c.anim.purr - dt);
  c.anim.shock = Math.max(0, c.anim.shock - dt);
  c.anim.tailBoost = Math.max(0, c.anim.tailBoost - dt * 0.7);
  if (c.anim.earTwitch > 0) c.anim.earTwitch -= dt;
  else if (chance(dt * 0.3)) { c.anim.earTwitch = 0.32; c.anim.earSide = chance(0.5) ? 1 : -1; }

  // needs
  const n = c.needs, p = c.personality, up = state.upgrades;
  const sleeping = c.action === 'sleep';
  if (sleeping) {
    n.fatigue = Math.max(0, n.fatigue - dt * (up.blankets ? 6.8 : 5.0));
    n.hunger = Math.min(100, n.hunger + dt * 0.055);
    n.thirst = Math.min(100, n.thirst + dt * 0.05);
    n.loneliness = Math.min(100, n.loneliness + dt * 0.025);
    n.bladder = Math.min(100, (n.bladder || 0) + dt * 0.09);
  } else {
    n.hunger = Math.min(100, n.hunger + dt * (0.16 + p.active * 0.06));
    n.thirst = Math.min(100, n.thirst + dt * (0.14 + p.active * 0.04));
    n.fatigue = Math.min(100, n.fatigue + dt * (0.12 + p.active * 0.07));
    n.boredom = Math.min(100, n.boredom + dt * ((up.playCrate ? 0.10 : 0.14) + p.curious * 0.06));
    n.loneliness = Math.min(100, n.loneliness + dt * (0.09 + p.social * 0.07));
    n.bladder = Math.min(100, (n.bladder || 0) + dt * (0.15 + p.active * 0.03));
    if (growthStageOf(c) === 'adult' && c.mateCooldown <= 0) n.libido = Math.min(100, n.libido + dt * 0.11);
    else if (c.mateCooldown > 0) n.libido = Math.max(0, n.libido - dt * 0.5);
  }

  // Gestation advances on the internal clock and is due after one full game day.
  if (c.pregnancy) {
    const preg = c.pregnancy;
    preg.progress = clamp((state.elapsed - preg.conceivedAt) / PREGNANCY_SECONDS, 0, 1);
    if (preg.progress >= 1 || state.elapsed >= preg.dueAt) {
      deliverLitter(state, c, fx);
    }
  }

  // mood label (drives tail / ears / face in the renderer)
  c.mood =
    c.action === 'sleep' ? 'sleepy' :
    c.action === 'eat' || c.action === 'drink' ? 'content' :
    c.action.startsWith('play') ? 'playful' :
    c.action.startsWith('hunt_') ? 'hunting' :
    c.action === 'fight' ? 'angry' :
    c.action === 'pet' || c.action === 'adopt_follow' ? 'affectionate' :
    c.action === 'social' && (c.socialKind === 'purr' || c.socialKind === 'nuzzle') ? 'affectionate' :
    c.action === 'mating' || c.action === 'mate_approach' ? 'affectionate' :
    c.anim.shock > 0 ? 'surprised' :
    n.hunger > 75 ? 'hungry' :
    n.thirst > 75 ? 'thirsty' :
    n.fatigue > 75 ? 'sleepy' :
    n.loneliness > 70 ? 'lonely' :
    n.boredom > 70 ? 'bored' : 'calm';

  switch (c.action) {
    case 'idle':
      if (c.actionTimer <= 0) decideNextAction(state, c, fx);
      break;

    case 'wander': {
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1);
      if (arrived || c.actionTimer <= 0) finishAction(c, rnd(0.3, 0.9));
      break;
    }

    case 'arrival': {
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1.05, { outside: true });
      if (arrived || c.actionTimer <= 0) {
        bubble(c, '…', 1.3);
        startWander(state, c);
        triggerNearbySurprise(state, c, fx, 76);
      }
      break;
    }

    case 'go_eat': {
      const bowl = zoneBowls(c.zone).food;
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1.05);
      if (arrived) {
        if (state.resources.foodBowl > 0.5) {
          const eaters = state.cats.filter(o => o !== c && o.zone === c.zone && o.action === 'eat');
          if (eaters.length >= 3) {
            c.action = 'wait_food'; c.actionTimer = 1.3; bubble(c, '…', 1);
          } else {
            c.action = 'eat'; c.anim.headDip = 1;
            faceToward(c, bowl.x, bowl.y, 1, 1);
            if (eaters.length && chance(0.42) && c.personality.bold > 0.55 && eaters[0].personality.bold < c.personality.bold) {
              const other = eaters[0];
              changeAffinity(state, c, other, -7);
              other.action = 'flee'; other.targetId = c.id; other.actionTimer = 1.3;
              const dx = other.x - bowl.x, dy = other.y - bowl.y, len = Math.hypot(dx, dy) || 1;
              const b = zoneBounds(c.zone);
              other.targetX = clamp(other.x + dx / len * 58, b.x1, b.x2);
              other.targetY = clamp(other.y + dy / len * 58, b.y1, b.y2);
              bubble(other, '!', 1.2); bubble(c, '!', 1.2);
              addLog(state, '⚡', `${c.name} nudged ${other.name} away from the food bowl.`);
            }
          }
        } else {
          c.action = 'beg_food'; c.actionTimer = 2.4; c.anim.headDip = 1; bubble(c, '?', 2);
        }
      } else if (c.actionTimer <= 0) finishAction(c, 0.4);
      break;
    }

    case 'beg_food': {
      const bowl = zoneBowls(c.zone).food;
      faceToward(c, bowl.x, bowl.y, dt, 7);
      c.anim.headDip = 1;
      if (state.resources.foodBowl > 0.5) {
        c.action = 'eat'; c.anim.headDip = 1;
        if (chance(0.5)) bubble(c, '♪', 1.1);
      } else if (c.actionTimer <= 0) {
        bubble(c, '…', 1.2);
        finishAction(c, 0.9);
      }
      break;
    }

    case 'wait_food':
      if (c.actionTimer <= 0) {
        if (state.resources.foodBowl <= 0.5) { c.action = 'beg_food'; c.actionTimer = 2.2; c.anim.headDip = 1; bubble(c, '?', 1.8); }
        else { c.action = 'go_eat'; c.actionTimer = 6; }
      }
      break;

    case 'eat': {
      const bowl = zoneBowls(c.zone).food;
      if (c.needs.hunger <= 3 || state.resources.foodBowl <= 0.25) {
        if (c.needs.hunger <= 3) bubble(c, '♪', 1.1);
        finishAction(c, 0.6);
        break;
      }
      faceToward(c, bowl.x, bowl.y, dt, 7);
      c.anim.headDip = 1;
      const bite = Math.min(state.resources.foodBowl, dt * 2.4);
      state.resources.foodBowl -= bite;
      c.needs.hunger = Math.max(0, c.needs.hunger - dt * 12);
      c.needs.boredom = Math.max(0, c.needs.boredom - dt * 1.2);
      if (chance(dt * 4.5)) crumbs(fx, bowl.x + rnd(-8, 8), bowl.y - 4);
      break;
    }

    case 'go_drink': {
      const bowl = zoneBowls(c.zone).water;
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1.05);
      if (arrived) {
        if (state.resources.waterBowl > 0.5) {
          c.action = 'drink'; c.anim.headDip = 1;
          faceToward(c, bowl.x, bowl.y, 1, 1);
        } else {
          c.action = 'beg_drink'; c.actionTimer = 2.4; c.anim.headDip = 1; bubble(c, '?', 2);
        }
      } else if (c.actionTimer <= 0) finishAction(c, 0.4);
      break;
    }

    case 'beg_drink': {
      const bowl = zoneBowls(c.zone).water;
      faceToward(c, bowl.x, bowl.y, dt, 7);
      c.anim.headDip = 1;
      if (state.resources.waterBowl > 0.5) {
        c.action = 'drink'; c.anim.headDip = 1;
        if (chance(0.5)) bubble(c, '♪', 1.1);
      } else if (c.actionTimer <= 0) {
        bubble(c, '…', 1.2);
        finishAction(c, 0.9);
      }
      break;
    }

    case 'drink': {
      const bowl = zoneBowls(c.zone).water;
      if (c.needs.thirst <= 2 || state.resources.waterBowl <= 0.25) {
        if (c.needs.thirst <= 2) bubble(c, '♪', 1.1);
        finishAction(c, 0.6);
        break;
      }
      faceToward(c, bowl.x, bowl.y, dt, 7);
      c.anim.headDip = 1;
      state.resources.waterBowl = Math.max(0, state.resources.waterBowl - dt * 2.0);
      c.needs.thirst = Math.max(0, c.needs.thirst - dt * 13);
      if (chance(dt * 4)) droplets(fx, bowl.x + rnd(-7, 7), bowl.y - 2);
      break;
    }

    case 'go_sleep': {
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1, { speed: c.walkSpeed * 0.9 });
      if (arrived || c.actionTimer <= 0) {
        c.action = 'sleep';
        c.actionTimer = rnd(10, 17) + (c.needs.fatigue / 100) * 7;
        c.sleepSpotId = c.targetSleepSpot || null;
        c.anim.crouch = 1;
        c.targetId = null;
      }
      break;
    }

    case 'sleep': {
      c.anim.crouch = 1;
      if (chance(dt * 1.35)) zzz(fx, c.x, c.y - 10);
      if (c.needs.fatigue <= 5 || c.actionTimer <= 0) {
        c.sleepSpotId = null;
        bubble(c, '…', 1.1);
        finishAction(c, 0.7);
      }
      break;
    }

    case 'groom':
      c.anim.headDip = 0.55 + 0.32 * Math.sin(state.elapsed * 6 + c.anim.bobPhase);
      c.anim.lick = (c.anim.lick + dt * 1.4) % 1;
      c.needs.boredom = Math.max(0, c.needs.boredom - dt * 4.5);
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 0.6);
      if (chance(dt * 1.5)) sparkles(fx, c.x, c.y - 8, 1, '#e7edcf');
      if (c.actionTimer <= 0) finishAction(c, 0.4);
      break;

    case 'play': {
      c.playStepTimer = (c.playStepTimer || 0) - dt;
      if (c.playStepTimer <= 0) {
        c.playStepTimer = rnd(0.38, 0.72);
        const b = zoneBounds(c.zone);
        c.targetX = clamp(c.x + rnd(-55, 55), b.x1, b.x2);
        c.targetY = clamp(c.y + rnd(-38, 38), b.y1, b.y2);
        impulseJump(c, rnd(0.65, 1.15));
        c.anim.tailBoost = 1.2;
        if (chance(0.32)) bubble(c, '♪', 1.1);
      }
      moveCat(state, c, c.targetX, c.targetY, dt, 1.45);
      c.anim.crouch = 0.15;
      c.needs.boredom = Math.max(0, c.needs.boredom - dt * 8);
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 1.2);
      if (chance(dt * 2.2)) sparkles(fx, c.x, c.y - 6, 1, pick(['#f3d18d', '#f3a2a5', '#d9ec9b']));
      if (c.actionTimer <= 0) finishAction(c, 0.45);
      break;
    }

    case 'play_chase': {
      const other = catById(state, c.targetId);
      if (!other || other.action !== 'play_chase') { finishAction(c, 0.5); break; }
      if (c.actionTimer <= 0) {
        finishAction(c, 0.5);
        if (other.action === 'play_chase' && other.targetId === c.id) finishAction(other, 0.5);
        break;
      }
      const d = Math.hypot(other.x - c.x, other.y - c.y);
      if (d < 18) {
        impulseJump(c, 0.8);
        c.anim.tailBoost = 1.2;
        changeAffinity(state, c, other, 2.5);
        hearts(fx, (c.x + other.x) / 2, (c.y + other.y) / 2 - 8, 2, 8);
        if (chance(0.22)) bubble(c, '♪', 1.1);
        const dx = c.x - other.x, dy = c.y - other.y, len = Math.hypot(dx, dy) || 1;
        const b = zoneBounds(c.zone);
        c.targetX = clamp(c.x + dx / len * 34, b.x1, b.x2);
        c.targetY = clamp(c.y + dy / len * 34, b.y1, b.y2);
        moveCat(state, c, c.targetX, c.targetY, dt, 1.6);
      } else {
        moveCat(state, c, other.x, other.y, dt, 1.9);
      }
      c.anim.crouch = 0.15;
      c.needs.boredom = Math.max(0, c.needs.boredom - dt * 9);
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 2);
      if (chance(dt * 2)) sparkles(fx, c.x, c.y - 6, 1, '#d9ec9b');
      break;
    }

    case 'social_approach': {
      const other = catById(state, c.targetId);
      if (!other || state.cats.indexOf(other) < 0 || isBusy(other) || ['sleep', 'go_sleep', 'eat', 'drink', 'social', 'social_approach'].includes(other.action)) {
        finishAction(c, 0.5); break;
      }
      c.targetX = other.x; c.targetY = other.y;
      const d = Math.hypot(other.x - c.x, other.y - c.y);
      if (d < 25 || c.actionTimer <= 0) {
        if (d < 34) beginSocial(state, c, other, fx);
        else finishAction(c, 0.5);
      } else {
        moveCat(state, c, other.x, other.y, dt, 1.12);
      }
      break;
    }

    case 'social': {
      const other = catById(state, c.targetId);
      if (!other || other.action !== 'social') { finishAction(c, 0.4); break; }
      faceToward(c, other.x, other.y, dt, 7);
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 8);
      c.needs.boredom = Math.max(0, c.needs.boredom - dt * 2);
      if (c.socialKind === 'purr' || c.socialKind === 'nuzzle') {
        c.anim.purr = Math.max(c.anim.purr, 0.8);
        if (chance(dt * 1.5)) hearts(fx, c.x, c.y - 10, 1, 6);
      }
      if (c.actionTimer <= 0) { bubble(c, c.socialKind === 'purr' ? '♪' : '…', 1.1); finishAction(c, 0.5); }
      break;
    }

    case 'fight': {
      const other = catById(state, c.targetId);
      if (c.actionTimer <= 0) {
        const recon = c.reconcileWith ? catById(state, c.reconcileWith) : null;
        if (recon && state.cats.includes(recon) && recon.zone === c.zone && chance(0.55)) {
          c.action = 'reconcile'; c.targetId = recon.id; c.actionTimer = 4;
          c.reconcileWith = null;
        } else {
          // Disengage and recover for a moment; the conflict cooldown prevents loops.
          finishAction(c, rnd(1.2, 2.2));
          c.reconcileWith = null;
          if (chance(0.35)) bubble(c, '…', 1.2);
        }
        break;
      }
      if (!other || other.action !== 'fight' || other.targetId !== c.id) { finishAction(c, rnd(0.8, 1.4)); break; }
      faceToward(c, other.x, other.y, dt, 8);
      if (chance(dt * 4)) {
        const mx = (c.x + other.x) / 2, my = (c.y + other.y) / 2 - 8;
        sparkles(fx, mx, my, 2, '#ef8f82');
        if (chance(0.35)) floatText(fx, mx + rnd(-8, 8), my - 4, pick(['hiss!', 'grr!', 'pfft!']), '#f3a2a5');
      }
      break;
    }

    case 'reconcile': {
      const other = catById(state, c.targetId);
      if (!other || ['adopt_follow', 'pet', 'sleep'].includes(other.action)) { finishAction(c, 0.4); break; }
      if (Math.hypot(other.x - c.x, other.y - c.y) < 24) {
        c.anim.purr = 2.2; other.anim.purr = Math.max(other.anim.purr, 2);
        changeAffinity(state, c, other, 10);
        hearts(fx, (c.x + other.x) / 2, (c.y + other.y) / 2 - 12, 6, 14);
        bubble(c, '♥', 1.6); bubble(other, '♥', 1.6);
        addLog(state, '💞', `${c.name} and ${other.name} made up and touched noses.`);
        finishAction(c, 0.6);
      } else if (c.actionTimer <= 0) finishAction(c, 0.4);
      else moveCat(state, c, other.x, other.y, dt, 1.15);
      break;
    }

    case 'flee': {
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1.75);
      if (arrived || c.actionTimer <= 0) finishAction(c, 0.4);
      break;
    }

    case 'follow_parent': {
      const parent = catById(state, c.targetId);
      if (!parent) { finishAction(c, 0.4); break; }
      if (c.actionTimer <= 0 || parent.action === 'sleep' && c.needs.fatigue > 62) {
        if (parent.action === 'sleep' && c.needs.fatigue > 62) startSleep(state, c);
        else finishAction(c, 0.3);
        break;
      }
      const tx = clamp(parent.x - Math.cos(parent.facing) * 18, ALLEY.x1, ALLEY.x2);
      const ty = clamp(parent.y - Math.sin(parent.facing) * 18 + 5, ALLEY.y1, ALLEY.y2);
      const d = Math.hypot(tx - c.x, ty - c.y);
      if (d > 7) moveCat(state, c, tx, ty, dt, 1.22);
      else { c.moving = false; faceToward(c, parent.x, parent.y, dt, 5); }
      c.anim.crouch = 0.1;
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 8);
      if (chance(dt * 0.38)) bubble(c, 'mew', 1.2);
      break;
    }

    case 'hunt_watch': {
      const mouse = state.mice.find(m => m.id === c.targetId);
      if (!mouse || mouse.state === 'hidden') { bubble(c, '?', 1.1); finishAction(c, 0.6); break; }
      faceToward(c, mouse.x, mouse.y, dt, 8);
      c.anim.tailBoost = 1; c.anim.crouch = 0;
      if (c.actionTimer <= 0) { c.action = 'hunt_crouch'; c.actionTimer = rnd(0.6, 0.85); bubble(c, '!', 1); }
      break;
    }

    case 'hunt_crouch': {
      const mouse = state.mice.find(m => m.id === c.targetId);
      if (!mouse || mouse.state === 'hidden') { bubble(c, '?', 1.1); finishAction(c, 0.6); break; }
      faceToward(c, mouse.x, mouse.y, dt, 8);
      c.anim.crouch = 1.15;
      c.anim.crouchWiggle = Math.sin(state.elapsed * 14 + c.anim.bobPhase) * 0.5;
      c.anim.tailBoost = 0.6;
      if (c.actionTimer <= 0) { c.action = 'hunt_stalk'; c.actionTimer = 16; c.anim.crouch = 0.85; }
      break;
    }

    case 'hunt_stalk': {
      const mouse = state.mice.find(m => m.id === c.targetId);
      if (!mouse || mouse.state === 'hidden') { bubble(c, '?', 1.1); finishAction(c, 0.6); break; }
      faceToward(c, mouse.x, mouse.y, dt, 9);
      c.anim.crouch = 0.85; c.anim.tailBoost = 0.7;
      const d = Math.hypot(mouse.x - c.x, mouse.y - c.y);
      if (d < 42) {
        c.action = 'hunt_pounce'; c.actionTimer = 0.66;
        c.pounceX = mouse.x; c.pounceY = mouse.y;
        c.huntSuccess = clamp(0.5 + c.personality.hunter * 0.36 - (mouse.state === 'flee' ? 0.14 : 0), 0.15, 0.9);
        c.anim.jumpY = 0.6; c.anim.jumpV = 27;
        c.anim.crouch = 0; c.anim.tailBoost = 2;
        bubble(c, '!', 1.1);
        mouse.state = 'flee';
      } else {
        moveCat(state, c, mouse.x, mouse.y, dt, 1, { speed: c.walkSpeed * (d > 70 ? 0.92 : 0.72) });
        if (c.actionTimer <= 0) finishAction(c, 0.5);
      }
      break;
    }

    case 'hunt_pounce': {
      const mouse = state.mice.find(m => m.id === c.targetId);
      if (mouse && mouse.state !== 'hidden') { c.pounceX = mouse.x; c.pounceY = mouse.y; }
      if (c.pounceX != null) moveCat(state, c, c.pounceX, c.pounceY, dt, 1, { speed: c.walkSpeed * 3.0, outside: false });
      const caughtUp = mouse && mouse.state !== 'hidden' && Math.hypot(mouse.x - c.x, mouse.y - c.y) < 17;
      if (c.actionTimer <= 0 || caughtUp) resolveHunt(state, c, mouse, fx);
      break;
    }

    case 'mate_approach': {
      const partner = catById(state, c.targetId);
      if (!partner || !state.cats.includes(partner) || ['adopt_follow', 'pet', 'adopt_wait'].includes(partner.action)) {
        finishAction(c, 0.5); break;
      }
      if (c.actionTimer <= 0) { finishAction(c, 0.4); break; }
      const d = Math.hypot(partner.x - c.x, partner.y - c.y);
      if (d < 27 || partner.action === 'mating') {
        const joining = partner.action === 'mating';
        c.action = 'mating'; c.actionTimer = 4.6; c.litterDone = false;
        c.anim.crouch = 0; c.anim.purr = 1.5; c.anim.tailBoost = 1;
        faceToward(c, partner.x, partner.y, 1, 1);
        if (!joining) {
          partner.action = 'mating'; partner.targetId = c.id; partner.actionTimer = 4.6;
          partner.litterDone = false; partner.anim.crouch = 0; partner.anim.purr = 1.5;
          partner.anim.tailBoost = 1; faceToward(partner, c.x, c.y, 1, 1);
          bubble(c, '♥', 1.5); bubble(partner, '♥', 1.5);
          hearts(fx, (c.x + partner.x) / 2, (c.y + partner.y) / 2 - 12, 4, 12);
          sound(fx, 'purr');
          addLog(state, '💗', `${c.name} and ${partner.name} are spending a tender moment together.`);
        }
      } else {
        moveCat(state, c, partner.x, partner.y, dt, 1.15);
      }
      break;
    }

    case 'mating': {
      const partner = catById(state, c.targetId);
      if (c.actionTimer <= 0) {
        const mother = c.sex === 'f' ? c : (partner && partner.sex === 'f' ? partner : null);
        const father = c.sex === 'm' ? c : (partner && partner.sex === 'm' ? partner : null);
        if (mother && father && !mother.litterDone && state.cats.includes(father)) {
          mother.litterDone = true;
          startPregnancy(state, mother, father, fx);
        }
        c.mateCooldown = 120; c.needs.libido = 0;
        finishAction(c, 0.9);
        if (partner && partner.action === 'mating') {
          partner.mateCooldown = 120; partner.needs.libido = 0;
          finishAction(partner, 0.9);
        }
        break;
      }
      if (!partner || !state.cats.includes(partner) || partner.action !== 'mating') { finishAction(c, 0.6); break; }
      faceToward(c, partner.x, partner.y, dt, 8);
      c.anim.purr = 1.5; c.anim.tailBoost = 1; c.anim.crouch = 0;
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 10);
      if (chance(dt * 4.2)) heartsBig(fx, (c.x + partner.x) / 2, (c.y + partner.y) / 2 - 10);
      break;
    }

    case 'nursery_newborn': {
      const box = NURSERY_BOX;
      if (growthStageOf(c) !== 'newborn') { finishAction(c, 0.5); break; }
      const mom = catById(state, c.motherId);
      // Day 1 kittens never walk on their own: they stay nestled in the box.
      c.moving = false;
      c.x = clamp(c.x + Math.sin(state.elapsed * 1.6 + c.anim.bobPhase) * dt * 1.1,
        box.x - box.w / 2 + 9, box.x + box.w / 2 - 9);
      c.y = clamp(c.y + Math.cos(state.elapsed * 1.2 + c.anim.bobPhase) * dt * 0.5,
        box.y - box.h / 2 + 9, box.y + box.h / 2 - 7);
      c.anim.crouch = 0.35;
      c.needs.hunger = Math.min(100, c.needs.hunger + dt * 0.10);
      c.needs.thirst = Math.min(100, c.needs.thirst + dt * 0.08);
      c.needs.fatigue = Math.min(100, c.needs.fatigue + dt * 0.08);
      c.needs.boredom = Math.min(100, c.needs.boredom + dt * 0.04);
      c.needs.loneliness = mom && mom.action === 'nursing'
        ? Math.max(0, c.needs.loneliness - dt * 8)
        : Math.min(100, c.needs.loneliness + dt * 1.1);
      if (mom && mom.action === 'nursing') {
        c.needs.hunger = Math.max(0, c.needs.hunger - dt * 9);
        c.needs.thirst = Math.max(0, c.needs.thirst - dt * 6);
        c.needs.fatigue = Math.min(100, c.needs.fatigue + dt * 0.6);
        if (chance(dt * 0.35)) hearts(fx, c.x, c.y - 7, 1, 4);
      } else if (chance(dt * 0.45)) {
        bubble(c, 'mew', 1.25);
      }
      if (c.actionTimer <= 0) c.actionTimer = rnd(1.2, 2.6);
      break;
    }

    case 'go_nurse': {
      const babies = getNewbornKittens(state, c);
      if (!babies.length) { c.nurseCooldown = rnd(12, 18); finishAction(c, 0.5); break; }
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1.05);
      if (arrived || c.actionTimer <= 0) {
        c.action = 'nursing';
        c.actionTimer = rnd(5.5, 7.5);
        c.targetId = null;
        c.targetX = NURSING_SPOT.x;
        c.targetY = NURSING_SPOT.y;
        c.anim.crouch = 0.85;
        c.anim.headDip = 0.45;
        c.moving = false;
        faceToward(c, NURSERY_BOX.x, NURSERY_BOX.y, 1, 1);
        bubble(c, '♪', 1.4);
      }
      break;
    }

    case 'nursing': {
      const babies = getNewbornKittens(state, c);
      if (!babies.length) { c.nurseCooldown = rnd(12, 18); finishAction(c, 0.5); break; }
      c.moving = false;
      c.anim.crouch = 0.85;
      c.anim.headDip = 0.36 + 0.10 * Math.sin(state.elapsed * 4 + c.anim.bobPhase);
      faceToward(c, NURSERY_BOX.x, NURSERY_BOX.y, dt, 3);
      c.needs.fatigue = Math.min(100, c.needs.fatigue + dt * 0.7);
      c.needs.hunger = Math.min(100, c.needs.hunger + dt * 0.25);
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 3);
      c.needs.libido = 0;
      for (const k of babies) {
        k.needs.hunger = Math.max(0, k.needs.hunger - dt * 9);
        k.needs.thirst = Math.max(0, k.needs.thirst - dt * 6);
        k.needs.loneliness = Math.max(0, k.needs.loneliness - dt * 8);
        k.needs.fatigue = Math.min(100, k.needs.fatigue + dt * 1.0);
        if (chance(dt * 0.5)) hearts(fx, k.x, k.y - 7, 1, 4);
      }
      if (chance(dt * 1.4)) hearts(fx, c.x, c.y - 10, 1, 7);
      if (chance(dt * 1.1) && babies.length) bubble(pick(babies), '♪', 1.2);
      if (c.actionTimer <= 0) {
        c.nurseCooldown = rnd(18, 30);
        bubble(c, '…', 1.2);
        finishAction(c, 0.7);
      }
      break;
    }

    case 'pet':
    case 'adopt_wait': {
      const v = state.visitors.find(x => x.id === c.targetId);
      if (!v) { finishAction(c, 0.4); break; }
      faceToward(c, v.x, v.y, dt, 7);
      c.anim.purr = Math.max(c.anim.purr, 1.2);
      c.anim.crouch = c.action === 'pet' && v.state === 'pet' ? 0.15 : 0;
      if (c.action === 'pet' && chance(dt * 1.3)) hearts(fx, c.x, c.y - 10, 1, 8);
      break;
    }

    case 'adopt_follow': {
      const v = state.visitors.find(x => x.id === c.targetId);
      if (!v) { finishAction(c, 0.4); break; }
      const tx = clamp(v.x - (v.dir || 1) * 18, -24, 664);
      const ty = clamp(v.y + 8, 110, 418);
      if (Math.hypot(tx - c.x, ty - c.y) > 5) moveCat(state, c, tx, ty, dt, 1.4, { outside: true });
      else c.moving = false;
      faceToward(c, v.x, v.y, dt, 6);
      c.anim.purr = 1; c.anim.tailBoost = 1;
      c.needs.loneliness = Math.max(0, c.needs.loneliness - dt * 8);
      if (chance(dt * 0.35)) hearts(fx, c.x, c.y - 10, 1, 7);
      break;
    }

    default:
      finishAction(c, 0.5);
  }
}
