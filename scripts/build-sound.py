"""Synthesizes the default alarm sound (no third-party audio, so no license question).

Pattern: two rising tone pairs, then a short rest; loops seamlessly. Soft attack/release on
every tone avoids clicks. Output: 22.05 kHz mono 16-bit WAV.
Usage: python3 -I scripts/build-sound.py <output.wav>
"""

import math
import struct
import sys
import wave

RATE = 22050


def tone(freq: float, seconds: float, amp: float = 0.6) -> list[float]:
    n = int(RATE * seconds)
    fade = int(RATE * 0.012)
    out = []
    for i in range(n):
        env = min(1.0, i / fade, (n - i) / fade)
        # Fundamental plus a soft octave for a warmer, less piercing tone.
        s = math.sin(2 * math.pi * freq * i / RATE) + 0.25 * math.sin(4 * math.pi * freq * i / RATE)
        out.append(amp * env * s / 1.25)
    return out


def rest(seconds: float) -> list[float]:
    return [0.0] * int(RATE * seconds)


def main(path: str) -> None:
    pair = tone(880, 0.14) + rest(0.06) + tone(1175, 0.18)
    samples = pair + rest(0.18) + pair + rest(0.55)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32000)) for s in samples))


if __name__ == "__main__":
    main(sys.argv[1])
