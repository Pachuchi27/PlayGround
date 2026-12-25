// ============================================================
// CAT WORLD · cat-actions.js
// Per-frame cat simulation: needs, moods and behavior handlers.
// ============================================================
import {
  ALLEY, BOWLS, BURROWS, DAY_SECONDS, WORLD_DAY_SECONDS, MAX_CATS,
  clamp, lerp, rnd, rndInt, pick, chance, weighted, ageGroup, ageLabel,
} from './config.js';
import { catById, addLog, createKitten } from './state.js';
import {
  bubble, note, sound, hearts, heartsBig, sparkles, crumbs, droplets, zzz,
} from './fx.js';
import {
  isBusy, affinity, changeAffinity, impulseJump, faceToward, moveCat,
  startIdle, startWander, startGroom, startSleep, startPlay, startPlayWithPartner,
  startFight, startFlee, startKittenFollow, startHunt, startSocial, decideNextAction,
  triggerNearbySurprise,
} from './cat-core.js';

function finishAction(c, delay = 0.6) {
  c.action = 'idle';
  c.actionTimer = delay;
  c.targetId = null;
  c.sleepSpotId = null;
  c.anim.crouch = 0;
  c.anim.headDip = 0;
}

export function createLitter(state, mom, dad, fx) {
  const room = MAX_CATS - state.cats.length;
  if (room <= 0) return [];
  const count = Math.min(rndInt(1, 3), room);
  const kids = [];
  for (let i = 0; i < count; i++) kids.push(createKitten(state, mom, dad));
  for (const k of kids) {
    k.siblingsIds = kids.filter(o => o !== k).map(o => o.id);
    k.action = 'idle'; k.actionTimer = rnd(1, 2.5);
  }
  state.born = (state.born || 0) + count;
  mom.mateCooldown = 120; dad.mateCooldown = 120;
  mom.needs.libido = 0; dad.needs.libido = 0;
  mom.needs.fatigue = Math.min(100, mom.needs.fatigue + 14);
  mom.anim.purr = 2.4;
  addLog(state, '💗', `${mom.name} and ${dad.name} welcomed ${count === 1 ? 'a kitten' : count + ' kittens'}: ${kids.map(k => k.name).join(', ')}.`);
  note(fx, `New litter! ${kids.map(k => k.name).join(', ')} ${count === 1 ? 'is' : 'are'} now exploring with ${mom.name}.`, 'gold');
  sound(fx, 'litter');
  if (fx.onLitter) fx.onLitter(mom, dad, kids);
  hearts(fx, mom.x, mom.y - 8, 9, 22);
  for (const k of kids) bubble(k, 'mew', 2);
  return kids;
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
  if (kind === 'fight') { startFight(state, c, other, fx); return; }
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

export function updateCat(state, c, dt, fx) {
  // age & growth
  const wasKitten = c.ageDays < 24;
  c.ageDays += dt / DAY_SECONDS;
  if (wasKitten && c.ageDays >= 24) {
    addLog(state, '🌱', `${c.name} has grown into an adult cat.`);
    sparkles(fx, c.x, c.y - 10, 5, '#d9ec9b');
  }

  // timers & animation state
  c.bubbleTimer = Math.max(0, (c.bubbleTimer || 0) - dt);
  if (c.bubbleTimer <= 0) c.bubble = null;
  c.actionTimer = Math.max(0, (c.actionTimer || 0) - dt);
  c.mateCooldown = Math.max(0, (c.mateCooldown || 0) - dt);
  c.huntCooldown = Math.max(0, (c.huntCooldown || 0) - dt);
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
  } else {
    n.hunger = Math.min(100, n.hunger + dt * (0.16 + p.active * 0.06));
    n.thirst = Math.min(100, n.thirst + dt * (0.14 + p.active * 0.04));
    n.fatigue = Math.min(100, n.fatigue + dt * (0.12 + p.active * 0.07));
    n.boredom = Math.min(100, n.boredom + dt * ((up.playCrate ? 0.10 : 0.14) + p.curious * 0.06));
    n.loneliness = Math.min(100, n.loneliness + dt * (0.09 + p.social * 0.07));
    if (c.ageDays >= 24 && c.mateCooldown <= 0) n.libido = Math.min(100, n.libido + dt * 0.11);
    else if (c.mateCooldown > 0) n.libido = Math.max(0, n.libido - dt * 0.5);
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
      const bowl = BOWLS.food;
      const arrived = moveCat(state, c, c.targetX, c.targetY, dt, 1.05);
      if (arrived) {
        if (state.resources.foodBowl > 0.5) {
          const eaters = state.cats.filter(o => o !== c && o.action === 'eat');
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
              other.targetX = clamp(other.x + dx / len * 58, 45, 595);
              other.targetY = clamp(other.y + dy / len * 58, 135, 375);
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
      const bowl = BOWLS.food;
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
      const bowl = BOWLS.food;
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
      const bowl = BOWLS.water;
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
      const bowl = BOWLS.water;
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
      const bowl = BOWLS.water;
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
        c.targetX = clamp(c.x + rnd(-55, 55), 55, 585);
        c.targetY = clamp(c.y + rnd(-38, 38), 140, 372);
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
        c.targetX = clamp(c.x + dx / len * 34, 50, 590);
        c.targetY = clamp(c.y + dy / len * 34, 135, 375);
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
        if (recon && state.cats.includes(recon) && chance(0.55)) {
          c.action = 'reconcile'; c.targetId = recon.id; c.actionTimer = 5;
        } else finishAction(c, 0.8);
        break;
      }
      if (!other || other.action !== 'fight') { finishAction(c, 0.7); break; }
      faceToward(c, other.x, other.y, dt, 8);
      if (chance(dt * 5)) sparkles(fx, (c.x + other.x) / 2, (c.y + other.y) / 2 - 8, 2, '#ef8f82');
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
        if (c.sex === 'f' && !c.litterDone && partner && state.cats.includes(partner)) {
          c.litterDone = true;
          createLitter(state, c, partner, fx);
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
