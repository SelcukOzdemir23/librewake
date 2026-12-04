import { trTimeSuffix } from '../trSuffix';

// Suffix of the word spoken last, written out by hand (contracts/sentences.md).
const UNIT_SUFFIX: Record<number, string> = {
  0: "'da", // sıfır
  1: "'de", // bir
  2: "'de", // iki
  3: "'te", // üç
  4: "'te", // dört
  5: "'te", // beş
  6: "'da", // altı
  7: "'de", // yedi
  8: "'de", // sekiz
  9: "'da", // dokuz
};
const TENS_SUFFIX: Record<number, string> = {
  10: "'da", // on
  20: "'de", // yirmi
  30: "'da", // otuz
  40: "'ta", // kırk
  50: "'de", // elli
};

function expectedForNumber(n: number): string {
  if (n === 0) return UNIT_SUFFIX[0];
  return n % 10 === 0 ? TENS_SUFFIX[n] : UNIT_SUFFIX[n % 10];
}

describe('trTimeSuffix', () => {
  it.each([
    [7, 0, true, "'de"], // yedide
    [9, 0, true, "'da"], // dokuzda
    [6, 0, true, "'da"], // altıda
    [7, 30, true, "'da"], // yedi otuzda
    [8, 40, true, "'ta"], // sekiz kırkta
    [6, 15, true, "'te"], // altı on beşte
    [0, 0, true, "'da"], // sıfırda
    [0, 0, false, "'de"], // 12:00 → on ikide
    [19, 0, true, "'da"], // on dokuzda
    [19, 0, false, "'de"], // 7:00 → yedide
    [20, 0, true, "'de"], // yirmide
    [10, 0, true, "'da"], // onda
    [23, 0, true, "'te"], // yirmi üçte
  ])('%i:%i (24h=%s) → %s', (hour, minute, uses24h, suffix) => {
    expect(trTimeSuffix(hour, minute, uses24h)).toBe(suffix);
  });

  it('covers every minute of every hour in both clock formats', () => {
    for (let hour = 0; hour < 24; hour++) {
      for (let minute = 0; minute < 60; minute++) {
        const h24 = hour;
        const h12 = hour % 12 === 0 ? 12 : hour % 12;
        expect(trTimeSuffix(hour, minute, true)).toBe(
          minute === 0 ? expectedForNumber(h24) : expectedForNumber(minute),
        );
        expect(trTimeSuffix(hour, minute, false)).toBe(
          minute === 0 ? expectedForNumber(h12) : expectedForNumber(minute),
        );
      }
    }
  });
});
