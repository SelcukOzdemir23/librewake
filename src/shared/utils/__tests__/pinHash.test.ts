import { isValidPin, hashPin, verifyPin } from '../pinHash';

describe('PIN Hash Utilities', () => {
  describe('isValidPin', () => {
    it('should accept 4-digit strings', () => {
      expect(isValidPin('1234')).toBe(true);
      expect(isValidPin('0000')).toBe(true);
      expect(isValidPin('9999')).toBe(true);
    });

    it('should reject non-4-digit strings', () => {
      expect(isValidPin('')).toBe(false);
      expect(isValidPin('1')).toBe(false);
      expect(isValidPin('12')).toBe(false);
      expect(isValidPin('123')).toBe(false);
      expect(isValidPin('12345')).toBe(false);
      expect(isValidPin('abcd')).toBe(false);
      expect(isValidPin('12.4')).toBe(false);
    });
  });

  describe('hashPin', () => {
    it('should produce a hex string', async () => {
      const hash = await hashPin('1234');
      expect(typeof hash).toBe('string');
      expect(hash.length).toBeGreaterThan(0);
      expect(/^[0-9a-f]+$/.test(hash)).toBe(true);
    });

    it('should produce consistent hashes for same input', async () => {
      const hash1 = await hashPin('1234');
      const hash2 = await hashPin('1234');
      expect(hash1).toBe(hash2);
    });

    it('should produce different hashes for different PINs', async () => {
      const hash1 = await hashPin('1234');
      const hash2 = await hashPin('5678');
      expect(hash1).not.toBe(hash2);
    });

    it('should produce SHA-256 length (64 hex chars)', async () => {
      const hash = await hashPin('0000');
      expect(hash.length).toBe(64);
    });

    it('should produce different hashes with different salts', async () => {
      const hash1 = await hashPin('1234', 'salt1');
      const hash2 = await hashPin('1234', 'salt2');
      expect(hash1).not.toBe(hash2);
    });
  });

  describe('verifyPin', () => {
    it('should return true for matching PIN', async () => {
      const hash = await hashPin('1234');
      const result = await verifyPin('1234', hash);
      expect(result).toBe(true);
    });

    it('should return false for non-matching PIN', async () => {
      const hash = await hashPin('1234');
      const result = await verifyPin('5678', hash);
      expect(result).toBe(false);
    });
  });
});
