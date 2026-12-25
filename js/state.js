// ============================================================
// CAT WORLD · state.js
// Game state, cat factory, permanent records, litters, save/load.
// ============================================================
import {
  BREEDS, PURE_BREED_IDS, CAT_NAMES, ORIGINS, BURROWS, SLEEP_SPOTS, BOWLS, DONATION_SPOTS,
  SAVE_KEY, MAX_LOG, DAY_SECONDS, WORLD_DAY_SECONDS, NURSERY_BOX, PREGNANCY_SECONDS,
  GROWTH_STAGE_IDS, GROWTH_STAGE_LABELS, clockParts, dayNumberAt, ageLabel, ageGroup,
  growthStageForAge, growthStageOf, isKittenStage, stageIndexForAge,
  clamp, rnd, rndInt, pick, chance, uid, FUR_PALETTES,
} from './config.js';
import {
  sanitizeGenome, randomGenome, breedGenome, expressGenome, inheritGenome, childBreed,
  breedDisplayName, randomPersonality, coatDescription, eyeDescription, genomeSignature, LOCI,
} from './genetics.js';

export const BB_GENOME = {
  base: ['O', 'O'], pattern: ['T', 'T'], white: ['W', 'W'], point: ['C', 'C'],
  dilute: ['D', 'D'], hair: ['S', 'S'], ear: ['R', 'R'], tail: ['L', 'L'],
  body: ['N', 'N'], eyes: ['blue', 'lightblue'],
};

export function defaultResources() {
  return { foodBowl: 62, waterBowl: 58, foodBags: 1, money: 0, bowlCapacity: 100 };
}
export function defaultUpgrades() {
  return { blankets: false, playCrate: false, fountain: false };
}

export function defaultAnim() {
  return {
    earTwitch: 0, earSide: 1, jumpY: 0, jumpV: 0, headDip: 0, headSway: 0,
    purr: 0, shock: 0, crouch: 0, tailBoost: 0, bobPhase: rnd(0, 7),
    lick: 0, crouchWiggle: 0, petHearts: 0, sleepPhase: rnd(0, 6),
  };
}

export function uniqueCatName(state) {
  const used = new Set();
  for (const c of state.cats) used.add(c.name);
  for (const id in state.records) used.add(state.records[id].name);
  const free = CAT_NAMES.filter(n => !used.has(n));
  if (free.length) return pick(free);
  let n = pick(CAT_NAMES), i = 2;
  while (used.has(n + ' ' + i)) i++;
  return n + ' ' + i;
}

