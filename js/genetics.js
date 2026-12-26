// ============================================================
// CAT WORLD · genetics.js
// Allele pairs, phenotype expression, breed templates,
// inheritance, descriptions and tiny SVG cat avatars.
// ============================================================
import {
  BREEDS, PURE_BREED_IDS, BREED_CRITERIA, FUR_PALETTES, POINT_PALETTES, WHITE_FUR, WHITE_SHADE,
  INNER_EAR, NOSE_PINK, EYE_COLORS, PATTERN_NAMES, FUR_LENGTH_NAMES, EAR_NAMES,
  TAIL_NAMES, BODY_NAMES, chance, pick, rnd, clamp,
} from './config.js';

// Genome = object of paired alleles. One allele from each parent per locus.
export const LOCI = {
  base:    { alleles: ['B', 'b', 'c', 'O'], label: 'Base color' },
  pattern: { alleles: ['T', 'S', 's'], label: 'Coat pattern' },
  white:   { alleles: ['w', 'W'], label: 'White spotting' },
  point:   { alleles: ['C', 'c'], label: 'Colorpoint' },
  dilute:  { alleles: ['D', 'd'], label: 'Dilution' },
  hair:    { alleles: ['S', 'l', 'h'], label: 'Fur length' },
  ear:     { alleles: ['P', 'R', 'F', 'T'], label: 'Ear shape' },
  tail:    { alleles: ['L', 'S', 'C', 'P'], label: 'Tail shape' },
  body:    { alleles: ['N', 'C', 'S', 'E', 'G'], label: 'Body shape' },
  eyes:    { alleles: ['amber', 'green', 'blue', 'lightblue', 'gray', 'silver', 'violet', 'brown', 'black'], label: 'Eye color' },
};

const BASE_WEIGHTS = { B: 36, b: 16, c: 8, O: 26 };
const EYE_WEIGHTS = { amber: 20, green: 17, blue: 17, lightblue: 7, gray: 9, silver: 8, violet: 3, brown: 12, black: 7 };
const BASE_SYMBOL = { B: 'black', b: 'chocolate', c: 'cinnamon' };
const diluteMap = { black: 'blue', chocolate: 'lilac', cinnamon: 'fawn', orange: 'cream' };

const pair = (a, b = a) => [a, b];
const pickWeighted = weights => {
  let total = 0; for (const k in weights) total += weights[k];
  let r = Math.random() * total;
  for (const k in weights) { r -= weights[k]; if (r <= 0) return k; }
  return Object.keys(weights)[0];
};
const randomAllele = locus => {
  if (locus === 'base') return pickWeighted(BASE_WEIGHTS);
  if (locus === 'eyes') return pickWeighted(EYE_WEIGHTS);
  return pick(LOCI[locus].alleles);
};
const randPair = locus => [randomAllele(locus), randomAllele(locus)];

export function randomGenome() {
  const g = {};
  for (const locus of Object.keys(LOCI)) g[locus] = randPair(locus);
  return g;
}

