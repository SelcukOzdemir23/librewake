import { generateQuestion, generateQuestions } from '../questions';

describe('Math Questions Generator', () => {
  describe('generateQuestion', () => {
    it('should generate a positive integer answer for easy difficulty', () => {
      const q = generateQuestion('easy');
      expect(q.answer).toBeGreaterThan(0);
      expect(Number.isInteger(q.answer)).toBe(true);
      expect(['+', '-', '×']).toContain(q.op);
    });

    it('should generate a positive integer answer for medium difficulty', () => {
      const q = generateQuestion('medium');
      expect(q.answer).toBeGreaterThan(0);
      expect(Number.isInteger(q.answer)).toBe(true);
    });

    it('should generate a positive integer answer for hard difficulty', () => {
      const q = generateQuestion('hard');
      expect(q.answer).toBeGreaterThan(0);
      expect(Number.isInteger(q.answer)).toBe(true);
    });

    it('should have valid text representation', () => {
      const q = generateQuestion('easy');
      expect(q.text).toBeTruthy();
      expect(q.text).toContain(' ');
    });

    it('should produce different questions on multiple calls', () => {
      const q1 = generateQuestion('easy');
      const q2 = generateQuestion('easy');
      // At least one of text or answer should be different
      expect(q1.answer === q2.answer && q1.text === q2.text).toBe(false);
    });

    it('should generate correct answer (easy: addition)', () => {
      // Force specific values by calling multiple times and checking
      for (let i = 0; i < 50; i++) {
        const q = generateQuestion('easy');
        if (q.op === '+') {
          expect(q.answer).toBe(q.a + q.b);
          return;
        }
      }
    });

    it('should generate correct answer (easy: subtraction)', () => {
      for (let i = 0; i < 50; i++) {
        const q = generateQuestion('easy');
        if (q.op === '-') {
          expect(q.answer).toBe(Math.abs(q.a - q.b));
          return;
        }
      }
    });

    it('should generate correct answer (medium: multiplication)', () => {
      for (let i = 0; i < 50; i++) {
        const q = generateQuestion('medium');
        if (q.op === '×') {
          expect(q.answer).toBe(q.a * q.b);
          return;
        }
      }
    });

    it('should not exceed reasonable number range', () => {
      for (let i = 0; i < 30; i++) {
        const q = generateQuestion('hard');
        expect(q.answer).toBeLessThan(20000);
        expect(q.answer).toBeGreaterThan(0);
      }
    });
  });

  describe('generateQuestions', () => {
    it('should generate specified number of questions', () => {
      const questions = generateQuestions('medium', 3);
      expect(questions).toHaveLength(3);
    });

    it('should generate 5 questions with valid answers', () => {
      const questions = generateQuestions('easy', 5);
      questions.forEach((q) => {
        expect(q.answer).toBeGreaterThan(0);
        expect(Number.isInteger(q.answer)).toBe(true);
      });
    });
  });
});
