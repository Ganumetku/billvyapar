import { matchPopularHsnItems } from './hsnPopularItems.js';

let cachedHsnPromise = null;
let cachedHsnData = null;
let cachedHsnMap = null;

let cachedSacPromise = null;
let cachedSacData = null;

const TOKEN_SYNONYMS = {
  mobile: ['mobils', 'smartphone', 'smartphones', 'cellular'],
  phone: ['phones', 'telephone', 'telephones'],
  wire: ['wires'],
  cable: ['cables'],
  rice: ['paddy'],
  cloth: ['textile', 'fabric', 'garment']
};

// Consumer/retail HSN chapters prioritized slightly on exact score ties over heavy industrial chapters
const RETAIL_PRIORITY_CHAPTERS = new Set([
  '04', '07', '08', '09', '10', '11', '15', '17', '19', '20', '21', '22',
  '25', '30', '32', '33', '34', '39', '40', '48', '49', '61', '62', '63', '64', '71', '72', '73', '94', '95', '96'
]);

/**
 * Normalizes a single HSN item from either compact tuple-v2 ([code, desc]) or object ({ c, d, ... }).
 */
export function normalizeLightItem(item) {
  if (!item) return null;
  if (Array.isArray(item)) {
    return { c: String(item[0] ?? ''), d: String(item[1] ?? '') };
  }
  return {
    c: String(item.c ?? item.code ?? ''),
    d: String(item.d ?? item.description ?? ''),
    ...(item.n ? { n: item.n } : {}),
    ...(item.r ? { r: item.r } : {})
  };
}

/**
 * Builds O(1) code -> entry lookup map for hierarchy breadcrumbs & runtime context.
 * Accepts both [code, desc] tuples and { c, d } objects.
 *
 * @param {Array} items
 */
export function buildHsnLookupMap(items = []) {
  const map = new Map();
  for (const raw of items) {
    const item = normalizeLightItem(raw);
    if (item && item.c) {
      map.set(item.c, item);
    }
  }
  return map;
}

/**
 * Returns breadcrumb steps from chapter -> heading -> subheading for an HSN code.
 * Rebuilt dynamically at runtime from parent codes in lookupMap.
 *
 * @param {string} code
 * @param {Map<string, { c: string, d: string, n?: string }>} lookupMap
 * @returns {Array<{ code: string, label: string }>}
 */
export function getHsnBreadcrumbs(code, lookupMap) {
  if (!code || !lookupMap) return [];
  const candidates = [];
  if (code.length > 2) candidates.push(code.slice(0, 2));
  if (code.length > 4) candidates.push(code.slice(0, 4));
  if (code.length > 6) candidates.push(code.slice(0, 6));

  const crumbs = [];
  for (const parentCode of candidates) {
    const parent = lookupMap.get(parentCode);
    if (!parent) continue;
    const rawLabel = parent.n || parent.d || '';
    const cleanLabel = rawLabel.includes('›')
      ? rawLabel.split('›').pop().trim()
      : rawLabel;
    crumbs.push({ code: parentCode, label: cleanLabel });
  }
  return crumbs;
}

function isShortOrGenericLeaf(text) {
  const s = String(text || '').replace(/^[-–—:\s]+|[-–—:\s]+$/g, '').trim().toLowerCase();
  if (!s || /^others?$/.test(s)) return true;
  if (/^(?:of|for|with|without|other|not|whether|exceeding|weighing|containing|having|used|by|in|on)\b/.test(s) && s.length < 55) {
    return true;
  }
  return s.length < 6 && !s.includes('›');
}

function truncateAncestor(label, maxLen = 48) {
  const clean = String(label || '').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const sp = slice.lastIndexOf(' ');
  return (sp > 20 ? slice.slice(0, sp) : slice).replace(/[,:;-\s]+$/, '') + '…';
}

