import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import {
  HSN_DATA_SOURCE_META,
  normalizeAndPadHsnEntries,
  buildHsnHierarchy,
  buildSacRecords
} from '../src/utils/hsnDataBuilder.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientDir = path.resolve(__dirname, '..');
const xlsxPath = path.join(clientDir, 'data-source', 'HSN_SAC.xlsx');
const hsnOutDir = path.join(clientDir, 'public', 'data', 'hsn');
const sacOutPath = path.join(clientDir, 'public', 'data', 'sac.json');
const metaOutPath = path.join(clientDir, 'src', 'utils', 'hsnChaptersMeta.js');

/**
 * Minimal pure-Node ZIP Central Directory reader (supports Stored and Deflate entries).
 */
function readZipEntries(buffer) {
  let eocdOffset = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65558); i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('Invalid XLSX/ZIP file: EOCD signature not found');
  }

  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  const files = new Map();

  let ptr = cdOffset;
  for (let idx = 0; idx < totalEntries; idx++) {
    if (buffer.readUInt32LE(ptr) !== 0x02014b50) {
      throw new Error('Corrupt ZIP central directory header');
    }
    const method = buffer.readUInt16LE(ptr + 10);
    const compSize = buffer.readUInt32LE(ptr + 20);
    const nameLen = buffer.readUInt16LE(ptr + 28);
    const extraLen = buffer.readUInt16LE(ptr + 30);
    const commentLen = buffer.readUInt16LE(ptr + 32);
    const localHeaderOffset = buffer.readUInt32LE(ptr + 42);
    const fileName = buffer.toString('utf8', ptr + 46, ptr + 46 + nameLen);

    ptr += 46 + nameLen + extraLen + commentLen;

    const lhNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
    const lhExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const compressedSlice = buffer.subarray(dataStart, dataStart + compSize);

    files.set(fileName, () => {
      if (method === 0) return compressedSlice.toString('utf8');
      if (method === 8) return zlib.inflateRawSync(compressedSlice).toString('utf8');
      throw new Error(`Unsupported ZIP compression method ${method} for ${fileName}`);
    });
  }

  return files;
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, '&');
}

function parseSharedStrings(xml) {
  const strings = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
  let siMatch;
  while ((siMatch = siRegex.exec(xml)) !== null) {
    const body = siMatch[1];
    let combined = '';
    tRegex.lastIndex = 0;
    let tMatch;
    while ((tMatch = tRegex.exec(body)) !== null) {
      combined += decodeXmlEntities(tMatch[1]);
    }
    strings.push(combined);
  }
  return strings;
}

function parseWorksheetRows(xml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(xml)) !== null) {
    const rowXml = rowMatch[1];
    const rowObj = {};
    cellRegex.lastIndex = 0;
    let cellMatch;

    while ((cellMatch = cellRegex.exec(rowXml)) !== null) {
      const attrs = cellMatch[1];
      const cellBody = cellMatch[2];
      const rMatch = attrs.match(/\br="([A-Z]+)\d+"/);
      if (!rMatch) continue;
      const col = rMatch[1];
      const tMatch = attrs.match(/\bt="([^"]+)"/);
      const cellType = tMatch ? tMatch[1] : '';

      let value = '';
      if (cellType === 'inlineStr') {
        const tMatches = [...cellBody.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)];
        value = tMatches.map((m) => decodeXmlEntities(m[1])).join('');
      } else {
        const vMatch = cellBody.match(/<v\b[^>]*>([\s\S]*?)<\/v>/);
        if (vMatch) {
          const rawVal = decodeXmlEntities(vMatch[1]);
          value = cellType === 's' ? (sharedStrings[Number(rawVal)] ?? '') : rawVal;
        }
      }
      rowObj[col] = value;
    }
    rows.push(rowObj);
  }

  return rows;
}

function resolveSheetPaths(zipFiles) {
  const wbXml = zipFiles.get('xl/workbook.xml')?.();
  const relsXml = zipFiles.get('xl/_rels/workbook.xml.rels')?.();
  if (!wbXml || !relsXml) throw new Error('Missing workbook XML metadata');

  const relMap = new Map();
  for (const m of relsXml.matchAll(/<Relationship\b[^>]*\bId="([^"]+)"[^>]*\bTarget="([^"]+)"/g)) {
    const target = m[2].replace(/^\/?/, '');
    relMap.set(m[1], target.startsWith('xl/') ? target : `xl/${target}`);
  }

  const sheets = new Map();
  for (const m of wbXml.matchAll(/<sheet\b([^>]+)\/?>/g)) {
    const attrs = m[1];
    const name = attrs.match(/\bname="([^"]+)"/)?.[1];
    const rId = attrs.match(/\br:id="([^"]+)"/)?.[1];
    if (name && rId && relMap.has(rId)) {
      sheets.set(name, relMap.get(rId));
    }
  }
  return sheets;
}

