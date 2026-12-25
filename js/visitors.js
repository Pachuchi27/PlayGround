// ============================================================
// CAT WORLD · visitors.js
// Human visitors, preferences, adoption request flow and animations.
// ============================================================
import {
  ENTRANCES, BREEDS, PURE_BREED_IDS, VISITOR_NAMES, FAMILY_NAMES, VISITOR_PERSONALITIES,
  SKIN_TONES, HAIR_COLORS, SHIRT_COLORS, PANTS_COLORS, VIEW_W, VIEW_H,
  clamp, rnd, pick, chance, weighted, lerpAngle, uid, ageGroup, clockParts,
} from './config.js';
import {
  catById, addLog, archiveAdoption, syncRecord, addNotification, hasNewbornKittens,
} from './state.js';
import { bubble, note, sound, hearts, heartsBig, floatText } from './fx.js';

const COLOR_LABELS = {
  white: 'a white coat', orange: 'orange fur', black: 'a black coat', gray: 'gray fur',
  blue: 'blue-gray fur', chocolate: 'chocolate fur', cream: 'cream fur',
  calico: 'calico patches', tortoiseshell: 'a tortoiseshell coat', colorpoint: 'colorpoint markings',
};
const TRAIT_LABELS = {
  playful: 'a playful side', curious: 'a curious mind', affectionate: 'a cuddly nature',
  independent: 'an independent spirit', hunter: 'a hunter’s instinct',
};
const TRAIT_KEYS = { playful: 'active', curious: 'curious', affectionate: 'affectionate', independent: 'independent', hunter: 'hunter' };

function matchesColor(cat, color) {
  const ph = cat.phenotype;
  if (!ph) return false;
  switch (color) {
    case 'white': return ['van', 'calico', 'bicolor', 'tuxedo'].includes(ph.pattern) || ph.pattern === 'colorpoint';
    case 'orange': return ['orange', 'cream'].includes(ph.baseColor) || ['calico', 'tortoiseshell'].includes(ph.pattern);
    case 'black': return ph.baseColor === 'black' || ph.pattern === 'tuxedo' || ph.pattern === 'tortoiseshell';
    case 'gray': return ph.baseColor === 'blue';
    case 'blue': return ph.baseColor === 'blue';
    case 'chocolate': return ['chocolate', 'lilac'].includes(ph.baseColor) || ['chocolate', 'lilac'].includes(ph.pointKey);
    case 'cream': return ph.baseColor === 'cream' || ph.pointKey === 'cream';
    case 'calico': return ph.pattern === 'calico';
    case 'tortoiseshell': return ['tortoiseshell', 'calico'].includes(ph.pattern);
    case 'colorpoint': return ph.pattern === 'colorpoint';
    default: return false;
  }
}

function matchesEye(cat, eye) {
  const ph = cat.phenotype;
  if (!ph) return false;
  if (eye === 'heterochromia') return !!ph.heterochromia;
  return ph.eyeColor === eye || ph.eyeColor2 === eye;
}

function matchesTrait(cat, trait) {
  const key = TRAIT_KEYS[trait];
  return key ? (cat.personality[key] || 0) >= 0.62 : false;
}

function preferenceText(pref) {
  const parts = [];
  parts.push(pref.age === 'any' ? 'any age' : pref.age === 'kitten' ? 'a kitten' : 'an adult cat');
  if (pref.breed !== 'any') parts.push(BREEDS[pref.breed]?.name || pref.breed);
  if (pref.color !== 'any') parts.push(COLOR_LABELS[pref.color] || pref.color);
  if (pref.eye !== 'any') parts.push(pref.eye === 'heterochromia' ? 'different-colored eyes' : `${pref.eye} eyes`);
  if (pref.trait !== 'any') parts.push(TRAIT_LABELS[pref.trait] || pref.trait);
  return parts.join(' · ');
}