function buildRuntimeDescription(item, lookupMap) {
  const baseDesc = item.d || '';
  if (!lookupMap || baseDesc.includes('›') || !isShortOrGenericLeaf(baseDesc)) {
    return baseDesc;
  }
  const crumbs = getHsnBreadcrumbs(item.c, lookupMap);
  if (crumbs.length === 0) return baseDesc;

  const baseLower = baseDesc.trim().toLowerCase();
  const ancestors = [];
  for (const crumb of crumbs) {
    const label = crumb.label;
    if (!label) continue;
    if (label.toLowerCase() === baseLower) continue;
    if (/^others?$/i.test(label) && ancestors.length > 0) continue;
    const t = truncateAncestor(label);
    if (ancestors.length === 0 || ancestors[ancestors.length - 1].toLowerCase() !== t.toLowerCase()) {
      ancestors.push(t);
    }
  }
  const tail = ancestors.slice(-2);
  return tail.length > 0 ? [...tail, baseDesc].join(' › ') : baseDesc;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getSearchableContext(item, lookupMap) {
  const leaf = item.n || item.d || '';
  if (!lookupMap || item.c.length <= 2) {
    return { leaf, ancestorText: item.r || '' };
  }
  const h4 = item.c.length > 4 ? lookupMap.get(item.c.slice(0, 4)) : null;
  const h6 = item.c.length > 6 ? lookupMap.get(item.c.slice(0, 6)) : null;
  const ch = lookupMap.get(item.c.slice(0, 2));
  const ancestorParts = [h6?.d, h4?.d, ch?.d, item.r].filter(Boolean);
  return { leaf, ancestorText: ancestorParts.join(' ') };
}

function scoreWordMatch(queryLower, tokens, item, lookupMap) {
  const { leaf, ancestorText } = getSearchableContext(item, lookupMap);
  const leafLower = leaf.toLowerCase();
  const displayLower = (item.d || '').toLowerCase();
  const ancestorLower = ancestorText.toLowerCase();
  const fullSearchable = `${leafLower} ${displayLower} ${ancestorLower} ${item.c.toLowerCase()}`;

  let wholeWordMatched = 0;
  let prefixMatched = 0;
  let synonymMatched = 0;
  let matchQuality = 0;
  let negationPenalty = 0;

  for (const tok of tokens) {
    const escapedTok = escapeRegExp(tok);
    const exactWholeRe = new RegExp(`\\b${escapedTok}\\b`, 'i');
    const pluralWholeRe = new RegExp(`\\b${escapedTok}s?\\b`, 'i');
    const singularWholeRe = tok.endsWith('s') && tok.length > 3
      ? new RegExp(`\\b${escapeRegExp(tok.slice(0, -1))}s?\\b`, 'i')
      : null;
    const prefixRe = new RegExp(`\\b${escapedTok}`, 'i');
    const exceptRe = new RegExp(`\\b(?:except|other than|excluding|not)\\s+(?:\\w+\\s+){0,2}${escapedTok}\\b`, 'i');

    const matchesLeafWhole =
      exactWholeRe.test(leafLower) ||
      pluralWholeRe.test(leafLower) ||
      (singularWholeRe && singularWholeRe.test(leafLower));
    const matchesDisplayWhole =
      exactWholeRe.test(displayLower) ||
      pluralWholeRe.test(displayLower);
    const matchesAncestorWhole =
      exactWholeRe.test(ancestorLower) ||
      pluralWholeRe.test(ancestorLower);

    if (matchesLeafWhole) {
      wholeWordMatched += 1;
      matchQuality += exactWholeRe.test(leafLower) ? 140 : 135;

      if (new RegExp(`^${escapedTok}s?\\b`, 'i').test(leafLower)) {
        matchQuality += 70;
      } else if (new RegExp(`[,;(›]\\s*${escapedTok}s?\\b`, 'i').test(leafLower)) {
        matchQuality += 45;
      }

      if (exceptRe.test(leafLower)) {
        negationPenalty += 220;
      }

      const idx = leafLower.indexOf(tok);
      if (idx >= 0 && idx <= 80) {
        matchQuality += Math.max(0, 80 - idx) / 3;
      }
    } else if (matchesDisplayWhole) {
      wholeWordMatched += 1;
      matchQuality += 100;
    } else if (matchesAncestorWhole) {
      wholeWordMatched += 1;
      matchQuality += 45;
    } else if (prefixRe.test(leafLower) || prefixRe.test(displayLower)) {
      // Match strictly at the START of a word only (never mid-word substrings)
      prefixMatched += 1;
      matchQuality += 35;
    } else if (TOKEN_SYNONYMS[tok]) {
      const synHit = TOKEN_SYNONYMS[tok].some((alt) =>
        new RegExp(`\\b${escapeRegExp(alt)}\\b`, 'i').test(fullSearchable)
      );
      if (synHit) {
        synonymMatched += 1;
      }
    }
  }

  const totalMatched = wholeWordMatched + prefixMatched + synonymMatched;
  if (totalMatched < tokens.length) {
    return -1;
  }

  // Tiered base score guarantees Whole-Word > Synonym > Word-Start Prefix
  let score = 0;
  if (wholeWordMatched === tokens.length) {
    score = 3000;
  } else if (wholeWordMatched + synonymMatched === tokens.length) {
    score = 1800 + wholeWordMatched * 150;
  } else {
    score = 600 + wholeWordMatched * 150 + prefixMatched * 60;
  }

  // Exact full phrase boost (treating singular/plural nouns equally for single-word queries)
  if (leafLower === queryLower) score += 700;
  else if (new RegExp(`\\b${escapeRegExp(queryLower)}s?\\b`, 'i').test(leafLower)) score += 420;
  else if (leafLower.includes(queryLower)) score += 220;

  score += matchQuality - negationPenalty;

  // Deprioritize secondary/derived industrial descriptions when query isn't asking for parts/machines
  if (!tokens.includes('machine') && !tokens.includes('machines')) {
    if (/\b(?:machines?|apparatus)\s+for\s+(?:making|manufacturing|preparing|sorting|working)\b/i.test(leafLower)) {
      score -= 160;
    }
    if (/\b(?:attachments|drilling derricks|lifting frames|comprising a)\b/i.test(leafLower)) {
      score -= 120;
    }
    if (/\bincorporating\b/i.test(leafLower)) {
      score -= 40;
    }
  }
  if (!tokens.includes('part') && !tokens.includes('parts')) {
    if (/\bparts\s+(?:suitable|of|thereof|and\s+accessories)\b/i.test(leafLower)) {
      score -= 110;
    }
  }

  // Favor clean 4-digit headings and retail-facing chapters on ties
  if (item.c.length === 4) score += 65;
  else if (item.c.length === 6) score += 45;
  else if (item.c.length === 2) score += 15;

  const chCode = item.c.slice(0, 2);
  if (tokens.length === 1 && RETAIL_PRIORITY_CHAPTERS.has(chCode)) {
    score += 20;
  }

  if (!/\bother$/i.test(leafLower.trim())) score += 25;
  if (leafLower.length <= 50) score += 30;

  return score;
}

/**
 * Searches HSN items by numeric code prefix OR keyword query.
 * When a word query matches curated popular shop items (hsnPopularItems.js),
 * those codes appear FIRST with `isPopular: true`, followed by normal ranked matches.
 *
 * @param {string} query
 * @param {Array} rawItems - Supports [code, desc] tuples or { c, d } objects
 * @param {object} [options]
 * @param {number} [options.limit=50]
 * @param {Map<string, object>} [options.lookupMap]
 */
export function searchHsnItems(query, rawItems = [], { limit = 50, lookupMap = null } = {}) {
  const trimmed = String(query ?? '').trim();
  if (!trimmed || !Array.isArray(rawItems) || rawItems.length === 0) return [];

  const effectiveMap = lookupMap || buildHsnLookupMap(rawItems);
  const compact = trimmed.replace(/\s+/g, '');
  const isNumericQuery = /^\d+$/.test(compact);

  if (isNumericQuery) {
    const matches = [];
    for (const raw of rawItems) {
      const item = normalizeLightItem(raw);
      if (item && item.c && item.c.startsWith(compact)) {
        matches.push(item);
      }
    }
    matches.sort((a, b) => {
      if (a.c === compact && b.c !== compact) return -1;
      if (b.c === compact && a.c !== compact) return 1;
      if (a.c.length !== b.c.length) return a.c.length - b.c.length;
      return a.c.localeCompare(b.c);
    });

    return matches.slice(0, limit).map((item) => ({
      code: item.c,
      description: buildRuntimeDescription(item, effectiveMap),
      leafDescription: item.n || item.d,
      breadcrumbs: getHsnBreadcrumbs(item.c, effectiveMap),
      isPopular: false
    }));
  }

  // 1. Curated popular items FIRST (deduped, verified against lookupMap)
  const popularCandidates = matchPopularHsnItems(trimmed);
  const finalResults = [];
  const seenCodes = new Set();

  for (const pop of popularCandidates) {
    if (finalResults.length >= limit) break;
    const found = effectiveMap.get(pop.code);
    if (!found || seenCodes.has(pop.code)) continue;
    seenCodes.add(pop.code);
    finalResults.push({
      code: found.c,
      description: buildRuntimeDescription(found, effectiveMap),
      leafDescription: found.n || found.d,
      breadcrumbs: getHsnBreadcrumbs(found.c, effectiveMap),
      isPopular: true,
      popularLabel: pop.label
    });
  }

  if (finalResults.length >= limit) {
    return finalResults.slice(0, limit);
  }

  // 2. Normal keyword search for remaining slots
  const queryLower = trimmed.toLowerCase();
  const tokens = queryLower.split(/[\s,;/()-]+/).filter(Boolean);
  if (tokens.length === 0) return finalResults;

  const hasPopularMatches = finalResults.length > 0;
  const minNormalScore = hasPopularMatches ? 1600 : 1;

  const scored = [];
  for (const raw of rawItems) {
    const item = normalizeLightItem(raw);
    if (!item || !item.c || seenCodes.has(item.c)) continue;
    const score = scoreWordMatch(queryLower, tokens, item, effectiveMap);
    if (score >= minNormalScore) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.item.c.length !== b.item.c.length) return a.item.c.length - b.item.c.length;
    return a.item.c.localeCompare(b.item.c);
  });

  // When no Popular matches exist but strong whole-word matches exist, suppress weak partial prefix matches
  const hasStrongWholeMatches = scored.some((s) => s.score >= 1600);
  const filteredScored = hasStrongWholeMatches
    ? scored.filter((s) => s.score >= 1600)
    : scored;

  const remaining = limit - finalResults.length;
  for (const s of filteredScored.slice(0, remaining)) {
    finalResults.push({
      code: s.item.c,
      description: buildRuntimeDescription(s.item, effectiveMap),
      leafDescription: s.item.n || s.item.d,
      breadcrumbs: getHsnBreadcrumbs(s.item.c, effectiveMap),
      isPopular: false
    });
  }

  return finalResults;
}