function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB (${bytes.toLocaleString('en-US')} B)`;
}

function run() {
  if (!fs.existsSync(xlsxPath)) {
    throw new Error(`Input file missing: ${xlsxPath}`);
  }

  const zipBuffer = fs.readFileSync(xlsxPath);
  const zipFiles = readZipEntries(zipBuffer);
  const sheets = resolveSheetPaths(zipFiles);
  const sharedStringsXml = zipFiles.get('xl/sharedStrings.xml')?.() || '';
  const sharedStrings = parseSharedStrings(sharedStringsXml);

  const hsnSheetPath = sheets.get('HSN_MSTR');
  const sacSheetPath = sheets.get('SAC_MSTR');
  if (!hsnSheetPath || !sacSheetPath) {
    throw new Error('Expected sheets HSN_MSTR and SAC_MSTR not found');
  }

  const rawHsnRows = parseWorksheetRows(zipFiles.get(hsnSheetPath)(), sharedStrings)
    .slice(1)
    .map((r) => ({ code: r.A, description: r.B }));

  const rawSacRows = parseWorksheetRows(zipFiles.get(sacSheetPath)(), sharedStrings)
    .slice(1)
    .map((r) => ({ code: r.A, description: r.B }));

  const { entries, paddedCodes, unpaddedOddCodes, mergedDuplicates } = normalizeAndPadHsnEntries(rawHsnRows);
  const hsnHierarchy = buildHsnHierarchy(entries);
  const sacRecords = buildSacRecords(rawSacRows);

  fs.mkdirSync(hsnOutDir, { recursive: true });
  // Clean stale chapter files if any
  for (const file of fs.readdirSync(hsnOutDir)) {
    if (file.endsWith('.json')) {
      fs.unlinkSync(path.join(hsnOutDir, file));
    }
  }

  // Build ultra-compact index-light.json (< 1.2 MB raw):
  // Stores [code, shortReadableDescription] tuples only; breadcrumbs & ancestor
  // search context are rebuilt at runtime from parent codes in the same list.
  const capShortDesc = (text, maxLen = 92) => {
    const clean = String(text || '').trim();
    if (clean.length <= maxLen) return clean;
    const sliced = clean.slice(0, maxLen - 1);
    const lastSpace = sliced.lastIndexOf(' ');
    return (lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced).replace(/[,:;-\s]+$/, '') + '…';
  };

  const lightItems = hsnHierarchy.map((item) => [
    item.code,
    capShortDesc(item.description || item.displayDescription, 92)
  ]);

  const indexLightPayload = {
    source: HSN_DATA_SOURCE_META,
    format: 'tuple-v2',
    count: lightItems.length,
    items: lightItems
  };
  const indexLightJson = JSON.stringify(indexLightPayload);
  const indexLightPath = path.join(hsnOutDir, 'index-light.json');
  fs.writeFileSync(indexLightPath, indexLightJson, 'utf8');

  // Helper to split very large chapters (> 900 items) into balanced 4-digit heading parts
  // so every rendered chapter HTML page stays well under 600 KB raw.
  const splitHeadingsIntoParts = (chCode, headings) => {
    const totalRows = headings.reduce((sum, h) => sum + h.items.length, 0);
    if (totalRows <= 900 || headings.length <= 1) {
      return [
        {
          part: 1,
          slug: `chapter-${chCode}`,
          fromHeading: headings[0]?.code || chCode,
          toHeading: headings[headings.length - 1]?.code || chCode,
          totalCodes: totalRows
        }
      ];
    }

    const partCount = totalRows > 1650 && headings.length >= 3 ? 2 : Math.ceil(totalRows / 900);
    const targetPerPart = Math.ceil(totalRows / partCount);
    const parts = [];
    let startIdx = 0;
    let runningRows = 0;

    for (let i = 0; i < headings.length; i++) {
      runningRows += headings[i].items.length;
      const remainingParts = partCount - parts.length - 1;
      const remainingHeadings = headings.length - i - 1;
      const shouldCut =
        remainingParts > 0 &&
        runningRows >= targetPerPart &&
        remainingHeadings >= remainingParts;

      if (shouldCut) {
        const partNum = parts.length + 1;
        parts.push({
          part: partNum,
          slug: partNum === 1 ? `chapter-${chCode}` : `chapter-${chCode}-part-${partNum}`,
          fromHeading: headings[startIdx].code,
          toHeading: headings[i].code,
          totalCodes: runningRows
        });
        startIdx = i + 1;
        runningRows = 0;
      }
    }

    if (startIdx < headings.length) {
      const partNum = parts.length + 1;
      parts.push({
        part: partNum,
        slug: partNum === 1 ? `chapter-${chCode}` : `chapter-${chCode}-part-${partNum}`,
        fromHeading: headings[startIdx].code,
        toHeading: headings[headings.length - 1].code,
        totalCodes: runningRows
      });
    }

    return parts;
  };

  // Group into per-chapter files public/data/hsn/ch-XX.json
  const byChapter = new Map();
  for (const item of hsnHierarchy) {
    const ch = item.code.slice(0, 2);
    if (!byChapter.has(ch)) byChapter.set(ch, []);
    byChapter.get(ch).push(item);
  }

  const chapterMetaList = [];
  let totalChapterBytesRaw = 0;
  let totalChapterBytesGzip = 0;

  for (const chCode of Array.from(byChapter.keys()).sort()) {
    const chItems = byChapter.get(chCode);
    const chapterEntry = chItems.find((x) => x.code === chCode);
    const chapterName = chapterEntry?.description || `Chapter ${chCode}`;
    const rawName = chapterEntry?.rawDescription || '';

    const headingMap = new Map();
    for (const item of chItems) {
      if (item.code.length === 2) continue;
      const h4 = item.code.slice(0, 4);
      if (!headingMap.has(h4)) {
        const headingRow = chItems.find((x) => x.code === h4);
        headingMap.set(h4, {
          code: h4,
          description: headingRow?.description || `Heading ${h4}`,
          items: []
        });
      }
      headingMap.get(h4).items.push({
        code: item.code,
        description: item.description,
        displayDescription: item.displayDescription,
        rawDescription: item.rawDescription,
        path: item.path
      });
    }

    const headingsList = Array.from(headingMap.values());
    const parts = splitHeadingsIntoParts(chCode, headingsList);

    const chPayload = {
      source: HSN_DATA_SOURCE_META,
      chapter: chCode,
      name: chapterName,
      rawName,
      totalCodes: chItems.length,
      parts,
      headings: headingsList
    };
    const chJson = JSON.stringify(chPayload);
    const chPath = path.join(hsnOutDir, `ch-${chCode}.json`);
    fs.writeFileSync(chPath, chJson, 'utf8');

    const rawBytes = Buffer.byteLength(chJson, 'utf8');
    const gzipBytes = zlib.gzipSync(chJson).length;
    totalChapterBytesRaw += rawBytes;
    totalChapterBytesGzip += gzipBytes;

    chapterMetaList.push({
      code: chCode,
      name: chapterName,
      totalCodes: chItems.length,
      parts
    });
  }

  // Write public/data/sac.json
  const sacPayload = {
    source: HSN_DATA_SOURCE_META,
    count: sacRecords.length,
    items: sacRecords.map((r) => ({
      c: r.code,
      d: r.description,
      ...(r.rawDescription.toLowerCase() !== r.description.toLowerCase() ? { r: r.rawDescription } : {}),
      ...(r.code.length > 4 ? { g: r.group } : {})
    }))
  };
  const sacJson = JSON.stringify(sacPayload);
  fs.writeFileSync(sacOutPath, sacJson, 'utf8');

  // Write tiny client/src/utils/hsnChaptersMeta.js (~7 KB)
  const metaModuleContent = `// Auto-generated by client/scripts/build-hsn-data.mjs — do not edit manually.
