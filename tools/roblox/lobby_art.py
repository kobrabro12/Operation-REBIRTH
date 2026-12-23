"""The Roblox lobby: THE SKY CITY, a wide floating city you walk around between matches.

    python3 tools/roblox/lobby_art.py

Writes (one source of truth for the art AND the collision):
  roblox/assets/stage_city_p1..pN.png   the city, cut into <= 1024 px wide tiles (1 picture pixel = 1 game pixel)
  roblox/assets/stage_city_sky.png      the sky behind it (640x360, drawn with parallax)
  roblox/src/shared/Generated/LobbyMap.luau   platforms, spawns, menu spots, queue pads, the camera's bounds, the tiles

Layout, west to east: NEON ALLEY (the TRADING POST; its sewer grate is the secret way into THE UNDERCITY, drawn on its
own picture far to the east: stage_city_under_p1..2), the TRAINING YARD and the LOCKER boutique on the west isle, a rope bridge, the PLAZA (the star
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
X0, Y0 = -2100, -580
W, H = 4200, 840
TILE = 1024

# ---------------------------------------------------------------- the map (game pixels)
ISLES = [  # solid floors with ledges: x1, x2, top y, how deep the rock hangs
    dict(name='neon', x1=-1960, x2=-1350, y=0, depth=230),
    dict(name='west', x1=-1200, x2=-520, y=0, depth=210),
    dict(name='plaza', x1=-370, x2=370, y=0, depth=250),
    dict(name='arena', x1=520, x2=1280, y=0, depth=220),
    dict(name='breach', x1=1430, x2=2000, y=0, depth=240),
]
BRIDGES = [(-1350, -1200), (-520, -370), (370, 520), (1280, 1430)]  # rope bridges at floor height (pass-through)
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
    dict(id='trade', name='TRADING POST', x=-1610, y=0, w=140, color=(60, 255, 230)),
]
SPAWNS = [(-90, 0), (90, 0), (-40, 0), (40, 0)]
# NEON ALLEY's metal ledges (pass-through): the DJ balcony over the dance floor and the roof under the big sign
LEDGES = [(-1860, -1700, -110), (-1470, -1340, -190)]
# THE UNDERCITY (the super secret area): a cavern far east of the city, drawn on its own picture. Nobody walks there:
# kneel on NEON ALLEY's sewer grate (GRATE) for a few seconds and you fall in; its ladder takes you back up.
GRATE = dict(x=-1925, w=34)
UNDER = dict(x1=2600, y1=-440, w=1200, h=620, floor=(2640, 3760), arrive=(2760, 0),
             ledges=[(2760, 2900, -120), (3010, 3150, -210), (3560, 3700, -130)],
             spots=[dict(id='lost', name="$@L'S STALL", x=3460, y=0, w=120, color=(255, 90, 140)),
                    dict(id='surface', name='CLIMB BACK UP', x=2690, y=0, w=90, color=(255, 214, 120)),
                    dict(id='hum', name='TALK TO HUM', x=3010, y=0, w=70, color=(255, 240, 150)),
                    dict(id='wick', name="OLD WICK'S WARDROBE", x=3600, y=0, w=80, color=(255, 170, 70))],
             # the two who live down there (animated strips: draw_npcs)
             npcs=[dict(id='hum', x=3010), dict(id='wick', x=3600)])
# THE BACKROOMS (LEVEL 0): the second secret, further east still. HUM in THE UNDERCITY hints at the way in: stand
# perfectly still (no buttons, no stick) under the buzzing light on NEON ALLEY's sign roof (LIGHT) for 20 seconds.
LIGHT = dict(x1=-1388, x2=-1344, y=-190)
BACK = dict(x1=4300, y1=-380, w=1800, h=480, floor=(4316, 6084), arrive=(4420, 0),
            spots=[dict(id='wakeup', name='WAKE UP', x=6020, y=0, w=80, color=(255, 80, 60))])
# THE DEEP BACKROOMS: LEVEL 0 and three more levels further east, each its own zone (800 apart, so the camera never
# mixes them up), 1800 wide, walled at both ends. Their own mechanic (server/Features/Backrooms.luau):
# - NOCLIP RIFTS: glitching tears in the wall. Two of each level's `rifts` slots hold one; every SHIFT (25 s) the lights
#   flicker and they jump to new slots. Run through one fast and you fall out of that level into another one at random.
# - each level's twist: LEVEL 1's lights go out mid-shift (only a ring round you), LEVEL 2's pool (`pool`) lets you swim
#   (slow sinking, endless strokes), LEVEL 3's bouncy castle and balloons (platforms with `bounce`) launch you.
# - ALMOND WATER: one bottle per level per shift on a `waters` slot, first to grab it gets coins.
# - a MEMENTO hidden in each level (`memento`); all four = the LEVEL HOPPER title and THE DEEP END plate.
BR_Y1, BR_H = -380, 480
LEVELS = [
    dict(id='l0', zone='backrooms', name='LEVEL 0', sub='THE YELLOW HALLS', x1=4300,
         ledges=[(4700, 4830, -80), (5440, 5580, -80), (5040, 5260, -170)],
         rifts=[(4560, 0), (4930, 0), (5330, 0), (5150, -170), (5720, 0), (5900, 0)],
         waters=[(4765, -80), (5510, -80), (4480, 0), (5800, 0), (5100, -170)],
         memento=dict(id='keycard', name='A LOST KEYCARD', x=5236, y=-170), arrive=[4420, 5000, 5640]),
    dict(id='l1', zone='br1', name='LEVEL 1', sub='THE CONCRETE HALLS', x1=6900,
         ledges=[(7140, 7230, -56), (7560, 7800, -150), (8060, 8150, -56), (8240, 8400, -120), (7900, 8020, -230)],
         rifts=[(7020, 0), (7380, 0), (7680, -150), (7980, 0), (8330, -120), (8560, 0)],
         waters=[(7185, -56), (7700, -150), (8100, -56), (8500, 0), (7250, 0)],
         memento=dict(id='tape', name='A WORN TAPE', x=7960, y=-230), arrive=[7000, 7500, 8300], dark=True),
    dict(id='l2', zone='br2', name='LEVEL 2', sub='THE DEEP END', x1=9500,
         ledges=[(9800, 9900, -70), (10250, 10360, -40), (10950, 11100, -110), (10500, 10640, -200)],
         rifts=[(9620, 0), (10100, 0), (10600, 0), (11030, -110), (11180, 0), (10300, -40)],
         waters=[(9860, -70), (10305, -40), (10700, 0), (11030, -110), (9700, 0)],
         memento=dict(id='duck', name='THE RUBBER DUCK', x=10570, y=-200), arrive=[9620, 9750, 11150],
         pool=dict(x1=9910, x2=10920, top=-44)),
    dict(id='l3', zone='br3', name='LEVEL 3', sub='THE NEVER PARTY', x1=12100,
         ledges=[(12900, 12960, -60), (13250, 13470, -50), (13330, 13390, -90), (13600, 13760, -210)],
         bouncy=[(12500, 12760, -22, 11.5), (13000, 13090, -170, 13)],
         rifts=[(12250, 0), (12850, 0), (13180, 0), (13550, 0), (13700, 0), (13360, -90)],
         waters=[(12930, -60), (13045, -170), (13300, -50), (13840, 0), (12380, 0)],
         memento=dict(id='hat', name='A PARTY HAT', x=13690, y=-210), arrive=[12220, 12880, 13520]),
    # LEVEL 4: a green open field at golden hour that goes on forever, the same little houses far off, and THE WANDERER
    # (a man with a fractured head who walks back and forth across it; talk to him for the GHOST PIXELS KO effect).
    dict(id='l4', zone='br4', name='LEVEL 4', sub='THE FAR FIELD', x1=14700,
         ledges=[(15040, 15120, -36), (15080, 15130, -72), (15880, 16010, -44)],
         rifts=[(14860, 0), (15250, 0), (15560, 0), (15950, -44), (16180, 0), (16350, 0)],
         waters=[(15100, -72), (15700, 0), (15945, -44), (16260, 0), (14900, 0)],
         arrive=[14820, 15400, 16150],
         wanderer=dict(x1=15200, x2=15880, period=46)),
    # five more of the infamous ones (original takes): THE HOTEL, LIGHTS OUT (always dark; a red door in it leads to
    # LEVEL !), THE SUBURBS, THE ENDLESS CITY (rooftops), and LEVEL ! - RUN FOR YOUR LIFE (no rifts in or out: a wall
    # of static chases you down it; reach THE FRONT DESK at its end - the way to the secret boss VACANCY)
    dict(id='l5', zone='br5', name='LEVEL 5', sub='THE HOTEL', x1=17300,
         ledges=[(17700, 17800, -64), (18150, 18330, -96), (18650, 18760, -64), (18860, 18980, -150)],
         rifts=[(17460, 0), (17930, 0), (18240, -96), (18520, 0), (18900, -150), (18960, 0)],
         waters=[(17750, -64), (18240, -96), (18700, -64), (18400, 0)], arrive=[17420, 18050, 18600]),
    dict(id='l6', zone='br6', name='LEVEL 6', sub='LIGHTS OUT', x1=19900, night=True,
         ledges=[(20300, 20400, -60), (20800, 20900, -110), (21300, 21420, -60)],
         rifts=[(20060, 0), (20500, 0), (20850, -110), (21100, 0), (21360, -60)],
         waters=[(20350, -60), (20850, -110), (21200, 0), (20700, 0)], arrive=[20020, 20600, 21000],
         reddoor=21520),
    dict(id='l9', zone='br9', name='LEVEL 9', sub='THE SUBURBS', x1=22500,
         ledges=[(22760, 22880, -70), (23250, 23370, -70), (23740, 23860, -70), (24230, 24350, -70), (23480, 23620, -150)],
         rifts=[(22660, 0), (23060, 0), (23550, -150), (23980, 0), (24300, -70), (24100, 0)],
         waters=[(22820, -70), (23550, -150), (24290, -70), (23400, 0)], arrive=[22620, 23150, 23900]),
    dict(id='l11', zone='br11', name='LEVEL 11', sub='THE ENDLESS CITY', x1=25100,
         ledges=[(25260, 25420, -80), (25500, 25620, -150), (25700, 25880, -110), (25960, 26080, -200), (26160, 26340, -140),
                 (26420, 26520, -230), (26600, 26780, -170), (26260, 26360, -290)],
         rifts=[(25340, -80), (25560, -150), (25790, -110), (26250, -140), (26690, -170), (26500, 0)],
         waters=[(25560, -150), (26020, -200), (26470, -230), (26300, -290), (25900, 0)], arrive=[25200, 25700, 26400]),
    dict(id='lrun', zone='brrun', name='LEVEL !', sub='RUN FOR YOUR LIFE', x1=27700, norift=True,
         ledges=[], rifts=[], waters=[], arrive=[27800], hurdles=[28050, 28300, 28520, 28800, 29020],
         ducts=[(28600, 28700, -110)], desk=29400),
]
for _L in LEVELS:
    _L.update(x2=_L['x1'] + 1800, y1=BR_Y1, y2=BR_Y1 + BR_H)
    _L.setdefault('bouncy', [])
    _L['wakeup'] = (_L['x1'] + 60) if _L['id'] == 'lrun' else (_L['x2'] - 80)
BR_SHIFT = 25 * 60   # frames between SHIFTs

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


# ---------------------------------------------------------------- the look: GOLDEN DUSK over the SKY CITY
# Everything is lit by a low sun from the right (warm rim light on right-facing edges, cool violet shade on the
# left), pixel-hard bands only, dithered with a 4x4 Bayer matrix where colours meet.
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
SUN = hexc(0xffb45a)
RIM = hexc(0xffd38a)
SHADE = hexc(0x3c2456)
ROCKS = [hexc(0xe0a070), hexc(0xc47a58), hexc(0xa05e4e), hexc(0x7e4648), hexc(0x5e3242), hexc(0x40223a), hexc(0x2a1630)]
MOSS = [hexc(0xc6f26a), hexc(0x8ad84a), hexc(0x52a83e), hexc(0x2e7a3a)]
CRYS_C = [hexc(0xd8ffff), hexc(0x6ff0ff), hexc(0x24a8d8), hexc(0x14607a)]
CRYS_P = [hexc(0xffe0ff), hexc(0xff8ae8), hexc(0xc83ab8), hexc(0x6a1a6a)]
WARM = [hexc(0xfff2c0), hexc(0xffd070), hexc(0xff9a3a), hexc(0xc85a1a)]
NEON = {'pink': hexc(0xff4aa8), 'cyan': hexc(0x3af0ff), 'gold': hexc(0xffd040), 'lime': hexc(0xb4ff4a), 'violet': hexc(0xb46aff)}


def dith(k, x, y):
    """True if a pixel at (x, y) takes the second colour of a blend k (0..1) - ordered dithering."""
    return k * 16 > BAYER[int(y) & 3][int(x) & 3] + 0.5


def lerpc(a, b, k):
    return tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3)) + (255,)


def disc(cx, cy, r, c):
    d.ellipse([*P(cx - r, cy - r), *P(cx + r, cy + r)], fill=c)


def poly(pts, c, outline=None):
    d.polygon([P(x, y) for (x, y) in pts], fill=c, outline=outline)


def line(x1, y1, x2, y2, c, w=1):
    d.line([P(x1, y1), P(x2, y2)], fill=c, width=w)


def glow(cx, cy, R, color, k=1.0):
    """A soft round glow: stacked see-through discs with dithered edges (hard pixel steps, no smooth gradient)."""
    for i, r in enumerate((R, R * 0.72, R * 0.46, R * 0.24)):
        a = int((16 + i * 9) * k)
        for yy in range(int(cy - r), int(cy + r) + 1):
            for xx in range(int(cx - r), int(cx + r) + 1):
                dd = (xx - cx) ** 2 + (yy - cy) ** 2
                if dd <= r * r and (dd <= (r * 0.85) ** 2 or dith(0.5, xx, yy)):
                    put(*P(xx, yy), (*color[:3], a))


def beam(x, y, ang, L, w0, w1, color, a=30):
    """A light beam (a spotlight, a sunbeam) as a see-through wedge."""
    c, s = math.cos(ang), math.sin(ang)
    nx, ny = -s, c
    pts = [(x + nx * w0, y + ny * w0), (x - nx * w0, y - ny * w0), (x + c * L - nx * w1, y + s * L - ny * w1), (x + c * L + nx * w1, y + s * L + ny * w1)]
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(lay).polygon([P(*p) for p in pts], fill=(*color[:3], a))
    img.alpha_composite(lay)


# a tiny 3x5 pixel font for signs
FONT = {
    'A': ['010', '101', '111', '101', '101'], 'B': ['110', '101', '110', '101', '110'], 'C': ['011', '100', '100', '100', '011'],
    'D': ['110', '101', '101', '101', '110'], 'E': ['111', '100', '110', '100', '111'], 'F': ['111', '100', '110', '100', '100'],
    'G': ['011', '100', '101', '101', '011'], 'H': ['101', '101', '111', '101', '101'], 'I': ['111', '010', '010', '010', '111'],
    'J': ['001', '001', '001', '101', '010'], 'K': ['101', '110', '100', '110', '101'], 'L': ['100', '100', '100', '100', '111'],
    'M': ['101', '111', '111', '101', '101'], 'N': ['110', '101', '101', '101', '101'], 'O': ['010', '101', '101', '101', '010'],
    'P': ['110', '101', '110', '100', '100'], 'R': ['110', '101', '110', '101', '101'], 'S': ['011', '100', '010', '001', '110'],
    'T': ['111', '010', '010', '010', '010'], 'U': ['101', '101', '101', '101', '111'], 'V': ['101', '101', '101', '010', '010'],
    'W': ['101', '101', '111', '111', '101'], 'X': ['101', '101', '010', '101', '101'], 'Y': ['101', '101', '010', '010', '010'],
    'Z': ['111', '001', '010', '100', '111'], ' ': ['000', '000', '000', '000', '000'], '!': ['1', '1', '1', '0', '1'], '+': ['000', '010', '111', '010', '000'],
    '1': ['010', '110', '010', '010', '111'], '.': ['0', '0', '0', '0', '1'],
    '$': ['011', '110', '010', '011', '110'], '@': ['010', '101', '111', '100', '011'], '/': ['001', '001', '010', '100', '100'],
    '2': ['110', '001', '010', '100', '111'], '4': ['101', '101', '111', '001', '001'], '7': ['111', '001', '010', '010', '010'], "'": ['1', '1', '0', '0', '0'],
    '0': ['111', '101', '101', '101', '111'], '5': ['111', '100', '110', '001', '110'], '6': ['011', '100', '111', '101', '111'],
    '8': ['111', '101', '111', '101', '111'], '9': ['111', '101', '111', '001', '110'], 'Q': ['111', '101', '101', '111', '001'], ':': ['0', '1', '0', '1', '0'], '3': ['110', '001', '010', '001', '110'], '?': ['110', '001', '010', '000', '010'], '-': ['000', '000', '111', '000', '000'],
}


def text(cx, y, s, c, scale=2, shadow=OUT):
    """Pixel letters centred on cx, top at y (scale = pixels per font pixel)."""
    widths = [len(FONT.get(ch, FONT[' '])[0]) for ch in s]
    total = sum(w + 1 for w in widths) * scale - scale
    x = cx - total / 2
    for ch, w in zip(s, widths):
        rows = FONT.get(ch, FONT[' '])
        for j, row in enumerate(rows):
            for i, bit in enumerate(row):
                if bit == '1':
                    if shadow:
                        rect(x + i * scale + 1, y + j * scale + 1, x + i * scale + scale + 1, y + j * scale + scale + 1, shadow)
                    rect(x + i * scale, y + j * scale, x + i * scale + scale, y + j * scale + scale, c)
        x += (w + 1) * scale


# ---------------------------------------------------------------- pieces
def crystal(cx, base, h, pal, lean=0.0):
    """A faceted crystal growing from (cx, base) - light face, mid face, dark face, a glint."""
    w = max(3, h * 0.28)
    tip = (cx + lean * h, base - h)
    poly([(cx - w, base), tip, (cx, base + 2)], pal[1], OUT)
    poly([(cx, base + 2), tip, (cx + w, base)], pal[2], OUT)
    line(cx - w * 0.4, base - 2, tip[0] - 1, tip[1] + 3, pal[0])
    put(*P(tip[0], tip[1] + 2), hexc(0xffffff))


def cluster(cx, base, n, size, pal, flip=1):
    """A clump of crystals with a glow behind it."""
    glow(cx, base - size * 0.6, size * 1.6, pal[1], 0.8)
    for i in range(n):
        off = (i - (n - 1) / 2) * size * 0.45
        h = size * (1.0 - abs(off) / (size * 1.6)) * rng.uniform(0.7, 1.1)
        crystal(cx + off, base + abs(off) * 0.2 * flip, h, pal, lean=off / size * 0.5)


def lantern(x, y, c=WARM, chain=0):
    """A paper lantern hanging at (x, y) (with a chain of `chain` px above it)."""
    if chain:
        line(x, y - chain, x, y - 6, hexc(0x2a1a30))
    glow(x, y, 16, c[1], 0.9)
    disc(x, y, 5, OUT)
    d.ellipse([*P(x - 4, y - 5), *P(x + 4, y + 5)], fill=c[1])
    rect(x - 4, y - 1, x + 4, y + 1, c[2])
    rect(x - 2, y - 6, x + 3, y - 4, hexc(0x3a2030))
    rect(x - 2, y + 5, x + 3, y + 7, hexc(0x3a2030))
    put(*P(x - 2, y - 3), c[0])


def string_lights(x1, y1, x2, y2, sag, cols, every=9):
    """A sagging wire of little bulbs between two points."""
    n = int(math.hypot(x2 - x1, y2 - y1))
    for i in range(n + 1):
        t = i / max(1, n)
        x, y = x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + math.sin(t * math.pi) * sag
        put(*P(x, y), hexc(0x2a1a30))
        if i % every == every // 2:
            c = cols[(i // every) % len(cols)]
            glow(x, y + 3, 6, c, 0.6)
            rect(x - 1, y + 1, x + 2, y + 5, c)
            put(*P(x, y + 2), hexc(0xffffff))


def bunting(x1, y1, x2, y2, sag, cols):
    """Little triangle flags on a string."""
    n = int((x2 - x1) / 10)
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        ax, ay = x1 + (x2 - x1) * t0, y1 + (y2 - y1) * t0 + math.sin(t0 * math.pi) * sag
        bx, by = x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1 + math.sin(t1 * math.pi) * sag
        line(ax, ay, bx, by, hexc(0x3a2030))
        poly([(ax + 1, ay), (bx - 1, by), ((ax + bx) / 2, (ay + by) / 2 + 9)], cols[i % len(cols)], OUT)


def flower(x, y, c):
    put(*P(x, y), c)
    put(*P(x - 1, y), c)
    put(*P(x + 1, y), c)
    put(*P(x, y - 1), c)
    put(*P(x, y + 1), hexc(0x2e7a3a))
    put(*P(x, y), hexc(0xfff2a0))


def tree(tx, base, h, kind='round'):
    """A stylised tree: a curvy trunk and a stack of rim-lit canopy blobs (round / blossom / pine)."""
    for i in range(h):
        wob = math.sin(i * 0.12) * 2
        rect(tx + wob - 3, base - i, tx + wob + 3, base - i + 1, hexc(0x5a3426))
        put(*P(tx + wob + 2, base - i), hexc(0x8a5a3a))
    top = base - h
    if kind == 'pine':
        for k in range(5):
            w, y = 26 - k * 4, top + 12 - k * 12
            poly([(tx - w, y + 14), (tx + w, y + 14), (tx, y - 6)], MOSS[3] if k % 2 else hexc(0x2a6a44), OUT)
            poly([(tx, y - 6), (tx + w, y + 14), (tx + w * 0.4, y + 14)], hexc(0x5aa84a))
        return
    cols = ([hexc(0xff9ac8), hexc(0xffc4e0), hexc(0xd85a9a), hexc(0x8a2a6a)] if kind == 'blossom' else [MOSS[1], MOSS[0], MOSS[2], MOSS[3]])
    blobs = [(0, 0, 22), (-18, 8, 15), (18, 8, 15), (-8, -14, 14), (10, -12, 13), (0, 14, 14)]
    for (ox, oy, r) in blobs:
        disc(tx + ox, top + oy, r + 1, OUT)
    for (ox, oy, r) in blobs:
        disc(tx + ox, top + oy, r, cols[2])
        disc(tx + ox + 2, top + oy - 2, r * 0.75, cols[0])
        disc(tx + ox + r * 0.35, top + oy - r * 0.4, r * 0.32, cols[1])
    if kind == 'blossom':
        for _ in range(26):
            a, rr2 = rng.uniform(0, 6.28), rng.uniform(4, 30)
            put(*P(tx + math.cos(a) * rr2, top + math.sin(a) * rr2 * 0.8), hexc(0xffffff))
        for _ in range(8):  # petals drifting down
            put(*P(tx + rng.uniform(-40, 40), base - rng.uniform(0, h)), hexc(0xffc4e0))


def island(x1, x2, y, depth, floor='grass'):
    """A floating isle, GOLDEN DUSK style: a lit walkable top, a thick soil lip, then layered sandstone strata hanging
    down in several stalactite lobes - warm rim light on the sun side, violet shade on the other - with glowing crystal
    clusters, hanging lanterns, round windows of little homes dug into the rock, roots and flowering vines."""
    w = x2 - x1
    cx = (x1 + x2) / 2
    rr = random.Random(int(x1 * 7 + depth))
    # the underside's outline: a big belly plus a few lobes, then spikes
    lobes = [(rr.uniform(0.15, 0.85), rr.uniform(0.25, 0.5), rr.uniform(0.5, 0.95)) for _ in range(3)]
    bottom = {}
    for x in range(int(x1), int(x2) + 1):
        t = (x - x1) / w
        b = (math.sin(t * math.pi) ** 0.7) * depth * 0.62
        for (lc, lw, lh) in lobes:
            q = (t - lc) / lw
            if abs(q) < 1:
                b = max(b, (1 - q * q) ** 1.4 * depth * lh)
        b += math.sin(x * 0.21) * 2 + math.sin(x * 0.05 + x1) * 4
        bottom[x] = max(12, b)
    for _ in range(int(w / 70)):  # stalactite spikes
        sx = rr.uniform(x1 + w * 0.08, x2 - w * 0.08)
        L, sw = rr.uniform(14, 46), rr.uniform(6, 16)
        base0 = bottom.get(int(sx), depth * 0.5)
        for x in range(int(sx - sw), int(sx + sw) + 1):
            if x in bottom:
                q = max(0.0, 1 - abs(x - sx) / sw)
                bottom[x] = max(bottom[x], base0 + L * q ** 1.6 - (1 - q) * 6)
    xs = sorted(bottom)
    for x in xs:
        bmax = bottom[x]
        lb, rb = bottom.get(x - 3, 0), bottom.get(x + 3, 0)
        for dy in range(10, int(bmax)):
            k = dy / bmax
            band = min(len(ROCKS) - 1, int(k * 5.2 + 0.9 * math.sin(x * 0.03 + dy * 0.08)))
            c = ROCKS[band]
            if (dy + int(math.sin(x * 0.04) * 6)) % 17 in (0, 1):  # strata lines
                c = ROCKS[min(len(ROCKS) - 1, band + 1)]
            # sun side: a rim on the right-hand faces, violet shade on the left-hand ones
            if rb < dy and rb < bmax:
                c = RIM if dith(0.6, x, dy) else ROCKS[0]
            elif lb < dy and lb < bmax:
                c = SHADE
            elif x > cx + w * 0.3 and dith((x - cx - w * 0.3) / (w * 0.2), x, dy):
                c = ROCKS[max(0, band - 1)]
            elif x < cx - w * 0.25 and dith(min(1, (cx - w * 0.25 - x) / (w * 0.25)), x, dy):
                c = ROCKS[min(len(ROCKS) - 1, band + 1)]
            if dy > bmax - 3:
                c = ROCKS[-1]
            put(*P(x, y + dy), c)
        put(*P(x, y + bmax), OUT)
    for x in (int(x1), int(x2)):
        for dy in range(0, 12):
            put(*P(x, y + dy), OUT)
    # little homes dug into the rock: round windows with warm light, a door with a step
    nh = max(1, int(w / 260))
    for k in range(nh):
        hx = x1 + w * (k + 1) / (nh + 1) + rr.uniform(-20, 20)
        hy = y + rr.uniform(30, min(80, bottom[int(hx)] * 0.5))
        glow(hx, hy, 26, WARM[1], 0.8)
        rect(hx - 22, hy + 12, hx + 22, hy + 15, hexc(0x8a5a3a))  # a little ledge
        rect(hx - 20, hy + 15, hx - 18, hy + 22, hexc(0x5a3426))
        rect(hx + 18, hy + 15, hx + 20, hy + 22, hexc(0x5a3426))
        disc(hx - 8, hy, 8, OUT)  # a round window
        disc(hx - 8, hy, 7, hexc(0x5a3426))
        disc(hx - 8, hy, 5, WARM[1])
        rect(hx - 13, hy, hx - 3, hy + 1, hexc(0x5a3426))
        rect(hx - 8, hy - 5, hx - 7, hy + 5, hexc(0x5a3426))
        put(*P(hx - 10, hy - 2), WARM[0])
        d.pieslice([*P(hx + 3, hy - 6), *P(hx + 17, hy + 8)], 180, 360, fill=OUT)  # an arched door
        rect(hx + 3, hy + 1, hx + 17, hy + 12, OUT)
        d.pieslice([*P(hx + 4, hy - 5), *P(hx + 16, hy + 7)], 180, 360, fill=hexc(0xa8643a))
        rect(hx + 4, hy + 1, hx + 16, hy + 12, hexc(0xa8643a))
        put(*P(hx + 13, hy + 6), GOLD[1])
        lantern(hx + 22, hy - 4)
    # crystal clusters in the rock (cyan on the plaza side, pink elsewhere)
    for i in range(max(2, int(w / 160))):
        gx = rr.uniform(x1 + w * 0.15, x2 - w * 0.15)
        gy = y + rr.uniform(26, max(30, bottom[int(gx)] * 0.7))
        cluster(gx, gy, rr.randint(3, 5), rr.uniform(14, 24), CRYS_C if i % 2 == 0 else CRYS_P)
    # crystals hanging from the lowest tips
    for x in xs[::int(max(8, w / 9))]:
        if bottom[x] > depth * 0.45:
            for k in range(rr.randint(1, 3)):
                hx = x + k * 5 - 5
                h = rr.uniform(6, 14)
                by = y + bottom.get(int(hx), bottom[x]) - 1
                poly([(hx - 3, by), (hx + 3, by), (hx, by + h)], CRYS_C[1] if k % 2 else CRYS_P[1], OUT)
    # lanterns on chains from the underside
    for _ in range(max(1, int(w / 180))):
        lx = rr.uniform(x1 + w * 0.15, x2 - w * 0.15)
        ly = y + bottom[int(lx)] + rr.uniform(12, 34)
        lantern(lx, ly, chain=ly - (y + bottom[int(lx)]) + 2)
    # roots and flowering vines over the lip
    for _ in range(int(w / 26)):
        vx = rr.uniform(x1 + 4, x2 - 4)
        L, wob = rr.randint(10, 60), rr.uniform(0, 6.28)
        for i in range(L):
            put(*P(vx + math.sin(wob + i * 0.2) * 2, y + 8 + i), MOSS[3] if i % 4 else MOSS[2])
            if i % 9 == 8:
                flower(vx + math.sin(wob + i * 0.2) * 2 + 1, y + 8 + i, [hexc(0xff7ab8), hexc(0xfff07a), hexc(0x9ae0ff)][i % 3])
    # the soil lip and the floor
    rect(x1, y + 3, x2, y + 11, ROCKS[1])
    for x in range(int(x1), int(x2)):
        if dith(0.35, x, 0):
            put(*P(x, y + 9), ROCKS[2])
    hline(x1, x2, y + 11, ROCKS[3])
    if floor == 'grass':
        rect(x1, y, x2, y + 3, MOSS[0])
        rect(x1, y + 3, x2, y + 6, MOSS[1])
        for x in range(int(x1), int(x2)):  # grass hanging over the lip
            h = 2 + int(2 + 2 * math.sin(x * 0.7) + 2 * math.sin(x * 0.13))
            rect(x, y + 6, x + 1, y + 6 + h, MOSS[2] if x % 3 else MOSS[3])
        for x in range(int(x1), int(x2), 2):  # tufts and flowers on top
            if rng.random() < 0.55:
                for i in range(rng.randint(1, 4)):
                    put(*P(x, y - 1 - i), MOSS[1 if i else 0])
            if rng.random() < 0.06:
                flower(x, y - 3, [hexc(0xff7ab8), hexc(0xfff07a), hexc(0xffffff), hexc(0x9ae0ff)][rng.randint(0, 3)])
        hline(x1, x2, y, hexc(0xf0ffb0))
    elif floor == 'marble':
        rect(x1, y, x2, y + 10, MARBLE[1])
        rect(x1, y, x2, y + 2, GOLD[1])
        hline(x1, x2, y + 2, GOLD[3])
        for x in range(int(x1), int(x2), 24):  # tiles with gold inlay diamonds
            rect(x, y + 3, x + 1, y + 10, MARBLE[3])
            poly([(x + 12, y + 4), (x + 15, y + 6.5), (x + 12, y + 9), (x + 9, y + 6.5)], GOLD[1])
        hline(x1, x2, y + 10, MARBLE[3])
        hline(x1, x2, y - 1, OUT)
    elif floor == 'asphalt':  # NEON ALLEY: wet asphalt, a yellow-striped curb, a pink neon strip
        rect(x1, y, x2, y + 10, hexc(0x2a2838))
        rect(x1, y, x2, y + 2, hexc(0x5a5478))
        for x in range(int(x1), int(x2)):
            if dith(0.25, x, y + 1):
                put(*P(x, y + 1), hexc(0x8a84b0))
        for x in range(int(x1), int(x2), 16):
            rect(x, y + 3, x + 8, y + 5, hexc(0xffd040))
        hline(x1, x2, y + 7, NEON['pink'])
        hline(x1, x2, y + 10, hexc(0x14121e))
        hline(x1, x2, y - 1, OUT)
    else:  # slate with a neon trim
        rect(x1, y, x2, y + 10, hexc(0x4a4e78))
        rect(x1, y, x2, y + 2, hexc(0xb8c0ec))
        for x in range(int(x1), int(x2), 18):
            rect(x, y + 2, x + 1, y + 10, hexc(0x2c2e4c))
            rect(x + 2, y + 3, x + 16, y + 4, hexc(0x6a70a0))
        hline(x1, x2, y + 7, NEON['cyan'])
        hline(x1, x2, y + 10, hexc(0x1e1e36))
        hline(x1, x2, y - 1, OUT)


def cloud(x1, x2, y, big=False):
    """A fluffy cloud deck whose flat top is at y: dusk-lit - gold rims on top, pink middles, violet bellies."""
    w = x2 - x1
    rr = random.Random(int(x1 * 3 + y))
    blobs = []
    n = max(3, int(w / 18))
    for i in range(n):
        bx = x1 + (i + 0.5) * w / n + rr.uniform(-4, 4)
        r = rr.uniform(10, 17) * (1.35 if big else 1)
        blobs.append((bx, y + r * 0.5, r))
    blobs += [(x1 + 4, y + 8, 9), (x2 - 4, y + 8, 9)]
    top, light, mid, pink, belly, deep = hexc(0xfff6e0), hexc(0xffe8f4), hexc(0xf6d0ec), hexc(0xe8a8d8), hexc(0xb488c8), hexc(0x7a5aa8)
    for (bx, by, r) in blobs:
        for yy in range(int(by - r), int(by + r) + 1):
            for xx in range(int(bx - r), int(bx + r) + 1):
                dd = math.hypot(xx - bx, yy - by)
                if dd <= r and yy >= y:
                    k = (yy - (by - r)) / (2 * r)
                    c = light if k < 0.35 else (mid if k < 0.55 else (pink if k < 0.72 else (belly if k < 0.88 else deep)))
                    if 0.35 <= k < 0.45 and dith(0.5, xx, yy):
                        c = light
                    if 0.72 <= k < 0.8 and dith(0.5, xx, yy):
                        c = pink
                    if xx > bx + r * 0.55 and k < 0.7:
                        c = top if dith(0.5, xx, yy) else c
                    put(*P(xx, yy), c)
    hline(x1, x2, y, top)
    hline(x1 + 2, x2 - 2, y + 1, hexc(0xffd38a))
    # wisps trailing off the ends
    for s in (-1, 1):
        ex = x1 if s < 0 else x2
        for i in range(14):
            put(*P(ex + s * (6 + i * 2), y + 10 + math.sin(i * 0.6) * 2), (255, 230, 245, 200 - i * 12))


def column(x, y, h, wcol=12):
    """A marble column standing on y: fluted, gold capital, rim-lit on the sun side."""
    rect(x - wcol // 2 - 4, y - 7, x + wcol // 2 + 4, y, MARBLE[2])
    hline(x - wcol // 2 - 4, x + wcol // 2 + 4, y - 8, GOLD[1])
    rect(x - wcol // 2, y - h, x + wcol // 2, y - 7, MARBLE[0])
    for i in range(-wcol // 2 + 2, wcol // 2, 3):
        rect(x + i, y - h + 6, x + i + 1, y - 7, MARBLE[2])
    rect(x + wcol // 2 - 2, y - h, x + wcol // 2, y - 7, RIM)
    rect(x - wcol // 2, y - h, x - wcol // 2 + 2, y - 7, MARBLE[3])
    rect(x - wcol // 2 - 5, y - h - 7, x + wcol // 2 + 5, y - h, GOLD[1])
    rect(x - wcol // 2 - 5, y - h - 3, x + wcol // 2 + 5, y - h, GOLD[2])
    for s in (-1, 1):  # volutes
        disc(x + s * (wcol // 2 + 4), y - h - 3, 3, GOLD[0])
    hline(x - wcol // 2 - 6, x + wcol // 2 + 6, y - h - 8, OUT)


def lamp(x, y, c=WARM):
    """An ornate street lamp: a curly iron post, a glass lantern, a warm halo."""
    iron = hexc(0x241a30)
    rect(x - 4, y - 6, x + 5, y, iron)
    rect(x - 1, y - 66, x + 2, y - 6, iron)
    for i in range(10):  # the curl
        a = i / 9 * math.pi
        put(*P(x + 2 + math.cos(a) * 5, y - 58 - math.sin(a) * 5), iron)
    glow(x, y - 74, 30, c[1])
    rect(x - 6, y - 84, x + 7, y - 66, iron)
    rect(x - 4, y - 82, x + 5, y - 68, c[1])
    rect(x - 4, y - 82, x - 2, y - 68, c[0])
    poly([(x - 8, y - 84), (x + 9, y - 84), (x + 1, y - 92)], iron)
    put(*P(x + 1, y - 94), GOLD[1])


def star(cx, cy, R, r, colors):
    """A five-point star (the purple star's statue), faceted."""
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rad = R if i % 2 == 0 else r
        pts.append((cx + math.cos(a) * rad, cy + math.sin(a) * rad))
    poly(pts, colors[0], OUT)
    for i in range(0, 10, 2):  # facets: each point split light / dark
        a, b, c2 = pts[i], pts[(i + 1) % 10], pts[(i - 1) % 10]
        poly([(cx, cy), a, b], colors[1])
        poly([(cx, cy), a, c2], colors[0])
    disc(cx, cy, r * 0.42, colors[2])
    put(*P(cx - 2, cy - 2), hexc(0xffffff))


def banner(x, y, h, color, emblem=None):
    """A pole with a long swallow-tailed pennant."""
    rect(x, y - h, x + 2, y, hexc(0x2a1a30))
    disc(x + 1, y - h - 2, 3, GOLD[1])
    light = tuple(min(255, v + 50) for v in color[:3]) + (255,)
    dark = tuple(int(v * 0.6) for v in color[:3]) + (255,)
    for i in range(40):
        wv = math.sin(i * 0.25) * 2
        wdt = 18 if i < 32 else 18 - (i - 32) * 2
        if i >= 32:
            rect(x + 2 + wv, y - h + 4 + i, x + 2 + wv + max(2, (32 - i) + 9), y - h + 5 + i, color)
            rect(x + 12 + wv + (i - 32), y - h + 4 + i, x + 20 + wv, y - h + 5 + i, color)
        else:
            rect(x + 2 + wv, y - h + 4 + i, x + 2 + wv + wdt, y - h + 5 + i, color)
            put(*P(x + 2 + wv + wdt - 1, y - h + 4 + i), dark)
            put(*P(x + 3 + wv, y - h + 4 + i), light)
    if emblem:
        star(x + 11, y - h + 18, 6, 2.5, [hexc(0xffffff), light, emblem])


def bridge(bx1, bx2):
    """A plank bridge on ropes: lantern posts at each end, bunting along the rail."""
    for x in range(bx1, bx2, 7):
        c = hexc(0xc8844a) if (x // 7) % 2 else hexc(0xa86a3a)
        rect(x, 0, x + 6, 5, c)
        rect(x, 4, x + 6, 6, hexc(0x5a3426))
        put(*P(x + 1, 1), hexc(0xe8b07a))
    for i, x in enumerate(range(bx1 + 3, bx2 - 3)):  # the sag rope under the planks
        t = (x - bx1) / (bx2 - bx1)
        put(*P(x, 7 + math.sin(t * math.pi) * 8), hexc(0x8a6a4a))
    for post in (bx1 + 3, bx2 - 3):
        rect(post - 2, -30, post + 3, 6, hexc(0x5a3426))
        rect(post - 3, -32, post + 4, -29, GOLD[2])
        lantern(post, -42)
    rail = []
    for x in range(bx1 + 3, bx2 - 3):
        t = (x - bx1) / (bx2 - bx1)
        yy = -26 + math.sin(t * math.pi) * 9
        put(*P(x, yy), hexc(0xe0b880))
        if (x - bx1) % 10 == 0:
            for v in range(int(yy), 0):
                put(*P(x, v), hexc(0xb08a60))
    bunting(bx1 + 4, -27, bx2 - 4, -27, 9, [hexc(0xff5a8a), hexc(0xffd040), hexc(0x5ad0ff), hexc(0xb46aff)])


def airship(cx, cy, s=1.0):
    """A little blimp drifting by (background decoration)."""
    d.ellipse([*P(cx - 40 * s, cy - 14 * s), *P(cx + 40 * s, cy + 14 * s)], fill=hexc(0xff7a5a), outline=OUT)
    d.ellipse([*P(cx - 34 * s, cy - 12 * s), *P(cx + 30 * s, cy + 2 * s)], fill=hexc(0xffa880))
    for k in range(-2, 3):
        line(cx + k * 13 * s, cy - 13 * s, cx + k * 13 * s, cy + 13 * s, hexc(0xc84a3a))
    poly([(cx - 40 * s, cy), (cx - 54 * s, cy - 12 * s), (cx - 54 * s, cy + 12 * s)], hexc(0xc84a3a), OUT)
    rect(cx - 12 * s, cy + 14 * s, cx + 12 * s, cy + 22 * s, hexc(0x5a3426))
    for k in range(3):
        rect(cx - 9 * s + k * 7 * s, cy + 16 * s, cx - 6 * s + k * 7 * s, cy + 19 * s, WARM[1])
    text(cx, cy - 4 * s, 'REBIRTH', hexc(0xfff2c0), scale=max(1, int(s)), shadow=hexc(0xc84a3a))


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
# far-off scenery that scrolls with the city: little floating rocks with crystals and a house or two, two airships
for _ in range(16):
    bx, by, r = rng.uniform(X0 + 40, X0 + W - 40), rng.uniform(-520, -300), rng.uniform(7, 16)
    if -420 < bx < 2050 and by > -340:
        continue
    for yy in range(int(r * 1.8)):
        half = r * (1 - yy / (r * 1.8)) ** 0.9
        c = ROCKS[min(6, 2 + yy * 4 // int(r * 1.8))]
        rect(bx - half, by + yy, bx + half, by + yy + 1, c)
        put(*P(bx + half - 1, by + yy), RIM)
    rect(bx - r, by - 2, bx + r, by, MOSS[1])
    if r > 12:
        crystal(bx - r * 0.4, by, r * 0.8, CRYS_C if rng.random() < 0.5 else CRYS_P)
        rect(bx + 1, by - 9, bx + 9, by, hexc(0xf4e0c8))
        poly([(bx, by - 9), (bx + 10, by - 9), (bx + 5, by - 15)], hexc(0xd85a5a))
        rect(bx + 4, by - 6, bx + 6, by - 3, WARM[1])
airship(-640, -470, 1.2)
airship(1120, -500, 0.9)

# waterfalls off the plaza's edges: banded falling water, foam at the lip, mist and a rainbow at the bottom
for wx in (-332, 332):
    for yy in range(6, 250):
        for xx in range(-7, 8):
            k = abs(xx) / 7
            c = hexc(0xeaffff) if (yy * 2 + xx * 7 + (yy // 5) * 3) % 11 < 2 else (hexc(0x8ee4ff) if k < 0.6 else hexc(0x4ab0e8))
            a = int(235 * max(0, 1 - (yy / 250) ** 2))
            put(*P(wx + xx + math.sin(yy * 0.05) * 1.5, yy), (*c[:3], a))
    for i in range(9):
        disc(wx + rng.uniform(-14, 14), rng.uniform(4, 12), rng.uniform(3, 6), hexc(0xffffff, 220))
    for i in range(7):  # the mist cloud it falls into
        glow(wx + rng.uniform(-26, 26), 230 + rng.uniform(-10, 10), 22, hexc(0xffffff), 1.2)
    for j, col in enumerate((0xff5a5a, 0xffb040, 0xfff070, 0x6aff7a, 0x5ac8ff, 0xa86aff)):  # rainbow
        for t in range(40):
            a = math.pi + t / 39 * math.pi
            put(*P(wx + math.cos(a) * (40 - j * 2), 236 + math.sin(a) * (30 - j * 2)), hexc(col, 120))

for isle in ISLES:
    floor = {'neon': 'asphalt', 'west': 'grass', 'plaza': 'marble', 'arena': 'slate', 'breach': 'slate'}[isle['name']]
    island(isle['x1'], isle['x2'], isle['y'], isle['depth'], floor)

for (bx1, bx2) in BRIDGES:
    bridge(bx1, bx2)

# ---------------------------------------------------------------- the PLAZA
# two colonnades, each a pair of columns under a gold-trimmed pediment, joined to the lamps by strings of lights
for (a, b) in ((-340, -296), (296, 340)):
    column(a, 0, 104)
    column(b, 0, 104)
    rect(a - 12, -122, b + 12, -112, MARBLE[1])
    rect(a - 12, -114, b + 12, -112, MARBLE[3])
    hline(a - 12, b + 12, -123, GOLD[1])
    poly([(a - 14, -123), (b + 14, -123), ((a + b) / 2, -146)], MARBLE[0], OUT)
    poly([(a - 6, -125), (b + 6, -125), ((a + b) / 2, -140)], MARBLE[2])
    star((a + b) / 2, -131, 5, 2, [GOLD[1], GOLD[0], hexc(0xffffff)])
    for x in range(a - 10, b + 12, 6):
        rect(x, -112, x + 3, -109, GOLD[2])
string_lights(-296, -104, -130, -88, 16, [WARM[1], hexc(0xff7ab8), NEON['cyan']])
string_lights(130, -88, 296, -104, 16, [WARM[1], hexc(0xff7ab8), NEON['cyan']])
for lx in (-130, 130):
    lamp(lx, 0)
# blossom trees and planters at the plaza's ends
for tx in (-258, 258):
    tree(tx, -6, 44, 'blossom')
    rect(tx - 22, -10, tx + 22, 0, MARBLE[2])
    rect(tx - 24, -12, tx + 24, -9, GOLD[1])
    for k in range(9):
        flower(tx - 18 + k * 4.5, -14 - (k % 2) * 2, [hexc(0xff7ab8), hexc(0xfff07a), hexc(0x9ae0ff)][k % 3])
# the halo and light rays behind the star statue
for i in range(12):
    beam(0, -112, -math.pi / 2 + (i - 5.5) * 0.26, 170, 3, 26, hexc(0xe8c8ff), 22)
glow(0, -112, 90, (190, 140, 255))
d.ellipse([*P(-56, -168), *P(56, -56)], outline=GOLD[1], width=3)
d.ellipse([*P(-50, -162), *P(50, -62)], outline=hexc(0xf6e0ff), width=1)
for i in range(16):  # sparkles orbiting the halo
    a = i / 16 * 2 * math.pi
    sx, sy = math.cos(a) * 62, -112 + math.sin(a) * 62
    put(*P(sx, sy), hexc(0xffffff))
    if i % 4 == 0:
        for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            put(*P(sx + ox, sy + oy), hexc(0xffe4ff))
# the fountain: a wide basin, a raised bowl, arcs of water and sparkles
rect(-84, -16, 84, 0, MARBLE[2])
rect(-84, -16, 84, -13, MARBLE[0])
hline(-84, 84, -17, GOLD[1])
for x in range(-80, 80, 16):
    rect(x, -10, x + 8, -4, MARBLE[3])
rect(-78, -13, 78, -10, hexc(0x5ec8ff))
for x in range(-76, 76, 5):
    put(*P(x, -12), hexc(0xd8f6ff))
# pedestal + statue
rect(-22, -52, 22, -14, MARBLE[1])
rect(14, -52, 22, -14, MARBLE[3])
rect(-22, -52, -18, -14, MARBLE[0])
rect(-30, -60, 30, -52, MARBLE[0])
hline(-30, 30, -61, GOLD[1])
hline(-30, 30, -53, GOLD[3])
for k in range(3):
    disc(-10 + k * 10, -33, 3, GOLD[1])
star(0, -112, 40, 17, [hexc(0xa862ff), hexc(0xd6a0ff), hexc(0xffffff)])
for side in (-1, 1):  # water arcs from the pedestal's lions into the basin
    for i in range(46):
        t = i / 45
        x = side * (24 + t * 50)
        y = -44 - math.sin(t * math.pi) * 22 + t * 30
        put(*P(x, y), hexc(0xbfeaff))
        put(*P(x, y + 1), hexc(0x7ad4ff))
        if i % 7 == 0:
            put(*P(x + side, y - 2), hexc(0xffffff))
    disc(side * 26, -44, 4, GOLD[1])
for _ in range(20):
    put(*P(rng.uniform(-70, 70), rng.uniform(-22, -12)), hexc(0xffffff))
# the CHALLENGE kiosk (left): a green-roofed notice board covered in posters
rect(-224, -86, -156, -30, hexc(0x3a2a20))
rect(-220, -82, -160, -34, hexc(0xc89a62))
for (x, y, w, h, c) in ((-216, -78, 16, 20, 0xfff4d8), (-196, -80, 14, 14, 0xff9a8a), (-178, -78, 14, 22, 0xb0e8ff), (-214, -54, 20, 16, 0xd8ffb0), (-190, -60, 26, 22, 0xffe080)):
    rect(x, y, x + w, y + h, hexc(c))
    rect(x + w // 2 - 1, y + 1, x + w // 2 + 1, y + 3, hexc(0xd83a3a))
    for k in range(2, h - 3, 4):
        hline(x + 3, x + w - 3, y + k + 2, hexc(0x8a7a6a))
poly([(-232, -86), (-148, -86), (-160, -104), (-220, -104)], hexc(0x3f8f5e), OUT)
for x in range(-228, -152, 8):
    rect(x, -90, x + 4, -86, hexc(0x2e6a48))
rect(-206, -30, -202, 0, hexc(0x5a3426))
rect(-178, -30, -174, 0, hexc(0x5a3426))
lantern(-232, -78)
star(-190, -112, 7, 3, [hexc(0x6aff9a), hexc(0xc0ffd8), hexc(0xffffff)])
# a café table and bench (right) to balance it
for (x, c) in ((170, 0xff7a5a), (214, 0x5ac8ff)):
    rect(x - 2, -22, x + 2, 0, hexc(0x3a2a30))
    rect(x - 12, -24, x + 12, -21, hexc(0xe0d0c0))
    poly([(x - 20, -40), (x + 20, -40), (x, -54)], hexc(c), OUT)
    rect(x - 1, -40, x + 1, -24, hexc(0x3a2a30))
    rect(x - 4, -28, x + 4, -24, hexc(0xffffff))
rect(186, -12, 200, -9, hexc(0x8a5a3a))
rect(187, -9, 189, 0, hexc(0x5a3426))
rect(197, -9, 199, 0, hexc(0x5a3426))

# ---------------------------------------------------------------- the WEST isle: the TRAINING yard and the LOCKER boutique
# training yard: a sand ring, a rope fence, three straw dummies with targets, a weapon rack and a gong
rect(-1185, -2, -885, 1, hexc(0xe8c888))
for x in range(-1185, -885, 3):
    if dith(0.3, x, 1):
        put(*P(x, -1), hexc(0xc8a060))
for x in range(-1196, -872, 22):
    rect(x, -26, x + 4, 0, hexc(0x8a5a30))
    rect(x - 1, -28, x + 5, -25, hexc(0xb07a40))
for yy in (-20, -11):
    for x in range(-1194, -874):
        put(*P(x, yy + math.sin((x + 1196) / 22 * math.pi) * 2), hexc(0xe0c08a))
for dx in (-1110, -1040, -970):
    rect(dx - 2, -40, dx + 2, 0, hexc(0x5a3426))
    for k in range(10):  # a straw body, banded
        rect(dx - 11, -74 + k * 4, dx + 11, -70 + k * 4, hexc(0xf0d090) if k % 2 else hexc(0xd8b070))
    rect(dx - 11, -74, dx - 8, -34, hexc(0xb89050))
    rect(dx + 8, -74, dx + 11, -34, hexc(0xfff0b0))
    disc(dx, -84, 10, OUT)
    disc(dx, -84, 9, hexc(0xe8cc90))
    disc(dx + 2, -86, 5, hexc(0xfff0c0))
    rect(dx - 4, -86, dx - 1, -83, OUT)
    rect(dx + 3, -86, dx + 6, -83, OUT)
    for r, c in ((7, 0xffffff), (5, 0xe04848), (3, 0xffffff), (1, 0xe04848)):
        disc(dx, -56, r, hexc(c))
    rect(dx - 18, -64, dx + 18, -60, hexc(0xc8a060))
    disc(dx - 18, -62, 3, hexc(0xe8cc90))
    disc(dx + 18, -62, 3, hexc(0xe8cc90))
# weapon rack: swords, a spear and an axe
rect(-930, -50, -890, -46, hexc(0x8a5a30))
rect(-930, -16, -890, -12, hexc(0x8a5a30))
rect(-930, -50, -927, 0, hexc(0x5a3426))
rect(-893, -50, -890, 0, hexc(0x5a3426))
for k, x in enumerate((-922, -914, -906, -898)):
    rect(x, -62 if k != 2 else -76, x + 2, -8, hexc(0xd8e0f0) if k != 2 else hexc(0x8a5a30))
    rect(x - 2, -20, x + 4, -18, GOLD[2])
    if k == 2:
        poly([(x - 2, -76), (x + 4, -76), (x + 1, -86)], hexc(0xd8e0f0), OUT)
# gong
rect(-1182, -70, -1178, 0, hexc(0x5a3426))
rect(-1146, -70, -1142, 0, hexc(0x5a3426))
rect(-1184, -74, -1140, -69, hexc(0xc84a3a))
disc(-1162, -44, 14, OUT)
disc(-1162, -44, 13, GOLD[2])
disc(-1162, -44, 9, GOLD[1])
disc(-1165, -47, 3, GOLD[0])
# the LOCKER boutique: a timbered shop with a tiled roof, display windows with mannequins, a neon sign and bunting
bx1, bx2 = -804, -596
rect(bx1, -110, bx2, 0, hexc(0xf6e8f2))
for x in range(bx1, bx2, 10):  # wallpaper stripes
    rect(x, -110, x + 5, 0, hexc(0xeedcec))
rect(bx1, -110, bx1 + 8, 0, hexc(0x6a3a5a))
rect(bx2 - 8, -110, bx2, 0, hexc(0x6a3a5a))
rect((bx1 + bx2) // 2 - 3, -110, (bx1 + bx2) // 2 + 3, -62, hexc(0x6a3a5a))
rect(bx1, -8, bx2, 0, hexc(0x8a5a7a))
# roof: overlapping purple tiles, a chimney, a little window, a weathervane star
for i in range(38):
    y = -110 - i
    x1r, x2r = bx1 - 14 + i * 1.6, bx2 + 14 - i * 1.6
    rect(x1r, y, x2r, y + 1, hexc(0x8a4cc8) if (i // 5) % 2 else hexc(0x6a34a8))
    if i % 5 == 4:
        for x in range(int(x1r), int(x2r), 8):
            put(*P(x, y), hexc(0x4a2088))
    put(*P(x2r - 1, y), hexc(0xd8a8ff))
hline(bx1 - 16, bx2 + 16, -110, OUT)
rect(-640, -170, -626, -136, hexc(0xc88a6a))
rect(-642, -174, -624, -168, hexc(0x8a5a4a))
for k in range(4):
    disc(-630 + k * 5, -182 - k * 9, 3 + k, hexc(0xe8e0f0, 160))
d.ellipse([*P(-714, -142), *P(-686, -124)], fill=hexc(0x3a1a4a), outline=OUT)
d.ellipse([*P(-710, -139), *P(-690, -127)], fill=WARM[1])
line(-700, -148, -700, -160, hexc(0x3a2030))
star(-700, -164, 6, 2.5, [GOLD[1], GOLD[0], hexc(0xffffff)])
# the neon sign
rect(-752, -104, -648, -84, hexc(0x1e1030))
rect(-750, -102, -650, -86, hexc(0x2a1640))
glow(-700, -94, 46, NEON['pink'])
text(-700, -99, 'LOCKER', NEON['pink'], scale=2, shadow=hexc(0x6a1a5a))
# awning
for i, x in enumerate(range(bx1 + 6, bx2 - 6, 12)):
    c = hexc(0xff6ab8) if i % 2 else hexc(0xffffff)
    poly([(x, -80), (x + 12, -80), (x + 14, -66), (x - 2, -66)], c)
    d.pieslice([*P(x - 2, -72), *P(x + 14, -60)], 0, 180, fill=c)
hline(bx1 + 4, bx2 - 4, -81, hexc(0xa83a88))
# door with a warm glow
rect(-722, -58, -678, 0, hexc(0x2a1838))
rect(-718, -54, -682, -2, WARM[2])
rect(-714, -50, -686, -2, WARM[1])
d.ellipse([*P(-718, -64), *P(-682, -46)], fill=hexc(0x2a1838))
d.ellipse([*P(-714, -60), *P(-686, -48)], fill=WARM[0])
rect(-690, -28, -687, -24, GOLD[1])
# display windows with mannequins wearing outfits
for wx, cols in ((-792, (0xff6aa8, 0x6ad0ff, 0xffd56a)), (-662, (0xb46aff, 0x6affb4, 0xff8a4a))):
    rect(wx - 2, -64, wx + 58, -12, hexc(0x6a3a5a))
    rect(wx, -62, wx + 56, -14, hexc(0xbfe8ff))
    rect(wx, -62, wx + 56, -50, hexc(0xd8f4ff))
    for h in range(3):
        mx = wx + 10 + h * 18
        disc(mx, -52, 4, hexc(0xf0e0d0))
        poly([(mx - 7, -46), (mx + 7, -46), (mx + 9, -24), (mx - 9, -24)], hexc(cols[h]), OUT)
        rect(mx - 1, -24, mx + 1, -16, hexc(0x5a4a5a))
        rect(mx - 5, -16, mx + 5, -14, hexc(0x5a4a5a))
    line(wx + 4, -60, wx + 20, -44, hexc(0xffffff, 160))
    line(wx + 8, -60, wx + 24, -44, hexc(0xffffff, 120))
    rect(wx - 4, -14, wx + 60, -10, hexc(0x8a5a7a))
    for k in range(5):  # flower box
        flower(wx + 4 + k * 12, -16, [hexc(0xff7ab8), hexc(0xfff07a)][k % 2])
bunting(bx1 - 10, -112, -560, -60, 10, [hexc(0xff6ab8), hexc(0x6ad0ff), hexc(0xffd56a), hexc(0xb46aff)])
lantern(bx1 + 4, -60)
lantern(bx2 - 4, -60)
# trees and bushes
tree(-878, 0, 66, 'pine')
tree(-556, 0, 52, 'round')
tree(-1220, 0, 58, 'round') if X0 < -1240 else None
for bxp in (-845, -575, -1150, -905):
    for (ox, r) in ((-8, 8), (0, 10), (8, 8)):
        disc(bxp + ox, -6, r + 1, OUT)
    for (ox, r) in ((-8, 8), (0, 10), (8, 8)):
        disc(bxp + ox, -6, r, MOSS[2])
        disc(bxp + ox + 1, -8, r * 0.6, MOSS[1])
    rect(bxp - 18, -2, bxp + 18, 1, MOSS[1])
    flower(bxp - 4, -12, hexc(0xff7ab8))
    flower(bxp + 5, -9, hexc(0xfff07a))

# ---------------------------------------------------------------- NEON ALLEY (west of the training yard): the hangout street
def neon_text(cx, y, s, color, scale=2):
    """A neon tube sign: a glow, the letters in the tube's colour drawn thick, then a hot white-ish core."""
    glow(cx, y + 2.5 * scale, max(18, len(s) * 2.2 * scale), color, 0.75)
    for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        text(cx + ox, y + oy, s, color, scale, shadow=None)
    text(cx, y, s, lerpc(color, (255, 255, 255), 0.6), scale, shadow=None)


def blade_sign(x, y, s, color, scale=2):
    """A vertical sign sticking out of a wall: a dark box on a bracket, one neon letter under another."""
    hgt = len(s) * (5 * scale + 3) + 6
    rect(x - 4 * scale, y, x + 4 * scale + 1, y + hgt, hexc(0x14101e))
    rect(x - 4 * scale - 1, y - 1, x + 4 * scale + 2, y, color)
    rect(x - 4 * scale - 1, y + hgt, x + 4 * scale + 2, y + hgt + 1, color)
    rect(x + 4 * scale + 1, y + 4, x + 4 * scale + 10, y + 6, hexc(0x5a5478))
    for i, ch in enumerate(s):
        neon_text(x + 0.5, y + 4 + i * (5 * scale + 3), ch, color, scale)


def metal_ledge(x1, x2, y):
    """A fire-escape style grating you can stand on: slats, a railing, struts back into the wall."""
    rect(x1, y, x2, y + 4, hexc(0x3a3654))
    for x in range(int(x1), int(x2), 4):
        rect(x, y + 1, x + 2, y + 3, hexc(0x14121e))
    hline(x1, x2, y, hexc(0x8a84b0))
    hline(x1, x2, y - 18, hexc(0x8a84b0))
    for x in range(int(x1), int(x2) + 1, 16):
        rect(x, y - 18, x + 2, y, hexc(0x5a5478))
    for x in (x1 + 8, x2 - 10):
        line(x, y + 4, x + 14 if x < (x1 + x2) / 2 else x - 14, y + 30, hexc(0x5a5478), 2)


ALLEY_X1, ALLEY_X2 = -1962, -1335
NEONS = [NEON['pink'], NEON['cyan'], NEON['gold'], NEON['lime'], NEON['violet']]
# the buildings behind the street: x1, x2, roof y, wall colour
BUILDINGS = [(-1962, -1905, -300, 0x2a1e48), (-1905, -1790, -360, 0x1e1a3a), (-1790, -1690, -250, 0x302050),
             (-1690, -1575, -330, 0x221c42), (-1575, -1480, -280, 0x2c2250), (-1480, -1335, -190, 0x1c1838)]
arng = random.Random(404)
for (bx1, bx2, top, col) in BUILDINGS:
    wall = hexc(col)
    rect(bx1, top, bx2, 0, wall)
    rect(bx1, top, bx1 + 4, 0, lerpc(wall, (0, 0, 0), 0.4))
    rect(bx2 - 3, top, bx2, 0, lerpc(wall, (255, 90, 200), 0.35))  # the sunset's magenta on the sun side
    for y in range(int(top) + 6, 0, 7):  # brick courses
        for x in range(int(bx1) + 4 + (y // 7 % 2) * 6, int(bx2) - 3, 12):
            put(*P(x, y), lerpc(wall, (0, 0, 0), 0.25))
    rect(bx1 - 2, top - 6, bx2 + 2, top, lerpc(wall, (255, 255, 255), 0.12))  # parapet
    hline(bx1 - 2, bx2 + 2, top - 7, OUT)
    # windows (some lit: warm, cyan or pink; a few with someone in them)
    for wy in range(int(top) + 18, -78, 24):
        for wx in range(int(bx1) + 10, int(bx2) - 14, 18):
            r = arng.random()
            c = hexc(0x0e0c18) if r < 0.4 else [hexc(0xffd88a), hexc(0x7af0ff), hexc(0xff8ad8), hexc(0xffb060)][arng.randint(0, 3)]
            rect(wx - 1, wy - 1, wx + 11, wy + 15, OUT)
            rect(wx, wy, wx + 10, wy + 14, c)
            if r >= 0.4:
                glow(wx + 5, wy + 7, 12, c, 0.4)
                rect(wx, wy + 6, wx + 10, wy + 7, lerpc(c, (0, 0, 0), 0.35))
                if arng.random() < 0.18:  # a silhouette
                    disc(wx + 5, wy + 8, 2.5, hexc(0x14101e))
                    rect(wx + 2, wy + 11, wx + 9, wy + 14, hexc(0x14101e))
                if arng.random() < 0.15:  # a cat on the sill
                    rect(wx + 1, wy + 11, wx + 5, wy + 14, OUT)
                    put(*P(wx + 1, wy + 10), OUT)
                    put(*P(wx + 4, wy + 10), OUT)
            if arng.random() < 0.2:  # an AC unit
                rect(wx + 1, wy + 16, wx + 10, wy + 21, hexc(0x8a84b0))
                for k in range(3):
                    hline(wx + 2, wx + 9, wy + 17 + k * 1.5, hexc(0x5a5478))
            hline(wx - 2, wx + 12, wy + 15, hexc(0x5a5478))
    # on the roof: an antenna, a water tank or a dish
    kind = arng.randint(0, 2)
    rx = arng.uniform(bx1 + 15, bx2 - 25)
    if kind == 0:
        line(rx, top - 6, rx, top - 50, hexc(0x5a5478))
        line(rx - 8, top - 40, rx + 8, top - 40, hexc(0x5a5478))
        put(*P(rx, top - 51), NEON['pink'])
        glow(rx, top - 51, 6, NEON['pink'])
    elif kind == 1:
        rect(rx - 12, top - 40, rx + 12, top - 16, hexc(0x5a3a3a))
        poly([(rx - 14, top - 40), (rx + 14, top - 40), (rx, top - 52)], hexc(0x3a2a2a), OUT)
        for k in range(3):
            line(rx - 10 + k * 10, top - 16, rx - 12 + k * 12, top - 6, hexc(0x2a1a2a))
    else:
        d.pieslice([*P(rx - 12, top - 30), *P(rx + 12, top - 6)], 200, 340, fill=hexc(0xb0aac8), outline=OUT)
        line(rx, top - 18, rx + 6, top - 26, hexc(0x5a5478))
# a big billboard on the tallest roof
rect(-1890, -432, -1802, -372, hexc(0x14101e))
rect(-1888, -430, -1804, -374, hexc(0x2a1040))
poly([(-1862, -426), (-1848, -426), (-1856, -404), (-1844, -404), (-1866, -376), (-1858, -398), (-1870, -398)], NEON['gold'], OUT)
glow(-1858, -400, 30, NEON['gold'])
neon_text(-1824, -414, 'RE', NEON['pink'], 2)
neon_text(-1824, -398, 'BIRTH', NEON['cyan'], 1)
for x in (-1880, -1812):
    line(x, -372, x - 4, -360, hexc(0x5a5478), 2)
# fire escape stairs zigzagging down the tall building to the DJ balcony
for k in range(4):
    y0 = -340 + k * 56
    x0, x1_ = (-1898, -1800) if k % 2 == 0 else (-1800, -1898)
    rect(-1898, y0 + 46, -1798, y0 + 50, hexc(0x3a3654))
    hline(-1898, -1798, y0 + 32, hexc(0x8a84b0))
    for x in range(-1898, -1797, 14):
        rect(x, y0 + 32, x + 2, y0 + 48, hexc(0x5a5478))
    for t in range(0, 48, 4):
        xx = x0 + (x1_ - x0) * t / 48
        rect(xx, y0 + 50 + t * 0.12, xx + 6, y0 + 51 + t * 0.12, hexc(0x5a5478))
# wires across the alley with lanterns and string lights
string_lights(-1962, -220, -1690, -200, 24, NEONS)
string_lights(-1790, -160, -1480, -150, 20, NEONS)
string_lights(-1575, -240, -1335, -170, 18, NEONS)
for (x, y) in ((-1950, -190), (-1735, -182), (-1640, -175), (-1420, -150)):
    lantern(x, y, c=[hexc(0xffe0f0), NEON['pink'], hexc(0xc83a8a), hexc(0x6a1a4a)], chain=8)
# signs
blade_sign(-1902, -300, 'NEON', NEON['pink'], 2)
blade_sign(-1690, -310, 'OPEN', NEON['cyan'], 2)
blade_sign(-1488, -260, 'ARCADE', NEON['violet'], 1)
neon_text(-1745, -238, '24/7', NEON['lime'], 2)
neon_text(-1950, -250, 'NOODLES', NEON['gold'], 1)
# THE BIG SIGN on the low roof: NEON ALLEY on a lattice frame
metal_ledge(*LEDGES[1])
for x in range(-1466, -1340, 12):
    line(x, -190, x + 6, -232, hexc(0x3a3654))
    line(x + 6, -190, x, -232, hexc(0x3a3654))
rect(-1470, -264, -1340, -230, hexc(0x14101e))
rect(-1470, -264, -1340, -262, NEON['pink'])
rect(-1470, -232, -1340, -230, NEON['pink'])
neon_text(-1405, -258, 'NEON', NEON['cyan'], 2)
neon_text(-1405, -246, 'ALLEY', NEON['pink'], 2)
# under the sign: one bare fluorescent tube that has never stopped buzzing (stand still under it... - HUM's hints)
rect(-1384, -228, -1348, -222, hexc(0xa8a08a))
rect(-1382, -227, -1350, -223, hexc(0xfffbe0))
line(-1380, -230, -1380, -228, hexc(0x5a5478))
line(-1352, -230, -1352, -228, hexc(0x5a5478))
beam(-1366, -222, math.pi / 2, 34, 14, 26, hexc(0xfff6c0), 34)
glow(-1366, -225, 22, hexc(0xfff6c0), 1.0)
for k in range(3):
    line(-1392 - k * 3, -232 + k * 4, -1396 - k * 3, -234 + k * 4, hexc(0xfff6c0))
for k in range(9):  # bulbs round the frame
    for yy in (-266, -228):
        disc(-1466 + k * 15.5, yy, 1.5, NEON['gold'])
# the DJ balcony over the dance floor: decks, two speakers, a disco ball
metal_ledge(*LEDGES[0])
rect(-1806, -132, -1754, -110, hexc(0x14101e))
rect(-1804, -130, -1756, -126, hexc(0x3a3654))
for dx in (-1796, -1772):
    disc(dx, -130, 6, hexc(0x0a0a10))
    disc(dx, -130, 2, NEON['pink'])
neon_text(-1780, -122, 'DJ', NEON['cyan'], 1)
for sx in (-1846, -1728):
    rect(sx, -148, sx + 18, -110, hexc(0x14101e))
    disc(sx + 9, -136, 6, hexc(0x3a3654))
    disc(sx + 9, -136, 3, hexc(0x0a0a10))
    disc(sx + 9, -120, 4, hexc(0x3a3654))
    glow(sx + 9, -136, 14, NEON['violet'], 0.5)
line(-1780, -200, -1780, -64, hexc(0x8a84b0))
for i, c in enumerate(NEONS):
    beam(-1780, -56, math.pi / 2 + (i - 2) * 0.32, 70, 2, 20, c, 30)
disc(-1780, -56, 9, OUT)
for yy in range(-64, -47):
    for xx in range(-1788, -1771):
        if (xx + 1780) ** 2 + (yy + 56) ** 2 <= 64:
            put(*P(xx, yy), hexc(0xf0f0ff) if (xx // 3 + yy // 3) % 2 else hexc(0x9a96c0))
put(*P(-1783, -59), hexc(0xffffff))
# the dance floor: lit tiles on the street
for i, x in enumerate(range(-1844, -1716, 16)):
    c = NEONS[i % len(NEONS)]
    rect(x, -2, x + 14, 1, c)
    glow(x + 7, -2, 10, c, 0.6)
# the TRADING POST: a kiosk with its shutter rolled up, crates of swapped stuff, the swap-arrows sign
tx = -1610
rect(tx - 62, -98, tx + 62, 0, hexc(0x14101e))
rect(tx - 58, -94, tx + 58, -34, hexc(0x2a2450))
for k in range(5):  # the rolled-up shutter
    hline(tx - 60, tx + 60, -98 + k * 2, hexc(0x8a84b0) if k % 2 else hexc(0x5a5478))
for (sx, sy, c) in ((-50, -86, 0xff4aa8), (-30, -86, 0x3af0ff), (-10, -86, 0xffd040), (12, -86, 0xb46aff), (32, -86, 0xb4ff4a)):  # shelves of boxes
    rect(tx + sx, sy, tx + sx + 14, sy + 12, hexc(c))
    rect(tx + sx + 6, sy, tx + sx + 8, sy + 12, lerpc(hexc(c), (255, 255, 255), 0.5))
hline(tx - 56, tx + 56, -73, hexc(0x8a84b0))
for (sx, c) in ((-46, 0x3af0ff), (-20, 0xff4aa8), (8, 0xffd040), (34, 0xb46aff)):
    disc(tx + sx, -62, 6, hexc(c))
    disc(tx + sx - 2, -64, 2, hexc(0xffffff))
rect(tx - 62, -34, tx + 62, -24, hexc(0x5a3a6a))  # the counter
hline(tx - 62, tx + 62, -35, NEON['cyan'])
rect(tx - 62, -24, tx + 62, 0, hexc(0x3a2a4a))
for x in range(tx - 56, tx + 56, 14):
    rect(x, -20, x + 10, -4, hexc(0x2a1e3a))
# the sign: two arrows chasing each other and TRADE
rect(tx - 46, -136, tx + 46, -104, hexc(0x14101e))
neon_text(tx, -130, 'TRADE', NEON['cyan'], 2)
for (y, c, d0) in ((-116, NEON['pink'], 1), (-110, NEON['gold'], -1)):
    line(tx - 30, y, tx + 30, y, c, 2)
    ax = tx + 30 * d0
    poly([(ax, y - 4), (ax, y + 4), (ax + 6 * d0, y)], c)
glow(tx, -118, 40, NEON['cyan'], 0.6)
for cx2 in (tx - 80, tx + 76):  # crates
    rect(cx2 - 12, -22, cx2 + 12, 0, hexc(0x8a5a3a))
    rect(cx2 - 12, -22, cx2 + 12, -20, hexc(0xc8844a))
    line(cx2 - 12, -20, cx2 + 12, 0, hexc(0x5a3426))
    line(cx2 + 12, -20, cx2 - 12, 0, hexc(0x5a3426))
# vending machines, a dumpster, trash
for (vx, c) in ((-1522, NEON['pink']), (-1498, NEON['cyan'])):
    rect(vx, -50, vx + 22, 0, hexc(0x14101e))
    rect(vx + 2, -48, vx + 15, -18, lerpc(c, (255, 255, 255), 0.4))
    for k in range(4):
        for j in range(3):
            disc(vx + 5 + j * 4, -43 + k * 7, 1.5, NEONS[(k + j) % 5])
    rect(vx + 16, -44, vx + 20, -36, hexc(0x5a5478))
    rect(vx + 3, -12, vx + 15, -6, OUT)
    glow(vx + 9, -32, 22, c, 0.6)
rect(-1895, -26, -1858, 0, hexc(0x2a6a5a))
rect(-1897, -30, -1856, -24, hexc(0x3a8a7a))
for k in range(4):
    line(-1890 + k * 9, -24, -1890 + k * 9, -2, hexc(0x1e4a40))
rect(-1878, -36, -1866, -30, hexc(0x14101e))  # a cat on it
disc(-1866, -38, 3, hexc(0x14101e))
put(*P(-1868, -42), hexc(0x14101e))
put(*P(-1864, -42), hexc(0x14101e))
put(*P(-1867, -38), NEON['lime'])
put(*P(-1865, -38), NEON['lime'])
line(-1878, -34, -1884, -42, hexc(0x14101e))
# GRAFFITI on the first building: tags, splashes, and an eye over the grate with KNEEL under it (the secret's hint)
for _ in range(14):
    gx, gy = arng.uniform(-1958, -1912), arng.uniform(-140, -90)
    c = NEONS[arng.randint(0, 4)]
    for k in range(arng.randint(8, 18)):
        put(*P(gx + k * 1.6, gy + math.sin(k * 0.9 + gx) * 4), c)
        put(*P(gx + k * 1.6, gy + 1 + math.sin(k * 0.9 + gx) * 4), c)
d.ellipse([*P(-1946, -78), *P(-1904, -56)], outline=NEON['lime'], width=2)
disc(-1925, -67, 6, NEON['lime'])
disc(-1925, -67, 3, hexc(0x0a0a10))
for k in range(5):
    line(-1940 + k * 7, -78, -1942 + k * 8, -84, NEON['lime'])
text(-1925, -48, 'KNEEL', NEON['lime'], 1, shadow=hexc(0x0a0a10))
for k in range(3):
    put(*P(-1925, -38 + k * 4), NEON['lime'])
poly([(-1929, -28), (-1921, -28), (-1925, -22)], NEON['lime'])
# the sewer grate (the way down), steam curling out of it, a faint glow under the bars
gx1, gx2 = GRATE['x'] - GRATE['w'] / 2, GRATE['x'] + GRATE['w'] / 2
rect(gx1 - 1, -1, gx2 + 1, 3, OUT)
rect(gx1, 0, gx2, 2, hexc(0x0a0a10))
for x in range(int(gx1) + 2, int(gx2), 4):
    rect(x, 0, x + 2, 2, hexc(0x5a5478))
glow(GRATE['x'], 0, 20, hexc(0x5aff8a), 0.5)
for k in range(4):
    disc(GRATE['x'] + 8 + math.sin(k * 1.7) * 4, -5 - k * 6, 2 + k * 0.6, (220, 255, 230, 60 - k * 12))
# puddles on the street reflecting the signs
for (px1, px2, c) in ((-1700, -1660, NEON['cyan']), (-1560, -1530, NEON['pink']), (-1440, -1395, NEON['gold'])):
    rect(px1, 0, px2, 2, lerpc(c, (20, 20, 40), 0.5))
    for x in range(int(px1), int(px2), 3):
        put(*P(x, 1), lerpc(c, (255, 255, 255), 0.3))
# neon rain over the whole alley
for _ in range(500):
    x, y = arng.uniform(ALLEY_X1, ALLEY_X2), arng.uniform(-560, -4)
    L = arng.randint(4, 9)
    c = (190, 220, 255, 90) if arng.random() < 0.8 else (*NEONS[arng.randint(0, 4)][:3], 120)
    for k in range(L):
        put(*P(x - k * 0.3, y + k), c)
# the alley's mouth by the bridge: an arch of lights
for k in range(22):
    a = math.pi + k / 21 * math.pi
    disc(-1352 + math.cos(a) * 26, -100 + math.sin(a) * 40, 1.5, NEONS[k % 5])
rect(-1380, -100, -1376, 0, hexc(0x3a3654))
rect(-1328, -100, -1324, 0, hexc(0x3a3654))

# ---------------------------------------------------------------- the ARENA isle: a colosseum wall with a cheering crowd, spotlights, three gates
WALL = [hexc(0xc8b8d8), hexc(0xa898c0), hexc(0x7a6a98), hexc(0x524270)]
crowd_cols = [hexc(c) for c in (0xff6a6a, 0x6ac8ff, 0xffd56a, 0x9aff6a, 0xff8ae8, 0xffffff, 0xb46aff, 0xff9a3a)]
for (lx, ang) in ((560, -1.15), (1240, -1.99), (700, -1.35), (1100, -1.79)):  # spotlights sweeping the sky (behind the wall)
    beam(lx, -186, ang, 420, 4, 46, hexc(0xfff4c0), 20)
rect(540, -186, 1262, 0, WALL[1])
rect(540, -186, 1262, -178, WALL[0])
hline(540, 1262, -187, OUT)
for tier, (y1, y2) in enumerate(((-170, -120), (-110, -60))):  # two tiers of arches with the crowd inside
    for x in range(552, 1250, 34):
        rect(x, y1, x + 24, y2, WALL[3])
        d.pieslice([*P(x, y1 - 12), *P(x + 24, y1 + 12)], 180, 360, fill=WALL[3])
        for k in range(4):  # heads and raised arms
            hx = x + 4 + k * 5
            hy = y2 - 10 - (k % 2) * 3
            c = crowd_cols[(x // 34 + k + tier) % len(crowd_cols)]
            rect(hx - 2, hy + 3, hx + 3, y2, c)
            disc(hx, hy, 2, hexc(0xf0c8a0) if (k + x) % 3 else hexc(0x8a5a3a))
            if (x + k) % 5 == 0:
                rect(hx + 2, hy - 7, hx + 3, hy, c)
        rect(x + 24, y1 - 12, x + 34, y2, WALL[1])
        rect(x + 30, y1 - 12, x + 34, y2, WALL[0])
    hline(540, 1262, y2, WALL[2])
    rect(540, y2, 1262, y2 + 6, WALL[0])
    bunting(545, y2 + 6, 1258, y2 + 6, 6, [hexc(0xff5a8a), hexc(0xffd040), hexc(0x5ad0ff)])
for x in range(540, 1262, 12):  # battlements
    rect(x, -196, x + 7, -186, WALL[0])
    rect(x + 5, -196, x + 7, -186, WALL[2])
for (lx, ang) in ((560, -1.15), (1240, -1.99), (700, -1.35), (1100, -1.79)):  # the spotlight housings on the wall
    rect(lx - 6, -206, lx + 6, -194, hexc(0x2a2a40))
    disc(lx + math.cos(ang) * 5, -200 + math.sin(ang) * 5, 4, hexc(0xfffbe0))
for pad in PADS:
    gx, col = pad['x'], pad['color']
    gw, gh = 100, 150
    stone, stone2, stone3 = hexc(0x6a7090), hexc(0x4a5070), hexc(0x9aa0c8)
    colc = (*col, 255)
    bright = tuple(min(255, v + 90) for v in col) + (255,)
    # the portal inside the arch: a dark swirl ringed in the gate's colour
    half0 = gw / 2 - 12
    for yy in range(-gh + 20, 0):
        t = (yy + gh) / gh
        half = half0
        if yy < -gh + 20 + half0:
            dy2 = (-gh + 20 + half0) - yy
            half = math.sqrt(max(0, half0 * half0 - dy2 * dy2))
        for xx in range(int(gx - half), int(gx + half)):
            q = abs(xx - gx) / max(1, half)
            k = 0.35 + 0.65 * q ** 2
            c = lerpc((20, 14, 40), col, k)
            if dith(q, xx, yy) and q > 0.7:
                c = bright
            put(*P(xx, yy), c)
    for s in range(3):  # swirl arms
        for i in range(60):
            a = s * 2.09 + i * 0.12
            r = 4 + i * 0.55
            put(*P(gx + math.cos(a) * r, -66 + math.sin(a) * r * 1.5), bright)
    for _ in range(30):
        a, r = rng.uniform(0, 6.28), rng.uniform(4, 36)
        put(*P(gx + math.cos(a) * r, -66 + math.sin(a) * r * 1.5), (255, 255, 255, 220))
    glow(gx, -66, 70, col, 0.8)
    # pillars with a light strip, the arch, the keystone gem, a plaque with the mode's name
    for sx in (-1, 1):
        px1 = gx - gw / 2 if sx < 0 else gx + gw / 2 - 14
        rect(px1, -gh + 40, px1 + 14, 0, stone)
        rect(px1 + 10, -gh + 40, px1 + 14, 0, stone2)
        rect(px1, -gh + 40, px1 + 3, 0, stone3)
        rect(px1 + 6, -gh + 50, px1 + 8, -10, colc)
        rect(px1 - 3, -8, px1 + 17, 0, stone2)
        rect(px1 - 3, -gh + 34, px1 + 17, -gh + 40, stone2)
    acy = -gh + 40
    for yy in range(int(acy - gw / 2), int(acy) + 1):
        for xx in range(int(gx - gw / 2), int(gx + gw / 2) + 1):
            dd = math.hypot(xx - gx, yy - acy)
            if gw / 2 - 12 <= dd <= gw / 2:
                c = stone if dd < gw / 2 - 3 else (stone2 if xx < gx else stone3)
                if int(math.degrees(math.atan2(yy - acy, xx - gx))) % 18 == 0:
                    c = stone2
                put(*P(xx, yy), c)
            elif gw / 2 < dd <= gw / 2 + 1:
                put(*P(xx, yy), OUT)
    poly([(gx - 10, -gh - 10), (gx, -gh - 24), (gx + 10, -gh - 10), (gx, -gh + 2)], colc, OUT)
    poly([(gx - 5, -gh - 10), (gx, -gh - 18), (gx, -gh - 10)], bright)
    glow(gx, -gh - 10, 26, col)
    pw = max(32, len(pad['name']) * 4 + 6)
    rect(gx - pw, -gh - 48, gx + pw, -gh - 30, hexc(0x2a2a44))
    rect(gx - pw + 2, -gh - 46, gx + pw - 2, -gh - 32, hexc(0x3a3a5a))
    hline(gx - pw, gx + pw, -gh - 49, GOLD[1])
    text(gx, -gh - 44, pad['name'], bright, scale=2, shadow=OUT)
    rect(gx - 1, -gh - 30, gx + 1, -gh - 22, hexc(0x2a2a44))
for bxp in (760, 1000, 545, 1255):
    banner(bxp, 0, 120, hexc(0xff5a8a) if bxp % 3 else hexc(0x5ad0ff), emblem=hexc(0xffd040))
for x in (580, 700, 820, 940, 1060, 1180):  # braziers on the arena floor between the gates
    if any(abs(x - p['x']) < 60 for p in PADS):
        continue
    rect(x - 2, -22, x + 2, 0, hexc(0x3a3040))
    rect(x - 8, -28, x + 8, -22, GOLD[2])
    for (r, c) in ((7, 0xff5a1a), (5, 0xffb040), (2, 0xfff0a0)):
        poly([(x - r, -28), (x + r, -28), (x, -28 - r * 3)], hexc(c))
    glow(x, -36, 20, (255, 160, 60))

# ---------------------------------------------------------------- the clouds above, and what stands on them
for c in CLOUDS:
    cloud(c['x1'], c['x2'], c['y'], big=c['kind'] in ('hall', 'rift', 'classic'))
    cx, y = (c['x1'] + c['x2']) / 2, c['y']
    if c['kind'] == 'shop':
        # a bazaar tent: striped dome roof with a pennant, lanterns, a rug, a potion shelf and a counter of coins
        glow(cx, y - 56, 70, WARM[1])
        for i in range(12):  # dome stripes
            x0 = cx - 70 + i * 11.66
            col = hexc(0xff5a5a) if i % 2 else hexc(0xfff4e8)
            d.polygon([P(x0, y - 72), P(x0 + 11.66, y - 72), P(cx + (x0 + 11.66 - cx) * 0.3, y - 104), P(cx + (x0 - cx) * 0.3, y - 104)], fill=col)
            d.pieslice([*P(x0, y - 79), *P(x0 + 11.66, y - 65)], 0, 180, fill=col)
        d.pieslice([*P(cx - 22, y - 120), *P(cx + 22, y - 88)], 180, 360, fill=hexc(0xff5a5a), outline=OUT)
        line(cx - 70, y - 72, cx + 70, y - 72, hexc(0xb83a3a), 2)
        rect(cx - 1, y - 136, cx + 1, y - 118, hexc(0x3a2030))
        poly([(cx + 1, y - 136), (cx + 16, y - 132), (cx + 1, y - 128)], hexc(0xffd040), OUT)
        disc(cx, y - 118, 3, GOLD[1])
        for sx in (-62, 62):
            rect(cx + sx - 2, y - 72, cx + sx + 2, y, hexc(0x5a3426))
        rect(cx - 56, y - 66, cx + 56, y - 28, hexc(0x5a2a3a))  # back wall and shelf
        for k in range(7):
            disc(cx - 48 + k * 16, y - 54, 4, [hexc(0x6aff9a), hexc(0xff6ab8), hexc(0x6ac8ff), hexc(0xffd040)][k % 4])
            rect(cx - 49 + k * 16, y - 62, cx - 47 + k * 16, y - 58, hexc(0xe0e0f0))
        hline(cx - 56, cx + 56, y - 48, hexc(0x8a5a3a))
        for k in range(6):  # a patterned rug hanging on the wall
            rect(cx - 30 + k * 10, y - 46, cx - 22 + k * 10, y - 30, hexc(0xc83a3a) if k % 2 else hexc(0xffb040))
        rect(cx - 52, y - 26, cx + 52, y, hexc(0x9a5a2e))
        rect(cx - 52, y - 26, cx + 52, y - 22, hexc(0xc8844a))
        for x in range(int(cx - 48), int(cx + 48), 12):
            rect(x, y - 18, x + 6, y - 6, hexc(0x7a4422))
        for i in range(6):
            for k in range(1 + i % 3):
                d.ellipse([*P(cx - 42 + i * 15, y - 33 - k * 4), *P(cx - 32 + i * 15, y - 27 - k * 4)], fill=GOLD[1], outline=GOLD[3])
        lantern(cx - 62, y - 62)
        lantern(cx + 62, y - 62)
    elif c['kind'] == 'pass':
        # an art-deco tower: stepped gold, a sunburst window, a beacon star, a banner
        glow(cx, y - 120, 80, (255, 220, 120))
        for i in range(10):
            beam(cx, y - 140, -math.pi / 2 + (i - 4.5) * 0.3, 90, 2, 14, hexc(0xfff0a0), 24)
        for (w2, top) in ((34, -96), (26, -118), (16, -136)):
            rect(cx - w2, y + top, cx + w2, y, GOLD[1])
            rect(cx - w2, y + top, cx - w2 + 5, y, GOLD[0])
            rect(cx + w2 - 5, y + top, cx + w2, y, GOLD[2])
            hline(cx - w2, cx + w2, y + top, OUT)
            rect(cx - w2 - 2, y + top, cx + w2 + 2, y + top + 3, GOLD[3])
        for x in range(int(cx - 30), int(cx + 30), 6):
            rect(x, y - 92, x + 2, y - 4, GOLD[2])
        d.pieslice([*P(cx - 20, y - 86), *P(cx + 20, y - 46)], 180, 360, fill=hexc(0x3a2a6a), outline=OUT)
        rect(cx - 20, y - 66, cx + 20, y - 30, hexc(0x3a2a6a))
        for k in range(7):
            a = math.pi + (k + 0.5) / 7 * math.pi
            line(cx, y - 66, cx + math.cos(a) * 18, y - 66 + math.sin(a) * 18, GOLD[1])
        for i in range(3):
            rect(cx - 16, y - 60 + i * 10, cx + 16, y - 56 + i * 10, hexc(0xffe49a) if i == 0 else hexc(0x7a6ab8))
        star(cx, y - 148, 13, 5, [GOLD[1], GOLD[0], hexc(0xffffff)])
        banner(cx + 44, y, 120, hexc(0xffcc44), emblem=hexc(0xc84a3a))
        banner(cx - 46, y, 100, hexc(0xb46aff), emblem=GOLD[1])
    elif c['kind'] == 'rift':
        rift(cx, y)
    elif c['kind'] == 'classic':
        # CLASSIC MODE: a gold champion statue under a laurel arch on a sunburst, two flame bowls
        for i in range(16):
            beam(cx, y - 60, i / 16 * 2 * math.pi, 110, 2, 18, hexc(0xffe080), 18)
        glow(cx, y - 60, 80, (255, 220, 120))
        rect(cx - 26, y - 22, cx + 26, y, hexc(0x5a3a18))
        rect(cx - 30, y - 26, cx + 30, y - 20, GOLD[1])
        hline(cx - 30, cx + 30, y - 27, GOLD[3])
        rect(cx - 18, y - 14, cx + 18, y - 8, GOLD[2])
        d.ellipse([*P(cx - 8, y - 78), *P(cx + 8, y - 62)], fill=GOLD[2], outline=OUT)
        d.polygon([P(cx - 12, y - 62), P(cx + 12, y - 62), P(cx + 9, y - 42), P(cx - 9, y - 42)], fill=GOLD[1], outline=OUT)
        d.polygon([P(cx - 9, y - 42), P(cx - 2, y - 42), P(cx - 5, y - 26), P(cx - 12, y - 26)], fill=GOLD[1], outline=OUT)
        d.polygon([P(cx + 2, y - 42), P(cx + 9, y - 42), P(cx + 12, y - 26), P(cx + 5, y - 26)], fill=GOLD[1], outline=OUT)
        d.polygon([P(cx + 10, y - 60), P(cx + 15, y - 62), P(cx + 22, y - 86), P(cx + 16, y - 88)], fill=GOLD[2], outline=OUT)
        d.ellipse([*P(cx + 14, y - 96), *P(cx + 25, y - 85)], fill=GOLD[3], outline=OUT)
        d.polygon([P(cx - 10, y - 60), P(cx - 15, y - 60), P(cx - 20, y - 44), P(cx - 14, y - 42)], fill=GOLD[1], outline=OUT)
        line(cx - 4, y - 74, cx - 4, y - 66, GOLD[0])
        for i in range(17):
            a = math.pi + i / 16 * math.pi
            lx, ly = cx + math.cos(a) * 54, y - 52 + math.sin(a) * 54
            d.ellipse([*P(lx - 6, ly - 3), *P(lx + 6, ly + 3)], fill=hexc(0x5ac04a) if i % 2 else hexc(0x3f8a2e), outline=OUT)
        for fx in (cx - 58, cx + 58):
            rect(fx - 3, y - 30, fx + 3, y, hexc(0x4a3a2a))
            rect(fx - 9, y - 36, fx + 9, y - 30, GOLD[1])
            for (r, c2) in ((8, 0xff5a1a), (5, 0xffb040), (2, 0xfff0a0)):
                poly([(fx - r, y - 36), (fx + r, y - 36), (fx, y - 36 - r * 3)], hexc(c2))
            glow(fx, y - 44, 22, (255, 160, 60))
    elif c['kind'] == 'hall':
        # the HALL OF CHAMPIONS balcony: red curtains, a marble arch, the champions' board, trophies on plinths
        rect(cx - 86, y - 120, cx + 86, y - 4, hexc(0x2a1a3a))
        for sx in (-1, 1):  # curtains
            for k in range(6):
                x = cx + sx * (86 - k * 5)
                rect(min(x, x - sx * 5), y - 116, max(x, x - sx * 5), y - 4 - (5 - k) * 6, hexc(0xc83a4a) if k % 2 else hexc(0x9a2a3a))
        rect(cx - 64, y - 104, cx + 64, y - 34, hexc(0x2a2040))
        rect(cx - 60, y - 100, cx + 60, y - 38, hexc(0x3a2c5a))
        for k in range(4):
            rect(cx - 52, y - 92 + k * 14, cx + 52, y - 86 + k * 14, GOLD[1] if k == 0 else hexc(0x6a5a9a))
        hline(cx - 64, cx + 64, y - 105, GOLD[1])
        for x in (cx - 90, cx + 82):
            rect(x, y - 130, x + 8, y, MARBLE[1])
            rect(x + 6, y - 130, x + 8, y, MARBLE[3])
        rect(cx - 94, y - 136, cx + 94, y - 128, MARBLE[0])
        hline(cx - 94, cx + 94, y - 137, GOLD[1])
        poly([(cx - 30, y - 137), (cx + 30, y - 137), (cx, y - 156)], MARBLE[0], OUT)
        star(cx, y - 145, 6, 2.5, [GOLD[1], GOLD[0], hexc(0xffffff)])
        for k, tx in enumerate((cx - 44, cx, cx + 44)):  # trophies: gold, silver, bronze
            col = [GOLD, [hexc(0xffffff), hexc(0xd8e0f0), hexc(0xa0a8c0), hexc(0x6a7090)], [hexc(0xffd0a0), hexc(0xd8905a), hexc(0xa0602a), hexc(0x6a3a14)]][k]
            rect(tx - 8, y - 18, tx + 8, y, MARBLE[1])
            rect(tx - 9, y - 20, tx + 9, y - 17, GOLD[2])
            rect(tx - 3, y - 26, tx + 3, y - 20, col[2])
            d.pieslice([*P(tx - 9, y - 44), *P(tx + 9, y - 22)], 0, 180, fill=col[1], outline=OUT)
            rect(tx - 9, y - 34, tx + 9, y - 33, col[1])
            put(*P(tx - 4, y - 30), col[0])
            glow(tx, y - 32, 14, col[1][:3])
        bunting(cx - 86, y - 120, cx + 86, y - 120, 10, [hexc(0xffd040), hexc(0xc83a4a), hexc(0xffffff)])

# fireflies and floating sparkles over the whole city (not over the breach)
for _ in range(260):
    x, y = rng.uniform(X0 + 20, 1400), rng.uniform(-420, 220)
    c = [hexc(0xfff4a0), hexc(0xffd0ff), hexc(0xc0ffff)][rng.randint(0, 2)]
    put(*P(x, y), c)
    if rng.random() < 0.2:
        for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            put(*P(x + ox, y + oy), (*c[:3], 140))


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


# --- the breach TEARS HOLES IN REALITY around it: jagged rips in the sky, the rock and the arena's wall, the world
# peeling back at the edges like burnt paper, a void inside with stars, static, staring eyes and things reaching through;
# scanline glitches and torn-off chunks of the scenery drifting toward the portal
def glitch_band(cx, cy, w, h, n, rr):
    """Shift `n` thin horizontal slices of what's already painted round (cx, cy) sideways, with a red/cyan split."""
    for _ in range(n):
        y = int(cy + rr.uniform(-h, h))
        x1 = int(cx + rr.uniform(-w, 0))
        x2 = int(x1 + rr.uniform(w * 0.4, w * 1.4))
        sh = rr.choice((-1, 1)) * rr.randint(3, 12)
        th = rr.randint(1, 4)
        a, b = P(x1, y)
        e, f = P(x2, y + th)
        a, e = max(0, a), min(W, e)
        if e - a < 4 or b < 0 or f > H:
            continue
        strip = img.crop((a, b, e, f))
        img.paste(strip, (a + sh, b), strip)
        for xx in range(a, e, 3):
            if 0 <= xx + sh < W and px[xx, b][3] > 200:
                put(xx + sh, b, (255, 40, 80, 150) if sh > 0 else (60, 240, 255, 150))


def void_eye(x, y, s, rr):
    """An eye staring out of the void: a pale almond, a red iris, a slit pupil, veins."""
    d.ellipse([*P(x - 7 * s, y - 3.5 * s), *P(x + 7 * s, y + 3.5 * s)], fill=hexc(0xf4e8e0), outline=OUT)
    for _ in range(int(3 * s)):
        a = rr.uniform(0, 6.28)
        line(x + math.cos(a) * 6 * s, y + math.sin(a) * 2.6 * s, x + math.cos(a) * 3 * s, y + math.sin(a) * 1.5 * s, hexc(0xd83a4a))
    disc(x, y, 2.6 * s, hexc(0xd8102a))
    disc(x, y, 1.6 * s, hexc(0xff4a3a))
    rect(x - 0.5 * s, y - 2.4 * s, x + 0.5 * s + 1, y + 2.4 * s, hexc(0x0a0004))
    put(*P(x - s, y - s), hexc(0xffffff))


def reality_hole(cx, cy, w, h, tilt, seed, eyes=2, hand=False, teeth=False):
    """A tear in the world at (cx, cy): `w` x `h` (h = its length), leaning by `tilt` radians. Burnt peeling edges, a
    void with stars and static, eyes, and optionally a long-fingered hand reaching out or a row of teeth along the rim."""
    rr = random.Random(seed)
    ca, sa = math.cos(tilt), math.sin(tilt)
    rot = lambda u, v: (cx + u * ca - v * sa, cy + u * sa + v * ca)
    left, right = [], []
    n = 22
    for j in range(n + 1):
        t = j / n
        v = -h / 2 + t * h
        half = w / 2 * math.sin(t * math.pi) ** 0.8
        jag = rr.uniform(-1, 1) * w * 0.16 if 0 < j < n else 0
        left.append(rot(-half + jag, v))
        right.append(rot(half + jag * 0.5 + rr.uniform(-1, 1) * w * 0.1, v))
    outline = left + right[::-1]
    grow = lambda k: [(cx + (x - cx) * k, cy + (y - cy) * k) for (x, y) in outline]
    glow(cx, cy, max(w, h) * 0.8, (255, 30, 70), 0.7)
    poly(grow(1.14), hexc(0x5a0a1e, 170))   # scorched halo
    poly(grow(1.08), hexc(0xff3a2a))   # burning edge
    poly(grow(1.04), hexc(0xffd080))
    poly(grow(1.01), OUT)
    poly(outline, hexc(0x07020c))
    poly(grow(0.7), hexc(0x12041e))
    poly(grow(0.4), hexc(0x1e0630))
    # inside: stars, static, a far red swirl
    lay = Image.new('L', (W, H), 0)
    ImageDraw.Draw(lay).polygon([P(x, y) for (x, y) in outline], fill=255)
    mpx = lay.load()
    bx0, bx1 = int(cx - max(w, h)), int(cx + max(w, h))
    for _ in range(int(w * h / 18)):
        x, y = rr.uniform(bx0, bx1), rr.uniform(cy - h / 2, cy + h / 2)
        q = P(x, y)
        if 0 <= q[0] < W and 0 <= q[1] < H and mpx[q[0], q[1]]:
            r = rr.random()
            put(*q, hexc(0xffffff) if r < 0.25 else (hexc(0x5a2a7a) if r < 0.7 else hexc(0xff3a6a)))
    for k in range(40):
        a = k * 0.4
        x, y = cx + math.cos(a) * k * 0.25 * w / 20, cy + math.sin(a) * k * 0.25 * w / 20
        q = P(x, y)
        if 0 <= q[0] < W and 0 <= q[1] < H and mpx[q[0], q[1]]:
            put(*q, hexc(0x8a1030))
    for k in range(eyes):
        ex, ey = rot(rr.uniform(-w * 0.1, w * 0.1), (k - (eyes - 1) / 2) * h / (eyes + 0.6))
        void_eye(ex, ey, max(0.9, w / 30), rr)
    if teeth:  # a row of crooked teeth along both lips: the tear is a mouth
        for side in (left, right):
            for j in range(2, n - 1, 2):
                (x, y) = side[j]
                ix, iy = cx + (x - cx) * 0.78, cy + (y - cy) * 0.78
                poly([(x, y - 2), (x, y + 2), (ix, iy)], hexc(0xf0e0c8), OUT)
    if hand:  # a thin grey hand with long fingers reaching out over the edge
        hx, hy = rot(w * 0.1, h * 0.12)
        ex, ey = rot(w * 1.05, -h * 0.05)
        line(hx, hy, ex, ey, OUT, 7)
        line(hx, hy, ex, ey, hexc(0x7a7088), 5)
        line(hx, hy - 1, ex, ey - 1, hexc(0xa8a0b8), 1)
        for f in range(4):
            a = tilt - 0.9 + f * 0.45
            fx, fy = ex + math.cos(a) * 9, ey + math.sin(a) * 9
            tx, ty = fx + math.cos(a + 0.5) * 12, fy + math.sin(a + 0.5) * 12
            line(ex, ey, fx, fy, OUT, 4)
            line(fx, fy, tx, ty, OUT, 3)
            line(ex, ey, fx, fy, hexc(0x8a8098), 2)
            line(fx, fy, tx, ty, hexc(0x8a8098), 1)
            put(*P(tx, ty), hexc(0x2a1a22))
        disc(ex, ey, 5, OUT)
        disc(ex, ey, 4, hexc(0x8a8098))
    # flaps of the world curling in over the hole: the back of reality is grey and blank, burnt at the tip
    for j in rr.sample(range(3, n - 2), 3):
        side = left if rr.random() < 0.5 else right
        (x, y) = side[j]
        (x2, y2) = side[j + 2]
        ix, iy = cx + ((x + x2) / 2 - cx) * 0.35, cy + ((y + y2) / 2 - cy) * 0.35
        poly([(x, y), (x2, y2), (ix, iy)], hexc(0xd8d0dc), OUT)
        poly([(x2, y2), ((x + x2) / 2, (y + y2) / 2), (ix, iy)], hexc(0xa8a0b4))
        for k in range(4):
            q = 0.7 + k * 0.08
            put(*P(x + (ix - x) * q, y + (iy - y) * q), hexc(0xff6a2a) if k < 3 else hexc(0x2a0a14))
    # cracks of red light running out of it
    for _ in range(6):
        a = rr.uniform(0, 6.28)
        x, y = rot(math.cos(a) * w * 0.55, math.sin(a) * h * 0.5)
        for _s in range(rr.randint(3, 7)):
            a += rr.uniform(-0.5, 0.5)
            nx2, ny2 = x + math.cos(a) * 7, y + math.sin(a) * 7
            line(x, y, nx2, ny2, hexc(0xff3a4a))
            x, y = nx2, ny2
    glitch_band(cx, cy, w * 1.6, h * 0.7, 10, rr)


def torn_chunk(sx, sy, s, dx, dy, ang_seed):
    """A square of the painted world ripped out at (sx, sy) and drifting off to (sx+dx, sy+dy), leaving a void."""
    rr = random.Random(ang_seed)
    a, b = P(sx, sy)
    chunk = img.crop((a, b, a + s, b + s)).rotate(rr.uniform(-35, 35), expand=True, resample=Image.NEAREST)
    poly([(sx, sy), (sx + s, sy + rr.uniform(-3, 3)), (sx + s + rr.uniform(-3, 3), sy + s), (sx, sy + s)], hexc(0x07020c), hexc(0xff3a2a))
    void_eye(sx + s / 2, sy + s / 2, 0.6, rr) if s > 14 else None
    q = P(sx + dx, sy + dy)
    edge = Image.new('RGBA', chunk.size, (0, 0, 0, 0))
    edge.paste((255, 70, 40, 255), (0, 0), chunk.split()[3])
    img.alpha_composite(edge, (q[0] - 1, q[1] - 1))
    img.alpha_composite(chunk, q)


# the holes, from the portal outward: above it, round it, through the island's rock, over the bridge, into the arena
reality_hole(1545, -390, 62, 170, 0.3, 501, eyes=2, hand=True)
reality_hole(1930, -350, 50, 140, -0.35, 502, eyes=2)
reality_hole(2020, -150, 44, 120, 0.12, 503, eyes=1, teeth=True)
reality_hole(1470, -200, 38, 96, -0.5, 504, eyes=1)
reality_hole(1655, 130, 70, 190, 1.4, 505, eyes=3, teeth=True)
reality_hole(1900, 150, 40, 110, 0.9, 506, eyes=1, hand=True)
reality_hole(1360, -140, 30, 80, 0.2, 507, eyes=1)
reality_hole(1205, -112, 24, 64, -0.25, 508, eyes=1)
reality_hole(1470, 200, 30, 80, 1.1, 509, eyes=1)
for (sx, sy, s, dx, dy, k) in ((1232, -170, 24, 80, -60, 1), (1170, 50, 22, 140, -40, 2), (1560, 50, 28, 70, -150, 3),
                               (1975, 50, 24, -110, -170, 4), (1300, 100, 20, 170, -80, 5), (1700, 70, 22, -20, -110, 6)):
    torn_chunk(sx, sy, s, dx, dy, k)

# ---------------------------------------------------------------- the sky: GOLDEN DUSK
# a dithered gradient from deep indigo to magenta and peach, a ringed planet, a low sun with rays, an aurora, stars,
# a far floating city with lit windows, a sea of dusk clouds below
sky = Image.new('RGBA', (640, 360))
spx = sky.load()
sd = ImageDraw.Draw(sky)
STOPS = [(0, 0x1a1040), (70, 0x2e1a66), (130, 0x5a2a8a), (180, 0xa8448e), (220, 0xe8708a), (250, 0xffa878), (272, 0xffd890), (360, 0xffe8b0)]
for y in range(360):
    for i in range(len(STOPS) - 1):
        if STOPS[i][0] <= y < STOPS[i + 1][0] or i == len(STOPS) - 2:
            y0, c0 = STOPS[i]
            y1, c1 = STOPS[i + 1]
            break
    k = min(1, max(0, (y - y0) / max(1, y1 - y0)))
    a, b = hexc(c0), hexc(c1)
    # 4 hard bands per stop, dithered where they meet
    kb = math.floor(k * 4) / 4
    for x in range(640):
        kk = kb + (0.25 if dith((k - kb) * 4, x, y) else 0)
        spx[x, y] = lerpc(a, b, min(1, kk))
srng = random.Random(3)
for _ in range(220):  # stars, thinning toward the horizon
    x, y = srng.randrange(640), int(srng.random() ** 1.8 * 200)
    c = (255, 255, 255, 255) if srng.random() < 0.3 else (255, 220, 255, 255)
    spx[x, y] = c
    if srng.random() < 0.06:
        for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= x + ox < 640 and 0 <= y + oy < 360:
                spx[x + ox, y + oy] = (255, 240, 255, 255)


def sput(x, y, c):
    x, y = int(x), int(y)
    if 0 <= x < 640 and 0 <= y < 360:
        o = spx[x, y]
        al = c[3] / 255 if len(c) == 4 else 1
        spx[x, y] = (int(o[0] * (1 - al) + c[0] * al), int(o[1] * (1 - al) + c[1] * al), int(o[2] * (1 - al) + c[2] * al), 255)


# the aurora: two ribbons of green and pink curtains
for (base, col, amp, ph) in ((60, (110, 255, 190), 18, 0.0), (86, (255, 120, 220), 14, 1.7)):
    for x in range(640):
        yc = base + math.sin(x * 0.012 + ph) * amp + math.sin(x * 0.041 + ph) * 6
        for dy in range(40):
            al = int(70 * (1 - dy / 40) * (0.6 + 0.4 * math.sin(x * 0.09 + ph * 3)))
            if al > 0 and (dy < 30 or dith(0.5, x, dy)):
                sput(x, yc + dy, (*col, al))
# the ringed planet
pcx, pcy, pr = 120, 92, 34
for r, al in ((pr + 18, 30), (pr + 9, 50)):
    for yy in range(pcy - r, pcy + r + 1):
        for xx in range(pcx - r, pcx + r + 1):
            if (xx - pcx) ** 2 + (yy - pcy) ** 2 <= r * r:
                sput(xx, yy, (200, 140, 255, al // 2))
for yy in range(pcy - pr, pcy + pr + 1):
    for xx in range(pcx - pr, pcx + pr + 1):
        dx, dy = xx - pcx, yy - pcy
        if dx * dx + dy * dy <= pr * pr:
            band = (dy + 3 * math.sin(dx * 0.2)) // 7
            c = [0xc890ff, 0xa870e8, 0xe0b0ff, 0x9058d0][int(band) % 4]
            lit = (dx * 0.6 - dy * 0.4) / pr  # lit from the sun (right, low)
            cc = hexc(c)
            if lit < -0.25 and dith(min(1, (-lit - 0.25) * 2), xx, yy):
                cc = hexc(0x4a2a7a)
            elif lit > 0.45 and dith(min(1, (lit - 0.45) * 2.5), xx, yy):
                cc = hexc(0xf0d0ff)
            spx[xx, yy] = cc
for t in range(720):  # the ring, tilted
    a = t / 720 * 2 * math.pi
    for rr2 in range(46, 58):
        x, y = pcx + math.cos(a) * rr2, pcy + math.sin(a) * rr2 * 0.26 - math.cos(a) * 8
        if math.sin(a) < 0 and (x - pcx) ** 2 + (y - pcy) ** 2 < pr * pr:
            continue  # behind the planet
        c = (255, 230, 200, 255) if rr2 in (49, 50, 54) else (220, 170, 255, 200)
        sput(x, y, c)
for (mx, my, mr) in ((176, 52, 5), (64, 130, 3)):  # its moons
    sd.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=hexc(0xf0e0ff))
    sd.ellipse([mx - mr, my - mr, mx + mr - 2, my + mr - 2], fill=hexc(0xffffff))
# the sun, low on the right, with rays
scx, scy = 486, 262
for i in range(18):
    a = math.pi + i / 17 * math.pi
    lay = Image.new('RGBA', (640, 360), (0, 0, 0, 0))
    ImageDraw.Draw(lay).polygon([(scx, scy), (scx + math.cos(a - 0.05) * 420, scy + math.sin(a - 0.05) * 420), (scx + math.cos(a + 0.05) * 420, scy + math.sin(a + 0.05) * 420)], fill=(255, 230, 170, 26 if i % 2 else 14))
    sky.alpha_composite(lay)
for r, c in ((60, (255, 200, 140, 40)), (44, (255, 210, 150, 60)), (32, (255, 230, 170, 110))):
    for yy in range(scy - r, scy + r + 1):
        for xx in range(scx - r, scx + r + 1):
            if (xx - scx) ** 2 + (yy - scy) ** 2 <= r * r:
                sput(xx, yy, c)
sd.ellipse([scx - 24, scy - 24, scx + 24, scy + 24], fill=hexc(0xfff0b0))
for k in range(5):  # the retro stripes across the bottom of the sun
    sd.rectangle([scx - 26, scy + 2 + k * 5, scx + 26, scy + 2 + k * 5 + k // 2 + 1], fill=hexc(0xffa878))
sd.ellipse([scx - 16, scy - 18, scx + 6, scy - 6], fill=hexc(0xffffe0))
# far floating city: islands with spires and lit windows, silhouetted against the dusk
for (fx, fy, fw) in ((40, 238, 70), (250, 226, 90), (360, 246, 50), (600, 232, 80)):
    col, col2 = hexc(0x6a3a7a), hexc(0x8a4a86)
    for yy in range(28):
        half = fw / 2 * (1 - yy / 28) ** 0.8
        sd.rectangle([fx - half, fy + yy, fx + half, fy + yy], fill=col)
    for k in range(int(fw / 10)):
        bx = fx - fw / 2 + 5 + k * 10 + srng.uniform(-2, 2)
        bh = srng.uniform(8, 30)
        sd.rectangle([bx, fy - bh, bx + 7, fy], fill=col2 if k % 2 else col)
        if srng.random() < 0.4:
            sd.polygon([(bx - 1, fy - bh), (bx + 8, fy - bh), (bx + 3.5, fy - bh - 8)], fill=col2)
        for wy in range(int(fy - bh + 3), int(fy - 2), 5):
            if srng.random() < 0.55:
                sput(bx + 2 + srng.randrange(3), wy, (255, 220, 140, 255))
# birds
for (bx, by) in ((300, 150), (316, 158), (330, 146), (560, 120), (572, 126)):
    for t in (-1, 1):
        sput(bx + t, by - 1, hexc(0x2a1a40))
        sput(bx + t * 2, by - 2, hexc(0x2a1a40))
    sput(bx, by, hexc(0x2a1a40))
# the sea of clouds below the horizon: rows of puffs lit gold on top, pink, then violet bellies
for row, (y0, col_top, col_mid, col_bot) in enumerate(((268, 0xfff0d0, 0xffc0b0, 0xd890b8), (292, 0xffd8c8, 0xf0a0c0, 0xb078b0), (322, 0xf0b8d0, 0xc888c0, 0x8a5aa0))):
    x = -30 + row * 17
    while x < 680:
        r = srng.uniform(14, 26) + row * 4
        for yy in range(int(y0 - r * 0.6), 360):
            for xx in range(int(x - r), int(x + r)):
                dd = ((xx - x) / r) ** 2 + ((yy - y0) / (r * 0.6)) ** 2
                if dd <= 1 or yy > y0:
                    k = (yy - (y0 - r * 0.6)) / (r * 1.4)
                    c = col_top if k < 0.25 else (col_mid if k < 0.6 else col_bot)
                    if 0.2 < k < 0.3 and dith(0.5, xx, yy):
                        c = col_mid
                    if 0 <= xx < 640:
                        spx[xx, yy] = hexc(c)
        x += r * 1.4

# ---------------------------------------------------------------- write everything
os.makedirs(OUT_ASSETS, exist_ok=True)
tiles = []
for i, x in enumerate(range(0, W, TILE)):
    tw = min(TILE, W - x)
    name = 'stage_city_p%d' % (i + 1)
    img.crop((x, 0, x + tw, H)).save(os.path.join(OUT_ASSETS, name + '.png'))
    tiles.append(dict(img=name, x=X0 + x, y=Y0, w=tw, h=H))
sky.save(os.path.join(OUT_ASSETS, 'stage_city_sky.png'))


# ---------------------------------------------------------------- THE UNDERCITY's two characters (animated strips)
# Each is a strip of frames (stage_npc_<id>.png, frames side by side), drawn here pixel by pixel; the Renderer cycles them
# (`frames` / `fw` / `fps` on a LobbyMap tile) and the talk screens show frame 1 as the portrait.
class Px:
    """A tiny pixel canvas for one NPC frame: integer coordinates, (0, 0) top-left."""

    def __init__(self, w, h):
        self.im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)
        self.p = self.im.load()
        self.w, self.h = w, h

    def put(self, x, y, c):
        x, y = int(round(x)), int(round(y))
        if 0 <= x < self.w and 0 <= y < self.h:
            if len(c) == 4 and c[3] < 255:   # 'over' compositing, so a glow on empty pixels stays its own colour
                o = self.p[x, y]
                a, oa = c[3] / 255, o[3] / 255
                na = a + oa * (1 - a)
                if na <= 0:
                    return
                self.p[x, y] = tuple(int((c[i] * a + o[i] * oa * (1 - a)) / na) for i in range(3)) + (int(na * 255),)
            else:
                self.p[x, y] = c[:3] + (255,)

    def rect(self, x1, y1, x2, y2, c):
        for y in range(int(y1), int(y2)):
            for x in range(int(x1), int(x2)):
                self.put(x, y, c)

    def poly(self, pts, c):
        self.d.polygon([(round(x), round(y)) for x, y in pts], fill=c)

    def ell(self, x1, y1, x2, y2, c):
        self.d.ellipse([round(x1), round(y1), round(x2), round(y2)], fill=c)

    def line(self, x1, y1, x2, y2, c, w=1):
        self.d.line([(round(x1), round(y1)), (round(x2), round(y2))], fill=c, width=w)

    def halo(self, cx, cy, r, c, a=60):
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                dd = math.hypot(x - cx, y - cy) / r
                if dd <= 1 and (dd < 0.7 or dith(0.5, x, y)):
                    self.put(x, y, (*c[:3], int(a * (1 - dd * 0.6))))

    def outline(self, col=OUT):
        """Gives everything drawn a 1-pixel dark outline (the game's sprite look); glows are left soft."""
        src = self.im.copy().load()
        for y in range(self.h):
            for x in range(self.w):
                if src[x, y][3] < 200:
                    for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        q = (x + ox, y + oy)
                        if 0 <= q[0] < self.w and 0 <= q[1] < self.h and src[q][3] >= 250:
                            self.p[x, y] = col[:3] + (255,)
                            break


def small_text(c, x, y, s, col, flip=False):
    """3x5 letters onto an NPC frame at (x, y) - upside down if `flip`."""
    cx = x
    for ch in s:
        rows = FONT.get(ch, FONT[' '])
        for j, row in enumerate(rows):
            for i, bit in enumerate(row):
                if bit == '1':
                    if flip:
                        c.put(x + (len(s) * 4 - 2) - (cx - x + i), y + 4 - j, col)
                    else:
                        c.put(cx + i, y + j, col)
        cx += len(rows[0]) + 1


def draw_hum(fr):
    """HUM, the thing from the Backrooms (12-frame idle): a tall shape wrapped in a cloak of peeling yellow wallpaper,
    long carpet-grey arms holding an EXIT sign upside down, a wall outlet in its chest for a face, and no head - just a
    drop-ceiling light panel floating above its shoulders, cut loose from the world.
    The idle: the panel bobs on its own and buzzes, flickers twice and goes dark once; the cloak breathes and its
    hem sways; a strip of wallpaper peels and flaps; the sign swings; the outlet's eyes blink; damp drips down; and
    once, the whole body noclips - slices of it slide sideways for a frame."""
    FW, FH = 64, 128
    c = Px(FW, FH)
    T = fr / 12.0
    s1 = math.sin(T * 2 * math.pi)
    breathe = round(s1 * 1.2)
    sway = math.sin(T * 2 * math.pi + 0.8)
    bob = round(math.sin(T * 2 * math.pi * 2) * 1.5) - 2
    light = [1.0, 1.0, 1.0, 0.25, 1.0, 1.0, 0.9, 1.0, 0.0, 0.0, 0.6, 1.0][fr]
    cx = 32
    PAPER, PAPER2, PAPER3, PAPER4 = hexc(0xe4d07c), hexc(0xc8b25a), hexc(0x9e8a42), hexc(0x6e5e2c)
    STAIN = hexc(0x8a7838)
    CARPET, CARPET2 = hexc(0x8e8a7a), hexc(0x5e5a4e)
    # legs: two thin stilts with carpet-tuft feet (a hint under the cloak)
    for s_ in (-1, 1):
        lx = cx + s_ * 5
        c.rect(lx - 1, 104, lx + 2, 122, CARPET2)
        c.rect(lx - 4, 121, lx + 5, 126, CARPET)
        for k in range(-3, 5, 2):
            c.put(lx + k, 120, CARPET2)
    # the cloak of wallpaper: wide at the shoulders, falling to a ragged hem that sways
    top = 42 - breathe
    hem = []
    for k in range(9):
        x = cx - 17 + k * 4.25
        hem.append((x + sway * (k / 8) * 2, 108 + (3 if k % 2 else 0) + round(math.sin(T * 6.28 + k) * 1.2)))
    shape = [(cx - 13, top), (cx + 13, top), (cx + 17, top + 10)] + hem[::-1][:1] + hem[::-1] + [(cx - 17, top + 10)]
    c.poly([(cx - 13, top), (cx + 13, top), (cx + 17 + breathe * 0.5, top + 12)] + list(reversed(hem)) + [(cx - 17 - breathe * 0.5, top + 12)], PAPER)
    # its chevron print, in vertical seams
    for y in range(top + 4, 110, 7):
        for x in range(cx - 15, cx + 15, 7):
            if c.p[x, y][3] and c.p[min(FW - 1, x + 6), y][3]:
                c.line(x, y + 3, x + 3, y, PAPER2)
                c.line(x + 3, y, x + 6, y + 3, PAPER2)
    for x in (cx - 8, cx + 7):
        for y in range(top + 2, 108):
            if c.p[x, y][3]:
                c.put(x, y, PAPER3)
    # the fold shading: the sun side bright, the far side dull
    for y in range(top, 112):
        for x in range(FW):
            if c.p[x, y][3] == 255 and c.p[x, y][:3] in (PAPER[:3], PAPER2[:3]):
                if x > cx + 10:
                    c.p[x, y] = PAPER3 if (x + y) % 2 == 0 else PAPER2
                elif x < cx - 11:
                    c.p[x, y] = hexc(0xf6e8a8) if (x + y) % 3 else PAPER
    # damp running down it, one drip sliding a little further each frame
    for (dx, L) in ((-10, 18), (4, 26), (9, 12)):
        for k in range(L):
            if k % 4 != 3:
                c.put(cx + dx, top + 10 + k, STAIN)
    dy = top + 18 + (fr * 3) % 40
    c.put(cx + 4, dy, PAPER4)
    c.put(cx + 4, dy + 1, PAPER4)
    # the peeling strip on its shoulder, flapping
    flap = [0, 1, 2, 3, 3, 2, 1, 0, -1, -1, 0, 0][fr]
    c.poly([(cx + 8, top + 2), (cx + 14, top + 2), (cx + 18 + flap, top - 6 + abs(flap)), (cx + 13 + flap, top - 8 + abs(flap))], hexc(0xf6eab8))
    c.line(cx + 8, top + 2, cx + 14, top + 2, PAPER3)
    # the face: a wall outlet in its chest - a plate, two slots for eyes (they blink), a round hole for a mouth
    oy = top + 16
    c.rect(cx - 6, oy, cx + 7, oy + 18, hexc(0xf2ecd8))
    c.rect(cx - 6, oy, cx - 5, oy + 18, hexc(0xc8c0a8))
    c.put(cx, oy + 1, hexc(0x8a8270))
    blink = fr in (5, 6)
    for ex in (cx - 3, cx + 3):
        if blink:
            c.rect(ex - 1, oy + 6, ex + 1, oy + 7, hexc(0x2a2418))
        else:
            c.rect(ex - 1, oy + 4, ex + 1, oy + 9, hexc(0x1a140c))
    c.ell(cx - 1, oy + 12, cx + 2, oy + 15, hexc(0x1a140c))
    # arms: long, carpet-grey, hanging; one swings the EXIT sign (upside down) on a bit of cord
    for s_ in (-1, 1):
        sh = (cx + s_ * 14, top + 4)
        el = (cx + s_ * 23, top + 30)
        hand = (cx + s_ * 22 + (sway * 2 if s_ < 0 else -sway), top + 56)
        c.line(*sh, *el, CARPET, 3)
        c.line(*el, *hand, CARPET, 3)
        c.line(sh[0], sh[1], el[0], el[1], CARPET2, 1)
        for k in range(3):   # long fingers
            c.line(hand[0], hand[1], hand[0] + s_ * (k - 1), hand[1] + 6 + (k % 2) * 2, CARPET)
    hx, hy = cx - 16 + sway * 2, top + 63
    sa = math.sin(T * 2 * math.pi + 1.6) * 0.18   # the sign's swing
    sx_, sy_ = hx + math.sin(sa) * 10, hy + math.cos(sa) * 10
    c.line(hx, hy, sx_, sy_, hexc(0x3a3428))
    sw, sh2 = 22, 11
    c.rect(sx_ - sw / 2, sy_, sx_ + sw / 2, sy_ + sh2, hexc(0x2a0a0a))
    c.rect(sx_ - sw / 2 + 1, sy_ + 1, sx_ + sw / 2 - 1, sy_ + sh2 - 1, hexc(0xd01a1a) if light > 0.3 else hexc(0x701010))
    small_text(c, sx_ - 7, sy_ + 3, 'EXIT', hexc(0xffe0d0), flip=True)
    c.outline()
    # the glitch: on frame 9 slices of the body slide sideways (it slips out of the world for a moment)
    if fr == 9:
        src = c.im.copy()
        for (y0, y1, dx) in ((50, 58, 4), (70, 74, -5), (88, 96, 3)):
            band = src.crop((0, y0, FW, y1))
            c.im.paste((0, 0, 0, 0), (0, y0, FW, y1))
            c.im.alpha_composite(band, (dx, y0)) if dx > 0 else c.im.alpha_composite(band.crop((-dx, 0, FW, y1 - y0)), (0, y0))
        c.p = c.im.load()
        for y in (54, 72, 92):
            for x in range(8, FW - 8, 2):
                if c.p[x, y][3]:
                    c.put(x, y, (255, 255, 255, 120))
    # the head that isn't: a ceiling light panel floating above the shoulders, bobbing on its own, buzzing
    py = 14 + bob
    c.rect(cx - 15, py, cx + 16, py + 11, OUT)
    c.rect(cx - 14, py + 1, cx + 15, py + 10, hexc(0xd8d2bc))   # the panel's frame
    c.rect(cx - 12, py + 3, cx + 13, py + 8, lerpc(hexc(0x4a4a40), hexc(0xfffbe0), light))   # the diffuser
    for x in range(cx - 10, cx + 13, 4):
        c.put(x, py + 5, lerpc(hexc(0x3a3a32), hexc(0xe8e2c0), light))
    c.rect(cx - 14, py + 9, cx + 15, py + 10, hexc(0xa8a28c))
    for k in range(3):   # the cord it hangs from, cut, going nowhere
        c.put(cx + 1, py - 2 - k * 2, hexc(0x5a5648))
    if light > 0.1:
        c.halo(cx, py + 6, 30, hexc(0xfff6c0), int(80 * light))
        c.halo(cx, py + 30, 22, hexc(0xfff6c0), int(28 * light))   # its light falling on the cloak
    if fr % 2 == 0 and light > 0.5:   # the buzz
        for k in range(3):
            c.put(cx - 20 - k * 2, py + 2 + k * 3, hexc(0xfff6c0))
            c.put(cx + 21 + k * 2, py + 2 + k * 3, hexc(0xfff6c0))
    return c.im


def draw_wick(fr):
    """OLD WICK, the underground peddler: a hunched candle-headed salesman in a patched coat lined with costume
    swatches, a living flame for a head, a towering wardrobe on his back hung with the skins he sells."""
    FW, FH = 104, 120
    c = Px(FW, FH)
    swing = [0, 1, 2, 1, 0, -1][fr]
    cx = 50
    COAT, COAT2, COAT3 = hexc(0x4a2a54), hexc(0x341c3c), hexc(0x6a3c74)
    WOOD, WOOD2 = hexc(0x8a5a3a), hexc(0x5a3426)
    # the wardrobe on his back: a wooden frame, a rail, three hanging skins (their colours), coat hangers, a lantern
    c.rect(cx - 2, 6, cx + 44, 10, WOOD)
    c.rect(cx + 40, 6, cx + 44, 84, WOOD2)
    c.rect(cx - 2, 6, cx + 2, 40, WOOD2)
    c.rect(cx + 2, 70, cx + 44, 76, WOOD)
    for i, col in enumerate((0x2ad8d8, 0x9a9aa8, 0xa87ae8)):
        hx = cx + 10 + i * 12 + swing * (0.5 if i % 2 else -0.5)
        c.line(hx, 10, hx, 14, hexc(0xc8c8d0))
        c.poly([(hx - 5, 15), (hx + 5, 15), (hx + 6, 40), (hx - 6, 40)], hexc(col))
        c.poly([(hx - 5, 15), (hx, 15), (hx - 1, 40), (hx - 6, 40)], lerpc(hexc(col), (255, 255, 255), 0.3))
        c.line(hx - 5, 15, hx + 5, 15, lerpc(hexc(col), (0, 0, 0), 0.4))
    for k in range(3):  # empty hangers
        hx = cx + 14 + k * 10 + swing
        c.line(hx - 4, 50 + k, hx + 4, 50 + k, hexc(0xc8c8d0))
        c.line(hx - 4, 50 + k, hx, 46 + k, hexc(0xc8c8d0))
        c.line(hx + 4, 50 + k, hx, 46 + k, hexc(0xc8c8d0))
    c.line(cx + 44, 20, cx + 46, 26, hexc(0x3a3640))
    c.ell(cx + 41, 26, cx + 51, 38, hexc(0xffc060))
    c.rect(cx + 43, 30, cx + 49, 32, hexc(0xc87a2a))
    # legs and boots under the coat
    for s_ in (-1, 1):
        c.rect(cx + s_ * 8 - 3, 98, cx + s_ * 8 + 3, 112, hexc(0x2a1a24))
        c.rect(cx + s_ * 8 - 5, 110, cx + s_ * 8 + 6, 116, hexc(0x5a3426))
    # the coat: long, hunched, patched, hanging open on a lining of swatches
    coat = [(cx - 18, 40), (cx + 16, 40), (cx + 22, 104), (cx - 24, 104)]
    c.poly(coat, COAT)
    c.poly([(cx - 18, 40), (cx - 8, 40), (cx - 14, 104), (cx - 24, 104)], COAT3)
    c.poly([(cx - 6, 46), (cx + 8, 46), (cx + 10, 102), (cx - 8, 102)], hexc(0x1a0e1e))   # opening
    for i, col in enumerate((0x2ad8d8, 0x9a9aa8, 0xa87ae8, 0xff6ad8, 0xffc84a)):
        y = 50 + i * 10
        c.rect(cx - 4, y, cx + 7, y + 7, hexc(col))
        c.put(cx - 4, y, hexc(0xffffff))
    for (px_, py_, pc) in ((cx - 20, 70, 0x3a8a7a), (cx + 12, 84, 0xb08a3a), (cx - 16, 92, 0x8a3a4a)):  # patches + stitches
        c.rect(px_, py_, px_ + 8, py_ + 8, hexc(pc))
        for k in range(0, 8, 2):
            c.put(px_ + k, py_ - 1, hexc(0xe0d0b0))
            c.put(px_ + k, py_ + 8, hexc(0xe0d0b0))
    c.rect(cx - 24, 100, cx + 22, 104, COAT2)
    # arms: one leaning on a crooked cane, one holding out a price tag on a string
    c.line(cx - 16, 46, cx - 26, 70, COAT2, 6)
    c.line(cx - 28, 70, cx - 32, 116, WOOD, 2)
    c.ell(cx - 34, 66, cx - 24, 74, hexc(0xf0e0c0))
    c.line(cx + 14, 46, cx + 26, 62 + swing, COAT2, 6)
    c.ell(cx + 22, 58 + swing, cx + 30, 66 + swing, hexc(0xf0e0c0))
    c.line(cx + 28, 64 + swing, cx + 34, 78 + swing, hexc(0xd8c8a0))
    c.poly([(cx + 30, 78 + swing), (cx + 40, 78 + swing), (cx + 40, 86 + swing), (cx + 30, 86 + swing)], hexc(0xf4e8c8))
    c.put(cx + 32, 80 + swing, OUT)
    # the head: a melted candle with drips and two hollow eyes; a scarf
    c.rect(cx - 14, 38, cx + 14, 44, hexc(0x8a2a3a))
    c.rect(cx - 9, 16, cx + 9, 40, hexc(0xf0e2c4))
    c.rect(cx + 5, 16, cx + 9, 40, hexc(0xd0bc98))
    for (dx, L) in ((-9, 8), (-4, 14), (3, 6), (8, 11)):
        c.rect(cx + dx, 16, cx + dx + 2, 16 + L, hexc(0xfff4dc))
        c.ell(cx + dx - 1, 15 + L, cx + dx + 3, 18 + L, hexc(0xfff4dc))
    c.ell(cx - 9, 12, cx + 9, 20, hexc(0xfff4dc))
    for ex in (cx - 4, cx + 3):
        c.rect(ex, 25, ex + 2, 29, hexc(0x2a1810))
        c.put(ex, 25, hexc(0xffa040))
    c.line(cx, 10, cx, 14, hexc(0x2a1810))
    c.outline()
    # the flame (after the outline): it dances
    fx = cx + [0, 1, 0, -1, 0, 1][fr]
    fh = [12, 14, 11, 13, 15, 12][fr]
    c.halo(fx, 4, 22, hexc(0xffb040), 70)
    c.poly([(fx - 4, 10), (fx + 4, 10), (fx + [1, 2, 0, -1, 1, 0][fr], 10 - fh)], hexc(0xff7a2a))
    c.poly([(fx - 2, 10), (fx + 2, 10), (fx, 10 - fh * 0.6)], hexc(0xfff0a0))
    return c.im


NPC_ART = dict(hum=(draw_hum, 64, 128, 12, 8), wick=(draw_wick, 104, 120, 6, 6))   # draw, frame w, h, frames, fps


def draw_npcs():
    """Writes each NPC's strip and returns its LobbyMap tile (standing with its feet on the street)."""
    out = []
    for n in UNDER['npcs']:
        fn, fw, fh, nf, fps = NPC_ART[n['id']]
        strip = Image.new('RGBA', (fw * nf, fh), (0, 0, 0, 0))
        for i in range(nf):
            strip.alpha_composite(fn(i), (i * fw, 0))
        name = 'stage_npc_' + n['id']
        strip.save(os.path.join(OUT_ASSETS, name + '.png'))
        out.append(dict(img=name, x=n['x'] - fw // 2, y=-fh + 2, w=fw, h=fh, frames=nf, fps=fps, z=3))
    return out

# ---------------------------------------------------------------- THE BACKROOMS (LEVEL 0): the other secret, on its own picture
def draw_backrooms():
    """LEVEL 0: an endless yellow office maze - damp wallpaper, buzzing ceiling lights (one dead, one flickering), wet
    carpet, doorways opening onto more of the same, something tall standing far down one of them, and an honest EXIT."""
    Bk = BACK
    bimg = Image.new('RGBA', (Bk['w'], Bk['h']), (0, 0, 0, 255))
    canvas(bimg, Bk['x1'], Bk['y1'])
    x1, x2 = Bk['x1'], Bk['x1'] + Bk['w']
    y1 = Bk['y1']
    br = random.Random(1717)
    PAPER, PAPER2, PAPER3, PAPER4 = hexc(0xd6c26c), hexc(0xc4ae58), hexc(0xa8944a), hexc(0x7a6a34)
    CEIL, CEIL2 = hexc(0xe0d8b0), hexc(0xb0a47a)
    CARPET, CARPET2, CARPET3 = hexc(0xa89458), hexc(0x8a7844), hexc(0x6a5a30)
    CEIL_Y = -300
    # the wall: wallpaper with a faint chevron print and vertical seams
    for yy in range(CEIL_Y, 0):
        for xx in range(int(x1), int(x2)):
            c = PAPER
            if (xx - x1) % 64 == 0:
                c = PAPER3
            elif ((xx + abs((yy % 12) - 6)) % 12) == 0:
                c = PAPER2
            put(*P(xx, yy), c)
    # damp stains running down
    for _ in range(16):
        sx = br.uniform(x1, x2)
        L = br.uniform(40, 200)
        for yy in range(CEIL_Y, int(CEIL_Y + L)):
            w2 = 6 + 10 * (1 - (yy - CEIL_Y) / L)
            for xx in range(int(sx - w2), int(sx + w2)):
                if dith(0.35 * (1 - (yy - CEIL_Y) / L), xx, yy):
                    put(*P(xx, yy), PAPER3)
    # doorways onto more of the same: nested frames, darker and smaller further in
    DOORS = [(4400, 110), (4560, 70), (4720, 130), (4900, 90), (5060, 120), (5300, 100), (5480, 70), (5660, 130), (5840, 90)]
    for di, (dx, dw) in enumerate(DOORS):
        top = -190 + (130 - dw) * 0.4
        for k in range(6):
            sh = k * 0.16
            w2 = dw / 2 * (1 - sh)
            ty = top + (0 - top) * sh * 0.55
            by = -2 - k * 10
            col = lerpc(PAPER3, hexc(0x2a2410), min(1, k * 0.2))
            rect(dx - w2, ty, dx + w2, by, col)
            hline(dx - w2, dx + w2, ty, lerpc(CEIL2, (0, 0, 0), k * 0.15))
            for yy in range(int(ty), int(by)):  # a light far in, a band of glow on the ceiling of each room
                if k and yy - ty < 3:
                    put(*P(dx, yy), lerpc(hexc(0xfff6c0), col, k * 0.15))
        if di == 2:  # in the deepest one: something tall and thin, standing very still
            fx, fy = dx + 4, -60
            rect(fx - 2, fy - 34, fx + 2, fy, hexc(0x0a0804))
            disc(fx, fy - 38, 3, hexc(0x0a0804))
            rect(fx - 5, fy - 30, fx - 3, fy - 10, hexc(0x0a0804))
            rect(fx + 3, fy - 30, fx + 5, fy - 8, hexc(0x0a0804))
            put(*P(fx - 1, fy - 39), hexc(0xffffff))
            put(*P(fx + 1, fy - 39), hexc(0xffffff))
    # wall pillars in front (where the maze turns), with a lit edge
    for px_ in (4330, 4640, 4980, 5390, 5760, 6070):
        rect(px_ - 14, CEIL_Y, px_ + 14, 0, PAPER2)
        rect(px_ - 14, CEIL_Y, px_ - 10, 0, PAPER4)
        rect(px_ + 10, CEIL_Y, px_ + 14, 0, hexc(0xf0e098))
        for yy in range(CEIL_Y, 0, 12):
            put(*P(px_, yy), PAPER3)
    # the ceiling: tiles, and fluorescent panels (one dead, one flickering)
    rect(x1, y1, x2, CEIL_Y, CEIL)
    for xx in range(int(x1), int(x2), 40):
        rect(xx, y1, xx + 1, CEIL_Y, CEIL2)
    for yy in range(int(y1), CEIL_Y, 26):
        hline(x1, x2, yy, CEIL2)
    for xx in range(int(x1), int(x2)):
        if dith(0.3, xx, 0):
            put(*P(xx, CEIL_Y + 1), CEIL2)
    hline(x1, x2, CEIL_Y, PAPER4)
    for i, lx in enumerate(range(int(x1) + 60, int(x2), 120)):
        state = 'dead' if i in (4, 11) else ('flicker' if i in (2, 8) else 'on')
        rect(lx - 24, CEIL_Y - 18, lx + 24, CEIL_Y - 8, hexc(0xa8a08a))
        if state == 'dead':
            rect(lx - 22, CEIL_Y - 16, lx + 22, CEIL_Y - 10, hexc(0x6a6658))
            continue
        rect(lx - 22, CEIL_Y - 16, lx + 22, CEIL_Y - 10, hexc(0xfffbe0) if state == 'on' else hexc(0xd8d0a0))
        beam(lx, CEIL_Y - 8, math.pi / 2, 300, 22, 90, hexc(0xfff6c0), 22 if state == 'on' else 10)
        glow(lx, CEIL_Y - 13, 46, hexc(0xfff6c0), 0.9 if state == 'on' else 0.4)
        if state == 'flicker':
            for k in range(4):
                line(lx - 30 - k * 3, CEIL_Y - 20 + k * 4, lx - 34 - k * 3, CEIL_Y - 22 + k * 4, hexc(0xfff6c0))
    # baseboard, an outlet, a knocked-over office chair, an unlabelled bottle
    rect(x1, -8, x2, 0, PAPER4)
    hline(x1, x2, -8, PAPER3)
    rect(4470, -40, 4478, -28, hexc(0xf0ead0))
    put(*P(4472, -36), OUT)
    put(*P(4475, -36), OUT)
    put(*P(4473, -31), OUT)
    rect(4880, -10, 4910, -4, hexc(0x3a3a40))   # the chair, on its side
    rect(4902, -26, 4908, -4, hexc(0x3a3a40))
    line(4890, -4, 4880, 0, hexc(0x5a5a60))
    line(4890, -4, 4900, 0, hexc(0x5a5a60))
    rect(4950, -14, 4956, 0, hexc(0xe8e0c8, 200))
    rect(4951, -18, 4955, -14, hexc(0xc8c0a8))
    br_exit(LEVELS[0]['wakeup'])
    # LEVEL 0's climbable bits: cubicle partitions (their tops are ledges) and a ceiling duct
    for (a, b, y) in LEVELS[0]['ledges']:
        if y > -120:
            rect(a, y, b, 0, hexc(0x9a9686))
            rect(a, y, b, y + 4, hexc(0xc8c4b0))
            rect(a, y + 4, b, y + 6, hexc(0x6a6658))
            for xx in range(int(a) + 6, int(b), 6):
                rect(xx, y + 10, xx + 1, -6, hexc(0x8a8676))
            rect(a + 10, y + 20, a + 34, y + 34, hexc(0xe8e0c0))   # a note pinned on it
            hline(a + 13, a + 30, y + 25, hexc(0x8a8676))
            hline(a + 13, a + 26, y + 29, hexc(0x8a8676))
        else:
            rect(a, y, b, y + 14, hexc(0xb8b4a8))
            rect(a, y, b, y + 3, hexc(0xe0dcd0))
            rect(a, y + 12, b, y + 14, hexc(0x6a6658))
            for xx in range(int(a) + 12, int(b), 24):
                rect(xx, y + 4, xx + 2, y + 12, hexc(0x8a8676))
            for hx in (a + 20, b - 20):
                line(hx, y + 14, hx, CEIL_Y, hexc(0x6a6658))
    # the carpet: damp, stained, with the light pooled on it
    for yy in range(0, int(Bk['y1'] + Bk['h'])):
        for xx in range(int(x1), int(x2)):
            k = min(1, yy / 60)
            c = CARPET if not dith(k, xx, yy) else CARPET2
            if (xx * 7 + yy * 13) % 29 == 0:
                c = CARPET3
            put(*P(xx, yy), c)
    for _ in range(13):
        cx_, w2 = br.uniform(x1, x2), br.uniform(20, 60)
        for yy in range(2, 30):
            for xx in range(int(cx_ - w2), int(cx_ + w2)):
                if ((xx - cx_) / w2) ** 2 + ((yy - 14) / 12) ** 2 < 1 and dith(0.6, xx, yy):
                    put(*P(xx, yy), CARPET3)
    hline(x1, x2, 0, hexc(0xc8b474))
    br_scars(LEVELS[0], PAPER4)
    br_walls(LEVELS[0], PAPER4, hexc(0xf0e098))
    return br_finish(bimg, LEVELS[0], 'stage_city_back', (20, 16, 4), 1717)


def br_scars(L, col):
    """Hairline cracks in the wall at every rift slot: where a NOCLIP RIFT can open (the sharp-eyed see them)."""
    rr = random.Random(L['x1'])
    for (rx, ry) in L['rifts']:
        x, y = rx, ry - 6
        for _ in range(9):
            nx, ny = x + rr.randint(-4, 4), y - rr.randint(5, 9)
            line(x, y, nx, ny, col)
            x, y = nx, ny


def br_exit(ex, frame=hexc(0x5a5a58), door=hexc(0x8a8a86)):
    """The honest EXIT: a plain door with a glowing red sign (the WAKE UP spot)."""
    rect(ex - 22, -84, ex + 22, 0, frame)
    rect(ex - 18, -80, ex + 18, 0, door)
    rect(ex + 10, -44, ex + 15, -40, hexc(0xd8d8d0))
    rect(ex - 18, -80, ex - 15, 0, lerpc(door, (255, 255, 255), 0.25))
    rect(ex - 18, -106, ex + 18, -92, hexc(0x2a0a0a))
    rect(ex - 16, -104, ex + 16, -94, hexc(0xd82020))
    text(ex, -102, 'EXIT', hexc(0xffe8e0), 1, shadow=None)
    glow(ex, -99, 30, hexc(0xff4030), 0.8)


def br_walls(L, col, edge):
    """The two end walls of a level (solid in the game too)."""
    rect(L['x1'], L['y1'], L['x1'] + 16, 0, col)
    rect(L['x2'] - 16, L['y1'], L['x2'], 0, col)
    rect(L['x1'] + 14, L['y1'], L['x1'] + 16, 0, edge)
    rect(L['x2'] - 16, L['y1'], L['x2'] - 14, 0, edge)


def br_finish(image, L, prefix, haze, seed, grain=6, edge=90):
    """Every level's last touches: rift scars, the end walls, the EXIT door, grain and a dark vignette; then cuts the
    picture into 1024-wide tiles (prefix_p1, _p2, ...) and returns them."""
    rr = random.Random(seed)
    W_, H_ = image.size
    pxx = image.load()
    for yy in range(H_):
        for xx in range(W_):
            o = pxx[xx, yy]
            g = rr.randint(-grain, grain)
            o = (max(0, min(255, o[0] + g)), max(0, min(255, o[1] + g)), max(0, min(255, o[2] + g - 2)), 255)
            e = min(xx, W_ - 1 - xx, yy * 1.4, (H_ - 1 - yy) * 1.6) / edge
            if e < 1 and not dith(e, xx, yy):
                o = lerpc(o, haze, 0.55)
            pxx[xx, yy] = o
    out_t = []
    for i, x in enumerate(range(0, W_, TILE)):
        tw = min(TILE, W_ - x)
        name = '%s_p%d' % (prefix, i + 1)
        image.crop((x, 0, x + tw, H_)).save(os.path.join(OUT_ASSETS, name + '.png'))
        out_t.append(dict(img=name, x=L['x1'] + x, y=L['y1'], w=tw, h=H_))
    return out_t


def br_canvas(L):
    img_ = Image.new('RGBA', (L['x2'] - L['x1'], L['y2'] - L['y1']), (0, 0, 0, 255))
    canvas(img_, L['x1'], L['y1'])
    return img_


def draw_level1():
    """LEVEL 1 - THE CONCRETE HALLS: a damp underground car park that goes on forever - concrete blocks, hazard
    stripes, caged orange lamps, dripping pipes along the ceiling, puddles, crates, a catwalk and a metal shelf."""
    L = LEVELS[1]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    rr = random.Random(61)
    CON, CON2, CON3, CON4 = hexc(0x8e8c84), hexc(0x7a7870), hexc(0x62605a), hexc(0x44423e)
    CEIL_Y = -310
    for yy in range(CEIL_Y, 0):
        row = (yy - CEIL_Y) // 22
        for xx in range(x1, x2):
            c = CON
            if (yy - CEIL_Y) % 22 == 0 or (xx + (row % 2) * 24) % 48 == 0:
                c = CON3
            elif (xx * 13 + yy * 7) % 37 == 0:
                c = CON2
            put(*P(xx, yy), c)
    # a painted stripe along the wall and level numbers
    rect(x1, -150, x2, -138, hexc(0x3a6a8a))
    rect(x1, -136, x2, -132, hexc(0xe8e4d8))
    for lx in range(x1 + 290, x2 - 100, 600):
        text(lx, -120, 'LEVEL 1', hexc(0xe8e4d8), 3, shadow=CON4)
        poly([(lx + 60, -104), (lx + 80, -96), (lx + 60, -88)], hexc(0xe8c040))
    # leaks: dark streaks from the ceiling
    for _ in range(18):
        sx, Ln = rr.uniform(x1, x2), rr.uniform(60, 240)
        for yy in range(CEIL_Y, int(CEIL_Y + Ln)):
            k = 1 - (yy - CEIL_Y) / Ln
            for xx in range(int(sx - 3 - 4 * k), int(sx + 3 + 4 * k)):
                if dith(0.45 * k, xx, yy):
                    put(*P(xx, yy), CON4)
    # pillars with hazard stripes at the bottom
    for px_ in range(x1 + 140, x2 - 60, 300):
        rect(px_ - 18, CEIL_Y, px_ + 18, 0, CON2)
        rect(px_ - 18, CEIL_Y, px_ - 13, 0, CON4)
        rect(px_ + 13, CEIL_Y, px_ + 18, 0, hexc(0xa8a69c))
        for yy in range(-46, 0):
            for xx in range(px_ - 18, px_ + 18):
                put(*P(xx, yy), hexc(0xe8c040) if ((xx + yy) // 8) % 2 == 0 else hexc(0x242220))
    # the ceiling: slabs, big pipes, caged lamps
    rect(x1, y1, x2, CEIL_Y, CON3)
    for xx in range(x1, x2, 120):
        rect(xx, y1, xx + 6, CEIL_Y, CON4)
    for (py_, r_, col) in ((-344, 7, hexc(0x8a5a3a)), (-328, 5, hexc(0x5a7a8a)), (-356, 4, hexc(0x9a9a90))):
        rect(x1, py_ - r_, x2, py_ + r_, col)
        hline(x1, x2, py_ - r_, lerpc(col, (255, 255, 255), 0.35))
        hline(x1, x2, py_ + r_ - 1, lerpc(col, (0, 0, 0), 0.4))
        for xx in range(x1 + 30, x2, 170):
            rect(xx, py_ - r_ - 2, xx + 6, py_ + r_ + 2, lerpc(col, (0, 0, 0), 0.25))
    for i, lx in enumerate(range(x1 + 90, x2, 210)):
        on = i % 5 != 3
        line(lx, CEIL_Y, lx, CEIL_Y + 14, CON4)
        rect(lx - 9, CEIL_Y + 14, lx + 9, CEIL_Y + 26, hexc(0x3a3834))
        rect(lx - 6, CEIL_Y + 16, lx + 6, CEIL_Y + 24, hexc(0xffb050) if on else hexc(0x6a5a40))
        for k in range(-8, 9, 4):
            line(lx + k, CEIL_Y + 14, lx + k, CEIL_Y + 26, hexc(0x2a2824))
        if on:
            beam(lx, CEIL_Y + 26, math.pi / 2, 290, 10, 80, hexc(0xffb050), 16)
            glow(lx, CEIL_Y + 20, 40, hexc(0xffa040), 0.8)
    # the floor: dark concrete with painted bays and puddles that catch the lamps
    for yy in range(0, L['y2']):
        for xx in range(x1, x2):
            c = CON3 if not dith(min(1, yy / 70), xx, yy) else CON4
            if (xx * 5 + yy * 11) % 31 == 0:
                c = CON2
            put(*P(xx, yy), c)
    for bx in range(x1 + 40, x2, 160):
        rect(bx, 2, bx + 4, 40, hexc(0xd8d4c8))
    for _ in range(10):
        cx_, w2 = rr.uniform(x1 + 40, x2 - 40), rr.uniform(26, 70)
        for yy in range(3, 26):
            for xx in range(int(cx_ - w2), int(cx_ + w2)):
                if ((xx - cx_) / w2) ** 2 + ((yy - 13) / 10) ** 2 < 1:
                    put(*P(xx, yy), hexc(0x4a5a64) if not dith(0.3, xx, yy) else hexc(0x7a8a90))
        hline(cx_ - w2 * 0.5, cx_ + w2 * 0.2, 9, hexc(0xffc070, 160))
    hline(x1, x2, 0, hexc(0xa8a69c))
    # the climbable bits
    for (a, b, y) in L['ledges']:
        if y == -56:   # wooden crates
            for (ca, cb, cy) in ((a, b, y),):
                rect(ca, cy, cb, 0, hexc(0x8a6234))
                rect(ca, cy, cb, cy + 3, hexc(0xc49a5a))
                rect(ca, cy, ca + 3, 0, hexc(0xa87a44))
                line(ca + 3, cy + 3, cb - 3, -3, hexc(0x6a4824), 2)
                line(cb - 3, cy + 3, ca + 3, -3, hexc(0x6a4824), 2)
                text((ca + cb) / 2, cy + 18, 'FRAGILE', hexc(0x3a2414), 1, shadow=None)
        elif y == -150:   # the catwalk, hung from the ceiling
            rect(a, y, b, y + 5, hexc(0x5a5c60))
            for xx in range(int(a), int(b), 4):
                put(*P(xx, y + 2), hexc(0x2a2c30))
            hline(a, b, y, hexc(0x9a9ca0))
            rect(a, y - 22, b, y - 20, hexc(0xe8c040))
            for xx in range(int(a), int(b) + 1, 30):
                rect(xx, y - 22, xx + 2, y, hexc(0xe8c040))
            for hx in (a + 10, b - 10):
                line(hx, y - 20, hx, CEIL_Y + 26, hexc(0x3a3c40))
        elif y == -120:   # a metal shelf with boxes
            rect(a, y, b, y + 4, hexc(0x6a7a8a))
            rect(a, -60, b, -56, hexc(0x6a7a8a))
            rect(a, y, a + 4, 0, hexc(0x4a5a6a))
            rect(b - 4, y, b, 0, hexc(0x4a5a6a))
            for bx in range(int(a) + 10, int(b) - 20, 34):
                rect(bx, -90, bx + 26, -60, hexc(0xb89868))
                hline(bx, bx + 26, -78, hexc(0x8a6a44))
        else:   # the high pipe
            rect(a, y, b, y + 16, hexc(0x7a8a5a))
            hline(a, b, y, hexc(0xb8c890))
            hline(a, b, y + 15, hexc(0x4a5a34))
            for hx in (a + 6, b - 14):
                rect(hx, y - 4, hx + 8, y + 20, hexc(0x5a6a3a))
            line(a, y + 8, x1, y + 8, hexc(0x5a6a3a), 3)
    br_scars(L, CON4)
    br_walls(L, CON4, hexc(0x9a9890))
    br_exit(L['wakeup'])
    return br_finish(im, L, 'stage_city_br1', (8, 8, 10), 61)


def draw_level2():
    """LEVEL 2 - THE DEEP END: bright, quiet poolrooms - white tiles everywhere, tiled arches, skylights, a long pool of
    still blue water (you can swim in it), a diving board, a floating ring, a tiled step and a balcony up in an arch."""
    L = LEVELS[2]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    pool = L['pool']
    rr = random.Random(62)
    T1, T2, T3, GROUT = hexc(0xf4f6f2), hexc(0xe2e8e6), hexc(0xc8d4d4), hexc(0xb0c0c2)
    CEIL_Y = -330
    for yy in range(y1, 0):
        for xx in range(x1, x2):
            c = T1 if ((xx // 12) + (yy // 12)) % 7 else T2
            if xx % 12 == 0 or yy % 12 == 0:
                c = GROUT
            put(*P(xx, yy), c)
    # tiled arches opening onto more pools far off (lighter, bluer the further in)
    for ax in range(x1 + 150, x2 - 100, 260):
        aw = 90
        for k in range(5):
            sh = k * 0.18
            w2 = aw / 2 * (1 - sh)
            top = -230 + k * 22
            col = lerpc(hexc(0xd8eeee), hexc(0x9adce8), k * 0.22)
            rect(ax - w2, top, ax + w2, -10 - k * 8, col)
            disc(ax, top, w2, col)
            rect(ax - w2, -18 - k * 8, ax + w2, -10 - k * 8, lerpc(hexc(0x5ad0e8), col, 0.3))
        rect(ax - aw / 2 - 8, -240, ax - aw / 2, 0, T3)
        rect(ax + aw / 2, -240, ax + aw / 2 + 8, 0, T3)
    # skylights: soft square light from above
    rect(x1, y1, x2, CEIL_Y, T2)
    for sx in range(x1 + 100, x2, 300):
        rect(sx - 40, y1, sx + 40, CEIL_Y, hexc(0xfdfff8))
        rect(sx - 44, CEIL_Y - 2, sx + 44, CEIL_Y + 2, T3)
        beam(sx, CEIL_Y, math.pi / 2, 330, 40, 90, hexc(0xffffff), 26)
    # the floor tiles round the pool
    for yy in range(0, L['y2']):
        for xx in range(x1, x2):
            c = T2 if (xx // 16 + yy // 16) % 2 else T3
            if xx % 16 == 0 or yy % 16 == 0:
                c = GROUT
            put(*P(xx, yy), c)
    # the pool: a sunk basin of still blue water (its surface is drawn over you by the game, so you look submerged)
    for yy in range(pool['top'], L['y2']):
        for xx in range(pool['x1'], pool['x2']):
            k = (yy - pool['top']) / (L['y2'] - pool['top'])
            c = lerpc(hexc(0x7ae0f0), hexc(0x1a7aa8), k)
            if (xx // 16 + yy // 16) % 2 == 0:
                c = lerpc(c, (255, 255, 255), 0.06)
            put(*P(xx, yy), c)
    for _ in range(140):   # caustic light
        cx_, cy_ = rr.uniform(pool['x1'], pool['x2']), rr.uniform(pool['top'] + 6, L['y2'])
        line(cx_, cy_, cx_ + rr.uniform(4, 12), cy_ + rr.uniform(-2, 2), hexc(0xd8ffff, 150))
    rect(pool['x1'] - 6, pool['top'] - 4, pool['x1'], 0, T3)
    rect(pool['x2'], pool['top'] - 4, pool['x2'] + 6, 0, T3)
    hline(pool['x1'], pool['x2'], pool['top'], hexc(0xe8ffff))
    for lx in (pool['x1'] + 14, pool['x2'] - 22):   # ladders
        for hx in (lx, lx + 10):
            rect(hx, pool['top'] - 30, hx + 2, 0, hexc(0xd8dcdc))
        for ly in range(pool['top'] - 24, 0, 10):
            hline(lx, lx + 12, ly, hexc(0xb8bcbc))
    # lane rope across the water
    for xx in range(pool['x1'], pool['x2'], 6):
        disc(xx + 3, pool['top'] + 2, 2, hexc(0xff6a6a) if (xx // 6) % 4 < 2 else hexc(0xffffff))
    for (a, b, y) in L['ledges']:
        if y == -70:   # the diving board
            rect(a, y, b, y + 4, hexc(0x3a9ad8))
            hline(a, b, y, hexc(0x8ad0ff))
            rect(a, y + 4, a + 14, 0, hexc(0xc8ccd0))
            rect(a + 2, y + 4, a + 4, 0, hexc(0xe8ecf0))
        elif y == -40:   # the floating ring (a lilo)
            rect(a, y, b, y + 8, hexc(0xff7ab0))
            hline(a, b, y, hexc(0xffc0dc))
            for xx in range(int(a) + 8, int(b), 16):
                rect(xx, y + 2, xx + 2, y + 7, hexc(0xc84a80))
        elif y == -110:   # a tiled step
            for yy in range(y, 0):
                for xx in range(int(a), int(b)):
                    c = T1 if (xx // 10 + yy // 10) % 2 else T2
                    if xx % 10 == 0 or yy % 10 == 0:
                        c = GROUT
                    put(*P(xx, yy), c)
            hline(a, b, y, hexc(0xffffff))
            rect(b - 4, y, b, 0, T3)
        else:   # the balcony up in an arch
            for k, col in enumerate((hexc(0xc8eef2), hexc(0xaee4ec), hexc(0x94dae6))):
                w2 = (b - a) / 2 + 6 - k * 10
                disc((a + b) / 2, y - 70 + k * 6, w2, col)
                rect((a + b) / 2 - w2, y - 70 + k * 6, (a + b) / 2 + w2, y, col)
            rect(a, y, b, y + 8, T3)
            hline(a, b, y, hexc(0xffffff))
            for xx in range(int(a), int(b), 12):
                rect(xx, y + 8, xx + 3, y + 18, T3)
    # a lifeguard chair nobody sits in, and a sign
    lx = 11240
    rect(lx - 10, -96, lx + 10, -88, hexc(0xe8e0d0))
    rect(lx - 12, -96, lx - 9, 0, hexc(0xd8d0c0))
    rect(lx + 9, -96, lx + 12, 0, hexc(0xd8d0c0))
    for ly in range(-80, 0, 16):
        hline(lx - 10, lx + 10, ly, hexc(0xd8d0c0))
    rect(9560, -150, 9680, -116, hexc(0x2a6a9a))
    text(9620, -144, 'NO RUNNING', hexc(0xffffff), 1, shadow=None)
    text(9620, -132, 'NO DIVING', hexc(0xffffff), 1, shadow=None)
    br_scars(L, hexc(0x8a9a9c))
    br_walls(L, T3, hexc(0xffffff))
    br_exit(L['wakeup'], hexc(0xb8c0c4), hexc(0xe8ecee))
    return br_finish(im, L, 'stage_city_br2', (150, 190, 200), 62, grain=3, edge=110)


def balloon(bx, by, r, col, string_to=None):
    """A party balloon: an oval with a shine and a knot, on a string down to string_to (y)."""
    for yy in range(int(by - r * 1.2), int(by + r * 1.2) + 1):
        for xx in range(int(bx - r), int(bx + r) + 1):
            if ((xx - bx) / r) ** 2 + ((yy - by) / (r * 1.2)) ** 2 <= 1:
                put(*P(xx, yy), col)
    shade = lerpc(col, (0, 0, 0), 0.25)
    for yy in range(int(by), int(by + r * 1.2) + 1):
        for xx in range(int(bx), int(bx + r) + 1):
            if ((xx - bx) / r) ** 2 + ((yy - by) / (r * 1.2)) ** 2 <= 1 and ((xx - bx) / r) ** 2 + ((yy - by) / (r * 1.2)) ** 2 > 0.45:
                put(*P(xx, yy), shade)
    rect(bx - r * 0.45, by - r * 0.7, bx - r * 0.2, by - r * 0.3, lerpc(col, (255, 255, 255), 0.6))
    poly([(bx - 2, by + r * 1.2 + 3), (bx + 2, by + r * 1.2 + 3), (bx, by + r * 1.2)], shade)
    if string_to is not None:
        yy, xx = by + r * 1.2 + 3, bx
        while yy < string_to:
            put(*P(int(xx + math.sin(yy * 0.15) * 2), int(yy)), hexc(0xf0e8d8))
            yy += 1


def draw_level3():
    """LEVEL 3 - THE NEVER PARTY: a birthday party that has been going on forever and nobody remembers whose -
    mustard wallpaper with polka dots, bunting, balloons, a banner that can't spell the date, a long table with a giant
    cake, presents, a bouncy castle and a bunch of balloons you can bounce on."""
    L = LEVELS[3]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    rr = random.Random(63)
    PAP, PAP2, DOT = hexc(0xe6c45a), hexc(0xd4b04a), hexc(0xf090b0)
    BAL = [hexc(0xff5a7a), hexc(0x5ac8ff), hexc(0xffd040), hexc(0x8aee6a), hexc(0xc07aff), hexc(0xff9a4a)]
    CEIL_Y = -320
    for yy in range(CEIL_Y, 0):
        for xx in range(x1, x2):
            c = PAP if (xx // 40) % 2 else PAP2
            dx, dy = (xx + (yy // 30) % 2 * 15) % 30 - 15, yy % 30 - 15
            if dx * dx + dy * dy < 14:
                c = DOT
            put(*P(xx, yy), c)
    rect(x1, -70, x2, -60, hexc(0xc04a6a))
    rect(x1, -60, x2, 0, hexc(0xb8964a))
    for xx in range(x1, x2, 20):
        rect(xx, -58, xx + 1, 0, hexc(0x9a7a3a))
    # the ceiling, bunting and lights
    rect(x1, y1, x2, CEIL_Y, hexc(0xf0e2b0))
    hline(x1, x2, CEIL_Y, hexc(0xa88a3a))
    for bx in range(x1, x2 - 100, 200):
        bunting(bx, CEIL_Y + 10, bx + 200, CEIL_Y + 10, 34, BAL)
    for bx in range(x1 + 100, x2 - 100, 400):
        string_lights(bx, CEIL_Y + 6, bx + 200, CEIL_Y + 6, 50, [hexc(0xfff0a0), hexc(0xffa0d0), hexc(0xa0e8ff)])
    # the banner that can't remember the date
    for bx in (12350, 13150):
        rect(bx - 150, -268, bx + 150, -226, hexc(0xffffff))
        rect(bx - 150, -268, bx + 150, -264, hexc(0xff5a7a))
        rect(bx - 150, -230, bx + 150, -226, hexc(0xff5a7a))
        text(bx, -258, 'HAPPY ??? DAY!', hexc(0xc04a6a), 3, shadow=hexc(0xf0c0d0))
    # balloons stuck on the ceiling, strings hanging
    for _ in range(46):
        bx, r = rr.uniform(x1 + 30, x2 - 30), rr.uniform(9, 14)
        balloon(bx, CEIL_Y + r * 1.2 + 2, r, BAL[rr.randint(0, 5)], CEIL_Y + rr.uniform(60, 160))
    # the floor: a checked party carpet
    for yy in range(0, L['y2']):
        for xx in range(x1, x2):
            c = hexc(0x8a4a7a) if (xx // 20 + yy // 20) % 2 else hexc(0x7a3a6a)
            if not dith(min(1, yy / 90), xx, yy):
                c = lerpc(c, (255, 200, 230), 0.08)
            put(*P(xx, yy), c)
    hline(x1, x2, 0, hexc(0xd88ab8))
    # confetti on everything
    for _ in range(900):
        cx_, cy_ = rr.uniform(x1, x2), rr.uniform(y1, L['y2'])
        c = BAL[rr.randint(0, 5)]
        rect(cx_, cy_, cx_ + 2, cy_ + 1 + rr.randint(0, 1), c)
    # the bouncy castle (its mat is a bouncy platform)
    a, b, y, _ = L['bouncy'][0]
    rect(a, -150, b, y, hexc(0x5ac8ff))
    for tx in (a, (a + b) / 2 - 22, b - 44):
        rect(tx, -190, tx + 44, -150, hexc(0xff5a7a))
        for k in range(4):
            disc(tx + 6 + k * 11, -190, 6, hexc(0xff5a7a))
        disc(tx + 22, -200, 8, hexc(0xffd040))
    for xx in range(int(a) + 20, int(b) - 10, 40):
        rect(xx, -140, xx + 24, y - 10, hexc(0x3a9ad8))
        disc(xx + 12, -140, 12, hexc(0x3a9ad8))
    rect(a - 6, y, b + 6, 0, hexc(0xffd040))
    rect(a - 6, y, b + 6, y + 4, hexc(0xfff09a))
    for xx in range(int(a), int(b), 20):
        rect(xx, y + 6, xx + 10, -4, hexc(0xe8b030))
    text((a + b) / 2, -120, 'BOUNCE!', hexc(0xffffff), 3, shadow=hexc(0x1a5a9a))
    # the bunch of balloons you can stand on (a bouncy platform)
    a, b, y, _ = L['bouncy'][1]
    for i, (ox, oy, r) in enumerate(((0, 0, 18), (26, -6, 20), (52, -2, 18), (78, 2, 16), (14, 22, 16), (40, 20, 18), (66, 24, 16))):
        balloon(a + 6 + ox, y + 14 + oy, r, BAL[i % 6])
    for k in range(7):
        line(a + 30 + k * 5, y + 40, a + 46, 0, hexc(0xf0e8d8))
    rect(a + 38, -14, a + 56, 0, hexc(0x8a6a4a))   # weighed down by a little brick
    # presents (a ledge)
    a, b, y = L['ledges'][0]
    for (pa, pb, py0, py1, col) in ((a, b, y + 26, 0, BAL[1]), (a + 6, b - 6, y, y + 26, BAL[0])):
        rect(pa, py0, pb, py1, col)
        rect((pa + pb) / 2 - 3, py0, (pa + pb) / 2 + 3, py1, hexc(0xffd040))
        rect(pa, (py0 + py1) / 2 - 3, pb, (py0 + py1) / 2 + 3, hexc(0xffd040))
    disc((a + b) / 2 - 6, y - 3, 5, hexc(0xffd040))
    disc((a + b) / 2 + 6, y - 3, 5, hexc(0xffd040))
    # the long table and the giant cake
    a, b, y = L['ledges'][1]
    rect(a, y, b, y + 26, hexc(0xffffff))
    for xx in range(int(a), int(b), 16):
        rect(xx, y + 20, xx + 8, y + 28, hexc(0xff9ab8))
    for lx in (a + 10, b - 16):
        rect(lx, y + 26, lx + 6, 0, hexc(0x8a5a3a))
    for (cx_, py_) in ((a + 30, y), (b - 40, y)):
        rect(cx_, py_ - 10, cx_ + 14, py_, hexc(0xff5a7a))   # cups
        rect(cx_ + 20, py_ - 4, cx_ + 40, py_, hexc(0xffffff))   # plates
    a2, b2, y2 = L['ledges'][2]
    rect(a2 - 16, y2 + 22, b2 + 16, y, hexc(0xffe0f0))
    rect(a2 - 8, y2 + 8, b2 + 8, y2 + 22, hexc(0xffc0dc))
    rect(a2, y2, b2, y2 + 8, hexc(0xffa0c8))
    for xx in range(int(a2) - 16, int(b2) + 16, 8):
        disc(xx + 4, y2 + 22, 3, hexc(0xffffff))
    for k in range(5):
        cx_ = a2 + 6 + k * 12
        rect(cx_, y2 - 14, cx_ + 3, y2, BAL[k])
        disc(cx_ + 1, y2 - 18, 2, hexc(0xffd040))
        glow(cx_ + 1, y2 - 18, 12, hexc(0xffd040), 0.6)
    # the high shelf where the hats are kept
    a, b, y = L['ledges'][3]
    rect(a, y, b, y + 8, hexc(0xa8743a))
    hline(a, b, y, hexc(0xd8a868))
    for bx_ in (a + 10, b - 18):
        poly([(bx_, y + 8), (bx_ + 8, y + 8), (bx_, y + 30)], hexc(0x8a5a2a))
    br_scars(L, hexc(0x9a7a3a))
    br_walls(L, hexc(0xc04a6a), hexc(0xff9ab8))
    br_exit(L['wakeup'], hexc(0xc04a6a), hexc(0xff9ab8))
    return br_finish(im, L, 'stage_city_br3', (60, 20, 40), 63, grain=4)


def draw_level4():
    """LEVEL 4 - THE FAR FIELD: a green open field at golden hour that never ends - a pale, too-calm sky with a low sun,
    soft rolling hills, the same little house again and again far away (never any closer), power poles with sagging
    lines, a dirt path, a white fence, hay bales, a picnic table, a single tree and tall grass. The ends of the level are
    a haze you can't walk into."""
    L = LEVELS[4]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    rr = random.Random(64)
    HOR = -150   # where the far hills meet the sky
    SKY = [hexc(0x7ab4e8), hexc(0x9ac8ee), hexc(0xbcdcee), hexc(0xe4e8d8), hexc(0xf8e4b8), hexc(0xfcd8a0)]
    for yy in range(y1, HOR + 10):
        k = (yy - y1) / (HOR + 10 - y1) * (len(SKY) - 1)
        i = min(len(SKY) - 2, int(k))
        for xx in range(x1, x2):
            c = SKY[i] if not dith(k - i, xx, yy) else SKY[i + 1]
            put(*P(xx, yy), c)
    # the low sun and its haze, and a few slow clouds
    sx_, sy_ = x1 + 1250, HOR - 40
    glow(sx_, sy_, 160, hexc(0xfff0c0), 0.9)
    disc(sx_, sy_, 22, hexc(0xfff8e0))
    for _ in range(9):
        cx_, cy_, w2 = rr.uniform(x1, x2), rr.uniform(y1 + 30, HOR - 90), rr.uniform(40, 110)
        for k in range(5):
            disc(cx_ + (k - 2) * w2 * 0.35, cy_ + abs(k - 2) * 3, w2 * (0.32 - abs(k - 2) * 0.05), hexc(0xfbf6ec))
        rect(cx_ - w2 * 0.8, cy_ + 2, cx_ + w2 * 0.8, cy_ + 6, hexc(0xe8e4dc))
    # hills: three bands of soft green, lighter (hazier) the further away
    for band, (base, amp, col, edge) in enumerate(((HOR, 14, hexc(0x9cc890), hexc(0xb4d8a4)), (HOR + 40, 20, hexc(0x7ab46a), hexc(0x92c47e)), (HOR + 90, 16, hexc(0x5e9e50), hexc(0x74b060)))):
        ph = rr.uniform(0, 6)
        for xx in range(x1, x2):
            top = base - amp * (0.5 + 0.5 * math.sin(xx * 0.004 + ph)) - amp * 0.4 * math.sin(xx * 0.011 + ph * 2)
            for yy in range(int(top), 0):
                put(*P(xx, yy), col if yy > top + 1 else edge)
        # the same little house, again and again, on the far hills (never closer)
        if band < 2:
            for hx in range(x1 + 120 + band * 170, x2 - 60, 420 - band * 60):
                top = base - amp * (0.5 + 0.5 * math.sin(hx * 0.004 + ph)) - amp * 0.4 * math.sin(hx * 0.011 + ph * 2)
                s_ = 1 if band == 0 else 1.6
                w2, h2 = 9 * s_, 8 * s_
                wall = lerpc(hexc(0xf0ece0), SKY[3], 0.45 if band == 0 else 0.2)
                roof = lerpc(hexc(0xb05040), SKY[3], 0.45 if band == 0 else 0.2)
                rect(hx - w2, top - h2, hx + w2, top + 2, wall)
                poly([(hx - w2 - 2, top - h2), (hx + w2 + 2, top - h2), (hx, top - h2 - 7 * s_)], roof)
                rect(hx - 2 * s_, top - h2 * 0.5, hx + 1 * s_, top + 2, lerpc(hexc(0x5a4a3a), SKY[3], 0.3))
                rect(hx + 3 * s_, top - h2 * 0.7, hx + 6 * s_, top - h2 * 0.4, hexc(0xffe8a0))   # a light left on
    # power poles marching off, lines sagging between them
    poles = list(range(x1 + 80, x2, 300))
    for i, px_ in enumerate(poles):
        rect(px_ - 2, -170, px_ + 2, 0, hexc(0x5a4632))
        rect(px_ - 16, -166, px_ + 16, -163, hexc(0x5a4632))
        for k in (-14, 0, 14):
            rect(px_ + k - 1, -169, px_ + k + 1, -166, hexc(0xd8d8d0))
        if i + 1 < len(poles):
            for k in (-14, 0, 14):
                a, b = px_ + k, poles[i + 1] + k
                for xx in range(a, b):
                    q = (xx - a) / (b - a)
                    put(*P(xx, int(-167 + 18 * math.sin(q * math.pi))), hexc(0x3a3a3a))
    # the field: tall grass, a dirt path, the near ground
    for yy in range(-40, L['y2']):
        for xx in range(x1, x2):
            g = hexc(0x4e8e40) if (xx * 7 + yy * 3) % 11 else hexc(0x5aa04a)
            if yy > 0:
                g = lerpc(hexc(0x3e7a34), hexc(0x2e5e28), min(1, yy / 100))
            put(*P(xx, yy), g)
    for xx in range(x1, x2, 3):   # grass blades along the top
        h_ = rr.randint(3, 12)
        line(xx, -40, xx + rr.randint(-2, 2), -40 - h_, hexc(0x6ab05a) if rr.random() < 0.6 else hexc(0x8ac46a))
    for _ in range(160):   # wildflowers
        fx_, fy_ = rr.uniform(x1, x2), rr.uniform(-38, -4)
        rect(fx_, fy_, fx_ + 2, fy_ + 2, [hexc(0xffffff), hexc(0xffe060), hexc(0xb8a0ff)][rr.randint(0, 2)])
    for yy in range(0, 14):   # the dirt path you walk on
        for xx in range(x1, x2):
            put(*P(xx, yy), hexc(0xb8966a) if (xx + yy * 3) % 9 else hexc(0xa0805a))
    hline(x1, x2, 0, hexc(0xd8b888))
    # a white picket fence behind the path
    for xx in range(x1 + 10, x2, 14):
        rect(xx, -30, xx + 6, -6, hexc(0xf4f0e6))
        poly([(xx, -30), (xx + 6, -30), (xx + 3, -34)], hexc(0xf4f0e6))
    rect(x1, -24, x2, -21, hexc(0xe4e0d6))
    rect(x1, -14, x2, -11, hexc(0xe4e0d6))
    # one tree, alone
    tx = 16260
    rect(tx - 6, -150, tx + 6, 0, hexc(0x6a4a30))
    for (ox, oy, r) in ((0, -170, 46), (-36, -150, 34), (36, -150, 34), (-14, -196, 30), (20, -194, 28)):
        disc(tx + ox, oy, r, hexc(0x3e7a34))
        disc(tx + ox - 6, oy - 6, r * 0.7, hexc(0x5a9a48))
    # hay bales (a ledge) and the picnic table (a ledge)
    for (a, b, y) in L['ledges'][:2]:
        rect(a, y, b, y + 36 if y == -36 else -36, hexc(0xd8b048))
        hline(a, b, y, hexc(0xf0d070))
        for xx in range(int(a) + 6, int(b), 10):
            line(xx, y + 2, xx + 3, (y + 34) if y == -36 else -38, hexc(0xb08a30))
    a, b, y = L['ledges'][2]
    rect(a, y, b, y + 5, hexc(0xa8784a))
    hline(a, b, y, hexc(0xd0a070))
    for lx in (a + 12, b - 18):
        line(lx, y + 5, lx - 8, 0, hexc(0x7a5434), 3)
        line(lx + 6, y + 5, lx + 14, 0, hexc(0x7a5434), 3)
    rect(a - 10, -20, b + 10, -16, hexc(0xa8784a))
    rect(a + 20, y - 6, a + 34, y, hexc(0xe84a4a))   # a basket nobody came back for
    rect(a + 40, y - 2, a + 70, y, hexc(0xf4f0e6))
    br_scars(L, hexc(0x2e5e28))
    # the ends: a haze you can't walk into (the walls are there, just hidden in it)
    for xx in range(x1, x1 + 90):
        for yy in range(y1, L['y2']):
            if dith(1 - (xx - x1) / 90, xx, yy):
                put(*P(xx, yy), hexc(0xf0ecdc))
    for xx in range(x2 - 160, x2):
        for yy in range(y1, L['y2']):
            if dith((xx - (x2 - 160)) / 160, xx, yy):
                put(*P(xx, yy), hexc(0xf0ecdc))
    br_exit(L['wakeup'], hexc(0x8a7a5a), hexc(0xf4f0e6))
    return br_finish(im, L, 'stage_city_br4', (240, 230, 200), 64, grain=3, edge=70)


def draw_wanderer(fr):
    """THE WANDERER (8-frame walk, 72 x 120): a tall, quiet man in a long grey coat and scarf, hands in his pockets,
    whose head is a cracked plaster bust - split by fractures with soft blue light leaking out of them, one chip of it
    drifting loose beside him and a few specks of pixel dust trailing off. He walks slowly, head a little bowed."""
    FW, FH = 72, 120
    c = Px(FW, FH)
    T = fr / 8.0
    ph = T * 2 * math.pi
    bob = round(abs(math.sin(ph)) * -2)
    cx = 34
    COAT, COAT2, COAT3 = hexc(0x6a6e74), hexc(0x4e5258), hexc(0x34383e)
    PANTS, SHOE = hexc(0x2e3038), hexc(0x1e1e22)
    SCARF, SCARF2 = hexc(0x9a4a3a), hexc(0x7a3428)
    HEAD, HEAD2, HEAD3 = hexc(0xeae4d6), hexc(0xcfc8b8), hexc(0xa49c8c)
    CRACK, LIGHT = hexc(0x2a2a34), hexc(0x8ae8ff)
    # legs, walking (one forward, one back)
    for s_, off in ((-1, 0), (1, math.pi)):
        sw = math.sin(ph + off)
        hipx, hipy = cx + s_ * 3, 84 + bob
        fx_, fy_ = cx + s_ * 2 + sw * 9, 114
        kx, ky = (hipx + fx_) / 2 + sw * 2, (hipy + fy_) / 2 - 2
        c.line(hipx, hipy, kx, ky, PANTS if s_ > 0 else hexc(0x24262c), 5)
        c.line(kx, ky, fx_, fy_ - 2, PANTS if s_ > 0 else hexc(0x24262c), 5)
        c.rect(fx_ - 3, fy_ - 2, fx_ + 6, fy_ + 2, SHOE)
    # the long coat
    top = 40 + bob
    sway = math.sin(ph) * 2
    c.poly([(cx - 11, top), (cx + 11, top), (cx + 15 + sway, 98 + bob), (cx - 14 + sway, 98 + bob)], COAT)
    c.poly([(cx + 4, top + 2), (cx + 11, top), (cx + 15 + sway, 98 + bob), (cx + 6 + sway, 98 + bob)], COAT2)
    c.line(cx, top + 6, cx + sway * 0.5, 96 + bob, COAT3)
    for by in (54, 66, 78):
        c.put(cx - 2, by + bob, hexc(0xc8b080))
    c.rect(cx - 13, 64 + bob, cx - 7, 76 + bob, COAT3)   # a pocket with his hand in it
    c.rect(cx + 7, 64 + bob, cx + 13, 76 + bob, COAT3)
    c.line(cx - 12, top + 2, cx - 12, 66 + bob, COAT2, 3)   # arms, down to the pockets
    c.line(cx + 12, top + 2, cx + 12, 66 + bob, COAT3, 3)
    # the scarf, its end lifting in the breeze
    c.rect(cx - 9, top - 4, cx + 9, top + 3, SCARF)
    end_ = math.sin(ph * 0.5) * 3
    c.poly([(cx + 6, top + 1), (cx + 10, top + 1), (cx + 16 + end_, top + 18), (cx + 11 + end_, top + 19)], SCARF2)
    # the fractured head: a plaster bust, bowed a little, split into pieces with light between them
    hx, hy = cx + 1, 22 + bob
    c.halo(hx, hy, 17, LIGHT + (50,))
    c.ell(hx - 10, hy - 13, hx + 10, hy + 12, HEAD)
    c.ell(hx + 1, hy - 12, hx + 10, hy + 11, HEAD2)
    c.rect(hx - 4, hy + 10, hx + 5, hy + 18, HEAD2)   # the neck
    # fractures: jagged lines, each with a sliver of light
    cracks = [[(hx - 3, hy - 13), (hx - 1, hy - 7), (hx - 4, hy - 2), (hx, hy + 4), (hx - 2, hy + 11)],
              [(hx - 1, hy - 7), (hx + 5, hy - 5), (hx + 9, hy - 8)],
              [(hx, hy + 4), (hx + 6, hy + 6), (hx + 10, hy + 3)]]
    for pts in cracks:
        for (a, b) in zip(pts, pts[1:]):
            c.line(a[0] + 1, a[1], b[0] + 1, b[1], LIGHT)
            c.line(a[0], a[1], b[0], b[1], CRACK)
    # the piece that came away (top-left of his skull), floating a little off, with light where it was
    drift = math.sin(ph) * 1.5
    c.rect(hx - 9, hy - 10, hx - 3, hy - 5, LIGHT)
    c.poly([(hx - 15, hy - 16 + drift), (hx - 8, hy - 18 + drift), (hx - 6, hy - 11 + drift), (hx - 13, hy - 9 + drift)], HEAD)
    c.line(hx - 13, hy - 9 + drift, hx - 6, hy - 11 + drift, HEAD3)
    # his face: just two calm eyes, one of them on the side of a crack
    c.rect(hx + 3, hy - 2, hx + 5, hy, CRACK)
    c.rect(hx - 6, hy - 1, hx - 4, hy + 1, CRACK)
    c.line(hx - 4, hy + 7, hx + 4, hy + 7, HEAD3)
    # pixel dust drifting off behind him (the GHOST PIXELS he gives away)
    for k in range(4):
        q = ((T * 4 + k / 4.0) % 1.0)
        px_, py_ = hx - 12 - q * 22, hy - 4 - k * 5 - q * 10
        a = int(220 * (1 - q))
        c.rect(px_, py_, px_ + 2, py_ + 2, LIGHT + (a,))
    return c.im


def draw_wanderer_strip():
    """Writes THE WANDERER's walk strip and returns his LobbyMap tile (`wander`: the Renderer walks it back and forth
    from the server clock, so everyone sees him in the same place)."""
    W_ = LEVELS[4]['wanderer']
    fw, fh, nf = 72, 120, 8
    strip = Image.new('RGBA', (fw * nf, fh), (0, 0, 0, 0))
    for i in range(nf):
        strip.alpha_composite(draw_wanderer(i), (i * fw, 0))
    strip.save(os.path.join(OUT_ASSETS, 'stage_npc_wanderer.png'))
    return [dict(img='stage_npc_wanderer', x=W_['x1'] - fw // 2, y=-fh + 4, w=fw, h=fh, frames=nf, fps=7, z=3,
                 wander=dict(x1=W_['x1'], x2=W_['x2'], period=W_['period']))]


def draw_level5():
    """LEVEL 5 - THE HOTEL: a grand old hotel corridor that never reaches the lobby - red and gold damask wallpaper,
    dark wood panelling, numbered doors that never open, brass sconces, chandeliers, a patterned carpet, a luggage
    cart, a mezzanine balcony, a side table with a lamp and a picture ledge high up."""
    L = LEVELS[5]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    rr = random.Random(65)
    WALL, WALL2, GOLD = hexc(0x7a1e24), hexc(0x641820), hexc(0xc8a050)
    CEIL_Y = -320
    for yy in range(CEIL_Y, -70):
        for xx in range(x1, x2):
            dx, dy = (xx % 32) - 16, (yy % 40) - 20
            c = WALL if (abs(dx) + abs(dy * 0.8)) > 11 else WALL2
            if abs(abs(dx) + abs(dy * 0.8) - 11) < 0.8:
                c = lerpc(WALL, GOLD, 0.35)
            put(*P(xx, yy), c)
    rect(x1, -76, x2, 0, hexc(0x4a2a18))   # wood panelling
    rect(x1, -76, x2, -72, hexc(0x8a5a30))
    for xx in range(x1, x2, 60):
        rect(xx + 6, -64, xx + 54, -10, hexc(0x5a341e))
        hline(xx + 6, xx + 54, -64, hexc(0x7a4a28))
    rect(x1, y1, x2, CEIL_Y, hexc(0xe8dcc0))   # the ceiling and its crown moulding
    rect(x1, CEIL_Y, x2, CEIL_Y + 8, GOLD)
    hline(x1, x2, CEIL_Y + 8, hexc(0x8a6a30))
    # numbered doors (they never open) with brass sconces between them
    for i, dx in enumerate(range(x1 + 120, x2 - 120, 210)):
        rect(dx - 26, -150, dx + 26, 0, hexc(0x3a1c10))
        rect(dx - 22, -146, dx + 22, 0, hexc(0x6a3a20))
        for py_ in (-136, -70):
            rect(dx - 16, py_, dx + 16, py_ + 54, hexc(0x5a3018))
        disc(dx + 14, -70, 3, GOLD)
        rect(dx - 14, -178, dx + 14, -162, GOLD)
        text(dx, -175, str(500 + i * 2 + (1 if i % 3 == 2 else 0)), hexc(0x3a1c10), 2, shadow=None)
        for sx in (dx - 105,):
            if sx > x1 + 40:
                rect(sx - 3, -170, sx + 3, -150, GOLD)
                disc(sx, -176, 6, hexc(0xffe0a0))
                glow(sx, -176, 50, hexc(0xffc070), 0.9)
    # chandeliers
    for cx_ in range(x1 + 330, x2 - 200, 520):
        line(cx_, CEIL_Y + 8, cx_, -270, GOLD)
        for k in range(-3, 4):
            line(cx_, -270, cx_ + k * 12, -256 + abs(k) * 3, GOLD)
            disc(cx_ + k * 12, -260 + abs(k) * 3, 3, hexc(0xfff0c0))
        glow(cx_, -262, 110, hexc(0xffd890), 0.9)
    # the carpet: deep red with a gold diamond pattern
    for yy in range(0, L['y2']):
        for xx in range(x1, x2):
            c = hexc(0x8a1a22) if ((xx + yy * 2) // 12 + (xx - yy * 2) // 12) % 3 else hexc(0x6a1218)
            if (xx + yy * 2) % 24 == 0 or (xx - yy * 2) % 24 == 0:
                c = hexc(0xa87a3a)
            put(*P(xx, yy), c)
    hline(x1, x2, 0, GOLD)
    # the furniture you can stand on
    a, b, y = L['ledges'][0]   # a luggage cart
    rect(a, y, b, y + 4, GOLD)
    for px_ in (a + 4, b - 6):
        rect(px_, y - 50, px_ + 3, y, GOLD)
    rect(a + 2, y - 52, b - 2, y - 48, GOLD)
    rect(a + 10, y + 4, b - 10, -8, hexc(0x6a4a30))
    rect(a + 16, y - 30, a + 50, y, hexc(0x4a6a8a))
    rect(a + 54, y - 22, b - 12, y, hexc(0x8a5a3a))
    for wx in (a + 10, b - 10):
        disc(wx, -5, 5, hexc(0x2a2a2a))
    a, b, y = L['ledges'][1]   # the mezzanine balcony
    rect(a, y, b, y + 10, hexc(0x5a341e))
    hline(a, b, y, GOLD)
    for xx in range(int(a), int(b), 10):
        rect(xx, y - 26, xx + 3, y, GOLD)
    rect(a, y - 28, b, y - 25, GOLD)
    for px_ in (a + 6, b - 14):
        rect(px_, y + 10, px_ + 8, 0, hexc(0x4a2a18))
    a, b, y = L['ledges'][2]   # a side table with a lamp
    rect(a, y, b, y + 6, hexc(0x5a341e))
    hline(a, b, y, hexc(0x8a5a30))
    for px_ in (a + 6, b - 10):
        rect(px_, y + 6, px_ + 4, 0, hexc(0x4a2a18))
    rect((a + b) / 2 - 2, y - 26, (a + b) / 2 + 2, y, GOLD)
    poly([((a + b) / 2 - 14, y - 26), ((a + b) / 2 + 14, y - 26), ((a + b) / 2 + 9, y - 42), ((a + b) / 2 - 9, y - 42)], hexc(0xf0d8a0))
    glow((a + b) / 2, y - 34, 50, hexc(0xffd890), 0.8)
    a, b, y = L['ledges'][3]   # a picture ledge, high up, with a painting of the same corridor
    rect(a, y, b, y + 5, hexc(0x8a5a30))
    rect(a + 14, y - 60, b - 14, y - 4, GOLD)
    rect(a + 18, y - 56, b - 18, y - 8, hexc(0x7a1e24))
    for k in range(4):
        rect(a + 24 + k * 6, y - 50 + k * 3, b - 24 - k * 6, y - 14 - k * 3, lerpc(hexc(0x7a1e24), hexc(0x2a0808), k / 4))
    br_scars(L, hexc(0x3a0c10))
    br_walls(L, hexc(0x3a1c10), GOLD)
    br_exit(L['wakeup'], hexc(0x3a1c10), hexc(0x6a3a20))
    return br_finish(im, L, 'stage_city_br5', (30, 8, 6), 65, grain=4)


def draw_level6():
    """LEVEL 6 - LIGHTS OUT: an office in total darkness (the game only lets you see a small ring round you) - dim
    blue-grey walls, desks and chairs as shapes, an emergency sign glowing green, a computer left on, and far along,
    a RED DOOR glowing faintly: the way to LEVEL !."""
    L = LEVELS[6]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    rr = random.Random(66)
    for yy in range(y1, L['y2']):
        for xx in range(x1, x2):
            c = hexc(0x1a1c24) if yy < 0 else hexc(0x121318)
            if yy < 0 and (xx * 3 + yy * 5) % 17 == 0:
                c = hexc(0x20232c)
            put(*P(xx, yy), c)
    rect(x1, -300, x2, -296, hexc(0x262a34))
    hline(x1, x2, 0, hexc(0x2e323c))
    for xx in range(x1 + 60, x2, 160):   # dead ceiling lights
        rect(xx - 30, -298, xx + 30, -292, hexc(0x2a2e38))
    for (a, b, y) in L['ledges']:   # desks and filing cabinets, as dark shapes with a dim rim
        rect(a, y, b, 0, hexc(0x24262e))
        hline(a, b, y, hexc(0x3a3e4a))
        rect(a + 6, y + 8, b - 6, y + 12, hexc(0x1a1c22))
    for _ in range(9):   # chairs
        cx_ = rr.uniform(x1 + 50, x2 - 150)
        rect(cx_, -26, cx_ + 18, -22, hexc(0x2a2c34))
        rect(cx_ + 14, -46, cx_ + 18, -22, hexc(0x2a2c34))
        line(cx_ + 9, -22, cx_ + 9, 0, hexc(0x2a2c34))
    for ex in range(x1 + 400, x2 - 300, 600):   # emergency exit signs (green, dim)
        rect(ex - 16, -230, ex + 16, -218, hexc(0x0a3a1a))
        text(ex, -228, 'EXIT', hexc(0x5aff8a), 1, shadow=None)
        glow(ex, -224, 40, hexc(0x3aff7a), 0.7)
    cx_ = x1 + 900   # a computer somebody left on
    rect(cx_ - 14, -100, cx_ + 14, -78, hexc(0x2a2c34))
    rect(cx_ - 11, -97, cx_ + 11, -81, hexc(0x5a8aff))
    glow(cx_, -89, 50, hexc(0x5a8aff), 0.8)
    # THE RED DOOR (spot `reddoor`)
    rx = L['reddoor']
    rect(rx - 20, -90, rx + 20, 0, hexc(0x3a0808))
    rect(rx - 16, -86, rx + 16, 0, hexc(0x8a1414))
    for (py_, ph_) in ((-78, 30), (-40, 30)):
        rect(rx - 11, py_, rx + 11, py_ + ph_, hexc(0x701010))
    disc(rx + 11, -44, 2, hexc(0xffd070))
    glow(rx, -44, 90, hexc(0xff2020), 0.9)
    text(rx, -104, '!', hexc(0xff4040), 2, shadow=None)
    br_scars(L, hexc(0x0e0f14))
    br_walls(L, hexc(0x0e0f14), hexc(0x2a2e38))
    br_exit(L['wakeup'], hexc(0x2a2a30), hexc(0x3a3a42))
    return br_finish(im, L, 'stage_city_br6', (4, 4, 8), 66, grain=3)


def draw_level9():
    """LEVEL 9 - THE SUBURBS: a quiet street at night, the same house again and again - a deep blue sky with far too
    big a moon, streetlights with cones of orange light, lawns, picket fences, mailboxes, porches you can stand on and
    a treehouse."""
    L = LEVELS[7]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    rr = random.Random(69)
    SKY = [hexc(0x0a0c22), hexc(0x10143a), hexc(0x1a2050), hexc(0x283068)]
    for yy in range(y1, 0):
        k = (yy - y1) / (0 - y1) * (len(SKY) - 1)
        i = min(len(SKY) - 2, int(k))
        for xx in range(x1, x2):
            put(*P(xx, yy), SKY[i] if not dith(k - i, xx, yy) else SKY[i + 1])
    for _ in range(220):
        sx, sy = rr.uniform(x1, x2), rr.uniform(y1, -160)
        put(*P(sx, sy), hexc(0xd8e0ff) if rr.random() < 0.7 else hexc(0xfff0c0))
    mx, my = x1 + 1100, -270   # far too big a moon
    glow(mx, my, 150, hexc(0xc8d0ff), 0.8)
    disc(mx, my, 60, hexc(0xe8ecf8))
    for (ox, oy, r) in ((-20, -10, 10), (18, 14, 8), (-6, 24, 6), (24, -22, 5)):
        disc(mx + ox, my + oy, r, hexc(0xc8cce0))
    # the same house, again and again
    for i, hx in enumerate(range(x1 + 120, x2 - 100, 490)):
        w2 = 130
        rect(hx, -180, hx + w2 * 2, 0, hexc(0x3a4060))
        poly([(hx - 14, -180), (hx + w2 * 2 + 14, -180), (hx + w2, -250)], hexc(0x22263a))
        rect(hx + w2 * 2 - 50, -270, hx + w2 * 2 - 30, -215, hexc(0x2a2e44))   # chimney
        for wx in (hx + 30, hx + 190):
            lit = (i + (wx > hx + 100)) % 3 == 0
            rect(wx, -150, wx + 40, -110, hexc(0xffd890) if lit else hexc(0x1a1e30))
            if lit:
                glow(wx + 20, -130, 40, hexc(0xffc070), 0.6)
            line(wx + 20, -150, wx + 20, -110, hexc(0x2a2e44))
        rect(hx + 110, -100, hx + 150, 0, hexc(0x5a3a2a))   # the front door
        disc(hx + 144, -50, 2, hexc(0xd8b060))
    # porches (ledges) and the treehouse
    for (a, b, y) in L['ledges'][:4]:
        rect(a, y, b, y + 6, hexc(0x6a5a50))
        hline(a, b, y, hexc(0x8a7a6a))
        for px_ in (a + 4, b - 8):
            rect(px_, y + 6, px_ + 4, 0, hexc(0x5a4a40))
        rect(a, y - 34, b, y - 30, hexc(0x4a4050))
    a, b, y = L['ledges'][4]
    tx = (a + b) / 2
    rect(tx - 8, -230, tx + 8, 0, hexc(0x3a2a20))
    for (ox, oy, r) in ((0, -230, 60), (-50, -200, 40), (50, -200, 40)):
        disc(tx + ox, oy, r, hexc(0x14241c))
    rect(a, y - 44, b, y, hexc(0x6a4a30))
    poly([(a - 8, y - 44), (b + 8, y - 44), (tx, y - 70)], hexc(0x4a3020))
    rect(tx - 12, y - 34, tx + 12, y - 16, hexc(0xffd890))
    for ly in range(y, 0, 14):
        hline(a + 4, a + 14, ly, hexc(0x5a3a24))
    # lawns, fences, the sidewalk; streetlights with their cones
    rect(x1, -20, x2, 0, hexc(0x1a3a24))
    for xx in range(x1, x2, 12):
        rect(xx, -30, xx + 4, -10, hexc(0xc8c8d0))
    rect(x1, -24, x2, -22, hexc(0xb0b0b8))
    for yy in range(0, L['y2']):
        for xx in range(x1, x2):
            put(*P(xx, yy), hexc(0x5a5a64) if xx % 40 else hexc(0x44444c))
    hline(x1, x2, 0, hexc(0x8a8a94))
    for lx in range(x1 + 360, x2 - 100, 490):
        rect(lx - 2, -190, lx + 2, 0, hexc(0x2a2a30))
        rect(lx - 2, -190, lx + 22, -186, hexc(0x2a2a30))
        rect(lx + 14, -186, lx + 26, -180, hexc(0xffd070))
        beam(lx + 20, -180, math.pi / 2, 180, 6, 70, hexc(0xffb050), 24)
        glow(lx + 20, -182, 40, hexc(0xffc070), 0.9)
    for mx_ in range(x1 + 260, x2, 490):   # mailboxes
        rect(mx_, -40, mx_ + 3, 0, hexc(0x4a4a50))
        rect(mx_ - 6, -52, mx_ + 10, -40, hexc(0x3a5a8a))
    br_scars(L, hexc(0x0a0c1a))
    br_walls(L, hexc(0x0a0c1a), hexc(0x283068))
    br_exit(L['wakeup'], hexc(0x2a2e44), hexc(0x5a3a2a))
    return br_finish(im, L, 'stage_city_br9', (4, 6, 18), 69, grain=3)


def draw_level11():
    """LEVEL 11 - THE ENDLESS CITY: a sunny skyline that never ends, seen from its rooftops - far towers in the haze,
    rooftops at every height to jump between (water towers, air vents, antennas, a billboard), the empty street far
    below."""
    L = LEVELS[8]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    rr = random.Random(611)
    SKY = [hexc(0x5aa0e8), hexc(0x78b4ee), hexc(0x9ac8f2), hexc(0xc4e0f4)]
    for yy in range(y1, 0):
        k = (yy - y1) / (0 - y1) * (len(SKY) - 1)
        i = min(len(SKY) - 2, int(k))
        for xx in range(x1, x2):
            put(*P(xx, yy), SKY[i] if not dith(k - i, xx, yy) else SKY[i + 1])
    for band, (col, hmin, hmax, wmin) in enumerate(((hexc(0xa8c4dc), 120, 260, 30), (hexc(0x86a4c4), 80, 200, 40))):
        xx = x1
        while xx < x2:
            w_ = rr.randint(wmin, wmin + 40)
            h_ = rr.randint(hmin, hmax)
            rect(xx, -h_, xx + w_, 0, col)
            for wy in range(-h_ + 8, -6, 10):
                for wx in range(xx + 4, xx + w_ - 4, 8):
                    if rr.random() < 0.5:
                        rect(wx, wy, wx + 3, wy + 4, lerpc(col, hexc(0xffffff), 0.3))
            xx += w_ + rr.randint(2, 10)
    # the rooftops you jump across: each is a building, its roof the ledge
    BLD = [hexc(0x8a6a5a), hexc(0x6a7a8a), hexc(0x9a8a6a), hexc(0x5a6a7a), hexc(0xa07a6a), hexc(0x7a7a8a)]
    for i, (a, b, y) in enumerate(sorted(L['ledges'], key=lambda q: -q[2])):
        col = BLD[i % len(BLD)]
        rect(a, y, b, 0, col)
        rect(a, y, b, y + 4, lerpc(col, hexc(0xffffff), 0.3))
        rect(b - 6, y, b, 0, lerpc(col, hexc(0x000000), 0.25))
        for wy in range(int(y) + 14, -10, 16):
            for wx in range(int(a) + 8, int(b) - 12, 16):
                rect(wx, wy, wx + 8, wy + 9, hexc(0x2a3a4a) if (wx + wy) % 3 else hexc(0xbcdcf0))
        if i % 3 == 0:   # a water tower
            tx = a + 20
            rect(tx, y - 44, tx + 26, y - 14, hexc(0x8a5a3a))
            poly([(tx - 2, y - 44), (tx + 28, y - 44), (tx + 13, y - 56)], hexc(0x6a4a2a))
            for lx in (tx + 2, tx + 22):
                line(lx, y - 14, lx, y, hexc(0x4a3a2a))
        elif i % 3 == 1:   # air vents
            rect(b - 40, y - 14, b - 14, y, hexc(0xb0b4b8))
            for vx in range(int(b) - 38, int(b) - 16, 4):
                line(vx, y - 12, vx, y - 2, hexc(0x7a7e84))
        else:   # an antenna
            line(a + 30, y, a + 30, y - 60, hexc(0x3a3a3a))
            disc(a + 30, y - 60, 2, hexc(0xff4040))
    a, b, y = max(L['ledges'], key=lambda q: -q[2])   # a billboard on the tallest
    rect(a + 10, y - 70, b - 10, y - 30, hexc(0xf0e8d8))
    text((a + b) / 2, y - 60, 'YOU ARE', hexc(0x3a5a8a), 1, shadow=None)
    text((a + b) / 2, y - 50, 'HOME NOW', hexc(0x3a5a8a), 1, shadow=None)
    for yy in range(0, L['y2']):   # the street
        for xx in range(x1, x2):
            put(*P(xx, yy), hexc(0x3a3a40) if (xx // 40) % 2 or yy > 4 else hexc(0xe8d060))
    hline(x1, x2, 0, hexc(0x8a8a94))
    br_scars(L, hexc(0x3a4a5a))
    br_walls(L, hexc(0x4a5a6a), hexc(0xc4e0f4))
    br_exit(L['wakeup'])
    return br_finish(im, L, 'stage_city_br11', (200, 220, 240), 611, grain=3)


def draw_level_run():
    """LEVEL ! - RUN FOR YOUR LIFE: a long corridor under red emergency lights - flashing alarm lamps, hazard tape,
    RUN painted on the walls, barriers to jump, a duct overhead, and at the very end, warm and gold and calm, THE
    FRONT DESK of a grand hotel lobby (spot `frontdesk`: the way to VACANCY)."""
    L = LEVELS[9]
    im = br_canvas(L)
    x1, x2, y1 = L['x1'], L['x2'], L['y1']
    desk = L['desk']
    END = desk - 160   # where the corridor opens into the lobby
    for yy in range(y1, L['y2']):
        for xx in range(x1, END):
            c = hexc(0x3a0a0e) if yy < 0 else hexc(0x1e0608)
            if yy < 0 and ((xx // 64) + (yy // 48)) % 2:
                c = hexc(0x340a0c)
            put(*P(xx, yy), c)
    rect(x1, -300, END, -280, hexc(0x240608))
    for xx in range(x1, END, 8):   # hazard tape along the floor and ceiling
        rect(xx, -10, xx + 4, -4, hexc(0xe8c040))
        rect(xx + 4, -10, xx + 8, -4, hexc(0x141414))
        rect(xx, -286, xx + 4, -280, hexc(0xe8c040))
    for i, ax in enumerate(range(x1 + 120, END, 200)):   # alarm lamps
        rect(ax - 8, -280, ax + 8, -272, hexc(0x5a1010))
        disc(ax, -268, 7, hexc(0xff3030))
        glow(ax, -268, 70 if i % 2 else 40, hexc(0xff2020), 0.9)
        beam(ax, -262, math.pi / 2 + (0.5 if i % 2 else -0.5), 240, 6, 80, hexc(0xff3030), 22)
    for rx in range(x1 + 300, END - 200, 400):   # RUN, painted on the walls
        text(rx, -190, 'RUN', hexc(0xd82020), 6, shadow=hexc(0x1a0204))
        poly([(rx + 70, -190), (rx + 100, -172), (rx + 70, -154)], hexc(0xd82020))
    hline(x1, END, 0, hexc(0x8a2020))
    for hx in L['hurdles']:   # the barriers you jump
        rect(hx - 10, -34, hx + 10, 0, hexc(0x5a5a5a))
        for yy in range(-34, 0):
            for xx in range(hx - 10, hx + 10):
                if ((xx + yy) // 6) % 2:
                    put(*P(xx, yy), hexc(0xe8c040))
        hline(hx - 10, hx + 10, -34, hexc(0xffffff))
    for (a, b, y) in L['ducts']:
        rect(a, y, b, y + 16, hexc(0x6a6a70))
        hline(a, b, y, hexc(0x9a9aa0))
        for xx in range(int(a) + 8, int(b), 16):
            rect(xx, y + 4, xx + 8, y + 12, hexc(0x3a3a40))
        for hx2 in (a + 10, b - 10):
            line(hx2, y, hx2, -280, hexc(0x4a4a50))
    # THE FRONT DESK: the corridor opens into a warm, gold hotel lobby that shouldn't be here
    for yy in range(y1, L['y2']):
        for xx in range(END, x2):
            if yy < 0:
                c = hexc(0xd8b878) if (xx // 24) % 2 else hexc(0xceac6c)
            else:
                c = hexc(0x6a1a20) if ((xx // 16) + (yy // 16)) % 2 else hexc(0x5a141a)
            put(*P(xx, yy), c)
    rect(END - 8, y1, END + 8, 0, hexc(0x8a6a30))
    rect(END, y1, x2, -300, hexc(0xf0e0b8))
    for cx_ in (END + 70, x2 - 70):   # chandeliers
        line(cx_, -300, cx_, -250, hexc(0xc8a050))
        for k in range(-3, 4):
            disc(cx_ + k * 10, -244 + abs(k) * 3, 3, hexc(0xfff0c0))
        glow(cx_, -246, 100, hexc(0xffd890), 1.0)
    rect(desk - 260 + 160, -210, x2 - 20, -110, hexc(0x5a3018))   # the key wall behind the desk
    for ky in range(-200, -120, 16):
        for kx in range(int(desk) - 90, int(x2) - 30, 14):
            line(kx, ky, kx, ky + 8, hexc(0xd8b060))
            disc(kx, ky + 10, 2, hexc(0xd8b060))
    rect(desk - 70, -50, desk + 70, 0, hexc(0x6a3a20))   # the desk itself
    rect(desk - 74, -54, desk + 74, -48, hexc(0xc8a050))
    for px_ in range(int(desk) - 60, int(desk) + 60, 30):
        rect(px_, -42, px_ + 22, -8, hexc(0x5a3018))
    disc(desk + 30, -60, 6, hexc(0xd8b060))   # the bell
    rect(desk + 23, -56, desk + 37, -54, hexc(0xa8843a))
    rect(desk - 60, -250, desk + 60, -224, hexc(0x1a0a0a))   # the VACANCY sign (neon)
    text(desk, -244, 'VACANCY', hexc(0xff5070), 2, shadow=None)
    glow(desk, -237, 80, hexc(0xff4060), 0.9)
    text(desk, -96, 'FRONT DESK', hexc(0x3a1c10), 2, shadow=None)
    br_walls(L, hexc(0x240608), hexc(0x8a2020))
    br_exit(L['wakeup'], hexc(0x3a0a0e), hexc(0x5a1414))
    return br_finish(im, L, 'stage_city_brrun', (24, 2, 4), 699, grain=4)


# ---------------------------------------------------------------- THE UNDERCITY (the super secret area), on its own picture
def canvas(image, x0, y0):
    """Points every drawing helper at another picture whose top-left corner is world (x0, y0)."""
    global img, px, d, X0, Y0, W, H
    img, X0, Y0 = image, x0, y0
    W, H = image.size
    px = image.load()
    d = ImageDraw.Draw(image)


def mushroom(mx, base, h, capw, pal):
    """A giant glowing cave mushroom: a pale bent stem, a domed cap with spots and a glowing rim, spores drifting up."""
    glow(mx, base - h, capw * 1.4, pal[1], 1.0)
    for i in range(h):
        wob = math.sin(i * 0.05) * 4
        w2 = 4 + (h - i) * 0.04
        rect(mx + wob - w2, base - i, mx + wob + w2, base - i + 1, hexc(0xd8e0e8))
        put(*P(mx + wob - w2, base - i), hexc(0x8a98a8))
        put(*P(mx + wob + w2 - 1, base - i), hexc(0xffffff))
    top = base - h
    wob = math.sin(h * 0.05) * 4
    d.pieslice([*P(mx + wob - capw - 1, top - capw * 0.7 - 1), *P(mx + wob + capw + 1, top + capw * 0.7 + 1)], 180, 360, fill=OUT)
    d.pieslice([*P(mx + wob - capw, top - capw * 0.7), *P(mx + wob + capw, top + capw * 0.7)], 180, 360, fill=pal[2])
    d.pieslice([*P(mx + wob - capw * 0.8, top - capw * 0.62), *P(mx + wob + capw * 0.7, top + capw * 0.4)], 180, 360, fill=pal[1])
    rect(mx + wob - capw, top - 2, mx + wob + capw, top + 1, pal[0])
    for x in range(int(mx + wob - capw), int(mx + wob + capw), 3):  # gills
        put(*P(x, top + 2), pal[3])
    for k in range(6):
        a = math.pi + (k + 0.5) / 6 * math.pi
        disc(mx + wob + math.cos(a) * capw * 0.6, top + math.sin(a) * capw * 0.4, 2 + k % 2, pal[0])
    for _ in range(18):
        put(*P(mx + rng.uniform(-capw, capw), top - rng.uniform(10, 120)), (*pal[0][:3], 200))


def cave_house(hx, hy, door_left=True):
    """A home dug into the cave wall: a round door, a lit window, a lantern, a little wooden porch."""
    glow(hx, hy - 16, 30, WARM[1], 0.7)
    d.ellipse([*P(hx - 16, hy - 36), *P(hx + 16, hy - 4)], fill=OUT)
    d.ellipse([*P(hx - 14, hy - 34), *P(hx + 14, hy - 6)], fill=hexc(0x3a4458))
    dx = hx - 6 if door_left else hx + 6
    d.pieslice([*P(dx - 6, hy - 24), *P(dx + 6, hy - 12)], 180, 360, fill=hexc(0x8a5a3a))
    rect(dx - 6, hy - 18, dx + 6, hy, hexc(0x8a5a3a))
    put(*P(dx + 3, hy - 9), GOLD[1])
    wx = hx + 7 if door_left else hx - 7
    disc(wx, hy - 20, 4, WARM[1])
    rect(wx - 4, hy - 20, wx + 4, hy - 19, hexc(0x5a3426))
    rect(hx - 20, hy, hx + 20, hy + 3, hexc(0x8a5a3a))
    lantern(hx + (18 if door_left else -18), hy - 30)


def draw_undercity():
    """THE UNDERCITY: a lantern-lit town in a vast cavern under the sky city, where the plaza's waterfall comes down
    through the roof. A colossal stone face sleeps in the far wall with a shard of the purple star in its brow; giant
    mushrooms glow; homes are dug into both walls; $@L keeps a stall of strange things; a ladder climbs back up."""
    U = UNDER
    uimg = Image.new('RGBA', (U['w'], U['h']), (0, 0, 0, 255))
    canvas(uimg, U['x1'], U['y1'])
    x1, x2 = U['x1'], U['x1'] + U['w']
    y1, y2 = U['y1'], U['y1'] + U['h']
    ur = random.Random(1313)
    # the dark: deep teal at the middle fading to black at the roof and the edges (ordered dithering between bands)
    for yy in range(H):
        for xx in range(W):
            t = yy / H
            k = 1 - abs(t - 0.62) * 1.9
            e = min(xx, W - xx) / 200
            k = max(0, min(1, k * min(1, e)))
            kb = math.floor(k * 5) / 5
            kk = kb + (0.2 if dith((k - kb) * 5, xx, yy) else 0)
            px[xx, yy] = lerpc(hexc(0x05060c), hexc(0x16303c), min(1, kk))
    # far stalactites and the far wall's ruins (the first city, long buried): domes and towers, a few windows lit
    for (col, n, L0, L1) in ((hexc(0x1a2c3a), 26, 40, 110), (hexc(0x12202c), 20, 60, 170)):
        for _ in range(n):
            sx, L, w2 = ur.uniform(x1, x2), ur.uniform(L0, L1), ur.uniform(8, 22)
            poly([(sx - w2, y1), (sx + w2, y1), (sx + ur.uniform(-4, 4), y1 + L)], col)
    for _ in range(14):
        bx, bh, bw = ur.uniform(x1 + 60, x2 - 60), ur.uniform(40, 120), ur.uniform(16, 34)
        base = -40 + ur.uniform(-20, 10)
        rect(bx - bw / 2, base - bh, bx + bw / 2, base, hexc(0x1c3040))
        if ur.random() < 0.5:
            d.pieslice([*P(bx - bw / 2, base - bh - bw / 2), *P(bx + bw / 2, base - bh + bw / 2)], 180, 360, fill=hexc(0x1c3040))
        else:
            poly([(bx - bw / 2, base - bh), (bx + bw / 2, base - bh), (bx, base - bh - bw)], hexc(0x1c3040))
        for wy in range(int(base - bh + 8), int(base - 6), 12):
            if ur.random() < 0.3:
                rect(bx - 2, wy, bx + 2, wy + 5, hexc(0xffc070))
    # THE SLEEPING FACE in the far wall: a colossal stone face, eyes shut, cracked, mossy, the star shard in its brow
    fx, fy = 3200, -230
    glow(fx, fy - 40, 220, hexc(0x8a5aff), 0.7)
    beam(3120, y1, 1.35, 360, 10, 70, hexc(0xc8e8ff), 26)   # light falling through a crack in the roof onto it
    for r, c in ((150, 0x1e2a38), (144, 0x2c3a4c), (128, 0x36465a)):
        d.ellipse([*P(fx - r * 0.78, fy - r), *P(fx + r * 0.78, fy + r * 1.05)], fill=hexc(c))
    d.ellipse([*P(fx - 40, fy - 140), *P(fx + 110, fy + 150)], fill=hexc(0x3e5066))   # lit side
    for s_ in (-1, 1):  # brow ridges, closed eyes with stone lashes, cheekbones
        ex = fx + s_ * 46
        poly([(ex - 34, fy - 40), (ex + 34, fy - 40), (ex + 28, fy - 30), (ex - 28, fy - 30)], hexc(0x2a3648))
        d.arc([*P(ex - 26, fy - 34), *P(ex + 26, fy - 6)], 20, 160, fill=hexc(0x0e141c), width=3)
        for k in range(6):
            a = math.radians(30 + k * 24)
            line(ex + math.cos(a) * 26, fy - 20 + math.sin(a) * 14, ex + math.cos(a) * 30, fy - 20 + math.sin(a) * 22, hexc(0x0e141c))
        d.arc([*P(ex - 30, fy + 10), *P(ex + 30, fy + 50)], 200, 340, fill=hexc(0x2a3648), width=2)
    poly([(fx - 6, fy - 26), (fx + 6, fy - 26), (fx + 18, fy + 40), (fx - 18, fy + 40)], hexc(0x46586e))   # nose
    poly([(fx - 18, fy + 40), (fx - 6, fy + 46), (fx + 6, fy + 46), (fx + 18, fy + 40), (fx + 6, fy + 36)], hexc(0x2a3648))
    line(fx - 40, fy + 78, fx + 40, fy + 78, hexc(0x0e141c), 3)   # sealed lips
    d.arc([*P(fx - 40, fy + 62), *P(fx + 40, fy + 94)], 200, 340, fill=hexc(0x2a3648), width=2)
    for _ in range(9):  # cracks
        cx_, cy_ = fx + ur.uniform(-80, 80), fy + ur.uniform(-120, 110)
        a = ur.uniform(0, 6.28)
        for _s in range(ur.randint(4, 9)):
            a += ur.uniform(-0.6, 0.6)
            nx, ny = cx_ + math.cos(a) * 7, cy_ + math.sin(a) * 7
            line(cx_, cy_, nx, ny, hexc(0x0e141c))
            cx_, cy_ = nx, ny
    for _ in range(40):  # moss and hanging vines over the face
        vx = fx + ur.uniform(-110, 110)
        vy = fy - 140 + abs(vx - fx) * 0.4 + ur.uniform(-10, 10)
        for k in range(ur.randint(6, 40)):
            put(*P(vx + math.sin(k * 0.3 + vx) * 1.5, vy + k), MOSS[2] if k % 5 else MOSS[1])
    # the shard in its brow: a purple star crystal, pulsing light
    glow(fx, fy - 76, 60, hexc(0xb46aff), 1.2)
    crystal(fx, fy - 62, 30, [hexc(0xf4e0ff), hexc(0xc88aff), hexc(0x8a3ad8), hexc(0x4a1a7a)])
    for i in range(8):
        a = i / 8 * 2 * math.pi
        line(fx + math.cos(a) * 18, fy - 76 + math.sin(a) * 18, fx + math.cos(a) * 30, fy - 76 + math.sin(a) * 30, hexc(0xd8b0ff))
    # THE WATERFALL: the plaza's falls pour through a hole in the roof into the lake under the town
    wfx = 2930
    glow(wfx, y1 + 30, 60, hexc(0xffe8c0), 1.2)   # daylight through the hole
    for yy in range(int(y1), 40):
        for xx in range(-13, 14):
            k = abs(xx) / 13
            c = hexc(0xeaffff) if (yy * 3 + xx * 5 + yy // 4) % 13 < 2 else (hexc(0x9ae8ff) if k < 0.5 else hexc(0x3a9ad0))
            put(*P(wfx + xx + math.sin(yy * 0.04) * 2, yy), (*c[:3], 215))
    for k in range(10):
        glow(wfx + ur.uniform(-30, 30), ur.uniform(-10, 30), 20, hexc(0xffffff), 1.0)
    # the cave walls at both ends, with homes dug into them and stairs between
    for (wx1, wx2, side) in ((x1, x1 + 70, 1), (x2 - 70, x2, -1)):
        for yy in range(int(y1), int(y2)):
            edge = 40 + 26 * math.sin(yy * 0.05) + 10 * math.sin(yy * 0.17)
            for xx in range(int(wx1), int(wx2)):
                dd = (xx - wx1) if side > 0 else (wx2 - xx)
                if dd < edge:
                    c = ROCKS[min(6, 4 + int(dd / edge * 2.5))] if dd < edge - 3 else lerpc(ROCKS[3], hexc(0x5ac8ff), 0.3)
                    put(*P(xx, yy), lerpc(c, hexc(0x0a1220), 0.55))
    cave_house(x1 + 50, -170, True)
    cave_house(x1 + 40, -300, True)
    cave_house(x2 - 50, -200, False)
    cave_house(x2 - 44, -330, False)
    # the street's ledges (wood on chains) and the rope bridge between the face and the town
    for (lx1, lx2, ly) in U['ledges']:
        rect(lx1, ly, lx2, ly + 5, hexc(0x8a5a3a))
        for x in range(int(lx1), int(lx2), 8):
            rect(x, ly, x + 1, ly + 5, hexc(0x5a3426))
        hline(lx1, lx2, ly, hexc(0xc8844a))
        for x in (lx1 + 4, lx2 - 4):
            line(x, ly, x, y1, hexc(0x3a3640))
        lantern((lx1 + lx2) / 2, ly - 24, chain=10)
    # giant mushrooms
    mushroom(2840, 0, 150, 52, [hexc(0xc8ffff), hexc(0x4af0ff), hexc(0x1a8ab8), hexc(0x0a4a6a)])
    mushroom(3380, 0, 190, 64, [hexc(0xffd8f4), hexc(0xff6ad8), hexc(0xb02a98), hexc(0x5a0a4a)])
    mushroom(3712, 0, 110, 40, [hexc(0xd8ffd0), hexc(0x7aff8a), hexc(0x2aa84a), hexc(0x0a5a2a)])
    mushroom(2944, 0, 70, 28, [hexc(0xfff0c0), hexc(0xffc84a), hexc(0xb07a1a), hexc(0x5a3a0a)])
    # THE UNDERCITY arch over the street, carved stone with glowing runes
    ax = 3150
    for s_ in (-1, 1):
        rect(ax + s_ * 70 - 8, -150, ax + s_ * 70 + 8, 0, OUT)
        rect(ax + s_ * 70 - 7, -150, ax + s_ * 70 + 7, 0, hexc(0x7a8aa2))
        rect(ax + s_ * 70 + 3, -150, ax + s_ * 70 + 7, 0, hexc(0xa8b8d0))
        rect(ax + s_ * 70 - 7, -150, ax + s_ * 70 - 4, 0, hexc(0x4a5a72))
        for y in range(-140, 0, 14):
            hline(ax + s_ * 70 - 7, ax + s_ * 70 + 7, y, hexc(0x4a5a72))
    d.arc([*P(ax - 79, -202), *P(ax + 79, -98)], 180, 360, fill=OUT, width=15)
    d.arc([*P(ax - 77, -200), *P(ax + 77, -100)], 180, 360, fill=hexc(0x7a8aa2), width=12)
    d.arc([*P(ax - 77, -200), *P(ax + 77, -100)], 200, 330, fill=hexc(0xa8b8d0), width=3)
    poly([(ax - 9, -206), (ax + 9, -206), (ax + 6, -190), (ax - 6, -190)], hexc(0xa8b8d0), OUT)
    put(*P(ax, -199), hexc(0x8af0ff))
    rect(ax - 62, -180, ax + 62, -160, OUT)
    rect(ax - 60, -178, ax + 60, -162, hexc(0x1e2a38))
    neon_text(ax, -175, 'THE UNDERCITY', hexc(0x8af0ff), 1)
    glow(ax, -167, 60, hexc(0x4af0ff), 0.6)
    for k in range(12):
        a = math.pi + (k + 0.5) / 12 * math.pi
        put(*P(ax + math.cos(a) * 71, -150 + math.sin(a) * 44), hexc(0x8af0ff))
    # string lights across the street
    string_lights(x1 + 60, -150, 3080, -140, 22, [WARM[1], hexc(0x8af0ff), hexc(0xff8ad8)])
    string_lights(3220, -140, x2 - 60, -170, 22, [WARM[1], hexc(0x8af0ff), hexc(0xff8ad8)])
    # THE WAY BACK UP: a rope ladder climbing into a shaft of daylight
    lx = 2690
    beam(lx, y1, math.pi / 2, 440, 16, 40, hexc(0xfff0c0), 34)
    glow(lx, y1 + 10, 50, hexc(0xfff0c0), 1.0)
    for x in (lx - 10, lx + 10):
        line(x, y1, x, 0, hexc(0x8a6a4a), 2)
    for y in range(int(y1) + 6, 0, 12):
        line(lx - 10, y, lx + 10, y, hexc(0xc8a070), 2)
    rect(lx - 22, -40, lx + 22, -24, hexc(0x5a3426))
    text(lx, -37, 'UP', hexc(0xffe8a0), 2, shadow=hexc(0x2a1a10))
    # $@L'S STALL: a crooked stall heaped with strange things, its keeper's eyes glowing under a wide hat
    sx = 3460
    glow(sx, -60, 80, hexc(0xff5a8c), 0.6)
    poly([(sx - 66, -112), (sx + 70, -120), (sx + 64, -100), (sx - 62, -94)], hexc(0x5a2a3a), OUT)   # crooked roof
    for i in range(9):
        x = sx - 60 + i * 14
        d.pieslice([*P(x, -104), *P(x + 14, -88)], 0, 180, fill=hexc(0x8a2a4a) if i % 2 else hexc(0xd8c8b0))
    for x in (sx - 58, sx + 58):
        line(x, -98, x + (2 if x < sx else -2), 0, hexc(0x3a2420), 3)
    rect(sx - 56, -92, sx + 56, -30, hexc(0x140a14))
    # the keeper: a hat, a long shadow of a coat, two eyes
    poly([(sx - 26, -72), (sx + 26, -72), (sx + 14, -76), (sx - 14, -76)], hexc(0x2a1a24), OUT)
    rect(sx - 12, -92, sx + 12, -74, hexc(0x2a1a24))
    poly([(sx - 18, -72), (sx + 18, -72), (sx + 24, -30), (sx - 24, -30)], hexc(0x1e1220))
    for ex in (sx - 5, sx + 5):
        rect(ex - 1, -68, ex + 2, -66, hexc(0xfff0a0))
        glow(ex, -67, 6, hexc(0xfff0a0), 0.8)
    # his things: old TVs full of static, a clock, masks, bottles, a birdcage with a glowing moth, keys
    for (tx_, ty_) in ((sx - 48, -90), (sx + 34, -88)):
        rect(tx_, ty_, tx_ + 16, ty_ + 13, hexc(0x5a4a3a))
        for yy in range(ty_ + 2, ty_ + 11):
            for xx in range(tx_ + 2, tx_ + 14):
                put(*P(xx, yy), hexc(0xd8d8e0) if ur.random() < 0.5 else hexc(0x5a5a6a))
    disc(sx - 38, -50, 7, GOLD[2])
    disc(sx - 38, -50, 5, hexc(0xfff0d0))
    line(sx - 38, -50, sx - 38, -54, OUT)
    line(sx - 38, -50, sx - 35, -50, OUT)
    for (bx, c) in ((sx + 30, 0x6aff9a), (sx + 38, 0xff6ab8), (sx + 46, 0x6ac8ff)):
        rect(bx, -46, bx + 5, -34, hexc(c))
        rect(bx + 1, -50, bx + 4, -46, hexc(c))
    line(sx + 52, -120, sx + 52, -108, hexc(0x8a8a8a))
    d.arc([*P(sx + 44, -110), *P(sx + 60, -90)], 180, 360, fill=GOLD[2], width=1)
    for k in range(5):
        line(sx + 45 + k * 3.5, -100, sx + 45 + k * 3.5, -86, GOLD[2])
    hline(sx + 44, sx + 60, -86, GOLD[2])
    glow(sx + 52, -95, 10, hexc(0xfff0a0), 1.0)
    put(*P(sx + 51, -96), hexc(0xfff0a0))
    put(*P(sx + 53, -96), hexc(0xfff0a0))
    rect(sx - 60, -30, sx + 60, -18, hexc(0x5a3426))   # the counter
    hline(sx - 60, sx + 60, -31, hexc(0x8a5a3a))
    rect(sx - 56, -18, sx + 56, 0, hexc(0x3a2018))
    for k in range(6):  # keys hanging off the counter
        kx = sx - 40 + k * 15
        line(kx, -18, kx, -10, hexc(0x8a8a8a))
        disc(kx, -8, 2, GOLD[1])
    # the sign, hand-painted, one letter flickering out
    rect(sx - 34, -150, sx + 34, -124, hexc(0x2a1a14))
    rect(sx - 32, -148, sx + 32, -126, hexc(0xd8c8a0))
    text(sx, -144, "$@L'S", hexc(0x8a1a2a), 2, shadow=None)
    rect(sx + 14, -146, sx + 26, -124, hexc(0xd8c8a0, 150))
    line(sx - 20, -150, sx - 26, -170, hexc(0x3a3640))
    line(sx + 20, -150, sx + 26, -170, hexc(0x3a3640))
    # the street: cobbles with moss, then a stone quay down to the lake
    f1, f2 = U['floor']
    rect(x1, 0, x2, 14, hexc(0x2a3444))
    for x in range(int(x1), int(x2), 9):
        for yy in (1, 6):
            o = 4 if yy == 6 else 0
            rect(x + o, yy, x + o + 7, yy + 4, hexc(0x4a5a6e))
            put(*P(x + o, yy), hexc(0x6a7a8e))
    for x in range(int(x1), int(x2), 3):
        if ur.random() < 0.4:
            put(*P(x, -1), MOSS[2])
    hline(x1, x2, 0, hexc(0x8a9ab0))
    hline(x1, x2, 14, OUT)
    for yy in range(15, 40):
        for xx in range(int(x1), int(x2)):
            c = hexc(0x1e2836) if ((xx // 14 + yy // 8) % 2 == 0 and yy % 8) else hexc(0x141c28)
            put(*P(xx, yy), c)
    for _ in range(14):  # crystals along the quay
        cluster(ur.uniform(x1 + 80, x2 - 80), ur.uniform(18, 34), ur.randint(2, 4), ur.uniform(8, 14), CRYS_C if ur.random() < 0.5 else CRYS_P)
    # the lake: what's above, mirrored and darkened, rippling
    src = uimg.copy()
    floor_row = P(0, 0)[1]
    for r in range(P(0, 40)[1], H):
        k = r - P(0, 40)[1]
        srow = floor_row - 14 - int(k * 1.6)
        if srow < 0:
            break
        shift = int(math.sin(r * 0.55) * 2 + math.sin(r * 0.13) * 2)
        for xx in range(W):
            sxx = min(W - 1, max(0, xx + shift))
            c = src.getpixel((sxx, srow))
            px[xx, r] = lerpc(c, hexc(0x06121e), 0.55 + min(0.35, k / 300))
        if r % 5 == 0:
            for xx in range(ur.randint(0, 20), W, ur.randint(30, 70)):
                for q in range(ur.randint(4, 14)):
                    if xx + q < W:
                        px[xx + q, r] = lerpc(px[xx + q, r], hexc(0xc8f0ff), 0.35)
    # spores, drips and fireflies over everything, and a dark vignette
    for _ in range(420):
        x, y = ur.uniform(x1, x2), ur.uniform(y1, 0)
        c = [hexc(0x8af0ff), hexc(0xffa8e8), hexc(0xfff0a0), hexc(0xb0ffb0)][ur.randint(0, 3)]
        put(*P(x, y), (*c[:3], 210))
        if ur.random() < 0.15:
            for (ox, oy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                put(*P(x + ox, y + oy), (*c[:3], 90))
    for yy in range(H):
        for xx in range(W):
            e = min(xx, W - 1 - xx, yy * 1.6, (H - 1 - yy) * 2) / 60
            if e < 1 and not dith(e, xx, yy):
                px[xx, yy] = lerpc(px[xx, yy], (2, 2, 6), 0.6)
    tiles_u = []
    for i, x in enumerate(range(0, W, TILE)):
        tw = min(TILE, W - x)
        name = 'stage_city_under_p%d' % (i + 1)
        uimg.crop((x, 0, x + tw, H)).save(os.path.join(OUT_ASSETS, name + '.png'))
        tiles_u.append(dict(img=name, x=U['x1'] + x, y=U['y1'], w=tw, h=H))
    return tiles_u


tiles += draw_undercity()
tiles += draw_backrooms()
tiles += draw_level1()
tiles += draw_level2()
tiles += draw_level3()
tiles += draw_level4()
tiles += draw_wanderer_strip()
tiles += draw_level5()
tiles += draw_level6()
tiles += draw_level9()
tiles += draw_level11()
tiles += draw_level_run()
tiles += draw_npcs()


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
platforms += [dict(x1=a, x2=b, y=y, solid=False) for (a, b, y) in LEDGES]
platforms += [dict(x1=UNDER['floor'][0], x2=UNDER['floor'][1], y=0, solid=True, bottom=40)]
platforms += [dict(x1=a, x2=b, y=y, solid=False) for (a, b, y) in UNDER['ledges']]
for L in LEVELS:   # THE BACKROOMS: each level's floor, end walls, ledges and bouncy things
    platforms += [dict(x1=L['x1'] + 16, x2=L['x2'] - 16, y=0, solid=True, bottom=40),
                  dict(x1=L['x1'], x2=L['x1'] + 16, y=L['y1'], solid=True, bottom=2),
                  dict(x1=L['x2'] - 16, x2=L['x2'], y=L['y1'], solid=True, bottom=2)]
    platforms += [dict(x1=a, x2=b, y=y, solid=False) for (a, b, y) in L['ledges']]
    platforms += [dict(x1=a, x2=b, y=y, solid=False, bounce=k) for (a, b, y, k) in L['bouncy']]
    platforms += [dict(x1=hx - 10, x2=hx + 10, y=-34, solid=True, bottom=0) for hx in L.get('hurdles', [])]
    platforms += [dict(x1=a, x2=b, y=y, solid=False) for (a, b, y) in L.get('ducts', [])]
BR_SPOTS = [dict(id='wakeup', name='WAKE UP', x=L['wakeup'], y=0, w=80, color=(255, 80, 60)) for L in LEVELS]
# THE WANDERER's spot moves with him (the client puts it where he is, from the shared server clock - see `wander`)
_WD = LEVELS[4]['wanderer']
BR_SPOTS.append(dict(id='reddoor', name='A RED DOOR', x=LEVELS[6]['reddoor'], y=0, w=50, color=(255, 60, 60)))
BR_SPOTS.append(dict(id='frontdesk', name='THE FRONT DESK', x=LEVELS[9]['desk'], y=0, w=90, color=(255, 214, 120)))
BR_SPOTS.append(dict(id='wanderer', name='THE WANDERER', x=(_WD['x1'] + _WD['x2']) // 2, y=0, w=90, color=(150, 230, 255)))
out = dict(
    name='THE SKY CITY',
    platforms=platforms,
    spawns=[dict(x=x, y=y) for (x, y) in SPAWNS],
    pads=[dict(id=p['id'], name=p['name'], x=p['x'], y=0, w=p['w'], players=p['players'], sub=p['sub'], color=list(p['color'])) for p in PADS],
    spots=[dict(id=s['id'], name=s['name'], x=s['x'], y=s['y'], w=s['w'], color=list(s['color'])) for s in SPOTS + UNDER['spots'] + BR_SPOTS],
    roam=dict(x1=-1160, x2=1240),
    bounds=dict(x1=-2040, x2=2080, y1=-560, y2=120),
    # the camera keeps to the part of the map you're in: the city, or THE UNDERCITY
    zones=[dict(id='city', x1=-2040, x2=2080, y1=-560, y2=120),
           dict(id='under', x1=UNDER['x1'], x2=UNDER['x1'] + UNDER['w'], y1=UNDER['y1'], y2=UNDER['y1'] + UNDER['h'] - 20),
           ] + [dict(id=L['zone'], x1=L['x1'], x2=L['x2'], y1=L['y1'], y2=L['y2'] - 20) for L in LEVELS],
    secret=dict(grate=dict(x=GRATE['x'], w=GRATE['w'], y=0), arrive=dict(x=UNDER['arrive'][0], y=UNDER['arrive'][1]),
                light=dict(x1=LIGHT['x1'], x2=LIGHT['x2'], y=LIGHT['y']), backrooms=dict(x=BACK['arrive'][0], y=BACK['arrive'][1])),
    blast=dict(left=-2300, right=LEVELS[-1]['x2'] + 300, top=-700, bottom=420),
    # THE BACKROOMS' levels for server/Features/Backrooms.luau (rifts, almond water, mementos, the pool) and the client
    backrooms=dict(shift=BR_SHIFT, levels=[dict(
        id=L['id'], zone=L['zone'], name=L['name'], sub=L['sub'], x1=L['x1'], x2=L['x2'], y1=L['y1'], y2=L['y2'],
        rifts=[dict(x=x, y=y) for (x, y) in L['rifts']], waters=[dict(x=x, y=y) for (x, y) in L['waters']],
        arrive=L['arrive'], dark=L.get('dark', False), **({'pool': L['pool']} if 'pool' in L else {}),
        **({'memento': dict(id=L['memento']['id'], name=L['memento']['name'], x=L['memento']['x'], y=L['memento']['y'])} if 'memento' in L else {}),
        **({'wanderer': L['wanderer']} if 'wanderer' in L else {}),
        **({'night': True} if L.get('night') else {}), **({'norift': True} if L.get('norift') else {}),
        **({'desk': L['desk']} if 'desk' in L else {})) for L in LEVELS]),
    sky='stage_city_sky',
    tiles=tiles,
)
with open(os.path.join(OUT_GEN, 'LobbyMap.luau'), 'w') as f:
    f.write('-- GENERATED by tools/roblox/lobby_art.py - do not edit by hand (the art and the collision come from one place).\n')
    f.write('-- THE SKY CITY: the lobby map. Platforms (the plaza first), spawns, queue pads, menu spots, the camera bounds and the art tiles.\n')
    f.write('return ' + lua(out) + '\n')
print('lobby: %d tiles, %d platforms, %d pads, %d spots' % (len(tiles), len(platforms), len(PADS), len(SPOTS)))
