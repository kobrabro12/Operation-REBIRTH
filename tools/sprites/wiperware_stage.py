"""SECTOR ZERO - WIPERWARE's arena, as a 3D stage rendered with the PS1 kit (hanz_3d.py, through wiperware_3d.py's
colours and pieces): the inside of a dying computer, hanging in a red void.

The fighting area (game units: x right, game y = -z here, 0 = the main stage's top):
  - MAIN: a huge motherboard, x -280..280, its front edge a row of gold card contacts; chips, capacitors and the
    CPU with its heatsink along the back; cables and plugs dangling underneath
  - two RAM STICKS (pass-through) at x -165 / 165, y -95
  - a FLOPPY DISK (pass-through) on top, x 0, y -175
Behind: his giant cracked CRT with the skull on it (spikes and all), two server towers full of red LEDs, a huge human
heart hanging on cables, thorny red cables, floating error pop-ups, loose red voxels drifting.

Run:  python3 stage_3d.py  ->  out/stage_raw_game.png / stage_raw_hero.png, then stage_compose.py frames them
"""
import os, sys, math, random
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiperware_3d as WW
from wiperware_3d import H, Mesh, sphere, disc
import wiperware_faces as FX
import bpy
from mathutils import Vector

OUT = '/tmp/wiperware_out'; os.makedirs(OUT, exist_ok=True)
H.FOG = (1100.0, 2600.0, (0.32, 0.03, 0.05), 0.85)
FX.GLYPHS.update({'D': ['110', '101', '101', '101', '110'], 'L': ['100', '100', '100', '100', '111'], 'T': ['111', '010', '010', '010', '010'],
                  '4': ['101', '101', '111', '001', '001'], '0': ['111', '101', '101', '101', '111'], 'I': ['111', '010', '010', '010', '111'],
                  'Y': ['101', '101', '010', '010', '010'], 'U': ['101', '101', '101', '101', '111'], 'P': ['110', '101', '110', '100', '100'],
                  'W': ['101', '101', '111', '111', '101'], 'G': ['011', '100', '101', '101', '011'], 'M': ['101', '111', '111', '101', '101'],
                  'K': ['101', '101', '110', '101', '101'], 'F': ['111', '100', '110', '100', '100'], 'B': ['110', '101', '110', '101', '110']})

C = WW   # colours


def popup_tex(lines, seed):
    """A 64x40 error pop-up for a floating window: grey, red title bar, ? and X, a skull icon, pixel text."""
    im = Image.new('RGB', (64, 40), (212, 210, 206)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 63, 39), outline=(30, 30, 34)); d.rectangle((2, 2, 61, 8), fill=(214, 22, 30))
    for bx in (50, 56): d.rectangle((bx, 3, bx + 4, 7), fill=(212, 210, 206))
    d.line((57, 4, 59, 6), fill=(20, 20, 24)); d.line((59, 4, 57, 6), fill=(20, 20, 24))
    d.ellipse((5, 15, 13, 23), fill=(20, 20, 24)); d.line((4, 24, 14, 30), fill=(20, 20, 24), width=2); d.line((14, 24, 4, 30), fill=(20, 20, 24), width=2)
    for i, t in enumerate(lines): FX.word(d, 18, 14 + i * 8, t, (20, 20, 24) if i else (190, 16, 24))
    p = os.path.join(OUT, 'popup_%d.png' % seed); im.save(p)
    t = bpy.data.images.load(p); t.colorspace_settings.name = 'sRGB'
    return t


def mats_with(base, tex, name):
    """The PS1 materials with the textured slot swapped for `tex`."""
    m = dict(base); m['face'] = H.emit(name, 'Lit', tex=tex); return m