// Breed templates guarantee a recognizable purebred look while leaving variation.
export function breedGenome(breedId) {
  const g = randomGenome();
  switch (breedId) {
    case 'persian':
      g.base = pick([pair('B'), pair('B'), pair('b'), pair('O')]);
      g.pattern = pick([pair('s'), pair('T'), pair('s')]);
      g.white = pick([pair('W'), pair('W'), pair('W', 'w')]);
      g.point = pair('C');
      g.dilute = pick([pair('D'), pair('D'), pair('D', 'd')]);
      g.hair = pair('l');
      g.ear = pair('R');
      g.tail = pair('P');
      g.body = pair('C');
      g.eyes = pick([pair('amber'), pair('amber'), pair('green'), pair('blue', 'lightblue')]);
      break;
    case 'maine_coon':
      g.base = pick([pair('B'), pair('b'), pair('O')]);
      g.pattern = pick([pair('T'), pair('T'), pair('s')]);
      g.white = pick([pair('w'), pair('w'), pair('W', 'w')]);
      g.point = pair('C');
      g.dilute = pick([pair('D'), pair('D'), pair('D', 'd')]);
      g.hair = pair('l');
      g.ear = pair('T');
      g.tail = pair('P');
      g.body = pair('G');
      g.eyes = pick([pair('amber'), pair('green'), pair('amber', 'green')]);
      break;
    case 'siamese':
      g.base = pick([pair('B'), pair('b'), pair('B', 'O'), pair('O')]);
      g.pattern = pair('s');
      g.white = pair('w');
      g.point = pair('c');
      g.dilute = pick([pair('D'), pair('D'), pair('d')]);
      g.hair = pair('S');
      g.ear = pair('P');
      g.tail = pair('L');
      g.body = pair('E');
      g.eyes = pair('blue');
      break;
    case 'bengal':
      g.base = pick([pair('O'), pair('B'), pair('b'), pair('O', 'B')]);
      g.pattern = pair('S');
      g.white = pair('w');
      g.point = pair('C');
      g.dilute = pick([pair('D'), pair('D'), pair('D', 'd')]);
      g.hair = pair('S');
      g.ear = pair('P');
      g.tail = pair('L');
      g.body = pair('G');
      g.eyes = pick([pair('green'), pair('amber'), pair('green', 'amber')]);
      break;
    case 'british_shorthair':
      g.base = pick([pair('B'), pair('B'), pair('b'), pair('O')]);
      g.pattern = pair('s');
      g.white = pick([pair('w'), pair('w'), pair('W', 'w')]);
      g.point = pair('C');
      g.dilute = pick([pair('d'), pair('D'), pair('D', 'd')]);
      g.hair = pair('S');
      g.ear = pair('R');
      g.tail = pair('S');
      g.body = pair('C');
      g.eyes = pick([pair('amber'), pair('amber'), pair('green'), pair('blue')]);
      break;
    case 'ragdoll':
      g.base = pick([pair('B'), pair('b'), pair('b')]);
      g.pattern = pair('s');
      g.white = pick([pair('W', 'w'), pair('W', 'w'), pair('W')]);
      g.point = pair('c');
      g.dilute = pick([pair('D'), pair('D'), pair('d')]);
      g.hair = pair('l');
      g.ear = pick([pair('P'), pair('R')]);
      g.tail = pair('P');
      g.body = pair('G');
      g.eyes = pair('blue');
      break;
    case 'sphynx':
      g.base = pick([pair('B'), pair('b'), pair('O'), pair('b', 'O')]);
      g.pattern = pick([pair('s'), pair('T')]);
      g.white = pick([pair('w'), pair('w'), pair('W', 'w')]);
      g.point = pair('C');
      g.dilute = pick([pair('D'), pair('D'), pair('d')]);
      g.hair = pair('h');
      g.ear = pair('P');
      g.tail = pair('L');
      g.body = pair('E');
      g.eyes = pick([pair('amber'), pair('green'), pair('blue')]);
      break;
    case 'scottish_fold':
      g.base = pick([pair('B'), pair('b'), pair('O')]);
      g.pattern = pick([pair('T'), pair('s'), pair('S')]);
      g.white = pick([pair('w'), pair('w'), pair('W', 'w')]);
      g.point = pair('C');
      g.dilute = pick([pair('D'), pair('D'), pair('D', 'd')]);
      g.hair = pair('S');
      g.ear = pair('F');
      g.tail = pair('L');
      g.body = pair('C');
      g.eyes = pick([pair('amber'), pair('green'), pair('amber'), pair('blue')]);
      break;
    case 'turkish_angora':
      g.base = pick([pair('B'), pair('B'), pair('O'), pair('b')]);
      g.pattern = pick([pair('s'), pair('T')]);
      g.white = pick([pair('W'), pair('W'), pair('W')]);
      g.point = pair('C');
      g.dilute = pick([pair('D'), pair('D'), pair('d')]);
      g.hair = pair('l');
      g.ear = pick([pair('P'), pair('T')]);
      g.tail = pair('P');
      g.body = pair('E');
      g.eyes = chance(0.55) ? ['blue', 'amber'] : pick([pair('blue'), pair('amber'), pair('green'), ['lightblue', 'amber']]);
      break;
    case 'norwegian_forest':
      g.base = pick([pair('B'), pair('b'), pair('O')]);
      g.pattern = pick([pair('T'), pair('T'), pair('S')]);
      g.white = pick([pair('w'), pair('w'), pair('W', 'w')]);
      g.point = pair('C');
      g.dilute = pick([pair('D'), pair('D'), pair('D', 'd')]);
      g.hair = pair('l');
      g.ear = pair('T');
      g.tail = pair('P');
      g.body = pair('S');
      g.eyes = pick([pair('green'), pair('amber'), pair('green', 'amber')]);
      break;
    default:
      return randomGenome();
  }
  return g;
}

