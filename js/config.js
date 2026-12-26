// ============================================================
// CAT WORLD · config.js
// World layout, palettes, breeds, names, objects and helpers.
// ============================================================

export const VIEW_W = 640;
export const VIEW_H = 400;
export const MAX_CATS = 14;
export const MAX_LOG = 30;
// One consistent in-game day: the clock rollover, cat ages, pregnancy and
// every kitten growth stage all advance from this single simulation period.
export const DAY_SECONDS = 120;     // 1 in-game day = 2 simulated minutes
export const WORLD_DAY_SECONDS = DAY_SECONDS;
export const SAVE_KEY = 'cat-world-save-v1';

export const PREGNANCY_DAYS = 1;
export const PREGNANCY_SECONDS = PREGNANCY_DAYS * DAY_SECONDS;
export const KITTEN_ADULT_DAYS = 3; // Day 4 starts after three full in-game days
export const LITTER_MIN = 1;
export const LITTER_MAX = 9;

export const GROWTH_STAGE_IDS = ['newborn', 'following', 'independent', 'adult'];
export const GROWTH_STAGE_LABELS = {
  newborn: 'Day 1 · Newborn',
  following: 'Day 2 · Following mother',
  independent: 'Day 3 · Independent kitten',
  adult: 'Day 4 · Adult cat',
};
export const GROWTH_STAGE_SHORT = {
  newborn: 'newborn', following: 'following mom', independent: 'independent kitten', adult: 'adult',
};

export const ALLEY = { x1: 30, y1: 118, x2: 610, y2: 384 };

// ---------- Zone 2: Shelter / Refugio ----------
export const ZONE_IDS = ['alley', 'shelter'];
export const SHELTER = { x1: 72, y1: 146, x2: 594, y2: 378 };
export const ZONE_BOUNDS = { alley: ALLEY, shelter: SHELTER };
export const ZONE_LABELS = {
  alley: { name: 'The Alley', sub: 'A living corner between brick walls and warm lights', icon: '🌃', badge: 'ALLEY 01' },
  shelter: { name: 'The Shelter', sub: 'A warm house full of beds, toys and second chances', icon: '🏠', badge: 'REFUGIO 02' },
};
export const zoneBounds = zone => ZONE_BOUNDS[zone] || ZONE_BOUNDS.alley;
export const clampToZone = (zone, x, y) => {
  const b = zoneBounds(zone);
  return { x: clamp(x, b.x1, b.x2), y: clamp(y, b.y1, b.y2) };
};

// Cozy shelter interior furniture, bathroom corner, carrier and enrichment.
export const SHELTER_SOFA = { id: 'shelter-sofa', name: 'cozy sofa', x: 142, y: 188, w: 104, h: 58 };
export const SHELTER_CAT_TREE = {
  id: 'shelter-cat-tree', name: 'cat climbing tree', x: 520, y: 204, w: 76, h: 108,
  perch: { x: 520, y: 184 }, scratch: { x: 484, y: 238 },
};
export const SHELTER_BATHROOM = { x: 80, y: 288, w: 168, h: 88 };
export const SHELTER_CATNIP = {
  id: 'shelter-catnip', name: 'catnip plant', x: 558, y: 340, r: 24,
};
export const CATNIP = {
  sniffMin: 2.2, sniffMax: 3.5, rubChance: 0.62, rubMin: 2.4, rubMax: 3.8,
  cooldownMin: 18, cooldownMax: 36, boredomRelief: 36, lonelinessRelief: 18,
};
export const SHELTER_BOWLS = {
  food: { id: 'shelter-food', name: 'shelter food bowl', x: 384, y: 356, r: 28 },
  water: { id: 'shelter-water', name: 'shelter water bowl', x: 430, y: 364, r: 28 },
};
export const zoneBowls = zone => zone === 'shelter' ? SHELTER_BOWLS : BOWLS;