export function makeCat(opts = {}) {
  const breed = opts.breed && BREEDS[opts.breed] ? opts.breed : 'mixed';
  const genome = sanitizeGenome(opts.genome || (breed === 'mixed' ? randomGenome() : breedGenome(breed)));
  const sex = opts.sex === 'm' ? 'm' : opts.sex === 'f' ? 'f' : chance(0.5) ? 'f' : 'm';
  const special = opts.special || null;
  const phenotype = expressGenome(genome, sex, special);
  const ageDays = opts.ageDays ?? rnd(120, 700);
  const personality = opts.personality || randomPersonality(breed);
  const id = opts.id || uid('cat');
  const growthStage = opts.growthStage && GROWTH_STAGE_IDS.includes(opts.growthStage)
    ? opts.growthStage : growthStageForAge(ageDays);
  const birthAt = Number.isFinite(opts.birthAt) ? opts.birthAt : null;
  const birthDay = opts.birthDay ?? (birthAt != null ? dayNumberAt(birthAt) : (1 - Math.floor(ageDays)));
  const cat = {
    id,
    name: opts.name || pick(CAT_NAMES),
    sex, breed, breedName: breedDisplayName({ breed, phenotype }),
    genome, phenotype, special,
    gen: opts.gen ?? 0,
    ageDays,
    birthDay,
    birthAt,
    birthTime: opts.birthTime || (birthAt != null ? clockParts(birthAt).text : null),
    parents: opts.parents || [],
    motherId: opts.motherId || null,
    fatherId: opts.fatherId || null,
    childrenIds: opts.childrenIds || [],
    siblingsIds: opts.siblingsIds || [],
    litterId: opts.litterId || null,
    litterSize: Number.isFinite(opts.litterSize) ? opts.litterSize : null,
    growthStage,
    growthHistory: Array.isArray(opts.growthHistory) ? opts.growthHistory : [],
    pregnancy: opts.pregnancy || null,
    pregnancyHistory: Array.isArray(opts.pregnancyHistory) ? opts.pregnancyHistory : [],
    nurseCooldown: opts.nurseCooldown ?? 0,
    personality,
    origin: opts.origin || 'stray',
    arrivedAtDay: opts.arrivedAtDay ?? 1,
    x: opts.x ?? rnd(90, 550),
    y: opts.y ?? rnd(150, 360),
    facing: opts.facing ?? rnd(-Math.PI, Math.PI),
    walkSpeed: opts.walkSpeed ?? ((24 + personality.active * 10 + rnd(-2, 2)) * (breed === 'sphynx' ? 1.08 : 1)),
    needs: opts.needs || {
      hunger: rnd(26, 52), thirst: rnd(22, 48), fatigue: rnd(16, 40),
      boredom: rnd(28, 56), loneliness: rnd(24, 50), libido: ageDays >= 24 ? rnd(16, 40) : 0,
    },
    relationships: opts.relationships || {},
    action: opts.action || 'wander',
    actionTimer: opts.actionTimer ?? rnd(1, 3),
    targetX: opts.targetX ?? rnd(80, 560),
    targetY: opts.targetY ?? rnd(150, 360),
    targetId: opts.targetId || null,
    socialKind: opts.socialKind || null,
    bubble: null,
    bubbleTimer: 0,
    mateCooldown: opts.mateCooldown ?? 0,
    huntCooldown: opts.huntCooldown ?? rnd(5, 18),
    nextReproCheck: opts.nextReproCheck ?? 0,
    arrivalExplore: opts.arrivalExplore ?? false,
    sleepSpotId: null,
    moving: false,
    walkPhase: rnd(0, 6),
    anim: { ...defaultAnim(), ...(opts.anim || {}) },
  };
  return cat;
}

function initialGrowthHistory(cat) {
  if (Array.isArray(cat.growthHistory) && cat.growthHistory.length) return cat.growthHistory.map(e => ({ ...e }));
  if (cat.birthAt == null) return [];
  const stage = cat.growthStage || growthStageOf(cat);
  return [{
    stage, label: GROWTH_STAGE_LABELS[stage], day: cat.birthDay,
    time: cat.birthTime || clockParts(cat.birthAt).text, at: cat.birthAt,
  }];
}

export function createRecordFromCat(cat, state) {
  const record = {
    id: cat.id,
    name: cat.name,
    sex: cat.sex,
    breed: cat.breed,
    breedName: cat.breedName,
    gen: cat.gen,
    ageDays: cat.ageDays,
    birthDay: cat.birthDay,
    birthAt: cat.birthAt ?? null,
    birthTime: cat.birthTime || (cat.birthAt != null ? clockParts(cat.birthAt).text : null),
    parents: [...(cat.parents || [])],
    motherId: cat.motherId || null,
    fatherId: cat.fatherId || null,
    childrenIds: [...(cat.childrenIds || [])],
    siblingsIds: [...(cat.siblingsIds || [])],
    litterId: cat.litterId || null,
    litterSize: cat.litterSize ?? null,
    growthStage: cat.growthStage || growthStageOf(cat),
    growthHistory: initialGrowthHistory(cat),
    fosterHistory: [],
    adoptionHistory: [],
    pregnancyHistory: [],
    litterHistory: [],
    genome: cat.genome,
    phenotype: cat.phenotype,
    special: cat.special || null,
    personality: cat.personality,
    origin: cat.origin || 'stray',
    arrivedAtDay: cat.arrivedAtDay ?? 1,
    status: 'active',
    adoptedAt: null,
    adoptedDay: null,
    ageAtAdoption: null,
    adopter: null,
    coat: coatDescription(cat),
    eyes: eyeDescription(cat),
  };
  state.records[cat.id] = record;
  return record;
}