def stage(objs):
    """The fighting area: the motherboard, the two RAM sticks, the floppy disk."""
    m = Mesh(); rr = random.Random(3)
    m.box((0, 0, -12), (560, 140, 24), lambda c, n: C.PCB if n[2] > 0.5 else 0x174a2a)           # the board
    m.box((0, 4, -34), (520, 120, 20), C.CASE)                                                    # its black underside
    for i in range(46):                                                                           # gold card contacts on the edge
        m.box((-270 + i * 12, -70.6, -12), (8, 1.4, 18), C.GOLD)
    for i in range(18):                                                                           # gold traces across the top
        x = -260 + i * 30 + rr.uniform(-6, 6)
        m.box((x, -40 + rr.uniform(-10, 10), 0.4), (2, rr.uniform(30, 60), 0.8), C.GOLD)
        m.box((x + 8, -10, 0.4), (16, 2, 0.8), C.GOLD)
    for x, w, d_ in ((-220, 40, 30), (-120, 30, 24), (110, 36, 28), (220, 44, 30)):              # chips along the back
        m.box((x, 42, 5), (w, d_, 10), C.CASE)
        for k in range(int(w / 6)): m.box((x - w / 2 + 3 + k * 6, 42 - d_ / 2 - 1.5, 2), (2, 3, 2), C.STEEL)
        m.box((x - w / 2 + 6, 42 - d_ / 2 - 0.4, 8), (3, 1, 3), C.LED)
    for x in (-170, -160, -60, 60, 165, 175, 260):                                                # capacitors
        disc(m, (x, 50, 10), 6, 20, C.CASE2, axis='z', n=8); disc(m, (x, 50, 20.5), 6.2, 1, C.STEEL, axis='z', n=8)
    m.box((0, 38, 8), (90, 50, 16), C.CASE2)                                                      # the CPU and its heatsink
    for k in range(11): m.box((-40 + k * 8, 38, 30), (3, 46, 28), C.STEEL if k % 2 else C.STEEL2)
    m.box((0, 13, 12), (40, 1, 4), C.LED)
    objs['stage'] = m
    c = Mesh()                                                                                    # cables and plugs hanging underneath
    for i in range(14):
        p = Vector((-240 + i * 36 + rr.uniform(-10, 10), rr.uniform(-40, 40), -44))
        d = Vector((rr.uniform(-0.3, 0.3), 0, -1))
        for k in range(rr.randint(4, 9)):
            q = p + d * rr.uniform(14, 22); c.limb(tuple(p), tuple(q), 2.2, 2.2, rr.choice((C.CABLE, C.CABLE, C.STRIPE_R)), sides=5)
            d = (d + Vector((rr.uniform(-0.3, 0.3), 0, -0.1))).normalized(); p = q
        c.box(tuple(p), (7, 7, 9), C.PLUG); c.box(tuple(p + Vector((0, 0, -6))), (2, 5, 4), C.GOLD)
    objs['stage_cables'] = c
    r = Mesh()                                                                                    # RAM sticks
    for sx in (-165, 165):
        r.box((sx, 0, 89), (120, 10, 12), C.PCB)
        for k in range(6): r.box((sx - 50 + k * 20, -5.8, 90), (14, 1.6, 8), C.CASE)
        for k in range(20): r.box((sx - 57 + k * 6, -5.4, 84), (3, 1, 3), C.GOLD)
        r.box((sx + 55, -5.6, 93), (3, 1, 3), C.LED)
    objs['ram'] = r
    f = Mesh()                                                                                    # the floppy disk
    f.box((0, 0, 172), (100, 100, 6), 0x2a3c8a)
    f.box((0, -36, 175.4), (46, 28, 1), C.STEEL); f.box((8, -36, 176), (10, 20, 1), 0x2a3c8a)    # metal shutter
    f.box((0, 18, 175.4), (76, 52, 0.8), C.PAPER)
    f.box((0, -50.6, 172), (98, 1, 5), C.CASE)
    objs['floppy'] = f