const earRank = { P: 1, R: 2, T: 3, F: 4 };
const tailRank = { S: 1, L: 2, C: 3, P: 4 };
const bodyRank = { N: 1, E: 2, G: 3, S: 4, C: 5 };
const eyeRank = { black: 1, violet: 2, lightblue: 3, blue: 4, silver: 5, gray: 6, green: 7, amber: 8, brown: 9 };
const topByRank = (alleles, rank) => alleles.slice().sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0];
const blueish = a => a === 'blue' || a === 'lightblue';

export function expressGenome(genome, sex = 'f', special = null) {
  if (!genome) genome = randomGenome();
  const g = genome;
  const dilute = g.dilute[0] === 'd' && g.dilute[1] === 'd';
  const pointed = g.point[0] === 'c' && g.point[1] === 'c';
  const whiteCount = (g.white[0] === 'W' ? 1 : 0) + (g.white[1] === 'W' ? 1 : 0);
  const hair = g.hair.includes('S') ? 'short' : g.hair.includes('l') ? 'long' : 'hairless';
  const earMap = { P: 'pointy', R: 'round', T: 'tuft', F: 'fold' };
  const earShape = earMap[topByRank(g.ear, earRank)] || 'pointy';
  const tailShape = { S: 'short', L: 'long', C: 'curl', P: 'plume' }[topByRank(g.tail, tailRank)];
  const bodyShape = { N: 'standard', E: 'sleek', G: 'long', S: 'stocky', C: 'cobby' }[topByRank(g.body, bodyRank)];

  // ---- base color + orange/tortie ----
  const oCount = g.base.filter(a => a === 'O').length;
  const nonO = g.base.filter(a => a !== 'O');
  let baseKey = nonO.includes('B') ? 'black' : nonO.includes('b') ? 'chocolate' : nonO.length ? 'cinnamon' : 'orange';
  let tortie = false;
  if (oCount === 2) baseKey = 'orange';
  else if (oCount === 1) {
    if (sex === 'f') tortie = true; // calico / tortoiseshell
    else baseKey = 'orange';        // orange masks other colors in males
  }
  const rawBaseKey = baseKey;
  if (baseKey !== 'orange' && dilute) baseKey = diluteMap[baseKey];
  if (baseKey === 'orange' && dilute) baseKey = 'cream';
  if (tortie && dilute) baseKey = diluteMap[baseKey];

  // ---- raw pattern ----
  const rawPattern = g.pattern.includes('S') ? 'spotted' : g.pattern.includes('T') ? 'tabby' : 'solid';
  let pattern;
  if (pointed) pattern = 'colorpoint';
  else if (whiteCount === 2) pattern = tortie ? 'calico' : 'van';
  else if (whiteCount === 1) {
    if (tortie) pattern = 'calico';
    else if (rawPattern === 'solid' && (baseKey === 'black' || baseKey === 'blue')) pattern = 'tuxedo';
    else pattern = 'bicolor';
  } else if (tortie) pattern = 'tortoiseshell';
  else pattern = rawPattern;

  if (special === 'bbpelusa') pattern = 'van';

  // ---- colorpoint shade ----
  let pointKey = 'seal';
  if (rawBaseKey === 'orange') pointKey = dilute ? 'cream' : 'flame';
  else if (rawBaseKey === 'chocolate') pointKey = dilute ? 'lilac' : 'chocolate';
  else pointKey = dilute ? 'blue' : 'seal';
  const pointPal = POINT_PALETTES[pointKey];

  // ---- eyes ----
  const eyeAlleles = g.eyes.slice();
  let eyeColor = topByRank(eyeAlleles, eyeRank);
  let heterochromia = false;
  let eyeColor2 = eyeColor;
  const allelesDiffer = eyeAlleles[0] !== eyeAlleles[1];
  if (allelesDiffer) {
    const other = eyeAlleles.find(a => a !== eyeColor) || eyeAlleles[0];
    if (whiteCount > 0 || (blueish(eyeAlleles[0]) !== blueish(eyeAlleles[1]))) {
      heterochromia = true;
      eyeColor2 = other;
    }
  }
  if (pointed) {
    const pointEye = eyeAlleles.includes('lightblue') ? 'lightblue' : 'blue';
    if (heterochromia) {
      eyeColor = pointEye;
      if (eyeColor2 === eyeColor) eyeColor2 = eyeAlleles.find(a => a !== eyeColor) || 'amber';
    } else {
      eyeColor = pointEye; eyeColor2 = pointEye;
    }
  }

  const basePal = FUR_PALETTES[baseKey] || FUR_PALETTES.black;
  const orangePal = FUR_PALETTES.orange;
  const blackPal = FUR_PALETTES.black;

  const phenotype = {
    baseColor: baseKey,
    rawBaseColor: rawBaseKey + (dilute ? '-dilute' : ''),
    colorName: special === 'bbpelusa' ? 'white' : basePal.name,
    pattern,
    patternName: PATTERN_NAMES[pattern],
    furLength: hair,
    furTexture: hair === 'hairless' ? 'warm skin' : hair === 'long' ? 'silky & fluffy' : 'soft plush',
    earShape,
    tailShape,
    bodyShape,
    eyeColor,
    eyeColor2,
    heterochromia,
    eyeName: EYE_COLORS[eyeColor]?.name || eyeColor,
    eyeColor2Name: EYE_COLORS[eyeColor2]?.name || eyeColor2,
    whiteCount,
    dilute,
    pointed,
    tortie,
    pointKey,
    special,
    palette: {
      base: basePal.base, baseDark: basePal.dark, baseLight: basePal.light, stripe: basePal.stripe,
      white: WHITE_FUR, whiteShade: WHITE_SHADE,
      orange: orangePal.base, orangeDark: orangePal.dark, orangeLight: orangePal.light, orangeStripe: orangePal.stripe,
      black: blackPal.base, blackDark: blackPal.dark, blackLight: blackPal.light,
      point: pointPal.point, pointDark: pointPal.dark, pointBody: pointPal.body, pointLight: pointPal.light,
      eye1: EYE_COLORS[eyeColor]?.hex || '#5b9bd5',
      eye2: EYE_COLORS[eyeColor2]?.hex || '#5b9bd5',
      nose: NOSE_PINK, innerEar: INNER_EAR,
    },
  };
  return phenotype;
}

