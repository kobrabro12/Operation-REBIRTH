"""The Roblox lobby: THE SKY CITY, a wide floating city you walk around between matches.

    python3 tools/roblox/lobby_art.py

Writes (one source of truth for the art AND the collision):
  roblox/assets/stage_city_p1..pN.png   the city, cut into <= 1024 px wide tiles (1 picture pixel = 1 game pixel)
  roblox/assets/stage_city_sky.png      the sky behind it (640x360, drawn with parallax)
  roblox/src/shared/Generated/LobbyMap.luau   platforms, spawns, menu spots, queue pads, the camera's bounds, the tiles

Layout, west to east: the TRAINING YARD and the LOCKER boutique on the west isle, a rope bridge, the PLAZA (the star
statue, the fountain, the CHALLENGE board) with the SHOP tent and the PASS tower on clouds above it and the sky garden
on top, another bridge, and the ARENA isle with its three gates (1 V 1, FREE FOR ALL, VS CPU) - stand on a gate's pad
to queue - and the HALL OF CHAMPIONS balcony above. Coordinates: 0,0 = centre of the plaza floor, +y down.
"""
import json
import math
import os
import random

from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT_ASSETS = os.path.join(ROOT, 'roblox', 'assets')
OUT_GEN = os.path.join(ROOT, 'roblox', 'src', 'shared', 'Generated')

# the picture covers this part of the world
X0, Y0 = -1340, -580
W, H = 3440, 840
TILE = 1024

# ---------------------------------------------------------------- the map (game pixels)
ISLES = [  # solid floors with ledges: x1, x2, top y, how deep the rock hangs
    dict(name='west', x1=-1200, x2=-520, y=0, depth=210),
    dict(name='plaza', x1=-370, x2=370, y=0, depth=250),
    dict(name='arena', x1=520, x2=1280, y=0, depth=220),
    dict(name='breach', x1=1430, x2=2000, y=0, depth=240),
]
BRIDGES = [(-520, -370), (370, 520), (1280, 1430)]  # rope bridges at floor height (pass-through)
CLOUDS = [  # pass-through decks: x1, x2, y, what stands on it
    dict(x1=-300, x2=-110, y=-150, kind='shop'),
    dict(x1=110, x2=300, y=-150, kind='pass'),
    dict(x1=-280, x2=-215, y=-76, kind='step'),
    dict(x1=215, x2=280, y=-76, kind='step'),
    dict(x1=-130, x2=130, y=-290, kind='rift'),
    dict(x1=-1080, x2=-880, y=-150, kind='hall'),
    dict(x1=-850, x2=-800, y=-76, kind='step'),
    dict(x1=735, x2=785, y=-110, kind='step'),
    dict(x1=690, x2=830, y=-230, kind='classic'),
]
PADS = [  # the arena gates: stand on one to queue
    dict(id='duel', name='1 V 1', x=640, w=110, color=(74, 160, 255), players=2, sub='step on to queue'),
    dict(id='ffa', name='FREE FOR ALL', x=880, w=110, color=(255, 154, 60), players=4, sub='step on to queue'),
    dict(id='cpu', name='VS CPU', x=1120, w=110, color=(176, 112, 255), players=1, sub='practice against a CPU'),
]
SPOTS = [  # walk up to these to open a menu
    dict(id='locker', name='LOCKER', x=-700, y=0, w=90, color=(200, 120, 255)),
    dict(id='training', name='TRAINING', x=-1040, y=0, w=150, color=(255, 210, 90)),
    dict(id='challenges', name='CHALLENGES', x=-190, y=0, w=70, color=(110, 220, 140)),
    dict(id='shop', name='SHOP', x=-205, y=-150, w=120, color=(255, 120, 110)),
    dict(id='pass', name='BATTLE PASS', x=205, y=-150, w=120, color=(255, 205, 60)),
    dict(id='hall', name='HALL OF CHAMPIONS', x=-980, y=-150, w=150, color=(255, 230, 140)),
    dict(id='story', name='THE RIFT', x=0, y=-290, w=150, color=(200, 130, 255)),
    dict(id='boss', name='THE BREACH  -  BOSS FIGHTS', x=1720, y=0, w=190, color=(255, 64, 84)),
    dict(id='classic', name='CLASSIC', x=760, y=-230, w=130, color=(255, 214, 90)),
]
SPAWNS = [(-90, 0), (90, 0), (-40, 0), (40, 0)]

rng = random.Random(7)


# ---------------------------------------------------------------- drawing helpers
def P(x, y):
    """World -> picture pixel."""
    return int(round(x - X0)), int(round(y - Y0))


def hexc(h, a=255):
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255, a)


img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
px = img.load()
d = ImageDraw.Draw(img)


def put(x, y, c):
    if 0 <= x < W and 0 <= y < H:
        if len(c) == 4 and c[3] < 255:
            o = px[x, y]
            a = c[3] / 255
            px[x, y] = (int(o[0] * (1 - a) + c[0] * a), int(o[1] * (1 - a) + c[1] * a), int(o[2] * (1 - a) + c[2] * a), max(o[3], c[3]))
        else:
            px[x, y] = c if len(c) == 4 else (*c, 255)


def rect(x1, y1, x2, y2, c):
    """Filled box in world coords (x2/y2 exclusive)."""
    a, b = P(x1, y1)
    e, f = P(x2, y2)
    if e > a and f > b:
        d.rectangle([a, b, e - 1, f - 1], fill=c)


def hline(x1, x2, y, c):
    rect(x1, y, x2, y + 1, c)


# rock and grass colours
GRASS = [hexc(0xa8ec6a), hexc(0x7fd34a), hexc(0x5cb33a), hexc(0x3f8a2e)]
ROCK = [hexc(0x9a6a48), hexc(0x83563a), hexc(0x6a432e), hexc(0x553424), hexc(0x40261c), hexc(0x2e1a16)]
ROCK_SHADE = hexc(0x3a2440)
CRYSTAL = [hexc(0x8ff6ff), hexc(0x3fd0f0), hexc(0x1a86b8)]
MARBLE = [hexc(0xfbf6ea), hexc(0xefe5d0), hexc(0xd9ccb0), hexc(0xb8a888)]
GOLD = [hexc(0xffe49a), hexc(0xf2c14e), hexc(0xc08a24), hexc(0x7a5214)]
OUT = hexc(0x1a1220)


