"""The three new fighters' animations - LUMEN (lumen_draw.py), VANTA (vanta_draw.py) and KAMI (kami_draw.py) - on
NU's puppet rig with show_moves.build: NU's normals (jab, tilts, smashes, aerials, grab, throws, reactions) plus each
fighter's own idle, specials, Limit and taunt (`OWN[name]`). Writes public/assets/fighters/<id>/[<costume>/] (idle /
run / jump / fall strips 64x64, moves 112x104 at 36 a row, feet at 56,95, icon) and src/fighters/<xx>Moves.js.

  python3 tools/sprites/trio_moves.py [lumen|vanta|kami|vitrail|null|melodie ...] [--preview DIR]   (NULL: null_draw.py, MELODIE: melodie_draw.py)
"""
import os, sys, math
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import nu_moves as N
from nu_moves import P, k, mix, legs, REST, DEEP, CROUCH, TUCK, STANCE, LIFT, SLAM, HORN_UP, POINT, SHOVE, TOSS, FALL, HOLD
from show_moves import build
import lumen_draw, vanta_draw, kami_draw, vitrail_draw, null_draw, melodie_draw, limit_draw, webw_draw, bounce_draw

def move(t, keys, step=1, smear=(), loop=False):
    """One of the fighter's own moves, in show_moves' format (ticks, keys, step, smear parts, loops, centre)."""
    return (t, keys, step, smear, loop, None)

UP_HIGH = mix(HORN_UP, mic=(10, 0, 0))                                     # the front arm (staff / cards / fan) held high
ARMS_WIDE = P(torso=(-8, 0, -1), head=(-16, 0, 0), fupper=(-140, 0, -1), ffore=(-20, 0, 0), bupper=(-140, 0, -1), bfore=(-20, 0, 0), root=(0, 0, -2, 0.96, 1.05))
HUG = P(torso=(18, 1, 2), head=(16, 1, 1), fupper=(40, 0, 0), ffore=(110, 0, 0), bupper=(50, 0, 0), bfore=(-90, 0, 0), **CROUCH)
WIND = P(torso=(-16, -2, 0), head=(8, 0, 0), fupper=(30, 0, 0), ffore=(60, 0, 0), bupper=(-40, 0, 0), bfore=(-30, 0, 0), root=(0, -3, 0), **STANCE)

# ======================================================================= LUMEN
def lumen_idle():
    """Floating: a slow breath, the staff swaying, her free hand drifting, the hood's tail streaming."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48
        out.append(k(i, P(root=(0, 0, round(math.sin(ph) * 1.2), 1, 1), torso=(-2 + 2 * math.sin(ph), 0, 0), head=(-6 + 4 * math.sin(ph + 1), 0, 0), hair=(8 * math.sin(ph + 0.6), 0, 0),
                          fupper=(-6 + 4 * math.sin(ph), 0, 0), ffore=(10, 0, 0), mic=(6 * math.sin(ph + 0.4), 0, 0), bupper=(-30 + 14 * math.sin(ph + 2), 0, 0), bfore=(-40 + 10 * math.sin(ph), 0, 0),
                          **legs(6, 10, -4, 14, 10, 6)), 'linear'))
    return out

LUMEN = {
    # PLANT STAR: the staff swung up, then planted in the air ahead with a flick
    'neutralB': move(30, [k(0, REST), k(7, UP_HIGH, 'out'), k(12, mix(POINT, mic=(-30, 0, 0)), 'snap'), k(20, mix(POINT, mic=(-20, 0, 0)), 'linear'), k(30, REST, 'back')]),
    # COMET: wound back, then the staff thrust forward - the comet leaves its crescent
    'sideB': move(32, [k(0, REST), k(8, WIND, 'out'), k(12, mix(SHOVE, mic=(-70, 0, 0)), 'snap'), k(22, mix(SHOVE, mic=(-60, 0, 0)), 'linear'), k(32, REST, 'back')]),
    # STARBLINK: curls in, then stretches up as she bursts into light (the game hides her while she travels)
    'upb': move(36, [k(0, REST), k(6, mix(HUG, mic=(20, 0, 0)), 'out'), k(12, LIFT, 'snap'), k(24, mix(LIFT, root=(0, 0, -3, 0.9, 1.1))), k(36, FALL)]),
    # CONSTELLATE: staff raised to the sky in both hands... then driven down
    'downB': move(40, [k(0, REST), k(10, ARMS_WIDE, 'out'), k(22, mix(ARMS_WIDE, head=(-24, 0, 0))), k(29, mix(SLAM, mic=(60, 0, 0)), 'snap'), k(40, REST, 'back')]),
    # THE STARFALL: staff to the sky, holding, swaying - then down on the last shard
    'limit': move(150, [k(0, REST), k(14, ARMS_WIDE, 'out')] + [k(14 + 12 * j, mix(ARMS_WIDE, torso=(-8 + 4 * (j % 2), 0, -1), head=(-20 - 4 * (j % 2), 0, 0))) for j in range(1, 9)] +
                  [k(124, mix(SLAM, mic=(60, 0, 0)), 'snap'), k(150, REST, 'back')], step=2),
    # TAUNT: STAFF TWIRL - spins the staff round her hand twice, then plants it
    'taunt': move(72, [k(0, REST), k(8, mix(POINT, mic=(0, 0, 0)), 'out')] + [k(8 + 6 * j, mix(POINT, mic=(-90 * j, 0, 0)), 'linear') for j in range(1, 9)] + [k(72, REST, 'back')], step=2),
}

# ======================================================================= VANTA
# He holds TWO katanas in a REVERSE GRIP (vanta_draw.py): the hilt rises out of the top of each fist and the blade runs
# down out of the bottom - in his guard the front fist is up at his chest, the back one low at his hip, both blades
# trailing back (the back one is the part `bsword`, turned like `mic`).
GUARD = dict(fupper=(-10, 0, 0), ffore=(-70, 0, 0), mic=(120, 0, 0), bupper=(20, 0, 0), bfore=(-30, 0, 0), bsword=(40, 0, 0))
BACK_LOW = dict(bupper=(30, 0, 0), bfore=(-20, 0, 0), bsword=(40, 0, 0))   # the back blade held low behind him

def vanta_idle():
    """Street samurai at rest: twin reverse-grip guard - front fist up at his chest, back fist at his hip, both blades
    trailing back - weight rolling foot to foot, the scarf streaming, and once a loop he spins the front katana a full
    turn round his fist while the back one dips and flicks."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48
        q = max(0.0, min(1.0, (i - 120) / 40))                                                 # the spin: frames 120-160
        spin = (1 - math.cos(q * math.pi)) / 2
        out.append(k(i, P(torso=(10 + 2 * math.sin(ph), 1, 1), head=(-8 + 3 * math.sin(ph + 1), 0, 0), hair=(10 * math.sin(ph + 0.4), 0, 0),
                          fupper=(-10 + 4 * math.sin(ph) - 20 * math.sin(q * math.pi), 0, 0), ffore=(-70 + 3 * math.sin(ph + 0.5), 0, 0), mic=(120 - 360 * spin, 0, 0),
                          bupper=(20 + 6 * math.sin(ph), 0, 0), bfore=(-30 + 4 * math.sin(ph + 1), 0, 0), bsword=(15 + 30 * math.sin(q * math.pi), 0, 0),
                          root=(0, 1, 1, 1, 1), **legs(12, -10, -12, 14, 8 + 2 * math.sin(ph), 4)), 'linear'))
    return out

DRAW_STANCE = P(torso=(22, 2, 3), head=(-18, 1, 1), fupper=(80, 0, 0), ffore=(10, 0, 0), mic=(160, 0, 0), bupper=(30, 0, 0), bfore=(-10, 0, 0), bsword=(40, 0, 0), root=(0, 2, 4, 1.05, 0.95), **legs(26, -20, -26, 30, 10, 6))
CROSS = mix(SHOVE, torso=(-10, 0, -1), head=(-6, 0, 0), fupper=(-60, 0, 0), ffore=(-60, 0, 0), mic=(150, 0, 0), root=(0, 6, 0, 1.08, 0.94), **BACK_LOW)
CROSS2 = mix(CROSS, fupper=(-80, 0, 0), ffore=(-50, 0, 0), mic=(170, 0, 0))
# RISING MOON (up tilt / up smash): crouched, front blade low ahead - it sweeps forward, straight up over his head, and
# back; the back blade follows it up a beat later (the second moon)
UW = mix(CROUCH, torso=(26, 2, 3), head=(-14, 1, 1), hair=(-10, 0, 0), fupper=(70, 0, 0), ffore=(40, 0, 0), mic=(150, 0, 0), **BACK_LOW)
US = mix(CROUCH, torso=(6, 0, 1), head=(-18, 0, 0), fupper=(-70, 0, 0), ffore=(-20, 0, 0), mic=(-50, 0, 0), bupper=(40, 0, 0), bfore=(-30, 0, 0), bsword=(40, 0, 0), root=(0, 2, -1, 1.02, 0.98))
UT = mix(LIFT, torso=(-14, 0, -1), head=(-30, 0, 0), hair=(20, 0, 0), fupper=(-150, 0, -1), ffore=(-20, 0, 0), mic=(-25, 0, 0), bupper=(-40, 0, 0), bfore=(-40, 0, 0), bsword=(20, 0, 0), root=(0, 0, -5, 0.88, 1.14))
UF = mix(LIFT, torso=(-20, -1, -1), head=(-34, 0, 0), hair=(26, 0, 0), fupper=(-190, 0, -1), ffore=(-20, 0, 0), mic=(-90, 0, 0), bupper=(-150, 0, 0), bfore=(-20, 0, 0), bsword=(-20, 0, 0), root=(0, -1, -3, 0.93, 1.08))
UW_DEEP = mix(UW, torso=(32, 2, 4), head=(-10, 1, 2), mic=(160, 0, 0), root=(0, 0, 0, 1.14, 0.8), **legs(36, -50, -34, 50, 14, -14))
SWING = ('ffore', 'mic', 'ffist', 'bfore', 'bsword')
VANTA = {
    # RISING MOON (up tilt): a quick crouch, then the blade whips up in front of him, over his head and behind
    'utilt': move(30, [k(0, REST), k(5, UW, 'out'), k(7, US, 'snap'), k(10, UT, 'snap'), k(14, UF, 'out'), k(20, mix(UF, mic=(-100, 0, 0), bupper=(-170, 0, 0), bfore=(-10, 0, 0), bsword=(-80, 0, 0), root=(0, -1, -2, 0.96, 1.04)), 'linear'),
                       k(30, REST, 'back')], smear=SWING),
    # RISING MOON (up smash): sinks deep, trembling, then springs up off the floor on the swing - a hop and a full arc
    'usmash': move(46, [k(0, REST), k(10, UW_DEEP, 'out'), k(13, mix(UW_DEEP, torso=(34, 2, 4), root=(0, 1, 0, 1.15, 0.79)), 'linear'), k(15, mix(UW_DEEP, torso=(31, 2, 4)), 'linear'),
                        k(17, mix(US, root=(0, 2, -3, 0.98, 1.04)), 'snap'), k(20, mix(UT, root=(0, 0, -12, 0.84, 1.2), **legs(14, 20, -10, 30, 10, 10)), 'snap'),
                        k(25, mix(UF, root=(0, -1, -10, 0.9, 1.12), **legs(18, 24, -14, 34, 10, 10)), 'out'), k(33, mix(UF, mic=(-110, 0, 0), bupper=(-170, 0, 0), bfore=(-10, 0, 0), bsword=(-80, 0, 0), root=(0, -1, -2, 0.96, 1.04)), 'inout'),
                        k(46, REST, 'back')], smear=SWING),
    # IAI (neutral, held): sinks into a draw stance, fist at his hip, the blade low - loops while special is held
    'neutralB': move(24, [k(0, mix(DRAW_STANCE, torso=(20, 2, 3))), k(12, mix(DRAW_STANCE, torso=(24, 2, 4), head=(-20, 1, 1)), 'inout'), k(24, mix(DRAW_STANCE, torso=(20, 2, 3)), 'inout')], loop=True),
    # IAI CUT: the release - his fist sweeps across, the blade trailing flat behind it, then the follow-through
    'iaicut': move(26, [k(0, DRAW_STANCE), k(3, CROSS, 'snap'), k(12, CROSS2, 'out'), k(26, REST, 'back')]),
    # GHOST DASH (side): a low lunge, fist ahead, the blade trailing back
    'sideB': move(30, [k(0, mix(CROUCH, **GUARD)), k(4, mix(SHOVE, torso=(40, 4, 4), head=(-30, 2, 0), fupper=(10, 0, 0), ffore=(-70, 0, 0), mic=(120, 0, 0), bsword=(40, 0, 0), root=(0, 6, 4, 1.15, 0.85)), 'snap'),
                       k(20, mix(SHOVE, torso=(34, 4, 3), head=(-26, 2, 0), fupper=(0, 0, 0), ffore=(-70, 0, 0), mic=(125, 0, 0), bsword=(40, 0, 0), root=(0, 6, 3, 1.1, 0.88)), 'linear'), k(30, REST, 'back')]),
    # NEON WIRE (up): fires the wire from his free hand, up and ahead, then rides it up, the blade hanging below him
    'upb': move(36, [k(0, CROUCH), k(5, mix(HORN_UP, bupper=(-150, 0, 0), bfore=(-10, 0, 0), mic=(170, 0, 0)), 'snap'), k(16, mix(LIFT, mic=(170, 0, 0)), 'out'), k(28, mix(LIFT, mic=(160, 0, 0), root=(0, 0, -2, 0.92, 1.08))), k(36, FALL)]),
    # SAVE STATE (down): two fingers to his visor, then the blade stabbed down into the floor - the checkpoint
    'downB': move(30, [k(0, REST), k(6, mix(HOLD, ffore=(120, 0, 0), head=(-8, 0, 0)), 'out'), k(14, mix(HOLD, ffore=(130, 0, 0), head=(-10, 0, 0))), k(20, mix(SLAM, mic=(10, 0, 0)), 'snap'), k(30, REST, 'back')]),
    # BLACKOUT (Limit): a draw stance held in the dark... gone... then back, the blade slowly sheathed
    'limit': move(150, [k(0, REST), k(14, DRAW_STANCE, 'out'), k(40, mix(DRAW_STANCE, torso=(26, 2, 4))), k(46, CROSS, 'snap'), k(110, CROSS2),
                        k(128, mix(HOLD, mic=(90, 0, 0), torso=(4, 0, 0)), 'inout'), k(140, mix(HOLD, mic=(110, 0, 0), head=(-6, 0, 0)), 'snap'), k(150, REST, 'back')], step=2),
    # TAUNT: spins the katana round his fist three times, then a slow, smug sheathe
    'taunt': move(72, [k(0, REST), k(8, mix(POINT, mic=(0, 0, 0)), 'out')] + [k(8 + 5 * j, mix(POINT, mic=(-120 * j, 0, 0)), 'linear') for j in range(1, 10)] +
                       [k(60, mix(HOLD, mic=(100, 0, 0)), 'inout'), k(72, REST, 'back')], step=2),
}

# ---- CHROME (VANTA's liquid-mirror costume, vanta_draw.py LOOKS['chrome']): his own idle, run and taunt
CX_GUARD = P(torso=(14, 1, 1), head=(-6, 0, 0), hair=(6, 0, 0), fupper=(30, 0, 0), ffore=(-100, 0, 0), mic=(160, 0, 0), bupper=(-30, 0, 0), bfore=(-70, 0, 0), bsword=(80, 0, 0),
             root=(0, 1, 2, 1.03, 0.97), **legs(16, -14, -16, 18, 10, 4))                  # QUICKSILVER: both blades crossed low in front
CX_MIRROR = P(torso=(4, 0, 0), head=(14, 0, 0), hair=(-4, 0, 0), fupper=(-60, 0, 0), ffore=(-120, 0, 0), mic=(200, 0, 0), bupper=(10, 0, 0), bfore=(-30, 0, 0), bsword=(40, 0, 0),
              root=(0, 0, 1, 1, 1), **legs(10, -8, -10, 12, 6, 2))                          # the front blade raised flat before his visor

def chrome_idle():
    """QUICKSILVER: blades crossed low in front of him, weight rolling, the body breathing like something liquid; once a
    loop he raises the front blade flat before his visor, tilts his head at his reflection, and drops back to the cross."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48; q = max(0.0, min(1.0, (i - 104) / 56)); m = math.sin(q * math.pi)
        base = mix(CX_GUARD, torso=(14 + 3 * math.sin(ph), 1, 1), hair=(6 + 8 * math.sin(ph + 0.5), 0, 0), root=(0, 1, 2 + math.sin(ph), 1.03 + 0.02 * math.sin(ph * 2), 0.97 - 0.02 * math.sin(ph * 2)))
        num = lambda v: isinstance(v, tuple) and all(isinstance(x, (int, float)) for x in v)
        pose = {kk: tuple(a + (b - a) * m for a, b in zip(base[kk], CX_MIRROR[kk])) if num(base[kk]) and num(CX_MIRROR.get(kk)) else base[kk] for kk in base}
        if 0.3 < m: pose['head'] = (pose['head'][0] + 8 * math.sin((i - 104) * 0.2), 0, 0)
        out.append(k(i, pose, 'linear'))
    return out

def chrome_run():
    """SLIPSTREAM: the ordinary run's legs, but leaning hard into it with both arms swept back and the blades laid flat
    behind him like fins."""
    up = dict(torso=(34, 3, 3), head=(-30, 2, 0), hair=(24, 0, 0), fupper=(80, 0, 0), ffore=(30, 0, 0), mic=(70, 0, 0), bupper=(70, 0, 0), bfore=(20, 0, 0), bsword=(60, 0, 0))
    return [(t, mix(pose, **up), e) for (t, pose, e) in N.run_keys()]

def vanta_own_for(s):
    """VANTA's costumes that move their own way: CHROME."""
    if s != 'chrome': return {}
    return {
        '_idle': chrome_idle(), '_run': chrome_run(), '_ghost': (200, 228, 255),
        # MIRROR CHECK (taunt): the front blade up flat before his visor, turned slowly so it catches the light (his head
        # tilting with it), then three quick spins round his fist and back into the cross
        'taunt': move(72, [k(0, REST), k(8, CX_MIRROR, 'out'), k(20, mix(CX_MIRROR, mic=(180, 0, 0), head=(20, 0, 0)), 'inout'), k(32, mix(CX_MIRROR, mic=(215, 0, 0), head=(8, 0, 0)), 'inout'),
                           k(38, CX_MIRROR, 'inout')] + [k(38 + 6 * j, mix(CX_MIRROR, mic=(200 - 120 * j, 0, 0)), 'linear') for j in range(1, 4)] + [k(62, CX_GUARD, 'snap'), k(72, REST, 'back')], step=2),
    }

# ======================================================================= KAMI
def kami_idle():
    """Light as paper: a springy bounce, the fan fluttering, the crane bobbing."""
    out = []
    for i in range(0, 193, 6):
        ph = i * math.pi / 24
        b = abs(math.sin(ph / 2))
        out.append(k(i, P(root=(0, 0, round(-b * 1.5), 1 - 0.03 * b, 1 + 0.04 * b), torso=(4 * math.sin(ph / 2), 0, 0), head=(-4 + 6 * math.sin(ph / 2 + 1), 0, 0), hair=(-10 * math.sin(ph / 2 + 0.4), 0, 0),
                          fupper=(-20, 0, 0), ffore=(40, 0, 0), mic=(18 * math.sin(ph * 2), 0, 0), bupper=(-10 + 10 * math.sin(ph / 2), 0, 0), bfore=(-30, 0, 0), **legs(8 * b, -10 * b, -8 * b, 12 * b)), 'linear'))
    return out