function inheritPair(aPair, bPair, locus) {
  const a = aPair && aPair.length ? pick(aPair) : randomAllele(locus);
  const b = bPair && bPair.length ? pick(bPair) : randomAllele(locus);
  const child = [a, b];
  // small mutation chance keeps the gene pool lively
  if (chance(0.035)) child[rndInt(0, 1)] = randomAllele(locus);
  return child;
}
const rndInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function inheritGenome(parentA, parentB) {
  const genome = {};
  for (const locus of Object.keys(LOCI)) {
    genome[locus] = inheritPair(parentA.genome?.[locus], parentB.genome?.[locus], locus);
  }
  return genome;
}

export function childBreed(parentA, parentB) {
  if (parentA.breed === parentB.breed && parentA.breed !== 'mixed') {
    return chance(0.86) ? parentA.breed : 'mixed';
  }
  if (parentA.breed === 'mixed' && parentB.breed === 'mixed') return 'mixed';
  if (chance(0.22)) return chance(0.5) ? parentA.breed : parentB.breed;
  return 'mixed';
}

const CRITERIA_FIELD_LABELS = {
  furLength: 'Fur', pattern: 'Pattern', earShape: 'Ears', tailShape: 'Tail',
  bodyShape: 'Body', baseColor: 'Coat', eyes: 'Eyes',
};
function criteriaValueLabel(field, value) {
  if (field === 'furLength') return FUR_LENGTH_NAMES[value] || value;
  if (field === 'pattern') return PATTERN_NAMES[value] || value;
  if (field === 'earShape') return EAR_NAMES[value] || value;
  if (field === 'tailShape') return TAIL_NAMES[value] || value;
  if (field === 'bodyShape') return BODY_NAMES[value] || value;
  if (field === 'eyes') return `${EYE_COLORS[value]?.name || value} eyes`;
  return String(value);
}
function criteriaMatches(phenotype, field, allowed) {
  if (!phenotype || !Array.isArray(allowed)) return false;
  if (field === 'eyes') {
    return allowed.includes(phenotype.eyeColor) || (phenotype.heterochromia && allowed.includes(phenotype.eyeColor2));
  }
  return allowed.includes(phenotype[field]);
}
// Returns every defining criterion with pass/fail so the breed book and the
// unlock logic share one source of truth.
export function breedCriteriaChecks(breedId, phenotype) {
  const criteria = BREED_CRITERIA[breedId];
  if (!criteria) return [];
  return Object.entries(criteria).map(([field, allowed]) => ({
    field,
    label: CRITERIA_FIELD_LABELS[field] || field,
    value: phenotype?.[field] ?? null,
    allowed,
    ok: criteriaMatches(phenotype, field, allowed),
    text: `${CRITERIA_FIELD_LABELS[field] || field}: ${allowed.map(v => criteriaValueLabel(field, v)).join(' / ')}`,
  }));
}
export function matchesBreedCriteria(breedId, phenotype) {
  const checks = breedCriteriaChecks(breedId, phenotype);
  return { matches: checks.length > 0 && checks.every(c => c.ok), checks };
}
export function qualifyingBreedForPhenotype(phenotype) {
  for (const id of PURE_BREED_IDS) {
    if (matchesBreedCriteria(id, phenotype).matches) return id;
  }
  return null;
}

