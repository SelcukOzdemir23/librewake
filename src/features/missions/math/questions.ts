/**
 * Matematik Mission — Soru Üretici
 *
 * 3 zorluk seviyesi: easy, medium, hard
 * Her seviye için farklı işlem türleri ve sayı aralıkları.
 * Doğru cevap her zaman pozitif tam sayı olacak şekilde garanti edilir.
 */

import type { Difficulty } from '@/src/features/missions/engine';

export interface Question {
  a: number;
  b: number;
  op: '+' | '-' | '×';
  answer: number;
  text: string;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Kolay: 2 basamaklı ± (sonuç pozitif garantili) */
function generateEasy(): Question {
  const a = randInt(10, 99);
  const b = randInt(1, 50);
  const op: '+' | '-' = Math.random() > 0.5 ? '+' : '-';

  let answer: number;
  if (op === '+') {
    answer = a + b;
  } else {
    // a > b olacak şekilde swap
    const bigger = Math.max(a, b);
    const smaller = Math.min(a, b);
    answer = bigger - smaller;
    return { a: bigger, b: smaller, op, answer, text: `${bigger} - ${smaller}` };
  }

  return { a, b, op, answer, text: `${a} ${op} ${b}` };
}

/** Orta: 3 basamaklı ± veya 2 basamaklı × */
function generateMedium(): Question {
  const type = Math.random();
  if (type < 0.4) {
    // Çarpma (2 basamak × 1 basamak)
    const a = randInt(10, 99);
    const b = randInt(2, 9);
    const answer = a * b;
    return { a, b, op: '×', answer, text: `${a} × ${b}` };
  } else {
    // 3 basamaklı ±
    const a = randInt(100, 999);
    const b = randInt(1, 100);
    const op: '+' | '-' = Math.random() > 0.5 ? '+' : '-';

    let answer: number;
    if (op === '+') {
      answer = a + b;
    } else {
      answer = a - b;
      // Negatif olma ihtimaline karşı swap
      if (answer < 0) {
        answer = b - a;
        return { a: b, b: a, op, answer, text: `${b} - ${a}` };
      }
    }
    return { a, b, op, answer, text: `${a} ${op} ${b}` };
  }
}

/** Zor: Karışık işlemler, daha büyük sayılar */
function generateHard(): Question {
  const type = Math.random();
  if (type < 0.4) {
    // 2 basamak × 2 basamak (sonuç max 99×99=9801)
    const a = randInt(11, 99);
    const b = randInt(11, 99);
    const answer = a * b;
    return { a, b, op: '×', answer, text: `${a} × ${b}` };
  } else if (type < 0.7) {
    // 4 basamak ± 3 basamak
    const a = randInt(1000, 5000);
    const b = randInt(100, 999);
    const op: '+' | '-' = Math.random() > 0.5 ? '+' : '-';
    let answer: number;
    if (op === '+') {
      answer = a + b;
    } else {
      answer = a - b;
      if (answer < 0) {
        answer = b - a;
        return { a: b, b: a, op, answer, text: `${b} - ${a}` };
      }
    }
    return { a, b, op, answer, text: `${a} ${op} ${b}` };
  } else {
    // Karışık: çarpma sonra toplama/çıkarma (tek işlem)
    const a = randInt(10, 99);
    const b = randInt(2, 9);
    const mulResult = a * b;
    // c her zaman mulResult'tan küçük olsun (answer=0 olmasın)
    const c = randInt(1, Math.max(1, mulResult - 1));
    const op2: '+' | '-' = Math.random() > 0.5 ? '+' : '-';

    let answer: number;
    let text: string;
    if (op2 === '+') {
      answer = mulResult + c;
      text = `${a} × ${b} + ${c}`;
    } else {
      answer = mulResult - c;
      text = `${a} × ${b} - ${c}`;
    }
    return { a, b, op: '×', answer, text };
  }
}

/** Belirtilen zorlukta bir soru üretir. */
export function generateQuestion(difficulty: Difficulty): Question {
  switch (difficulty) {
    case 'easy':
      return generateEasy();
    case 'medium':
      return generateMedium();
    case 'hard':
      return generateHard();
  }
}

/** Belirtilen zorlukta N adet soru üretir. */
export function generateQuestions(difficulty: Difficulty, count: number): Question[] {
  return Array.from({ length: count }, () => generateQuestion(difficulty));
}