KAMI = {
    # FOLD SHOT: wound up, a snapping throw - a crane, a hop or a fan of shuriken, by his fold
    'neutralB': move(28, [k(0, REST), k(6, WIND, 'out'), k(10, mix(TOSS, mic=(-40, 0, 0), _hide=('can',)), 'snap'), k(18, mix(TOSS, _hide=('can',)), 'linear'), k(28, REST, 'back')]),
    # PAPER CUT: a crouch, then a lunge low and flat, the fan out ahead like a blade
    'sideB': move(34, [k(0, mix(CROUCH, fupper=(30, 0, 0))), k(4, mix(SHOVE, torso=(40, 4, 4), head=(-30, 2, 0), mic=(-80, 0, 0), root=(0, 6, 4, 1.15, 0.85)), 'snap'),
                       k(24, mix(SHOVE, torso=(36, 4, 3), head=(-26, 2, 0), mic=(-80, 0, 0), root=(0, 6, 3, 1.1, 0.88)), 'linear'), k(34, REST, 'back')]),
    # KITE: crouch, spring - arms up, the fan held over his head like a kite
    'upb': move(40, [k(0, P(**DEEP, fupper=(30, 0, 0), bupper=(30, 0, 0))), k(8, mix(LIFT, mic=(80, 0, 0)), 'snap'), k(24, mix(LIFT, mic=(90, 0, 0), root=(0, 0, -2, 0.94, 1.06))), k(40, FALL)]),
    # FOLD: he folds himself small - squash, squash - then pops open into the new shape
    'downB': move(36, [k(0, REST), k(8, mix(HUG, root=(0, 0, 3, 1.18, 0.74)), 'out'), k(16, mix(HUG, root=(0, 0, 5, 1.3, 0.58), head=(30, 2, 3)), 'inout'),
                       k(23, mix(ARMS_WIDE, root=(0, 0, -4, 0.86, 1.18)), 'snap'), k(36, REST, 'back')]),
    # PAPER TIGER: a sheet raised high - then a point, and it pounces
    'limit': move(150, [k(0, REST), k(16, ARMS_WIDE, 'out'), k(60, mix(ARMS_WIDE, head=(-24, 0, 0))), k(70, mix(POINT, mic=(-60, 0, 0)), 'snap'), k(140, mix(POINT, mic=(-50, 0, 0))), k(150, REST, 'back')], step=2),
    # TAUNT: folds a paper plane (hands together, twice) and throws it up and away
    'taunt': move(72, [k(0, REST), k(8, HOLD, 'out'), k(16, mix(HOLD, ffore=(80, 0, 0))), k(24, HOLD), k(32, mix(HOLD, ffore=(80, 0, 0))), k(42, WIND, 'inout'), k(48, mix(HORN_UP, mic=(-30, 0, 0)), 'snap'), k(72, REST, 'back')], step=2),
}

# ======================================================================= VITRAIL
# The rose window made a hooded monk (vitrail_draw.py): empty-handed - the game draws his four elements. The halo is the
# `hair` part (drawn behind him), so poses only tilt it a little.
def vitrail_idle():
    """A window with nothing holding it up: a slow hover-bob, the masked head tilting as if listening, both hands
    open low and drifting, the halo barely turning."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48
        out.append(k(i, P(root=(0, 0, round(-1 - math.sin(ph)), 1, 1), torso=(-2 + 2 * math.sin(ph), 0, 0), head=(-4 + 5 * math.sin(ph / 2 + 0.6), 0, 0), hair=(2 * math.sin(ph + 0.3), 0, 0),
                          fupper=(-20 + 4 * math.sin(ph), 0, 0), ffore=(-50 + 6 * math.sin(ph + 1), 0, 0),
                          bupper=(20 + 6 * math.sin(ph + 2), 0, 0), bfore=(-40 + 8 * math.sin(ph + 2.5), 0, 0), **legs(4, -4, -4, 6, 0, 0)), 'linear'))
    return out

GATHER = P(torso=(14, 2, 1), head=(4, 0, 0), hair=(-3, 0, 0), fupper=(40, 0, 0), ffore=(-50, 0, 0), bupper=(40, 0, 0), bfore=(-60, 0, 0), root=(0, -1, 1, 1.04, 0.96), **legs(14, -16, -14, 18, 4, -4))
CAST = P(torso=(-10, -1, -1), head=(-12, 0, 0), hair=(4, 0, 0), fupper=(-95, 0, 0), ffore=(-10, 0, 0), bupper=(-130, 0, 0), bfore=(-20, 0, 0), root=(0, 2, -2, 0.95, 1.07), **legs(10, -4, -16, 14, 0, -6))
RAISE = P(torso=(-12, -1, -2), head=(-20, 0, 0), hair=(4, 0, 0), fupper=(-160, 0, -2), ffore=(-10, 0, 0), bupper=(-170, 0, -2), bfore=(-14, 0, 0), root=(0, 0, -3, 0.94, 1.08), **legs(6, -2, -6, 4))
PALM = P(torso=(18, 3, 1), head=(-10, 1, 0), hair=(3, 0, 0), fupper=(-88, 0, 0), ffore=(4, 0, 0), bupper=(50, 0, 0), bfore=(-30, 0, 0), root=(0, 5, 1, 1.08, 0.94), **legs(24, -8, -26, 18, 0, -10))
# both palms pushed out flat, the back hand under the front (UMBRA: holding the hole open)
PUSH = P(torso=(10, 2, 0), head=(-6, 0, 0), hair=(2, 0, 0), fupper=(-84, 0, 0), ffore=(0, 0, 0), bupper=(-70, 0, 0), bfore=(-6, 0, 0), root=(0, 3, 0, 1.04, 0.97), **legs(18, -10, -20, 16, 0, -8))
KNEEL = P(torso=(16, 2, 2), head=(0, 0, 0), fupper=(-10, 0, 0), ffore=(-20, 0, 0), bupper=(-20, 0, 0), bfore=(-10, 0, 0), root=(0, 1, 2, 1.08, 0.88), **legs(26, -38, -24, 36, 8, -10))
VESPERS = P(torso=(6, 0, 0), head=(16, 0, 1), hair=(0, 0, 0), fupper=(-150, 0, -2), ffore=(-20, 0, 0), bupper=(-160, 0, -2), bfore=(-24, 0, 0), root=(0, 0, -1, 0.97, 1.04), **legs(6, -2, -6, 4))
VITRAIL = {
    # UMBRA (neutral, THE VOID): the hands draw back, then both palms push out and hold the hole open
    'neutralB': move(32, [k(0, REST), k(6, GATHER, 'out'), k(10, PUSH, 'snap'), k(22, mix(PUSH, root=(0, 4, 0, 1.06, 0.95)), 'linear'), k(32, REST, 'back')]),
    # CINDER STEP (side, FIRE): low, then a burst forward palm first
    'sideB': move(28, [k(0, mix(CROUCH, fupper=(30, 0, 0), ffore=(-40, 0, 0))), k(5, PALM, 'snap'), k(16, mix(PALM, torso=(24, 4, 1)), 'linear'), k(28, REST, 'back')]),
    # RIME BLOOM (down, ICE): both hands up, then both slammed flat on the floor
    'downB': move(30, [k(0, REST), k(5, RAISE, 'out'), k(10, KNEEL, 'snap'), k(22, KNEEL, 'linear'), k(30, REST, 'back')]),
    # FULGURITE (up, LIGHTNING): crouches, then stretches up into the bolt (he's hidden while he travels)
    'upb': move(36, [k(0, CROUCH), k(5, RAISE, 'snap'), k(26, mix(RAISE, root=(0, 0, -4, 0.9, 1.12))), k(36, FALL)]),
    # THE ROSE OF SEVEN HOURS (Limit): arms open to the sky, held while the hours strike, then the last one thrown down
    'limit': move(150, [k(0, REST), k(14, RAISE, 'out'), k(60, mix(RAISE, torso=(-16, -1, -2), head=(-26, 0, 0))), k(110, mix(RAISE, root=(0, 0, -6, 0.92, 1.1))), k(118, CAST, 'snap'),
                        k(136, KNEEL, 'snap'), k(150, REST, 'back')], step=2),
    # TAUNT: VESPERS - head bowed, both hands raised, a slow breath
    'taunt': move(72, [k(0, REST), k(12, VESPERS, 'out'), k(40, mix(VESPERS, root=(0, 0, -3, 0.95, 1.06))), k(60, VESPERS), k(72, REST, 'back')], step=2),
}


# ======================================================================= NULL
# The swordsman with no shadow (null_draw.py): a long katana in a normal grip (the `mic` slot - drawn pointing ahead and
# a little up), a long tattered coat (`coat`, behind him, swinging with lag - FOLLOW in __main__).
N_LOW = dict(fupper=(14, 0, 0), ffore=(150, 0, 0), mic=(-80, 0, 0))                     # sword arm hanging, the blade down and ahead
N_GUARD = dict(fupper=(-30, 0, 0), ffore=(40, 0, 0), mic=(10, 0, 0))                     # blade level ahead
N_HIGH = dict(fupper=(-150, 0, -1), ffore=(-30, 0, 0), mic=(-40, 0, 0))                  # blade raised over his head
N_BACK = dict(fupper=(60, 0, 0), ffore=(120, 0, 0), mic=(70, 0, 0))                      # blade swept back behind him, low

def null_idle():
    """After Mason's sheet: standing loose, the sword arm hanging and the blade pointing down at the floor ahead, his
    head low; a slow breath, the coat stirring behind him; once a loop he lifts the blade, turns it so the edge catches
    the light, and lets it fall back."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48
        q = max(0.0, min(1.0, (i - 110) / 50)); lift = math.sin(q * math.pi)                  # the turn of the blade: frames 110-160
        out.append(k(i, P(torso=(6 + 2 * math.sin(ph), 0, 1), head=(10 + 3 * math.sin(ph + 1), 0, 0), hair=(6 * math.sin(ph + 0.5), 0, 0), coat=(-4 + 7 * math.sin(ph + 0.8), 0, 0),
                          fupper=(14 - 30 * lift, 0, 0), ffore=(150 - 90 * lift, 0, 0), mic=(-105 + 60 * lift + 3 * math.sin(ph), 0, 0),
                          bupper=(18 + 4 * math.sin(ph), 0, 0), bfore=(-20 + 4 * math.sin(ph + 1), 0, 0), root=(0, 0, 1, 1, 1), **legs(8, -8, -10, 10, 4, 0)), 'linear'))
    return out

N_LUNGE = mix(SHOVE, torso=(44, 5, 4), head=(-30, 2, 0), coat=(-40, 0, 0), fupper=(-80, 0, 0), ffore=(0, 0, 0), mic=(30, 0, 0), root=(0, 8, 4, 1.18, 0.84))
N_CUT_A = mix(STANCE, torso=(16, 2, 1), coat=(-10, 0, 0), **N_HIGH)
N_CUT_B = mix(STANCE, torso=(24, 3, 2), coat=(-24, 0, 0), fupper=(50, 0, 0), ffore=(60, 0, 0), mic=(60, 0, 0))
N_SHEATHE = P(torso=(8, 1, 1), head=(16, 1, 1), coat=(6, 0, 0), fupper=(40, 0, 0), ffore=(-60, 0, 0), mic=(160, 0, 0), bupper=(30, 0, 0), bfore=(-70, 0, 0), **legs(10, -12, -12, 14, 4, 0))
N_DRAW = P(torso=(26, 3, 3), head=(-16, 1, 1), coat=(-30, 0, 0), fupper=(70, 0, 0), ffore=(-20, 0, 0), mic=(170, 0, 0), bupper=(40, 0, 0), bfore=(-40, 0, 0), root=(0, 2, 4, 1.06, 0.94), **legs(26, -22, -26, 30, 10, 6))
NSWING = ('ffore', 'mic', 'ffist', 'coat')
# TSUKIGIRI: drawn low behind him, then the rising cut
N_MOON_WIND = P(torso=(-6, -1, 0), head=(-8, 0, 0), coat=(24, 0, 0), fupper=(70, 0, 0), ffore=(100, 0, 0), mic=(110, 0, 0), bupper=(-40, 0, 0), bfore=(-50, 0, 0), root=(0, 2, 2, 1.1, 0.88), **legs(30, -40, -28, 36, 10, -10))
N_MOON_CUT = P(torso=(28, 3, 2), head=(-20, 1, 0), coat=(-36, 0, 0), fupper=(-130, 0, -1), ffore=(-20, 0, 0), mic=(-30, 0, 0), bupper=(50, 0, 0), bfore=(-30, 0, 0), root=(0, 4, 2, 1.06, 0.94), **legs(30, -10, -34, 22, 0, -10))
# TSUBAME GAESHI: the leap forward (blade high, then through and down), then the cut back up
N_SWALLOW_A = P(torso=(30, 3, 3), head=(-22, 1, 0), coat=(-40, 0, 0), fupper=(-150, 0, -1), ffore=(-30, 0, 0), mic=(-50, 0, 0), bupper=(60, 0, 0), bfore=(-40, 0, 0), root=(0, 6, -4, 1.1, 0.92), **legs(-30, 70, -60, 80, -10, -14))
N_SWALLOW_A2 = P(torso=(40, 4, 3), head=(-26, 2, 0), coat=(-54, 0, 0), fupper=(40, 0, 0), ffore=(40, 0, 0), mic=(70, 0, 0), bupper=(60, 0, 0), bfore=(-30, 0, 0), root=(0, 6, -2, 1.12, 0.9), **legs(-20, 60, -50, 70, -10, -12))
N_SWALLOW_B = P(torso=(24, 3, 2), head=(-24, 1, 0), coat=(-40, 0, 0), fupper=(-140, 0, -1), ffore=(-20, 0, 0), mic=(-40, 0, 0), bupper=(70, 0, 0), bfore=(-20, 0, 0), root=(0, 4, -2, 1.06, 0.95), **legs(-40, 60, -30, 70, -10, -10))
# UTSUSEMI: the guard - crouched, blade level across his body, the back hand on its spine
N_SHELL = P(torso=(14, 1, 1), head=(-10, 0, 0), coat=(14, 0, 0), fupper=(-40, 0, 0), ffore=(70, 0, 0), mic=(-28, 0, 0), bupper=(-30, 0, 0), bfore=(-80, 0, 0), root=(0, 0, 2, 1.06, 0.9), **legs(30, -36, -26, 34, 10, -10))
# KAGEROU: the hurl, the look up, the zip (stretched thin), the catch and the cut down
N_HURL = P(torso=(-14, -1, -2), head=(-26, 0, 0), coat=(30, 0, 0), fupper=(-175, 0, -2), ffore=(-6, 0, 0), mic=(-90, 0, 0), bupper=(30, 0, 0), bfore=(-40, 0, 0), root=(0, 0, -3, 0.94, 1.08), **legs(8, 0, -10, 2))
N_LOOKUP = P(torso=(-10, -1, -1), head=(-34, 0, 0), coat=(24, 0, 0), fupper=(-150, 0, -1), ffore=(-30, 0, 0), bupper=(-20, 0, 0), bfore=(-40, 0, 0), root=(0, 0, -1, 1.04, 0.96), **legs(20, -24, -20, 26, 6, -8))
N_ZIP = P(torso=(-4, 0, -2), head=(-20, 0, 0), coat=(50, 0, 0), fupper=(-170, 0, -2), ffore=(-4, 0, 0), bupper=(-160, 0, -2), bfore=(-6, 0, 0), root=(0, 0, -6, 0.8, 1.24), **legs(10, 10, -8, 10, -10, -10))
N_CATCH = P(torso=(-8, -1, -1), head=(-14, 0, 0), coat=(34, 0, 0), fupper=(-165, 0, -2), ffore=(-12, 0, 0), mic=(-70, 0, 0), bupper=(-60, 0, 0), bfore=(-40, 0, 0), root=(0, 0, -2, 0.98, 1.03), **TUCK)
N_CATCH_CUT = P(torso=(36, 4, 3), head=(-16, 1, 0), coat=(-20, 0, 0), fupper=(30, 0, 0), ffore=(60, 0, 0), mic=(80, 0, 0), bupper=(70, 0, 0), bfore=(-20, 0, 0), root=(0, 4, 0, 1.06, 0.95), **legs(-20, 50, -40, 60, -10, -12))

def null_run_keys():
    """His run, after a phantom thief's sprint: bent forward and low, head up, both arms swept back behind him -
    the blade trailing low behind his hip - long, light strides, the coat streaming out behind."""
    base = dict(torso=(26, 2, 2), head=(-22, 1, 0), hair=(18, 0, 0), fupper=(58, 0, 0), ffore=(18, 0, 0), mic=(96, 0, 0), bupper=(52, 0, 0), bfore=(14, 0, 0))
    up = {'torso': (28, 2, 1), 'fupper': (64, 0, 0), 'bupper': (58, 0, 0)}
    A = P(**base, coat=(26, 0, 0), root=(0, -4, 4, 1.06, 0.92), **legs(48, 34, -58, 24, 4, -14))
    B = P(**{**base, **up}, coat=(36, 0, 0), root=(0, -4, -1, 1.0, 0.98), **legs(-4, 84, -12, 20, -18, 0))
    C = P(**base, coat=(24, 0, 0), root=(0, -4, 4, 1.06, 0.92), **legs(-34, 40, 30, 62, -10, 0))
    D = P(**{**base, **up}, coat=(36, 0, 0), root=(0, -4, -1, 1.0, 0.98), **legs(-10, 20, -4, 84, 0, -18))
    return [k(0, A), k(12, B, 'out'), k(24, C, 'in'), k(36, D, 'out'), k(48, A, 'in')]
NULL = {
    # TSUKIGIRI (neutral): the blade drawn low behind him and held (the charge - the game freezes this frame while
    # special is held), then one rising cut up and ahead that throws the crescent moon
    'neutralB': move(34, [k(0, REST), k(10, N_MOON_WIND, 'out'), k(13, N_MOON_CUT, 'snap'), k(20, mix(N_MOON_CUT, torso=(34, 4, 2), coat=(-44, 0, 0), mic=(-10, 0, 0)), 'out'),
                          k(34, REST, 'back')], smear=NSWING),
    # UTSUSEMI (side): a low guard, the blade held level across him, gliding; a short slash at the end if nothing came
    'sideB': move(40, [k(0, REST), k(4, N_SHELL, 'out'), k(22, mix(N_SHELL, torso=(16, 2, 1), coat=(20, 0, 0)), 'linear'), k(25, N_CUT_B, 'snap'), k(30, mix(N_CUT_B, torso=(28, 3, 2)), 'out'), k(40, REST, 'back')], smear=NSWING),
    # the counter's cut from behind: low and coiled, then a huge downward diagonal cut through them
    'utsusemi': move(28, [k(0, mix(N_DRAW, coat=(30, 0, 0))), k(5, N_SWALLOW_A, 'snap'), k(9, N_SWALLOW_A2, 'out'), k(16, mix(N_SWALLOW_A2, torso=(30, 3, 2)), 'linear'), k(28, REST, 'back')], smear=NSWING),
    # KAGEROU (up): crouches, hurls the blade straight up spinning (his hand empty from frame 9), looks up after it,
    # vanishes into the haze (the game moves him to it at 22-28), catches it and cuts down; helpless after
    'upb': move(46, [k(0, mix(CROUCH, **N_BACK)), k(8, N_HURL, 'snap'), k(9, mix(N_HURL, _hide=('can', 'fcan', 'mic')), 'snap'), k(20, mix(N_LOOKUP, _hide=('can', 'fcan', 'mic')), 'out'),
                     k(22, mix(N_ZIP, _hide=('can', 'fcan', 'mic')), 'snap'), k(27, mix(N_ZIP, _hide=('can', 'fcan', 'mic')), 'linear'),
                     k(28, N_CATCH, 'snap'), k(34, N_CATCH_CUT, 'snap'), k(46, FALL, 'out')], smear=NSWING),
    # NULL (down): the blade slid back into the sheath at his hip - slow - and the CLICK
    'downB': move(36, [k(0, mix(STANCE, **N_GUARD)), k(8, mix(N_SHEATHE, mic=(120, 0, 0)), 'out'), k(22, N_SHEATHE, 'linear'), k(26, mix(N_SHEATHE, torso=(10, 1, 2), mic=(170, 0, 0)), 'snap'), k(36, REST, 'back')]),
    # ZERO (Limit): a draw stance held in the dark, the cut that ends the world, then the slow sheathe and the click
    'limit': move(160, [k(0, REST), k(14, N_DRAW, 'out'), k(50, mix(N_DRAW, torso=(30, 3, 4))), k(56, N_LUNGE, 'snap'), k(110, mix(N_LUNGE, torso=(36, 4, 3))),
                        k(124, N_SHEATHE, 'inout'), k(146, mix(N_SHEATHE, torso=(10, 1, 2), mic=(170, 0, 0)), 'snap'), k(160, REST, 'back')], step=2),
    # TAUNT: a flourish - the blade spun round his hand twice, then pointed at them
    'taunt': move(72, [k(0, REST), k(8, mix(STANCE, **N_GUARD), 'out')] + [k(8 + 5 * j, mix(STANCE, fupper=(-30, 0, 0), ffore=(40, 0, 0), mic=(10 - 90 * j, 0, 0)), 'linear') for j in range(1, 9)] +
                      [k(56, mix(POINT, mic=(0, 0, 0), head=(-6, 0, 0)), 'snap'), k(72, REST, 'back')], step=2),
}


