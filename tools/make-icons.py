#!/usr/bin/env python3
"""Draw the app icons (original art: the game's smiling star on its purple sky). Run: python3 -I tools/make-icons.py"""
import math, os
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'icons')
os.makedirs(OUT, exist_ok=True)

def star_pts(cx, cy, R, r, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n)
        rad = R if i % 2 == 0 else r
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    return pts

def draw(size, maskable=False):
    S = size * 4  # supersample
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # purple sky (vertical gradient), rounded unless maskable (full bleed)
    top, bot = (124, 92, 255), (77, 150, 255)
    grad = Image.new('RGBA', (S, S))
    gd = ImageDraw.Draw(grad)
    for y in range(S):
        t = y / S
        gd.line([(0, y), (S, y)], fill=tuple(int(top[k] + (bot[k] - top[k]) * t) for k in range(3)) + (255,))
    mask = Image.new('L', (S, S), 0)
    md = ImageDraw.Draw(mask)
    if maskable: md.rectangle([0, 0, S, S], fill=255)
    else: md.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=255)
    im.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(im)
    scale = 0.62 if maskable else 0.80   # maskable: keep art inside the 80% safe circle
    cx, cy, R = S / 2, S * 0.53, S * 0.5 * scale
    # little sparkles
    for (x, y, rr) in [(0.2, 0.2, 0.05), (0.82, 0.24, 0.035), (0.84, 0.8, 0.04)]:
        if maskable: x, y, rr = 0.5 + (x - 0.5) * 0.7, 0.5 + (y - 0.5) * 0.7, rr * 0.8
        d.polygon(star_pts(S * x, S * y, S * rr, S * rr * 0.42, 4, -90), fill=(255, 255, 255, 230))
    # star with soft shadow
    d.polygon(star_pts(cx, cy + S * 0.025, R, R * 0.5), fill=(43, 35, 80, 70))
    d.polygon(star_pts(cx, cy, R, R * 0.5), fill=(255, 201, 40, 255))
    d.polygon(star_pts(cx - R * 0.06, cy - R * 0.06, R * 0.78, R * 0.38), fill=(255, 218, 92, 255))
    # face
    ey, ex, er = cy - R * 0.02, R * 0.2, R * 0.085
    for sx in (-1, 1):
        d.ellipse([cx + sx * ex - er, ey - er * 1.25, cx + sx * ex + er, ey + er * 1.25], fill=(43, 35, 80, 255))
        d.ellipse([cx + sx * ex - er * 0.35 + er * 0.3, ey - er * 0.9, cx + sx * ex + er * 0.35 + er * 0.3, ey - er * 0.2], fill=(255, 255, 255, 255))
    d.arc([cx - R * 0.2, cy + R * 0.02, cx + R * 0.2, cy + R * 0.3], 20, 160, fill=(43, 35, 80, 255), width=max(2, int(R * 0.06)))
    for sx in (-1, 1):  # rosy cheeks
        d.ellipse([cx + sx * R * 0.36 - R * 0.07, cy + R * 0.1 - R * 0.045, cx + sx * R * 0.36 + R * 0.07, cy + R * 0.1 + R * 0.045], fill=(255, 120, 150, 170))
    return im.resize((size, size), Image.LANCZOS)

for name, size, mk in [('icon-192.png', 192, False), ('icon-512.png', 512, False), ('icon-maskable-512.png', 512, True),
                       ('apple-touch-icon.png', 180, True), ('favicon-32.png', 32, False)]:
    im = draw(size, mk)
    if name == 'apple-touch-icon.png': im = im.convert('RGB')  # iOS: opaque, it rounds corners itself
    im.save(os.path.join(OUT, name), optimize=True)
    print(name, os.path.getsize(os.path.join(OUT, name)))
