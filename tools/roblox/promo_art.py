"""The Roblox game page's pictures: the icon (512x512) and six thumbnails (1920x1080), built from the game's own art.

    python3 tools/roblox/promo_art.py      (needs roblox/assets from `npm run roblox:export` + tools/roblox/lobby_art.py)

Every scene is composed at the game's own 640x360 resolution from the real sprite sheets and stage art, then scaled
up x3 with hard pixels, so it looks exactly like the game; the titles go on top in the game's pixel font
(Press Start 2P, src/fonts - converted from the woff2 with fontTools). Writes roblox/build/promo/.
"""
import json
import math
import os
import random
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ASSETS = os.path.join(ROOT, 'roblox', 'assets')
OUT = os.path.join(ROOT, 'roblox', 'build', 'promo')
TMP = os.path.join(ROOT, 'roblox', 'build', 'promo_tmp')
os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

# fighter data straight from the web defs (move animation tables, origins, colours)
FJSON = os.path.join(TMP, 'fighters.json')
subprocess.run(['node', '-e', r"""
const L=[['soulSummoner','SOUL_SUMMONER','soul-summoner'],['mrWake','MR_WAKE','mr-wake'],['heroKnight','HERO_KNIGHT','hero-knight'],['nu','NU','nu'],['aero','AERO','aero'],['gnash','GNASH','gnash'],['lumen','LUMEN','lumen'],['vanta','VANTA','vanta'],['kami','KAMI','kami'],['vitrail','VITRAIL','vitrail'],['null','NULL','null'],['melodie','MELODIE','melodie']];
(async()=>{const out={};for(const [f,e,dir] of L){const d=(await import('./src/fighters/'+f+'.js'))[e];out[d.id]={name:d.name,dir,movesOrigin:d.movesOrigin,anims:d.moveAnims,originX:d.originX||0.5,originY:d.originY,frameCounts:d.frameCounts||null,pal:d.pal,limit:d.limit&&d.limit.name}};require('fs').writeFileSync(process.argv[1],JSON.stringify(out))})()
""", FJSON], cwd=ROOT, check=True)
F = json.load(open(FJSON))

# frame sizes: (idle strip, moves sheet)
SIZES = {'soul-summoner': ((64, 64), (112, 104)), 'mr-wake': ((64, 64), (176, 120)), 'hero-knight': ((150, 90), (180, 140)),
         'gnash': ((160, 96), (180, 168)), 'melodie': ((64, 80), (112, 104))}
DEF_SIZE = ((64, 64), (112, 104))

# the pixel font
FONT_TTF = os.path.join(TMP, 'ps2p.ttf')
if not os.path.exists(FONT_TTF):
    from fontTools.ttLib import TTFont
    t = TTFont(os.path.join(ROOT, 'src', 'fonts', 'press-start-2p-latin-400-normal.woff2'))
    t.flavor = None
    t.save(FONT_TTF)

_sheets = {}


def sheet(path):
    if path not in _sheets:
        _sheets[path] = Image.open(os.path.join(ROOT, 'public', 'assets', 'fighters', path)).convert('RGBA')
    return _sheets[path]


