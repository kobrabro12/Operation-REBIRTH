"""STORY MODE's pictures for the Roblox version (run by tools/roblox/export_story.mjs, which passes the map json):
  roblox/assets/story_spirits_p1.png, _p2.png  the spirits' 96 px portraits (public/assets/story/spirits.png, cut into
                                               pages of 10 x 10 so no side is over 1024)
  roblox/assets/story_map_p1.png               the world map's night sky and the main path's floating islands, drawn
                                               the way src/scenes/storyMap.js draws them, at half size, cropped to `box`
"""
import json
import math
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'roblox', 'assets')


def rnd(n):
    """A repeatable random number in [0, 1) (the same one storyMap.js uses)."""
    x = math.sin(n * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


def rgb(c, a=255):
    return ((c >> 16) & 255, (c >> 8) & 255, c & 255, a)


def spirits():
    """Cuts the spirits' sheet into pages of 10 rows."""
    sheet = Image.open(os.path.join(ROOT, 'public', 'assets', 'story', 'spirits.png')).convert('RGBA')
    rows = sheet.height // 96
    for p in range((rows + 9) // 10):
        top = p * 960
        page = sheet.crop((0, top, sheet.width, min(sheet.height, top + 960)))
        page.save(os.path.join(OUT, 'story_spirits_p%d.png' % (p + 1)))


def world(info):
    """The map: banded night, stars, nebulae, and each region's island (shadow, cliff, rim, ground, shine, glow)."""
    k = info['scale']
    box = info['box']
    W, H = int((box['x1'] - box['x0']) * k), int((box['y1'] - box['y0']) * k)
    im = Image.new('RGBA', (W, H), (5, 4, 14, 255))
    layers = [Image.new('RGBA', (W, H), (0, 0, 0, 0))]

    class Blend:
        """Draws see-through shapes on their own layer and lays it over the map (PIL replaces RGBA pixels instead of blending)."""
        def __getattr__(self, name):
            def call(xy, fill):
                col = fill
                if col[3] >= 255:
                    flush()
                    getattr(ImageDraw.Draw(im), name)(xy, fill=col)
                else:
                    getattr(ImageDraw.Draw(layers[0]), name)(xy, fill=col)
                    flush()
            return call

    def flush():
        nonlocal im
        im = Image.alpha_composite(im, layers[0])
        layers[0] = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = Blend()
    tx = lambda x: (x - box['x0']) * k
    ty = lambda y: (y - box['y0']) * k
    bands = [0x05040e, 0x07061a, 0x0a0824, 0x0d0a2c, 0x100c34]
    for i, c in enumerate(bands):
        d.rectangle((0, i * H / len(bands), W, (i + 1) * H / len(bands) + 1), fill=rgb(c))
    mw, mh = info['map']['w'], info['map']['h']
    for i in range(6):  # nebulae
        x, y, r = tx(rnd(i * 5 + 1) * mw), ty(rnd(i * 5 + 2) * mh), (120 + rnd(i) * 120) * k
        d.ellipse((x - r, y - r, x + r, y + r), fill=(0x3a, 0x1a, 0x6a, 20))
    for i in range(420):
        x, y, b = tx(rnd(i) * mw), ty(rnd(i + 999) * mh), rnd(i + 77)
        col = 0xffe08a if b > 0.9 else 0xb48aff if b > 0.75 else 0xffffff
        s = 2 if b > 0.93 else 1
        d.rectangle((x, y, x + s - 1, y + s - 1), fill=rgb(col, int((0.25 + b * 0.6) * 255)))

    def discs(ns, dx, dy, r, col):
        for n in ns:
            x, y = tx(n['x'] + dx), ty(n['y'] + dy)
            d.ellipse((x - r * k, y - r * k, x + r * k, y + r * k), fill=col)

    for key, G in info['regions'].items():
        ns = [n for n in info['nodes'] if n['region'] == key and not n['secret']]
        if not ns:
            continue
        cx, cy = sum(n['x'] for n in ns) / len(ns), sum(n['y'] for n in ns) / len(ns)
        r = 150 * k
        d.ellipse((tx(cx) - r, ty(cy) - r, tx(cx) + r, ty(cy) + r), fill=rgb(G['glow'], 18))
        discs(ns, 5, 14, 72, (2, 1, 8, 255))      # the shadow far below
        discs(ns, 0, 8, 70, (26, 18, 40, 255))    # the cliff edge
        discs(ns, 0, 0, 70, (7, 6, 14, 255))      # the rim
        discs(ns, 0, 0, 66, rgb(G['ground']))     # the ground
        # specks of the region's glow on the ground (grass, glass, neon...)
        for i, n in enumerate(ns):
            for j in range(10):
                a, rr = rnd(i * 31 + j) * 6.283, rnd(i * 17 + j * 3) * 58
                x, y = tx(n['x'] + math.cos(a) * rr), ty(n['y'] + math.sin(a) * rr)
                d.rectangle((x, y, x, y), fill=rgb(G['glow'], 70))
    im.save(os.path.join(OUT, 'story_map_p1.png'))
    print('story art: map %dx%d' % (W, H))


if __name__ == '__main__':
    with open(sys.argv[1]) as f:
        info = json.load(f)
    os.makedirs(OUT, exist_ok=True)
    spirits()
    world(info)
