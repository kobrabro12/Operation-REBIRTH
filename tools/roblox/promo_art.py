"""The Roblox game page's pictures: the icon (512x512) and four thumbnails (1920x1080), built from the game's own art.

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
    isl = asset('stage_sky_sanctum')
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


# ---------------------------------------------------------------- 3: the Sky City lobby
def shot_city():
    sky = asset('stage_city_sky').resize((640, 360), Image.NEAREST)
    c = sky.copy()
    # stitch the city tiles, then cut the view: world x 70..710, y -270..90
    full = Image.new('RGBA', (2700, 700), (0, 0, 0, 0))
    x = 0
    for i in range(1, 4):
        t = asset('stage_city_p%d' % i)
        full.alpha_composite(t, (x, 0))
        x += t.width
    X0, Y0 = -1340, -440
    vx, vy = -320, -300
    c.alpha_composite(full.crop((vx - X0, vy - Y0, vx - X0 + 640, vy - Y0 + 360)))

    def P(wx, wy):
        return wx - vx, wy - vy
    place(c, idle_frame('kami', 3), *P(-150, 0))
    place(c, idle_frame('melodie', 5, look='seraph'), *P(110, 0), flip=True)
    place(c, idle_frame('gnash', 2), *P(250, 0), flip=True)
    place(c, move_frame('aero', 'nair', 0.5), *P(-90, -110))
    place(c, idle_frame('hero-knight', 4), *P(-210, -150))
    place(c, idle_frame('vanta', 1, look='chrome'), *P(200, -150), flip=True)
    img = up(c)
    for (wx, wy, name, col) in ((-205, -262, 'SHOP', (255, 120, 110)), (205, -292, 'BATTLE PASS', (255, 205, 60)), (-190, -118, 'CHALLENGES', (110, 220, 140))):
        sx, sy = P(wx, wy)
        text(img, name, sx * 3, sy * 3, 22, fill=col, stroke=5, anchor='mm')
    d = ImageDraw.Draw(img)
    d.rectangle([0, 900, 1920, 1080], fill=(16, 10, 30))
    text(img, 'EXPLORE THE SKY CITY', 960, 950, 56, fill=(255, 205, 60), anchor='mm')
    text(img, 'SHOP  -  LOCKER  -  BATTLE PASS  -  ARENA GATES  -  HALL OF CHAMPIONS', 960, 1030, 22, stroke=4, anchor='mm')
    return img


# ---------------------------------------------------------------- 4: the roster and costumes
def shot_roster():
    c = asset('stage_city_sky').resize((640, 360), Image.NEAREST)
    c.alpha_composite(Image.new('RGBA', c.size, (20, 12, 40, 120)))
    d = ImageDraw.Draw(c)
    ids = ['soul-summoner', 'mr-wake', 'hero-knight', 'nu', 'aero', 'gnash', 'lumen', 'vanta', 'kami', 'vitrail', 'null', 'melodie']
    looks = {'vanta': 'redline', 'nu': 'inferno', 'lumen': 'phoenix', 'kami': 'gold', 'melodie': 'astral'}
    for i, fid in enumerate(ids):
        row, col = divmod(i, 6)
        x = 70 + col * 100
        y = 170 + row * 130
        d.ellipse([x - 26, y - 4, x + 26, y + 4], fill=(0, 0, 0, 90))
        place(c, idle_frame(fid, 0, look=looks.get(fid, '')), x, y)
    img = up(c)
    for i, fid in enumerate(ids):
        row, col = divmod(i, 6)
        text(img, F[fid]['name'] if fid != 'soul-summoner' else 'SOUL SUMMONER', (70 + col * 100) * 3, (170 + row * 130) * 3 + 34, 14 if fid == 'soul-summoner' else 18, stroke=4, anchor='mm')
    text(img, '12 FIGHTERS - ALL FREE', 960, 64, 56, fill=(255, 205, 60), anchor='mm')
    text(img, 'UNLOCK COSTUMES, KO EFFECTS, TRAILS AND NAME PLATES', 960, 134, 22, stroke=4, anchor='mm')
    return img


# ---------------------------------------------------------------- the icon
def icon():
    c = Image.new('RGBA', (172, 172), hexc(0x1c1040))
    d = ImageDraw.Draw(c)
    for i, col in enumerate((0x3d2a8a, 0x2c1e6a, 0x1c1040)):
        d.rectangle([0, i * 57, 172, (i + 1) * 57], fill=hexc(col))
    glow(c, 86, 70, 70, (168, 98, 255))
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = 56 if i % 2 == 0 else 23
        pts.append((86 + math.cos(a) * r, 74 + math.sin(a) * r))
    d.polygon(pts, fill=hexc(0x6a3cc8))
    d.rectangle([0, 150, 172, 172], fill=hexc(0x120a2a))
    place(c, idle_frame('vanta', 0), 88, 162, scale=2.0)
    img = up(c, 3).crop((2, 2, 514, 514))
    text(img, 'OPERATION', 256, 22, 28, fill=(255, 255, 255), stroke=6, anchor='mt')
    text(img, 'REBIRTH', 256, 62, 60, fill=(255, 205, 60), stroke=9, anchor='mt')
    return img


shots = [('thumb_1_brawl', shot_brawl), ('thumb_2_limit', shot_limit), ('thumb_3_city', shot_city), ('thumb_4_roster', shot_roster)]
for name, fn in shots:
    fn().convert('RGB').save(os.path.join(OUT, name + '.png'))
icon().convert('RGB').save(os.path.join(OUT, 'icon.png'))
print('wrote', OUT)