export const SHELTER_BEDS = [
  { id: 'shelter-sofa', name: 'sofa cushions', x: 142, y: 196, cap: 2 },
  { id: 'shelter-bed-basket', name: 'woven window basket', x: 396, y: 184, cap: 2 },
  { id: 'shelter-bed-perch', name: 'cat tree perch', x: 520, y: 184, cap: 1 },
];
export const SHELTER_TOYS = [
  { id: 'feather-wand', name: 'feather wand toy', x: 310, y: 280 },
  { id: 'crinkle-ball', name: 'crinkle ball', x: 404, y: 282 },
  { id: 'play-tunnel', name: 'play tunnel', x: 286, y: 302 },
];
export const LITTER_BOXES = [
  { id: 'litter-box-1', name: 'litter box', x: 122, y: 334, w: 50, h: 32 },
  { id: 'litter-box-2', name: 'corner litter box', x: 194, y: 334, w: 46, h: 30 },
];
export const SHELTER_CARRIER = { id: 'shelter-carrier', name: 'pet carrier', x: 270, y: 358 };
export const SHELTER_ENTRANCE = {
  id: 'shelter-door', name: 'shelter door', x: 330, y: 394,
  inside: { x: 330, y: 338 }, exit: { x: 330, y: 414 },
};
export const SHELTER_VISITOR_POINTS = [
  { x: 294, y: 292 }, { x: 358, y: 252 }, { x: 430, y: 296 }, { x: 246, y: 270 }, { x: 468, y: 232 },
];

// Litter box / accident tuning.
export const LITTER_TRAINING = {
  baseAccidentChance: 0.16,
  boxDirtyThreshold: 26,
  useDurationMin: 2.0,
  useDurationMax: 3.1,
  accidentDurationMin: 2.2,
  accidentDurationMax: 3.0,
  correctionGain: 0.24,
  correctionCooldown: 26,
  maxTraining: 1,
  dirtyWastePenalty: 0.08,
};

// Visitor events: every five in-game days at the shelter, with multiple guests.
export const VISITOR_EVENT_INTERVAL_DAYS = 5;
export const VISITOR_EVENT_INTERVAL = VISITOR_EVENT_INTERVAL_DAYS * DAY_SECONDS;
export const VISITOR_EVENT_FIRST_DAY = 5;
export const VISITOR_EVENT_SIZE_MIN = 2;
export const VISITOR_EVENT_SIZE_MAX = 3;

// Cat conflict rules.
export const CONFLICT = {
  checkIntervalMin: 5,
  checkIntervalMax: 10,
  baseChance: 0.42,
  cooldownSeconds: 68,
  durationMin: 2.4,
  durationMax: 3.5,
  proximity: 92,
  reconcileChance: 0.55,
  crowdingChance: 0.16,
};

// Individual female heat cycles.
export const HEAT_INTERVAL_DAYS = 2;
export const HEAT_INTERVAL_SECONDS = HEAT_INTERVAL_DAYS * DAY_SECONDS;
export const HEAT_DURATION_SECONDS = 0.42 * DAY_SECONDS;
export const HEAT_PURSUIT_INTERVAL_MIN = 4.5;
export const HEAT_PURSUIT_INTERVAL_MAX = 8.5;
export const HEAT_PURSUIT_MIN = 3.2;
export const HEAT_PURSUIT_MAX = 6.2;

// Cardboard nursery box used by every newborn litter in the alley.
export const NURSERY_BOX = { id: 'nursery-box', name: 'kitten box', x: 292, y: 172, w: 58, h: 34 };
export const NURSING_SPOT = { x: NURSERY_BOX.x + 44, y: NURSERY_BOX.y + 9 };
export const SHELTER_NURSERY_BOX = { id: 'shelter-nursery-box', name: 'shelter kitten bed', x: 476, y: 330, w: 56, h: 32 };
export const nurseryBoxFor = zone => zone === 'shelter' ? SHELTER_NURSERY_BOX : NURSERY_BOX;
export const nursingSpotFor = zone => {
  const box = nurseryBoxFor(zone);
  return { x: box.x + 42, y: box.y + 9 };
};
export const FOSTER_CAREGIVERS = ['Nora', 'Elias', 'Maren', 'Jonah', 'Juniper', 'Wren', 'Tessa'];
export const FOSTER_HOMES = [
  'Willow Lane foster home', 'Harbor Paws foster home', 'Sunny Windows foster home',
  'Clover Street foster home', 'Gentle Whiskers foster home',
];