export function syncRecord(state, cat) {
  const record = state.records[cat.id] || createRecordFromCat(cat, state);
  record.name = cat.name;
  record.sex = cat.sex;
  record.breed = cat.breed;
  record.breedName = cat.breedName;
  record.gen = cat.gen;
  record.ageDays = cat.ageDays;
  record.birthDay = cat.birthDay;
  record.birthAt = cat.birthAt ?? record.birthAt ?? null;
  record.birthTime = cat.birthTime || record.birthTime || (record.birthAt != null ? clockParts(record.birthAt).text : null);
  record.parents = [...(cat.parents || [])];
  record.motherId = cat.motherId || null;
  record.fatherId = cat.fatherId || null;
  record.childrenIds = [...(cat.childrenIds || [])];
  record.siblingsIds = [...(cat.siblingsIds || [])];
  record.litterId = cat.litterId || record.litterId || null;
  record.litterSize = cat.litterSize ?? record.litterSize ?? null;
  record.growthStage = cat.growthStage || growthStageOf(cat);
  record.growthHistory = initialGrowthHistory(cat);
  record.genome = cat.genome;
  record.phenotype = cat.phenotype;
  record.special = cat.special || null;
  record.personality = cat.personality;
  record.origin = cat.origin || 'stray';
  record.arrivedAtDay = cat.arrivedAtDay ?? 1;
  if (record.status !== 'adopted' && record.status !== 'foster') record.status = 'active';
  record.coat = coatDescription(cat);
  record.eyes = eyeDescription(cat);
  return record;
}

export function addCat(state, cat, relations = true) {
  if (!state.records[cat.id]) createRecordFromCat(cat, state);
  if (relations) {
    for (const other of state.cats) {
      if (other.id === cat.id) continue;
      if (cat.relationships[other.id] === undefined) cat.relationships[other.id] = rnd(-4, 8);
      if (other.relationships[cat.id] === undefined) other.relationships[cat.id] = rnd(-4, 8);
    }
  }
  if (!cat.nextReproCheck) cat.nextReproCheck = state.elapsed + rnd(60, 180);
  state.cats.push(cat);
  return cat;
}

export function archiveAdoption(state, cat, visitor) {
  const rec = syncRecord(state, cat);
  const cp = clockParts(state.elapsed);
  rec.status = 'adopted';
  rec.adoptedAt = cp.text;
  rec.adoptedDay = state.day;
  rec.ageAtAdoption = cat.ageDays;
  rec.ageAtAdoptionLabel = ageLabel(cat.ageDays);
  rec.adopter = {
    name: visitor.name,
    family: visitor.familyName + ' family',
    personality: visitor.personality.label,
    personalityId: visitor.personality.id,
    blurb: visitor.personality.blurb,
    appearance: { ...visitor.appearance },
    preference: visitor.preferenceText,
  };
  rec.adoptionHistory = Array.isArray(rec.adoptionHistory) ? rec.adoptionHistory : [];
  rec.adoptionHistory.push({
    day: rec.adoptedDay, time: rec.adoptedAt, at: state.elapsed,
    adopter: visitor.name, family: visitor.familyName + ' family',
    personality: visitor.personality.label, ageAtAdoption: ageLabel(cat.ageDays),
  });
  rec.coat = coatDescription(cat);
  rec.eyes = eyeDescription(cat);
  state.cats = state.cats.filter(c => c.id !== cat.id);
  for (const other of state.cats) {
    other.targetId = other.targetId === cat.id ? null : other.targetId;
    if (['social_approach', 'play_chase', 'mate_approach', 'follow_parent', 'reconcile'].includes(other.action)) {
      if (other.targetId === cat.id || other.targetId == null) {
        other.action = 'idle'; other.actionTimer = rnd(0.5, 1.5); other.targetId = null;
      }
    }
  }
  if (state.selectedId === cat.id) state.selectedId = null;
  return rec;
}