export function makeVisitor(state) {
  const used = new Set(state.visitors.map(v => v.name));
  const freeNames = VISITOR_NAMES.filter(n => !used.has(n));
  const name = freeNames.length ? pick(freeNames) : pick(VISITOR_NAMES);
  const familyName = pick(FAMILY_NAMES);
  const personality = pick(VISITOR_PERSONALITIES);
  const entrance = pick(ENTRANCES);
  const observePoint = pick([{ x: 338, y: 222 }, { x: 210, y: 304 }, { x: 452, y: 286 }, { x: 320, y: 340 }]);
  const appearance = {
    skin: pick(SKIN_TONES), hair: pick(HAIR_COLORS), shirt: pick(SHIRT_COLORS),
    pants: pick(PANTS_COLORS), hairStyle: pick(['short', 'bob', 'long', 'bun', 'cap']),
    accessory: pick(['none', 'none', 'scarf', 'glasses', 'bag', 'hat']),
  };
  const pref = {
    age: weighted([{ v: 'any', w: 44 }, { v: 'adult', w: 36 }, { v: 'kitten', w: 20 }]),
    breed: chance(0.46) ? pick(PURE_BREED_IDS) : 'any',
    color: chance(0.56) ? pick(['white', 'orange', 'black', 'gray', 'blue', 'chocolate', 'cream', 'calico', 'tortoiseshell', 'colorpoint']) : 'any',
    eye: chance(0.3) ? pick(['blue', 'amber', 'green', 'heterochromia', 'lightblue']) : 'any',
    trait: chance(0.52) ? pick(['playful', 'curious', 'affectionate', 'independent', 'hunter']) : 'any',
  };
  const inside = entrance.inside;
  return {
    id: uid('visitor'), name, familyName, personality, appearance, pref,
    preferenceText: preferenceText(pref),
    entranceId: entrance.id,
    exitTarget: entrance.id === 'west' ? { x: -36, y: 286 } : entrance.id === 'east' ? { x: VIEW_W + 36, y: 232 } : { x: 432, y: VIEW_H + 34 },
    x: entrance.x, y: entrance.y,
    facing: Math.atan2(inside.y - entrance.y, inside.x - entrance.x),
    dir: inside.x < entrance.x ? -1 : 1,
    observePoint,
    state: 'enter', timer: 0, targetCatId: null, matchScore: 0,
    walkPhase: rnd(0, 6), moving: false, crouch: 0,
    adopting: false, rejected: false, bubble: null, bubbleTimer: 0,
  };
}

export function scoreCatForVisitor(state, v, cat) {
  let score = 0;
  const ag = ageGroup(cat);
  if (v.pref.age !== 'any') score += v.pref.age === ag ? 3.2 : -1;
  if (v.pref.breed !== 'any') score += cat.breed === v.pref.breed ? 3.6 : 0;
  if (v.pref.color !== 'any') score += matchesColor(cat, v.pref.color) ? 2.4 : 0;
  if (v.pref.eye !== 'any') score += matchesEye(cat, v.pref.eye) ? 2.2 : 0;
  if (v.pref.trait !== 'any') score += matchesTrait(cat, v.pref.trait) ? 2.0 : 0;
  score += (cat.personality.social || 0) * 0.5;
  score += rnd(0, 1.4);
  return score;
}

export function visitorMatchSummary(state, v, cat) {
  const parts = [];
  const ag = ageGroup(cat);
  if (v.pref.age === 'any') parts.push('open to any age');
  else if (v.pref.age === ag) parts.push(v.pref.age === 'kitten' ? 'wanted a kitten — perfect!' : 'wanted an adult cat — perfect!');
  else parts.push(v.pref.age === 'kitten' ? 'had hoped for a kitten' : 'had hoped for an adult');
  if (v.pref.breed !== 'any') parts.push(cat.breed === v.pref.breed ? `adores ${BREEDS[v.pref.breed]?.name}` : `had a soft spot for ${BREEDS[v.pref.breed]?.name}`);
  if (v.pref.color !== 'any') parts.push(matchesColor(cat, v.pref.color) ? `loves ${COLOR_LABELS[v.pref.color]}` : `usually likes ${COLOR_LABELS[v.pref.color]}`);
  if (v.pref.eye !== 'any') {
    const eyeLabel = v.pref.eye === 'heterochromia' ? 'different-colored eyes' : `${v.pref.eye} eyes`;
    parts.push(matchesEye(cat, v.pref.eye) ? `fell for those ${eyeLabel}` : `likes ${eyeLabel}`);
  }
  if (v.pref.trait !== 'any') parts.push(matchesTrait(cat, v.pref.trait) ? `loves ${TRAIT_LABELS[v.pref.trait]}` : `likes ${TRAIT_LABELS[v.pref.trait]}`);
  return parts;
}

