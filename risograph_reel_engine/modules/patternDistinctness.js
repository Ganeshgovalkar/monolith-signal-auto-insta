/* Neighbour-aware pattern distinctness analyzer & deterministic resolver.
   Guarantees:
   - Neighbouring character surfaces never share similar-looking pattern families
     (e.g., never `scales` + `waves` on coat_shirt and trousers together).
   - Every character receives 6 unique pattern families across its 6 regions.
   - Live inspector detects manual conflicts and proposes the most distinct replacement. */

import { hash1 } from './rng.js';

export const CONFLICT_THRESHOLD = 0.58;

export const REGION_ORDER = [
  'coat_shirt',
  'trousers',
  'collar_tie',
  'face_mask',
  'hat',
  'accessory',
];

export const REGION_NEIGHBORS = {
  hat: ['face_mask', 'accessory'],
  face_mask: ['hat', 'collar_tie', 'accessory'],
  collar_tie: ['face_mask', 'coat_shirt'],
  coat_shirt: ['collar_tie', 'trousers', 'accessory'],
  trousers: ['coat_shirt'],
  accessory: ['hat', 'face_mask', 'coat_shirt'],
};

export const REGION_FLOW_DIRECTIONS = {
  hat: -90,
  face_mask: -35,
  collar_tie: 0,
  coat_shirt: 90,
  trousers: 128,
  accessory: -75,
};

export const PATTERN_TAXONOMY = {
  spots:     { visualGroup: 'organic_dots',   geometry: 'dot',    strokeDir: 'omni',   fillType: 'filled',   scaleTier: 'fine'   },
  cells:     { visualGroup: 'organic_cells',  geometry: 'ring',   strokeDir: 'omni',   fillType: 'outlined', scaleTier: 'medium' },
  waves:     { visualGroup: 'flow_line',      geometry: 'curve',  strokeDir: 'horiz',  fillType: 'stroke',   scaleTier: 'medium' },
  hatch:     { visualGroup: 'hatch_stroke',   geometry: 'stroke', strokeDir: 'diag',   fillType: 'stroke',   scaleTier: 'fine'   },
  grain:     { visualGroup: 'fine_grain',     geometry: 'dot',    strokeDir: 'omni',   fillType: 'filled',   scaleTier: 'fine'   },
  checks:    { visualGroup: 'grid_block',     geometry: 'block',  strokeDir: 'mixed',  fillType: 'filled',   scaleTier: 'bold'   },
  eyes:      { visualGroup: 'figurative_eye', geometry: 'almond', strokeDir: 'horiz',  fillType: 'filled',   scaleTier: 'bold'   },
  fringe:    { visualGroup: 'hatch_stroke',   geometry: 'stroke', strokeDir: 'vert',   fillType: 'stroke',   scaleTier: 'fine'   },
  scales:    { visualGroup: 'scallop_arc',    geometry: 'curve',  strokeDir: 'horiz',  fillType: 'outlined', scaleTier: 'medium' },
  spirals:   { visualGroup: 'radial_coil',    geometry: 'spiral', strokeDir: 'radial', fillType: 'stroke',   scaleTier: 'medium' },
  sunbursts: { visualGroup: 'radial_star',    geometry: 'star',   strokeDir: 'radial', fillType: 'stroke',   scaleTier: 'bold'   },
  zigzag:    { visualGroup: 'angular_line',   geometry: 'angle',  strokeDir: 'horiz',  fillType: 'stroke',   scaleTier: 'medium' },
  rosettes:  { visualGroup: 'radial_bloom',   geometry: 'petal',  strokeDir: 'radial', fillType: 'filled',   scaleTier: 'bold'   },
  rings:     { visualGroup: 'radial_ring',    geometry: 'ring',   strokeDir: 'radial', fillType: 'outlined', scaleTier: 'bold'   },
  stripes:   { visualGroup: 'band_stripe',    geometry: 'curve',  strokeDir: 'vert',   fillType: 'stroke',   scaleTier: 'bold'   },
  leaves:    { visualGroup: 'botanical',      geometry: 'leaf',   strokeDir: 'diag',   fillType: 'outlined', scaleTier: 'medium' },
};

export const ALL_PATTERN_IDS = Object.keys(PATTERN_TAXONOMY);

const SIMILAR_PAIR_LIST = [
  ['waves', 'scales'],
  ['waves', 'zigzag'],
  ['scales', 'zigzag'],
  ['hatch', 'fringe'],
  ['spots', 'cells'],
  ['spots', 'grain'],
  ['spirals', 'rings'],
  ['sunbursts', 'rosettes'],
  ['stripes', 'fringe'],
  ['stripes', 'waves'],
];

const SIMILAR_PAIRS = new Set();
for (const [a, b] of SIMILAR_PAIR_LIST) {
  SIMILAR_PAIRS.add(`${a}|${b}`);
  SIMILAR_PAIRS.add(`${b}|${a}`);
}

