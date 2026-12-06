/**
 * Math mission problems (003 FR-010, research R5). Every answer is a whole positive number.
 * - easy:   two-digit ± two-digit (47 + 28, 83 − 19)
 * - medium: two-digit × one-digit + number (14 × 7 + 12)
 * - hard:   two-digit × two-digit (37 × 24)
 */
import type { MathDifficulty } from '@/modules/alarm-core';

export type Difficulty = MathDifficulty;

export interface Question {
  /** Display text; uses the real minus and multiplication signs. */
  text: string;
  answer: number;
}

/** Returns [0, 1); injectable so tests can cover the edges. */
export type Random = () => number;

function int(random: Random, min: number, max: number): number {
  return Math.floor(random() * (max - min + 1)) + min;
}

function easy(random: Random): Question {
  const a = int(random, 10, 99);
  const b = int(random, 10, 99);
  if (random() < 0.5) {
    return { text: `${a} + ${b}`, answer: a + b };
  }
  // Keep the answer positive and both operands two-digit: bigger first, never equal.
  let big = Math.max(a, b);
  let small = Math.min(a, b);
  if (big === small) {
    if (small === 10) big = 11;
    else small -= 1;
  }
  return { text: `${big} − ${small}`, answer: big - small };
}

function medium(random: Random): Question {
  const a = int(random, 10, 99);
  const b = int(random, 2, 9);
  const c = int(random, 1, 99);
  return { text: `${a} × ${b} + ${c}`, answer: a * b + c };
}

function hard(random: Random): Question {
  const a = int(random, 11, 99);
  const b = int(random, 11, 99);
  return { text: `${a} × ${b}`, answer: a * b };
}

export function generateQuestion(difficulty: Difficulty, random: Random = Math.random): Question {
  switch (difficulty) {
    case 'easy':
      return easy(random);
    case 'medium':
      return medium(random);
    case 'hard':
      return hard(random);
  }
}

/** A new problem that differs from [previous], so a wrong answer always changes the screen. */
export function nextQuestion(
  difficulty: Difficulty,
  previous: Question | null,
  random: Random = Math.random,
): Question {
  for (let i = 0; i < 10; i++) {
    const q = generateQuestion(difficulty, random);
    if (q.text !== previous?.text) return q;
  }
  return generateQuestion(difficulty, random);
}