export function archiveFoster(state, cat, meta = {}) {
  const rec = state.records[cat.id] || createRecordFromCat(cat, state);
  const cp = clockParts(state.elapsed);
  const entry = {
    day: cp.day, time: cp.text, at: state.elapsed,
    home: meta.home || 'a temporary foster home',
    caregiver: meta.caregiver || 'a foster caregiver',
    reason: meta.reason || 'Temporary foster care for protection and looking after their needs.',
  };
  rec.status = 'foster';
  rec.fosteredAt = cp.text;
  rec.fosteredAtDay = cp.day;
  rec.ageAtFoster = cat.ageDays;
  rec.ageAtFosterLabel = ageLabel(cat.ageDays);
  rec.fosterHistory = Array.isArray(rec.fosterHistory) ? rec.fosterHistory : [];
  rec.fosterHistory.push(entry);
  rec.condition = meta.condition || rec.condition || null;
  rec.coat = coatDescription(cat);
  rec.eyes = eyeDescription(cat);
  rec.genome = cat.genome;
  rec.phenotype = cat.phenotype;
  rec.siblingsIds = [...(cat.siblingsIds || [])];
  rec.parents = [...(cat.parents || [])];
  rec.motherId = cat.motherId || null;
  rec.fatherId = cat.fatherId || null;
  if (state.selectedId === cat.id) state.selectedId = null;
  return { record: rec, entry };
}

export function hasNewbornKittens(state, cat) {
  if (!cat || cat.sex !== 'f') return false;
  return state.cats.some(k => k.motherId === cat.id && growthStageOf(k) === 'newborn');
}
export function getNewbornKittens(state, cat) {
  if (!cat) return [];
  return state.cats.filter(k => k.motherId === cat.id && growthStageOf(k) === 'newborn');
}
export function litterKittens(state, litterId) {
  if (!litterId) return [];
  return state.cats.filter(k => k.litterId === litterId && k.motherId);
}
export function isPregnant(cat) {
  return !!(cat && cat.pregnancy && cat.pregnancy.dueAt != null);
}

export function recordById(state, id) {
  if (!id) return null;
  return state.records[id] || null;
}
export function catById(state, id) {
  return state.cats.find(c => c.id === id) || null;
}
export function activeOrRecord(state, id) {
  return catById(state, id) || recordById(state, id);
}
export function getSiblings(state, record) {
  if (!record || !record.parents || record.parents.length < 2) return [];
  const [a, b] = record.parents;
  return Object.values(state.records).filter(r => r.id !== record.id && r.parents?.includes(a) && r.parents?.includes(b));
}
export function getParentRecords(state, record) {
  if (!record) return { mother: null, father: null };
  const mother = record.motherId ? state.records[record.motherId] : record.parents?.[0] ? state.records[record.parents[0]] : null;
  const father = record.fatherId ? state.records[record.fatherId] : record.parents?.[1] ? state.records[record.parents[1]] : null;
  return { mother: mother || null, father: father || null };
}

export function addLog(state, icon, text) {
  state.logs.unshift({ icon, text, time: clockParts(state.elapsed).text });
  if (state.logs.length > MAX_LOG) state.logs.length = MAX_LOG;
}