# ======================================================================= MELODIE
# The song at the end (melodie_draw.py): a long thin blade in her front hand (the `mic` slot, pointing ahead and a
# little up), a halo behind her head, her long hair (`mane`) and coat tails (`coat`) swinging behind her - FOLLOW in
# __main__. Her poses: the blade held low (M_LOW), the back hand raised palm out (M_GAZE), the blade raised to trace a
# door in the air (M_TRACE) and brought down through it (M_OPEN), sinking (M_SINK) and rising through a portal
# (M_RISE), the blade held upright before her face (M_FERMATA), the transformation (M_COIL -> M_BLOOM), the bow.
M_LOW = dict(fupper=(16, 0, 0), ffore=(140, 0, 0), mic=(-100, 0, 0))                     # sword arm hanging, the blade pointing down and back
M_GAZE = P(torso=(6, 1, 0), head=(-6, 0, 0), coat=(6, 0, 0), bupper=(-96, 0, 0), bfore=(-12, 0, 0), root=(0, 2, 0, 1.02, 0.98), **{**M_LOW, **legs(14, -4, -16, 12, 0, -8)})
M_GAZE2 = mix(M_GAZE, torso=(12, 2, 1), bupper=(-90, 0, 0), bfore=(-4, 0, 0), head=(-10, 1, 0), root=(0, 4, 0, 1.04, 0.96))
M_TRACE = P(torso=(-8, -1, -1), head=(-14, 0, 0), coat=(16, 0, 0), fupper=(-160, 0, -1), ffore=(-20, 0, 0), mic=(-40, 0, 0), bupper=(30, 0, 0), bfore=(-40, 0, 0), root=(0, 0, -2, 0.96, 1.05), **legs(10, -6, -12, 10))
M_OPEN = P(torso=(22, 3, 2), head=(-12, 1, 0), coat=(-24, 0, 0), fupper=(20, 0, 0), ffore=(60, 0, 0), mic=(70, 0, 0), bupper=(-80, 0, 0), bfore=(-6, 0, 0), root=(0, 4, 1, 1.06, 0.94), **legs(26, -8, -28, 18, 0, -10))
M_SINK = P(torso=(10, 1, 1), head=(10, 0, 0), coat=(30, 0, 0), fupper=(-60, 0, 0), ffore=(40, 0, 0), mic=(0, 0, 0), bupper=(-50, 0, 0), bfore=(30, 0, 0), root=(0, 0, 4, 1.14, 0.78), **legs(30, -50, -30, 50, 12, -12))
M_RISE = P(torso=(-12, -1, -2), head=(-22, 0, 0), coat=(40, 0, 0), fupper=(-150, 0, -1), ffore=(-20, 0, 0), mic=(-50, 0, 0), bupper=(-130, 0, -1), bfore=(-20, 0, 0), root=(0, 0, -4, 0.9, 1.12), **legs(6, 10, -8, 14, -10, -10))
M_FERMATA = P(torso=(4, 0, 0), head=(4, 0, 0), coat=(8, 0, 0), fupper=(-60, 0, 0), ffore=(-40, 0, 0), mic=(-64, 0, 0), bupper=(-60, 0, 0), bfore=(-70, 0, 0), root=(0, 0, 1, 1.04, 0.96), **legs(14, -12, -14, 14, 4, -6))
M_COIL = P(torso=(24, 2, 2), head=(26, 1, 1), coat=(20, 0, 0), fupper=(40, 0, 0), ffore=(110, 0, 0), mic=(160, 0, 0), bupper=(50, 0, 0), bfore=(-110, 0, 0), root=(0, 0, 3, 1.1, 0.86), **legs(26, -36, -24, 36, 8, -10))
M_BLOOM = P(torso=(-14, -1, -2), head=(-30, 0, 0), coat=(36, 0, 0), fupper=(-120, 0, -1), ffore=(-30, 0, 0), mic=(-60, 0, 0), bupper=(-120, 0, -1), bfore=(-30, 0, 0), root=(0, 0, -4, 0.94, 1.1), **legs(4, 0, -6, 4))
M_BOW = P(torso=(40, 3, 3), head=(24, 2, 1), coat=(-10, 0, 0), fupper=(70, 0, 0), ffore=(30, 0, 0), mic=(100, 0, 0), bupper=(-30, 0, 0), bfore=(-60, 0, 0), root=(0, -2, 3, 1.04, 0.94), **legs(36, -30, -6, 20, 10, -4))
# REFLECTION: the blade held upright before her face like a mirror she looks into (M_MIRROR), then flicked out (M_FLICK);
# VEIL's charge: crouched, the blade pointing down at the door she's drawing, the back hand raised (M_CHARGE)
M_MIRROR = P(torso=(2, 0, 0), head=(8, 0, 0), coat=(8, 0, 0), fupper=(-50, 0, 0), ffore=(-64, 0, 0), mic=(-70, 0, 0), bupper=(-46, 0, 0), bfore=(-84, 0, 0), root=(0, 0, 1, 1.02, 0.98), **legs(10, -6, -12, 10, 2, -6))
M_FLICK = P(torso=(16, 2, 1), head=(-8, 1, 0), coat=(-16, 0, 0), mane=(10, 0, 0), fupper=(-84, 0, 0), ffore=(-8, 0, 0), mic=(-18, 0, 0), bupper=(44, 0, 0), bfore=(-20, 0, 0), root=(0, 3, 1, 1.04, 0.96), **legs(24, -8, -26, 16, 0, -10))
M_CHARGE = P(torso=(14, 1, 1), head=(-12, 0, 0), coat=(26, 0, 0), mane=(12, 0, 0), fupper=(10, 0, 0), ffore=(64, 0, 0), mic=(84, 0, 0), bupper=(-134, 0, -1), bfore=(-20, 0, 0), root=(0, 0, 2, 1.06, 0.92), **legs(24, -30, -22, 30, 8, -10))
# RESONANCE: the blade raised upright before her face, the back hand drawn back to flick it (M_TUNE_UP); the flick -
# the back hand snapped against the blade, the head tipped to listen (M_TUNE_HIT)
M_TUNE_UP = P(torso=(-2, 0, 0), head=(-4, 0, 0), coat=(10, 0, 0), fupper=(-64, 0, 0), ffore=(-44, 0, 0), mic=(-70, 0, 0), bupper=(-150, 0, -1), bfore=(-10, 0, 0), root=(0, 0, 0, 0.98, 1.03), **legs(10, -8, -10, 10, 2, -4))
M_TUNE_HIT = P(torso=(8, 1, 0), head=(10, 0, 0), coat=(-6, 0, 0), mane=(8, 0, 0), fupper=(-58, 0, 0), ffore=(-46, 0, 0), mic=(-68, 0, 0), bupper=(-80, 0, 0), bfore=(-80, 0, 0), root=(0, 1, 1, 1.05, 0.95), **legs(16, -14, -16, 16, 4, -8))
# SYMPHONY NO. 0: her baton up (M_BATON_UP) and snapped down on the beat (M_BATON_DOWN)
M_BATON_UP = P(torso=(-6, 0, -1), head=(-10, 0, 0), coat=(14, 0, 0), fupper=(-150, 0, -1), ffore=(-30, 0, 0), mic=(-80, 0, 0), bupper=(-100, 0, 0), bfore=(-40, 0, 0), root=(0, 0, -1, 0.98, 1.03), **legs(8, -4, -10, 8))
M_BATON_DOWN = P(torso=(6, 1, 0), head=(4, 0, 0), coat=(4, 0, 0), fupper=(-80, 0, 0), ffore=(-10, 0, 0), mic=(-10, 0, 0), bupper=(-70, 0, 0), bfore=(-60, 0, 0), root=(0, 0, 1, 1.03, 0.97), **legs(12, -8, -12, 10))
M_SKY = P(torso=(-16, -1, -2), head=(-30, 0, 0), coat=(30, 0, 0), fupper=(-178, 0, -2), ffore=(-4, 0, 0), mic=(-90, 0, 0), bupper=(-100, 0, 0), bfore=(-30, 0, 0), root=(0, 0, -3, 0.94, 1.08), **legs(8, -4, -10, 6))

def melodie_conduct():
    """SYMPHONY NO. 0's keys: baton up, twelve beats (down on each beat at 36 + 9i, back up between), the final chord
    drawn out with the baton high (M_SKY), then flung down and a bow."""
    keys = [k(0, REST), k(16, M_BATON_UP, 'out'), k(30, M_BATON_UP)]
    for i in range(12):
        b = 36 + 9 * i
        keys += [k(b, mix(M_BATON_DOWN, head=(4 + (i % 4) * 3, 0, 0)), 'snap'), k(b + 5, mix(M_BATON_UP, torso=(-6 - (i % 4) * 2, 0, -1)), 'out')]
    keys += [k(142, M_SKY, 'out'), k(150, M_BLOOM, 'snap'), k(160, M_BLOOM), k(170, M_BOW, 'inout'), k(180, REST, 'back')]
    return keys

def melodie_idle():
    """After Mason's sheet: standing tall and still like the last boss, the blade hanging at her side pointing down; a
    slow breath, her hair and coat stirring, her head tilting a little; once a loop she lifts the blade before her face
    in a salute, holds it, and lets it fall again."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48
        q = max(0.0, min(1.0, (i - 100) / 30)) * max(0.0, min(1.0, (176 - i) / 30)); lift = math.sin(q * math.pi / 2) if q < 1 else 1
        out.append(k(i, P(torso=(2 + 2 * math.sin(ph), 0, 1), head=(6 * math.sin(ph * 0.5) - 6 * lift, 0, 0), hair=(4 * math.sin(ph + 0.5), 0, 0),
                          coat=(4 + 6 * math.sin(ph + 0.8), 0, 0), mane=(3 * math.sin(ph + 1.2), 0, 0),
                          fupper=(16 - 60 * lift, 0, 0), ffore=(140 - 150 * lift, 0, 0), mic=(-100 + 30 * lift + 3 * math.sin(ph), 0, 0),
                          bupper=(10 + 4 * math.sin(ph), 0, 0), bfore=(-30 + 6 * math.sin(ph + 1), 0, 0), root=(0, 0, 1, 1, 1), **legs(6, -6, -8, 8, 2, 0)), 'linear'))
    return out

# ---- aiming her arms and weapon by WORLD angle (0 = up, 90 = ahead, 180 = down, 270 = behind; clockwise) instead of
# by each joint's turn. The rig's rest geometry: her front upper arm hangs at 150, the forearm points up at 22, the
# weapon in her fist at 64 (ahead and a little up); the back upper arm hangs at 196, its forearm at 164; thighs at 160
# (front) / 194 (back), shins at 172 / 196. Legs hang off the hips (not the torso), arms off the torso.
def arm(up, fore, weapon, torso=0, r=0):
    """Front arm + weapon pointing at world angles `up` (upper arm), `fore` (forearm), `weapon`."""
    return dict(fupper=(up - 150 - r - torso, 0, 0), ffore=(fore - up + 128, 0, 0), mic=(weapon - fore - 42, 0, 0))
def barm(up, fore, torso=0, r=0):
    """Back arm at world angles `up` / `fore`."""
    return dict(bupper=(up - 196 - r - torso, 0, 0), bfore=(fore - up + 32, 0, 0))
def lg(bt, bs, ft, fs, r=0, bshoe=0, fshoe=0):
    """Legs at world angles (back thigh, back shin, front thigh, front shin)."""
    return dict(bthigh=(bt - 194 - r, 0, 0), bshin=(bs - bt - 2, 0, 0), fthigh=(ft - 160 - r, 0, 0), fshin=(fs - ft - 12, 0, 0), bshoe=(bshoe, 0, 0), fshoe=(fshoe, 0, 0))

def iron_flight(b=0.0, weapon=250, lift=10):
    """Her run, both weapons: she doesn't run - she FLIES, a hand's width off the floor, body laid out almost flat
    and pitched into it, head up looking ahead, arms down along her sides with the palms back like thrusters, legs
    together trailing straight out behind, hair and coat streaming. `b` = the bob (-1..1)."""
    t = 56 + 3 * b
    return P(torso=(t, 0, 0), head=(-44 - 2 * b, 0, 0), hair=(18, 0, 0), coat=(20 + 6 * b, 0, 0), mane=(14 + 6 * b, 0, 0),
             **arm(222 + 4 * b, 236 + 4 * b, weapon, torso=t), **barm(218 - 4 * b, 232 - 3 * b, torso=t),
             **lg(236 - 3 * b, 244 - 4 * b, 232 + 3 * b, 240 + 4 * b, bshoe=20, fshoe=20), root=(0, -2, -lift - 2 * b, 1, 1))

def melodie_run_keys():
    """Her run: IRON FLIGHT (iron_flight) - a hover, bobbing, every stride a pulse of the thrusters."""
    return [k(0, iron_flight(0)), k(12, iron_flight(1), 'out'), k(24, iron_flight(0), 'in'), k(36, iron_flight(-1), 'out'), k(48, iron_flight(0), 'in')]

def melodie_twirl():
    """FERMATA / THE SWITCH: the weapon twirled overhead twice, then brought down into her guard."""
    out = [k(0, REST)]
    for i, t in enumerate(range(3, 25, 3)):
        out.append(k(t, P(torso=(-4, 0, -1), head=(-14, 0, 0), coat=(10 + 4 * (i % 2), 0, 0), **arm(20, 340, 300 + i * 95), **barm(170, 120), root=(0, 0, 1, 1.03, 0.97), **legs(14, -12, -14, 14, 4, -6)), 'linear'))
    out += [k(28, P(torso=(6, 1, 0), head=(4, 0, 0), **arm(100, 60, 70), **barm(150, 100), **legs(16, -14, -16, 16, 4, -8)), 'snap'), k(36, REST, 'back')]
    return out

MSWING = ('ffore', 'mic', 'ffist', 'coat', 'mane')
MELODIE = {
    # GAZE (neutral): the back hand raised palm out, an eye opening in front of it - it looks, and it goes
    # RESONANCE (neutral): the blade raised upright before her, her back hand drawn up to flick it (held at frame 8 while
    # she charges), then struck - the hand snaps against the blade and it rings
    'neutralB': move(30, [k(0, REST), k(6, M_TUNE_UP, 'out'), k(8, M_TUNE_UP), k(12, M_TUNE_HIT, 'snap'), k(20, mix(M_TUNE_HIT, head=(14, 0, 0))), k(30, REST, 'back')]),
    # REFLECTION (side): she looks into her blade like a mirror, then flicks it out - her reflection steps out of the glass
    'sideB': move(34, [k(0, REST), k(6, M_MIRROR, 'out'), k(10, mix(M_MIRROR, head=(12, 0, 0))), k(13, M_FLICK, 'snap'), k(20, M_FLICK), k(34, REST, 'back')], smear=MSWING),
    # SWITCH (side again, her reflection out): the same look into the blade, a flick - and she's where it was
    'swap': move(22, [k(0, REST), k(4, M_MIRROR, 'out'), k(8, M_FLICK, 'snap'), k(14, M_FLICK), k(22, REST, 'back')], smear=MSWING),
    # VEIL (up): crouched over the door she's drawing while she charges (the game holds frame 6 while special is held),
    # then she sinks into it (the game hides her) and rises out of another, arms up
    'upb': move(44, [k(0, REST), k(5, M_CHARGE, 'out'), k(7, M_CHARGE), k(10, M_SINK, 'snap'), k(14, M_SINK), k(20, M_RISE, 'snap'), k(30, mix(M_RISE, torso=(-6, 0, -1))), k(44, FALL, 'out')], smear=MSWING),
    # FERMATA (down): the blade held upright before her face, the back hand on its flat - a crescent of light round her
    # FERMATA / THE SWITCH (down): her weapon twirled overhead - a crescent of light that stuns whoever strikes it - and
    # at frame 18 (under a flash) it becomes the other weapon; she brings it down into her guard
    'downB': move(36, melodie_twirl(), smear=MSWING),
    # MODULATE (down at a full SCORE): the transformation - curled up, then flung open, head back, eyes everywhere
    # FINALE (Limit): the blade raised to the sky and held while the eye opens; a slow bow as it ends
    # SYMPHONY NO. 0 (Limit): she raises her blade like a baton, conducts twelve beats (frames 36-135, one every 9: the
    # baton snaps down on each beat and floats back up), draws the final chord out with both arms, and bows
    'limit': move(180, melodie_conduct(), step=2),
    # TAUNT: a curtsy - the coat swept out, a deep bow, a flick of her hair as she rises
    'taunt': move(70, [k(0, REST), k(14, M_BOW, 'out'), k(40, mix(M_BOW, head=(30, 2, 1))), k(54, mix(REST, head=(-16, 0, 0), hair=(-14, 0, 0), mane=(20, 0, 0)), 'snap'), k(70, REST, 'back')], step=2),
}

# ---- MELODIE's SPEAR FORM (down special switches to it and back): the spear in her fist (melodie_draw WEAPON = 'spear')
# and a whole moveset of its own - two-handed thrusts, sweeps and a spinning guard. Poses by world angle (arm / barm /
# lg). Hit timings are in src/fighters/melodie.js (MELODIE_SPEAR).
def SP(up, fore, wpn, torso=0, head=0, b=(None, None), legs_=None, root=None, **kw):
    """A spear pose: front arm + spear by world angle, the back hand on the shaft (or `b` = back arm angles)."""
    bu, bf = b
    if bu is None: bu, bf = up + 12, fore + 20                         # (the back hand follows the front one up the shaft)
    out = dict(torso=(torso, 0, 0), head=(head, 0, 0), **arm(up, fore, wpn, torso=torso), **barm(bu, bf, torso=torso), **(legs_ or {}))
    if root: out['root'] = root
    out.update(kw); return P(**out)
S_REST = SP(170, 60, 4, b=(196, 150), coat=(4, 0, 0))                     # the spear held upright at her side, butt down
S_GUARD = SP(120, 70, 82, torso=6, head=-4, legs_=STANCE)                # levelled ahead, both hands on it
S_DRAW = SP(160, 110, 92, torso=-10, head=-6, b=(200, 150), legs_=legs(10, -6, -16, 14, 0, -6), coat=(16, 0, 0))   # pulled back to thrust
S_THRUST = SP(92, 88, 88, torso=16, head=-14, b=(110, 96), legs_=legs(30, -10, -40, 22, 0, -10), root=(0, 4, 1, 1.04, 0.96), coat=(-10, 0, 0), mane=(14, 0, 0))
S_THRUST2 = mix(S_THRUST, **arm(88, 86, 86, torso=16), root=(0, 6, 1, 1.05, 0.95))
S_HIGH = SP(10, 350, 330, torso=-12, head=-24, b=(30, 10), legs_=legs(6, -2, -8, 6), root=(0, 0, -2, 0.96, 1.05), coat=(20, 0, 0))   # raised overhead, point back
S_OVER = SP(60, 40, 20, torso=-4, head=-30, b=(40, 30), legs_=STANCE)    # swung up over her head
S_LOW = SP(130, 120, 118, torso=26, head=-12, b=(140, 130), **CROUCH)     # a low sweep ahead
S_LOW_B = SP(200, 220, 250, torso=-14, head=10, b=(210, 230), **CROUCH)   # swept round behind
S_UP = SP(20, 10, 2, torso=-6, head=-30, b=(30, 20), legs_=legs(6, -4, -6, 4), root=(0, 0, -4, 0.94, 1.08))   # thrust straight up
S_DOWN = SP(170, 175, 180, torso=10, head=20, b=(160, 170), **TUCK)       # plunged straight down
S_BACK = SP(250, 255, 262, torso=-18, head=-10, b=(240, 250), legs_=legs(-20, 40, 20, 10, 0, 0))   # thrust behind
S_SPIN = lambda a: SP(80 + a * 0.2, 80 + a * 0.2, 90 + a, torso=4, head=-8, legs_=TUCK)              # twirling round her (air)
S_THROW_UP = SP(330, 320, 300, torso=-14, head=-16, b=(120, 100), legs_=legs(18, -8, -22, 14, 0, -8), coat=(18, 0, 0))   # javelin cocked back
S_THROW = SP(80, 82, 84, torso=20, head=-10, b=(250, 230), legs_=legs(34, -10, -36, 20, 0, -10), root=(0, 4, 1, 1.04, 0.96))
S_CHARGE = lambda b=0: mix(iron_flight(b, weapon=88, lift=4), **arm(95, 90, 88, torso=62 + 3 * b), **barm(110, 100, torso=62 + 3 * b))   # flying, lance levelled (dash attack, ACCELERANDO)
S_SPIRAL = lambda a: SP(5, 355, 270 + a, torso=-6, head=-26, b=(25, 15), legs_=legs(4, 30, -4, 28, 0, 0), root=(0, 0, -2, 0.96, 1.05))
SSWING = ('ffore', 'mic', 'ffist', 'coat', 'mane')
S_HOLD = lambda b=0: SP(70 + 2 * b, 62 + 2 * b, 64 + 3 * b, torso=-12, head=-8, b=(96, 70), legs_=legs(26, -12, -32, 20, 0, -8), root=(0, 2, 1, 1, 1), coat=(12 + 3 * b, 0, 0), mane=(8 + 3 * b, 0, 0))   # IMPALE: someone up on the point, leaning back to bear them

def spear_idle():
    """The spear form's idle: the spear upright at her side like a standard, her other hand open at her hip; she rolls
    it in her fingers, plants it, and once a loop twirls it once and catches it."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48; q = max(0.0, min(1.0, (i - 110) / 20)) * max(0.0, min(1.0, (170 - i) / 20))
        p = SP(170 + 3 * math.sin(ph), 60, 4 + 4 * math.sin(ph * 0.5) + 360 * q, b=(196 + 4 * math.sin(ph + 1), 150), coat=(4 + 4 * math.sin(ph), 0, 0),
               mane=(4 * math.sin(ph + 1.2), 0, 0), hair=(3 * math.sin(ph + 0.5), 0, 0), head=4 * math.sin(ph * 0.5) - 6 * q, torso=2 * math.sin(ph),
               root=(0, 0, -abs(math.sin(ph * 0.5)) * 0.6, 1, 1), legs_=legs(8, -4, -10, 6))
        out.append(k(i, p, 'linear'))
    return out

