/**
 * Pure HSN & SAC normalization, padding, sentence-casing, and hierarchy builder.
 * Shared by client/scripts/build-hsn-data.mjs and unit tests.
 */

export const HSN_DATA_SOURCE_META =
  'Source: GST Portal HSN Directory (services.gst.gov.in), downloaded 11-12-2026';

const PRESERVE_ACRONYMS = new Set([
  'PVC', 'LED', 'LCD', 'USB', 'AC', 'DC', 'RF', 'ISDN', 'HD', 'UHMW',
  'MM', 'CM', 'MT', 'MG', 'ML', 'KG', 'KW', 'KVA', 'KV', 'HP', 'HZ',
  'MHZ', 'GHZ', 'GSM', 'SIM', 'IT', 'TV', 'DVD', 'CD', 'CPU', 'PCB',
  'IC', 'CNC', 'GPS', 'CCTV', 'LPG', 'CNG', 'PNG', 'PET', 'HDPE', 'LDPE',
  'PP', 'ABS', 'FRP', 'RCC', 'DLC', 'SDH', 'PDH', 'PLCC', 'MRI', 'CT',
  'UV', 'IR', 'HSN', 'SAC', 'GST', 'INR', 'II', 'III', 'IV', 'VI', 'VII',
  'VIII', 'IX', 'XI', 'XII', 'ISO', 'API', 'EVA', 'PTFE', 'BOPP', 'SBR',
  'EPDM', 'CR', 'CS', 'RPM', 'LEDs', 'XDSL', 'IP', 'VOIP'
]);

/**
 * Strips Excel carriage-return escapes (_x000D_) and normalizes whitespace.
 * Keeps original spelling and words intact for accurate search indexing.
 * @param {string} raw
 * @returns {string}
 */