// Deterministic reference genomes so the breed book always shows the same
// canonical appearance for each breed.
const BREED_REFERENCE_GENOMES = {
  persian: { base: ['B', 'B'], pattern: ['s', 's'], white: ['W', 'W'], point: ['C', 'C'], dilute: ['D', 'D'], hair: ['l', 'l'], ear: ['R', 'R'], tail: ['P', 'P'], body: ['C', 'C'], eyes: ['amber', 'amber'] },
  maine_coon: { base: ['B', 'b'], pattern: ['T', 'T'], white: ['w', 'w'], point: ['C', 'C'], dilute: ['D', 'D'], hair: ['l', 'l'], ear: ['T', 'T'], tail: ['P', 'P'], body: ['G', 'G'], eyes: ['green', 'amber'] },
  siamese: { base: ['B', 'B'], pattern: ['s', 's'], white: ['w', 'w'], point: ['c', 'c'], dilute: ['D', 'D'], hair: ['S', 'S'], ear: ['P', 'P'], tail: ['L', 'L'], body: ['E', 'E'], eyes: ['blue', 'blue'] },
  bengal: { base: ['O', 'B'], pattern: ['S', 'S'], white: ['w', 'w'], point: ['C', 'C'], dilute: ['D', 'D'], hair: ['S', 'S'], ear: ['P', 'P'], tail: ['L', 'L'], body: ['G', 'G'], eyes: ['green', 'amber'] },
  british_shorthair: { base: ['B', 'B'], pattern: ['s', 's'], white: ['w', 'w'], point: ['C', 'C'], dilute: ['d', 'd'], hair: ['S', 'S'], ear: ['R', 'R'], tail: ['S', 'S'], body: ['C', 'C'], eyes: ['amber', 'amber'] },
  ragdoll: { base: ['B', 'B'], pattern: ['s', 's'], white: ['W', 'w'], point: ['c', 'c'], dilute: ['D', 'D'], hair: ['l', 'l'], ear: ['P', 'P'], tail: ['P', 'P'], body: ['G', 'G'], eyes: ['blue', 'blue'] },
  sphynx: { base: ['B', 'B'], pattern: ['s', 's'], white: ['w', 'w'], point: ['C', 'C'], dilute: ['D', 'D'], hair: ['h', 'h'], ear: ['P', 'P'], tail: ['L', 'L'], body: ['E', 'E'], eyes: ['green', 'green'] },
  scottish_fold: { base: ['B', 'B'], pattern: ['T', 'T'], white: ['w', 'w'], point: ['C', 'C'], dilute: ['D', 'D'], hair: ['S', 'S'], ear: ['F', 'F'], tail: ['L', 'L'], body: ['C', 'C'], eyes: ['amber', 'amber'] },
  turkish_angora: { base: ['B', 'B'], pattern: ['s', 's'], white: ['W', 'W'], point: ['C', 'C'], dilute: ['D', 'D'], hair: ['l', 'l'], ear: ['P', 'P'], tail: ['P', 'P'], body: ['E', 'E'], eyes: ['blue', 'amber'] },
  norwegian_forest: { base: ['B', 'b'], pattern: ['T', 'T'], white: ['w', 'w'], point: ['C', 'C'], dilute: ['D', 'D'], hair: ['l', 'l'], ear: ['T', 'T'], tail: ['P', 'P'], body: ['S', 'S'], eyes: ['green', 'green'] },
};
export function breedReferencePhenotype(breedId) {
  const genome = BREED_REFERENCE_GENOMES[breedId] || randomGenome();
  return expressGenome(sanitizeGenome(genome), 'f', null);
}
export function breedReferenceCat(breedId) {
  const phenotype = breedReferencePhenotype(breedId);
  return { id: 'ref_' + breedId, breed: breedId, breedName: BREEDS[breedId]?.name || breedId, phenotype, special: null, sex: 'f' };
}