function selectCatForVisitor(state, v) {
  const candidates = state.cats.filter(c => {
    if (['adopt_follow', 'adopt_wait', 'pet', 'mating', 'mate_approach', 'nursery_newborn', 'go_nurse', 'nursing', 'arrival'].includes(c.action)) return false;
    if (c.sex === 'f' && (hasNewbornKittens(state, c) || c.pregnancy)) return false;
    return true;
  });
  if (!candidates.length) return null;
  const scored = candidates.map(c => ({ c, score: scoreCatForVisitor(state, v, c) }));
  scored.sort((a, b) => b.score - a.score);
  return scored[0];
}

function exitFor(v) {
  return v.exitTarget || (v.entranceId === 'west' ? { x: -36, y: 286 } : v.entranceId === 'east' ? { x: VIEW_W + 36, y: 232 } : { x: 432, y: VIEW_H + 34 });
}

function moveVisitor(v, tx, ty, dt, speed = 54) {
  const dx = tx - v.x, dy = ty - v.y, len = Math.hypot(dx, dy);
  v.moving = false;
  if (len < 0.8) return true;
  if (Math.abs(dx) > 0.8) v.dir = dx < 0 ? -1 : 1;
  v.facing = lerpAngle(v.facing, Math.atan2(dy, dx), clamp(dt * 8, 0, 1));
  const step = Math.min(len, speed * dt);
  v.x += (dx / len) * step;
  v.y += (dy / len) * step;
  v.moving = true;
  v.walkPhase += dt * 8;
  return len - step < 2.4;
}

function faceVisitor(v, tx, ty, dt) {
  v.facing = lerpAngle(v.facing, Math.atan2(ty - v.y, tx - v.x), clamp(dt * 6, 0, 1));
  if (Math.abs(tx - v.x) > 2) v.dir = tx < v.x ? -1 : 1;
}

function spawnVisitorIfReady(state, fx) {
  if (state.visitors.length) return;
  if (state.elapsed < state.nextVisitorAt) return;
  if (!state.cats.length) { state.nextVisitorAt = state.elapsed + 8; return; }
  const v = makeVisitor(state);
  state.visitors.push(v);
  state.nextVisitorAt = state.elapsed + 99999;
  addLog(state, '🚶', `${v.name} from the ${v.familyName} family stepped into the alley, hoping to adopt a cat.`);
  note(fx, 'A visitor is looking for a cat to adopt…', 'soft');
  sound(fx, 'visitor');
}

export function acceptAdoption(state, visitorId, fx) {
  const v = state.visitors.find(x => x.id === visitorId);
  if (!v) return false;
  const cat = catById(state, v.targetCatId);
  if (!cat) { v.state = 'leave'; v.adopting = false; return false; }
  v.state = 'approach'; v.adopting = true; v.timer = 0; v.crouch = 0;
  cat.action = 'pet'; cat.targetId = v.id; cat.anim.purr = 2; cat.anim.shock = 0;
  cat.anim.crouch = 0; cat.moving = false; cat.sleepSpotId = null;
  bubble(cat, '♥', 1.4); bubble(v, '♥', 1.4);
  addLog(state, '🤝', `${v.name} chose ${cat.name}. They are getting to know each other!`);
  addNotification(state, '✅', `You approved ${v.name} ${v.familyName}'s adoption request for ${cat.name}.`, 'adoption-decision', { visitorId: v.id, catId: cat.id });
  note(fx, `${v.name} is approaching ${cat.name}…`, 'soft');
  sound(fx, 'meow');
  return true;
}

