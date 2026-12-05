import { en } from '../en';
import { tr } from '../tr';

/** Placeholders that exist only in Turkish, because of grammar (contracts/sentences.md). */
const TR_ONLY = new Set(['timeSuffix']);

function names(template: string, pattern: RegExp): string[] {
  return Array.from(template.matchAll(pattern), (m) => m[1]).sort();
}

const placeholders = (s: string) => names(s, /\{(\w+)\}/g).filter((n) => !TR_ONLY.has(n));
const slots = (s: string) => names(s, /\[\[(\w+)\]\]/g);

describe('i18n catalogs', () => {
  it('define the same keys', () => {
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
  });

  it.each(Object.keys(en) as (keyof typeof en)[])(
    '%s uses the same placeholders and slots',
    (key) => {
      expect(placeholders(tr[key])).toEqual(placeholders(en[key]));
      expect(slots(tr[key])).toEqual(slots(en[key]));
    },
  );

  it('has no empty strings', () => {
    for (const catalog of [en, tr]) {
      for (const value of Object.values(catalog)) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