def island(x1, x2, y, depth, floor='grass'):
    """A floating isle: a walkable top, an earth band, then rock tapering down to a point with roots and crystals."""
    w = x2 - x1
    cx = (x1 + x2) / 2
    # the hanging rock, row by row
    left_off, right_off = 0.0, 0.0
    for dy in range(8, depth):
        k = dy / depth
        half = (w / 2) * (1 - k ** 1.35) + 4
        left_off += rng.uniform(-1.2, 1.2)
        right_off += rng.uniform(-1.2, 1.2)
        left_off *= 0.92
        right_off *= 0.92
        lx = int(cx - half + left_off * 3)
        rx = int(cx + half + right_off * 3)
        if rx - lx < 3:
            break
        band = min(len(ROCK) - 1, int(k * len(ROCK) + 0.15 * math.sin(dy * 0.3)))
        for x in range(lx, rx):
            c = ROCK[band]
            t = (x - lx) / max(1, rx - lx)
            if t > 0.72:
                c = ROCK[min(len(ROCK) - 1, band + 1)]
            if t > 0.9:
                c = ROCK_SHADE
            if t < 0.06:
                c = ROCK[max(0, band - 1)]
            # strata lines
            if (dy + int(x * 0.05)) % 23 == 0:
                c = ROCK[min(len(ROCK) - 1, band + 1)]
            put(*P(x, y + dy), c)
        put(*P(lx - 1, y + dy), OUT)
        put(*P(rx, y + dy), OUT)
    # crystals stuck in the rock
    for _ in range(max(2, w // 90)):
        gx = rng.uniform(x1 + w * 0.2, x2 - w * 0.2)
        gy = y + rng.uniform(30, depth * 0.55)
        h = rng.randint(8, 16)
        for i in range(h):
            for j in range(-(h - i) // 3, (h - i) // 3 + 1):
                c = CRYSTAL[0] if j < 0 else (CRYSTAL[1] if j == 0 else CRYSTAL[2])
                put(*P(gx + j, gy - i), c)
    # roots and vines hanging off the edges
    for _ in range(w // 40):
        vx = rng.uniform(x1 + 6, x2 - 6)
        L = rng.randint(10, 46)
        wob = rng.uniform(0, 6.28)
        for i in range(L):
            put(*P(vx + math.sin(wob + i * 0.25) * 1.5, y + 8 + i), GRASS[3] if i % 5 else GRASS[2])
    # earth band + the top
    rect(x1, y + 4, x2, y + 10, ROCK[0])
    hline(x1, x2, y + 10, ROCK[2])
    if floor == 'grass':
        rect(x1, y, x2, y + 2, GRASS[0])
        rect(x1, y + 2, x2, y + 4, GRASS[1])
        rect(x1, y + 4, x2, y + 6, GRASS[2])
        hline(x1, x2, y + 6, GRASS[3])
        for x in range(x1, x2, 3):  # tufts
            if rng.random() < 0.5:
                hgt = rng.randint(1, 3)
                for i in range(hgt):
                    put(*P(x, y - 1 - i), GRASS[1 if i else 0])
    elif floor == 'marble':
        rect(x1, y, x2, y + 2, GOLD[1])
        rect(x1, y + 2, x2, y + 9, MARBLE[1])
        hline(x1, x2, y + 9, MARBLE[3])
        for x in range(int(x1), int(x2), 26):
            rect(x, y + 2, x + 1, y + 9, MARBLE[2])
    elif floor == 'slate':
        rect(x1, y, x2, y + 2, hexc(0x9aa6c8))
        rect(x1, y + 2, x2, y + 9, hexc(0x5c6688))
        hline(x1, x2, y + 9, hexc(0x343a56))
        for x in range(int(x1), int(x2), 20):
            rect(x, y + 2, x + 1, y + 9, hexc(0x444c6c))
    hline(x1, x2, y - 1, OUT) if floor != 'grass' else None


def cloud(x1, x2, y, big=False):
    """A puffy cloud deck whose flat top is at y."""
    w = x2 - x1
    blobs = []
    n = max(3, int(w / 22))
    for i in range(n):
        bx = x1 + (i + 0.5) * w / n
        r = rng.uniform(10, 16) * (1.3 if big else 1)
        blobs.append((bx, y + r * 0.55, r))
    shade, mid, light = hexc(0xbcd2ee), hexc(0xe6f0fb), hexc(0xffffff)
    for (bx, by, r) in blobs:
        for yy in range(int(by - r), int(by + r) + 1):
            for xx in range(int(bx - r), int(bx + r) + 1):
                if (xx - bx) ** 2 + (yy - by) ** 2 <= r * r and yy >= y:
                    c = mid
                    if yy > by + r * 0.35:
                        c = shade
                    elif yy < y + 3:
                        c = light
                    put(*P(xx, yy), c)
    hline(x1, x2, y, light)


def column(x, y, h, wcol=12):
    """A marble column standing on y."""
    rect(x - wcol // 2 - 3, y - 6, x + wcol // 2 + 3, y, MARBLE[2])
    rect(x - wcol // 2, y - h, x + wcol // 2, y - 6, MARBLE[0])
    for i in range(-wcol // 2 + 2, wcol // 2, 3):
        rect(x + i, y - h + 6, x + i + 1, y - 6, MARBLE[2])
    rect(x + wcol // 2 - 2, y - h, x + wcol // 2, y - 6, MARBLE[3])
    rect(x - wcol // 2 - 4, y - h - 6, x + wcol // 2 + 4, y - h, MARBLE[1])
    hline(x - wcol // 2 - 4, x + wcol // 2 + 4, y - h - 7, GOLD[1])


def lamp(x, y):
    """A lamp post with a warm lantern."""
    rect(x - 1, y - 60, x + 2, y, hexc(0x2a2438))
    rect(x - 5, y - 70, x + 6, y - 58, hexc(0x2a2438))
    rect(x - 3, y - 68, x + 4, y - 60, hexc(0xffd779))
    for r in range(14, 4, -2):
        for a in range(0, 360, 6):
            put(*P(x + math.cos(math.radians(a)) * r, y - 64 + math.sin(math.radians(a)) * r), (255, 220, 120, 26))


def star(cx, cy, R, r, colors):
    """A five-point star (the purple star's statue)."""
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rad = R if i % 2 == 0 else r
        pts.append(P(cx + math.cos(a) * rad, cy + math.sin(a) * rad))
    d.polygon(pts, fill=colors[0], outline=OUT)
    inner = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rad = (R if i % 2 == 0 else r) * 0.62
        inner.append(P(cx + math.cos(a) * rad, cy + math.sin(a) * rad))
    d.polygon(inner, fill=colors[1])
    d.ellipse([*P(cx - r * 0.45, cy - r * 0.45), *P(cx + r * 0.45, cy + r * 0.45)], fill=colors[2])


def glow(cx, cy, R, color):
    """A soft round glow: a few stacked see-through discs (hard pixel steps, no smooth gradient)."""
    for i, r in enumerate((R, R * 0.72, R * 0.46)):
        for yy in range(int(cy - r), int(cy + r) + 1):
            for xx in range(int(cx - r), int(cx + r) + 1):
                if (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r:
                    put(*P(xx, yy), (*color[:3], 22 + i * 10))


def banner(x, y, h, color):
    """A pole with a hanging pennant."""
    rect(x, y - h, x + 2, y, hexc(0x3a3040))
    rect(x - 1, y - h - 3, x + 3, y - h, GOLD[1])
    for i in range(30):
        wdt = 16 - i // 3
        rect(x + 2, y - h + 4 + i, x + 2 + max(2, wdt), y - h + 5 + i, color if i % 9 else tuple(min(255, v + 40) for v in color[:3]) + (255,))


def rift(cx, base):
    """THE RIFT (STORY MODE's door): a giant broken portal on the top cloud - a shattered stone ring around a jagged
    tear into the long night, cracks of light, shards floating loose."""
    rr = random.Random(11)
    cy, R = base - 118, 104
    glow(cx, cy, 150, (170, 90, 255))
    glow(cx, cy, 90, (255, 110, 230))
    # the broken ring: stone blocks round the circle, some missing, some drifting loose
    stone, stone2, stone3 = hexc(0x5a4a7a), hexc(0x3e3258), hexc(0x8a78b0)
    for i in range(30):
        a0 = i / 30 * 2 * math.pi
        if i in (4, 5, 12, 20, 21, 22, 27):
            continue  # gaps where the ring broke
        drift = 14 if i in (3, 6, 11, 19, 23, 26) else 0
        ox, oy = math.cos(a0 + 0.1) * drift, math.sin(a0 + 0.1) * drift
        a1 = a0 + (2 * math.pi / 30) * 0.84
        def quad(r1, r2, col):
            pts = [P(cx + ox + math.cos(a) * r, cy + oy + math.sin(a) * r) for (a, r) in ((a0, r1), (a1, r1), (a1, r2), (a0, r2))]
            d.polygon(pts, fill=col)
        quad(R - 10, R + 10, OUT)
        quad(R - 8, R + 8, stone)
        quad(R + 3, R + 8, stone2)
        quad(R - 8, R - 5, stone3)
        # a glowing rune on every third block
        if i % 3 == 0:
            a = a0 + 0.1
            put(*P(cx + ox + math.cos(a) * (R), cy + oy + math.sin(a) * R), hexc(0xff8af0))
            put(*P(cx + ox + math.cos(a) * (R + 1), cy + oy + math.sin(a) * (R + 1)), hexc(0xff8af0))
    # the tear: a jagged slit of night, layers inside it
    def tear(scale, col):
        left, right = [], []
        steps = 16
        for j in range(steps + 1):
            t = j / steps
            y = cy - R * 0.92 + t * R * 1.84
            wide = math.sin(t * math.pi) * 40 * scale
            jag = (rr.uniform(-1, 1) * 9 * scale) if 0 < j < steps else 0
            left.append(P(cx - wide + jag - 6 * math.sin(t * 9), y))
            right.append(P(cx + wide + jag * 0.6 - 6 * math.sin(t * 9), y))
        d.polygon(left + right[::-1], fill=col)
    tear(1.25, hexc(0xff5ad8))
    tear(1.1, hexc(0x2a0a4a))
    tear(0.85, hexc(0x0c0418))
    tear(0.45, hexc(0x5a2aa8))
    tear(0.18, hexc(0x8ff6ff))
    for _ in range(40):  # stars seen through it
        y = cy + rr.uniform(-R * 0.7, R * 0.7)
        put(*P(cx + rr.uniform(-18, 18), y), (255, 255, 255, 220))
    # cracks of light running out across the ring
    for a in (0.5, 1.4, 2.6, 3.5, 4.4, 5.6):
        x, y = cx, cy
        for step in range(10):
            a += rr.uniform(-0.35, 0.35)
            nx, ny = x + math.cos(a) * 13, y + math.sin(a) * 13
            if step > 2:
                d.line([P(x, y), P(nx, ny)], fill=hexc(0xff8af0), width=2)
            x, y = nx, ny
    # loose shards floating round it
    for _ in range(22):
        a, rad = rr.uniform(0, 2 * math.pi), rr.uniform(R + 14, R + 46)
        x, y = cx + math.cos(a) * rad, cy + math.sin(a) * rad * 0.9
        sz = rr.uniform(3, 7)
        col = hexc(0xb48aff) if rr.random() < 0.5 else hexc(0x8ff6ff)
        d.polygon([P(x, y - sz), P(x + sz * 0.6, y), P(x, y + sz * 0.8), P(x - sz * 0.5, y)], fill=col, outline=OUT)
    # the broken plinth it stands on
    rect(cx - 70, base - 16, cx + 70, base, stone2)
    rect(cx - 62, base - 22, cx + 52, base - 16, stone)
    rect(cx - 62, base - 22, cx + 52, base - 20, stone3)
    for k in range(5):
        x = cx - 60 + k * 30 + rr.uniform(-4, 4)
        d.line([P(x, base - 22), P(x + rr.uniform(-6, 6), base - 2)], fill=OUT, width=1)


# ---------------------------------------------------------------- paint the city, back to front
# distant floating rocks behind everything
for _ in range(18):
    bx = rng.uniform(X0 + 40, X0 + W - 40)
    by = rng.uniform(60, 200)
    r = rng.uniform(6, 14)
    for yy in range(int(r * 1.6)):
        half = r * (1 - yy / (r * 1.6))
        rect(bx - half, by + yy, bx + half, by + yy + 1, hexc(0x8c7aa8) if yy > 2 else hexc(0xa8e08a))

# waterfalls off the plaza's edges (behind the rock)
for wx in (-330, 330):
    for yy in range(8, 330):
        for xx in range(-6, 7):
            c = hexc(0x8fd8ff) if (xx + yy // 3) % 5 else hexc(0xffffff)
            a = int(230 * max(0, 1 - yy / 330))
            put(*P(wx + xx, yy), (*c[:3], a))

isles = {}
for isle in ISLES:
    floor = {'west': 'grass', 'plaza': 'marble', 'arena': 'slate', 'breach': 'slate'}[isle['name']]
    island(isle['x1'], isle['x2'], isle['y'], isle['depth'], floor)

# rope bridges
for (bx1, bx2) in BRIDGES:
    for x in range(bx1, bx2, 6):
        rect(x, 0, x + 5, 5, hexc(0xa8743c))
        rect(x, 4, x + 5, 6, hexc(0x6a4422))
    for post in (bx1 + 3, bx2 - 3):
        rect(post - 2, -26, post + 2, 6, hexc(0x5a3a20))
    sag = 10
    for x in range(bx1 + 3, bx2 - 3):
        t = (x - bx1) / (bx2 - bx1)
        yy = -24 + math.sin(t * math.pi) * sag
        put(*P(x, yy), hexc(0xd8b080))
        if (x - bx1) % 12 == 0:
            for v in range(int(yy), 0):
                put(*P(x, v), hexc(0xb08a60))

# --- the PLAZA: columns, lamps, the fountain and the star statue
for cxp in (-340, -296, 296, 340):
    column(cxp, 0, 104)
rect(-350, -118, -286, -110, MARBLE[1])
rect(286, -118, 350, -110, MARBLE[1])
hline(-350, -286, -119, GOLD[1])
hline(286, 350, -119, GOLD[1])
for lx in (-130, 130):
    lamp(lx, 0)
# fountain basin
rect(-80, -14, 80, 0, MARBLE[2])
rect(-76, -12, 76, -4, hexc(0x5ec8ff))
for x in range(-74, 74, 7):
    rect(x, -11, x + 3, -10, hexc(0xc8f0ff))
hline(-80, 80, -15, GOLD[1])
# pedestal + statue
rect(-22, -52, 22, -14, MARBLE[1])
rect(-28, -58, 28, -52, MARBLE[0])
rect(18, -52, 22, -14, MARBLE[3])
hline(-28, 28, -59, GOLD[1])
glow(0, -112, 70, (190, 140, 255))
star(0, -112, 40, 17, [hexc(0xa862ff), hexc(0xd6a0ff), hexc(0xffffff)])
# water jets
for jx in (-50, 50):
    for i in range(30):
        put(*P(jx + (i * 0.4 if jx > 0 else -i * 0.4), -14 - 30 + i * 1.0 - (i * i) * 0.02), hexc(0xbfeaff))
# challenge board (left side of the plaza)
rect(-220, -78, -160, -30, hexc(0x2e6a48))
rect(-216, -74, -164, -34, hexc(0x3f8f5e))
for i in range(3):
    rect(-210, -68 + i * 12, -170, -64 + i * 12, hexc(0xd8f5e0))
rect(-206, -30, -202, 0, hexc(0x5a3a20))
rect(-178, -30, -174, 0, hexc(0x5a3a20))

# --- the WEST isle: the LOCKER boutique and the TRAINING yard
# boutique
bx1, bx2, top = -800, -600, -140
rect(bx1, top + 30, bx2, 0, hexc(0xf4e8f8))
rect(bx1, top + 30, bx1 + 6, 0, hexc(0xc8a8d8))
rect(bx2 - 6, top + 30, bx2, 0, hexc(0xc8a8d8))
# roof
for i in range(34):
    rect(bx1 - 10 + i, top + 30 - i, bx2 + 10 - i, top + 31 - i, hexc(0x8a4cc8) if (i // 4) % 2 else hexc(0x6a34a8))
# awning stripes
for i, x in enumerate(range(bx1 + 10, bx2 - 10, 12)):
    rect(x, top + 44, x + 12, top + 58, hexc(0xb46ef0) if i % 2 else hexc(0xffffff))
    rect(x + 2, top + 58, x + 10, top + 62, hexc(0xb46ef0) if i % 2 else hexc(0xffffff))
# door + windows
rect(-722, -60, -678, 0, hexc(0x2a1838))
rect(-718, -56, -682, -2, hexc(0x4a2a68))
hline(-724, -676, -61, GOLD[1])
for wx in (-790, -650):
    rect(wx, -70, wx + 44, -20, hexc(0x9fe0ff))
    rect(wx + 2, -68, wx + 42, -22, hexc(0xcff2ff))
    for h in range(3):  # hangers with outfits
        hx = wx + 8 + h * 13
        rect(hx, -60, hx + 8, -34, [hexc(0xff6aa8), hexc(0x6ad0ff), hexc(0xffd56a)][h])
    rect(wx - 2, -20, wx + 46, -16, hexc(0xc8a8d8))
glow(-700, -100, 40, (255, 200, 255))
# training yard: fence, dummies, a banner
for x in range(-1190, -880, 16):
    rect(x, -22, x + 3, 0, hexc(0x8a5a30))
hline(-1190, -880, -18, hexc(0xb07a40))
hline(-1190, -880, -10, hexc(0xb07a40))
for dx in (-1110, -1040, -970):
    rect(dx - 1, -40, dx + 2, 0, hexc(0x6a4422))
    rect(dx - 10, -72, dx + 10, -36, hexc(0xe0c080))
    rect(dx - 10, -72, dx + 10, -68, hexc(0xc8a060))
    d.ellipse([*P(dx - 9, -94), *P(dx + 9, -74)], fill=hexc(0xe8cc90), outline=OUT)
    d.ellipse([*P(dx - 5, -62), *P(dx + 5, -52)], fill=hexc(0xe04848))
    d.ellipse([*P(dx - 2, -59), *P(dx + 2, -55)], fill=hexc(0xffffff))
    rect(dx - 16, -58, dx + 16, -54, hexc(0xc8a060))
banner(-1180, 0, 110, hexc(0xffcc44))
banner(-560, 0, 96, hexc(0xb46ef0))
# trees on the west isle
for tx in (-880, -560):
    rect(tx - 2, -40, tx + 3, 0, hexc(0x6a4422))
    for (ox, oy, r, c) in ((0, -52, 18, 0x4fae3a), (-10, -44, 12, 0x3f8a2e), (10, -44, 12, 0x3f8a2e), (0, -60, 10, 0x8ee05a)):
        d.ellipse([*P(tx + ox - r, oy - r), *P(tx + ox + r, oy + r)], fill=hexc(c))

# --- the ARENA isle: three gates over the pads, banners between
for pad in PADS:
    gx, col = pad['x'], pad['color']
    gw, gh = 100, 150
    stone, stone2 = hexc(0x6a7090), hexc(0x4a5070)
    # the portal glow inside the arch
    for yy in range(-gh + 20, 0):
        t = (yy + gh) / gh
        c = (int(col[0] * (0.5 + 0.5 * t)), int(col[1] * (0.5 + 0.5 * t)), int(col[2] * (0.5 + 0.5 * t)), 150)
        half = gw / 2 - 12
        if yy < -gh + 20 + half:  # round top
            dy2 = (-gh + 20 + half) - yy
            half = math.sqrt(max(0, half * half - dy2 * dy2))
        rect(gx - half, yy, gx + half, yy + 1, c)
    for _ in range(40):
        a = rng.uniform(0, 6.28)
        r = rng.uniform(4, 34)
        put(*P(gx + math.cos(a) * r, -70 + math.sin(a) * r * 1.4), (255, 255, 255, 200))
    # pillars and arch
    rect(gx - gw / 2, -gh + 40, gx - gw / 2 + 12, 0, stone)
    rect(gx + gw / 2 - 12, -gh + 40, gx + gw / 2, 0, stone)
    rect(gx + gw / 2 - 4, -gh + 40, gx + gw / 2, 0, stone2)
    acy = -gh + 40
    for yy in range(int(acy - gw / 2), int(acy) + 1):
        for xx in range(int(gx - gw / 2), int(gx + gw / 2) + 1):
            dd = math.hypot(xx - gx, yy - acy)
            if gw / 2 - 12 <= dd <= gw / 2:
                put(*P(xx, yy), stone if dd < gw / 2 - 3 else stone2)
    # keystone gem
    d.ellipse([*P(gx - 7, -gh - 17), *P(gx + 7, -gh - 3)], fill=(*col, 255), outline=OUT)
    rect(gx - gw / 2 - 4, -gh + 34, gx - gw / 2 + 16, -gh + 40, stone2)
    rect(gx + gw / 2 - 16, -gh + 34, gx + gw / 2 + 4, -gh + 40, stone2)
for bxp in (760, 1000, 545, 1255):
    banner(bxp, 0, 120, hexc(0xff5a8a) if bxp % 3 else hexc(0x5ad0ff))

# --- the clouds above, and what stands on them
for c in CLOUDS:
    cloud(c['x1'], c['x2'], c['y'], big=c['kind'] in ('garden', 'hall', 'rift'))
    cx, y = (c['x1'] + c['x2']) / 2, c['y']
    if c['kind'] == 'shop':
        # a striped tent with a coin counter
        glow(cx, y - 50, 56, (255, 210, 120))
        # posts, the counter with coin piles
        rect(cx - 58, y - 70, cx - 54, y, hexc(0x6a4422))
        rect(cx + 54, y - 70, cx + 58, y, hexc(0x6a4422))
        rect(cx - 50, y - 26, cx + 50, y, hexc(0x9a5a2e))
        rect(cx - 50, y - 26, cx + 50, y - 22, hexc(0xc8844a))
        for i in range(6):
            for k in range(1 + i % 3):
                d.ellipse([*P(cx - 40 + i * 15, y - 33 - k * 4), *P(cx - 30 + i * 15, y - 27 - k * 4)], fill=GOLD[1], outline=GOLD[3])
        # the striped canopy: a slope, then a scalloped valance
        for i in range(12):
            x = cx - 66 + i * 11
            col = hexc(0xff5a5a) if i % 2 else hexc(0xfff4e8)
            d.polygon([P(x, y - 70), P(x + 11, y - 70), P(cx + (x + 5.5 - cx) * 0.35 + 3, y - 96), P(cx + (x + 5.5 - cx) * 0.35 - 3, y - 96)], fill=col)
            d.pieslice([*P(x, y - 76), *P(x + 11, y - 62)], 0, 180, fill=col)
        hline(cx - 66, cx + 66, y - 71, hexc(0xb83a3a))
        d.ellipse([*P(cx - 5, y - 106), *P(cx + 5, y - 96)], fill=GOLD[1], outline=OUT)
    elif c['kind'] == 'pass':
        # a golden kiosk tower with a banner
        rect(cx - 30, y - 96, cx + 30, y, GOLD[1])
        rect(cx - 30, y - 96, cx - 24, y, GOLD[0])
        rect(cx + 24, y - 96, cx + 30, y, GOLD[2])
        d.polygon([P(cx - 38, y - 96), P(cx + 38, y - 96), P(cx, y - 134)], fill=GOLD[2], outline=OUT)
        rect(cx - 18, y - 80, cx + 18, y - 30, hexc(0x3a2a6a))
        for i in range(4):
            rect(cx - 14, y - 76 + i * 11, cx + 14, y - 70 + i * 11, hexc(0xffe49a) if i == 0 else hexc(0x7a6ab8))
        glow(cx, y - 100, 60, (255, 220, 120))
        banner(cx + 40, y, 120, hexc(0xffcc44))
    elif c['kind'] == 'rift':
        rift(cx, y)
    elif c['kind'] == 'garden':
        # a blossom tree and a bench at the very top
        rect(cx - 3, y - 54, cx + 3, y, hexc(0x6a4422))
        for (ox, oy, r) in ((0, -66, 26), (-20, -56, 16), (20, -56, 16), (0, -82, 14)):
            d.ellipse([*P(cx + ox - r, y + oy - r), *P(cx + ox + r, y + oy + r)], fill=hexc(0xffa8cc))
            d.ellipse([*P(cx + ox - r * 0.6, y + oy - r * 0.8), *P(cx + ox + r * 0.4, y + oy)], fill=hexc(0xffd0e4))
        rect(cx + 24, y - 12, cx + 60, y - 8, hexc(0x8a5a30))
        rect(cx + 26, y - 8, cx + 28, y, hexc(0x5a3a20))
        rect(cx + 56, y - 8, cx + 58, y, hexc(0x5a3a20))
    elif c['kind'] == 'lookout':
        # a telescope on a tripod
        rect(cx - 1, y - 30, cx + 2, y, hexc(0x3a3040))
        d.line([P(cx, y - 28), P(cx - 10, y)], fill=hexc(0x3a3040), width=2)
        d.line([P(cx, y - 28), P(cx + 10, y)], fill=hexc(0x3a3040), width=2)
        d.line([P(cx - 14, y - 40), P(cx + 16, y - 26)], fill=GOLD[2], width=6)
    elif c['kind'] == 'classic':
        # CLASSIC MODE: a gold champion statue on a pedestal, under a laurel arch, two flame bowls
        glow(cx, y - 60, 70, (255, 220, 120))
        rect(cx - 26, y - 22, cx + 26, y, hexc(0x5a3a18))
        rect(cx - 30, y - 26, cx + 30, y - 20, GOLD[1])
        hline(cx - 30, cx + 30, y - 27, GOLD[3])
        rect(cx - 18, y - 14, cx + 18, y - 8, GOLD[2])
        # the statue: a fighter raising a fist
        d.ellipse([*P(cx - 8, y - 78), *P(cx + 8, y - 62)], fill=GOLD[2], outline=OUT)
        d.polygon([P(cx - 12, y - 62), P(cx + 12, y - 62), P(cx + 9, y - 42), P(cx - 9, y - 42)], fill=GOLD[1], outline=OUT)
        d.polygon([P(cx - 9, y - 42), P(cx - 2, y - 42), P(cx - 5, y - 26), P(cx - 12, y - 26)], fill=GOLD[1], outline=OUT)
        d.polygon([P(cx + 2, y - 42), P(cx + 9, y - 42), P(cx + 12, y - 26), P(cx + 5, y - 26)], fill=GOLD[1], outline=OUT)
        d.polygon([P(cx + 10, y - 60), P(cx + 15, y - 62), P(cx + 22, y - 86), P(cx + 16, y - 88)], fill=GOLD[2], outline=OUT)
        d.ellipse([*P(cx + 14, y - 96), *P(cx + 25, y - 85)], fill=GOLD[3], outline=OUT)
        d.polygon([P(cx - 10, y - 60), P(cx - 15, y - 60), P(cx - 20, y - 44), P(cx - 14, y - 42)], fill=GOLD[1], outline=OUT)
        # the laurel arch
        for i in range(15):
            a = math.pi + i / 14 * math.pi
            lx, ly = cx + math.cos(a) * 52, y - 52 + math.sin(a) * 52
            d.ellipse([*P(lx - 5, ly - 3), *P(lx + 5, ly + 3)], fill=hexc(0x5ac04a) if i % 2 else hexc(0x3f8a2e))
        # flame bowls either side
        for fx in (cx - 56, cx + 56):
            rect(fx - 3, y - 30, fx + 3, y, hexc(0x4a3a2a))
            rect(fx - 9, y - 36, fx + 9, y - 30, GOLD[1])
            for (r, c) in ((8, 0xff5a1a), (5, 0xffb040), (2, 0xfff0a0)):
                d.polygon([P(fx - r, y - 36), P(fx + r, y - 36), P(fx, y - 36 - r * 3)], fill=hexc(c))
            glow(fx, y - 44, 22, (255, 160, 60))
    elif c['kind'] == 'hall':
        # the champions' board on two posts
        rect(cx - 70, y - 100, cx + 70, y - 24, hexc(0x2a2040))
        rect(cx - 66, y - 96, cx + 66, y - 28, hexc(0x3a2c5a))
        hline(cx - 70, cx + 70, y - 101, GOLD[1])
        rect(cx - 60, y - 24, cx - 56, y, hexc(0x3a3040))
        rect(cx + 56, y - 24, cx + 60, y, hexc(0x3a3040))
        d.polygon([P(cx - 14, y - 100), P(cx + 14, y - 100), P(cx, y - 124)], fill=GOLD[1], outline=OUT)
        for k in range(3):  # three little trophies on top
            tx = cx - 40 + k * 40
            rect(tx - 5, y - 108, tx + 5, y - 102, GOLD[k])

# --- THE BREACH: the evil portal on the east isle (BOSS FIGHTS), and the corruption it spreads
def infect(cx, cy, R, strength):
    """The breach's corruption creeping over what's already painted: inside a ragged blob round (cx, cy) the colours
    drain to ash and blood, with dark veins and glowing red cracks; it thins out toward the edge (`strength` 0..1)."""
    rr = random.Random(int(cx * 7 + cy))
    edge = [R * (0.75 + 0.35 * rr.random()) for _ in range(36)]
    x0, x1, y0, y1 = int(cx - R * 1.2), int(cx + R * 1.2), int(cy - R * 1.2), int(cy + R * 1.2)
    for wy in range(y0, y1):
        for wx in range(x0, x1):
            px_, py_ = P(wx, wy)
            if not (0 <= px_ < W and 0 <= py_ < H):
                continue
            o = px[px_, py_]
            if o[3] < 200:
                continue
            dx, dy = wx - cx, (wy - cy) * 1.4
            dd = math.hypot(dx, dy)
            a = (math.atan2(dy, dx) + math.pi) / (2 * math.pi) * 36
            lim = edge[int(a) % 36] * (1 - (a % 1)) + edge[(int(a) + 1) % 36] * (a % 1)
            if dd > lim:
                continue
            k = strength * (1 - (dd / lim) ** 2)
            lum = (o[0] * 0.3 + o[1] * 0.5 + o[2] * 0.2) / 255
            tgt = (int(40 + 90 * lum), int(10 + 20 * lum), int(30 + 40 * lum))
            c = tuple(int(o[i] * (1 - k) + tgt[i] * k) for i in range(3))
            px[px_, py_] = (*c, o[3])
    # veins and cracks of red light
    for _ in range(int(14 * strength) + 3):
        a = rr.uniform(0, 2 * math.pi)
        x, y = cx, cy
        for step in range(int(R / 9)):
            a += rr.uniform(-0.5, 0.5)
            nx, ny = x + math.cos(a) * 9, y + math.sin(a) * 9 * 0.5
            px_, py_ = P(nx, ny)
            if 0 <= px_ < W and 0 <= py_ < H and px[px_, py_][3] > 200:
                d.line([P(x, y), P(nx, ny)], fill=hexc(0x1a0610), width=2)
                if step % 3 == 0:
                    put(*P(nx, ny), hexc(0xff3a4a))
            x, y = nx, ny


def evil_portal(cx, base):
    """THE BREACH: a giant evil portal - a jagged obsidian frame bristling with spikes, a crimson vortex swirling into
    black with a burning slit of an eye in it, black tendrils curling out over the ground, red lightning, corrupted
    crystals and torn-up rocks being pulled toward it."""
    rr = random.Random(66)
    cy, R = base - 160, 128
    glow(cx, cy, 230, (255, 40, 70))
    glow(cx, cy, 150, (120, 0, 40))
    # rocks torn up and drifting in
    for _ in range(14):
        a, rad = rr.uniform(0, 2 * math.pi), rr.uniform(R + 40, R + 120)
        x, y = cx + math.cos(a) * rad, cy + math.sin(a) * rad * 0.75
        sz = rr.uniform(5, 12)
        d.polygon([P(x - sz, y), P(x - sz * 0.3, y - sz * 0.8), P(x + sz, y - sz * 0.2), P(x + sz * 0.4, y + sz * 0.7)], fill=hexc(0x2a1a24), outline=OUT)
        put(*P(x - sz * 0.2, y - sz * 0.5), hexc(0xff3a4a))
    # the vortex: rings from blood red to black, spiral arms, then the eye
    for i, (rad, col) in enumerate(((R, 0x5a0a1e), (R * 0.86, 0x8a1028), (R * 0.7, 0x3a0614), (R * 0.52, 0x14020a), (R * 0.3, 0x050106))):
        d.ellipse([*P(cx - rad, cy - rad), *P(cx + rad, cy + rad)], fill=hexc(col))
    for arm in range(5):
        a0 = arm / 5 * 2 * math.pi
        pts = []
        for k in range(40):
            t = k / 40
            a = a0 + t * 4.2
            rad = R * (0.95 - t * 0.75)
            pts.append(P(cx + math.cos(a) * rad, cy + math.sin(a) * rad))
        d.line(pts, fill=hexc(0xd8203a), width=3)
        d.line(pts[::2], fill=hexc(0xff6a6a), width=1)
    # the eye: a burning slit with a glowing iris
    d.ellipse([*P(cx - 34, cy - 18), *P(cx + 34, cy + 18)], fill=hexc(0xff3a2a))
    d.ellipse([*P(cx - 28, cy - 13), *P(cx + 28, cy + 13)], fill=hexc(0xffb03a))
    d.ellipse([*P(cx - 6, cy - 16), *P(cx + 6, cy + 16)], fill=hexc(0x0a0204))
    rect(cx - 2, cy - 12, cx + 1, cy - 6, hexc(0xfff0c0))
    # the obsidian frame: jagged blocks round the rim, with spikes thrusting outward
    for i in range(28):
        a0, a1 = i / 28 * 2 * math.pi, (i + 0.86) / 28 * 2 * math.pi
        quad = lambda r1, r2: [P(cx + math.cos(a) * r, cy + math.sin(a) * r) for (a, r) in ((a0, r1), (a1, r1), (a1, r2), (a0, r2))]
        d.polygon(quad(R - 4, R + 16), fill=OUT)
        d.polygon(quad(R - 2, R + 14), fill=hexc(0x2a1830))
        d.polygon(quad(R - 2, R + 3), fill=hexc(0x4a2a50))
        if i % 2 == 0:
            am = (a0 + a1) / 2
            L = rr.uniform(22, 46) if i % 4 == 0 else rr.uniform(12, 24)
            tip = P(cx + math.cos(am) * (R + 14 + L), cy + math.sin(am) * (R + 14 + L))
            b1 = P(cx + math.cos(am - 0.07) * (R + 12), cy + math.sin(am - 0.07) * (R + 12))
            b2 = P(cx + math.cos(am + 0.07) * (R + 12), cy + math.sin(am + 0.07) * (R + 12))
            d.polygon([b1, tip, b2], fill=hexc(0x1a0e20), outline=OUT)
            put(*P(cx + math.cos(am) * (R + 18), cy + math.sin(am) * (R + 18)), hexc(0xff3a4a))
    # black tendrils curling out from the rim and down over the ground
    for k in range(7):
        a = math.pi * (0.15 + 0.7 * k / 6)
        x, y = cx + math.cos(a) * (R + 6), cy + math.sin(a) * (R + 6)
        ang = a
        w = 9
        for step in range(26):
            ang += rr.uniform(-0.25, 0.3) * (1 if k % 2 else -1)
            nx, ny = x + math.cos(ang) * 7, min(base - 1, y + abs(math.sin(ang)) * 6 + 2)
            d.line([P(x, y), P(nx, ny)], fill=OUT, width=int(w) + 2)
            d.line([P(x, y), P(nx, ny)], fill=hexc(0x24101e), width=int(w))
            if step % 4 == 0:
                put(*P(nx, ny - 1), hexc(0xff3a4a))
            x, y = nx, ny
            w = max(2, w - 0.3)
    # red lightning arcing off the frame
    for a in (0.3, 1.9, 3.3, 4.6, 5.6):
        x, y = cx + math.cos(a) * (R + 16), cy + math.sin(a) * (R + 16)
        for _ in range(7):
            nx, ny = x + math.cos(a) * 10 + rr.uniform(-7, 7), y + math.sin(a) * 10 + rr.uniform(-7, 7)
            d.line([P(x, y), P(nx, ny)], fill=hexc(0xff5a6a), width=2)
            x, y = nx, ny
    # corrupted crystals jutting from the ground, and a cracked dais under it
    for gx in (cx - 210, cx - 160, cx + 150, cx + 205, cx - 250, cx + 245):
        h = rr.randint(22, 46)
        d.polygon([P(gx - 9, base), P(gx - 3, base - h), P(gx + 2, base - h - 6), P(gx + 9, base)], fill=hexc(0x3a0a1e), outline=OUT)
        d.polygon([P(gx - 3, base - 2), P(gx - 1, base - h + 4), P(gx + 3, base - 2)], fill=hexc(0xd8203a))
    rect(cx - 120, base - 14, cx + 120, base, hexc(0x1e1222))
    rect(cx - 110, base - 20, cx + 110, base - 14, hexc(0x2e1a34))
    hline(cx - 110, cx + 110, base - 20, hexc(0x5a2a50))
    for k in range(9):
        x = cx - 100 + k * 25
        d.line([P(x, base - 20), P(x + rr.uniform(-8, 8), base - 1)], fill=hexc(0xff3a4a), width=1)
    # dead trees on the isle
    for tx in (1480, 1960):
        d.line([P(tx, 0), P(tx + 4, -60)], fill=hexc(0x1a0e14), width=5)
        for (bx, by, ex, ey) in ((tx + 3, -40, tx - 16, -62), (tx + 4, -52, tx + 22, -78), (tx + 2, -30, tx + 18, -40)):
            d.line([P(bx, by), P(ex, ey)], fill=hexc(0x1a0e14), width=2)


evil_portal(1720, 0)
# the corruption creeping out: thickest round the portal, over the bridge, onto the arena's east edge and its rock
infect(1720, -40, 330, 0.9)
infect(1700, 160, 260, 0.8)
infect(1360, -10, 120, 0.7)
infect(1230, 40, 110, 0.55)
infect(1130, 100, 80, 0.35)
infect(1720, -170, 180, 0.0)

# ---------------------------------------------------------------- the sky
sky = Image.new('RGBA', (640, 360))
sd = ImageDraw.Draw(sky)
bands = [0x3d6fd6, 0x4a80e0, 0x5a92ea, 0x6aa4f0, 0x7eb6f4, 0x94c6f6, 0xaad4f6, 0xc4e0f2, 0xe2e6e6, 0xffe2c4, 0xffd0a8]
for i, b in enumerate(bands):
    sd.rectangle([0, i * 360 // len(bands), 640, (i + 1) * 360 // len(bands)], fill=hexc(b))
srng = random.Random(3)
for _ in range(14):  # far islands
    x, y, r = srng.uniform(0, 640), srng.uniform(170, 300), srng.uniform(10, 34)
    for yy in range(int(r * 1.4)):
        half = r * (1 - yy / (r * 1.4)) ** 1.2
        sd.rectangle([x - half, y + yy, x + half, y + yy], fill=hexc(0xb6b6dc) if yy else hexc(0xcfe8c8))
for layer, (col, n, y1, y2) in enumerate(((0xf6f2ff, 10, 40, 150), (0xffffff, 8, 190, 320))):
    for _ in range(n):
        x, y = srng.uniform(-40, 680), srng.uniform(y1, y2)
        for k in range(5):
            r = srng.uniform(8, 20)
            sd.ellipse([x + k * 14 - r, y - r * 0.6, x + k * 14 + r, y + r * 0.6], fill=hexc(col))

# ---------------------------------------------------------------- write everything
os.makedirs(OUT_ASSETS, exist_ok=True)
tiles = []
for i, x in enumerate(range(0, W, TILE)):
    tw = min(TILE, W - x)
    name = 'stage_city_p%d' % (i + 1)
    img.crop((x, 0, x + tw, H)).save(os.path.join(OUT_ASSETS, name + '.png'))
    tiles.append(dict(img=name, x=X0 + x, y=Y0, w=tw, h=H))
sky.save(os.path.join(OUT_ASSETS, 'stage_city_sky.png'))


def lua(v, ind=''):
    if isinstance(v, bool):
        return 'true' if v else 'false'
    if isinstance(v, (int, float)):
        return str(round(v, 3)).rstrip('0').rstrip('.') if isinstance(v, float) else str(v)
    if isinstance(v, str):
        return json.dumps(v)
    if isinstance(v, (list, tuple)):
        return '{ ' + ', '.join(lua(x, ind) for x in v) + ' }'
    nxt = ind + '\t'
    return '{\n' + ''.join(f'{nxt}{k} = {lua(x, nxt)},\n' for k, x in v.items()) + ind + '}'


platforms = [dict(x1=i['x1'], x2=i['x2'], y=i['y'], solid=True, bottom=60) for i in ISLES]
platforms.sort(key=lambda p: 0 if p['x1'] < 0 < p['x2'] else 1)   # the plaza first (respawns, CPU strolls)
platforms += [dict(x1=a, x2=b, y=0, solid=False) for (a, b) in BRIDGES]
platforms += [dict(x1=c['x1'], x2=c['x2'], y=c['y'], solid=False) for c in CLOUDS]
out = dict(
    name='THE SKY CITY',
    platforms=platforms,
    spawns=[dict(x=x, y=y) for (x, y) in SPAWNS],
    pads=[dict(id=p['id'], name=p['name'], x=p['x'], y=0, w=p['w'], players=p['players'], sub=p['sub'], color=list(p['color'])) for p in PADS],
    spots=[dict(id=s['id'], name=s['name'], x=s['x'], y=s['y'], w=s['w'], color=list(s['color'])) for s in SPOTS],
    roam=dict(x1=-1160, x2=1240),
    bounds=dict(x1=-1320, x2=2080, y1=-560, y2=120),
    blast=dict(left=-1500, right=2300, top=-700, bottom=420),
    sky='stage_city_sky',
    tiles=tiles,
)
with open(os.path.join(OUT_GEN, 'LobbyMap.luau'), 'w') as f:
    f.write('-- GENERATED by tools/roblox/lobby_art.py - do not edit by hand (the art and the collision come from one place).\n')
    f.write('-- THE SKY CITY: the lobby map. Platforms (the plaza first), spawns, queue pads, menu spots, the camera bounds and the art tiles.\n')
    f.write('return ' + lua(out) + '\n')
print('lobby: %d tiles, %d platforms, %d pads, %d spots' % (len(tiles), len(platforms), len(PADS), len(SPOTS)))