export function rejectAdoption(state, visitorId, fx) {
  const v = state.visitors.find(x => x.id === visitorId);
  if (!v) return false;
  const cat = catById(state, v.targetCatId);
  v.state = 'leave'; v.adopting = false; v.rejected = true; v.timer = 0; v.crouch = 0;
  bubble(v, '…', 1.6);
  if (cat && (['pet', 'adopt_wait'].includes(cat.action) || cat.targetId === v.id)) {
    cat.action = 'idle'; cat.actionTimer = rnd(0.5, 1.2); cat.targetId = null;
    cat.anim.crouch = 0; cat.anim.shock = 0.4; bubble(cat, '?', 1.4);
  }
  if (cat) {
    const rec = syncRecord(state, cat);
    const cp = clockParts(state.elapsed);
    rec.adoptionAttempts = Array.isArray(rec.adoptionAttempts) ? rec.adoptionAttempts : [];
    rec.adoptionAttempts.push({
      day: cp.day, time: cp.text, at: state.elapsed,
      visitor: `${v.name} ${v.familyName}`,
      outcome: 'declined',
      detail: `Adoption request from the ${v.familyName} family was declined by the player; ${cat.name} stays in the alley.`,
    });
  }
  const text = `Adoption declined. ${cat ? cat.name : 'The cat'} stays in the alley.`;
  addLog(state, '🚶', `${v.name} decided not to adopt ${cat ? cat.name : 'a cat'} and headed for the exit.`);
  addNotification(state, '✋', `${text} (${v.name} ${v.familyName})`, 'adoption-decision', { visitorId: v.id, catId: cat?.id });
  note(fx, text);
  return true;
}

