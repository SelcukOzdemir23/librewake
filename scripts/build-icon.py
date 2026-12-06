"""Draws the LibreWake mark and writes every app icon (design pass 2026-12-06).

The mark: a half sun rising on a horizon, with one arc of light around it. Same geometry as
src/shared/components/LogoMark.tsx (48-unit grid). Supersampled 4x, then downscaled, for
smooth edges. Usage: python3 -I scripts/build-icon.py <assets-dir>
"""

import os
import sys

from PIL import Image, ImageDraw

PAPER = (244, 240, 232, 255)  # light bg #F4F0E8
INK = (43, 38, 34, 255)  # light ink #2B2622
SUN = (255, 207, 63, 255)  # mission-light #FFCF3F
WHITE = (255, 255, 255, 255)
SS = 4


def mark(size: int, scale: float, ink, sun, bg=None) -> Image.Image:
    """The mark centred on a size x size canvas; scale = share of the canvas it spans."""
    big = size * SS
    img = Image.new("RGBA", (big, big), bg or (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    unit = big * scale / 48  # the 48-unit grid of LogoMark.tsx
    ox = (big - 48 * unit) / 2
    oy = (big - 48 * unit) / 2 - 1.0 * unit  # drawing spans y 15..34; optical centre

    def p(x, y):
        return (ox + x * unit, oy + y * unit)

    w = max(1, round(3.5 * unit))
    # Rising sun: the half above the horizon (y = 32), radius 9.
    if sun is not None:
        x0, y0 = p(15, 23)
        x1, y1 = p(33, 41)
        d.pieslice([x0, y0, x1, y1], start=180, end=360, fill=sun)
    # Its light: a concentric arc, radius 15, meeting the horizon.
    x0, y0 = p(9, 17)
    x1, y1 = p(39, 47)
    d.arc([x0, y0, x1, y1], start=180, end=360, fill=ink, width=w)
    # Horizon with round caps.
    hx0, hy = p(5, 32)
    hx1, _ = p(43, 32)
    d.line([hx0, hy, hx1, hy], fill=ink, width=w)
    for x in (hx0, hx1):
        d.ellipse([x - w / 2, hy - w / 2, x + w / 2, hy + w / 2], fill=ink)
    return img.resize((size, size), Image.LANCZOS)


def main(out: str) -> None:
    # Launcher icon (legacy, full bleed square): paper background, mark at 62%.
    mark(1024, 0.74, INK, SUN, PAPER).convert("RGB").save(os.path.join(out, "icon.png"))
    # Adaptive icon: the system masks 432 of 512 dp-equivalent; keep the mark in the safe zone.
    mark(512, 0.68, INK, SUN).save(os.path.join(out, "android-icon-foreground.png"))
    Image.new("RGBA", (512, 512), PAPER).save(os.path.join(out, "android-icon-background.png"))
    # Monochrome (themed icons): one color; the sun becomes part of the shape.
    mark(432, 0.72, WHITE, WHITE).save(os.path.join(out, "android-icon-monochrome.png"))
    # Splash: the mark on transparent; app.json draws it at 120 dp on the theme background.
    mark(1024, 0.80, INK, SUN).save(os.path.join(out, "splash-icon.png"))
    mark(48, 0.86, INK, SUN, PAPER).save(os.path.join(out, "favicon.png"))


if __name__ == "__main__":
    main(sys.argv[1])