export function createMice() {
  const mice = [];
  BURROWS.forEach((b, i) => {
    mice.push({
      id: 'mouse_' + i + '_' + uid('m'),
      burrow: i,
      x: b.x + rnd(-8, 8),
      y: b.y + rnd(-8, 8),
      targetX: b.x + rnd(-22, 22),
      targetY: b.y + rnd(-18, 18),
      state: chance(0.35) ? 'hidden' : 'wander',
      timer: rnd(1, 4),
      hiddenTimer: chance(0.35) ? rnd(2, 9) : 0,
      facing: rnd(-Math.PI, Math.PI),
      walkPhase: rnd(0, 6),
    });
  });
  return mice;
}

function baseState() {
  return {
    version: 1,
    elapsed: 0,
    day: 1,
    cats: [],
    records: {},
    litters: {},
    pendingArrivals: [],
    fosterTrips: [],
    mice: [],
    donations: [],
    visitors: [],
    resources: defaultResources(),
    upgrades: defaultUpgrades(),
    logs: [],
    nextArrivalAt: 14,
    nextDonationAt: 3.2,
    nextVisitorAt: 30,
    selectedId: null,
    born: 0,
    hunts: 0,
  };
}

export function initialState() {
  const state = baseState();
  const bb = makeCat({
    name: 'BB Pelusa', sex: 'f', breed: 'persian', genome: { ...BB_GENOME }, special: 'bbpelusa',
    gen: 0, ageDays: 820, birthDay: -26, origin: 'stray', arrivedAtDay: 1,
    x: 210, y: 246, facing: -0.05, action: 'wander', actionTimer: 5,
    targetX: 368, targetY: 234, walkSpeed: 33,
    needs: { hunger: 32, thirst: 28, fatigue: 18, boredom: 42, loneliness: 36, libido: 24 },
  });
  addCat(state, bb);
  state.selectedId = bb.id;
  state.logs = [{
    icon: '🌙',
    text: 'Evening settles over the alley. BB Pelusa wakes up alone and curious.',
    time: '18:00',
  }];
  state.mice = createMice();
  return state;
}

function normalizeNeeds(n) {
  const def = { hunger: 35, thirst: 35, fatigue: 25, boredom: 35, loneliness: 30, libido: 20 };
  const out = {};
  for (const k of Object.keys(def)) out[k] = clamp(Number.isFinite(n?.[k]) ? n[k] : def[k], 0, 100);
  return out;
}

function normalizePregnancy(raw, state) {
  if (!raw || typeof raw !== 'object') return null;
  const fatherId = raw.fatherId || null;
  const conceivedAt = Number.isFinite(raw.conceivedAt) ? raw.conceivedAt : state.elapsed;
  const dueAt = Number.isFinite(raw.dueAt) ? raw.dueAt : conceivedAt + PREGNANCY_SECONDS;
  return {
    fatherId,
    conceivedAt,
    dueAt,
    dueDay: Number.isFinite(raw.dueDay) ? raw.dueDay : dayNumberAt(dueAt),
    status: 'expecting',
    progress: clamp((state.elapsed - conceivedAt) / PREGNANCY_SECONDS, 0, 1),
  };
}

function normalizeGrowthHistory(list, fallback) {
  if (Array.isArray(list) && list.length) {
    return list.filter(e => e && GROWTH_STAGE_IDS.includes(e.stage)).map(e => ({
      stage: e.stage,
      label: e.label || GROWTH_STAGE_LABELS[e.stage],
      day: Number.isFinite(e.day) ? e.day : fallback?.day ?? 1,
      time: e.time || fallback?.time || '18:00',
      at: Number.isFinite(e.at) ? e.at : fallback?.at ?? null,
    }));
  }
  return [];
}

