"""Synthesizes the bundled alarm sounds (no third-party audio, so no license question).

Every sound loops seamlessly: it ends in a short rest, and every tone has a soft attack and
release to avoid clicks. Output: 22.05 kHz mono 16-bit WAV.

Usage: python3 -I scripts/build-sound.py <output-dir>
Writes alarm_default.wav (Classic) and alarm_<id>.wav for the other five (006 FR-004).
"""

import math
import os
import struct
import sys
import wave

RATE = 22050


def tone(freq: float, seconds: float, amp: float = 0.6, octave: float = 0.25) -> list[float]:
    """A steady tone with a soft octave on top, faded in and out."""
    n = int(RATE * seconds)
    fade = int(RATE * 0.012)
    out = []
    for i in range(n):
        env = min(1.0, i / fade, (n - i) / fade)
        s = math.sin(2 * math.pi * freq * i / RATE) + octave * math.sin(4 * math.pi * freq * i / RATE)
        out.append(amp * env * s / (1 + octave))
    return out


def bell(freq: float, seconds: float, amp: float = 0.6) -> list[float]:
    """Inharmonic partials with an exponential decay: a struck bell or chime."""
    n = int(RATE * seconds)
    partials = [(1.0, 1.0), (2.76, 0.45), (5.4, 0.2)]
    attack = int(RATE * 0.004)
    out = []
    for i in range(n):
        t = i / RATE
        env = min(1.0, i / attack) * math.exp(-3.2 * t) * min(1.0, (n - i) / (RATE * 0.02))
        s = sum(a * math.sin(2 * math.pi * freq * r * t) for r, a in partials)
        out.append(amp * env * s / 1.65)
    return out


def sweep(start: float, end: float, seconds: float, amp: float = 0.55) -> list[float]:
    """A tone gliding from start to end Hz, with a slow tremolo."""
    n = int(RATE * seconds)
    fade = int(RATE * 0.03)
    out = []
    phase = 0.0
    for i in range(n):
        freq = start + (end - start) * i / n
        phase += 2 * math.pi * freq / RATE
        env = min(1.0, i / fade, (n - i) / fade) * (0.8 + 0.2 * math.sin(2 * math.pi * 5 * i / RATE))
        out.append(amp * env * math.sin(phase))
    return out


def rest(seconds: float) -> list[float]:
    return [0.0] * int(RATE * seconds)


def classic() -> list[float]:
    pair = tone(880, 0.14) + rest(0.06) + tone(1175, 0.18)
    return pair + rest(0.18) + pair + rest(0.55)


def rising() -> list[float]:
    return sweep(440, 880, 1.2) + rest(0.15) + sweep(440, 880, 1.2) + rest(0.5)


def chime() -> list[float]:
    notes = [1047, 1319, 1568]
    out: list[float] = []
    for f in notes:
        out += bell(f, 0.45)
    return out + bell(2093, 0.9) + rest(0.4)


def pulse() -> list[float]:
    beat = tone(220, 0.22, amp=0.75, octave=0.6) + rest(0.12)
    return beat * 4 + rest(0.5)


def bright() -> list[float]:
    beep = tone(1760, 0.08, amp=0.5) + rest(0.06)
    return beep * 4 + rest(0.4)


def calm() -> list[float]:
    notes = [523, 659, 784, 659]
    out: list[float] = []
    for f in notes:
        out += bell(f, 0.6, amp=0.45)
    return out + rest(0.6)


SOUNDS = {
    "default": classic,
    "rising": rising,
    "chime": chime,
    "pulse": pulse,
    "bright": bright,
    "calm": calm,
}


def write(path: str, samples: list[float]) -> None:
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32000)) for s in samples))


def main(out_dir: str) -> None:
    for name, build in SOUNDS.items():
        write(os.path.join(out_dir, f"alarm_{name}.wav"), build())


if __name__ == "__main__":
    main(sys.argv[1])
