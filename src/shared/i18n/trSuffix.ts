/**
 * Turkish locative suffix for a clock time ("07:00'de", "08:40'ta").
 *
 * The suffix follows the last number spoken aloud: the minute, or the hour when the
 * minute is 00 (contracts/sentences.md). Vowel harmony picks e/a from the word's last
 * vowel; consonant assimilation picks t/d from its final letter.
 */

const UNITS = ['sıfır', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi', 'sekiz', 'dokuz'];
const TENS = ['', 'on', 'yirmi', 'otuz', 'kırk', 'elli'];

const BACK_VOWELS = 'aıou';
const FRONT_VOWELS = 'eiöü';
const VOICELESS = 'fstkçşhp';

/** The last word used when reading `n` (0–59) aloud in Turkish. */
function lastSpokenWord(n: number): string {
  if (n < 10) return UNITS[n];
  const unit = n % 10;
  return unit === 0 ? TENS[Math.floor(n / 10)] : UNITS[unit];
}

function suffixFor(word: string): string {
  let harmony = 'e';
  for (let i = word.length - 1; i >= 0; i--) {
    const ch = word[i];
    if (BACK_VOWELS.includes(ch)) {
      harmony = 'a';
      break;
    }
    if (FRONT_VOWELS.includes(ch)) {
      harmony = 'e';
      break;
    }
  }
  const consonant = VOICELESS.includes(word[word.length - 1]) ? 't' : 'd';
  return `'${consonant}${harmony}`;
}

export function trTimeSuffix(hour24: number, minute: number, uses24h: boolean): string {
  if (minute !== 0) return suffixFor(lastSpokenWord(minute));
  const spokenHour = uses24h ? hour24 : hour24 % 12 === 0 ? 12 : hour24 % 12;
  return suffixFor(lastSpokenWord(spokenHour));
}