export function normalizeCat(raw, state) {
  const breed = raw.breed && BREEDS[raw.breed] ? raw.breed : 'mixed';
  const sex = raw.sex === 'm' ? 'm' : 'f';
  const special = raw.special || null;
  const genome = sanitizeGenome(raw.genome || (breed === 'mixed' ? randomGenome() : breedGenome(breed)));
  const phenotype = expressGenome(genome, sex, special);
  const ageDays = Number.isFinite(raw.ageDays) ? Math.max(0, raw.ageDays) : 400;
  const growthStage = growthStageForAge(ageDays);
  const birthAt = Number.isFinite(raw.birthAt) ? raw.birthAt
    : (ageDays < 3 ? state.elapsed - ageDays * DAY_SECONDS : null);
  const birthDay = Number.isFinite(raw.birthDay) ? raw.birthDay
    : (birthAt != null ? dayNumberAt(birthAt) : 1 - Math.floor(ageDays));
  const growthHistory = normalizeGrowthHistory(raw.growthHistory, {
    day: birthDay, time: birthAt != null ? clockParts(birthAt).text : '18:00', at: birthAt,
  });
  if (!growthHistory.length && growthStage !== 'adult' && birthAt != null) {
    growthHistory.push({
      stage: growthStage, label: GROWTH_STAGE_LABELS[growthStage],
      day: birthDay, time: clockParts(birthAt).text, at: birthAt,
    });
  }
  const cat = makeCat({
    ...raw,
    id: raw.id || uid('cat'),
    name: raw.name || pick(CAT_NAMES),
    sex, breed, genome, special,
    ageDays,
    birthAt,
    birthDay,
    birthTime: raw.birthTime || (birthAt != null ? clockParts(birthAt).text : null),
    growthStage,
    growthHistory,
    litterId: raw.litterId || null,
    litterSize: Number.isFinite(raw.litterSize) ? raw.litterSize : null,
    siblingsIds: Array.isArray(raw.siblingsIds) ? raw.siblingsIds : [],
    pregnancy: normalizePregnancy(raw.pregnancy, state),
    personality: raw.personality || randomPersonality(breed),
    origin: raw.origin || 'stray',
    x: clamp(Number.isFinite(raw.x) ? raw.x : 250, 20, 620),
    y: clamp(Number.isFinite(raw.y) ? raw.y : 250, 110, 395),
  });
  cat.phenotype = phenotype;
  cat.breedName = breedDisplayName(cat);
  cat.needs = normalizeNeeds(raw.needs);
  cat.relationships = raw.relationships && typeof raw.relationships === 'object' ? raw.relationships : {};
  cat.anim = { ...defaultAnim(), ...(raw.anim || {}) };
  cat.anim.jumpY = 0; cat.anim.jumpV = 0;
  cat.bubble = null; cat.bubbleTimer = 0;
  cat.sleepSpotId = null;
  cat.nurseCooldown = Number.isFinite(raw.nurseCooldown) ? Math.max(0, raw.nurseCooldown) : 0;
  cat.pregnancyHistory = Array.isArray(raw.pregnancyHistory) ? raw.pregnancyHistory : [];
  if (['adopt_wait', 'pet', 'adopt_follow', 'mating', 'mate_approach', 'pet_visitor', 'go_nurse', 'nursing', 'follow_parent'].includes(cat.action)) {
    cat.action = 'idle'; cat.actionTimer = rnd(0.5, 1.5); cat.targetId = null;
  }
  if (growthStage === 'newborn') {
    cat.action = 'nursery_newborn'; cat.actionTimer = rnd(1, 2.5); cat.targetId = null;
  }
  if (!cat.action) { cat.action = 'idle'; cat.actionTimer = 1; }
  if (!Number.isFinite(cat.huntCooldown) || cat.huntCooldown < 0) cat.huntCooldown = rnd(5, 16);
  if (!cat.nextReproCheck || cat.nextReproCheck < state.elapsed) {
    cat.nextReproCheck = state.elapsed + rnd(30, 120);
  }
  if (state.elapsed < 1) cat.nextReproCheck = state.elapsed + rnd(60, 180);
  return cat;
}