def monitor(objs, base_mats, skull, rr):
    """His giant cracked CRT with the skull on it (the concept stage, not the boss fight - there he IS the monitor)."""
    mon = Mesh(); X, Y, Z = 0, 700, 150
    col = lambda c, n: C.BEIGE3 if n[0] > 0.6 else C.BEIGE2 if n[2] < -0.5 or n[0] < -0.6 else C.BEIGE
    mon.hull([(X + x, Y + y, Z + z) for x in (-200, 200) for y in (-60, 60) for z in (-150, 160)], col)
    mon.hull([(X + x, Y + y, Z + z) for x in (-150, 150) for y in (60, 200) for z in (-110, 130)], col)
    mon.box((X - 30, Y - 61, Z - 130), (220, 2, 14), C.CASE); disc(mon, (X + 150, Y - 61, Z - 130), 12, 2, C.BEIGE3, n=10)
    for s in (-1, 1):
        mon.limb((X + s * 160, Y - 20, Z + 158), (X + s * 270, Y, Z + 380), 46, 2, C.SPIKE, sides=6)
        mon.box((X + s * 160, Y - 20, Z + 166), (100, 100, 20), C.STEEL2)
    objs['monitor'] = mon
    scr = Mesh(); pts = []
    for x in np.linspace(-180, 180, 9):
        for z in np.linspace(-110, 150, 8):
            pts.append((X + x, Y - 61 - 14 * (1 - (x / 180) ** 2) * (1 - ((z - 20) / 130) ** 2), Z + z))
    pts += [(X + x, Y - 60, Z + z) for x in (-180, 180) for z in (-110, 150)]
    scr.hull(pts, C.SCREEN, uvface=lambda c, n: n[1] < -0.5)
    objs['monitor_screen'] = (scr, mats_with(base_mats, skull, 'm_bigscreen'), (X - 180, X + 180, Z - 110, Z + 150))
    cr = Mesh()                                                                                   # a crack across the glass
    p = Vector((X + 60, Y - 76, Z + 150))
    for k in range(8):
        q = p + Vector((rr.uniform(-30, 10), 0, -rr.uniform(20, 40))); cr.limb(tuple(p), tuple(q), 1.6, 1.6, C.CASE, sides=4); p = q
    objs['crack'] = cr


