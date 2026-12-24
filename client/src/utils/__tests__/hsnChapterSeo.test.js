import { describe, it, expect } from 'vitest';
import { formatChapterSeoTitle, formatChapterSeoDescription, shortenChapterName } from '../../pages/HsnChapterPage';
import { HSN_CHAPTERS_META } from '../hsnChaptersMeta';

describe('HSN chapter SEO titles', () => {
  it('keeps every chapter title within 65 characters without cutting a word', () => {
    for (const ch of HSN_CHAPTERS_META) {
      const title = formatChapterSeoTitle(ch.code, ch.name);
      expect(title.length).toBeLessThanOrEqual(65);
      expect(title).not.toContain('…');
      expect(title.startsWith(`HSN Code Chapter ${ch.code}: `)).toBe(true);
    }
  });

  it('prefers the first clause of long chapter names', () => {
    expect(
      formatChapterSeoTitle('92', 'Musical instruments; parts and accessories of such articles')
    ).toBe('HSN Code Chapter 92: Musical instruments — Full List');
  });

  it('shortens names at a word boundary', () => {
    expect(shortenChapterName('Works of art collectors pieces and antiques', 20)).toBe('Works of art');
  });

  it('does not cut chapter names mid-word in descriptions', () => {
    const desc = formatChapterSeoDescription('92', 'Musical instruments; parts and accessories of such articles', '', 120);
    expect(desc).toContain('(Musical instruments)');
  });
});