export function normalizeState(raw) {
  const base = baseState();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cats)) return null;
  const state = { ...base, ...raw };
  state.version = 1;
  state.elapsed = Number.isFinite(raw.elapsed) ? raw.elapsed : 0;
  state.day = 1 + Math.floor(state.elapsed / WORLD_DAY_SECONDS);
  state.resources = { ...defaultResources(), ...(raw.resources || {}) };
  state.resources.foodBowl = clamp(state.resources.foodBowl ?? 0, 0, 100);
  state.resources.waterBowl = clamp(state.resources.waterBowl ?? 0, 0, 100);
  state.resources.foodBags = Math.max(0, state.resources.foodBags ?? 0);
  state.resources.money = Math.max(0, state.resources.money ?? 0);
  state.upgrades = { ...defaultUpgrades(), ...(raw.upgrades || {}) };
  state.records = raw.records && typeof raw.records === 'object' ? raw.records : {};
  state.cats = raw.cats.filter(c => c && c.id).map(c => normalizeCat(c, state));
  for (const cat of state.cats) {
    if (!state.records[cat.id]) createRecordFromCat(cat, state);
    else syncRecord(state, cat);
  }
  // normalize stored records (including adopted cats)
  for (const id of Object.keys(state.records)) {
    const r = state.records[id];
    if (!r || typeof r !== 'object') { delete state.records[id]; continue; }
    if (!r.id) r.id = id;
    const breed = r.breed && BREEDS[r.breed] ? r.breed : 'mixed';
    r.breed = breed;
    r.sex = r.sex === 'm' ? 'm' : 'f';
    if (r.genome) {
      r.genome = sanitizeGenome(r.genome);
      r.phenotype = expressGenome(r.genome, r.sex, r.special || null);
      r.breedName = r.breedName || breedDisplayName({ breed, phenotype: r.phenotype });
      r.coat = coatDescription(r.phenotype, r.special || null);
      r.eyes = eyeDescription(r.phenotype);
    }
    r.parents = Array.isArray(r.parents) ? r.parents : [];
    r.childrenIds = Array.isArray(r.childrenIds) ? r.childrenIds : [];
    r.personality = r.personality || randomPersonality(breed);
    if (!r.status) r.status = state.cats.some(c => c.id === r.id) ? 'active' : 'active';
    r.birthDay = Number.isFinite(r.birthDay) ? r.birthDay : 1;
    r.ageDays = Number.isFinite(r.ageDays) ? r.ageDays : 400;
  }
  state.mice = Array.isArray(raw.mice) && raw.mice.length ? raw.mice.map((m, i) => ({
    id: m.id || 'mouse_' + i,
    burrow: Number.isFinite(m.burrow) ? clamp(m.burrow, 0, BURROWS.length - 1) : i % BURROWS.length,
    x: Number.isFinite(m.x) ? m.x : BURROWS[i % BURROWS.length].x,
    y: Number.isFinite(m.y) ? m.y : BURROWS[i % BURROWS.length].y,
    targetX: Number.isFinite(m.targetX) ? m.targetX : BURROWS[i % BURROWS.length].x,
    targetY: Number.isFinite(m.targetY) ? m.targetY : BURROWS[i % BURROWS.length].y,
    state: ['wander', 'hidden', 'flee'].includes(m.state) ? m.state : 'wander',
    timer: Number.isFinite(m.timer) ? m.timer : rnd(1, 4),
    hiddenTimer: Number.isFinite(m.hiddenTimer) ? m.hiddenTimer : 0,
    facing: Number.isFinite(m.facing) ? m.facing : rnd(-Math.PI, Math.PI),
    walkPhase: Number.isFinite(m.walkPhase) ? m.walkPhase : rnd(0, 6),
  })) : createMice();
  state.donations = Array.isArray(raw.donations) ? raw.donations.filter(d => d && ['food', 'money'].includes(d.type)) : [];
  state.visitors = [];
  state.logs = Array.isArray(raw.logs) ? raw.logs.slice(0, MAX_LOG) : [];
  state.nextArrivalAt = Number.isFinite(raw.nextArrivalAt) ? raw.nextArrivalAt : state.elapsed + 8;
  if (state.nextArrivalAt < state.elapsed) state.nextArrivalAt = state.elapsed + rnd(5, 12);
  state.nextDonationAt = Number.isFinite(raw.nextDonationAt) ? raw.nextDonationAt : state.elapsed + rnd(3, 8);
  if (state.nextDonationAt < state.elapsed) state.nextDonationAt = state.elapsed + rnd(3, 8);
  state.nextVisitorAt = state.elapsed + rnd(24, 40);
  state.selectedId = state.cats.some(c => c.id === raw.selectedId) ? raw.selectedId : null;
  state.born = Number.isFinite(raw.born) ? raw.born : 0;
  state.hunts = Number.isFinite(raw.hunts) ? raw.hunts : 0;
  state.day = 1 + Math.floor(state.elapsed / WORLD_DAY_SECONDS);
  return state;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch (e) {
    return null;
  }
}