export function areCuratedSimilar(patA, patB) {
  return patA === patB || SIMILAR_PAIRS.has(`${patA}|${patB}`);
}

export function computePatternSimilarity(patA, patB) {
  if (!patA || !patB) return 0;
  if (patA === patB) return 1.0;

  const a = PATTERN_TAXONOMY[patA];
  const b = PATTERN_TAXONOMY[patB];
  if (!a || !b) return 0;

  let score = 0;
  if (a.visualGroup === b.visualGroup) score += 0.30;
  if (a.geometry === b.geometry) score += 0.28;
  if (a.strokeDir === b.strokeDir) {
    score += a.strokeDir === 'omni' ? 0.10 : 0.18;
  }
  if (a.fillType === b.fillType) score += 0.14;
  if (a.scaleTier === b.scaleTier) score += 0.10;

  if (SIMILAR_PAIRS.has(`${patA}|${patB}`)) {
    score = Math.max(score, 0.78);
  }

  return Math.min(1, +score.toFixed(3));
}

function describeSimilarityReason(patA, patB, isNeighbor) {
  if (patA === patB) {
    return isNeighbor
      ? 'identical pattern on neighbouring surfaces'
      : 'duplicate pattern across character';
  }
  if (SIMILAR_PAIRS.has(`${patA}|${patB}`)) {
    return `visually similar family (${patA} & ${patB})`;
  }
  const a = PATTERN_TAXONOMY[patA];
  const b = PATTERN_TAXONOMY[patB];
  const shared = [];
  if (a?.geometry === b?.geometry) shared.push(`same ${a.geometry} geometry`);
  if (a?.strokeDir === b?.strokeDir) shared.push(`same ${a.strokeDir} direction`);
  if (a?.fillType === b?.fillType) shared.push(`both ${a.fillType}`);
  return shared.length > 0 ? shared.join(', ') : 'high visual overlap';
}

export function suggestDistinctAlternative(targetRegionId, regionConfigs, regionPresets = {}, seed = 20261230) {
  const neighbors = REGION_NEIGHBORS[targetRegionId] || [];
  const otherRegionIds = Object.keys(regionConfigs || {}).filter((id) => id !== targetRegionId);
  const usedElsewhere = new Set(otherRegionIds.map((id) => regionConfigs[id]?.pattern).filter(Boolean));
  const presetPool = new Set(regionPresets[targetRegionId]?.patterns || ALL_PATTERN_IDS);
  const currentPat = regionConfigs[targetRegionId]?.pattern;

  let best = null;
  for (let i = 0; i < ALL_PATTERN_IDS.length; i++) {
    const cand = ALL_PATTERN_IDS[i];
    if (cand === currentPat) continue;

    let maxNeighborSim = 0;
    for (const nb of neighbors) {
      const nbPat = regionConfigs[nb]?.pattern;
      if (!nbPat) continue;
      const sim = computePatternSimilarity(cand, nbPat);
      if (sim > maxNeighborSim) maxNeighborSim = sim;
    }

    let sumSim = 0;
    for (const oid of otherRegionIds) {
      sumSim += computePatternSimilarity(cand, regionConfigs[oid]?.pattern);
    }
    const avgGlobalSim = otherRegionIds.length > 0 ? sumSim / otherRegionIds.length : 0;

    const dupPenalty = usedElsewhere.has(cand) ? 2.0 : 0;
    const presetPenalty = presetPool.has(cand) ? 0 : 0.18;
    const jitter = hash1(seed * 0.13 + i * 7.7) * 0.04;
    const cost = dupPenalty + maxNeighborSim * 2.1 + avgGlobalSim * 0.9 + presetPenalty + jitter;

    if (!best || cost < best.cost) {
      best = {
        pattern: cand,
        maxNeighborSim: +maxNeighborSim.toFixed(3),
        avgGlobalSim: +avgGlobalSim.toFixed(3),
        inPresetPool: presetPool.has(cand),
        usedElsewhere: usedElsewhere.has(cand),
        cost: +cost.toFixed(4),
      };
    }
  }

  return best || { pattern: 'checks', maxNeighborSim: 0, avgGlobalSim: 0, inPresetPool: true, usedElsewhere: false, cost: 0 };
}