def cut(img, fw, fh, i):
    cols = img.width // fw
    return img.crop(((i % cols) * fw, (i // cols) * fh, (i % cols + 1) * fw, (i // cols + 1) * fh))


def move_frame(fid, key, pick=0.5, look=''):
    """A frame of a move's animation (pick = how far through it, 0..1) and its origin."""
    d = F[fid]
    a = d['anims'].get(key)
    if not a:
        return idle_frame(fid, look=look)
    first, count = a[0], a[1]
    i = first + min(count - 1, int(count * pick))
    fw, fh = SIZES.get(fid, DEF_SIZE)[1]
    img = sheet(d['dir'] + '/' + (look + '/' if look else '') + 'moves_sheet.png')
    return cut(img, fw, fh, i), tuple(d['movesOrigin'])


def idle_frame(fid, i=0, look='', strip='idle'):
    d = F[fid]
    fw, fh = SIZES.get(fid, DEF_SIZE)[0]
    img = sheet(d['dir'] + '/' + (look + '/' if look else '') + strip + '_sheet.png')
    return cut(img, fw, fh, i), (d['originX'], d['originY'])


def place(canvas, fr, x, y, flip=False, scale=1):
    """Draws a fighter frame with its feet at (x, y) on the canvas."""
    img, (ox, oy) = fr
    if flip:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
        ox = 1 - ox
    if scale != 1:
        img = img.resize((int(img.width * scale), int(img.height * scale)), Image.NEAREST)
    canvas.alpha_composite(img, (int(x - img.width * ox), int(y - img.height * oy)))


def asset(name):
    return Image.open(os.path.join(ASSETS, name + '.png')).convert('RGBA')


def hexc(h, a=255):
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255, a)


def spark(c, x, y, r, color=(255, 255, 255, 255), n=10, gold=True):
    d = ImageDraw.Draw(c)
    for i in range(n):
        a = i / n * math.tau + 0.2
        L = r * (1.0 if i % 2 else 0.6)
        d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=(255, 214, 80, 255) if (gold and i % 2 == 0) else color, width=2)
    d.ellipse([x - r * 0.35, y - r * 0.35, x + r * 0.35, y + r * 0.35], fill=(255, 255, 255, 255))


def ring(c, x, y, r, color, w=2):
    ImageDraw.Draw(c).ellipse([x - r, y - r, x + r, y + r], outline=color, width=w)


def glow(c, x, y, r, color):
    lay = Image.new('RGBA', c.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    for k, a in ((1.0, 40), (0.7, 60), (0.45, 90)):
        d.ellipse([x - r * k, y - r * k, x + r * k, y + r * k], fill=(*color[:3], a))
    c.alpha_composite(lay)


def up(c, k=3):
    return c.resize((c.width * k, c.height * k), Image.NEAREST)


def text(img, s, x, y, size, fill=(255, 255, 255), stroke=6, anchor='la', stroke_fill=(16, 10, 30)):
    f = ImageFont.truetype(FONT_TTF, size)
    ImageDraw.Draw(img).text((x, y), s, font=f, fill=fill, stroke_width=stroke, stroke_fill=stroke_fill, anchor=anchor)


def logo(img, x, y, size=72, anchor='la'):
    """OPERATION / REBIRTH, gold on a dark outline."""
    text(img, 'OPERATION', x, y, size // 2, fill=(255, 255, 255), stroke=size // 10, anchor=anchor)
    text(img, 'REBIRTH', x, y + int(size * 0.62), size, fill=(255, 205, 60), stroke=size // 8, anchor=anchor)


def plate(img, x, y, name, pct, col, fr):
    """A HUD player plate like the game's."""
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([x, y, x + 300, y + 96], 14, fill=(18, 14, 28, 235), outline=col, width=5)
    face = fr[0]
    bbox = face.getbbox()
    if bbox:
        face = face.crop(bbox)
        k = min(72 / face.width, 80 / face.height)
        face = face.resize((max(1, int(face.width * k)), max(1, int(face.height * k))), Image.NEAREST)
        img.alpha_composite(face, (x + 14, y + 90 - face.height))
    text(img, name, x + 96, y + 14, 16, fill=col, stroke=3)
    text(img, '%d%%' % pct, x + 286, y + 46, 40, fill=(255, 255, 255), stroke=5, anchor='ra')
    for i in range(3):
        d.polygon([(x + 100 + i * 24, y + 80), (x + 112 + i * 24, y + 68), (x + 124 + i * 24, y + 80), (x + 112 + i * 24, y + 92)], fill=col)


SLOT = [(255, 90, 90), (80, 170, 255), (255, 205, 60), (90, 220, 130)]


def sanctum(dim=0.0):
    """Sky Sanctum at 640x360, camera on the island (world 0,0 = canvas 320,250)."""
    c = asset('stage_sky_sanctum_sky').resize((640, 360), Image.NEAREST)
    isl = asset('stage_sky_sanctum_p1')
    c.alpha_composite(isl, (320 - 282, 250 - 185))
    if dim:
        dark = Image.new('RGBA', c.size, (10, 4, 26, int(255 * dim)))
        c.alpha_composite(dark)
    return c


# ---------------------------------------------------------------- 1: a four-way brawl on Sky Sanctum
def shot_brawl():
    c = sanctum()
    W0, G = 320, 250
    place(c, move_frame('vanta', 'fsmash', 0.45), W0 - 110, G)
    place(c, move_frame('gnash', 'hitstun', 0.3), W0 - 30, G - 26, flip=True)
    spark(c, W0 - 52, G - 50, 22)
    place(c, move_frame('lumen', 'fair', 0.4), W0 + 110, G - 120, flip=True)
    place(c, move_frame('nu', 'neutralB', 0.6), W0 + 190, G, flip=True)
    d = ImageDraw.Draw(c)
    for i in range(5):  # NU's wall of sound
        x = W0 + 150 - i * 12
        d.rounded_rectangle([x - 3, G - 64 + i * 2, x + 3, G - 22 - i * 2], 3, fill=(155, 227, 42, 200 - i * 30))
    glow(c, W0 + 70, G - 150, 10, (214, 160, 255))
    place(c, move_frame('hero-knight', 'uair', 0.5), W0 + 20, G - 175)
    img = up(c)
    logo(img, 48, 40, 80)
    text(img, '12 FIGHTERS.  1 SKY.', 1872, 60, 40, anchor='ra')
    text(img, 'KNOCK THEM OFF THE STAGE!', 1872, 120, 24, fill=(255, 220, 140), stroke=4, anchor='ra')
    for i, (fid, pct) in enumerate((('vanta', 38), ('gnash', 127), ('lumen', 64), ('nu', 91))):
        plate(img, 330 + i * 320, 960, F[fid]['name'], pct, SLOT[i], idle_frame(fid))
    return img


# ---------------------------------------------------------------- 2: a Limit super
def shot_limit():
    c = sanctum(dim=0.62)
    W0, G = 320, 250
    glow(c, W0 - 40, G - 40, 90, (160, 96, 255))
    for r in (50, 80, 110):
        ring(c, W0 - 40, G - 40, r, (216, 184, 255, 160), 2)
    place(c, move_frame('null', 'limit', 0.55), W0 - 60, G)
    rnd = random.Random(4)
    for (vx, vy, fid) in ((W0 + 70, G - 30, 'melodie'), (W0 + 150, G - 60, 'kami')):
        place(c, move_frame(fid, 'hitstun', 0.5), vx, vy, flip=True)
        d = ImageDraw.Draw(c)
        for _ in range(4):
            a = rnd.uniform(0, math.pi)
            L = 34
            d.line([(vx - math.cos(a) * L, vy - 26 - math.sin(a) * L), (vx + math.cos(a) * L, vy - 26 + math.sin(a) * L)], fill=(255, 255, 255, 255), width=2)
            d.line([(vx - math.cos(a) * L + 1, vy - 25 - math.sin(a) * L), (vx + math.cos(a) * L + 1, vy - 25 + math.sin(a) * L)], fill=(200, 154, 255, 255), width=1)
    img = up(c)
    # the cut-in banner
    band = Image.new('RGBA', (2600, 220), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    bd.rectangle([0, 0, 2600, 220], fill=(255, 205, 60, 255))
    bd.rectangle([0, 26, 2600, 194], fill=(16, 10, 30, 255))
    text(band, 'LIMIT:  ZERO', 1300, 110, 72, fill=(216, 184, 255), stroke=8, anchor='mm')
    band = band.rotate(6, expand=True, resample=Image.NEAREST)
    img.alpha_composite(band, ((1920 - band.width) // 2, -40))
    text(img, 'FILL YOUR LIMIT.  UNLEASH A CINEMATIC SUPER.', 960, 1000, 32, anchor='mm')
    return img


# ---------------------------------------------------------------- the city's pictures (GOLDEN DUSK; lobby_art.py)
CITY_X0, CITY_Y0 = -2100, -580


def city_full():
    """The whole city picture stitched from its tiles (world x = CITY_X0 + px, y = CITY_Y0 + py)."""
    full = Image.new('RGBA', (4200, 840), (0, 0, 0, 0))
    x = 0
    i = 1
    while os.path.exists(os.path.join(ASSETS, 'stage_city_p%d.png' % i)):
        t = asset('stage_city_p%d' % i)
        full.alpha_composite(t, (x, 0))
        x += t.width
        i += 1
    return full


def city_view(vx, vy):
    """A 640x360 view of the city with its sky, top-left at world (vx, vy); returns (canvas, world->canvas)."""
    c = asset('stage_city_sky').resize((640, 360), Image.NEAREST)
    c.alpha_composite(city_full().crop((vx - CITY_X0, vy - CITY_Y0, vx - CITY_X0 + 640, vy - CITY_Y0 + 360)))
    return c, (lambda wx, wy: (wx - vx, wy - vy))


# OLD WICK's skins, made the same way as tools/roblox/export.mjs RECOLORS (a brightness ramp + its touch)
RAMPS = {'glowcap': [(6, 16, 24), (12, 46, 56), (20, 96, 104), (46, 176, 180), (140, 250, 250)],
         'static': [(10, 10, 12), (58, 58, 64), (116, 116, 124), (176, 176, 184), (236, 236, 240)],
         'stone': [(26, 28, 38), (58, 64, 80), (98, 108, 126), (150, 162, 180), (206, 214, 226)]}


def recolor(fr, kind):
    """A fighter frame in one of OLD WICK's skins (same idea as the export: shading kept, outline kept)."""
    img, org = fr
    img = img.copy()
    p = img.load()
    rnd = random.Random(7)
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = p[x, y]
            if a == 0:
                continue
            lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255
            sat = (max(r, g, b) - min(r, g, b)) / 255
            if lum < 0.09:
                continue
            ramp = RAMPS[kind]
            c = ramp[min(len(ramp) - 1, int(lum * (len(ramp) - 0.01)))]
            if sat > 0.45 and lum > 0.3:
                c = {'glowcap': (150, 255, 110), 'static': (250, 250, 255) if rnd.random() < 0.6 else (150, 150, 160), 'stone': (200, 138, 255)}[kind]
            elif kind == 'static' and y % 2:
                c = tuple(max(0, v - 18) for v in c)
            p[x, y] = (*c, a)
    return img, org


# ---------------------------------------------------------------- 3: the Sky City lobby
def shot_city():
    c, P = city_view(-330, -300)
    place(c, idle_frame('kami', 3), *P(-150, 0))
    place(c, idle_frame('melodie', 5, look='seraph'), *P(100, 0), flip=True)
    place(c, idle_frame('gnash', 2), *P(250, 0), flip=True)
    place(c, move_frame('aero', 'nair', 0.5), *P(-60, -120))
    place(c, idle_frame('hero-knight', 4), *P(-215, -150))
    place(c, idle_frame('vanta', 1, look='chrome'), *P(205, -150), flip=True)
    img = up(c)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 900, 1920, 1080], fill=(22, 10, 40))
    text(img, 'EXPLORE THE SKY CITY', 960, 950, 56, fill=(255, 205, 60), anchor='mm')
    text(img, 'SHOP  -  LOCKER  -  BATTLE PASS  -  ARENA GATES  -  STORY  -  BOSS FIGHTS', 960, 1030, 22, stroke=4, anchor='mm')
    return img


# ---------------------------------------------------------------- 3b: NEON ALLEY and the TRADING POST
def shot_trade():
    c, P = city_view(-1930, -290)
    place(c, recolor(idle_frame('gnash', 2), 'glowcap'), *P(-1680, 0))
    place(c, idle_frame('vanta', 1, look='redline'), *P(-1540, 0), flip=True)
    place(c, idle_frame('lumen', 2), *P(-1790, -110))
    place(c, idle_frame('nu', 3), *P(-1420, -190), flip=True)
    img = up(c)
    # the swap arrows over the two traders
    cx, cy = P(-1610, -150)
    cx, cy = cx * 3, cy * 3
    d = ImageDraw.Draw(img)
    for (y, col, dirn) in ((cy - 22, (255, 74, 168), 1), (cy + 22, (60, 255, 230), -1)):
        d.line([(cx - 130, y), (cx + 130, y)], fill=col, width=12)
        ax = cx + 130 * dirn
        d.polygon([(ax, y - 26), (ax, y + 26), (ax + 40 * dirn, y)], fill=col)
    d.rectangle([0, 0, 1920, 170], fill=(16, 8, 30))
    text(img, 'TRADE WITH ANYONE', 960, 56, 60, fill=(60, 255, 230), anchor='mm')
    text(img, 'SWAP SKINS, KO EFFECTS, TRAILS AND COINS IN NEON ALLEY', 960, 128, 24, fill=(255, 140, 210), stroke=4, anchor='mm')
    return img


# ---------------------------------------------------------------- 3c: THE UNDERCITY (a tease, not the way in)
def shot_secret():
    full = Image.new('RGBA', (1200, 620), (0, 0, 0, 0))
    x = 0
    for i in (1, 2):
        t = asset('stage_city_under_p%d' % i)
        full.alpha_composite(t, (x, 0))
        x += t.width
    for nid, wx, fw, fh in (('hum', 3010, 64, 128), ('wick', 3600, 104, 120)):
        strip = asset('stage_npc_' + nid)
        full.alpha_composite(strip.crop((0, 0, fw, fh)), (wx - fw // 2 - 2600, 440 - fh + 2))
    vx, vy = 2900, -300
    c = full.crop((vx - 2600, vy + 440, vx - 2600 + 640, vy + 440 + 360))
    place(c, recolor(idle_frame('melodie', 2), 'stone'), 3290 - vx, 0 - vy)
    img = up(c)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 920, 1920, 1080], fill=(6, 8, 16))
    text(img, 'SOMETHING LIVES BELOW THE CITY...', 960, 975, 46, fill=(138, 240, 255), anchor='mm')
    text(img, 'FIND THE SECRETS.  MEET WHO LIVES THERE.  WEAR WHAT THEY SELL.', 960, 1040, 22, fill=(255, 200, 140), stroke=4, anchor='mm')
    return img


# ---------------------------------------------------------------- 4: the roster and costumes
def shot_roster():
    c = asset('stage_city_sky').resize((640, 360), Image.NEAREST)
    c.alpha_composite(Image.new('RGBA', c.size, (20, 12, 40, 120)))
    d = ImageDraw.Draw(c)
    ids = ['soul-summoner', 'mr-wake', 'hero-knight', 'nu', 'aero', 'gnash', 'lumen', 'vanta', 'kami', 'vitrail', 'null', 'melodie']
    looks = {'nu': 'inferno', 'lumen': 'phoenix', 'kami': 'gold'}
    WICK = {'gnash': 'glowcap', 'vanta': 'static', 'melodie': 'stone'}
    for i, fid in enumerate(ids):
        row, col = divmod(i, 6)
        x = 70 + col * 100
        y = 170 + row * 130
        d.ellipse([x - 26, y - 4, x + 26, y + 4], fill=(0, 0, 0, 90))
        fr = idle_frame(fid, 0, look=looks.get(fid, ''))
        if fid in WICK:
            fr = recolor(idle_frame(fid, 0), WICK[fid])
        place(c, fr, x, y)
    img = up(c)
    for i, fid in enumerate(ids):
        row, col = divmod(i, 6)
        text(img, F[fid]['name'] if fid != 'soul-summoner' else 'SOUL SUMMONER', (70 + col * 100) * 3, (170 + row * 130) * 3 + 34, 14 if fid == 'soul-summoner' else 18, stroke=4, anchor='mm')
    text(img, '12 FIGHTERS - ALL FREE', 960, 64, 56, fill=(255, 205, 60), anchor='mm')
    text(img, 'UNLOCK COSTUMES, KO EFFECTS, TRAILS AND NAME PLATES', 960, 134, 22, stroke=4, anchor='mm')
    return img


# ---------------------------------------------------------------- the icon
def icon():
    """GNASH and VANTA clashing in front of the purple star, under the dusk sky's ringed planet, with the logo.
    Built at 172x172 and scaled x3 like the game, so it reads as pixel art even at the small sizes Roblox shows."""
    sky = asset('stage_city_sky')
    c = sky.crop((40, 20, 40 + 200, 20 + 200)).resize((172, 172), Image.NEAREST)
    d = ImageDraw.Draw(c)
    c.alpha_composite(Image.new('RGBA', c.size, (20, 8, 40, 70)))
    glow(c, 86, 92, 84, (190, 110, 255))
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = 64 if i % 2 == 0 else 27
        pts.append((86 + math.cos(a) * r, 96 + math.sin(a) * r))
    d.polygon(pts, fill=hexc(0x7a44e0))
    inner = [(86 + (x - 86) * 0.8, 96 + (y - 96) * 0.8) for (x, y) in pts]
    d.polygon(inner, fill=hexc(0x9a66ff))
    for i in range(16):  # speed lines out of the clash
        a = i / 16 * math.tau
        d.line([(86 + math.cos(a) * 30, 104 + math.sin(a) * 30), (86 + math.cos(a) * 90, 104 + math.sin(a) * 90)], fill=(255, 240, 200, 70), width=1)
    d.rectangle([0, 152, 172, 172], fill=hexc(0x140a26))
    d.line([(0, 152), (172, 152)], fill=hexc(0xff4aa8), width=1)
    place(c, move_frame('gnash', 'fsmash', 0.45), 70, 160, scale=0.95)
    place(c, move_frame('vanta', 'fsmash', 0.45), 112, 160, flip=True, scale=1.3)
    glow(c, 90, 110, 22, (255, 230, 160))
    spark(c, 90, 110, 20)
    img = up(c, 3).crop((2, 2, 514, 514))
    text(img, 'OPERATION', 256, 24, 30, fill=(255, 255, 255), stroke=7, anchor='mt')
    text(img, 'REBIRTH', 256, 64, 64, fill=(255, 205, 60), stroke=10, anchor='mt')
    return img


shots = [('thumb_1_brawl', shot_brawl), ('thumb_2_city', shot_city), ('thumb_3_trade', shot_trade), ('thumb_4_limit', shot_limit),
         ('thumb_5_secret', shot_secret), ('thumb_6_roster', shot_roster)]
for name, fn in shots:
    fn().convert('RGB').save(os.path.join(OUT, name + '.png'))
icon().convert('RGB').save(os.path.join(OUT, 'icon.png'))
print('wrote', OUT)