export function cleanRawDescription(raw) {
  return String(raw ?? '')
    .replace(/_x000D_/gi, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Formats ALL CAPS descriptions into readable sentence case without changing meaning,
 * preserving mixed-case inputs and common technical acronyms.
 * @param {string} text
 * @returns {string}
 */
export function toReadableSentenceCase(text) {
  let cleaned = cleanRawDescription(text);
  if (!cleaned) return '';

  // Clean embedded "~" hierarchy markers into standard breadcrumb separator
  if (cleaned.includes('~')) {
    const parts = cleaned
      .split('~')
      .map((p) => p.replace(/^[\s:;-]+|[\s:;-]+$/g, '').trim())
      .filter(Boolean);
    const formattedParts = [];
    for (const part of parts) {
      const formatted = toReadableSentenceCase(part);
      if (
        formatted &&
        (formattedParts.length === 0 ||
          formattedParts[formattedParts.length - 1].toLowerCase() !== formatted.toLowerCase())
      ) {
        formattedParts.push(formatted);
      }
    }
    return formattedParts.join(' › ');
  }

  // Strip stray leading dashes/bullets & trailing solitary colons
  cleaned = cleaned.replace(/^[-–—\s]+/, '').replace(/[:\s]+$/, '').trim();
  if (!cleaned) return '';

  const lettersOnly = cleaned.replace(/[^a-zA-Z]/g, '');
  const upperCount = (cleaned.match(/[A-Z]/g) || []).length;
  const isAllOrMostlyCaps =
    lettersOnly.length > 0 && upperCount / lettersOnly.length >= 0.72;

  if (!isAllOrMostlyCaps) {
    // Still capitalize the very first letter cleanly if lowercase
    return cleaned.replace(/^([^a-zA-Z]*)([a-z])/, (_, prefix, ch) => prefix + ch.toUpperCase());
  }

  let lower = cleaned.toLowerCase();

  // Restore protected uppercase acronyms / Roman numerals as whole tokens first
  lower = lower.replace(/\b([a-z]{2,5})\b/g, (word) => {
    const up = word.toUpperCase();
    return PRESERVE_ACRONYMS.has(up) ? up : word;
  });

  // Capitalize start and after sentence boundaries (. ; :)
  lower = lower.replace(/(^|[.;:]\s+)([a-z])/g, (_, sep, ch) => sep + ch.toUpperCase());

  return lower;
}

/**
 * Returns true if a description is "Other" or too short / preposition-only to stand alone.
 * @param {string} desc
 * @returns {boolean}
 */
export function isGenericOrShortDescription(desc) {
  const s = String(desc || '')
    .replace(/^[-–—:\s]+|[-–—:\s]+$/g, '')
    .trim()
    .toLowerCase();

  if (!s) return true;
  if (/^others?$/.test(s)) return true;
  if (/^(animal\s*s\s+other|other\s+goods|other\s+articles)$/.test(s)) return true;
  if (/^(of|for|with|without|other|not|whether|exceeding|weighing|containing)\b/.test(s) && s.length < 48) {
    return true;
  }
  return s.length < 18 && !s.includes('›');
}

function truncateLabel(text, maxLen = 62) {
  const clean = String(text || '').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return (lastSpace > 24 ? slice.slice(0, lastSpace) : slice).replace(/[,:;-\s]+$/, '') + '…';
}

/**
 * Normalizes raw code strings and pads leading "0" ONLY for 5- or 7-digit codes whose
 * padded parent (first 2/4 or 6 digits) exists in the dataset. Never pads anything else.
 *
 * @param {Array<{ code: string, description: string }>} rawRows
 * @returns {{ entries: Array<{ code: string, rawDescription: string }>, paddedCodes: Array<{ original: string, padded: string, parent: string }>, unpaddedOddCodes: Array<{ code: string, reason: string }>, mergedDuplicates: number }}
 */
export function normalizeAndPadHsnEntries(rawRows = []) {
  const cleanedRows = [];
  for (const row of rawRows) {
    const code = String(row?.code ?? '').replace(/\s+/g, '').trim();
    const rawDescription = cleanRawDescription(row?.description);
    if (!code) continue;
    cleanedRows.push({ code, rawDescription });
  }

  const baseCodeSet = new Set(cleanedRows.map((r) => r.code));
  const paddedCodes = [];
  const unpaddedOddCodes = [];
  const dedupMap = new Map();
  let mergedDuplicates = 0;

  for (const row of cleanedRows) {
    let finalCode = row.code;

    if (finalCode.length === 5 || finalCode.length === 7) {
      const candidate = `0${finalCode}`;
      const ch = candidate.slice(0, 2);
      const h4 = candidate.slice(0, 4);
      const h6 = candidate.length === 8 ? candidate.slice(0, 6) : null;

      const parentExists =
        finalCode.length === 5
          ? baseCodeSet.has(h4) && baseCodeSet.has(ch)
          : (baseCodeSet.has(h6) || baseCodeSet.has(h4)) && baseCodeSet.has(ch);

      if (parentExists) {
        paddedCodes.push({
          original: row.code,
          padded: candidate,
          parent: h6 && baseCodeSet.has(h6) ? h6 : h4
        });
        finalCode = candidate;
      } else {
        unpaddedOddCodes.push({
          code: row.code,
          reason: `Parent (${h6 ? `${h6}/` : ''}${h4}/${ch}) not found`
        });
      }
    }

    if (dedupMap.has(finalCode)) {
      mergedDuplicates += 1;
      const existing = dedupMap.get(finalCode);
      // Prefer richer/longer clean description without overwriting meaningful text
      if (row.rawDescription.length > existing.rawDescription.length && !existing.rawDescription.includes('~')) {
        dedupMap.set(finalCode, { code: finalCode, rawDescription: row.rawDescription });
      } else if (row.rawDescription.includes('~') && !existing.rawDescription.includes('~')) {
        // Keep clean heading over duplicated breadcrumb~text when regular row exists
      }
    } else {
      dedupMap.set(finalCode, { code: finalCode, rawDescription: row.rawDescription });
    }
  }

  const entries = Array.from(dedupMap.values()).sort((a, b) =>
    a.code.localeCompare(b.code)
  );

  return { entries, paddedCodes, unpaddedOddCodes, mergedDuplicates };
}

/**
 * Attaches parent path (chapter -> 4-digit heading -> 6-digit subheading),
 * readable sentence-case description, and contextual displayDescription
 * for "Other" and short entries.
 *
 * @param {Array<{ code: string, rawDescription: string }>} entries
 */
export function buildHsnHierarchy(entries = []) {
  const byCode = new Map();
  for (const entry of entries) {
    const readable = toReadableSentenceCase(entry.rawDescription);
    byCode.set(entry.code, {
      code: entry.code,
      rawDescription: entry.rawDescription,
      readableDescription: readable
    });
  }

  return entries.map((entry) => {
    const code = entry.code;
    const item = byCode.get(code);
    const chCode = code.slice(0, 2);
    const h4Code = code.length >= 4 ? code.slice(0, 4) : null;
    const h6Code = code.length >= 6 ? code.slice(0, 6) : null;

    const parentCodes = [];
    if (code.length > 2 && byCode.has(chCode)) parentCodes.push(chCode);
    if (code.length > 4 && h4Code && byCode.has(h4Code)) parentCodes.push(h4Code);
    if (code.length > 6 && h6Code && byCode.has(h6Code)) parentCodes.push(h6Code);

    // If raw description already contains "~", preserve clean breadcrumb formatting without duplicating
    const leafReadable = item.readableDescription;
    let displayDescription = leafReadable;

    if (!leafReadable.includes('›') && isGenericOrShortDescription(leafReadable) && parentCodes.length > 0) {
      const meaningfulParents = [];
      const cleanLeaf = /^others?/i.test(leafReadable) ? 'Other' : leafReadable;
      const cleanLeafLower = cleanLeaf.toLowerCase();

      for (const pCode of parentCodes) {
        const pReadable = byCode.get(pCode)?.readableDescription || '';
        const leafOfParent = pReadable.includes('›')
          ? pReadable.split('›').pop().trim()
          : pReadable;
        if (!leafOfParent) continue;
        // Skip duplicate leaf text (e.g. avoid "Smartphones › Smartphones")
        if (leafOfParent.toLowerCase() === cleanLeafLower) continue;
        // Skip purely "Other" middle ancestor if we already have an earlier non-Other ancestor
        const isParentOther = /^others?$/i.test(leafOfParent.replace(/[:.\s-]+$/g, ''));
        if (isParentOther && meaningfulParents.length > 0) continue;
        const trunc = truncateLabel(leafOfParent, 58);
        if (
          meaningfulParents.length === 0 ||
          meaningfulParents[meaningfulParents.length - 1].toLowerCase() !== trunc.toLowerCase()
        ) {
          meaningfulParents.push(trunc);
        }
      }

      // Take at most 2 concise ancestor labels + leaf (e.g. "Live horses… › Pure-bred breeding animals › Other")
      const chosenAncestors =
        meaningfulParents.length > 2
          ? meaningfulParents.slice(-2)
          : meaningfulParents;

      if (chosenAncestors.length > 0) {
        displayDescription = [...chosenAncestors, cleanLeaf].join(' › ');
      }
    }

    return {
      code,
      rawDescription: entry.rawDescription,
      description: leafReadable,
      displayDescription,
      path: parentCodes
    };
  });
}

/**
 * Builds readable SAC records from raw SAC sheet rows (storing codes as strings).
 * @param {Array<{ code: string|number, description: string }>} rawRows
 */
export function buildSacRecords(rawRows = []) {
  const seen = new Set();
  const records = [];
  for (const row of rawRows) {
    const code = String(row?.code ?? '').replace(/\s+/g, '').trim();
    const rawDescription = cleanRawDescription(row?.description);
    if (!code || seen.has(code)) continue;
    seen.add(code);
    records.push({
      code,
      rawDescription,
      description: toReadableSentenceCase(rawDescription),
      group: code.length >= 4 ? code.slice(0, 4) : code
    });
  }
  return records.sort((a, b) => a.code.localeCompare(b.code));
}