export function serializeState(state) {
  const copy = {
    ...state,
    visitors: [],
    cats: state.cats.map(c => ({ ...c, bubble: null, bubbleTimer: 0 })),
  };
  // sync permanent record snapshots of active cats before writing
  for (const cat of state.cats) syncRecord(state, cat);
  copy.records = state.records;
  return JSON.parse(JSON.stringify(copy));
}

export function saveState(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(serializeState(state)));
    return true;
  } catch (e) {
    return false;
  }
}

// Create a kitten from two active parents.
export function createKitten(state, mom, dad) {
  const genome = inheritGenome(mom, dad);
  const sex = chance(0.5) ? 'm' : 'f';
  const breed = childBreed(mom, dad);
  const phenotype = expressGenome(genome, sex, null);
  const name = uniqueCatName(state);
  const kid = makeCat({
    name, sex, breed, genome, gen: Math.max(mom.gen || 0, dad.gen || 0) + 1,
    ageDays: 0, birthDay: state.day, parents: [mom.id, dad.id],
    motherId: mom.id, fatherId: dad.id,
    origin: 'born_in_alley', arrivedAtDay: state.day,
    x: clamp(mom.x + rnd(-16, 16), 40, 600),
    y: clamp(mom.y + rnd(-12, 14), 130, 375),
    action: 'idle', actionTimer: rnd(1.2, 2.8),
    needs: { hunger: rnd(20, 34), thirst: rnd(14, 28), fatigue: rnd(32, 55), boredom: rnd(40, 62), loneliness: rnd(38, 60), libido: 0 },
  });
  kid.phenotype = phenotype;
  kid.breedName = breedDisplayName(kid);
  addCat(state, kid);
  // newborn has a strong bond with parents
  kid.relationships[mom.id] = 55;
  kid.relationships[dad.id] = 40;
  mom.relationships[kid.id] = 60;
  dad.relationships[kid.id] = 35;
  mom.childrenIds = [...new Set([...(mom.childrenIds || []), kid.id])];
  dad.childrenIds = [...new Set([...(dad.childrenIds || []), kid.id])];
  syncRecord(state, mom);
  syncRecord(state, dad);
  return kid;
}

export function findSleepSpot(state, cat) {
  const spots = SLEEP_SPOTS.map(spot => {
    const sleepers = state.cats.filter(o => o.id !== cat.id && o.action === 'sleep' && o.sleepSpotId === spot.id);
    return { spot, free: spot.cap - sleepers.length, d: Math.hypot(spot.x - cat.x, spot.y - cat.y) };
  }).filter(s => s.free > 0 || state.upgrades.blankets && s.free >= 0);
  if (!spots.length) return null;
  spots.sort((a, b) => (a.spot.cap - a.free) - (b.spot.cap - b.free) || a.d - b.d);
  // prefer nearest among spots with room
  const available = spots.filter(s => s.free > 0);
  if (!available.length) return null;
  available.sort((a, b) => a.d - b.d);
  return available[0].spot;
}
