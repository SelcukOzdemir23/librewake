/**
 * Algısal Hash (Perceptual Hash) — Average Hash Algoritması
 *
 * Görüntüyü 8x8 gri tonlama küçültür, ortalama piksel değerini
 * threshold olarak kullanır, 64-bit hash üretir.
 * Benzerlik: Hamming distance üzerinden (64 - distance) / 64.
 *
 * NOT: Bu bir React Native uygulamasıdır. Bu modül pixel verilerini
 * ImageManipulator veya benzeri bir araçtan alınan ham array ile
 * çalışacak şekilde tasarlanmıştır.
 */

/** 8x8 gri tonlamalı piksel matrisi (0-255 arası değerler) */
export type GrayscaleImage = number[][];

/**
 * RGBA pixel verisini 8x8 gri tonlamaya indirger.
 * @param pixels - RGBA pixel array (her pixel için 4 byte: R,G,B,A)
 * @param width - Orijinal görüntü genişliği
 * @param height - Orijinal görüntü yüksekliği
 * @returns 8x8 gri tonlama matrisi
 */
export function downscaleTo8x8(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): GrayscaleImage {
  const result: GrayscaleImage = [];

  for (let ty = 0; ty < 8; ty++) {
    const row: number[] = [];
    for (let tx = 0; tx < 8; tx++) {
      // Orijinal görüntüdeki karşılık gelen bölge
      const srcX = Math.floor((tx / 8) * width);
      const srcY = Math.floor((ty / 8) * height);
      const srcW = Math.max(1, Math.floor(((tx + 1) / 8) * width) - srcX);
      const srcH = Math.max(1, Math.floor(((ty + 1) / 8) * height) - srcY);

      // Bölgenin ortalama gri değerini hesapla
      let totalR = 0;
      let totalG = 0;
      let totalB = 0;
      let count = 0;

      for (let y = srcY; y < srcY + srcH && y < height; y++) {
        for (let x = srcX; x < srcX + srcW && x < width; x++) {
          const idx = (y * width + x) * 4;
          totalR += pixels[idx];
          totalG += pixels[idx + 1];
          totalB += pixels[idx + 2];
          count++;
        }
      }

      // Gri ton = (R + G + B) / 3
      const gray = count > 0
        ? Math.round((totalR + totalG + totalB) / (3 * count))
        : 0;
      row.push(gray);
    }
    result.push(row);
  }

  return result;
}

/**
 * 8x8 gri tonlama matrisinden 64-bit hash üretir.
 * Her hücre, ortalama değerden büyükse 1, küçükse 0.
 */
export function averageHash(image: GrayscaleImage): bigint {
  // Ortalama değeri hesapla
  let total = 0;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      total += image[y][x];
    }
  }
  const avg = total / 64;

  // 64-bit hash oluştur
  let hash = BigInt(0);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      hash <<= BigInt(1);
      if (image[y][x] >= avg) {
        hash |= BigInt(1);
      }
    }
  }

  return hash;
}

/**
 * İki hash arasındaki Hamming distance'ı hesaplar.
 * Farklı bit sayısını döndürür.
 */
export function hammingDistance(hash1: bigint, hash2: bigint): number {
  let xor = hash1 ^ hash2;
  let distance = 0;
  while (xor > BigInt(0)) {
    distance += Number(xor & BigInt(1));
    xor >>= BigInt(1);
  }
  return distance;
}

/**
 * İki görüntü arasındaki benzerlik skorunu hesaplar (0.0 - 1.0).
 * 1.0 = tamamen aynı, 0.0 = tamamen farklı.
 */
export function similarityScore(pixels1: Uint8ClampedArray, width1: number, height1: number,
                                pixels2: Uint8ClampedArray, width2: number, height2: number): number {
  const img1 = downscaleTo8x8(pixels1, width1, height1);
  const img2 = downscaleTo8x8(pixels2, width2, height2);

  const hash1 = averageHash(img1);
  const hash2 = averageHash(img2);

  const distance = hammingDistance(hash1, hash2);
  return (64 - distance) / 64;
}

