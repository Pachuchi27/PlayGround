// ============================================================
// CAT WORLD · state.js
// Game state, cat factory, permanent records, litters, save/load.
// ============================================================
import {
  BREEDS, PURE_BREED_IDS, CAT_NAMES, ORIGINS, BURROWS, SLEEP_SPOTS, BOWLS, DONATION_SPOTS,
  SAVE_KEY, MAX_LOG, DAY_SECONDS, WORLD_DAY_SECONDS, NURSERY_BOX, PREGNANCY_SECONDS, KITTEN_ADULT_DAYS,
  GROWTH_STAGE_IDS, GROWTH_STAGE_LABELS, clockParts, dayNumberAt, ageLabel, ageGroup,
  growthStageForAge, growthStageOf, isKittenStage, stageIndexForAge,
  ZONE_IDS, zoneBounds, clampToZone, SHELTER_BEDS, LITTER_BOXES, SHELTER_CARRIER,
  SHELTER, SHELTER_ENTRANCE, SHELTER_VISITOR_POINTS, ENTRANCES, VIEW_H, VIEW_W,
  nurseryBoxFor, HEAT_INTERVAL_SECONDS, HEAT_DURATION_SECONDS,
  VISITOR_EVENT_INTERVAL, VISITOR_EVENT_FIRST_DAY,
  clamp, rnd, rndInt, pick, chance, uid, FUR_PALETTES,
} from './config.js';
import {
  sanitizeGenome, randomGenome, breedGenome, expressGenome, inheritGenome, childBreed,
  breedDisplayName, randomPersonality, coatDescription, eyeDescription, matchesBreedCriteria,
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

export function defaultAchievements() {
  return { breeds: {} };
}

export function isCoherentPurebred(breedId, phenotype) {
  if (!breedId || breedId === 'mixed' || !BREEDS[breedId]) return false;
  return matchesBreedCriteria(breedId, phenotype).matches;
}

// Permanently records the first offspring that fully meets a breed's criteria.
export function unlockBreedAchievement(state, breedId, cat, meta = {}) {
  if (!BREEDS[breedId] || breedId === 'mixed') return null;
  if (!state.achievements || typeof state.achievements !== 'object') state.achievements = defaultAchievements();
  if (!state.achievements.breeds || typeof state.achievements.breeds !== 'object') state.achievements.breeds = {};
  if (state.achievements.breeds[breedId]?.unlockedAt != null) return null;
  const cp = clockParts(state.elapsed);
  const entry = {
    breedId,
    breedName: BREEDS[breedId].name,
    unlockedAt: state.elapsed,
    day: cp.day,
    time: cp.text,
    catId: cat?.id || null,
    catName: cat?.name || null,
    motherName: meta.motherName || null,
    fatherName: meta.fatherName || null,
    litterId: meta.litterId || null,
  };
  state.achievements.breeds[breedId] = entry;
  return entry;
}

export function unlockAchievementsForPhenotype(state, phenotype, cat = null, meta = {}) {
  const unlocked = [];
  for (const id of PURE_BREED_IDS) {
    if (matchesBreedCriteria(id, phenotype).matches) {
      const entry = unlockBreedAchievement(state, id, cat, meta);
      if (entry) unlocked.push(entry);
    }
  }
  return unlocked;
}

export function unlockedBreedCount(state) {
  return PURE_BREED_IDS.reduce((n, id) => n + (state.achievements?.breeds?.[id] ? 1 : 0), 0);
}

export function defaultShelterState() {
  return {
    litterBoxes: LITTER_BOXES.map(b => ({
      id: b.id, name: b.name, x: b.x, y: b.y, w: b.w, h: b.h,
      waste: 0, cleanliness: 100, lastCleanedAt: 0,
    })),
    messes: [],
    toyPulses: {},
  };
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
  for (const p of state.pendingArrivals || []) if (p?.cat?.name) used.add(p.cat.name);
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
  const purebred = breed !== 'mixed' && matchesBreedCriteria(breed, phenotype).matches;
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
    purebred, purebredBreed: purebred ? breed : null,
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
    litterHistory: Array.isArray(opts.litterHistory) ? opts.litterHistory : [],
    fosterHistory: Array.isArray(opts.fosterHistory) ? opts.fosterHistory : [],
    adoptionHistory: Array.isArray(opts.adoptionHistory) ? opts.adoptionHistory : [],
    adoptionAttempts: Array.isArray(opts.adoptionAttempts) ? opts.adoptionAttempts : [],
    arrivalHistory: Array.isArray(opts.arrivalHistory) ? opts.arrivalHistory : [],
    nurseCooldown: opts.nurseCooldown ?? 0,
    fightCooldown: opts.fightCooldown ?? 0,
    litterTraining: clamp(Number.isFinite(opts.litterTraining) ? opts.litterTraining : 0, 0, 1),
    accidentCooldown: opts.accidentCooldown ?? 0,
    toiletCooldown: opts.toiletCooldown ?? rnd(8, 24),
    heat: opts.heat || null,
    nextHeatAt: Number.isFinite(opts.nextHeatAt) ? opts.nextHeatAt : null,
    heatPursuitCooldown: opts.heatPursuitCooldown ?? 0,
    heatLastTargetId: opts.heatLastTargetId || null,
    zone: ZONE_IDS.includes(opts.zone) ? opts.zone : 'alley',
    personality,
    origin: opts.origin || 'stray',
    arrivedAtDay: opts.arrivedAtDay ?? 1,
    x: opts.x ?? rnd(90, 550),
    y: opts.y ?? rnd(150, 360),
    facing: opts.facing ?? rnd(-Math.PI, Math.PI),
    walkSpeed: opts.walkSpeed ?? ((24 + personality.active * 10 + rnd(-2, 2)) * (breed === 'sphynx' ? 1.08 : 1)),
    needs: opts.needs || {
      hunger: rnd(26, 52), thirst: rnd(22, 48), fatigue: rnd(16, 40),
      boredom: rnd(28, 56), loneliness: rnd(24, 50), libido: ageDays >= KITTEN_ADULT_DAYS ? rnd(16, 40) : 0,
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
    purebred: !!cat.purebred,
    purebredBreed: cat.purebredBreed || null,
    gen: cat.gen,
    zone: cat.zone || 'alley',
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
    fosterHistory: Array.isArray(cat.fosterHistory) ? cat.fosterHistory.map(e => ({ ...e })) : [],
    adoptionHistory: Array.isArray(cat.adoptionHistory) ? cat.adoptionHistory.map(e => ({ ...e })) : [],
    adoptionAttempts: Array.isArray(cat.adoptionAttempts) ? cat.adoptionAttempts.map(e => ({ ...e })) : [],
    arrivalHistory: Array.isArray(cat.arrivalHistory) ? cat.arrivalHistory.map(e => ({ ...e })) : [],
    pregnancyHistory: Array.isArray(cat.pregnancyHistory) ? cat.pregnancyHistory.map(e => ({ ...e })) : [],
    litterHistory: Array.isArray(cat.litterHistory) ? cat.litterHistory.map(e => ({ ...e })) : [],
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
  record.purebred = !!cat.purebred;
  record.purebredBreed = cat.purebredBreed || null;
  record.gen = cat.gen;
  record.zone = cat.zone || 'alley';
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
  if (Array.isArray(cat.fosterHistory) && cat.fosterHistory.length) {
    record.fosterHistory = cat.fosterHistory.map(e => ({ ...e }));
  }
  if (Array.isArray(cat.adoptionHistory) && cat.adoptionHistory.length) {
    record.adoptionHistory = cat.adoptionHistory.map(e => ({ ...e }));
  }
  if (Array.isArray(cat.adoptionAttempts) && cat.adoptionAttempts.length) {
    record.adoptionAttempts = cat.adoptionAttempts.map(e => ({ ...e }));
  }
  if (Array.isArray(cat.arrivalHistory) && cat.arrivalHistory.length) {
    record.arrivalHistory = cat.arrivalHistory.map(e => ({ ...e }));
  }
  if (Array.isArray(cat.pregnancyHistory)) {
    record.pregnancyHistory = cat.pregnancyHistory.map(e => ({ ...e }));
  }
  if (Array.isArray(cat.litterHistory)) {
    record.litterHistory = cat.litterHistory.map(e => ({ ...e }));
  }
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
  rec.zone = cat.zone || rec.zone || 'alley';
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
  rec.adoptionAttempts = Array.isArray(rec.adoptionAttempts) ? rec.adoptionAttempts : [];
  rec.adoptionAttempts.push({
    day: rec.adoptedDay, time: rec.adoptedAt, at: state.elapsed,
    visitor: `${visitor.name} ${visitor.familyName}`,
    outcome: 'accepted',
    detail: `Approved adoption request from the ${visitor.familyName} family.`,
  });
  rec.arrivalHistory = Array.isArray(rec.arrivalHistory) ? rec.arrivalHistory : [];
  rec.arrivalHistory.push({
    type: 'adopted', day: rec.adoptedDay, time: rec.adoptedAt, at: state.elapsed,
    text: `Left the ${rec.zone === 'shelter' ? 'shelter' : 'alley'} and was adopted by ${visitor.name} ${visitor.familyName}.`,
  });
  rec.coat = coatDescription(cat);
  rec.eyes = eyeDescription(cat);
  state.cats = state.cats.filter(c => c.id !== cat.id);
  for (const other of state.cats) {
    other.targetId = other.targetId === cat.id ? null : other.targetId;
    if (['social_approach', 'play_chase', 'mate_approach', 'follow_parent', 'reconcile', 'go_nurse', 'nursing'].includes(other.action)) {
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
    id: uid('fosterlog'),
    day: cp.day, time: cp.text, at: state.elapsed,
    home: meta.home || 'a temporary foster home',
    caregiver: meta.caregiver || 'a foster caregiver',
    reason: meta.reason || 'Temporary foster care for protection and looking after their needs.',
    entryOrigin: meta.entryOrigin || 'arrival decision',
  };
  syncRecord(state, cat);
  rec.zone = cat.zone || rec.zone || 'alley';
  rec.status = 'foster';
  rec.fosteredAt = cp.text;
  rec.fosteredAtDay = cp.day;
  rec.ageAtFoster = cat.ageDays;
  rec.ageAtFosterLabel = ageLabel(cat.ageDays);
  rec.fosterHome = entry.home;
  rec.fosterCaregiver = entry.caregiver;
  rec.fosterHistory = Array.isArray(rec.fosterHistory) ? rec.fosterHistory : [];
  rec.fosterHistory.push(entry);
  rec.arrivalHistory = Array.isArray(rec.arrivalHistory) ? rec.arrivalHistory : [];
  rec.arrivalHistory.push({
    type: 'foster', day: cp.day, time: cp.text, at: state.elapsed,
    text: `Sent to temporary foster care at the ${entry.home} with ${entry.caregiver}.`,
    home: entry.home, caregiver: entry.caregiver, reason: entry.reason,
  });
  rec.condition = meta.condition || rec.condition || null;
  rec.origin = cat.origin || rec.origin || 'stray';
  rec.arrivedAtDay = cat.arrivedAtDay ?? rec.arrivedAtDay ?? cp.day;
  rec.coat = coatDescription(cat);
  rec.eyes = eyeDescription(cat);
  rec.genome = cat.genome;
  rec.phenotype = cat.phenotype;
  rec.siblingsIds = [...(cat.siblingsIds || [])];
  rec.parents = [...(cat.parents || [])];
  rec.motherId = cat.motherId || null;
  rec.fatherId = cat.fatherId || null;
  rec.growthStage = cat.growthStage || growthStageOf(cat);
  rec.growthHistory = initialGrowthHistory(cat);
  rec.pregnancyHistory = Array.isArray(cat.pregnancyHistory) ? cat.pregnancyHistory.map(e => ({ ...e })) : (rec.pregnancyHistory || []);
  rec.litterHistory = Array.isArray(cat.litterHistory) ? cat.litterHistory.map(e => ({ ...e })) : (rec.litterHistory || []);
  // Remove the active entity if it was already living in the alley.
  if (state.cats.some(c => c.id === cat.id)) {
    state.cats = state.cats.filter(c => c.id !== cat.id);
    for (const other of state.cats) {
      other.targetId = other.targetId === cat.id ? null : other.targetId;
      if (['social_approach', 'play_chase', 'mate_approach', 'follow_parent', 'reconcile', 'go_nurse', 'nursing'].includes(other.action)) {
        if (other.targetId === cat.id || other.targetId == null) {
          other.action = 'idle'; other.actionTimer = rnd(0.5, 1.5); other.targetId = null;
        }
      }
    }
  }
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
  if (!record) return [];
  const keys = new Set(Array.isArray(record.siblingsIds) ? record.siblingsIds : []);
  if (record.parents && record.parents.length >= 2) {
    const [a, b] = record.parents;
    for (const r of Object.values(state.records)) {
      if (r.id !== record.id && r.parents?.includes(a) && r.parents?.includes(b)) keys.add(r.id);
    }
  }
  if (record.litterId) {
    for (const r of Object.values(state.records)) {
      if (r.id !== record.id && r.litterId === record.litterId) keys.add(r.id);
    }
  }
  keys.delete(record.id);
  return [...keys].map(id => state.records[id]).filter(Boolean);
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

// Persistent notification history. Notifications stay available in the
// "Notices" panel after the transient toast disappears.
export function addNotification(state, icon, text, kind = 'info', meta = {}) {
  if (!Array.isArray(state.notifications)) state.notifications = [];
  const cp = clockParts(state.elapsed);
  const entry = {
    id: uid('notice'), icon, text, kind, day: cp.day, time: cp.text, at: state.elapsed,
    read: false, ...meta,
  };
  state.notifications.unshift(entry);
  if (state.notifications.length > 120) state.notifications.length = 120;
  return entry;
}

// Record a player-facing event in the log, notification history and toast.
export function notifyEvent(state, fx, icon, text, kind = 'info', tone = '', meta = {}) {
  addLog(state, icon, text);
  addNotification(state, icon, text, kind, meta);
  if (fx?.notify) fx.notify(text, tone);
}

export function unreadNotificationCount(state) {
  return (state.notifications || []).reduce((n, item) => n + (item && !item.read ? 1 : 0), 0);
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
    version: 2,
    elapsed: 0,
    day: 1,
    zone: 'alley',
    cats: [],
    records: {},
    litters: {},
    pendingArrivals: [],
    fosterTrips: [],
    mice: [],
    donations: [],
    visitors: [],
    shelter: defaultShelterState(),
    resources: defaultResources(),
    upgrades: defaultUpgrades(),
    achievements: defaultAchievements(),
    logs: [],
    notifications: [],
    nextArrivalAt: 14,
    nextDonationAt: 3.2,
    nextVisitorAt: DAY_SECONDS * (VISITOR_EVENT_FIRST_DAY - 1),
    nextVisitorEventAt: DAY_SECONDS * (VISITOR_EVENT_FIRST_DAY - 1),
    nextConflictCheckAt: 6,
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
  const def = { hunger: 35, thirst: 35, fatigue: 25, boredom: 35, loneliness: 30, libido: 20, bladder: 24 };
  const out = {};
  for (const k of Object.keys(def)) out[k] = clamp(Number.isFinite(n?.[k]) ? n[k] : def[k], 0, 100);
  return out;
}

function normalizeHeat(raw, cat, state) {
  const adult = growthStageForAge(cat.ageDays) === 'adult';
  if (!adult || cat.sex !== 'f') return null;
  let heat = raw && typeof raw === 'object' ? {
    active: !!raw.active,
    startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : null,
    endsAt: Number.isFinite(raw.endsAt) ? raw.endsAt : null,
  } : null;
  if (heat && heat.active && (!Number.isFinite(heat.endsAt) || state.elapsed >= heat.endsAt)) {
    heat = null;
  }
  return heat;
}

function defaultNextHeatAt(cat, state) {
  // Spread cycles independently using a stable per-cat offset.
  let hash = 0;
  for (const ch of String(cat.id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const offset = (hash % 1000) / 1000 * HEAT_INTERVAL_SECONDS;
  const first = state.elapsed + Math.min(HEAT_INTERVAL_SECONDS, 12 + offset);
  return first;
}

function normalizePregnancy(raw, state) {
  if (!raw || typeof raw !== 'object') return null;
  const fatherId = raw.fatherId || null;
  const conceivedAt = Number.isFinite(raw.conceivedAt) ? raw.conceivedAt : state.elapsed;
  const dueAt = Number.isFinite(raw.dueAt) ? raw.dueAt : conceivedAt + PREGNANCY_SECONDS;
  return {
    fatherId,
    fatherName: raw.fatherName || (fatherId ? state.records?.[fatherId]?.name || null : null),
    conceivedAt,
    dueAt,
    dueDay: Number.isFinite(raw.dueDay) ? raw.dueDay : dayNumberAt(dueAt),
    dueTime: raw.dueTime || clockParts(dueAt).text,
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
  let ageDays = Number.isFinite(raw.ageDays) ? Math.max(0, raw.ageDays) : 400;
  const birthAt = Number.isFinite(raw.birthAt) ? raw.birthAt
    : (ageDays < 3 ? state.elapsed - ageDays * DAY_SECONDS : null);
  if (birthAt != null) ageDays = Math.max(0, (state.elapsed - birthAt) / DAY_SECONDS);
  const growthStage = growthStageForAge(ageDays);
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
  const zone = ZONE_IDS.includes(raw.zone) ? raw.zone : 'alley';
  const fallbackPos = zone === 'shelter' ? { x: rnd(SHELTER.x1 + 30, SHELTER.x2 - 30), y: rnd(SHELTER.y1 + 30, SHELTER.y2 - 30) } : { x: 250, y: 250 };
  const pos = clampToZone(zone, Number.isFinite(raw.x) ? raw.x : fallbackPos.x, Number.isFinite(raw.y) ? raw.y : fallbackPos.y);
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
    zone,
    x: pos.x,
    y: pos.y,
    fightCooldown: Number.isFinite(raw.fightCooldown) ? Math.max(0, raw.fightCooldown) : 0,
    litterTraining: Number.isFinite(raw.litterTraining) ? raw.litterTraining : 0,
    accidentCooldown: Number.isFinite(raw.accidentCooldown) ? Math.max(0, raw.accidentCooldown) : 0,
    toiletCooldown: Number.isFinite(raw.toiletCooldown) ? Math.max(0, raw.toiletCooldown) : rnd(8, 24),
    heat: null,
    nextHeatAt: Number.isFinite(raw.nextHeatAt) ? raw.nextHeatAt : null,
    heatPursuitCooldown: Number.isFinite(raw.heatPursuitCooldown) ? Math.max(0, raw.heatPursuitCooldown) : 0,
    heatLastTargetId: raw.heatLastTargetId || null,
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
  cat.litterHistory = Array.isArray(raw.litterHistory) ? raw.litterHistory : [];
  cat.fosterHistory = Array.isArray(raw.fosterHistory) ? raw.fosterHistory : [];
  cat.adoptionHistory = Array.isArray(raw.adoptionHistory) ? raw.adoptionHistory : [];
  cat.adoptionAttempts = Array.isArray(raw.adoptionAttempts) ? raw.adoptionAttempts : [];
  cat.arrivalHistory = Array.isArray(raw.arrivalHistory) ? raw.arrivalHistory : [];
  cat.heat = normalizeHeat(raw.heat, cat, state);
  if (!Number.isFinite(cat.nextHeatAt)) cat.nextHeatAt = defaultNextHeatAt(cat, state);
  if (cat.pregnancy) {
    cat.pregnancy.progress = clamp((state.elapsed - cat.pregnancy.conceivedAt) / PREGNANCY_SECONDS, 0, 1);
  }
  if (['adopt_wait', 'pet', 'adopt_follow', 'mating', 'mate_approach', 'pet_visitor', 'go_nurse', 'nursing', 'follow_parent', 'nursery_newborn', 'use_litter', 'outside_accident', 'go_litter', 'go_accident', 'heat_pursue'].includes(cat.action)) {
    cat.action = 'idle'; cat.actionTimer = rnd(0.5, 1.5); cat.targetId = null;
  }
  if (growthStage === 'newborn') {
    const box = nurseryBoxFor(zone);
    cat.action = 'nursery_newborn'; cat.actionTimer = rnd(1, 2.5); cat.targetId = null;
    if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) {
      cat.x = box.x; cat.y = box.y - 4;
    }
  } else if (raw.litterId && growthStage !== 'adult' && cat.birthAt != null) {
    // A saved kitten that already left the nursery starts from a sensible spot.
    if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) {
      const box = nurseryBoxFor(zone);
      const b = zoneBounds(zone);
      cat.x = clamp(box.x + rnd(-26, 26), b.x1, b.x2);
      cat.y = clamp(box.y + rnd(18, 42), b.y1, b.y2);
    }
  }
  if (!cat.action) { cat.action = 'idle'; cat.actionTimer = 1; }
  if (!Number.isFinite(cat.huntCooldown) || cat.huntCooldown < 0) cat.huntCooldown = rnd(5, 16);
  if (!cat.nextReproCheck || cat.nextReproCheck < state.elapsed) {
    cat.nextReproCheck = state.elapsed + rnd(30, 120);
  }
  if (state.elapsed < 1) cat.nextReproCheck = state.elapsed + rnd(60, 180);
  return cat;
}

function normalizeShelter(raw) {
  const base = defaultShelterState();
  if (!raw || typeof raw !== 'object') return base;
  const byId = new Map((Array.isArray(raw.litterBoxes) ? raw.litterBoxes : []).filter(b => b && b.id).map(b => [b.id, b]));
  base.litterBoxes = base.litterBoxes.map(def => {
    const saved = byId.get(def.id) || {};
    const waste = clamp(Math.round(Number.isFinite(saved.waste) ? saved.waste : 0), 0, 5);
    const cleanliness = clamp(Number.isFinite(saved.cleanliness) ? saved.cleanliness : 100 - waste * 24, 0, 100);
    return { ...def, waste, cleanliness, lastCleanedAt: Number.isFinite(saved.lastCleanedAt) ? saved.lastCleanedAt : 0 };
  });
  base.messes = (Array.isArray(raw.messes) ? raw.messes : []).filter(m => m && Number.isFinite(m.x) && Number.isFinite(m.y)).map((m, i) => ({
    id: m.id || 'mess_' + i, x: m.x, y: m.y, catId: m.catId || null,
    createdAt: Number.isFinite(m.createdAt) ? m.createdAt : 0, zone: 'shelter',
  }));
  base.toyPulses = raw.toyPulses && typeof raw.toyPulses === 'object' ? { ...raw.toyPulses } : {};
  return base;
}

function normalizeVisitor(raw, state) {
  if (!raw || typeof raw !== 'object') return null;
  // Legacy visitors (saved before Zone 2 existed) always belong to the Alley.
  const zone = raw.zone === 'shelter' ? 'shelter' : 'alley';
  const alleyEntrance = ENTRANCES.find(e => e.id === raw.entranceId) || ENTRANCES[0];
  const entrance = zone === 'shelter' ? SHELTER_ENTRANCE : alleyEntrance;
  const inside = zone === 'shelter'
    ? { x: entrance.inside.x, y: entrance.inside.y }
    : entrance.inside;
  const defaultExit = zone === 'shelter'
    ? { x: SHELTER_ENTRANCE.x, y: VIEW_H + 34 }
    : entrance.id === 'west' ? { x: -36, y: 286 }
      : entrance.id === 'east' ? { x: VIEW_W + 36, y: 232 }
        : { x: 432, y: VIEW_H + 34 };
  const styleChoices = ['short', 'bob', 'long', 'bun', 'cap'];
  const accessoryChoices = ['none', 'scarf', 'glasses', 'bag', 'hat'];
  const appearance = raw.appearance && typeof raw.appearance === 'object' ? {
    skin: raw.appearance.skin || '#e4b594', hair: raw.appearance.hair || '#5a3a27',
    shirt: raw.appearance.shirt || '#6f9c8e', pants: raw.appearance.pants || '#3f5263',
    hairStyle: styleChoices.includes(raw.appearance.hairStyle) ? raw.appearance.hairStyle : 'short',
    accessory: accessoryChoices.includes(raw.appearance.accessory) ? raw.appearance.accessory : 'none',
  } : { skin: '#e4b594', hair: '#5a3a27', shirt: '#6f9c8e', pants: '#3f5263', hairStyle: 'short', accessory: 'none' };
  const pref = raw.pref && typeof raw.pref === 'object' ? raw.pref : {};
  const personality = raw.personality && raw.personality.label ? raw.personality : { id: 'gentle', label: 'Gentle soul', icon: '🌷', blurb: 'Speaks softly and lets cats come to them.' };
  const validStates = ['enter', 'browse', 'observe', 'waiting', 'approach', 'crouch', 'pet', 'leave'];
  const targetCatId = raw.targetCatId || null;
  const stateName = validStates.includes(raw.state) ? raw.state : 'browse';
  const defaultObserve = zone === 'shelter'
    ? (SHELTER_VISITOR_POINTS[0] || { x: 302, y: 286 })
    : { x: 338, y: 222 };
  const observePoint = raw.observePoint && Number.isFinite(raw.observePoint.x) && Number.isFinite(raw.observePoint.y)
    ? raw.observePoint : defaultObserve;
  return {
    id: raw.id || uid('visitor'),
    name: raw.name || 'Alex',
    familyName: raw.familyName || 'Rivera',
    personality,
    appearance,
    pref: {
      age: pref.age || 'any', breed: pref.breed || 'any', color: pref.color || 'any',
      eye: pref.eye || 'any', trait: pref.trait || 'any',
    },
    preferenceText: raw.preferenceText || 'any age',
    zone,
    entranceId: zone === 'shelter' ? SHELTER_ENTRANCE.id : (raw.entranceId && ENTRANCES.some(e => e.id === raw.entranceId) ? raw.entranceId : alleyEntrance.id),
    exitTarget: raw.exitTarget && Number.isFinite(raw.exitTarget.x) ? raw.exitTarget : defaultExit,
    x: Number.isFinite(raw.x) ? raw.x : entrance.x,
    y: Number.isFinite(raw.y) ? raw.y : entrance.y,
    facing: Number.isFinite(raw.facing) ? raw.facing : Math.atan2(inside.y - entrance.y, inside.x - entrance.x),
    dir: raw.dir === -1 ? -1 : 1,
    observePoint,
    state: stateName,
    timer: Number.isFinite(raw.timer) ? raw.timer : 0,
    targetCatId,
    matchScore: Number.isFinite(raw.matchScore) ? raw.matchScore : 0,
    walkPhase: Number.isFinite(raw.walkPhase) ? raw.walkPhase : 0,
    moving: false, crouch: raw.crouch ? 1 : 0,
    adopting: !!raw.adopting, rejected: !!raw.rejected,
    bubble: null, bubbleTimer: 0,
    eventId: raw.eventId || null,
    inspectedCount: Number.isFinite(raw.inspectedCount) ? raw.inspectedCount : 0,
    browseLeft: Number.isFinite(raw.browseLeft) ? raw.browseLeft : 2,
    browseCatId: raw.browseCatId || null,
    browsePos: raw.browsePos || null,
    rejectedCatIds: Array.isArray(raw.rejectedCatIds) ? raw.rejectedCatIds : [],
  };
}

export function normalizeState(raw) {
  const base = baseState();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.cats)) return null;
  const state = { ...base, ...raw };
  state.version = 2;
  state.elapsed = Number.isFinite(raw.elapsed) ? Math.max(0, raw.elapsed) : 0;
  state.day = dayNumberAt(state.elapsed);
  state.zone = ZONE_IDS.includes(raw.zone) ? raw.zone : 'alley';
  state.shelter = normalizeShelter(raw.shelter);
  state.resources = { ...defaultResources(), ...(raw.resources || {}) };
  state.resources.foodBowl = clamp(state.resources.foodBowl ?? 0, 0, 100);
  state.resources.waterBowl = clamp(state.resources.waterBowl ?? 0, 0, 100);
  state.resources.foodBags = Math.max(0, state.resources.foodBags ?? 0);
  state.resources.money = Math.max(0, state.resources.money ?? 0);
  state.upgrades = { ...defaultUpgrades(), ...(raw.upgrades || {}) };
  const rawAchievements = raw.achievements && typeof raw.achievements === 'object' ? raw.achievements : {};
  const rawBreeds = rawAchievements.breeds && typeof rawAchievements.breeds === 'object' ? rawAchievements.breeds : {};
  const breedAchievements = {};
  for (const id of PURE_BREED_IDS) {
    const e = rawBreeds[id];
    if (!e || typeof e !== 'object' || e.unlockedAt == null) continue;
    breedAchievements[id] = {
      breedId: id,
      breedName: BREEDS[id].name,
      unlockedAt: Number.isFinite(e.unlockedAt) ? e.unlockedAt : 0,
      day: Number.isFinite(e.day) ? e.day : 1,
      time: e.time || '18:00',
      catId: e.catId || null,
      catName: e.catName || null,
      motherName: e.motherName || null,
      fatherName: e.fatherName || null,
      litterId: e.litterId || null,
    };
  }
  state.achievements = { breeds: breedAchievements };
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
    r.siblingsIds = Array.isArray(r.siblingsIds) ? r.siblingsIds : [];
    r.personality = r.personality || randomPersonality(breed);
    if (!r.status) r.status = state.cats.some(c => c.id === r.id) ? 'active' : 'active';
    r.birthDay = Number.isFinite(r.birthDay) ? r.birthDay : 1;
    r.birthAt = Number.isFinite(r.birthAt) ? r.birthAt : null;
    r.birthTime = r.birthTime || (r.birthAt != null ? clockParts(r.birthAt).text : null);
    r.ageDays = Number.isFinite(r.ageDays) ? r.ageDays : 400;
    r.growthStage = GROWTH_STAGE_IDS.includes(r.growthStage) ? r.growthStage : growthStageForAge(r.ageDays);
    r.growthHistory = normalizeGrowthHistory(r.growthHistory, {
      day: r.birthDay, time: r.birthTime || '18:00', at: r.birthAt,
    });
    r.fosterHistory = Array.isArray(r.fosterHistory) ? r.fosterHistory : [];
    r.adoptionHistory = Array.isArray(r.adoptionHistory) ? r.adoptionHistory : [];
    r.adoptionAttempts = Array.isArray(r.adoptionAttempts) ? r.adoptionAttempts : [];
    r.arrivalHistory = Array.isArray(r.arrivalHistory) ? r.arrivalHistory : [];
    r.pregnancyHistory = Array.isArray(r.pregnancyHistory) ? r.pregnancyHistory : [];
    r.litterHistory = Array.isArray(r.litterHistory) ? r.litterHistory : [];
    r.litterId = r.litterId || null;
    r.litterSize = Number.isFinite(r.litterSize) ? r.litterSize : null;
    r.adoptedAt = r.adoptedAt || null;
    r.adoptedDay = Number.isFinite(r.adoptedDay) ? r.adoptedDay : null;
    r.adopter = r.adopter || null;
    r.fosteredAt = r.fosteredAt || null;
    r.fosteredAtDay = Number.isFinite(r.fosteredAtDay) ? r.fosteredAtDay : null;
    if (!['active', 'adopted', 'foster'].includes(r.status)) {
      r.status = r.adoptionHistory.length ? 'adopted' : r.fosterHistory.length ? 'foster' : 'active';
    }
    if (r.status === 'foster' && !r.fosteredAt && r.fosterHistory.length) {
      const f = r.fosterHistory[r.fosterHistory.length - 1];
      r.fosteredAt = f.time || null;
      r.fosteredAtDay = Number.isFinite(f.day) ? f.day : null;
      r.fosterHome = f.home || r.fosterHome || null;
      r.fosterCaregiver = f.caregiver || r.fosterCaregiver || null;
    }
    // Migrate legacy adopted records (saved before history timelines existed)
    // so their adoption banner and timeline remain readable.
    if (r.status === 'adopted' && r.adopter) {
      if (!r.adoptionHistory.length) {
        r.adoptionHistory.push({
          day: r.adoptedDay ?? 1, time: r.adoptedAt || '—', at: 0,
          adopter: r.adopter.name || 'a visitor', family: r.adopter.family || '',
          personality: r.adopter.personality || '',
          ageAtAdoption: r.ageAtAdoptionLabel || ageLabel(r.ageAtAdoption ?? r.ageDays),
        });
      }
      if (!r.adoptionAttempts.length) {
        r.adoptionAttempts.push({
          day: r.adoptedDay ?? 1, time: r.adoptedAt || '—', at: 0,
          visitor: r.adopter.name ? `${r.adopter.name} ${r.adopter.family || ''}`.trim() : 'Visitor',
          outcome: 'accepted',
          detail: 'Approved adoption request (saved before request history existed).',
        });
      }
    }
  }
  state.litters = raw.litters && typeof raw.litters === 'object' ? raw.litters : {};
  for (const id of Object.keys(state.litters)) {
    const l = state.litters[id];
    if (!l || typeof l !== 'object') { delete state.litters[id]; continue; }
    l.id = l.id || id;
    l.kittenIds = Array.isArray(l.kittenIds) ? l.kittenIds : [];
    l.size = Number.isFinite(l.size) ? l.size : l.kittenIds.length;
  }
  state.notifications = Array.isArray(raw.notifications) ? raw.notifications.filter(n => n && n.text).slice(0, 120).map((n, i) => ({
    id: n.id || 'notice_' + i,
    icon: n.icon || '🔔',
    text: n.text,
    kind: n.kind || 'info',
    day: Number.isFinite(n.day) ? n.day : 1,
    time: n.time || '18:00',
    at: Number.isFinite(n.at) ? n.at : 0,
    read: !!n.read,
    ...(n.catId ? { catId: n.catId } : {}),
    ...(n.pendingId ? { pendingId: n.pendingId } : {}),
    ...(n.litterId ? { litterId: n.litterId } : {}),
    ...(n.visitorId ? { visitorId: n.visitorId } : {}),
  })) : [];
  state.pendingArrivals = Array.isArray(raw.pendingArrivals) ? raw.pendingArrivals : [];
  state.pendingArrivals = state.pendingArrivals.filter(p => p && p.cat).map((p, i) => {
    let cat;
    try { cat = normalizeCat(p.cat, state); } catch (e) { cat = null; }
    if (!cat) return null;
    const zone = ZONE_IDS.includes(p.zone) ? p.zone : 'alley';
    cat.zone = zone;
    if (zone === 'shelter') {
      cat.x = SHELTER_CARRIER.x + rnd(-4, 4);
      cat.y = SHELTER_CARRIER.y - 4 + rnd(-2, 2);
    }
    cat.action = 'arrival'; cat.actionTimer = 8;
    cat.moving = false;
    return {
      id: p.id || 'pending_' + i + '_' + cat.id,
      catId: cat.id,
      cat,
      originId: p.originId || cat.origin || 'stray',
      originLabel: p.originLabel || ORIGINS.find(o => o.id === cat.origin)?.label || 'Stray cat',
      originText: p.originText || '',
      entranceId: p.entranceId || (zone === 'shelter' ? 'shelter-door' : 'west'),
      zone,
      condition: p.condition || describeCondition(cat, p.originId || cat.origin),
      queuedAt: Number.isFinite(p.queuedAt) ? p.queuedAt : state.elapsed,
      groupId: p.groupId || null,
    };
  }).filter(Boolean);
  state.fosterTrips = [];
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
  state.visitors = (Array.isArray(raw.visitors) ? raw.visitors : [])
    .map(v => normalizeVisitor(v, state))
    .filter(Boolean)
    .filter(v => !v.targetCatId || state.cats.some(c => c.id === v.targetCatId));
  state.logs = Array.isArray(raw.logs) ? raw.logs.slice(0, MAX_LOG) : [];
  state.nextArrivalAt = Number.isFinite(raw.nextArrivalAt) ? raw.nextArrivalAt : state.elapsed + 8;
  if (state.nextArrivalAt < state.elapsed) state.nextArrivalAt = state.elapsed + rnd(5, 12);
  state.nextDonationAt = Number.isFinite(raw.nextDonationAt) ? raw.nextDonationAt : state.elapsed + rnd(3, 8);
  if (state.nextDonationAt < state.elapsed) state.nextDonationAt = state.elapsed + rnd(3, 8);
  // Migrate legacy visitor timers to the five-day shelter event schedule.
  let nextEvent = Number.isFinite(raw.nextVisitorEventAt) ? raw.nextVisitorEventAt : null;
  if (nextEvent == null) {
    const first = DAY_SECONDS * (VISITOR_EVENT_FIRST_DAY - 1);
    const intervals = Math.max(0, Math.ceil((state.elapsed - first) / VISITOR_EVENT_INTERVAL));
    nextEvent = first + intervals * VISITOR_EVENT_INTERVAL;
    if (nextEvent <= state.elapsed) nextEvent += VISITOR_EVENT_INTERVAL;
  }
  if (nextEvent < state.elapsed) {
    nextEvent = state.elapsed + VISITOR_EVENT_INTERVAL - ((state.elapsed - (DAY_SECONDS * (VISITOR_EVENT_FIRST_DAY - 1))) % VISITOR_EVENT_INTERVAL || VISITOR_EVENT_INTERVAL);
    if (nextEvent <= state.elapsed) nextEvent = state.elapsed + VISITOR_EVENT_INTERVAL;
  }
  state.nextVisitorEventAt = nextEvent;
  state.nextVisitorAt = nextEvent;
  state.nextConflictCheckAt = Number.isFinite(raw.nextConflictCheckAt) ? raw.nextConflictCheckAt : state.elapsed + rnd(4, 9);
  if (state.nextConflictCheckAt < state.elapsed) state.nextConflictCheckAt = state.elapsed + rnd(4, 9);
  state.selectedId = state.cats.some(c => c.id === raw.selectedId) ? raw.selectedId : null;
  state.born = Number.isFinite(raw.born) ? raw.born : 0;
  state.hunts = Number.isFinite(raw.hunts) ? raw.hunts : 0;
  state.day = dayNumberAt(state.elapsed);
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
  // sync permanent record snapshots of active cats before writing
  for (const cat of state.cats) syncRecord(state, cat);
  const copy = {
    ...state,
    visitors: (state.visitors || []).map(v => ({ ...v, bubble: null, bubbleTimer: 0, moving: false })),
    fosterTrips: [],
    cats: state.cats.map(c => ({ ...c, bubble: null, bubbleTimer: 0 })),
    pendingArrivals: (state.pendingArrivals || []).map(p => ({
      ...p, cat: { ...p.cat, bubble: null, bubbleTimer: 0 },
    })),
  };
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

export function describeCondition(cat, originId = null) {
  const n = cat.needs || {};
  const origin = originId || cat.origin;
  if (origin === 'hungry' || (n.hunger ?? 0) > 68) return 'Hungry and a little thin, but alert and searching for a meal.';
  if (origin === 'abandoned') return 'A bit shaken after being left behind, but healthy and curious.';
  if (origin === 'lost') return 'Well cared for but confused and tired, with a gentle temperament.';
  if (origin === 'kitten') return 'Tiny and a little wobbly, staying low and calling for warmth.';
  if (origin === 'purebred') return 'Groomed and healthy, though dusty from the streets and wary.';
  if ((n.thirst ?? 0) > 62) return 'Thirsty and dusty from wandering, but steady on their paws.';
  if ((n.fatigue ?? 0) > 62) return 'Tired and looking for a quiet place to rest.';
  if (origin === 'born_in_alley') return 'Healthy and growing, with a bright, curious look about them.';
  return 'Bright-eyed and cautious, in good health despite the streets.';
}

// Create a kitten from two parents (a parent may be a permanent record).
export function createKitten(state, mom, dad, opts = {}) {
  const genome = opts.genome ? sanitizeGenome(opts.genome) : inheritGenome(mom, dad);
  const sex = opts.sex === 'm' || opts.sex === 'f' ? opts.sex : (chance(0.5) ? 'm' : 'f');
  const breed = opts.breed || childBreed(mom, dad);
  const phenotype = expressGenome(genome, sex, null);
  const name = opts.name || uniqueCatName(state);
  const birthAt = Number.isFinite(opts.birthAt) ? opts.birthAt : state.elapsed;
  const birthDay = Number.isFinite(opts.birthDay) ? opts.birthDay : dayNumberAt(birthAt);
  const birthTime = clockParts(birthAt).text;
  const litterId = opts.litterId || null;
  const litterSize = Number.isFinite(opts.litterSize) ? opts.litterSize : null;
  const index = opts.index ?? 0;
  const zone = ZONE_IDS.includes(opts.zone) ? opts.zone : (ZONE_IDS.includes(mom.zone) ? mom.zone : 'alley');
  const box = nurseryBoxFor(zone);
  const historyEntry = {
    stage: 'newborn', label: GROWTH_STAGE_LABELS.newborn,
    day: birthDay, time: birthTime, at: birthAt,
  };
  // Spread the litter inside the cardboard box so each newborn has a spot.
  const col = (index % 3) - 1;
  const row = Math.floor(index / 3) % 3;
  const kid = makeCat({
    name, sex, breed, genome, gen: Math.max(mom.gen || 0, dad.gen || 0) + 1,
    ageDays: 0, birthAt, birthDay, birthTime,
    growthStage: 'newborn', growthHistory: [historyEntry],
    parents: [mom.id, dad.id], motherId: mom.id, fatherId: dad.id,
    siblingsIds: [], litterId, litterSize, zone,
    origin: zone === 'shelter' ? 'born_in_shelter' : 'born_in_alley', arrivedAtDay: birthDay,
    x: box.x + col * 12 + rnd(-2, 2),
    y: box.y - 6 + row * 5 + rnd(-1, 1),
    action: 'nursery_newborn', actionTimer: rnd(1, 2.5),
    needs: { hunger: rnd(18, 34), thirst: rnd(12, 26), fatigue: rnd(35, 58), boredom: rnd(30, 50), loneliness: rnd(42, 62), libido: 0 },
  });
  kid.phenotype = phenotype;
  kid.breedName = breedDisplayName(kid);
  addCat(state, kid);
  // Newborn has a strong bond with its parents.
  kid.relationships[mom.id] = 55;
  kid.relationships[dad.id] = 40;
  if (mom.relationships) mom.relationships[kid.id] = 60;
  if (dad.relationships) dad.relationships[kid.id] = 35;
  mom.childrenIds = [...new Set([...(mom.childrenIds || []), kid.id])];
  dad.childrenIds = [...new Set([...(dad.childrenIds || []), kid.id])];
  syncRecord(state, mom);
  if (state.cats.includes(dad)) syncRecord(state, dad);
  else if (state.records[dad.id]) state.records[dad.id].childrenIds = [...(dad.childrenIds || [])];
  return kid;
}

export function findSleepSpot(state, cat) {
  const zone = ZONE_IDS.includes(cat?.zone) ? cat.zone : 'alley';
  const box = nurseryBoxFor(zone);
  // A heavily pregnant mother prefers the quiet, sheltered nursery corner.
  if (cat?.pregnancy && (cat.pregnancy.progress || 0) > 0.65) {
    return { id: box.id, name: box.name, x: box.x - 40, y: box.y + 8, cap: 1, zone };
  }
  const baseSpots = zone === 'shelter' ? SHELTER_BEDS : SLEEP_SPOTS;
  const spots = baseSpots.map(spot => {
    const sleepers = state.cats.filter(o => o.id !== cat.id && o.zone === zone && o.action === 'sleep' && o.sleepSpotId === spot.id);
    return { spot, free: spot.cap - sleepers.length, d: Math.hypot(spot.x - cat.x, spot.y - cat.y) };
  }).filter(s => s.free > 0 || state.upgrades.blankets && s.free >= 0);
  if (!spots.length) return null;
  const available = spots.filter(s => s.free > 0);
  if (!available.length) return null;
  available.sort((a, b) => a.d - b.d);
  return available[0].spot;
}
