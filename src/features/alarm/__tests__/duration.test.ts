import { createI18n } from '@/src/shared/i18n';
import { formatDuration } from '../duration';

const MIN = 60_000;
const tr = createI18n('tr', true);
const en = createI18n('en', true);

describe('formatDuration', () => {
  it.each([
    [7 * 60 + 20, '7 saat 20 dakika', '7 h 20 min'],
    [8 * 60, '8 saat', '8 h'],
    [45, '45 dakika', '45 min'],
    [1, '1 dakika', '1 min'],
    [24 * 60, '1 gün', '1 d'],
    [4 * 24 * 60 + 7 * 60 + 20, '4 gün 7 saat', '4 d 7 h'],
  ])('%i minutes', (minutes, trText, enText) => {
    expect(formatDuration(tr, minutes * MIN)).toBe(trText);
    expect(formatDuration(en, minutes * MIN)).toBe(enText);
  });

  it('rounds partial minutes up so "in 0 minutes" never appears', () => {
    expect(formatDuration(tr, 10_000)).toBe('1 dakika');
    expect(formatDuration(en, 59 * MIN + 1)).toBe('1 h');
  });
});