export function breedDisplayName(cat) {
  if (cat.breed && cat.breed !== 'mixed' && BREEDS[cat.breed]) return BREEDS[cat.breed].name;
  const ph = cat.phenotype;
  if (!ph) return 'Mixed Breed';
  if (ph.furLength === 'hairless') return 'Domestic Sphynx Mix';
  if (ph.furLength === 'long') return 'Domestic Longhair';
  if (ph.pattern === 'colorpoint') return 'Domestic Colorpoint';
  return 'Domestic Shorthair';
}

export function randomPersonality(breedId = 'mixed') {
  const base = BREEDS[breedId]?.tendency || BREEDS.mixed.tendency;
  const keys = ['curious', 'social', 'active', 'bold', 'affectionate', 'independent', 'hunter', 'groomer'];
  const p = {};
  for (const k of keys) p[k] = clamp(base[k] + rnd(-0.2, 0.2), 0.06, 0.97);
  const labels = {
    curious: 'Curious explorer', social: 'People-loving', active: 'Energetic',
    bold: 'Bold adventurer', affectionate: 'Affectionate cuddler', independent: 'Independent spirit',
    hunter: 'Born hunter', groomer: 'Fastidious groomer',
  };
  const sorted = keys.slice().sort((a, b) => p[b] - p[a]);
  p.label = labels[sorted[0]];
  p.secondary = labels[sorted[1]];
  p.summary = `${labels[sorted[0]]} · ${labels[sorted[1]]}`;
  return p;
}

export function coatDescription(catOrPheno, special = null) {
  const ph = catOrPheno.phenotype || catOrPheno;
  const sp = special || catOrPheno.special || ph.special;
  if (sp === 'bbpelusa') return 'Snow-white coat · orange ears · orange-ringed tail';
  const colors = FUR_PALETTES[ph.baseColor]?.name || ph.baseColor;
  let pat = ph.patternName;
  if (ph.pattern === 'van' || (ph.pattern === 'calico' && ph.whiteCount === 2)) {
    return `White coat with ${colors} patches (${ph.furTexture})`;
  }
  if (ph.pattern === 'colorpoint') {
    return `Cream body with ${POINT_PALETTES[ph.pointKey]?.name || 'dark'} points (${ph.furTexture})`;
  }
  if (ph.pattern === 'tortoiseshell' || ph.pattern === 'calico') {
    return `${ph.patternName} coat blending ${colors} and orange (${ph.furTexture})`;
  }
  return `${colors[0].toUpperCase() + colors.slice(1)} ${pat} coat (${ph.furTexture})`;
}

export function eyeDescription(catOrPheno) {
  const ph = catOrPheno.phenotype || catOrPheno;
  if (ph.heterochromia) return `${ph.eyeName} and ${ph.eyeColor2Name} (heterochromia)`;
  return ph.eyeName;
}

// Stable, order-independent fingerprint used to guarantee every littermate
// receives a genetically unique allele combination.
export function genomeSignature(genome) {
  if (!genome) return '';
  return Object.keys(LOCI).map(locus => {
    const pair = Array.isArray(genome[locus]) ? genome[locus].slice(0, 2).sort() : ['?', '?'];
    return `${locus}:${pair.join('')}`;
  }).join('|');
}