export const ENTRANCES = [
  { id: 'west', name: 'west gate', x: 16, y: 286, inside: { x: 76, y: 286 }, exit: { x: 4, y: 286 } },
  { id: 'east', name: 'east gate', x: 624, y: 232, inside: { x: 558, y: 232 }, exit: { x: 636, y: 232 } },
  { id: 'south', name: 'south gap', x: 432, y: 396, inside: { x: 432, y: 334 }, exit: { x: 432, y: 408 } },
];

export const BOWLS = {
  food: { id: 'food', name: 'food bowl', x: 240, y: 252, r: 28 },
  water: { id: 'water', name: 'water bowl', x: 306, y: 302, r: 28 },
};

export const SLEEP_SPOTS = [
  { id: 'box-top', name: 'cardboard shelter', x: 94, y: 139, cap: 2 },
  { id: 'box-left', name: 'cozy box', x: 86, y: 346, cap: 2 },
  { id: 'crate-right', name: 'crate nook', x: 558, y: 338, cap: 1 },
];

export const BURROWS = [
  { id: 'wall-crack', name: 'wall crack', x: 172, y: 124 },
  { id: 'corner-hole', name: 'corner hole', x: 458, y: 376 },
  { id: 'dumpster-gap', name: 'dumpster gap', x: 600, y: 184 },
  { id: 'pavement-crack', name: 'pavement crack', x: 56, y: 250 },
];

export const DONATION_SPOTS = [
  { x: 436, y: 178 }, { x: 152, y: 266 }, { x: 372, y: 206 },
  { x: 548, y: 266 }, { x: 196, y: 328 }, { x: 498, y: 196 },
];

export const LANDMARKS = [
  { id: 'dumpster', name: 'Dumpster', icon: '🗑️', x: 520, y: 108, r: 62, desc: 'A great place to nap in the shade. Food donations often turn up nearby.' },
  { id: 'shelter-top', name: 'Cardboard shelter', icon: '📦', x: 70, y: 130, r: 30, desc: 'A sheltered sleeping spot. Cats curl up here to recover energy.' },
  { id: 'shelter-left', name: 'Cozy box', icon: '📦', x: 64, y: 342, r: 30, desc: 'A quiet cardboard nook where cats can sleep without being disturbed.' },
  { id: 'crate-right', name: 'Crate nook', icon: '🪵', x: 535, y: 334, r: 28, desc: 'An old produce crate that makes a fine lookout and nap spot.' },
  { id: 'plants', name: 'Alley plants', icon: '🪴', x: 368, y: 152, r: 24, desc: 'Weeds and potted plants thriving between the bricks.' },
  { id: 'yarn', name: 'Lost yarn ball', icon: '🧶', x: 398, y: 310, r: 22, desc: 'A forgotten toy. Playful cats love bouncing around it.' },
];

