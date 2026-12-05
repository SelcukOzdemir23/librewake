import { generateQuestion, nextQuestion, type Difficulty, type Question } from '../questions';

/** Parses the display text back into numbers, so the property test checks the real output. */
function evaluate(q: Question): number {
  const easy = /^(\d+) ([+−]) (\d+)$/.exec(q.text);
  if (easy) {
    const [a, b] = [Number(easy[1]), Number(easy[3])];
    return easy[2] === '+' ? a + b : a - b;
  }
  const medium = /^(\d+) × (\d+) \+ (\d+)$/.exec(q.text);
  if (medium) return Number(medium[1]) * Number(medium[2]) + Number(medium[3]);
  const hard = /^(\d+) × (\d+)$/.exec(q.text);
  if (hard) return Number(hard[1]) * Number(hard[2]);
  throw new Error(`unexpected text ${q.text}`);
}

const RANGES: Record<Difficulty, RegExp> = {
  easy: /^[1-9]\d [+−] [1-9]\d$/,
  medium: /^[1-9]\d × [2-9] \+ [1-9]\d?$/,
  hard: /^[1-9]\d × [1-9]\d$/,
};

describe('math problems (FR-010, SC-003)', () => {
  it.each<Difficulty>(['easy', 'medium', 'hard'])(
    '%s: 10,000 problems, all whole, positive, in range and correct',
    (difficulty) => {
      for (let i = 0; i < 10_000; i++) {
        const q = generateQuestion(difficulty);
        expect(Number.isInteger(q.answer)).toBe(true);
        expect(q.answer).toBeGreaterThan(0);
        expect(evaluate(q)).toBe(q.answer);
        expect(q.text).toMatch(RANGES[difficulty]);
      }
    },
  );

  it('hard is two-digit × two-digit, both at least 11', () => {
    for (let i = 0; i < 2_000; i++) {
      const [a, b] = generateQuestion('hard').text.split(' × ').map(Number);
      expect(a).toBeGreaterThanOrEqual(11);
      expect(b).toBeGreaterThanOrEqual(11);
      expect(a).toBeLessThanOrEqual(99);
      expect(b).toBeLessThanOrEqual(99);
    }
  });

  it('easy subtraction with equal operands still has a positive answer', () => {
    // a = b = 10, then pick subtraction.
    const values = [0, 0, 0.9];
    const q = generateQuestion('easy', () => values.shift() ?? 0);
    expect(q.text).toBe('11 − 10');
    expect(q.answer).toBe(1);
  });

  it('edges of the random range stay inside each level', () => {
    expect(generateQuestion('medium', () => 0).text).toBe('10 × 2 + 1');
    expect(generateQuestion('medium', () => 0.9999).text).toBe('99 × 9 + 99');
    expect(generateQuestion('hard', () => 0).text).toBe('11 × 11');
  });

  it('the next problem differs from the previous one', () => {
    const first = generateQuestion('hard');
    for (let i = 0; i < 200; i++) {
      expect(nextQuestion('hard', first).text).not.toBe(first.text);
    }
  });
});
