# מצייר את אייקון האפליקציה. הפעלה: python tools/icon.py
from PIL import Image, ImageDraw
import math
S = 2048
def art():
    im = Image.new('RGB', (S, S)); d = ImageDraw.Draw(im)
    for y in range(S):
        k = y / S; d.line([(0, y), (S, y)], fill=tuple(int(a + (b - a) * k) for a, b in zip((92, 208, 200), (31, 140, 140))))
    # סוכך פסים עם קצה גלי
    n, w = 6, S / 6; top = int(S * .27)
    for i in range(n):
        c = (255, 250, 240) if i % 2 else (255, 201, 40); x = i * w
        d.ellipse([x, top - w * .5, x + w, top + w * .5], fill=tuple(int(v * .93) for v in c)); d.rectangle([x, 0, x + w, top], fill=c)
    # לימון על שכבה נפרדת, מסובב
    L = Image.new('RGBA', (S, S), (0, 0, 0, 0)); q = ImageDraw.Draw(L); cx, cy, a, b = S * .5, S * .64, S * .27, S * .2
    def lemon(k, fill, dx=0, dy=0):
        pts = []
        for i in range(360):
            t = math.radians(i); tip = 1 + .2 * max(0, abs(math.cos(t)) - .93) / .07
            pts.append((cx + dx + a * k * tip * math.cos(t), cy + dy + b * k * math.sin(t)))
        q.polygon(pts, fill=fill)
    lemon(1.09, (178, 104, 0, 255)); lemon(1.0, (240, 170, 10, 255)); lemon(.93, (255, 212, 46, 255), -12, -26)
    q.ellipse([cx - a * .66, cy - b * .72, cx - a * .1, cy - b * .3], fill=(255, 245, 178, 255))
    L = L.rotate(24, center=(cx, cy), resample=Image.BICUBIC)
    # עלה
    F = Image.new('RGBA', (S, S), (0, 0, 0, 0)); f = ImageDraw.Draw(F); lx, ly = S * .745, S * .44
    for k, c in ((1.16, (38, 92, 40, 255)), (1, (111, 191, 69, 255))):
        r = S * .13 * k; pts = [(lx - r + 2 * r * t, ly - math.sin(math.pi * t) * r * .5) for t in [i / 40 for i in range(41)]] + [(lx + r - 2 * r * t, ly + math.sin(math.pi * t) * r * .5) for t in [i / 40 for i in range(41)]]
        f.polygon(pts, fill=c)
    f.line([(lx - S * .1, ly), (lx + S * .09, ly)], fill=(60, 130, 50, 255), width=14)
    F = F.rotate(28, center=(lx, ly), resample=Image.BICUBIC)
    # צל רך מתחת
    sh = Image.new('RGBA', (S, S), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([S * .24, S * .84, S * .78, S * .91], fill=(10, 70, 72, 110))
    for layer in (sh, L, F): im.paste(layer, (0, 0), layer)
    return im
im = art()
for n in (180, 192, 512): im.resize((n, n), Image.LANCZOS).save(f'public/icon-{n}.png', optimize=True)