/**
 * Searches SAC service items by code prefix or keyword words.
 */
export function searchSacItems(query, sacItems = [], { limit = 50 } = {}) {
  const trimmed = String(query ?? '').trim();
  if (!trimmed || !Array.isArray(sacItems) || sacItems.length === 0) return [];

  const compact = trimmed.replace(/\s+/g, '');
  const lookupMap = buildHsnLookupMap(sacItems);

  if (/^\d+$/.test(compact)) {
    const matches = sacItems
      .map(normalizeLightItem)
      .filter((item) => item && item.c.startsWith(compact))
      .sort((a, b) => {
        if (a.c === compact && b.c !== compact) return -1;
        if (b.c === compact && a.c !== compact) return 1;
        if (a.c.length !== b.c.length) return a.c.length - b.c.length;
        return a.c.localeCompare(b.c);
      });
    return matches.slice(0, limit).map((item) => ({
      code: item.c,
      description: item.d,
      leafDescription: item.d,
      breadcrumbs: getHsnBreadcrumbs(item.c, lookupMap),
      isPopular: false
    }));
  }

  const queryLower = trimmed.toLowerCase();
  const tokens = queryLower.split(/[\s,;/()-]+/).filter(Boolean);
  if (tokens.length === 0) return [];

  const scored = [];
  for (const raw of sacItems) {
    const item = normalizeLightItem(raw);
    if (!item || !item.c) continue;
    const score = scoreWordMatch(queryLower, tokens, item, lookupMap);
    if (score > 0) scored.push({ item, score });
  }
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.c.localeCompare(b.item.c);
  });

  return scored.slice(0, limit).map((s) => ({
    code: s.item.c,
    description: s.item.d,
    leafDescription: s.item.d,
    breadcrumbs: getHsnBreadcrumbs(s.item.c, lookupMap),
    isPopular: false
  }));
}