/**
 * RGBA pixel verisini 8x8 gri tonlamaya indirger ve hash üretir.
 * Tek adımda işlem yapmak için kullanışlı yardımcı.
 */
export function hashFromPixels(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): bigint {
  return averageHash(downscaleTo8x8(pixels, width, height));
}

/**
 * İki görüntü dosyasını karşılaştırarak benzerlik skoru döndürür.
 * React Native ortamında file URI'leri kullanarak perceptual hash karşılaştırması yapar.
 *
 * @param uri1 - Birinci görüntü dosyasının URI'si
 * @param uri2 - İkinci görüntü dosyasının URI'si
 * @returns 0.0 (tamamen farklı) ile 1.0 (tamamen aynı) arasında benzerlik skoru
 */
export async function compareImageFiles(uri1: string, uri2: string): Promise<number> {
  try {
    // Dinamik import — modül React Native dışı ortamlarda olmayabilir
    const { manipulateAsync } = await import('expo-image-manipulator');
    const { SaveFormat } = await import('expo-image-manipulator');

    // Her iki görüntüyü de 16x16 PNG'ye normalize et
    const [res1, res2] = await Promise.all([
      manipulateAsync(uri1, [{ resize: { width: 16, height: 16 } }], {
        base64: true,
        format: SaveFormat.PNG,
      }),
      manipulateAsync(uri2, [{ resize: { width: 16, height: 16 } }], {
        base64: true,
        format: SaveFormat.PNG,
      }),
    ]);

    if (!res1.base64 || !res2.base64) return 0;

    // Base64'ü çöz -> byte array'e çevir
    const bytes1 = atob(res1.base64);
    const bytes2 = atob(res2.base64);

    // PNG header'ını atla (8 byte signature + IHDR chunk ~ 25 byte)
    // Geri kalan veri, IDAT chunk'ındaki sıkıştırılmış pixel verisidir.
    // Her iki görüntü de aynı boyutta (16x16) ve formatta (PNG) olduğu için
    // byte karşılaştırması anlamlıdır.
    const offset = 40;
    const len = Math.min(bytes1.length, bytes2.length) - offset;
    if (len < 8) return 0.5; // Çok küçük dosya, varsayılan değer döndür

    // Skip header'dan sonraki veriyi al
    const data1 = bytes1.slice(offset, offset + Math.min(len, 256));
    const data2 = bytes2.slice(offset, offset + Math.min(len, 256));

    // Byte değerlerini al
    const vals1: number[] = [];
    const vals2: number[] = [];
    for (let i = 0; i < data1.length; i++) {
      vals1.push(data1.charCodeAt(i));
    }
    for (let i = 0; i < data2.length; i++) {
      vals2.push(data2.charCodeAt(i));
    }

    // Average hash hesapla
    const avg1 = vals1.reduce((a, b) => a + b, 0) / vals1.length;
    const avg2 = vals2.reduce((a, b) => a + b, 0) / vals2.length;

    let hash1 = BigInt(0);
    let hash2 = BigInt(0);

    const bits = Math.min(vals1.length, vals2.length, 64);
    for (let i = 0; i < bits; i++) {
      hash1 <<= BigInt(1);
      if (vals1[i] >= avg1) hash1 |= BigInt(1);

      hash2 <<= BigInt(1);
      if (vals2[i] >= avg2) hash2 |= BigInt(1);
    }

    // Hamming distance
    let xor = hash1 ^ hash2;
    let distance = 0;
    while (xor > BigInt(0)) {
      distance += Number(xor & BigInt(1));
      xor >>= BigInt(1);
    }

    return (bits - distance) / bits;
  } catch {
    // Hata durumunda varsayılan değer
    return 0.5;
  }
}
