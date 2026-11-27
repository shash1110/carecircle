"""Generate CareCircle PWA icons (run: python3 scripts/generate_icons.py). Requires Pillow."""
from PIL import Image, ImageDraw
import math, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'icons')
os.makedirs(OUT, exist_ok=True)

def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def icon(size, maskable=False):
    S = size * 4  # supersample
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    c1, c2 = (0x25, 0x87, 0xad), (0x2a, 0x97, 0x8a)
    grad = Image.new('RGB', (S, S))
    gp = grad.load()
    for y in range(S):
        for x in range(S):
            gp[x, y] = lerp(c1, c2, (x + y) / (2 * S))
    mask = Image.new('L', (S, S), 0)
    md = ImageDraw.Draw(mask)
    if maskable:
        md.rectangle([0, 0, S, S], fill=255)
    else:
        md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.28), fill=255)
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)
    scale = 0.78 if maskable else 1.0
    cx = cy = S / 2
    r = S * 0.27 * scale
    w = int(S * 0.07 * scale)
    # circle arc (open ring)
    d.arc([cx - r, cy - r, cx + r, cy + r], start=-50 + 40, end=-50 + 40 + 290, fill='white', width=w)
    # heart
    hs = S * 0.16 * scale
    pts = []
    for i in range(200):
        t = math.pi * 2 * i / 200
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * hs / 16, cy + S * 0.01 - y * hs / 16))
    d.polygon(pts, fill='white')
    return img.resize((size, size), Image.LANCZOS)

for s in (192, 512):
    icon(s).save(os.path.join(OUT, f'icon-{s}.png'))
    icon(s, maskable=True).save(os.path.join(OUT, f'maskable-{s}.png'))
icon(180, maskable=True).save(os.path.join(OUT, 'apple-touch-icon.png'))
print('icons written to', os.path.abspath(OUT))