MELODIE_SPEAR = {
    # ---- normals
    'jab': move(22, [k(0, S_GUARD), k(3, S_THRUST, 'snap'), k(6, S_GUARD, 'out'), k(10, S_DRAW, 'in'), k(12, S_THRUST2, 'snap'), k(16, S_THRUST2), k(22, S_REST, 'back')], smear=SSWING),
    'ftilt': move(28, [k(0, S_REST), k(6, S_DRAW, 'out'), k(9, S_THRUST, 'snap'), k(16, S_THRUST), k(28, S_REST, 'back')], smear=SSWING),
    'utilt': move(28, [k(0, S_REST), k(5, S_LOW, 'out'), k(9, S_OVER, 'snap'), k(13, S_HIGH, 'out'), k(18, S_HIGH), k(28, S_REST, 'back')], smear=SSWING),
    'dtilt': move(20, [k(0, S_REST), k(4, mix(S_LOW, **arm(150, 140, 160, torso=26)), 'out'), k(7, S_LOW, 'snap'), k(12, S_LOW), k(20, S_REST, 'back')], smear=SSWING),
    'dashAttack': move(34, [k(0, S_CHARGE(0)), k(4, S_CHARGE(1), 'out'), k(10, S_CHARGE(-1)), k(16, S_CHARGE(1)), k(22, S_THRUST, 'out'), k(34, S_REST, 'back')], smear=SSWING),
    'fsmash': move(48, [k(0, S_REST), k(10, mix(S_DRAW, root=(0, -3, 2, 1.06, 0.92)), 'out'), k(16, mix(S_DRAW, torso=(-14, 0, 0), root=(0, -4, 2, 1.08, 0.9))), k(18, mix(S_THRUST, root=(0, 8, 1, 1.06, 0.94)), 'snap'),
                        k(26, mix(S_THRUST, root=(0, 8, 1, 1.06, 0.94))), k(48, S_REST, 'back')], smear=SSWING),
    'usmash': move(44, [k(0, S_REST), k(10, mix(S_LOW, **arm(150, 100, 20, torso=26)), 'out'), k(14, S_UP, 'snap'), k(22, S_UP), k(44, S_REST, 'back')], smear=SSWING),
    'dsmash': move(44, [k(0, S_REST), k(10, mix(S_HIGH, **CROUCH), 'out'), k(15, S_LOW, 'snap'), k(19, S_LOW), k(23, S_LOW_B, 'snap'), k(28, S_LOW_B), k(44, S_REST, 'back')], smear=SSWING),
    'nair': move(28, [k(0, S_SPIN(0))] + [k(4 + 3 * i, S_SPIN(90 * (i + 1)), 'linear') for i in range(5)] + [k(28, mix(FALL, **arm(120, 80, 60)), 'back')], smear=SSWING),
    'fair': move(26, [k(0, mix(S_DRAW, **TUCK)), k(6, mix(S_THRUST, **TUCK), 'snap'), k(12, mix(S_THRUST, **TUCK)), k(26, FALL, 'back')], smear=SSWING),
    'bair': move(24, [k(0, mix(S_GUARD, **TUCK)), k(5, S_BACK, 'snap'), k(11, S_BACK), k(24, FALL, 'back')], smear=SSWING),
    'uair': move(24, [k(0, mix(S_GUARD, **TUCK)), k(5, S_UP, 'snap'), k(12, S_UP), k(24, FALL, 'back')], smear=SSWING),
    'dair': move(34, [k(0, mix(S_HIGH, **TUCK)), k(8, mix(S_HIGH, **TUCK), 'out'), k(10, S_DOWN, 'snap'), k(18, S_DOWN), k(34, FALL, 'back')], smear=SSWING),
    # ---- specials
    # LANCE OF LIGHT (neutral): the spear cocked back like a javelin, then thrown with her whole body (a copy of light
    # flies; the real one stays in her hand)
    'neutralB': move(32, [k(0, S_REST), k(8, S_THROW_UP, 'out'), k(12, S_THROW_UP), k(14, S_THROW, 'snap'), k(22, S_THROW), k(32, S_REST, 'back')], smear=SSWING),
    # IMPALE (side): a lunge, point first (the command grab), then back to her rest if it catches nobody
    'sideB': move(36, [k(0, S_GUARD), k(6, S_DRAW, 'out'), k(9, S_THRUST2, 'snap'), k(16, S_THRUST2), k(36, S_REST, 'back')], smear=SSWING),
    # ... caught: she holds them up on the point, leaning back, the spear bobbing with the weight (loops)
    'spearHold': move(32, [k(0, S_HOLD(0)), k(16, S_HOLD(1), 'inout'), k(32, S_HOLD(0), 'inout')], loop=True),
    # DA CAPO (back): the point emptied (they blink behind her), the spear raised as she wheels round, cut down
    'spearBack': move(38, [k(0, S_HOLD(0)), k(6, S_GUARD, 'snap'), k(11, S_HIGH, 'out'), k(15, S_LOW, 'snap'), k(22, S_LOW), k(38, S_REST, 'back')], smear=SSWING),
    # FORTISSIMO (up): wound right back low behind her, then swung up through them like a bat - a home run
    'spearUp': move(42, [k(0, S_HOLD(0)), k(10, S_LOW_B, 'out'), k(16, S_LOW_B), k(19, S_OVER, 'snap'), k(26, S_HIGH, 'out'), k(42, S_REST, 'back')], smear=SSWING),
    # CODA (down): crouch, leap with them held up overhead, turn over at the top and drive them down (held while she
    # falls), then the landing - the game skips to frame 46 when she hits the floor
    'spearDown': move(60, [k(0, S_HOLD(0)), k(5, mix(S_LOW, **arm(60, 40, 30, torso=26)), 'out'), k(10, S_UP, 'snap'), k(16, S_UP), k(20, S_DOWN, 'snap'), k(44, S_DOWN),
                           k(46, mix(S_DOWN, root=(0, 0, 3, 1.08, 0.9)), 'snap'), k(52, S_LOW, 'out'), k(60, S_REST, 'back')], smear=SSWING),
    # ACCELERANDO (forward): she lets go and blinks away, draws back, flies at them lance levelled, runs them through
    'spearFwd': move(46, [k(0, S_HOLD(0)), k(5, S_GUARD, 'snap'), k(10, S_DRAW, 'out'), k(15, S_CHARGE(0), 'snap')] + [k(18 + 4 * i, S_CHARGE(1 if i % 2 else -1), 'inout') for i in range(4)]
                         + [k(32, S_THRUST2, 'snap'), k(38, S_THRUST2), k(46, S_REST, 'back')], smear=SSWING),
    # SPIRAL (up): the spear spun over her head like a rotor as she rises, then thrust up
    'upb': move(40, [k(0, S_GUARD), k(4, S_SPIRAL(0), 'out')] + [k(6 + 3 * i, S_SPIRAL(120 * (i + 1)), 'linear') for i in range(8)] + [k(32, S_UP, 'snap'), k(40, FALL, 'out')], smear=SSWING),
    'downB': MELODIE['downB'],
    'limit': MELODIE['limit'],
    # TAUNT: the spear twirled, then planted butt-first in the floor with a ring; she leans on it
    'taunt': move(70, [k(0, S_REST), k(8, S_SPIN(0)), k(16, S_SPIN(180), 'linear'), k(24, S_SPIN(360), 'linear'), k(32, mix(S_REST, root=(0, 0, 2, 1.06, 0.92)), 'snap'),
                       k(56, mix(S_REST, torso=(-10, -1, 0), head=(-8, 0, 0))), k(70, S_REST, 'back')], step=2),
}

# ---- MELODIE's two wild costumes animate their own way (show_moves.build's own_for): SERAPH floats in her robe, six
# wings beating in three pairs (`wingu` / `wingm` / `wingl`: a pair closes as it turns toward the middle pair), her halo
# of eyes rocking; ASTRAL sits cross-legged on nothing, her zodiac wheel (`wings`) turning behind her. Every NU normal and
# every special is put through `_xform` (legs held in the float, the body lifted, the wings / wheel moving); idle, run,
# jump, fall, taunt and the transformation are their own.
LEGP = ('bthigh', 'bshin', 'fthigh', 'fshin', 'bshoe', 'fshoe')
def _f(v): v = list(v or ()); return (v + [0, 0, 0, 1, 1][len(v):])[:5]
def ml_float(pose, hang, keep, lift):
    """A pose floating: the legs mostly in `hang` (`keep` of the move's own leg swing kept), the body `lift` px up."""
    p = dict(pose)
    for n in LEGP:
        a = _f(pose.get(n)); h = hang.get(n, (0, 0, 0))
        p[n] = (a[0] * keep + h[0] * (1 - keep), 0, 0)
    r = _f(pose.get('root')); r[2] -= lift; p['root'] = tuple(r)
    return p
def wings_at(p, spread):
    """SERAPH's wings: `spread` 1 = beaten closed toward the middle pair, -1 = flung wide open."""
    return {**p, 'wingu': (-22 * spread, 0, 0), 'wingm': (8 * spread, 0, 0), 'wingl': (22 * spread, 0, 0)}

SER_HANG = legs(6, 4, -6, 6, 0, 0)                                          # the robe hanging straight under her
SER_LIFT = 4
SER_BEAT = {'jump': 1.0, 'upb': 1.4, 'neutralB': 0.9, 'limit': 1.2, 'fsmash': 0.8, 'usmash': 0.9, 'dsmash': 0.8, 'sideB': 0.7, 'swap': 0.9}
def seraph_xf(name, pose, t):
    """SERAPH under every borrowed pose: floating in the robe (a little of the move's kick left in its swing), the
    wings beating - harder in the big moves - and the halo of eyes rocking."""
    p = ml_float(pose, SER_HANG, 0.3, SER_LIFT)
    amp = SER_BEAT.get(name, 0.5)
    p = wings_at(p, amp * math.sin(t * 0.22))
    p['halo'] = (6 * math.sin(t * 0.05), 0, 0)
    return p

