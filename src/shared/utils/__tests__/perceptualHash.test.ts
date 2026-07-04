import { downscaleTo8x8, averageHash, hammingDistance, similarityScore, hashFromPixels } from '../perceptualHash';

describe('Perceptual Hash', () => {
  describe('downscaleTo8x8', () => {
    it('should produce 8x8 matrix from 16x16 image', () => {
      const pixels = new Uint8ClampedArray(16 * 16 * 4);
      for (let i = 0; i < pixels.length; i++) {
        pixels[i] = (i * 7) % 256;
      }
      const result = downscaleTo8x8(pixels, 16, 16);
      expect(result).toHaveLength(8);
      result.forEach((row: number[]) => expect(row).toHaveLength(8));
    });

    it('should produce consistent results for same input', () => {
      const pixels = new Uint8ClampedArray(32 * 32 * 4);
      for (let i = 0; i < pixels.length; i++) {
        pixels[i] = 128;
      }
      const result1 = downscaleTo8x8(pixels, 32, 32);
      const result2 = downscaleTo8x8(pixels, 32, 32);
      expect(result1).toEqual(result2);
    });

    it('should handle 1x1 input gracefully', () => {
      const pixels = new Uint8ClampedArray([255, 0, 0, 255]);
      const result = downscaleTo8x8(pixels, 1, 1);
      expect(result).toHaveLength(8);
      expect(result[0]).toHaveLength(8);
    });
  });

  describe('averageHash', () => {
    it('should produce 64-bit hash', () => {
      const image = Array.from({ length: 8 }, () =>
        Array.from({ length: 8 }, () => Math.floor(Math.random() * 256)),
      );
      const hash = averageHash(image);
      // BigInt > 0 olmalı ve binary gösterimi 64 biti geçmemeli
      expect(hash > BigInt(0)).toBe(true);
      const binStr = hash.toString(2);
      expect(binStr.length).toBeLessThanOrEqual(64);
    });

    it('should produce same hash for identical images', () => {
      const image = Array.from({ length: 8 }, () =>
        Array.from({ length: 8 }, () => 100),
      );
      const hash1 = averageHash(image);
      const hash2 = averageHash(image);
      expect(hash1 === hash2).toBe(true);
    });

    it('should produce different hash for images with different patterns', () => {
      // Uniform images all produce same hash (all bits 1), so use patterned images
      const checkerImage = Array.from({ length: 8 }, (_, y) =>
        Array.from({ length: 8 }, (_, x) => (x + y) % 2 === 0 ? 200 : 30),
      );
      const stripeImage = Array.from({ length: 8 }, (_, y) =>
        Array.from({ length: 8 }, () => y % 2 === 0 ? 200 : 30),
      );
      const hash1 = averageHash(checkerImage);
      const hash2 = averageHash(stripeImage);
      expect(hash1 === hash2).toBe(false);
    });
  });

  describe('hammingDistance', () => {
    it('should return 0 for identical hashes', () => {
      const hash = BigInt(0b1010101010101010101010101010101010101010101010101010101010101010n);
      expect(hammingDistance(hash, hash)).toBe(0);
    });

    it('should return 64 for completely opposite hashes', () => {
      const hash1 = BigInt(0xFFFFFFFFFFFFFFFFn);
      const hash2 = BigInt(0);
      expect(hammingDistance(hash1, hash2)).toBe(64);
    });

    it('should return correct count for single bit difference', () => {
      const hash1 = BigInt(0b1010n);
      const hash2 = BigInt(0b1110n);
      expect(hammingDistance(hash1, hash2)).toBe(1);
    });
  });

  describe('similarityScore', () => {
    it('should return 1.0 for identical images', () => {
      const pixels = new Uint8ClampedArray(8 * 8 * 4);
      for (let i = 0; i < pixels.length; i++) {
        pixels[i] = 128;
      }
      const score = similarityScore(pixels, 8, 8, pixels, 8, 8);
      expect(score).toBeCloseTo(1.0, 1);
    });

    it('should return value between 0 and 1', () => {
      const darkPixels = new Uint8ClampedArray(8 * 8 * 4);
      for (let i = 0; i < darkPixels.length; i++) {
        darkPixels[i] = 30;
      }

      const brightPixels = new Uint8ClampedArray(8 * 8 * 4);
      for (let i = 0; i < brightPixels.length; i++) {
        brightPixels[i] = 200;
      }

      const score = similarityScore(darkPixels, 8, 8, brightPixels, 8, 8);
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(1);
    });
  });

  describe('hashFromPixels', () => {
    it('should produce a valid BigInt hash', () => {
      const pixels = new Uint8ClampedArray(16 * 16 * 4);
      for (let i = 0; i < pixels.length; i++) {
        pixels[i] = (i * 13) % 256;
      }
      const hash = hashFromPixels(pixels, 16, 16);
      expect(typeof hash).toBe('bigint');
      expect(hash > BigInt(0)).toBe(true);
    });
  });
});