export function updateVisitors(state, dt, fx) {
  spawnVisitorIfReady(state, fx);
  for (const v of [...state.visitors]) {
    if (!state.visitors.includes(v)) continue;
    v.moving = false;
    if (v.bubbleTimer > 0) { v.bubbleTimer -= dt; if (v.bubbleTimer <= 0) v.bubble = null; }
    if (v.timer > 0) v.timer -= dt;

    switch (v.state) {
      case 'enter': {
        const arrived = moveVisitor(v, v.observePoint.x, v.observePoint.y, dt, 54);
        if (arrived) {
          v.state = 'observe'; v.timer = 2.6; bubble(v, '…', 2.6);
          addLog(state, '👀', `${v.name} is observing the cats in the alley.`);
        }
        break;
      }
      case 'observe': {
        const nearest = state.cats.slice().sort((a, b) => Math.hypot(a.x - v.x, a.y - v.y) - Math.hypot(b.x - v.x, b.y - v.y))[0];
        if (nearest) faceVisitor(v, nearest.x, nearest.y, dt);
        if (v.timer <= 0) {
          const chosen = selectCatForVisitor(state, v);
          if (!chosen) {
            v.state = 'leave'; v.adopting = false; v.rejected = true;
            addLog(state, '🚶', `${v.name} didn't find the right cat today and left the alley.`);
            break;
          }
          const { c: cat, score } = chosen;
          v.targetCatId = cat.id;
          v.matchScore = score;
          v.state = 'waiting';
          v.timer = 0;
          bubble(v, '♥', 2);
          addNotification(state, '💞', `${v.name} ${v.familyName} would like to adopt ${cat.name}. Your decision is waiting.`, 'adoption-request', { visitorId: v.id, catId: cat.id });
          if (fx.onAdoptionRequest) fx.onAdoptionRequest(v, cat);
          else v.state = 'leave';
        }
        break;
      }
      case 'waiting':
        break;
      case 'approach': {
        const cat = catById(state, v.targetCatId);
        if (!cat) { v.state = 'leave'; v.adopting = false; break; }
        cat.action = 'pet'; cat.targetId = v.id; cat.anim.purr = Math.max(cat.anim.purr, 1.2);
        const d = Math.hypot(cat.x - v.x, cat.y - v.y);
        if (d < 30) {
          v.state = 'crouch'; v.timer = 1.35; v.crouch = 1; bubble(v, '♥', 1.4);
          bubble(cat, '♥', 1.3);
          cat.anim.purr = 2.2; cat.anim.tailBoost = 1;
          hearts(fx, (v.x + cat.x) / 2, (v.y + cat.y) / 2 - 12, 4, 12);
          sound(fx, 'purr');
        } else {
          moveVisitor(v, cat.x + (v.x < cat.x ? -22 : 22), cat.y + 4, dt, 55);
          faceVisitor(v, cat.x, cat.y, dt);
        }
        break;
      }
      case 'crouch': {
        const cat = catById(state, v.targetCatId);
        if (!cat) { v.state = 'leave'; v.adopting = false; break; }
        v.crouch = 1; faceVisitor(v, cat.x, cat.y, dt);
        cat.action = 'pet'; cat.targetId = v.id; cat.anim.purr = 2.2;
        if (chance(dt * 3.5)) hearts(fx, (v.x + cat.x) / 2, (v.y + cat.y) / 2 - 12, 2, 10);
        if (v.timer <= 0) {
          v.state = 'pet'; v.timer = 3.1; bubble(v, '♥', 1.4);
          addLog(state, '🤲', `${v.name} crouched down and gently petted ${cat.name}.`);
        }
        break;
      }
      case 'pet': {
        const cat = catById(state, v.targetCatId);
        if (!cat) { v.state = 'leave'; v.adopting = false; break; }
        v.crouch = 1; faceVisitor(v, cat.x, cat.y, dt);
        cat.action = 'pet'; cat.targetId = v.id; cat.anim.purr = 2.4;
        cat.anim.crouch = 0.15; cat.anim.tailBoost = 1;
        if (chance(dt * 3.2)) heartsBig(fx, (v.x + cat.x) / 2, (v.y + cat.y) / 2 - 13);
        if (v.timer <= 0) {
          v.state = 'leave'; v.adopting = true; v.crouch = 0; bubble(v, '♥', 1.4);
          cat.action = 'adopt_follow'; cat.targetId = v.id; cat.anim.purr = 2;
          cat.anim.crouch = 0; cat.sleepSpotId = null; bubble(cat, '♥', 1.4);
          addLog(state, '🏡', `${cat.name} is following ${v.name} toward the exit!`);
        }
        break;
      }
      case 'leave': {
        const target = exitFor(v);
        const cat = v.adopting ? catById(state, v.targetCatId) : null;
        if (cat) {
          if (cat.action !== 'adopt_follow') { cat.action = 'adopt_follow'; cat.targetId = v.id; }
        }
        const arrived = moveVisitor(v, target.x, target.y, dt, 58);
        const offscreen = v.x < -22 || v.x > VIEW_W + 22 || v.y > VIEW_H + 22 || v.y < -22;
        if (arrived || offscreen) {
          if (v.adopting && cat) {
            const rec = archiveAdoption(state, cat, v);
            if (rec) {
              addLog(state, '🏡', `${rec.name} was adopted by ${v.name} (${rec.adopter.family})!`);
              addNotification(state, '🏡', `${rec.name} was adopted by ${v.name} ${v.familyName} and went home to a new family.`, 'adoption', { catId: rec.id, visitorId: v.id });
              note(fx, `${rec.name} has found a new home with ${v.name}!`, 'gold');
              sound(fx, 'adopt');
              if (fx.onAdoptionComplete) fx.onAdoptionComplete(rec, v);
            }
          } else {
            addLog(state, '🚶', `${v.name} left the alley without adopting today.`);
            if (!v.rejected) note(fx, `${v.name} headed home. The cats stay cozy in the alley.`, 'soft');
          }
          state.visitors = state.visitors.filter(x => x !== v);
          state.nextVisitorAt = state.elapsed + rnd(40, 68);
          if (state.selectedId && !state.cats.some(c => c.id === state.selectedId)) state.selectedId = null;
        }
        break;
      }
      default:
        v.state = 'leave';
    }
  }
}