def seraph_idle():
    """Hovering above the floor: a slow rise and fall, the wings beating twice a loop, the robe swaying, her back hand
    open palm down in a blessing, the flaming sword hanging; once a loop she lifts it upright before her face."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48; q = max(0.0, min(1.0, (i - 100) / 30)) * max(0.0, min(1.0, (176 - i) / 30)); lift = math.sin(q * math.pi / 2)
        p = P(torso=(2 + 2 * math.sin(ph), 0, 1), head=(4 * math.sin(ph * 0.5) - 8 * lift, 0, 0), hair=(4 * math.sin(ph + 0.5), 0, 0), coat=(6 + 6 * math.sin(ph + 0.8), 0, 0), mane=(4 * math.sin(ph + 1.2), 0, 0),
              fupper=(16 - 64 * lift, 0, 0), ffore=(140 - 150 * lift, 0, 0), mic=(-100 + 36 * lift, 0, 0), bupper=(-24 + 6 * math.sin(ph), 0, 0), bfore=(-50 + 6 * math.sin(ph + 1), 0, 0),
              root=(0, 0, -SER_LIFT - 2 * math.sin(ph * 0.5), 1, 1), **legs(6 + 4 * math.sin(ph + 1), 4, -6 + 4 * math.sin(ph + 1.3), 6))
        p = wings_at(p, 0.8 * math.sin(i * math.pi / 48)); p['halo'] = (8 * math.sin(i * math.pi / 96), 0, 0)
        out.append(k(i, p, 'linear'))
    return out

def seraph_run():
    """Not a run: a glide, leaning hard into it, wings swept back and beating once a stride, the robe and her hair
    streaming out behind her, the sword trailing."""
    base = dict(torso=(26, 3, 1), head=(-20, 1, 0), hair=(14, 0, 0), coat=(34, 0, 0), mane=(26, 0, 0), fupper=(60, 0, 0), ffore=(30, 0, 0), mic=(100, 0, 0), bupper=(70, 0, 0), bfore=(-30, 0, 0))
    out = []
    for i in range(0, 49, 6):
        b = math.sin(i * math.pi / 24)
        p = P(**base, root=(0, 0, -SER_LIFT - 2 - 2 * b, 1, 1), **legs(40 + 6 * b, 20, 30 + 6 * b, 20))
        p = wings_at(p, -0.6 + 0.9 * b); p['halo'] = (-6, 0, 0); out.append(k(i, p, 'linear'))
    return out

def seraph_air(jump):
    """Jump: one great downbeat of all six wings; fall: wings held open, drifting."""
    if jump:
        return [k(0, wings_at(ml_float(N.JUMP, SER_HANG, 0, SER_LIFT), -1.3)), k(10, wings_at(ml_float(N.JUMP2, SER_HANG, 0, SER_LIFT), 1.2), 'out'), k(24, wings_at(ml_float(N.JUMP, SER_HANG, 0, SER_LIFT), -0.6))]
    return [k(0, wings_at(ml_float(N.FALL, SER_HANG, 0, SER_LIFT), -1.0)), k(12, wings_at(ml_float(N.FALL2, SER_HANG, 0, SER_LIFT), -1.3)), k(24, wings_at(ml_float(N.FALL, SER_HANG, 0, SER_LIFT), -1.0))]

def seraph_own():
    """SERAPH's own taunt BE NOT AFRAID: the wings flung open, arms wide, head back, every eye open - then they fold
    round her like a cocoon and open again."""
    def S(pose, sp, t=0): p = wings_at(ml_float(pose, SER_HANG, 0, SER_LIFT), sp); p['halo'] = (6 * math.sin(t * 0.05), 0, 0); return p
    WIDE = mix(ARMS_WIDE, head=(-28, 0, 0), coat=(-10, 0, 0), mic=(-60, 0, 0))
    taunt = move(70, [k(0, S(REST, 0)), k(12, S(WIDE, -1.6, 12), 'out'), k(30, S(mix(WIDE, head=(-34, 0, 0)), -1.7, 30)), k(42, S(mix(HUG, mic=(140, 0, 0)), 1.8, 42), 'snap'),
                      k(56, S(mix(HUG, mic=(140, 0, 0)), 1.9, 56)), k(62, S(WIDE, -1.4, 62), 'snap'), k(70, S(REST, 0, 70), 'back')], step=2)
    return {'taunt': taunt}

AST_HANG = legs(-84, 150, -78, 146, -40, -40)                                # cross-legged
AST_LIFT = 9
def astral_xf(name, pose, t):
    """ASTRAL under every borrowed pose: still cross-legged in the air (a little of a kick's swing gets through), the
    wheel behind her turning, faster in the big moves, the crescent rocking."""
    p = ml_float(pose, AST_HANG, 0.15, AST_LIFT)
    p['wings'] = (t * (3.0 if name in ('limit', 'neutralB', 'upb', 'taunt') else 1.2), 0, 0)
    p['halo'] = (5 * math.sin(t * 0.06), 0, 0)
    return p

def astral_idle():
    """Meditating on nothing: legs crossed, her back hand resting in her lap, the sword of starlight held upright before
    her in her front hand like a candle; a slow drifting rise and fall, the wheel turning all the way round once a loop,
    her head bowing and lifting."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48
        p = P(torso=(-2 + 2 * math.sin(ph), 0, 0), head=(6 + 6 * math.sin(ph * 0.5), 0, 0), hair=(4 * math.sin(ph + 0.5), 0, 0), coat=(10 + 4 * math.sin(ph), 0, 0), mane=(6 * math.sin(ph + 1.2), 0, 0),
              fupper=(-60 + 3 * math.sin(ph), 0, 0), ffore=(-40, 0, 0), mic=(-64 + 4 * math.sin(ph + 0.4), 0, 0), bupper=(24, 0, 0), bfore=(-92 + 4 * math.sin(ph), 0, 0),
              root=(0, 0, -AST_LIFT - 2.5 * math.sin(ph * 0.5), 1, 1), **AST_HANG)
        p['wings'] = (i * 360 / 192, 0, 0); p['halo'] = (6 * math.sin(i * math.pi / 96), 0, 0)
        out.append(k(i, p, 'linear'))
    return out

def astral_run():
    """She doesn't get up: she drifts along still sitting, leaning in, hair and coat streaming like a comet's tail."""
    out = []
    for i in range(0, 49, 6):
        b = math.sin(i * math.pi / 24)
        p = P(torso=(18, 2, 0), head=(-14 + 3 * b, 0, 0), hair=(18, 0, 0), coat=(40 + 4 * b, 0, 0), mane=(30 + 4 * b, 0, 0), fupper=(50, 0, 0), ffore=(30, 0, 0), mic=(96, 0, 0),
              bupper=(40, 0, 0), bfore=(-60, 0, 0), root=(0, 0, -AST_LIFT - 2 - 1.5 * b, 1, 1), **AST_HANG)
        p['wings'] = (i * 7.5, 0, 0); p['halo'] = (-4, 0, 0); out.append(k(i, p, 'linear'))
    return out

def astral_air(jump):
    """Jump: rising straight up still crossed, arms lifting; fall: arms floating up, the wheel spinning."""
    A = lambda pose, w: {**ml_float(pose, AST_HANG, 0, AST_LIFT), 'wings': (w, 0, 0)}
    if jump: return [k(0, A(N.JUMP, 0)), k(12, A(N.JUMP2, 45)), k(24, A(N.JUMP, 90))]
    return [k(0, A(N.FALL, 0)), k(12, A(N.FALL2, 45)), k(24, A(N.FALL, 90))]

def astral_own():
    """ASTRAL's own taunt ALIGNMENT: palms pressed together, the wheel spinning twice round, her head bowed - then she
    looks up and opens her hands."""
    def A(pose, w): p = ml_float(pose, AST_HANG, 0, AST_LIFT); p['wings'] = (w, 0, 0); return p
    PRAY = P(torso=(6, 0, 0), head=(18, 1, 0), fupper=(-30, 0, 0), ffore=(-110, 0, 0), mic=(-80, 0, 0), bupper=(-20, 0, 0), bfore=(-110, 0, 0))
    OPEN = mix(ARMS_WIDE, head=(-26, 0, 0), mic=(-70, 0, 0))
    taunt = move(70, [k(0, A(REST, 0)), k(12, A(PRAY, 120), 'out'), k(44, A(mix(PRAY, head=(24, 1, 0)), 720)), k(54, A(OPEN, 820), 'snap'), k(64, A(OPEN, 880)), k(70, A(REST, 900), 'back')], step=2)
    return {'taunt': taunt}

def nocturne_idle():
    """MOONLIGHT's idle, NOCTURNE: she sways in slow three-four time, blade lowered behind her, her free hand playing an
    invisible keyboard at her waist (the fingers dipping on each beat); once a loop she lifts her face to the moon."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48; beat = abs(math.sin(i * math.pi / 16))
        q = max(0.0, min(1.0, (i - 110) / 24)) * max(0.0, min(1.0, (180 - i) / 24)); lift = math.sin(q * math.pi / 2)
        out.append(k(i, P(torso=(4 * math.sin(ph) - 4 * lift, 0, 1), head=(-4 * math.sin(ph) - 22 * lift, 0, 0), hair=(5 * math.sin(ph + 0.5), 0, 0),
                          coat=(6 + 8 * math.sin(ph + 0.8), 0, 0), mane=(4 * math.sin(ph + 1.2), 0, 0),
                          **arm(196, 200, 230 + 4 * math.sin(ph)), **barm(150 + 6 * beat, 96 + 10 * beat),
                          root=(0, 1.5 * math.sin(ph), 1, 1, 1), **legs(6 + 3 * math.sin(ph), -6, -8, 8, 2, 0)), 'linear'))
    return out

def nocturne_own():
    """MOONLIGHT's taunt, CURTAIN CALL: blade swept out wide, a deep bow, then she straightens and lifts the blade to the
    moon (same length as her taunt)."""
    BOW = P(torso=(36, 0, 2), head=(20, 0, 0), coat=(18, 0, 0), hair=(20, 0, 0), **arm(250, 250, 250, torso=36), **barm(120, 90, torso=36), **legs(-10, 12, 10, -8, -4, 0))
    UP = P(torso=(-8, 0, -1), head=(-24, 0, 0), coat=(4, 0, 0), **arm(10, 10, 10, torso=-8), **barm(200, 150, torso=-8))
    return {'taunt': move(70, [k(0, REST), k(14, mix(REST, **arm(100, 100, 100)), "out"), k(26, BOW, 'inout'), k(44, BOW),
                                k(56, UP, 'out'), k(66, UP), k(70, REST, 'back')], step=2)}

def melodie_own_for(s):
    """MELODIE's costumes that move their own way (show_moves.build's `own_for`)."""
    if s == 'seraph': return {'_xform': seraph_xf, '_idle': seraph_idle(), '_run': seraph_run(), '_jump': seraph_air(True), '_fall': seraph_air(False), **seraph_own()}
    if s == 'moonlight': return {'_idle': nocturne_idle(), '_ghost': (188, 212, 255), **nocturne_own()}
    if s == 'astral': return {'_xform': astral_xf, '_idle': astral_idle(), '_run': astral_run(), '_jump': astral_air(True), '_fall': astral_air(False), **astral_own()}
    return {}

# ---- NULL's SLUGGER (null_draw.py 'slugger'): the bat in the katana's slot, so the same rig - poses by WORLD angle
# (arm / barm / lg; the bat is drawn where the katana is, so the weapon angles match). His own idle (THE BATTER'S BOX),
# run (rounding the bases), a level swing for TSUKIGIRI (LINE DRIVE), the HOME RUN swing as his forward smash, a slide
# into base for his dash attack, the bat on his shoulder and a tip of the cap for NULL (down), and THE CALLED SHOT
# for his taunt. Same lengths as the moves they replace (one frame table fits every costume).
def SL(tor, up, fore, bat, bup, bfore, leg, root=(0, 0, 0, 1, 1), head=0, **more):
    """A SLUGGER pose: torso lean, front arm + bat and back arm by world angle, legs (a dict), the root squash."""
    return P(torso=(tor, 0, 0), head=(head, 0, 0), **arm(up, fore, bat, tor), **barm(bup, bfore, tor), **leg, root=root, **more)
SL_LEGS = lg(214, 200, 146, 178)                                                    # a wide stance, knees bent
SL_STANCE = SL(6, 205, 320, 345, 200, 318, SL_LEGS, (0, 0, 2, 1.04, 0.95), head=-4)   # hands by the back shoulder, the bat up behind his head
SL_LOAD = SL(-4, 215, 300, 300, 210, 300, lg(220, 205, 140, 176), (0, -2, 2, 1.04, 0.95), head=-2)   # weight back, the bat laid back
SL_CONTACT = SL(18, 100, 92, 92, 112, 98, lg(200, 196, 128, 170), (0, 3, 2, 1.06, 0.94), head=-8)    # through the zone: arms out, the bat level
SL_FOLLOW = SL(10, 30, 330, 270, 40, 340, lg(196, 200, 140, 168), (0, 2, 1, 1.02, 0.97), head=-14)   # follow-through: wrapped over his shoulder
SL_SHOULDER = SL(4, 170, 330, 300, 196, 164, lg(198, 196, 158, 172))                 # standing easy, the bat resting on his shoulder

def slugger_idle():
    """THE BATTER'S BOX: in his stance, the bat up behind his head, waggling; his weight rocking; once a loop he steps out,
    taps the plate with the bat twice and settles back in."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 24; q = max(0.0, min(1.0, (i - 112) / 16)) * max(0.0, min(1.0, (176 - i) / 16))
        tap = abs(math.sin((i - 112) * math.pi / 24)) if 112 <= i <= 160 else 0
        bat = 345 + 10 * math.sin(ph); fore = 320 + 4 * math.sin(ph + 0.4)
        stance = SL(6 + 2 * math.sin(ph / 2), 205, fore, bat, 200, 318, SL_LEGS, (0, 0, 2 + math.sin(ph / 2), 1.04, 0.95), head=-4)
        tapp = SL(16, 120, 150 + 20 * tap, 150 + 20 * tap, 196, 170, lg(204, 196, 152, 174), (0, 1, 1, 1.02, 0.97), head=12)
        num = lambda v: isinstance(v, tuple) and all(isinstance(x, (int, float)) for x in v)
        pose = {kk: tuple(a + (b - a) * q for a, b in zip(stance[kk], tapp[kk])) if num(stance[kk]) and num(tapp.get(kk)) else stance[kk] for kk in stance}
        out.append(k(i, pose, 'linear'))
    return out

def slugger_run():
    """Rounding the bases: bent into it, head up, the bat in his front hand pumping with his arms, long strides."""
    def R(fa, ba, lgs, rt):
        return SL(22, fa, fa - 70, fa - 40, ba, ba - 60, lgs, rt, head=-18)
    A = R(60, 160, lg(240, 260, 120, 150), (0, -2, 3, 1.04, 0.94))
    B = R(110, 110, lg(200, 230, 160, 200), (0, -2, -1, 1.0, 0.98))
    C = R(160, 60, lg(120, 150, 240, 260), (0, -2, 3, 1.04, 0.94))
    D = R(110, 110, lg(160, 200, 200, 230), (0, -2, -1, 1.0, 0.98))
    return [k(0, A), k(12, B, 'out'), k(24, C, 'in'), k(36, D, 'out'), k(48, A, 'in')]

# ---- REAPER (NULL's hooded harvester, null_draw.py LOOKS['reaper']): he FLOATS a hand off the floor, the scythe
# (drawn in the katana's slot - its blade hooks forward off the top when it's held upright) held planted at his side.
def RP(tor, up, fore, scy, bup, bfore, leg, root=(0, 0, -3, 1, 1), head=0, coat=0):
    """A REAPER pose: torso lean, front arm + scythe and back arm by world angle, legs (a dict), root, head, the robe's back."""
    return P(torso=(tor, 0, 0), head=(head, 0, 0), coat=(coat, 0, 0), **arm(up, fore, scy, tor), **barm(bup, bfore, tor), **leg, root=root)
RP_LEGS = lg(198, 204, 168, 182)                                                     # legs hanging loose under the robe
RP_VIGIL = RP(4, 168, 70, 354, 196, 176, RP_LEGS, head=8)                            # the scythe upright at his side, its blade over his head
RP_HIGH = RP(-12, 330, 300, 290, 300, 290, lg(204, 214, 156, 170), (0, -2, -6, 1.02, 0.97), head=-10, coat=20)   # wound back: the blade up behind him
RP_REAP = RP(26, 100, 96, 118, 120, 100, lg(214, 206, 140, 162), (0, 4, -2, 1.06, 0.94), head=-16, coat=-24)     # through: the blade sweeping low ahead
RP_AFTER = RP(30, 196, 214, 226, 150, 120, lg(210, 204, 146, 166), (0, 4, -2, 1.04, 0.96), head=-20, coat=-30)   # swept on under and behind
RP_OVER = RP(-6, 10, 340, 96, 12, 20, lg(200, 210, 160, 176), (0, 0, -8, 1.02, 0.97), head=-12, coat=10)       # held up level over his head
RP_PLANT = RP(10, 170, 20, 0, 176, 30, lg(196, 198, 170, 180), (0, 0, 0, 1.04, 0.95), head=14)                  # both hands on the planted snath

def reaper_idle():
    """THE VIGIL: floating, the scythe planted upright at his side, the robe stirring; his head turning slowly; once a
    loop he tips the scythe toward you and lets it fall back, the hood bowing."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48; q = max(0.0, min(1.0, (i - 104) / 48)); tip = math.sin(q * math.pi)
        pose = RP(4 + 2 * math.sin(ph), 168 - 10 * tip, 70 + 20 * tip, 354 + 30 * tip, 196 + 3 * math.sin(ph), 176 + 4 * math.sin(ph + 1), RP_LEGS,
                  (0, 0, -3 - 2 * math.sin(ph), 1, 1), head=8 + 4 * math.sin(ph * 0.5) + 10 * tip, coat=6 * math.sin(ph + 0.8))
        out.append(k(i, pose, 'linear'))
    return out

def reaper_run():
    """THE GLIDE: he doesn't run - he drifts forward low, leaning in, legs trailing under the robe, the scythe held
    back and low behind him, the free hand reaching ahead; a slow bob."""
    def G(b):
        return RP(28 + 2 * b, 214 + 4 * b, 236 + 3 * b, 250, 120 - 6 * b, 100 - 6 * b, lg(226 + 4 * b, 236 + 3 * b, 214 - 4 * b, 226 - 3 * b), (0, 0, -8 - 3 * b, 1, 1), head=-24, coat=24 + 8 * b)
    return [k(0, G(0)), k(12, G(1), 'out'), k(24, G(0), 'in'), k(36, G(-1), 'out'), k(48, G(0), 'in')]

def null_own_for(s):
    """NULL's costumes that move their own way (show_moves.build's `own_for`): SLUGGER, REAPER."""
    if s == 'reaper': return reaper_own()
    if s != 'slugger': return {}
    L = lambda n: (NULL.get(n) or N.MOVES[n])[0]
    SW = ('ffore', 'mic', 'ffist')
    fs = L('fsmash')
    return {
        '_idle': slugger_idle(), '_run': slugger_run(),
        # LINE DRIVE (TSUKIGIRI): loaded and held while special is held (frame 10), then the level swing at 13
        'neutralB': move(L('neutralB'), [k(0, SL_STANCE), k(10, SL_LOAD, 'out'), k(13, SL_CONTACT, 'snap'), k(20, SL_FOLLOW, 'out'), k(L('neutralB'), SL_STANCE, 'back')], smear=SW),
        # THE HOME RUN SWING (forward smash): a big load and a leg kick, through the zone on the hit (18), the bat flung
        # all the way round, and he admires it
        'fsmash': move(fs, [k(0, SL_STANCE), k(8, mix(SL_LOAD, **lg(226, 210, 110, 140)), 'out'), k(15, SL_LOAD, 'in'), k(18, SL_CONTACT, 'snap'),
                            k(22, SL_FOLLOW, 'out'), k(36, mix(SL_FOLLOW, head=(-20, 0, 0)), 'linear'), k(fs, SL_STANCE, 'back')], smear=SW),
        # THE SLIDE (dash attack): feet first along the floor (4-20), the bat held up out of the way, then up again
        'dashAttack': move(L('dashAttack'), [k(0, slugger_run()[1][1]), k(4, SL(-40, 40, 10, 20, 20, 0, lg(110, 100, 96, 92), (0, 0, 14, 1.08, 0.9), head=10), 'snap'),
                                            k(20, SL(-36, 40, 10, 20, 20, 0, lg(112, 102, 98, 94), (0, 0, 14, 1.08, 0.9), head=8), 'linear'), k(L('dashAttack'), SL_STANCE, 'out')], smear=()),
        # TIME (NULL, down): the bat laid on his shoulder, then the back hand tips his cap at 26 (the click)
        'downB': move(L('downB'), [k(0, SL_STANCE), k(10, SL_SHOULDER, 'out'), k(22, SL_SHOULDER), k(26, mix(SL_SHOULDER, **barm(20, 330, 4), head=(8, 0, 0)), 'snap'),
                                   k(L('downB'), SL_STANCE, 'back')]),
        # THE CALLED SHOT (taunt): the bat pointed out at the far stands, held, then back on his shoulder with a nod
        'taunt': move(L('taunt'), [k(0, SL_STANCE), k(10, SL(-4, 70, 60, 60, 196, 170, lg(198, 196, 158, 172), head=-14), 'out'), k(44, SL(-4, 68, 58, 58, 196, 170, lg(198, 196, 158, 172), head=-16)),
                                   k(54, SL_SHOULDER, 'inout'), k(62, mix(SL_SHOULDER, head=(10, 0, 0))), k(L('taunt'), SL_STANCE, 'back')], step=2),
    }

def reaper_own():
    """REAPER's own strips and moves (same lengths as the ones they replace)."""
    L = lambda n: (NULL.get(n) or N.MOVES[n])[0]
    SW = ('ffore', 'mic', 'ffist')
    fs = L('fsmash')
    return {
        '_idle': reaper_idle(), '_run': reaper_run(), '_ghost': (122, 255, 200),
        # SOUL HARVEST (TSUKIGIRI): the scythe lifted level over his head and held while special is held (frame 10), then a
        # sweep down and through at 13 - the moons fly as soul flames (fighterNull.js nlDrawMoon)
        'neutralB': move(L('neutralB'), [k(0, RP_VIGIL), k(10, RP_OVER, 'out'), k(13, RP_REAP, 'snap'), k(20, RP_AFTER, 'out'), k(L('neutralB'), RP_VIGIL, 'back')], smear=SW),
        # THE REAPING (forward smash): wound far back with the blade over his head, then one huge low sweep through (18)
        # that carries on under and behind him, the robe whipping
        'fsmash': move(fs, [k(0, RP_VIGIL), k(9, RP_HIGH, 'out'), k(15, mix(RP_HIGH, root=(0, -3, -8, 1.04, 0.95)), 'in'), k(18, RP_REAP, 'snap'),
                            k(24, RP_AFTER, 'out'), k(38, mix(RP_AFTER, head=(-10, 0, 0)), 'linear'), k(fs, RP_VIGIL, 'back')], smear=SW),
        # PASSING THROUGH (dash attack): from the glide, the blade swung out low ahead as he drifts through (4-20)
        'dashAttack': move(L('dashAttack'), [k(0, reaper_run()[1][1]), k(4, RP(32, 110, 112, 130, 120, 100, lg(232, 240, 216, 228), (0, 6, -6, 1.06, 0.94), head=-22, coat=30), 'snap'),
                                            k(20, RP(30, 176, 196, 214, 140, 110, lg(228, 236, 212, 224), (0, 4, -6, 1.04, 0.96), head=-20, coat=26), 'linear'), k(L('dashAttack'), RP_VIGIL, 'out')], smear=SW),
        # THE TOLL (NULL, down): both hands on the snath, held, then he raps it on the floor at 26 (the CLICK)
        'downB': move(L('downB'), [k(0, RP_VIGIL), k(10, RP_PLANT, 'out'), k(22, mix(RP_PLANT, root=(0, 0, -4, 1, 1))), k(26, mix(RP_PLANT, root=(0, 0, 2, 1.08, 0.9), head=(20, 0, 0)), 'snap'),
                                   k(L('downB'), RP_VIGIL, 'back')]),
        # YOUR TIME (taunt): a bony finger pointed straight at you, held, then drawn slowly across his throat
        'taunt': move(L('taunt'), [k(0, RP_VIGIL), k(10, mix(RP_VIGIL, **barm(96, 92, 4), head=(-6, 0, 0)), 'out'), k(36, mix(RP_VIGIL, **barm(98, 88, 4), head=(-8, 0, 0))),
                                   k(46, mix(RP_VIGIL, **barm(40, 280, 4), head=(4, 0, 0)), 'inout'), k(56, mix(RP_VIGIL, **barm(60, 300, 4), head=(8, 0, 0)), 'linear'),
                                   k(L('taunt'), RP_VIGIL, 'back')], step=2),
    }

# ======================================================================= the MIRACLE mythical costumes
# PHOENIX (LUMEN), KITSUNE (KAMI) and JADE WYRM (VITRAIL) each move their own way (show_moves.build's `own_for`): an idle,
# a run, a taunt and one signature special of their own, same lengths as the moves they replace. Arms and legs by WORLD
# angle (arm / barm / lg, defined with MELODIE above - the same rig); the thing in the front hand by its own angle:
# `staff(d)` = LUMEN's staff pointing d (0 up, clockwise), `suzu(d)` = KAMI's bell tree's handle, `pearl(d)` = which side
# of his hand JADE WYRM's pearl sits.
staff = lambda d: d + 59
suzu = lambda d: d + 35
pearl = lambda d: d + 54

def blend(a, b, q):
    """Pose a moved q (0..1) of the way to pose b, part by part (parts only one of them has stay as they are)."""
    num = lambda v: isinstance(v, tuple) and all(isinstance(x, (int, float)) for x in v)
    out = dict(a)
    for kk, v in b.items():
        if kk in a and num(a[kk]) and num(v): out[kk] = tuple(x + (y - x) * q for x, y in zip(_f(a[kk]), _f(v)))
    return out

MYTH_GHOST = {'phoenix': (255, 150, 60), 'kitsune': (120, 200, 255), 'wyrm': (90, 240, 170)}   # their smear tints