export function genomeRows(genome) {
  return [
    ['Base color', genome.base.join(' / ')],
    ['Coat pattern', genome.pattern.join(' / ')],
    ['White spotting', genome.white.join(' / ')],
    ['Colorpoint', genome.point.join(' / ')],
    ['Dilution', genome.dilute.join(' / ')],
    ['Fur length', genome.hair.join(' / ')],
    ['Ear shape', genome.ear.join(' / ')],
    ['Tail shape', genome.tail.join(' / ')],
    ['Body shape', genome.body.join(' / ')],
    ['Eyes', genome.eyes.join(' / ')],
  ];
}

export function randomBreedGenome(breedId) {
  return breedId === 'mixed' ? randomGenome() : breedGenome(breedId);
}

export function makeArrivalGenome(breedId) {
  if (breedId && breedId !== 'mixed') return breedGenome(breedId);
  // Mixed cats with a little purebred legacy occasionally inherit a strong trait.
  const g = randomGenome();
  return g;
}

// Keep old/corrupt genomes valid.
export function sanitizeGenome(genome) {
  const g = {};
  for (const locus of Object.keys(LOCI)) {
    const alleles = LOCI[locus].alleles;
    const pairIn = Array.isArray(genome?.[locus]) ? genome[locus] : [];
    const a = alleles.includes(pairIn[0]) ? pairIn[0] : randomAllele(locus);
    const b = alleles.includes(pairIn[1]) ? pairIn[1] : randomAllele(locus);
    g[locus] = [a, b];
  }
  return g;
}

