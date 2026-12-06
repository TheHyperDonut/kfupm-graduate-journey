# Makes gridded crops of the entry plan (display coordinates, 1692 px wide) for route tracing.
from PIL import Image, ImageDraw
import sys
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W = 1692; s = im.width / W
im = im.resize((W, int(im.height / s)))
d = ImageDraw.Draw(im)
for x in range(0, W, 25):
    major = x % 100 == 0
    if x % 50: continue
    d.line([(x, 0), (x, im.height)], fill=(255, 0, 255) if major else (255, 170, 255), width=1)
    if major:
        for y in range(150, im.height, 100): d.text((x + 2, y + 2), str(x), fill=(160, 0, 160))
for y in range(0, im.height, 50):
    major = y % 100 == 0
    d.line([(0, y), (W, y)], fill=(255, 0, 255) if major else (255, 170, 255), width=1)
    if major:
        for x in range(50, W, 100): d.text((x + 2, y + 2), str(y), fill=(160, 0, 160))
boxes = {k: v for k, v in [a.split('=') for a in sys.argv[3:]]}
for name, b in boxes.items():
    box = tuple(int(v) for v in b.split(','))
    im.crop(box).save(f'{out}/{name}.png')