// ---------- utilities ----------
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const rndInt = (a, b) => Math.floor(rnd(a, b + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const chance = p => Math.random() < p;
export function weighted(items) {
  let total = 0;
  for (const it of items) total += it.w;
  let r = Math.random() * total;
  for (const it of items) { r -= it.w; if (r <= 0) return it.v; }
  return items[items.length - 1].v;
}
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + d * t;
};
export const hashStr = s => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
export function seeded(seed) {
  let a = seed | 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const uid = (prefix = 'c') => prefix + '_' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);

// ---------- world palettes ----------
export const FUR_PALETTES = {
  black:     { base: '#343b42', dark: '#20262b', light: '#4d5760', stripe: '#191e23', name: 'black' },
  blue:      { base: '#74858f', dark: '#566670', light: '#95a5ad', stripe: '#495963', name: 'blue-gray' },
  chocolate: { base: '#6f4937', dark: '#4e3227', light: '#8f644d', stripe: '#3f281f', name: 'chocolate' },
  lilac:     { base: '#ae95a0', dark: '#8a727d', light: '#c9b3bc', stripe: '#7c6470', name: 'lilac' },
  cinnamon:  { base: '#ad6b44', dark: '#824c2f', light: '#cb8b60', stripe: '#6c3d25', name: 'cinnamon' },
  fawn:      { base: '#d6aa84', dark: '#b38865', light: '#e9c6a5', stripe: '#9b7252', name: 'fawn' },
  orange:    { base: '#e18b4c', dark: '#b86233', light: '#f5b57b', stripe: '#a85428', name: 'orange' },
  cream:     { base: '#efd3a7', dark: '#cfae80', light: '#fae8c6', stripe: '#c49a67', name: 'cream' },
};

export const POINT_PALETTES = {
  seal:     { body: '#e9dcc4', point: '#433731', dark: '#2e2522', light: '#f1e7d5', name: 'seal point' },
  chocolate:{ body: '#eee0c9', point: '#644636', dark: '#493126', light: '#f4ead9', name: 'chocolate point' },
  blue:     { body: '#e4e2d8', point: '#687c89', dark: '#4d5e69', light: '#eeece5', name: 'blue point' },
  lilac:    { body: '#eee7e1', point: '#a38b98', dark: '#806b78', light: '#f6f1ed', name: 'lilac point' },
  flame:    { body: '#f0e3d1', point: '#d88a55', dark: '#b46a3d', light: '#f7eddf', name: 'flame point' },
  cream:    { body: '#f2e8d7', point: '#d6b58e', dark: '#b3936e', light: '#f8f0e4', name: 'cream point' },
};

export const WHITE_FUR = '#f4f1e6';
export const WHITE_SHADE = '#d7d6ca';
export const INNER_EAR = '#e7a39c';
export const NOSE_PINK = '#d98f8f';

export const EYE_COLORS = {
  blue:      { hex: '#5b9bd5', name: 'blue' },
  lightblue: { hex: '#9ad7ea', name: 'light blue' },
  gray:      { hex: '#8e9aa3', name: 'gray' },
  silver:    { hex: '#c9d3d5', name: 'silver' },
  violet:    { hex: '#9c82c7', name: 'violet' },
  brown:     { hex: '#8a5a36', name: 'brown' },
  amber:     { hex: '#dba642', name: 'amber' },
  black:     { hex: '#2b2c2c', name: 'black' },
  green:     { hex: '#7da45c', name: 'green' },
};

export const PATTERN_NAMES = {
  solid: 'solid', tabby: 'tabby', spotted: 'spotted', bicolor: 'bicolor',
  calico: 'calico', tortoiseshell: 'tortoiseshell', tuxedo: 'tuxedo',
  colorpoint: 'colorpoint', van: 'van pattern',
};

export const FUR_LENGTH_NAMES = { short: 'short plush', long: 'long fluffy', hairless: 'hairless' };
export const EAR_NAMES = { pointy: 'pointed ears', round: 'rounded ears', fold: 'folded ears', tuft: 'tufted ears' };
export const TAIL_NAMES = { long: 'long tail', short: 'short tail', curl: 'curled tail', plume: 'plumed tail' };
export const BODY_NAMES = { cobby: 'cobby body', stocky: 'stocky body', sleek: 'sleek body', long: 'long body', standard: 'lithe body' };

export const ORIGINS = [
  { id: 'stray', label: 'Stray cat', icon: '🐾', text: 'A streetwise stray wandered in from the {gate}.' },
  { id: 'abandoned', label: 'Abandoned cat', icon: '📦', text: 'Someone left {name} near the alley. A new chapter begins.' },
  { id: 'lost', label: 'Lost cat', icon: '🔎', text: 'A lost cat named {name} slipped through the {gate}, looking for shelter.' },
  { id: 'hungry', label: 'Searching for food', icon: '🍽️', text: '{name} followed the smell of food into the alley.' },
  { id: 'kitten', label: 'Kitten from elsewhere', icon: '🌱', text: 'A tiny kitten named {name} tumbled in through the {gate}.' },
  { id: 'purebred', label: 'Purebred on the streets', icon: '👑', text: 'A pedigreed {breed} named {name} ended up on the streets and found the alley.' },
];

export const BREEDS = {
  mixed: {
    name: 'Mixed Breed', origin: 'Everywhere', size: 1.0,
    blurb: 'A one-of-a-kind domestic cat shaped by its own genes.',
    tendency: { curious: .58, social: .55, active: .55, bold: .5, affectionate: .55, independent: .5, hunter: .5, groomer: .5 },
  },
  persian: {
    name: 'Persian', origin: 'Iran', size: .96,
    blurb: 'Calm, plush and regal. Loves soft blankets and gentle routines.',
    tendency: { curious: .35, social: .48, active: .26, bold: .32, affectionate: .82, independent: .56, hunter: .2, groomer: .86 },
  },
  maine_coon: {
    name: 'Maine Coon', origin: 'United States', size: 1.12,
    blurb: 'A gentle giant with tufted ears, a plumed tail and a confident stride.',
    tendency: { curious: .68, social: .6, active: .58, bold: .72, affectionate: .62, independent: .62, hunter: .62, groomer: .45 },
  },
  siamese: {
    name: 'Siamese', origin: 'Thailand', size: .95,
    blurb: 'Sleek, vocal and deeply social. Hates being left out of anything.',
    tendency: { curious: .82, social: .92, active: .76, bold: .6, affectionate: .88, independent: .2, hunter: .55, groomer: .55 },
  },
  bengal: {
    name: 'Bengal', origin: 'United States', size: 1.0,
    blurb: 'A spotted athlete with endless curiosity and a love of chasing mice.',
    tendency: { curious: .9, social: .55, active: .92, bold: .78, affectionate: .45, independent: .55, hunter: .94, groomer: .35 },
  },
  british_shorthair: {
    name: 'British Shorthair', origin: 'United Kingdom', size: 1.05,
    blurb: 'A round, plush companion with a mellow temperament and steady habits.',
    tendency: { curious: .45, social: .55, active: .32, bold: .5, affectionate: .68, independent: .62, hunter: .35, groomer: .55 },
  },
  ragdoll: {
    name: 'Ragdoll', origin: 'United States', size: 1.1,
    blurb: 'Soft, blue-eyed and trusting. Prefers cuddles to conflict.',
    tendency: { curious: .45, social: .82, active: .35, bold: .3, affectionate: .94, independent: .25, hunter: .25, groomer: .66 },
  },
  sphynx: {
    name: 'Sphynx', origin: 'Canada', size: .93,
    blurb: 'Hairless, warm and mischievous. Follows its people everywhere.',
    tendency: { curious: .8, social: .9, active: .74, bold: .65, affectionate: .9, independent: .18, hunter: .45, groomer: .8 },
  },
  scottish_fold: {
    name: 'Scottish Fold', origin: 'Scotland', size: .98,
    blurb: 'Folded ears, round eyes and a calm, adaptable nature.',
    tendency: { curious: .55, social: .62, active: .42, bold: .45, affectionate: .78, independent: .42, hunter: .38, groomer: .58 },
  },
  turkish_angora: {
    name: 'Turkish Angora', origin: 'Türkiye', size: .98,
    blurb: 'Elegant and silky, often with odd eyes. Graceful, curious and social.',
    tendency: { curious: .78, social: .75, active: .68, bold: .58, affectionate: .72, independent: .46, hunter: .58, groomer: .7 },
  },
  norwegian_forest: {
    name: 'Norwegian Forest Cat', origin: 'Norway', size: 1.1,
    blurb: 'A shaggy outdoor adventurer built for climbing and cold nights.',
    tendency: { curious: .72, social: .48, active: .64, bold: .72, affectionate: .52, independent: .72, hunter: .78, groomer: .45 },
  },
};
export const PURE_BREED_IDS = Object.keys(BREEDS).filter(id => id !== 'mixed');

// Chance that a newly arriving cat is a purebred (the rest arrive as mixed breed).
export const PUREBRED_ARRIVAL_CHANCE = 0.27;

// Defining traits for each pure breed. A kitten unlocks a breed achievement only
// when its expressed phenotype satisfies EVERY criterion for that breed.
export const BREED_CRITERIA = {
  persian: { furLength: ['long'], earShape: ['round'], tailShape: ['plume'], bodyShape: ['cobby'] },
  maine_coon: { furLength: ['long'], earShape: ['tuft'], tailShape: ['plume'], bodyShape: ['long'] },
  siamese: { furLength: ['short'], pattern: ['colorpoint'], tailShape: ['long'], bodyShape: ['sleek'] },
  bengal: { furLength: ['short'], pattern: ['spotted'], earShape: ['pointy'], tailShape: ['long'], bodyShape: ['long'] },
  british_shorthair: { furLength: ['short'], earShape: ['round'], tailShape: ['short'], bodyShape: ['cobby'] },
  ragdoll: { furLength: ['long'], pattern: ['colorpoint'], tailShape: ['plume'], bodyShape: ['long'], eyes: ['blue', 'lightblue'] },
  sphynx: { furLength: ['hairless'], earShape: ['pointy'], tailShape: ['long'], bodyShape: ['sleek'] },
  scottish_fold: { furLength: ['short'], earShape: ['fold'], tailShape: ['long'], bodyShape: ['cobby'] },
  turkish_angora: { furLength: ['long'], earShape: ['pointy', 'tuft'], tailShape: ['plume'], bodyShape: ['sleek'] },
  norwegian_forest: { furLength: ['long'], earShape: ['tuft'], tailShape: ['plume'], bodyShape: ['stocky'] },
};

// Reference coat/color variants shown in the breed achievement book.
export const BREED_COAT_VARIANTS = {
  persian: ['White', 'Cream', 'Orange tabby', 'Blue-gray', 'Golden'],
  maine_coon: ['Brown tabby', 'Orange tabby', 'Black', 'Gray', 'White'],
  siamese: ['Seal point', 'Chocolate point', 'Blue point', 'Lilac point', 'Flame point'],
  bengal: ['Brown spotted', 'Orange spotted', 'Gray spotted', 'Silver spotted'],
  british_shorthair: ['Blue-gray', 'Black', 'Chocolate', 'Cream', 'Orange'],
  ragdoll: ['Seal point', 'Blue point', 'Lilac point', 'Flame point'],
  sphynx: ['Black', 'Chocolate', 'Orange', 'Blue-gray', 'Cream'],
  scottish_fold: ['Brown tabby', 'Black', 'Orange', 'Gray', 'Cream'],
  turkish_angora: ['White', 'Black', 'Orange', 'Chocolate', 'Odd-eyed white'],
  norwegian_forest: ['Brown tabby', 'Black', 'Orange', 'Gray', 'White'],
};

// Small deterministic shelter arrival / visitor helper constants.
export const SHELTER_ARRIVAL_CHANCE = 0.38;

export const CAT_NAMES = [
  'Pelusa', 'Luna', 'Milo', 'Mochi', 'Pepper', 'Clover', 'Sushi', 'Nori', 'Mango',
  'Pixel', 'Ziggy', 'Willow', 'Hazel', 'Ollie', 'Biscuit', 'Pumpkin', 'Sage', 'Tofu',
  'Coco', 'Marmalade', 'Misty', 'Jinx', 'Onyx', 'Pearl', 'Sunny', 'Rusty', 'Simba',
  'Nala', 'Kimchi', 'Boba', 'Gnocchi', 'Waffles', 'Pickle', 'Comet', 'Nova', 'Ember',
  'Puddle', 'Bean', 'Fig', 'Olive', 'Maple', 'Cedar', 'Storm', 'Snowy', 'Truffle',
  'Poppy', 'Tiger', 'Smudge', 'Pebble', 'Bramble', 'Churro', 'Saffron', 'Yuki',
];

export const VISITOR_NAMES = ['Alex', 'Maya', 'Theo', 'Nina', 'Sam', 'Lila', 'Owen', 'Rosa', 'Kai', 'June', 'Felix', 'Ivy', 'Hugo', 'Zoe', 'Milo', 'Esme', 'Arlo', 'Tessa'];
export const FAMILY_NAMES = ['Rivera', 'Chen', 'Novak', 'Okafor', 'Silva', 'Haddad', 'Tanaka', 'Kowalski', 'Bennett', 'Moreau', 'Costa', 'Lindqvist', 'Patel', 'Romero'];
export const VISITOR_PERSONALITIES = [
  { id: 'gentle', label: 'Gentle soul', icon: '🌷', blurb: 'Speaks softly and lets cats come to them.' },
  { id: 'playful', label: 'Playful spirit', icon: '🎾', blurb: 'Loves wand toys and energetic kittens.' },
  { id: 'patient', label: 'Patient observer', icon: '🕰️', blurb: 'Takes their time to earn a cat’s trust.' },
  { id: 'chatty', label: 'Chatty companion', icon: '💬', blurb: 'Never runs out of things to say to a cat.' },
  { id: 'calm', label: 'Quiet homebody', icon: '🛋️', blurb: 'Dreams of a sleepy cat by a sunny window.' },
  { id: 'adventurous', label: 'Outdoor explorer', icon: '🎒', blurb: 'Hikes, gardens and likes a bold sidekick.' },
];
export const SKIN_TONES = ['#f4cfb5', '#e4b594', '#c58e69', '#9a6848', '#744b34', '#f0d7c2'];
export const HAIR_COLORS = ['#2d2521', '#5a3a27', '#8b5b35', '#c28b52', '#e1c38a', '#7b7f87', '#b05d49', '#4c3a54'];
export const SHIRT_COLORS = ['#d97762', '#6f9c8e', '#7a83bd', '#d9aa58', '#9b7bb5', '#5d99b0', '#b85f7f', '#6f8a55'];
export const PANTS_COLORS = ['#3f5263', '#4f4b5b', '#3e5a4c', '#5b463c', '#2f3b48'];

export const UPGRADES = {
  blankets: { id: 'blankets', name: 'Cozy blankets', icon: '🧶', price: 15, desc: 'A softer nest in every shelter. Sleeping cats recover energy faster.' },
  playCrate: { id: 'playCrate', name: 'Play crate', icon: '🧺', price: 20, desc: 'Toys and a scratching post. Cats get bored more slowly and play more often.' },
  fountain: { id: 'fountain', name: 'Water fountain', icon: '⛲', price: 18, desc: 'A little fountain keeps the water bowl slowly refilling on its own.' },
};

export function dayNumberAt(elapsed) {
  return 1 + Math.floor(Math.max(0, elapsed) / DAY_SECONDS);
}

export function clockParts(elapsed) {
  const safe = Math.max(0, elapsed);
  const day = dayNumberAt(safe);
  const frac = (safe % DAY_SECONDS) / DAY_SECONDS;
  const minutes = (18 * 60 + Math.floor(frac * 1440)) % 1440;
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  const hour = Math.floor(minutes / 60);
  const phase = hour >= 5 && hour < 12 ? 'Morning' : hour >= 12 && hour < 18 ? 'Afternoon' : hour >= 18 ? 'Evening' : 'Night';
  return { day, hh, mm, phase, text: `${hh}:${mm}` };
}

export function stageIndexForAge(ageDays) {
  if (!Number.isFinite(ageDays) || ageDays < 0) return 0;
  if (ageDays < 1) return 0;
  if (ageDays < 2) return 1;
  if (ageDays < 3) return 2;
  return 3;
}
export function growthStageForAge(ageDays) {
  return GROWTH_STAGE_IDS[stageIndexForAge(ageDays)];
}
export function growthStageOf(cat) {
  if (cat?.growthStage && GROWTH_STAGE_IDS.includes(cat.growthStage)) return cat.growthStage;
  return growthStageForAge(cat?.ageDays ?? 99);
}
export function isKittenStage(cat) {
  return growthStageOf(cat) !== 'adult';
}

export function ageLabel(ageDays) {
  if (!Number.isFinite(ageDays) || ageDays < 0) return 'newborn';
  if (ageDays < 0.5) return 'newborn';
  if (ageDays < 1) return 'day-old kitten';
  if (ageDays < 3) return `${Math.floor(ageDays) + 1}-day kitten`;
  if (ageDays < 30) return Math.floor(ageDays) + 'd';
  if (ageDays < 365) return Math.floor(ageDays / 30) + 'mo';
  return (ageDays / 365).toFixed(1) + 'y';
}

export function ageGroup(cat) {
  return growthStageOf(cat) === 'adult' ? 'adult' : 'kitten';
}
