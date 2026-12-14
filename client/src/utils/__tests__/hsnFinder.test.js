import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom/server';
import { describe, it, expect, vi } from 'vitest';
import worker from '../../../../worker.js';
import HsnChapterPage from '../../pages/HsnChapterPage.jsx';
import SacCodeListPage from '../../pages/SacCodeListPage.jsx';
import {
  HSN_DATA_SOURCE_META,
  cleanRawDescription,
  toReadableSentenceCase,
  isGenericOrShortDescription,
  normalizeAndPadHsnEntries,
  buildHsnHierarchy,
  buildSacRecords
} from '../hsnDataBuilder';
import {
  buildHsnLookupMap,
  getHsnBreadcrumbs,
  searchHsnItems,
  searchSacItems,
  buildHsnInvoicePrefillUrl,
  normalizeLightItem
} from '../hsnSearch';
import { HSN_POPULAR_ITEMS } from '../hsnPopularItems';
import { parseInvoicePrefillParams } from '../gstCalculatorTool';
import { HSN_CHAPTERS_META, HSN_TOTAL_COUNT, SAC_TOTAL_COUNT } from '../hsnChaptersMeta';

describe('hsnDataBuilder: padding and normalization', () => {
  it('pads 5- and 7-digit HSN codes ONLY when their padded parent exists', () => {
    const raw = [
      { code: '03', description: 'FISH AND CRUSTACEANS, MOLLUSCS' },
      { code: '0305', description: 'FISH, DRIED, SALTED OR IN BRINE' },
      { code: '30559', description: 'SMOKED FISH~OTHER' },
      { code: '030743', description: 'CUTTLE FISH AND SQUID' },
      { code: '3074330', description: 'OTHER SQUID' },
      { code: '99999', description: 'ORPHAN FIVE DIGIT CODE' },
      { code: '9999999', description: 'ORPHAN SEVEN DIGIT CODE' },
      { code: '8544', description: 'INSULATED WIRE CABLE' },
      { code: '2307 00', description: 'WINE LEES' }
    ];

    const result = normalizeAndPadHsnEntries(raw);
    const byCode = new Map(result.entries.map((e) => [e.code, e]));

    expect(byCode.has('030559')).toBe(true);
    expect(byCode.has('03074330')).toBe(true);
    expect(byCode.has('99999')).toBe(true);
    expect(byCode.has('9999999')).toBe(true);
    expect(byCode.has('8544')).toBe(true);
    expect(byCode.has('230700')).toBe(true);

    expect(result.paddedCodes).toEqual([
      { original: '30559', padded: '030559', parent: '0305' },
      { original: '3074330', padded: '03074330', parent: '030743' }
    ]);
    expect(result.unpaddedOddCodes.map((u) => u.code)).toEqual(['99999', '9999999']);
  });

  it('never pads 2, 4, 6, or 8 digit HSN codes', () => {
    const raw = [
      { code: '10', description: 'CEREALS' },
      { code: '1006', description: 'RICE' },
      { code: '100610', description: 'RICE IN HUSK' },
      { code: '10061010', description: 'OF SEED QUALITY' }
    ];
    const result = normalizeAndPadHsnEntries(raw);
    expect(result.paddedCodes).toEqual([]);
    expect(result.entries.map((e) => e.code)).toEqual(['10', '1006', '100610', '10061010']);
  });
});