# ---- PHOENIX: she hovers on her wings - her back arm IS a wing, beating; her front hand holds the staff out at her side
def PX(b=0.0, tor=-4, head=-10, lift=4, st=0, fu=118, ff=58, legs_=None):
    """A PHOENIX pose: b = the wing beat (-1 down .. 1 up), the staff held out at angle st."""
    return P(torso=(tor, 0, 0), head=(head - 3 * b, 0, 0), hair=(8 * b, 0, 0), **arm(fu - 6 * b, ff - 10 * b, staff(st), tor),
             **barm(255 + 32 * b, 282 + 40 * b, tor), **(legs_ or lg(204, 188, 170, 180)), root=(0, 0, -lift - 1.5 * b, 1, 1))
PX_FLARE = P(torso=(-12, 0, -1), head=(-34, 0, 0), hair=(20, 0, 0), **arm(40, 10, staff(-8), -12), **barm(320, 340, -12), **lg(200, 196, 166, 186), root=(0, 0, -7, 0.94, 1.08))
PX_CURL = P(torso=(34, 2, 3), head=(40, 1, 2), hair=(-20, 0, 0), **arm(200, 330, staff(10), 34), **barm(140, 330, 34), **lg(130, 230, 110, 220), root=(0, 0, 6, 1.12, 0.78))
PX_BURST = P(torso=(-16, -1, -2), head=(-40, 0, 0), hair=(26, 0, 0), **arm(60, 30, staff(-20), -16), **barm(300, 320, -16), **lg(196, 200, 168, 188), root=(0, 0, -9, 0.9, 1.14))

def phoenix_idle():
    """EMBER HOVER: floating a little higher than LUMEN, her back arm spread like a wing and beating slowly (four beats a
    loop), the staff held out at her side, talons drawn up; once a loop she flares - both arms flung up, head thrown back -
    and settles."""
    out = []
    for i in range(0, 193, 8):
        b = math.sin(i * math.pi / 24); q = max(0.0, min(1.0, (i - 128) / 20)) * max(0.0, min(1.0, (184 - i) / 20))
        out.append(k(i, blend(PX(b), PX_FLARE, math.sin(q * math.pi / 2)), 'linear'))
    return out

def phoenix_run():
    """THE GLIDE: she doesn't run - laid out flat and fast a hand off the floor, the staff trailing flat behind her, her
    wing beating once a stride, talons swept back."""
    G = lambda b: PX(b, tor=46, head=-38, lift=7, st=284, fu=262, ff=276, legs_=lg(236, 252, 226, 244))
    return [k(0, G(0)), k(12, G(1), 'out'), k(24, G(0), 'in'), k(36, G(-1), 'out'), k(48, G(0), 'in')]

def phoenix_own():
    """PHOENIX's own strips and moves."""
    L = lambda n: (LUMEN.get(n) or N.MOVES[n])[0]
    WINGS_UP = P(torso=(-8, 0, -1), head=(-20, 0, 0), hair=(16, 0, 0), **arm(14, 4, staff(-4), -8), **barm(330, 350, -8), **lg(204, 200, 170, 186), root=(0, 0, -2, 0.96, 1.05))
    WINGS_DOWN = P(torso=(6, 0, 0), head=(-26, 0, 0), hair=(-10, 0, 0), **arm(196, 200, staff(200), 6), **barm(200, 196, 6), **lg(190, 186, 176, 184), root=(0, 0, -6, 0.9, 1.12))
    return {
        '_idle': phoenix_idle(), '_run': phoenix_run(), '_ghost': MYTH_GHOST['phoenix'],
        # STARBLINK (up): both wings raised high - then one great beat down as she bursts up into light
        'upb': move(L('upb'), [k(0, REST), k(6, WINGS_UP, 'out'), k(12, WINGS_DOWN, 'snap'), k(24, mix(WINGS_DOWN, root=(0, 0, -8, 0.88, 1.14))), k(L('upb'), FALL)]),
        # REBIRTH (taunt): she curls up small round her staff and trembles like a coal... then bursts open, wings and
        # staff flung wide, head thrown back, and floats down again
        'taunt': move(L('taunt'), [k(0, PX()), k(10, PX_CURL, 'out')] + [k(10 + 4 * j, mix(PX_CURL, root=(0, (-1) ** j, 6, 1.12, 0.78)), 'linear') for j in range(1, 7)] +
                      [k(38, PX_BURST, 'snap'), k(56, mix(PX_BURST, root=(0, 0, -8, 0.92, 1.1))), k(L('taunt'), PX(), 'back')], step=2),
    }

# ---- KITSUNE: a fox - low on the balls of his feet, the bell tree up, his free hand in the fox sign
def KT(tor=20, head=-16, fu=148, ff=34, st=8, bu=150, bf=32, legs_=None, root=(0, 0, 2, 1.06, 0.9), hair=0):
    """A KITSUNE pose: the bell tree held at angle st, the back hand (bu / bf) in the fox sign."""
    return P(torso=(tor, 0, 0), head=(head, 0, 0), hair=(hair, 0, 0), **arm(fu, ff, suzu(st), tor), **barm(bu, bf, tor),
             **(legs_ or lg(150, 214, 116, 200)), root=root)
KT_SIGN = KT(tor=4, head=-6, fu=160, ff=40, st=20, bu=70, bf=10)                   # the fox sign raised before his mask