// ---------- tiny pixel avatar for roster & modals ----------
export function catAvatarSVG(catOrRecord, size = 32) {
  const ph = catOrRecord.phenotype;
  const sp = catOrRecord.special || ph?.special;
  if (!ph) return '<svg viewBox="0 0 32 32"><rect width="32" height="32" fill="#31443f"/></svg>';
  const pal = ph.palette;
  let body = pal.base, dark = pal.baseDark, accent = pal.baseLight, patch = pal.orange;
  let whiteBase = false, ears = pal.base, earInner = pal.innerEar;
  if (sp === 'bbpelusa') {
    body = WHITE_FUR; dark = WHITE_SHADE; accent = '#c5c5ba'; ears = pal.orange; earInner = '#f4b47d';
  } else if (ph.pattern === 'colorpoint') {
    body = pal.pointBody; dark = pal.point; accent = pal.pointDark; ears = pal.point; earInner = '#c68f8a';
  } else if (ph.pattern === 'van' || ph.pattern === 'calico') {
    body = WHITE_FUR; dark = WHITE_SHADE; accent = pal.base; ears = pal.point || pal.base; patch = pal.orange; whiteBase = true;
  } else if (ph.pattern === 'tuxedo' || ph.pattern === 'bicolor') {
    body = pal.base; dark = pal.baseDark; accent = WHITE_FUR; ears = pal.base; patch = WHITE_FUR; whiteBase = true;
  } else if (ph.pattern === 'tortoiseshell') {
    body = pal.base; dark = pal.baseDark; accent = pal.orange; patch = pal.orange; ears = pal.base;
  } else if (ph.pattern === 'tabby' || ph.pattern === 'spotted') {
    body = pal.base; dark = pal.stripe; accent = pal.baseLight; ears = pal.base;
  }
  const eye1 = pal.eye1, eye2 = pal.eye2;
  const hairless = ph.furLength === 'hairless';
  const earsShape = ph.earShape;
  let earSvg;
  if (earsShape === 'fold') earSvg = `<rect x="5" y="8" width="6" height="5" fill="${ears}"/><rect x="21" y="8" width="6" height="5" fill="${ears}"/><rect x="7" y="11" width="5" height="3" fill="${dark}"/><rect x="20" y="11" width="5" height="3" fill="${dark}"/>`;
  else if (earsShape === 'round') earSvg = `<rect x="5" y="6" width="7" height="7" rx="3" fill="${ears}"/><rect x="20" y="6" width="7" height="7" rx="3" fill="${ears}"/><rect x="8" y="8" width="3" height="3" fill="${earInner}"/><rect x="21" y="8" width="3" height="3" fill="${earInner}"/>`;
  else if (earsShape === 'tuft') earSvg = `<path d="M6 13 L8 4 L13 10 Z" fill="${ears}"/><path d="M26 13 L24 4 L19 10 Z" fill="${ears}"/><rect x="8" y="4" width="2" height="4" fill="${accent}"/><rect x="22" y="4" width="2" height="4" fill="${accent}"/>`;
  else earSvg = `<path d="M5 14 L8 5 L14 11 Z" fill="${ears}"/><path d="M27 14 L24 5 L18 11 Z" fill="${ears}"/>`;
  let patternSvg = '';
  if (sp === 'bbpelusa') {
    patternSvg = `<rect x="24" y="24" width="3" height="3" fill="${pal.orange}"/><rect x="27" y="22" width="3" height="3" fill="${pal.orange}"/><rect x="28" y="19" width="3" height="3" fill="${pal.orange}"/>`;
  } else if (ph.pattern === 'tabby') {
    patternSvg = `<rect x="12" y="13" width="8" height="2" fill="${dark}"/><rect x="14" y="17" width="4" height="2" fill="${dark}"/><rect x="10" y="19" width="3" height="5" fill="${dark}" opacity=".65"/><rect x="19" y="19" width="3" height="5" fill="${dark}" opacity=".65"/>`;
  } else if (ph.pattern === 'spotted') {
    patternSvg = `<rect x="11" y="14" width="3" height="3" fill="${dark}"/><rect x="18" y="13" width="3" height="3" fill="${dark}"/><rect x="14" y="19" width="4" height="3" fill="${dark}"/><rect x="21" y="20" width="3" height="3" fill="${dark}"/>`;
  } else if (ph.pattern === 'tortoiseshell' || ph.pattern === 'calico') {
    patternSvg = `<rect x="8" y="14" width="7" height="6" fill="${patch}"/><rect x="18" y="19" width="6" height="5" fill="${dark}"/><rect x="22" y="13" width="4" height="4" fill="${patch}"/>`;
  } else if (ph.pattern === 'van') {
    patternSvg = `<rect x="13" y="9" width="7" height="4" fill="${accent}"/><rect x="24" y="24" width="3" height="4" fill="${accent}"/><rect x="27" y="21" width="3" height="3" fill="${accent}"/>`;
  } else if (ph.pattern === 'bicolor' || ph.pattern === 'tuxedo') {
    patternSvg = `<rect x="11" y="20" width="10" height="6" rx="3" fill="${WHITE_FUR}"/><rect x="13" y="19" width="6" height="4" fill="${WHITE_FUR}"/>`;
  }
  const wrinkles = hairless
    ? `<rect x="10" y="18" width="12" height="1" fill="${dark}" opacity=".5"/><rect x="9" y="21" width="14" height="1" fill="${dark}" opacity=".5"/><rect x="12" y="14" width="8" height="1" fill="${dark}" opacity=".35"/>`
    : '';
  const hetero = ph.heterochromia;
  return `<svg viewBox="0 0 32 32" width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="0" y="0" width="32" height="32" rx="6" fill="#162627"/>
    <rect x="23" y="23" width="3" height="3" fill="${sp === 'bbpelusa' ? pal.orange : dark}"/>
    <rect x="26" y="21" width="3" height="3" fill="${sp === 'bbpelusa' ? '#f4f1e6' : body}"/>
    <rect x="28" y="18" width="3" height="3" fill="${sp === 'bbpelusa' ? pal.orange : dark}"/>
    ${earSvg}
    <rect x="6" y="12" width="20" height="14" rx="7" fill="${body}"/>
    <rect x="9" y="9" width="14" height="13" rx="6" fill="${body}"/>
    <rect x="9" y="9" width="14" height="4" rx="2" fill="${accent}" opacity="${whiteBase ? '.35' : '.7'}"/>
    ${patternSvg}${wrinkles}
    <rect x="11" y="15" width="4" height="4" fill="${eye1}"/><rect x="17" y="15" width="4" height="4" fill="${hetero ? eye2 : eye1}"/>
    <rect x="12" y="16" width="2" height="2" fill="#1c2222"/><rect x="18" y="16" width="2" height="2" fill="#1c2222"/>
    <rect x="15" y="20" width="2" height="2" fill="${pal.nose}"/>
    <rect x="14" y="22" width="4" height="1" fill="${dark}"/>
    <rect x="3" y="20" width="4" height="1" fill="${dark}" opacity=".65"/><rect x="25" y="20" width="4" height="1" fill="${dark}" opacity=".65"/>
  </svg>`;
}