describe('hsnDataBuilder: readable case, hierarchy & "Other" disambiguation', () => {
  it('converts ALL CAPS to sentence case while preserving acronyms and raw text cleanup', () => {
    expect(cleanRawDescription('MULES_x000D_  AND   HINNIES')).toBe('MULES AND HINNIES');
    expect(toReadableSentenceCase('PVC INSULATED USB CABLE WITH LED INDICATOR')).toBe(
      'PVC insulated USB cable with LED indicator'
    );
    expect(isGenericOrShortDescription('Other')).toBe(true);
    expect(isGenericOrShortDescription('Insulated wire and optical fibre cables')).toBe(false);
  });

  it('builds parent path and prefixes contextual parent for "Other" without duplicate segments', () => {
    const { entries } = normalizeAndPadHsnEntries([
      { code: '85', description: 'ELECTRICAL MACHINERY AND EQUIPMENT' },
      { code: '8544', description: 'INSULATED WIRE, CABLE AND OPTICAL FIBRE CABLES' },
      { code: '854411', description: 'OF COPPER' },
      { code: '85441110', description: 'WINDING WIRE' },
      { code: '85441190', description: 'OTHER' },
      { code: '85171300', description: 'SMARTPHONES~SMARTPHONES' }
    ]);

    const nodes = buildHsnHierarchy(entries);
    const byCode = new Map(nodes.map((n) => [n.code, n]));

    const copperOther = byCode.get('85441190');
    expect(copperOther.path).toEqual(['85', '8544', '854411']);
    expect(copperOther.displayDescription).toContain('Of copper');
    expect(copperOther.displayDescription).toContain('Other');
    expect(copperOther.displayDescription).toContain('›');

    const smartphone = byCode.get('85171300');
    expect(smartphone.description).not.toContain('Smartphones › Smartphones');
  });

  it('formats SAC records cleanly', () => {
    const sac = buildSacRecords([
      { code: 99, description: 'All Services' },
      { code: 9954, description: 'Construction services' },
      { code: 995411, description: 'Construction services of single dwelling buildings' }
    ]);
    expect(sac).toHaveLength(3);
    expect(sac[0].code).toBe('99');
    expect(sac[1].code).toBe('9954');
    expect(sac[2].code).toBe('995411');
    expect(sac[2].group).toBe('9954');
  });
});

describe('hsnSearch: code prefix, keyword ranking & invoice prefill', () => {
  const sampleHsn = [
    { c: '85', d: 'Electrical machinery and equipment', n: 'Electrical machinery and equipment', r: 'ELECTRICAL MACHINERY' },
    { c: '8544', d: 'Insulated wire, cable and other insulated electric conductors', n: 'Insulated wire, cable and other insulated electric conductors', r: 'INSULATED WIRE, CABLE' },
    { c: '854411', d: 'Insulated wire, cable › Of copper', n: 'Of copper', r: 'OF COPPER' },
    { c: '85441190', d: 'Of copper › Other', n: 'Other', r: 'OTHER' },
    { c: '10', d: 'Cereals', n: 'Cereals', r: 'CEREALS' },
    { c: '1006', d: 'Cereals › Rice', n: 'Rice', r: 'RICE' },
    { c: '85171219', d: 'Mobile phone, push button type', n: 'Mobile phone, push button type', r: 'MOBILE PHONE, PUSH BUTTON TYPE' },
    { c: '85171211', d: 'Mobils phone, other than push button type', n: 'Mobils phone, other than push button type', r: 'MOBILS PHONE, OTHER THAN PUSH BUTTON TYPE' }
  ];

  it('returns exact and prefix matches sorted by specificity', () => {
    const map = buildHsnLookupMap(sampleHsn);
    const hits = searchHsnItems('8544', sampleHsn, { lookupMap: map });
    expect(hits.map((h) => h.code)).toEqual(['8544', '854411', '85441190']);
    expect(hits[2].breadcrumbs.map((b) => b.code)).toEqual(['85', '8544', '854411']);
    expect(getHsnBreadcrumbs('85441190', map)).toHaveLength(3);
  });

  it('finds multi-word and synonym matches (cable, rice, mobile phone)', () => {
    const map = buildHsnLookupMap(sampleHsn);
    expect(searchHsnItems('cable', sampleHsn, { lookupMap: map })[0].code).toBe('8544');
    expect(searchHsnItems('rice', sampleHsn, { lookupMap: map })[0].code).toBe('1006');

    const mobileHits = searchHsnItems('mobile phone', sampleHsn, { lookupMap: map });
    expect(mobileHits[0].code).toBe('85171219');
    expect(mobileHits.some((m) => m.code === '85171211')).toBe(true);
  });

  it('searches SAC services properly', () => {
    const sacSample = [
      { c: '99', d: 'All Services', r: 'All Services', g: '99' },
      { c: '9954', d: 'Construction services', r: 'Construction services', g: '9954' },
      { c: '998314', d: 'Information technology (IT) design and development services', r: 'Information technology (IT) design and development services', g: '9983' }
    ];
    expect(searchSacItems('9954', sacSample).map((s) => s.code)).toEqual(['9954']);
    expect(searchSacItems('software', [{ c: '998314', d: 'IT design and software development', r: 'IT design and software development', g: '9983' }])[0].code).toBe('998314');
  });

  it('builds and parses /invoices/new HSN prefill URLs without breaking calculator prefills', () => {
    const url = buildHsnInvoicePrefillUrl('8544 11');
    expect(url).toBe('/invoices/new?prefill=hsn&hsn=854411');

    const parsed = parseInvoicePrefillParams('?prefill=hsn&hsn=854411');
    expect(parsed).toEqual({
      hsnCode: '854411',
      rate: 0,
      gstRate: 18,
      isCustomGst: false,
      quantity: 1,
      supplyType: 'intra'
    });

    // Reject invalid non-HSN value
    expect(parseInvoicePrefillParams('?prefill=hsn&hsn=invalid')).toBeNull();

    // Ensure calculator prefill contract remains untouched
    expect(parseInvoicePrefillParams('?prefill=calc&rate=1000&gst=18&supply=inter')).toEqual({
      rate: 1000,
      gstRate: 18,
      isCustomGst: false,
      quantity: 1,
      supplyType: 'inter'
    });
  });

  it('exports complete chapter metadata, split parts, and official source attribution', () => {
    expect(HSN_CHAPTERS_META).toHaveLength(98);
    expect(HSN_TOTAL_COUNT).toBe(21928);
    expect(SAC_TOTAL_COUNT).toBe(681);
    expect(HSN_DATA_SOURCE_META).toBe(
      'Source: GST Portal HSN Directory (services.gst.gov.in), downloaded 11-12-2026'
    );

    const ch84 = HSN_CHAPTERS_META.find((c) => c.code === '84');
    const ch85 = HSN_CHAPTERS_META.find((c) => c.code === '85');
    const ch29 = HSN_CHAPTERS_META.find((c) => c.code === '29');
    expect(ch84?.parts?.length).toBeGreaterThan(1);
    expect(ch85?.parts?.length).toBeGreaterThan(1);
    expect(ch29?.parts?.length).toBeGreaterThan(1);
  });
});

