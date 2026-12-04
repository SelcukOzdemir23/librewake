import { createI18n, detectLocale, formatClock } from '..';

describe('detectLocale (FR-027)', () => {
  it.each([
    ['tr', 'tr'],
    ['TR', 'tr'],
    ['en', 'en'],
    ['de', 'en'],
    [null, 'en'],
    [undefined, 'en'],
  ])('%s → %s', (code, expected) => {
    expect(detectLocale(code)).toBe(expected);
  });
});

describe('time formatting (FR-029)', () => {
  it('24-hour clock pads hours in both languages', () => {
    expect(formatClock('tr', 7, 5, true)).toBe('07:05');
    expect(formatClock('en', 19, 0, true)).toBe('19:00');
  });

  it('12-hour clock uses the locale period names', () => {
    expect(formatClock('en', 0, 30, false)).toBe('12:30 AM');
    expect(formatClock('en', 13, 0, false)).toBe('1:00 PM');
    expect(formatClock('tr', 7, 0, false)).toBe('7:00 ÖÖ');
    expect(formatClock('tr', 12, 15, false)).toBe('12:15 ÖS');
  });

  it('Turkish sentences get the suffix that matches the clock format', () => {
    const tr24 = createI18n('tr', true);
    const tr12 = createI18n('tr', false);
    // 19:00 reads "on dokuz" (24 h) but "yedi" (12 h).
    expect(tr24.timeParams(19, 0).timeSuffix).toBe("'da");
    expect(tr12.timeParams(19, 0).timeSuffix).toBe("'de");
    expect(createI18n('en', true).timeParams(19, 0).timeSuffix).toBe('');
  });

  it('a full Turkish sentence reads naturally', () => {
    const tr = createI18n('tr', true);
    const text = tr
      .sentence('home.next.tomorrow', { ...tr.timeParams(7, 0), duration: '7 saat 20 dakika' })
      .map((s) => (s.kind === 'text' ? s.text : '07:00'))
      .join('');
    expect(text).toBe("Sonraki alarm yarın 07:00'de. 7 saat 20 dakika sonra çalacak.");
  });
});