def backdrop(objs, base_mats, skull, boss=False):
    """Everything behind the fight: his giant CRT, server towers, the hanging heart, cables, pop-ups, loose voxels."""
    rr = random.Random(11)
    if not boss: monitor(objs, base_mats, skull, rr)
    t = Mesh()                                                                                    # server towers
    for sx, sy, h in ((-640, 520, 900), (640, 520, 900), (-420, 980, 1000), (420, 980, 1000)):
        t.box((sx, sy, h / 2 - 420), (150, 150, h), lambda c, n: C.CASE2 if n[0] * sx < 0 else C.CASE)
        for row in range(int(h / 22)):
            for k in range(5):
                if rr.random() < 0.55:
                    t.box((sx - 50 + k * 24, sy - 76, -400 + row * 22), (10, 2, 5), C.LED if rr.random() < 0.8 else C.HALO)
            if row % 4 == 0: t.box((sx, sy - 75.5, -410 + row * 22), (146, 1, 2), C.STEEL2)
    objs['towers'] = t
    w = Mesh()                                                                                    # thorny red cables across the back
    for (a, b, sag) in (((-560, 420, 360), (-120, 420, 330), 120), ((120, 420, 330), (560, 420, 380), 140),
                        ((-560, 300, 120), (-380, 300, -60), 60), ((560, 300, 140), (390, 300, -40), 60),
                        ((-400, 600, 420), (400, 650, 420), 260)):
        A, B = Vector(a), Vector(b); prev = A
        for i in range(1, 17):
            t_ = i / 16; q = A.lerp(B, t_) + Vector((0, 0, -sag * math.sin(t_ * math.pi)))
            w.limb(tuple(prev), tuple(q), 4, 4, C.SPIKE2 if i % 3 else C.CABLE, sides=5)
            if i % 2: w.limb(tuple(q), tuple(q + Vector((rr.uniform(-10, 10), -4, rr.choice((-1, 1)) * 12))), 2.4, 0.3, C.SPIKE, sides=4)
            prev = q
    objs['thorns'] = w
    v = Mesh()                                                                                    # loose red voxels drifting
    for i in range(140):
        x = rr.uniform(-560, 560); y = rr.uniform(120, 700); z = rr.uniform(-320, 400)
        if abs(x) < 300 and -80 < z < 200 and y < 200: continue
        s = rr.uniform(4, 14)
        v.box((x, y, z), (s, s, s), rr.choice((C.CAPE1, C.CAPE2, C.CAPE3, C.CAPE4, C.CAPE1)))
    objs['voxels'] = v
    texts = [['ERROR', 'NO ESCAPE'], ['DELETE?', 'YES  YES'], ['404', 'U NOT FOUND'], ['SCAN', 'FOUND U'], [':)', 'BYE']]
    spots = [(-420, 300, 330), (360, 300, 300), (-300, 260, -190), (330, 260, -170), (470, 520, 90)]
    for i, (pos, lines) in enumerate(zip(spots, texts)):
        pm = Mesh(); wdt, hgt = 96, 60
        pm.box(pos, (wdt, 4, hgt), 0xd4d2ce)
        pts = [(pos[0] + x, pos[1] - 2.2, pos[2] + z) for x in (-wdt / 2 + 2, wdt / 2 - 2) for z in (-hgt / 2 + 2, hgt / 2 - 2)]
        pts += [(p[0], p[1] + 0.5, p[2]) for p in pts]
        pm.hull(pts, C.SCREEN, uvface=lambda c, n: n[1] < -0.5)
        objs['popup_%d' % i] = (pm, mats_with(base_mats, popup_tex(lines, i), 'm_pop%d' % i), (pos[0] - wdt / 2 + 2, pos[0] + wdt / 2 - 2, pos[2] - hgt / 2 + 2, pos[2] + hgt / 2 - 2))
    if boss: return None, None
    # the giant hanging heart
    parts = {}; WW.heart(parts); objs['big_heart'] = parts['heart']
    hc = Mesh(); HP = Vector((-330, 420, 190)); S = 5.2
    for ax, az in ((-7.5, 13), (-1, 19), (5.5, 14), (6, 8)):
        A = HP + Vector((ax, 0, az)) * S; B = A + Vector((rr.uniform(-60, 60), 20, 400)); prev = A
        for i in range(1, 9):
            q = A.lerp(B, i / 8) + Vector((0, 0, -30 * math.sin(i / 8 * math.pi))); hc.limb(tuple(prev), tuple(q), 3, 3, rr.choice((C.CABLE, C.STRIPE_R, C.STEEL2)), sides=5); prev = q
    for i, dz in enumerate((-20, -26, -34)): sphere(hc, tuple(HP + Vector((5.5, -1.5, dz)) * S), 4, C.BLOOD, n=4)
    objs['big_heart_cables'] = hc
    return HP, S


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    H.render_settings(); H.lights()
    base = H.materials()
    skull = bpy.data.images.load(os.path.join(OUT, 'skull_tex.png')); skull.colorspace_settings.name = 'sRGB'
    objs = {}
    stage(objs); HP, S = backdrop(objs, base, skull)
    for nm, m in objs.items():
        if isinstance(m, tuple): ob = H.to_object(nm, m[0], m[1], face_box=m[2])
        else: ob = H.to_object(nm, m, base)
        if nm == 'big_heart': ob.location = HP; ob.scale = (S, S, S)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.clip_end = 8000
    return sc, cam


def shoot(sc, cam, name, loc, tgt, lens):
    """Places the camera, bakes the light for it, renders."""
    cam.location = loc; cam.data.lens = lens
    cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    for ob in sc.objects:
        if ob.type == 'MESH': H.light_up(ob, cam, snap=False)
    sc.render.resolution_x, sc.render.resolution_y = 640, 360
    sc.render.filepath = os.path.join(OUT, name); bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    sc, cam = build()
    shoot(sc, cam, 'stage_raw_game.png', (0, -1000, 300), (0, 0, 70), 38)                # the way the game frames it
    shoot(sc, cam, 'stage_raw_hero.png', (-470, -560, -40), (40, 160, 110), 28)        # a low dramatic angle
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'sector_zero.blend'))
    print('rendered')
