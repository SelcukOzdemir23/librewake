/**
 * PIN Güvenlik Yardımcıları
 *
 * PIN'i düz metin olarak saklamamak için basit bir hash kullanırız.
 * React Native ortamında çalışan Web Crypto API (SubtleCrypto)
 * üzerinden SHA-256 hash'i hesaplanır.
 *
 * NOT: Gerçek bir uygulamada bcrypt/argon2 gibi adaptive hash
 * kullanılmalıdır. MVP için SHA-256 + salt yeterlidir.
 */

/** PIN formatı: 4 haneli sayı */
export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

/**
 * PIN'i SHA-256 ile hash'ler.
 * @param pin - 4 haneli PIN
 * @param salt - Opsiyonel salt değeri (kullanıcı ID'si veya sabit)
 * @returns Hex string olarak hash
 */
export async function hashPin(pin: string, salt: string = 'librewake'): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(pin + salt);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * PIN'i doğrular.
 * @param pin - Kullanıcının girdiği PIN
 * @param storedHash - Daha önce kaydedilmiş hash
 * @returns PIN doğru mu?
 */
export async function verifyPin(pin: string, storedHash: string): Promise<boolean> {
  const hash = await hashPin(pin);
  return hash === storedHash;
}