describe('hsnPopularItems & compact index-light.json validation against real data', () => {
  const indexPath = path.resolve(__dirname, '../../../public/data/hsn/index-light.json');
  const rawBuffer = fs.readFileSync(indexPath);
  const parsedIndex = JSON.parse(rawBuffer.toString('utf8'));
  const normalizedItems = parsedIndex.items.map(normalizeLightItem);
  const lookupMap = buildHsnLookupMap(normalizedItems);

  it('keeps public/data/hsn/index-light.json compact (< 1.2 MB raw) and tuple-normalized', () => {
    expect(rawBuffer.length).toBeLessThan(1200000);
    expect(parsedIndex.format).toBe('tuple-v2');
    expect(normalizedItems).toHaveLength(21928);

    // Rebuilds breadcrumbs + runtime "Other" context from parent codes
    const copperOther = searchHsnItems('85441190', normalizedItems, { limit: 1, lookupMap })[0];
    expect(copperOther.breadcrumbs.map((b) => b.code)).toEqual(['85', '8544', '854411']);
    expect(copperOther.description).toContain('Of copper');
    expect(copperOther.description).toContain('Other');
  });

  it('verifies EVERY HSN code in HSN_POPULAR_ITEMS exists in generated data', () => {
    const missing = [];
    for (const group of HSN_POPULAR_ITEMS) {
      for (const code of group.codes) {
        if (!lookupMap.has(code)) {
          missing.push({ group: group.id, code });
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('returns curated Popular items FIRST for common Hinglish/English shop queries', () => {
    const checks = [
      { query: 'mobile', expectedTop: '85171300' },
      { query: 'keypad phone', expectedTop: '85171300' },
      { query: 'mobile phone', expectedTop: '85171300' },
      { query: 'laptop', expectedTop: '847130' },
      { query: 'chawal', expectedTop: '1006' },
      { query: 'rice', expectedTop: '1006' },
      { query: 'sabun', expectedTop: '3401' },
      { query: 'cable', expectedTop: '8544' },
      { query: 'fan', expectedTop: '841451' },
      { query: 'atta', expectedTop: '1101' }
    ];

    for (const { query, expectedTop } of checks) {
      const hits = searchHsnItems(query, normalizedItems, { limit: 3, lookupMap });
      expect(hits.length).toBeGreaterThan(0);
      expect(hits[0].code).toBe(expectedTop);
      expect(hits[0].isPopular).toBe(true);
    }

    // Mobile popular codes are strictly 85171300 & 85171400 (NOT 85171211/85171219)
    const mobileHits = searchHsnItems('mobile', normalizedItems, { limit: 10, lookupMap });
    expect(mobileHits.slice(0, 2).map((m) => m.code)).toEqual(['85171300', '85171400']);
    const legacyButtonPhone = mobileHits.find((m) => m.code === '85171219');
    if (legacyButtonPhone) expect(legacyButtonPhone.isPopular).toBe(false);

    // "atta" must NOT match weak partial words like "attached" or "Attars"
    const attaHits = searchHsnItems('atta', normalizedItems, { limit: 10, lookupMap });
    expect(attaHits.map((a) => a.code)).toEqual(['1101']);

    // Whole-word "fan" heading 8414 should rank ahead of "Air conditioning... motor driven fan" (8415)
    const fanHits = searchHsnItems('fan', normalizedItems, { limit: 5, lookupMap });
    const idx8414 = fanHits.findIndex((h) => h.code === '8414');
    const idx8415 = fanHits.findIndex((h) => h.code === '8415');
    expect(idx8414).toBeGreaterThan(-1);
    if (idx8415 !== -1) {
      expect(idx8414).toBeLessThan(idx8415);
    }
  });
});

describe('Cloudflare Worker SEO handling for HSN Finder, SAC List, and Chapter pages', () => {
  const sampleHtml =
    '<!doctype html><html><head><meta name="robots" content="index, follow, max-image-preview:large" /></head><body></body></html>';

  it('keeps /hsn-code-finder, /sac-code-list, /hsn-code/chapter-85 and /hsn-code/chapter-85-part-2 indexable', async () => {
    for (const pathname of ['/hsn-code-finder', '/sac-code-list', '/hsn-code/chapter-85', '/hsn-code/chapter-85-part-2']) {
      const env = {
        ASSETS: {
          fetch: vi.fn().mockResolvedValue(
            new Response(sampleHtml, { status: 200, headers: { 'Content-Type': 'text/html' } })
          )
        }
      };
      const res = await worker.fetch(new Request(`https://gstbillo.com${pathname}`), env);
      expect(res.status).toBe(200);
      expect(res.headers.get('X-Robots-Tag')).toBeNull();
      const body = await res.text();
      expect(body).toContain('index, follow');
    }
  });

  it('normalizes trailing slash with 301 and leaves static /data/*.json untouched', async () => {
    const slashRes = await worker.fetch(
      new Request('https://gstbillo.com/hsn-code/chapter-85/'),
      { ASSETS: { fetch: vi.fn() } }
    );
    expect(slashRes.status).toBe(301);
    expect(slashRes.headers.get('location')).toBe('https://gstbillo.com/hsn-code/chapter-85');

    const jsonEnv = {
      ASSETS: {
        fetch: vi.fn().mockResolvedValue(
          new Response('{"items":[]}', { status: 200, headers: { 'Content-Type': 'application/json' } })
        )
      }
    };
    const jsonRes = await worker.fetch(new Request('https://gstbillo.com/data/hsn/index-light.json'), jsonEnv);
    expect(jsonRes.status).toBe(200);
  });
});

describe('HSN Chapter & SAC List crawl-safe Bill Banao buttons', () => {
  it('renders per-heading and per-row Bill Banao actions as buttons (never href="/invoices/new?prefill=...")', () => {
    const chapterHtml = renderToString(
      React.createElement(
        StaticRouter,
        { location: '/hsn-code/chapter-01' },
        React.createElement(HsnChapterPage, {
          chapterCode: '01',
          initialChapterData: {
            chapter: '01',
            name: 'Live animals',
            headings: [
              {
                code: '0101',
                description: 'Live horses, asses, mules and hinnies',
                items: [{ code: '01012100', description: 'Pure-bred breeding animals' }]
              }
            ]
          }
        })
      )
    );

    expect(chapterHtml).toContain('href="/invoices/new"');
    expect(chapterHtml).not.toMatch(/\shref="\/invoices\/new\?/);
    expect(chapterHtml).toContain('data-nav-to="/invoices/new?prefill=hsn&amp;hsn=0101"');
    expect(chapterHtml).toContain('data-nav-to="/invoices/new?prefill=hsn&amp;hsn=01012100"');

    const sacHtml = renderToString(
      React.createElement(
        StaticRouter,
        { location: '/sac-code-list' },
        React.createElement(SacCodeListPage, {
          initialSacData: {
            items: [
              { c: '9954', d: 'Construction services' },
              { c: '995411', d: 'Construction services of residential buildings' }
            ]
          }
        })
      )
    );

    expect(sacHtml).toContain('href="/invoices/new"');
    expect(sacHtml).not.toMatch(/\shref="\/invoices\/new\?/);
    expect(sacHtml).toContain('data-nav-to="/invoices/new?prefill=hsn&amp;hsn=995411"');
  });
});