export function detectPatternConflicts(regionConfigs, regionPresets = {}, threshold = CONFLICT_THRESHOLD) {
  const conflicts = [];
  const seenPairs = new Set();
  const ids = Object.keys(regionConfigs || {});

  for (const a of ids) {
    const nbs = REGION_NEIGHBORS[a] || [];
    for (const b of nbs) {
      if (!regionConfigs[b]) continue;
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);

      const patA = regionConfigs[a]?.pattern;
      const patB = regionConfigs[b]?.pattern;
      const score = computePatternSimilarity(patA, patB);
      if (score >= threshold) {
        const sugA = suggestDistinctAlternative(a, regionConfigs, regionPresets);
        const sugB = suggestDistinctAlternative(b, regionConfigs, regionPresets);
        const pickB = sugB.cost <= sugA.cost;
        const target = pickB ? b : a;
        const sug = pickB ? sugB : sugA;
        conflicts.push({
          regionA: a,
          regionB: b,
          patternA: patA,
          patternB: patB,
          score,
          isNeighbor: true,
          reason: describeSimilarityReason(patA, patB, true),
          suggestedRegion: target,
          suggestedPattern: sug.pattern,
          suggestedScore: sug.maxNeighborSim,
        });
      }
    }
  }

  // Also report non-neighbour exact duplicates so all 6 surfaces keep distinct families
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = ids[i];
      const b = ids[j];
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seenPairs.has(key)) continue;
      const patA = regionConfigs[a]?.pattern;
      const patB = regionConfigs[b]?.pattern;
      if (patA && patA === patB) {
        const sugA = suggestDistinctAlternative(a, regionConfigs, regionPresets);
        const sugB = suggestDistinctAlternative(b, regionConfigs, regionPresets);
        const pickB = sugB.cost <= sugA.cost;
        conflicts.push({
          regionA: a,
          regionB: b,
          patternA: patA,
          patternB: patB,
          score: 1.0,
          isNeighbor: false,
          reason: describeSimilarityReason(patA, patB, false),
          suggestedRegion: pickB ? b : a,
          suggestedPattern: (pickB ? sugB : sugA).pattern,
          suggestedScore: (pickB ? sugB : sugA).maxNeighborSim,
        });
      }
    }
  }

  return conflicts;
}

function isPatternValid(regionId, candidate, assigned, threshold) {
  for (const [otherId, otherPat] of Object.entries(assigned)) {
    if (otherPat === candidate) return false;
  }
  const nbs = REGION_NEIGHBORS[regionId] || [];
  for (const nb of nbs) {
    if (assigned[nb] && computePatternSimilarity(candidate, assigned[nb]) >= threshold) {
      return false;
    }
  }
  return true;
}

function scoreCandidate(regionId, candidate, assigned, seed, idx, preferred) {
  let maxNb = 0;
  for (const nb of (REGION_NEIGHBORS[regionId] || [])) {
    if (!assigned[nb]) continue;
    const sim = computePatternSimilarity(candidate, assigned[nb]);
    if (sim > maxNb) maxNb = sim;
  }
  const prefBonus = candidate === preferred ? -0.35 : 0;
  const jitter = hash1(seed * 0.19 + idx * 13.3 + regionId.length * 5.7) * 0.14;
  return maxNb * 1.8 + prefBonus + jitter;
}

export function resolveDistinctRegionAssignments(regionConfigs, regionPresets = {}, seed = 20261230, threshold = CONFLICT_THRESHOLD) {
  const resolved = structuredClone(regionConfigs || {});
  const orderedIds = [
    ...REGION_ORDER.filter((id) => resolved[id]),
    ...Object.keys(resolved).filter((id) => !REGION_ORDER.includes(id)),
  ];

  // Fill default distinct directional flow angles when missing
  for (const rid of orderedIds) {
    const presetDir = regionPresets[rid]?.flowAngleDeg;
    const fallbackDir = REGION_FLOW_DIRECTIONS[rid] ?? 90;
    if (!Number.isFinite(resolved[rid].flowAngleDeg)) {
      resolved[rid].flowAngleDeg = Number.isFinite(presetDir) ? presetDir : fallbackDir;
    }
  }

  const assigned = {};

  function backtrack(depth, strictThreshold) {
    if (depth >= orderedIds.length) return true;
    const rid = orderedIds[depth];
    const preferred = resolved[rid].pattern;
    const presetList = regionPresets[rid]?.patterns || [];
    const pool = [...new Set([
      ...(preferred ? [preferred] : []),
      ...presetList,
      ...ALL_PATTERN_IDS,
    ])];

    const ranked = pool
      .map((pat, i) => ({
        pat,
        inPreset: presetList.includes(pat) || pat === preferred,
        cost: scoreCandidate(rid, pat, assigned, seed, i + depth * 17, preferred) + (presetList.includes(pat) || pat === preferred ? 0 : 0.25),
      }))
      .sort((a, b) => a.cost - b.cost);

    for (const item of ranked) {
      if (!isPatternValid(rid, item.pat, assigned, strictThreshold)) continue;
      assigned[rid] = item.pat;
      if (backtrack(depth + 1, strictThreshold)) return true;
      delete assigned[rid];
    }
    return false;
  }

  // First try keeping high contrast (<= threshold), guaranteed solvable across 16 families / 6 regions
  if (!backtrack(0, threshold)) {
    backtrack(0, 0.78);
  }

  for (const rid of orderedIds) {
    if (assigned[rid]) resolved[rid].pattern = assigned[rid];
  }

  return resolved;
}