def kitsune_idle():
    """THE FOX: crouched low on the balls of his feet, leaning in, head up; the bells shiver now and then, his free hand
    held in the fox sign; twice a loop he cocks his head one way, then the other, like a fox listening."""
    out = []
    for i in range(0, 193, 6):
        ph = i * math.pi / 24; shiver = 10 * math.sin(i * 1.3) if (i // 24) % 4 == 1 else 0
        tilt = 16 * math.sin((i - 96) * math.pi / 48) if 96 <= i <= 192 else 0
        out.append(k(i, KT(tor=20 + 2 * math.sin(ph), head=-16 + tilt, st=8 + shiver, bf=32 + 4 * math.sin(ph + 1), hair=-10 * math.sin(ph + 0.5),
                           root=(0, 0, 2 + math.sin(ph), 1.06, 0.9)), 'linear'))
    return out

def kitsune_run():
    """THE FOX DASH: almost on all fours - bent low and flat, head up, both arms streaming back (the bells trailing their
    ribbons), long low bounds."""
    def R(a, bt, bs, ft, fs, dy):
        return KT(tor=52, head=-44, fu=250 + a, ff=262 + a, st=270, bu=244 - a, bf=258 - a, legs_=lg(bt, bs, ft, fs), root=(0, 0, dy, 1.04, 0.94), hair=24)
    A = R(8, 250, 270, 120, 170, 4); B = R(0, 200, 250, 150, 220, 1); C = R(-8, 120, 170, 250, 270, 4); D = R(0, 150, 220, 200, 250, 1)
    return [k(0, A), k(12, B, 'out'), k(24, C, 'in'), k(36, D, 'out'), k(48, A, 'in')]

def flip(a, lift, sx=1, sy=1, mid=22):
    """A root turned `a` degrees round the middle of his body (not his feet, which would swing him through the floor),
    lifted `lift` px."""
    r = math.radians(a)
    return (a, -mid * math.sin(r), -mid + mid * math.cos(r) - lift, sx, sy)

def kitsune_own():
    """KITSUNE's own strips and moves."""
    L = lambda n: (KAMI.get(n) or N.MOVES[n])[0]
    LUNGE = KT(tor=62, head=-50, fu=96, ff=92, st=100, bu=110, bf=100, legs_=lg(250, 262, 110, 150), root=(0, 8, 6, 1.16, 0.84), hair=30)
    BOW = KT(tor=44, head=34, fu=170, ff=70, st=40, bu=120, bf=40, legs_=lg(186, 190, 170, 180), root=(0, 0, 0, 1, 1), hair=-16)
    taunt_t = L('taunt')
    return {
        '_idle': kitsune_idle(), '_run': kitsune_run(), '_ghost': MYTH_GHOST['kitsune'],
        # PAPER CUT (side): the fox's pounce - coiled low, then a flat lunge with the bells thrust out ahead like claws
        'sideB': move(L('sideB'), [k(0, KT(tor=30, legs_=lg(140, 236, 100, 214), root=(0, -2, 5, 1.1, 0.84))), k(4, LUNGE, 'snap'),
                                   k(24, mix(LUNGE, root=(0, 7, 5, 1.12, 0.87)), 'linear'), k(L('sideB'), KT(), 'back')]),
        # FOX LEAP (taunt): the fox sign raised before his mask, a hop and a full somersault, landing in a deep bow with
        # the bells shaken three times
        'taunt': move(taunt_t, [k(0, KT()), k(10, KT_SIGN, 'out'), k(20, KT_SIGN), k(24, mix(KT_SIGN, **CROUCH), 'in'),
                                k(30, mix(N.JUMP, **arm(10, 10, suzu(0)), root=flip(-120, 14)), 'out'), k(34, mix(N.JUMP, **arm(10, 10, suzu(0)), root=flip(-210, 16)), 'linear'),
                                k(38, mix(N.JUMP, **arm(10, 10, suzu(0)), root=flip(-300, 10)), 'linear'), k(42, mix(KT(), root=flip(-360, 0, 1.1, 0.84)), 'in'), k(50, BOW, 'out')] +
                               [k(50 + 4 * j, mix(BOW, **arm(170, 70, suzu(40 + (18 if j % 2 else -18)), 44)), 'linear') for j in range(1, 4)] + [k(taunt_t, KT(), 'back')], step=2),
    }

# ---- JADE WYRM: a dragon stance - wide and low, the pearl held up ahead in his front hand, his back hand a claw
def WY(tor=8, head=-6, fu=110, ff=40, pd=0, bu=210, bf=320, legs_=None, root=(0, 0, 1, 1.06, 0.92), hair=0):
    """A JADE WYRM pose: the pearl on side pd of his front hand, the back claw (bu / bf)."""
    return P(torso=(tor, 0, 0), head=(head, 0, 0), hair=(hair, 0, 0), **arm(fu, ff, pearl(pd), tor), **barm(bu, bf, tor),
             **(legs_ or lg(220, 196, 124, 176)), root=root)

def wyrm_idle():
    """THE DRAGON STANCE: a wide low horse stance; the pearl held up ahead in his front hand, slowly rolled in a circle
    as if he were weighing it; the back hand a claw raised behind his head; his body swaying like a coiling snake (head and
    torso a beat apart); once a loop he lifts the pearl and peers into it."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48; q = max(0.0, min(1.0, (i - 120) / 20)) * max(0.0, min(1.0, (184 - i) / 20)); m = math.sin(q * math.pi / 2)
        base = WY(tor=8 + 4 * math.sin(ph), head=-6 + 6 * math.sin(ph - 1.2), fu=110 + 10 * math.sin(ph), ff=40 + 14 * math.cos(ph), pd=10 * math.sin(ph * 2),
                  bf=320 + 8 * math.sin(ph + 1), root=(0, 1.2 * math.sin(ph), 1, 1.06, 0.92), hair=4 * math.sin(ph + 0.6))
        peer = WY(tor=-2, head=-24, fu=70, ff=10, pd=0, bu=200, bf=300)
        out.append(k(i, blend(base, peer, m), 'linear'))
    return out

def wyrm_run():
    """THE SERPENT GLIDE: he glides low over the floor instead of running, leaning in, a wave running through him (torso,
    then head, then the mane), the pearl held out ahead, legs trailing."""
    def G(w):
        return WY(tor=30 + 8 * w, head=-24 - 10 * w, fu=96, ff=70, pd=0, bu=250 + 10 * w, bf=270, legs_=lg(222 + 6 * w, 236, 206 - 6 * w, 222),
                  root=(0, 0, -4 - 2 * w, 1, 1), hair=14 - 10 * w)
    return [k(0, G(0)), k(12, G(1), 'inout'), k(24, G(0), 'inout'), k(36, G(-1), 'inout'), k(48, G(0), 'inout')]

def wyrm_own():
    """JADE WYRM's own strips and moves."""
    L = lambda n: (VITRAIL.get(n) or N.MOVES[n])[0]
    COIL = WY(tor=-6, head=4, fu=230, ff=300, pd=0, bu=230, bf=330, legs_=lg(214, 190, 136, 186), root=(0, -2, 2, 1.06, 0.94))
    STRIKE = WY(tor=24, head=-12, fu=92, ff=90, pd=90, bu=100, bf=94, legs_=lg(236, 210, 106, 160), root=(0, 6, 1, 1.1, 0.9), hair=-12)
    OFFER = WY(tor=-12, head=-32, fu=20, ff=6, pd=0, bu=24, bf=10, legs_=lg(200, 196, 166, 182), root=(0, 0, -2, 0.96, 1.06), hair=16)
    BOW = WY(tor=30, head=30, fu=140, ff=40, pd=0, bu=150, bf=40, legs_=lg(196, 194, 170, 180), root=(0, 0, 0, 1, 1), hair=-10)
    return {
        '_idle': wyrm_idle(), '_run': wyrm_run(), '_ghost': MYTH_GHOST['wyrm'],
        # UMBRA (neutral): the dragon's strike - coiled back with the pearl drawn in, then both hands driven out together,
        # the pearl first, and held there while the hole opens
        'neutralB': move(L('neutralB'), [k(0, WY()), k(6, COIL, 'out'), k(10, STRIKE, 'snap'), k(22, mix(STRIKE, root=(0, 7, 1, 1.12, 0.89)), 'linear'), k(L('neutralB'), WY(), 'back')]),
        # THE PEARL (taunt): he raises the pearl to the sky in both hands, holds it there, then brings it down to his chest
        # and bows over it
        'taunt': move(L('taunt'), [k(0, WY()), k(12, OFFER, 'out'), k(34, mix(OFFER, root=(0, 0, -4, 0.95, 1.07))), k(46, BOW, 'inout'), k(62, BOW), k(L('taunt'), WY(), 'back')], step=2),
    }

def myth_own_for(s):
    """LUMEN / KAMI / VITRAIL: the MIRACLE mythical costumes move their own way; the rest don't change anything."""
    return {'phoenix': phoenix_own, 'kitsune': kitsune_own, 'wyrm': wyrm_own}.get(s, dict)()

# ======================================================================= LIMIT
# The scrapyard kid with two chainsaws (limit_draw.py): the front saw in the `mic` slot, its twin in his back fist
# (`bsaw`), the engine pack + scarf on his back (`coat`). Poses are given by WORLD angle (arm / barm / lg above) with
# `bsw` for the back saw. Two builds: 'limit' (his base moves) and 'limit_demon' (THE CHAINSAW DEMON: limit_draw.FORM =
# 'demon', its own specials, idle and run).
def bsw(w, bfore):
    """The back saw pointing at world angle `w`, given the back forearm's world angle."""
    return dict(bsaw=(w - bfore + 102, 0, 0))
def LP(t, fu, ff, fw, bu, bf, bw, legs_=None, root=(0, 0, 0, 1, 1), head=0, coat=0, hair=0):
    """A LIMIT pose: torso lean `t`, front arm + saw (fu, ff, fw), back arm + saw (bu, bf, bw) at world angles."""
    return P(torso=(t, 0, 0), head=(head - t * 0.4, 0, 0), coat=(coat, 0, 0), hair=(hair, 0, 0), **arm(fu, ff, fw, torso=t), **barm(bu, bf, torso=t), **bsw(bw, bf),
             root=root, **(legs_ if legs_ is not None else STANCE))
L_READY = LP(8, 170, 110, 84, 196, 158, 158, legs(16, -8, -18, 14, 2, -8), (0, 0, 1, 1.02, 0.98))
L_REV = LP(-4, 130, 40, 24, 150, 60, 352, legs(22, -18, -22, 22, 6, -8), (0, 0, 1, 1.04, 0.96), head=-8, coat=10)
L_REV2 = LP(-2, 132, 44, 30, 148, 56, 346, legs(22, -18, -22, 22, 6, -8), (0, 0, 1, 1.05, 0.95), head=-6, coat=14)
L_THRUST = LP(34, 96, 92, 90, 104, 96, 94, legs(30, -12, -34, 26, 0, -12), (0, 8, 3, 1.12, 0.9), head=-10, coat=-30)
L_WIND = LP(-10, 240, 250, 250, 230, 240, 240, legs(26, -30, -26, 34, 8, -10), (0, -3, 2, 1.06, 0.92), coat=20)
L_SKID = LP(44, 140, 150, 118, 150, 152, 128, lg(260, 250, 120, 175), (0, 6, 10, 1.1, 0.9), head=-14, coat=-40)
L_XCUT = LP(-14, 30, 12, 4, 46, 24, 14, legs(-10, 30, -30, 40, -10, -10), (0, 4, -6, 0.94, 1.1), head=-20, coat=30)
L_SPREAD = LP(0, 90, 90, 92, 270, 272, 268, TUCK, (0, 0, -4, 1, 1), coat=20)
L_PLUNGE = LP(34, 150, 176, 182, 162, 178, 184, dict(**legs(44, -60, -38, 60, 14, -14)), (0, 4, 6, 1.12, 0.82), head=-6, coat=-10)
L_COIL = LP(30, 170, 210, 220, 180, 200, 230, dict(**legs(40, -56, -36, 56, 14, -14)), (0, 0, 6, 1.12, 0.8), head=20, coat=10)
L_BLOOM = LP(-20, 40, 20, 10, 320, 340, 350, legs(6, 0, -8, 6), (0, 0, -6, 0.92, 1.12), head=-30, coat=40)
L_OVER = LP(-6, 20, 350, 356, 30, 2, 8, legs(18, -8, -20, 16, 2, -8), (0, 0, 0, 0.98, 1.04), head=-18, coat=16)
L_POINT = LP(10, 100, 96, 90, 200, 150, 120, STANCE, (0, 2, 0, 1.04, 0.96), head=-6)
L_CROSS = LP(20, 120, 60, 40, 130, 70, 330, legs(24, -14, -26, 22, 4, -10), (0, 2, 2, 1.06, 0.95), head=-4)
LSAWS = ('ffore', 'mic', 'ffist', 'bsaw')

def limit_own_for(_s):
    """LIMIT's (both forms') saws are his hands: every pose of every move and strip - NU's normals included - keeps
    both saws straight along their forearms, so both bars swing with the arms."""
    def hands(_name, pose, _t):
        q = dict(pose); q['mic'] = (0, 0, 0); q['bsaw'] = (0, 0, 0); return q
    return {'_xform': hands}

def limit_idle():
    """IDLING: loose and hunched, both saws held low ahead, ticking over - the bars shiver every frame (the engines
    idling), a slow breath; once a loop he blips the throttle - both saws jerk up, the pack bucks - and grins."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 48; q = max(0.0, min(1.0, (i - 120) / 16)) * max(0.0, min(1.0, (168 - i) / 16))
        sh = 2.5 * (1 if (i // 8) % 2 else -1)                                                   # the engine shiver
        out.append(k(i, LP(8 + 2 * math.sin(ph) - 6 * q, 170 - 30 * q, 110 - 40 * q + sh, 84, 196 - 30 * q, 158 - 60 * q - sh, 158,
                           legs(16, -8, -18, 14, 2, -8), (0, 0, 1 - q, 1.02 + 0.02 * q, 0.98 - 0.02 * q), head=-4 * q, coat=4 * math.sin(ph + 0.8) + 10 * q, hair=5 * math.sin(ph)), 'linear'))
    return out

def limit_run_keys():
    """His run: a reckless sprint bent forward, both saws trailed out behind him like wings, the scarf whipping."""
    def R(b, s):
        return LP(34, 250 + 6 * s, 262 + 6 * s, 250, 244 - 6 * s, 258 - 6 * s, 252, lg(200 + 40 * s, 230 + 30 * s, 160 - 40 * s, 190 - 50 * s * (s < 0)),
                  (0, 2, 1 + 2 * abs(b), 1.04, 0.96), head=-24, coat=30 + 8 * b)
    return [k(0, R(0, 1)), k(12, R(1, 0), 'out'), k(24, R(0, -1), 'in'), k(36, R(1, 0), 'out'), k(48, R(0, 1), 'in')]

LIMIT = {
    # REV & RIP (neutral): both saws raised crossed before his face and REVVED (frame 10 held while special is held -
    # the bars shiver), then thrust straight ahead together: they bite and grind (the game hits every few frames at 14-30)
    'neutralB': move(44, [k(0, L_READY), k(8, L_REV, 'out'), k(10, L_REV2, 'snap'), k(14, L_THRUST, 'snap'), k(18, mix(L_THRUST, root=(0, 9, 3, 1.1, 0.92)), 'linear'),
                          k(22, L_THRUST, 'linear'), k(26, mix(L_THRUST, root=(0, 9, 3, 1.1, 0.92)), 'linear'), k(30, L_THRUST, 'linear'), k(44, L_READY, 'back')], smear=LSAWS),
    # SAW SKID (side): he dives low and skids along the floor, both saws dragged ahead throwing sparks (the grind at
    # 8-26), then springs up into a rising X-cut that launches (28)
    'sideB': move(44, [k(0, L_READY), k(5, L_WIND, 'out'), k(8, L_SKID, 'snap'), k(16, mix(L_SKID, root=(0, 8, 10, 1.1, 0.9)), 'linear'), k(26, L_SKID, 'linear'),
                       k(29, L_XCUT, 'snap'), k(34, mix(L_XCUT, torso=(-20, 0, 0)), 'out'), k(44, FALL, 'out')], smear=LSAWS),
    # EXHAUST ROCKET (up): a crouch, then the engine pack BACKFIRES (8) and blasts him up, spinning heels over head with
    # both saws out like a buzz blade (8-32); helpless after
    'upb': move(46, [k(0, L_COIL), k(7, mix(L_COIL, root=(0, 0, 8, 1.16, 0.78)), 'out')] +
                    [k(8 + 3 * j, mix(L_SPREAD, root=flip(-90 * (j + 1), 2)), 'linear') for j in range(8)] + [k(36, mix(L_SPREAD, root=(-720, 0, -2, 1, 1)), 'out'), k(46, mix(FALL, root=(-720, 0, 0, 1, 1)), 'out')], smear=LSAWS),
    # GROUND SAW (down): both saws driven down into the floor at his feet (12) and ground through it (12-28) - the
    # stage throws up a fan of sparks and splinters; in the air it's a plunging dive
    'downB': move(40, [k(0, L_READY), k(7, L_OVER, 'out'), k(12, L_PLUNGE, 'snap'), k(20, mix(L_PLUNGE, root=(0, 5, 7, 1.14, 0.8)), 'linear'), k(28, L_PLUNGE, 'linear'), k(40, L_READY, 'back')], smear=LSAWS),
    # IGNITION (down at full REV): THE TRANSFORMATION - he hunches, saws crossed low, the engine choking and catching
    # (10-34), then throws his arms wide and his head back as it takes him (36); the game swaps to the demon at 40
    'ignite': move(56, [k(0, L_READY), k(10, L_COIL, 'out'), k(18, mix(L_COIL, root=(0, -1, 6, 1.14, 0.78)), 'linear'), k(26, mix(L_COIL, root=(0, 1, 6, 1.1, 0.82)), 'linear'),
                        k(34, mix(L_COIL, root=(0, 0, 7, 1.16, 0.76)), 'linear'), k(38, L_BLOOM, 'snap'), k(50, mix(L_BLOOM, head=(-40, 0, 0)), 'out'), k(56, L_READY, 'back')], step=2),
    # REDLINE (Limit): the rev held high, then lunge after lunge (the game carries him from foe to foe), the last a
    # huge overhead chop
    'limit': move(150, [k(0, L_READY), k(14, L_REV, 'out'), k(40, L_REV2, 'linear')] + [k(46 + 10 * j, L_THRUST if j % 2 else L_XCUT, 'snap') for j in range(8)] +
                       [k(128, L_OVER, 'out'), k(136, L_PLUNGE, 'snap'), k(150, L_READY, 'back')], step=2, smear=LSAWS),
    # FATAL BLOW's opening (LAST GEAR): a slow, shaking wind-up - saws crossed, the engine coughing - then a lunge with both
    # saws straight ahead (14-26); the game plays the cinematic if it connects
    'fatal': move(40, [k(0, L_READY), k(6, L_CROSS, 'out'), k(10, mix(L_CROSS, root=(0, -1, 3, 1.08, 0.92)), 'linear'), k(13, mix(L_CROSS, root=(0, 1, 3, 1.1, 0.9)), 'linear'),
                       k(15, mix(L_THRUST, root=(0, 12, 3, 1.16, 0.88)), 'snap'), k(26, L_THRUST, 'linear'), k(40, L_READY, 'back')], smear=LSAWS),
    # TAUNT: both saws raised overhead and revved - two blips - then one pointed at them with a grin
    'taunt': move(70, [k(0, L_READY), k(10, L_OVER, 'out'), k(18, mix(L_OVER, root=(0, 0, -2, 0.96, 1.06)), 'snap'), k(24, L_OVER), k(30, mix(L_OVER, root=(0, 0, -2, 0.96, 1.06)), 'snap'),
                      k(38, L_OVER), k(48, L_POINT, 'out'), k(62, L_POINT), k(70, L_READY, 'back')], step=2),
}

# ---- THE CHAINSAW DEMON: heavier, hunched, the saws bigger; its own idle, run and specials
D_READY = LP(16, 176, 140, 128, 206, 160, 146, legs(26, -20, -26, 24, 6, -10), (0, 0, 2, 1.06, 0.95), head=-6, coat=-6)
D_ROAR = LP(-16, 60, 40, 30, 300, 320, 330, legs(30, -24, -30, 30, 8, -10), (0, 0, 0, 1.0, 1.06), head=-30, coat=30)
D_RUSH = LP(70, 96, 92, 92, 100, 96, 96, lg(250, 270, 110, 120), (0, 6, 0, 1.14, 0.88), head=-50, coat=-40)
D_FLING = LP(20, 80, 84, 80, 230, 200, 160, legs(30, -10, -30, 24, 0, -12), (0, 6, 2, 1.1, 0.92), head=-8, coat=-20)

def demon_idle():
    """THE DEMON's idle: hunched and heaving, saws low, the engine on its back thudding - a shudder every beat - and
    now and then it throws its head back and roars."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 24; q = max(0.0, min(1.0, (i - 128) / 14)) * max(0.0, min(1.0, (176 - i) / 14))
        sh = 3 * (1 if (i // 8) % 2 else -1)
        base = LP(16 + 3 * math.sin(ph) - 26 * q, 176 - 20 * q, 140 - 30 * q, 128 + sh - 20 * q, 206 + 10 * q, 160 + 10 * q, 146 - sh + 10 * q,
                  legs(26, -20, -26, 24, 6, -10), (0, 0, 2 - 2 * q, 1.06, 0.95 + 0.08 * q), head=-6 - 22 * q, coat=-6 + 4 * math.sin(ph))
        out.append(k(i, base, 'linear'))
    return out

def demon_run_keys():
    """THE DEMON's run: a bounding charge on all fours almost, saws dragged forward and down ripping the floor."""
    def R(b, s):
        return LP(50, 130 + 8 * s, 150, 130, 140 - 8 * s, 160, 140, lg(210 + 40 * s, 240 + 30 * s, 150 - 40 * s, 180 - 40 * s * (s < 0)),
                  (0, 4, 2 + 3 * abs(b), 1.08, 0.92), head=-30, coat=10 + 10 * b)
    return [k(0, R(0, 1)), k(12, R(1, 0), 'out'), k(24, R(0, -1), 'in'), k(36, R(1, 0), 'out'), k(48, R(0, 1), 'in')]

LIMIT_DEMON = {
    # SAW STORM (neutral): the front saw's chain flung off as a spinning ring of red-hot teeth (12)
    'neutralB': move(34, [k(0, D_READY), k(9, L_WIND, 'out'), k(12, D_FLING, 'snap'), k(20, mix(D_FLING, torso=(26, 0, 0)), 'out'), k(34, D_READY, 'back')], smear=LSAWS),
    # DEMON RUSH (side): it throws itself forward flat out, both saws first - goring through (6-24) - and once more
    # if special is pressed again (the game repeats it)
    'sideB': move(36, [k(0, D_READY), k(4, L_WIND, 'out'), k(6, D_RUSH, 'snap'), k(16, mix(D_RUSH, root=(0, 10, 0, 1.18, 0.86)), 'linear'), k(24, D_RUSH, 'linear'), k(36, D_READY, 'out')], smear=LSAWS),
    # HELL ENGINE (up): the stacks roar and it rises on a column of fire, spinning, saws out (6-34)
    'upb': move(46, [k(0, L_COIL)] + [k(6 + 4 * j, mix(L_SPREAD, root=flip(90 * (j + 1), 2)), 'linear') for j in range(8)] + [k(38, mix(L_SPREAD, root=(720, 0, -2, 1, 1)), 'out'), k(46, mix(FALL, root=(720, 0, 0, 1, 1)), 'out')], smear=LSAWS),
    # HELL DIVE (down): both saws raised overhead and the whole body brought down with them - a slam into the floor
    # that splits it (16); in the air it drops like a stone first
    'downB': move(42, [k(0, D_READY), k(8, L_OVER, 'out'), k(14, mix(L_OVER, root=(0, 0, -6, 0.94, 1.1)), 'out'), k(16, L_PLUNGE, 'snap'), k(30, L_PLUNGE, 'linear'), k(42, D_READY, 'back')], smear=LSAWS),
    'limit': LIMIT['limit'],
    # FATAL BLOW's opening as the demon: hunched, then the flat-out gore
    'fatal': move(40, [k(0, D_READY), k(8, L_CROSS, 'out'), k(13, mix(L_CROSS, root=(0, 1, 3, 1.1, 0.9)), 'linear'), k(15, D_RUSH, 'snap'), k(26, D_RUSH, 'linear'), k(40, D_READY, 'back')], smear=LSAWS),
    # TAUNT: it beats its chest - the furnace flares - and ROARS
    'taunt': move(70, [k(0, D_READY), k(10, L_CROSS, 'out'), k(16, mix(L_CROSS, root=(0, 0, 0, 1.1, 0.9)), 'snap'), k(22, L_CROSS), k(28, mix(L_CROSS, root=(0, 0, 0, 1.1, 0.9)), 'snap'),
                      k(38, D_ROAR, 'out'), k(60, mix(D_ROAR, head=(-40, 0, 0)), 'linear'), k(70, D_READY, 'back')], step=2),
}

# ======================================================================= WEB WARRIOR
# Mason's "Web Surfer" (webw_draw.py): a monitor for a head, long jacket tails and cables streaming behind (`coat` /
# `hair`), nothing in his hands - the game draws the web, the globe, the cursor and the pop-up windows.
W_POINT = P(torso=(6, 1, 0), head=(-8, 0, 0), hair=(6, 0, 0), fupper=(-86, 0, 0), ffore=(-4, 0, 0), bupper=(30, 0, 0), bfore=(-40, 0, 0), root=(0, 2, 0, 1.03, 0.98), **legs(16, -6, -18, 14, 0, -8))
W_CLICK = mix(W_POINT, ffore=(-30, 0, 0), root=(0, 3, 1, 1.05, 0.96))
W_DAB = P(torso=(-6, 0, 0), head=(24, 0, 1), hair=(-6, 0, 0), fupper=(-150, 0, -1), ffore=(-40, 0, 0), bupper=(-120, 0, 0), bfore=(-140, 0, 0), root=(0, 0, 0, 1, 1), **legs(10, -4, -12, 10, 0, -6))
W_DASH = P(torso=(46, 4, 4), head=(-36, 2, 0), hair=(-20, 0, 0), fupper=(-80, 0, 0), ffore=(-10, 0, 0), bupper=(70, 0, 0), bfore=(-20, 0, 0), root=(0, 6, 6, 1.14, 0.86), **lg(250, 260, 110, 150))
W_HOLD = P(torso=(10, 2, 0), head=(-6, 0, 0), hair=(4, 0, 0), fupper=(-84, 0, 0), ffore=(0, 0, 0), bupper=(-74, 0, 0), bfore=(-4, 0, 0), root=(0, 2, 1, 1.03, 0.97), **legs(16, -8, -18, 14, 2, -8))
W_RAM = P(torso=(36, 3, 3), head=(-20, 1, 0), hair=(-14, 0, 0), fupper=(-60, 0, 0), ffore=(-30, 0, 0), bupper=(-50, 0, 0), bfore=(-30, 0, 0), root=(0, 6, 4, 1.12, 0.88), **lg(240, 250, 120, 160))
W_SHRUG = P(torso=(-4, 0, 0), head=(-14, 0, 0), hair=(4, 0, 0), fupper=(-40, 0, 0), ffore=(-110, 0, 0), bupper=(-30, 0, 0), bfore=(-100, 0, 0), root=(0, 0, -1, 0.98, 1.03), **legs(8, -2, -8, 6))

def webw_idle():
    """IDLING: an easy bounce on his heels, the monitor bobbing a beat behind, the cables and tails swaying; once a
    loop his head tilts like a buffering wheel and snaps back."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 24; q = max(0.0, min(1.0, (i - 136) / 12)) * max(0.0, min(1.0, (176 - i) / 12))
        out.append(k(i, P(root=(0, 0, round(math.sin(ph) * 1.2), 1 + 0.02 * math.sin(ph), 1 - 0.02 * math.sin(ph)), torso=(4 + 2 * math.sin(ph), 0, 0),
                          head=(-4 + 3 * math.sin(ph - 0.8) + 18 * q, 0, 0), hair=(6 * math.sin(ph - 1.2), 0, 0),
                          fupper=(-14 + 5 * math.sin(ph), 0, 0), ffore=(-60 + 8 * math.sin(ph + 0.5), 0, 0),
                          bupper=(18 + 5 * math.sin(ph + 1), 0, 0), bfore=(-50 + 8 * math.sin(ph + 1.5), 0, 0), **legs(14, -8, -16, 12, 2, -6)), 'linear'))
    return out

WEBW = {
    # INTERNET BLAST (neutral): both hands drawn back to his chest gathering the globe (frame 10 is held while special
    # is held - LOADING), then both palms thrust out and it flies (14)
    'neutralB': move(40, [k(0, REST), k(6, GATHER, 'out'), k(10, mix(GATHER, root=(0, -1, 1, 1.05, 0.95)), 'linear'), k(14, PUSH, 'snap'), k(24, mix(PUSH, root=(0, 4, 0, 1.06, 0.95)), 'linear'), k(40, REST, 'back')]),
    # COPY (side): he draws a selection box at them - the front hand points and drags across (the game sends the
    # marquee out at 6)
    'sideB': move(28, [k(0, REST), k(4, mix(W_POINT, fupper=(-60, 0, 0), ffore=(-60, 0, 0)), 'out'), k(6, W_POINT, 'snap'), k(14, mix(W_POINT, fupper=(-100, 0, 0), ffore=(10, 0, 0)), 'linear'),
                      k(20, W_CLICK, 'snap'), k(28, REST, 'back')]),
    # PASTE (side again, with someone COPIED): a slap of the palm forward - CTRL+V - and they land right in front of
    # him into the hit (8)
    'paste': move(32, [k(0, REST), k(5, mix(GATHER, torso=(-6, 0, 0)), 'out'), k(8, PALM, 'snap'), k(18, mix(PALM, torso=(24, 4, 1)), 'linear'), k(32, REST, 'back')]),
    # PIXEL SWARM (up): he glitches (0-12, shaking), then he's pixels - the game hides him (12-50) - and he rebuilds
    # himself out of them, arms out, then falls (50-64)
    'upb': move(64, [k(0, CROUCH), k(3, mix(W_SHRUG, root=(0, 2, 0, 1.04, 0.96)), 'snap'), k(6, mix(CROUCH, torso=(-10, 0, 0), root=(0, -2, 0, 0.96, 1.06)), 'snap'),
                     k(9, mix(W_SHRUG, head=(30, 0, 0)), 'snap'), k(12, mix(RAISE, root=(0, 0, -2, 0.9, 1.12)), 'snap'), k(50, mix(RAISE, root=(0, 0, -2, 0.9, 1.12))),
                     k(56, ARMS_WIDE, 'out'), k(64, FALL)]),
    # FIREWALL (down): both hands thrown out and the wall of fire goes up in front of him (8); the game then plays
    # `wall` for as long as special is held
    'downB': move(16, [k(0, REST), k(5, GATHER, 'out'), k(8, W_HOLD, 'snap'), k(16, W_HOLD)]),
    # carrying the FIREWALL: a braced walk behind it, both palms out (loops; the game holds frame 0 when he stands still)
    'wall': move(48, [k(0, mix(W_HOLD, **legs(14, -8, -16, 12, 2, -6))), k(12, mix(W_HOLD, root=(0, 2, 1, 1.03, 0.97), **legs(30, 10, -30, 20, 0, -10)), 'linear'),
                      k(24, mix(W_HOLD, **legs(-10, 24, 16, 30, -6, 0))), k(36, mix(W_HOLD, root=(0, 2, 1, 1.03, 0.97), **legs(-14, 20, 30, 10, 0, -8)), 'linear'),
                      k(48, mix(W_HOLD, **legs(14, -8, -16, 12, 2, -6)))], loop=True),
    # FIREWALL CHARGE (down while moving): shoulder down behind the wall, a flat-out rush (4-30), the shove at the end
    'bash': move(44, [k(0, W_HOLD), k(4, W_RAM, 'snap'), k(12, mix(W_RAM, root=(0, 8, 3, 1.12, 0.9)), 'linear'), k(20, W_RAM, 'linear'), k(28, mix(W_RAM, root=(0, 8, 3, 1.12, 0.9)), 'linear'),
                      k(32, PALM, 'snap'), k(38, mix(PALM, torso=(24, 4, 1)), 'linear'), k(44, REST, 'back')]),
    # BLOCKED! (the FIREWALL's counter): the wall swatted into whoever hit it
    'swat': move(24, [k(0, W_HOLD), k(4, mix(CROUCH, fupper=(40, 0, 0), ffore=(-40, 0, 0)), 'out'), k(8, PALM, 'snap'), k(16, mix(PALM, torso=(24, 4, 1)), 'linear'), k(24, REST, 'back')]),
    # GO VIRAL (Limit): both arms to the sky while the pop-ups rain, then the globe brought down
    'limit': move(150, [k(0, REST), k(14, RAISE, 'out'), k(60, mix(RAISE, head=(-26, 0, 0))), k(110, mix(RAISE, root=(0, 0, -6, 0.92, 1.1))), k(118, CAST, 'snap'),
                        k(136, KNEEL, 'snap'), k(150, REST, 'back')], step=2),
    # TAUNT: a shrug, a head-tilt like a loading wheel, then a dab
    'taunt': move(70, [k(0, REST), k(10, W_SHRUG, 'out'), k(26, mix(W_SHRUG, head=(20, 0, 0))), k(34, mix(W_SHRUG, head=(-20, 0, 0))), k(44, W_DAB, 'snap'), k(62, W_DAB), k(70, REST, 'back')], step=2),
}

# ---- WIPERWARE (WEB WARRIOR's costume 'wiper'): he moves like the final boss - hunched, claws out, stalking, his
# head jerking like a corrupted process, a ROAR with his arms flung wide. Same lengths as WEBW's moves.
WP_HUNCH = P(torso=(20, 2, 1), head=(-8, 0, 0), hair=(-6, 0, 0), fupper=(-30, 0, 0), ffore=(-44, 0, 0), bupper=(-6, 0, 0), bfore=(-50, 0, 0),
             root=(0, 2, 2, 1.04, 0.96), **legs(22, -14, -22, 20, 4, -8))
WP_CLAWS = mix(WP_HUNCH, torso=(26, 3, 1), head=(-12, 0, 0), fupper=(-70, 0, 0), ffore=(-60, 0, 0), bupper=(-50, 0, 0), bfore=(-70, 0, 0))
WP_ROAR = P(torso=(-14, -1, -2), head=(-34, 0, 0), hair=(20, 0, 0), fupper=(-130, 0, -1), ffore=(-40, 0, 0), bupper=(-140, 0, -1), bfore=(-40, 0, 0),
            root=(0, 0, -3, 0.94, 1.08), **legs(26, -10, -26, 18, 2, -10))
WP_COIL = mix(WP_HUNCH, torso=(36, 3, 3), head=(-4, 0, 0), fupper=(10, 0, 0), ffore=(-110, 0, 0), bupper=(20, 0, 0), bfore=(-110, 0, 0), root=(0, 1, 5, 1.1, 0.86),
              **legs(34, -40, -30, 40, 8, -12))
WP_WALL = mix(W_HOLD, torso=(24, 3, 1), head=(-14, 0, 0), ffore=(-24, 0, 0), bfore=(-30, 0, 0))
WP_HEADBUTT = mix(W_RAM, torso=(54, 4, 4), head=(-36, 2, 0), hair=(-30, 0, 0), fupper=(60, 0, 0), ffore=(-20, 0, 0), bupper=(76, 0, 0), bfore=(-14, 0, 0))

def wiper_idle():
    """THE PROCESS: hunched, a slow heave of breath (his heart), claws flexing - and twice a loop his head jerks
    sideways like a crashing program and snaps back."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 24
        out.append(k(i, mix(WP_HUNCH, root=(0, 2, 2 + round(math.sin(ph) * 1.4), 1.04 + 0.02 * math.sin(ph), 0.96 - 0.02 * math.sin(ph)),
                            torso=(20 + 3 * math.sin(ph), 2, 1), head=(-8 + 2 * math.sin(ph - 0.8), 0, 0), hair=(-6 + 6 * math.sin(ph - 1.2), 0, 0),
                            ffore=(-44 + 10 * math.sin(ph * 2), 0, 0), bfore=(-50 + 10 * math.sin(ph * 2 + 1), 0, 0)), 'linear'))
    for (a, b, d) in ((64, 76, 34), (152, 164, -28)):                       # the glitch twitches
        out = [x for x in out if not a <= x[0] <= b]
        out += [k(a, WP_HUNCH, 'linear'), k(a + 2, mix(WP_HUNCH, head=(d, 0, 0), torso=(14, 2, 1)), 'snap'),
                k(a + 5, mix(WP_HUNCH, head=(-d * 0.6, 0, 0)), 'snap'), k(a + 8, mix(WP_HUNCH, head=(d * 0.4, 0, 0)), 'snap'), k(b, WP_HUNCH, 'snap')]
    return sorted(out, key=lambda x: x[0])

def wiper_run():
    """THE STALK: a hunched lurch, leaning hard into it, claws dragging back like cables."""
    return [k(t, mix(p, torso=(34, 3, 2), head=(-20, 0, 0), hair=(-20, 0, 0), fupper=(46 + (8 if i % 2 else -8), 0, 0), ffore=(-26, 0, 0),
                     bupper=(56 + (-8 if i % 2 else 8), 0, 0), bfore=(-30, 0, 0)), e) for i, (t, p, e) in enumerate(N.run_keys())]

def wiper_own():
    """WIPERWARE's own strips and moves (same lengths as WEBW's)."""
    L = lambda n: WEBW[n][0]
    wall = WEBW['wall'][1]
    return {
        '_idle': wiper_idle(), '_run': wiper_run(), '_ghost': (214, 22, 30),
        # CORE DUMP (INTERNET BLAST): claws pulled in to his chest - his heart - held while loading (10), then thrust (14)
        'neutralB': move(L('neutralB'), [k(0, WP_HUNCH), k(6, WP_COIL, 'out'), k(10, mix(WP_COIL, root=(0, 0, 4, 1.12, 0.86)), 'linear'), k(14, mix(PUSH, torso=(24, 3, 1), head=(-16, 0, 0)), 'snap'),
                                         k(24, mix(PUSH, torso=(30, 4, 2), root=(0, 5, 0, 1.06, 0.95)), 'linear'), k(L('neutralB'), WP_HUNCH, 'back')]),
        # FIREWALL: claws crossed, then flung out - the wall goes up (8)
        'downB': move(L('downB'), [k(0, WP_HUNCH), k(5, WP_COIL, 'out'), k(8, WP_WALL, 'snap'), k(L('downB'), WP_WALL)]),
        # carrying it: the same braced steps, hunched lower behind it (loops)
        'wall': move(L('wall'), [(t, mix(p, torso=(24, 3, 1), head=(-14, 0, 0), ffore=(-24, 0, 0), bfore=(-30, 0, 0)), e) for (t, p, e) in wall], loop=True),
        # FIREWALL CHARGE: screen first - arms thrown back like trailing cables, a head-down ram behind the wall, the
        # claw shove at the end
        'bash': move(L('bash'), [k(0, WP_WALL), k(4, WP_HEADBUTT, 'snap'), k(12, mix(WP_HEADBUTT, root=(0, 8, 3, 1.14, 0.88)), 'linear'), k(20, WP_HEADBUTT, 'linear'),
                                 k(28, mix(WP_HEADBUTT, root=(0, 8, 3, 1.14, 0.88)), 'linear'), k(32, mix(PALM, ffore=(-30, 0, 0)), 'snap'), k(38, mix(PALM, torso=(26, 4, 1)), 'linear'), k(L('bash'), WP_HUNCH, 'back')]),
        # FULL SYSTEM WIPE (GO VIRAL): he coils, then ROARS - arms flung wide, head back, shaking - then slams down
        'limit': move(L('limit'), [k(0, WP_HUNCH), k(14, WP_COIL, 'out'), k(30, WP_ROAR, 'snap'), k(40, mix(WP_ROAR, root=(0, 1, -3, 0.94, 1.08))), k(50, WP_ROAR),
                                   k(60, mix(WP_ROAR, root=(0, -1, -3, 0.94, 1.08))), k(70, WP_ROAR), k(80, mix(WP_ROAR, root=(0, 1, -3, 0.94, 1.08))), k(110, WP_ROAR),
                                   k(118, mix(CAST, torso=(10, 0, 0)), 'snap'), k(136, KNEEL, 'snap'), k(L('limit'), WP_HUNCH, 'back')], step=2),
        # ARE YOU SURE? (taunt): a claw raised - CLICK, CLICK (a double click) - then the ROAR
        'taunt': move(L('taunt'), [k(0, WP_HUNCH), k(8, mix(W_POINT, torso=(16, 2, 1), ffore=(-60, 0, 0)), 'out'), k(14, mix(W_CLICK, torso=(16, 2, 1)), 'snap'), k(18, mix(W_POINT, torso=(16, 2, 1), ffore=(-60, 0, 0)), 'snap'),
                                   k(22, mix(W_CLICK, torso=(16, 2, 1)), 'snap'), k(30, WP_COIL, 'out'), k(38, WP_ROAR, 'snap'), k(60, mix(WP_ROAR, head=(-40, 0, 0))), k(L('taunt'), WP_HUNCH, 'back')], step=2),
    }

def webw_own_for(s):
    """WEB WARRIOR's costumes that move their own way (show_moves.build's `own_for`): WIPERWARE."""
    return wiper_own() if s == 'wiper' else {}

# ======================================================================= BOUNCE
# Ozzbit Games' hero template (bounce_draw.py): a flat-coloured mannequin. Everything about him springs - his idle
# bobs on his knees, every special starts with a squash and lands with a stretch. Nothing in his hands: the game
# draws his platforms, trampolines and springy walls.
B_SQUASH = mix(CROUCH, torso=(10, 1, 1), fupper=(30, 0, 0), ffore=(-40, 0, 0), bupper=(30, 0, 0), bfore=(-40, 0, 0), root=(0, 0, 2, 1.18, 0.78))
B_STRETCH = mix(LIFT, root=(0, 0, -6, 0.86, 1.18), **legs(4, 2, -4, 2, 0, -6))
B_REACH = P(torso=(-6, 0, -1), head=(-14, 0, 0), fupper=(-120, 0, -1), ffore=(-10, 0, 0), bupper=(-160, 0, -1), bfore=(-10, 0, 0), root=(0, 0, -4, 0.92, 1.1), **legs(8, 6, -10, 12, 0, -6))
B_TADA = mix(ARMS_WIDE, root=(0, 0, -2, 0.98, 1.04), **legs(14, -6, -16, 12, 4, -4))

def bounce_idle():
    """BOUNCE at rest: bobbing on his knees like he's standing on springs - a squash at the bottom, a little stretch
    at the top - his arms swinging loose with it."""
    out = []
    for i in range(0, 193, 8):
        ph = i * math.pi / 24; b = (math.sin(ph) + 1) / 2
        out.append(k(i, P(root=(0, 0, round(2 - 3 * b), 1.06 - 0.09 * b, 0.92 + 0.12 * b), torso=(6 - 4 * b, 0, 0), head=(-4 + 6 * math.sin(ph - 0.7), 0, 0),
                          fupper=(-10 + 16 * b, 0, 0), ffore=(-60 + 10 * b, 0, 0), bupper=(16 - 12 * b, 0, 0), bfore=(-40 + 8 * b, 0, 0),
                          **legs(18 - 12 * b, -22 + 16 * b, -18 + 12 * b, 24 - 18 * b, 6 - 4 * b, -8 + 6 * b)), 'linear'))
    return out

def b_flip(n, start=0, rot0=0, rot1=-360):
    """A tucked somersault over `n` frames (rot0 -> rot1 degrees), as keys from `start`."""
    return [k(start + j * n // 6, P(**TUCK, torso=(20, 0, 0), head=(20, 0, 0), fupper=(40, 0, 0), ffore=(100, 0, 0), bupper=(50, 0, 0), bfore=(90, 0, 0),
                                    root=(rot0 + (rot1 - rot0) * j / 6, 0, -4, 1, 1)), 'linear') for j in range(7)]

BOUNCE = {
    # PLATFORM FLING (neutral): reaches up and pulls a platform out of the air over his head (7-11), then flings it
    # forward with both hands (the game throws it at 14)
    'neutralB': move(34, [k(0, REST), k(7, B_REACH, 'out'), k(11, mix(B_REACH, root=(0, 0, -2, 0.96, 1.06)), 'linear'), k(14, PUSH, 'snap'),
                          k(24, mix(PUSH, root=(0, 4, 0, 1.06, 0.95)), 'linear'), k(34, REST, 'back')]),
    # SPRING WALL (side): a squash, then both palms shoved out - the wall springs up in front of him (8)
    'sideB': move(30, [k(0, REST), k(5, B_SQUASH, 'out'), k(8, PALM, 'snap'), k(18, mix(PALM, torso=(22, 3, 1)), 'linear'), k(30, REST, 'back')]),
    # LEDGE HOP (up): a deep squash, then a spring straight up with both arms (6), the front arm flung out to the side as
    # the ledge pops out there (14)
    'upb': move(40, [k(0, P(**DEEP)), k(6, B_STRETCH, 'snap'), k(14, mix(B_STRETCH, fupper=(-70, 0, 0), ffore=(10, 0, 0)), 'out'), k(26, mix(B_STRETCH, fupper=(-80, 0, 0), ffore=(0, 0, 0), root=(0, 0, -2, 0.94, 1.06))), k(40, FALL)]),
    # TRAMPOLINE (down): arms up, then both thrown down hard as he stamps the pad into place (10)
    'downB': move(26, [k(0, REST), k(6, B_REACH, 'out'), k(10, SLAM, 'snap'), k(18, mix(SLAM, root=(0, 2, 2, 1.18, 0.76)), 'linear'), k(26, REST, 'back')]),
    # a rebound off a pad, a wall or a ledge: a tucked somersault
    'flip': (24, b_flip(24), 1, (), False, N.MID),                                       # (turning round his middle, like NU's nair)
    # BOUNCE HOUSE (Limit): squashes down, then he's a pinball - tucked and spinning the whole time - and a stretch and
    # a stamp at the end (146)
    'limit': (160, [k(0, REST), k(10, P(**DEEP)), *[(t + 14, p, e) for (t, p, e) in b_flip(126, 0, 0, -360 * 6)], k(146, SLAM, 'snap'), k(160, REST, 'back')], 2, (), False, N.MID),
    # TAUNT: BOING BOING BOING - three hops in place with a squash every landing, then TA-DA
    'taunt': move(64, [k(0, REST), *[kk for j in range(3) for kk in (k(j * 14 + 3, B_SQUASH, 'out'), k(j * 14 + 9, B_STRETCH, 'snap'))], k(48, B_SQUASH, 'out'), k(54, B_TADA, 'snap'), k(64, B_TADA)], step=2),
}

FIGHTERS = {
    'lumen': (lumen_draw, LUMEN, lumen_idle, 'lumen', 'lmMoves.js', 'LM_MOVES', ['default', 'dawn', 'void', 'aurora', 'eclipse', 'frost', 'nebula', 'cinder', 'phoenix'], (190, 150, 255)),
    'vanta': (vanta_draw, VANTA, vanta_idle, 'vanta', 'vtMoves.js', 'VT_MOVES', ['default', 'redline', 'glitch', 'toxic', 'cryo', 'outrun', 'regal', 'phantom', 'chrome'], (80, 240, 255)),
    'kami': (kami_draw, KAMI, kami_idle, 'kami', 'kmMoves.js', 'KM_MOVES', ['default', 'newsprint', 'gold', 'sakura', 'blueprint', 'scroll', 'washi', 'inkwash', 'kitsune'], (255, 150, 140)),
    'vitrail': (vitrail_draw, VITRAIL, vitrail_idle, 'vitrail', 'vrMoves.js', 'VR_MOVES', ['default', 'nocturne', 'ember', 'verdant', 'abyss', 'cardinal', 'ossuary', 'prism', 'wyrm'], (200, 150, 255)),
    'melodie': (melodie_draw, MELODIE, melodie_idle, 'melodie', 'mlMoves.js', 'ML_MOVES', ['default', 'true', 'bad', 'newgame', 'seraph', 'astral', 'moonlight'], (190, 160, 255)),
    # her SPEAR FORM: the same drawing with the spear (WEAPON), its own moveset, into melodie/spear/[<costume>/]
    'melodie_spear': (melodie_draw, MELODIE_SPEAR, spear_idle, 'melodie/spear', 'mlSpearMoves.js', 'ML_SPEAR_MOVES', ['default', 'true', 'bad', 'newgame', 'seraph', 'astral', 'moonlight'], (190, 160, 255)),
    # LIMIT (a test fighter) and THE CHAINSAW DEMON he turns into (limit_draw.FORM 'demon') into limit/demon/
    'limit': (limit_draw, LIMIT, limit_idle, 'limit', 'ltMoves.js', 'LT_MOVES', ['default', 'hazmat', 'oni', 'frost', 'rider', 'gold'], (255, 150, 60)),
    'limit_demon': (limit_draw, LIMIT_DEMON, demon_idle, 'limit/demon', 'ltDemonMoves.js', 'LT_DEMON_MOVES', ['default', 'hazmat', 'oni', 'frost', 'rider', 'gold'], (255, 90, 30)),
    # WEB WARRIOR (a test fighter, Mason's "Web Surfer" sheet)
    'webw': (webw_draw, WEBW, webw_idle, 'webw', 'wwMoves.js', 'WW_MOVES', ['default', 'retro', 'vapor', 'stream', 'wiper'], (180, 140, 255)),
    # BOUNCE (a test fighter, Ozzbit Games' hero template)
    'bounce': (bounce_draw, BOUNCE, bounce_idle, 'bounce', 'bnMoves.js', 'BN_MOVES', ['default'], (120, 200, 210)),
    'null': (null_draw, NULL, null_idle, 'null', 'nlMoves.js', 'NL_MOVES', ['default', 'dotmatrix', 'cartridge', 'warrior', 'crystal', 'ashen', 'slugger', 'reaper'], (180, 130, 255)),
}

RUN = N.run_keys

# ---- the padded rig: a drawing module with PADDED = True draws some layers bigger than 64x64 (NULL's katana): every
# layer is padded to the same size, every pivot moved in by the padding, and the canvases shifted back - same frames,
# nothing clipped at a part's edge.
from puppet import Part, Rig
_build_rig = N.build_rig

def padded_rig(draw, follow, order=None):
    """N.build_rig for a padded drawing: (small rig, big rig), the same 64x64 / 112x104 frames as everyone's."""
    pad = draw.KPAD; S = 64 + 2 * pad
    def grow(a):
        if a.shape[0] == S: return a
        out = np.zeros((S, S, 4), np.uint8); out[pad:pad + 64, pad:pad + 64] = a; return out
    layers = {n: grow(v) for n, v in draw.draw_parts().items()}
    base = np.zeros((S, S, 4), np.uint8)
    for n in draw.ORDER:
        if n in layers and n != 'can': m = layers[n][..., 3] > 0; base[m] = layers[n][m]
    parts = []
    for z, n in enumerate(draw.ORDER):
        if n not in layers or n == 'can': continue
        (px, py), parent = draw.RIG[n]; dr, sw = follow.get(n, (0, 0))
        parts.append(Part(n, layers[n][..., 3] > 0, (px + pad, py + pad), parent, z=z, variants=[layers[n]], drag=dr, sway=sw))
    feet = (N.FEET[0] + pad, N.FEET[1] + pad); tall = getattr(draw, 'TALL', 0)   # (TALL: extra rows on top of her strips - MELODIE's halo)
    return Rig(base, parts, (64, 64 + tall), (-pad, tall - pad), feet), Rig(base, parts, (112, 104), (24 - pad, 36 - pad), feet)

N.build_rig = lambda draw, follow, order=None: padded_rig(draw, follow, order) if getattr(draw, 'PADDED', False) else _build_rig(draw, follow, order)

if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a in FIGHTERS] or list(FIGHTERS)
    for n in names:
        draw, own, idle, folder, js, const, sets, ghost = FIGHTERS[n]
        if draw is melodie_draw: melodie_draw.WEAPON = 'spear' if n == 'melodie_spear' else 'blade'
        if draw is limit_draw: limit_draw.FORM = 'demon' if n == 'limit_demon' else 'base'
        follow = {**N.FOLLOW, 'mic': (0.25, 0.2), **({'coat': (0.6, 1.2)} if n == 'null' else {}), **({'coat': (0.25, 0.5), 'bsaw': (0.25, 0.2)} if n.startswith('limit') else {}), **({'coat': (0.6, 1.2), 'hair': (0.5, 1.4)} if n == 'webw' else {}),
                  **({'coat': (0.6, 1.2), 'mane': (0.5, 1.4), 'halo': (0.1, 0), 'wingu': (0.3, 0.6), 'wingm': (0.3, 0.8), 'wingl': (0.3, 0.6), 'wings': (0.05, 0)} if n.startswith('melodie') else {})}
        N.run_keys = {'limit': limit_run_keys, 'limit_demon': demon_run_keys, 'null': null_run_keys, 'melodie': melodie_run_keys, 'melodie_spear': melodie_run_keys}.get(n, RUN)   # (NULL and MELODIE run their own way)
        only = os.environ.get('SETS')                                         # (SETS=a,b builds just those costumes - the frame table is the same)
        build(draw, follow, own, folder, js, const, idle, [x for x in sets if not only or x in only.split(',')], ghost, own_for=limit_own_for if n.startswith('limit') else melodie_own_for if n.startswith('melodie') else null_own_for if n == 'null' else vanta_own_for if n == 'vanta' else webw_own_for if n == 'webw' else myth_own_for)
        if getattr(draw, 'TALL', 0):                                         # (her icon: the head sits TALL rows lower in her strips)
            from PIL import Image as _I
            d0 = os.path.join(os.path.dirname(__file__), '../../public/assets/fighters', folder)
            _I.open(os.path.join(d0, 'idle_sheet.png')).crop((16, draw.TALL, 52, draw.TALL + 19)).resize((72, 38), _I.NEAREST).save(os.path.join(d0, 'icon.png'))
        p = os.path.join(os.path.dirname(__file__), '../../src/fighters', js); t = open(p).read()
        open(p, 'w').write(t.replace('Generated by tools/sprites/show_moves.py', 'Generated by tools/sprites/trio_moves.py (via show_moves.py)'))
        print('built', n)