export const HSN_DATA_SOURCE = ${JSON.stringify(HSN_DATA_SOURCE_META)};
export const HSN_TOTAL_COUNT = ${lightItems.length};
export const SAC_TOTAL_COUNT = ${sacRecords.length};
export const HSN_CHAPTERS_META = ${JSON.stringify(chapterMetaList, null, 2)};
`;
  fs.writeFileSync(metaOutPath, metaModuleContent, 'utf8');

  const indexRaw = Buffer.byteLength(indexLightJson, 'utf8');
  const indexGzip = zlib.gzipSync(indexLightJson).length;
  const sacRaw = Buffer.byteLength(sacJson, 'utf8');
  const sacGzip = zlib.gzipSync(sacJson).length;

  console.log('=== HSN/SAC Data Build Report ===');
  console.log('Source:', HSN_DATA_SOURCE_META);
  console.log(`Raw HSN rows read: ${rawHsnRows.length} | Unique normalized HSN entries: ${hsnHierarchy.length} (merged whitespace duplicates: ${mergedDuplicates})`);
  console.log(`Raw SAC rows read: ${rawSacRows.length} | Unique SAC entries: ${sacRecords.length}`);
  console.log(`Chapters generated: ${chapterMetaList.length} (ch-${chapterMetaList[0]?.code} .. ch-${chapterMetaList[chapterMetaList.length - 1]?.code})`);
  console.log('Padded 5/7-digit HSN codes:', JSON.stringify(paddedCodes));
  console.log('Unpadded odd HSN codes:', JSON.stringify(unpaddedOddCodes));
  console.log(`index-light.json -> raw: ${formatBytes(indexRaw)} | gzip: ${formatBytes(indexGzip)}`);
  console.log(`ch-*.json (${chapterMetaList.length} files total) -> raw: ${formatBytes(totalChapterBytesRaw)} | gzip: ${formatBytes(totalChapterBytesGzip)}`);
  console.log(`sac.json -> raw: ${formatBytes(sacRaw)} | gzip: ${formatBytes(sacGzip)}`);
}

run();
