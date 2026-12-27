"""The logo mascot: the game's own sitting orange tabby (test/make_mascot.js) on a tiny world.
usage: python3 build/make_mascot.py cat_sit.png out.png [icon_dir]
Writes a small pixel-art PNG (the page shows it scaled up, pixelated), and with icon_dir also the app icons."""
import sys, math
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
icon_dir = sys.argv[3] if len(sys.argv) > 3 else None
INK, OCEAN, OCEAN_D, LAND, LAND_D, HI = (44, 37, 54, 255), (78, 168, 222, 255), (52, 132, 190, 255), (67, 170, 139, 255), (46, 132, 104, 255), (214, 240, 255, 255)
cat = Image.open(src).convert('RGBA')
# remove the white background by flood fill from the corners (the cat's white belly is enclosed, so it stays)
px = cat.load(); W, H = cat.size
seen, stack = set(), [(0, 0), (W - 1, 0), (0, H - 1), (W - 1, H - 1)]
def bg(p): r, g, b, a = p; return a == 0 or (r > 245 and g > 245 and b > 245)
while stack:
    x, y = stack.pop()
    if (x, y) in seen or not (0 <= x < W and 0 <= y < H) or not bg(px[x, y]): continue
    seen.add((x, y)); px[x, y] = (0, 0, 0, 0); stack += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
for y in range(min(8, H)):          # white left between the ears is background too
    for x in range(W):
        if bg(px[x, y]): px[x, y] = (0, 0, 0, 0)
cat = cat.crop(cat.getbbox())
cw, ch = cat.size
R = 15                                  # world radius in pixels
GW = 2 * R + 1
CW, CH = max(cw, GW) + 4, ch + GW - 6 + 2
img = Image.new('RGBA', (CW, CH), (0, 0, 0, 0)); p = img.load()
cx, cy = CW // 2, CH - R - 1
lands = [(-6, -5, 6), (5, 2, 5), (-3, 7, 4), (8, -8, 3)]   # (dx, dy, r) blobs of land
for y in range(CH):
    for x in range(CW):
        d = math.hypot(x - cx, y - cy)
        if d <= R + 0.5:
            onland = any(math.hypot(x - cx - lx, y - cy - ly) <= lr for lx, ly, lr in lands)
            shade = (x - cx) + (y - cy) > R * 0.55          # night side, bottom right
            col = (LAND_D if shade else LAND) if onland else (OCEAN_D if shade else OCEAN)
            if d > R - 0.6: col = INK
            p[x, y] = col
# small shine, top left
for (x, y) in [(cx - 9, cy - 8), (cx - 8, cy - 9), (cx - 10, cy - 6)]: p[x, y] = HI
img.alpha_composite(cat, ((CW - cw) // 2, cy - R - ch + 6))
img.save(out)
print('mascot', img.size)
if icon_dir:
    CREAM, RED = (246, 239, 226), (230, 57, 70)
    def icon(size, rounded):
        im = Image.new('RGB', (size, size), RED)
        sc = max(1, int(size * 0.72) // max(img.size))
        m = img.resize((img.width * sc, img.height * sc), Image.NEAREST)
        d = ImageDraw.Draw(im); pad = size // 9
        d.ellipse([pad, pad, size - pad, size - pad], fill=CREAM, outline=INK[:3], width=max(2, size // 48))
        im.paste(m, ((size - m.width) // 2, (size - m.height) // 2 + size // 40), m)
        if rounded:
            mk = Image.new('L', (size, size), 0); ImageDraw.Draw(mk).rounded_rectangle([0, 0, size - 1, size - 1], radius=size // 5, fill=255)
            o = Image.new('RGBA', (size, size), (0, 0, 0, 0)); o.paste(im, (0, 0), mk); return o
        return im
    for s in (512, 192):
        icon(s, False).save(f'{icon_dir}/icon-{s}-maskable.png'); icon(s, True).save(f'{icon_dir}/icon-{s}.png')
    icon(180, False).save(f'{icon_dir}/apple-touch-icon.png')