/**
 * Builds an invoice prefill URL reusing /invoices/new prefill handling.
 * Only sets HSN/SAC code cleanly (no GST rate inferred or forced).
 */
export function buildHsnInvoicePrefillUrl(hsnCode) {
  const cleanCode = String(hsnCode ?? '').replace(/\s+/g, '').trim();
  const params = new URLSearchParams({
    prefill: 'hsn',
    hsn: cleanCode
  });
  return `/invoices/new?${params.toString()}`;
}

/**
 * Lazy-fetches public/data/hsn/index-light.json on demand and caches normalized entries in memory.
 */
export async function loadHsnSearchDataLazy() {
  if (cachedHsnData && cachedHsnMap) {
    return { ...cachedHsnData, lookupMap: cachedHsnMap };
  }
  if (!cachedHsnPromise) {
    cachedHsnPromise = fetch('/data/hsn/index-light.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        const normalizedItems = Array.isArray(data?.items)
          ? data.items.map(normalizeLightItem).filter(Boolean)
          : [];
        cachedHsnMap = buildHsnLookupMap(normalizedItems);
        cachedHsnData = {
          source: data?.source || '',
          count: normalizedItems.length,
          items: normalizedItems
        };
        return { ...cachedHsnData, lookupMap: cachedHsnMap };
      })
      .catch((err) => {
        cachedHsnPromise = null;
        throw err;
      });
  }
  return cachedHsnPromise;
}

/**
 * Lazy-fetches public/data/sac.json on demand and caches in memory.
 */
export async function loadSacSearchDataLazy() {
  if (cachedSacData) {
    return cachedSacData;
  }
  if (!cachedSacPromise) {
    cachedSacPromise = fetch('/data/sac.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        cachedSacData = data;
        return data;
      })
      .catch((err) => {
        cachedSacPromise = null;
        throw err;
      });
  }
  return cachedSacPromise;
}

/**
 * Combines HSN + SAC datasets lazily when both are explicitly needed.
 */
export async function loadCombinedHsnSacLazy() {
  const [hsnData, sacData] = await Promise.all([
    loadHsnSearchDataLazy(),
    loadSacSearchDataLazy()
  ]);
  return {
    hsnItems: hsnData.items || [],
    hsnLookupMap: hsnData.lookupMap,
    sacItems: sacData.items || [],
    sacLookupMap: buildHsnLookupMap(sacData.items || [])
  };
}
