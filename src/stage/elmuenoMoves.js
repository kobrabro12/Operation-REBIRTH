// DON ELMUENO's attacks (copied onto ElmuenoBossStage at the bottom of elmuenoBossStage.js; a name used twice throws).
// Each is `start_<name>(match, a)` + `atk_<name>(match, a, out)` returning true when done; their lasting effects live in
// `this.fx` lists moved and hit by `stepFx` and drawn by `drawFx` / `drawMarks`. THE TWO WORLDS: an effect with `w`
// ('living' / 'dead') only hurts while that world shows (`hitIf`); it's drawn faint otherwise (`wa`).
//   ACT I   farmer:   machete, hoe (corn stalks), kernels (corn spray), sickle (boomerang), xolo (his little dog alebrije)
//   ACT II  luchador: uppercut (+ elbow drop), headbutt, suplex (grab), splash, storm (marigold petal lanes); cambio
//   ACT III charro:   lasso (whip), lspin (spinning loop), catch (lasso catch & slam), guide (giant xolo), jaguar, eagle, crumble
//   ACT IV  lord:     raise (skeleton minions), fists (fire lines + slam), rocket (spirit fist), daggers, ddash, stampede
// (and each act's skeleton tricks - skulltoss / scatter, armfly / ribdrum, ribcage / serpent, obsidian / danza - in elmuenoBones.js)
import { sfx } from '../audio/sfx.js';
import { BossArena } from './bossBase.js';
import { INK, P, FLOOR, ACTS } from './elmuenoBossStage.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- tunables (frames at NORMAL - sp() shortens them)
// ACT I
const MACHETE = { near: 96, wind: 16, gap: 14, hits: [[8, [40, 5, 0.6]], [9, [60, 5.2, 0.7]], [13, [80, 6.4, 0.95]]] };
const HOE = { wind: 34, stalks: 8, every: 6, step: 34, warn: 16, up: 12, stay: 40, h: 74, hit: [10, [85, 5.6, 0.75]] };
const KERNELS = { wind: 24, volleys: 3, gap: 14, n: 7, spread: 0.9, v: 5.6, grav: 0.18, r: 6, hit: [4, [60, 3.4, 0.35]] };
const SICKLE = { wind: 20, v: 7.5, out: 34, back: 0.4, r: 16, hit: [8, [50, 5, 0.6]] };
const XOLO = { hp: 3, run: 4.2, leap: 7, life: 220, hit: [7, [60, 4.6, 0.55]] };
// ACT II
const UPPER = { near: 70, dash: 7.5, rise: 26, hang: 10, fall: 12, hit: [12, [88, 6.4, 0.9]], drop: [11, [80, 6, 0.8]], wave: { v: 6, life: 40, h: 26, hit: [7, [60, 5, 0.6]] } };
const HEADBUTT = { crouch: 26, air: 34, skid: 30, dizzy: 50, r: 22, hit: [12, [40, 6.4, 0.9]] };
const SUPLEX = { wind: 30, lunge: 18, speed: 8, reach: 40, hold: 34, arc: 30, hit: [18, [110, 6.8, 1.0]], miss: 40 };
const SPLASH = { rise: 26, hunt: 56, fall: 14, w: 74, hit: [14, [80, 6.6, 0.95]], wave: { v: 7, life: 44, h: 30, hit: [8, [62, 5.2, 0.6]] } };
const STORM = { waves: 3, warn: 44, sweep: 40, lanes: { lo: [-34, 0], mid: [-90, -52], hi: [-150, -112] }, hit: [8, [45, 5, 0.6]] };
const CAMBIO = { pose: 22, after: 12 };
// ACT III
const LASSO = { wind: 22, out: 14, hold: 10, back: 12, len: 250, n: 2, hit: [9, [35, 5.6, 0.75]] };
const LSPIN = { wind: 20, life: 150, r: 92, turn: 0.13, walk: 1.6, hb: 18, hit: [7, [60, 5, 0.55]] };
const CATCH = { aim: 34, fly: 12, reach: 260, r: 26, pull: 18, swing: 34, hit: [17, [70, 6.8, 1.0]] };
const GUIDE = { warn: 40, run: 8, passes: 2, w: 120, h: 70, hit: [13, [55, 6.4, 0.9]] };
const JAGUAR = { n: 3, warn: 30, air: 26, gap: 12, r: 26, hit: [10, [60, 6, 0.8]] };
const EAGLE = { circle: 50, dive: 18, sweep: 40, r: 24, hit: [10, [70, 6, 0.8]] };
const CRUMBLE = { wind: 24, n: [2, 3, 3], w: 60, warn: 60, gone: 300 };
// ACT IV
const RAISE = { wind: 30, n: [3, 4, 5], up: 40, life: 640, max: 6, grunt: { hp: 3, walk: 1.2, hit: [7, [55, 4.6, 0.5]] }, thrower: { hp: 2, every: 70, hit: [6, [60, 4, 0.45]] } };
const FISTS = { ignite: 30, punch: 22, n: 3, pillar: { every: 5, step: 30, n: 7, warn: 10, up: 14, w: 22, h: 90, hit: [10, [85, 6, 0.8]] }, slam: [14, [80, 6.6, 0.95]], wave: { v: 7.5, life: 46, h: 34, hit: [9, [62, 5.4, 0.6]] } };
const ROCKET = { wind: 30, v: 8.5, home: 0.06, out: 70, r: 26, hit: [13, [45, 6.6, 0.95]] };
const DAGGERS = { volleys: 3, gap: 22, n: 5, spread: 0.7, v: 8.5, stick: 50, back: 9, hit: [6, [50, 4.4, 0.5]] };
const DDASH = { n: 3, out: 12, aim: 24, dash: 9, len: 300, hit: [10, [45, 6, 0.85]] };
const STAMPEDE = { waves: 4, warn: 40, run: 9, gap: 16, lanes: { lo: [-40, 0], hi: [-130, -90] }, hit: [11, [50, 6, 0.85]] };

/** DON ELMUENO's attacks (mixed into ElmuenoBossStage). */
export class ElmuenoMoves {
  /** His act's list of attacks (pattern() adds the world flips). */
  actMoves() {
    const id = ACTS[this.act].id;
    if (id === 'milpa') return ['machete', 'skulltoss', 'hoe', 'scatter', 'kernels', 'sickle', ...(this.fx.beasts.some((b) => b.kind === 'xolo') ? [] : ['xolo']), 'skulltoss', 'scatter', 'juggle', ...(this.fo && this.fo.scare ? [] : ['scarecrow', 'scarecrow'])];
    if (id === 'fiesta') return ['uppercut', 'armfly', 'ribdrum', 'headbutt', 'suplex', 'splash', 'storm', 'armfly', 'ribdrum', 'loteria', 'loteria', 'fist', 'fist', 'salsa', 'salsa', 'juggle'];
    if (id === 'bridge') return ['lasso', 'ribcage', 'serpent', 'catch', 'guide', 'jaguar', 'eagle', ...(this.fx.holes.length ? [] : ['crumble']), 'ribcage', 'serpent', 'juggle', ...(this.fo && this.fo.traj ? [] : ['trajinera', 'trajinera'])];
    return [...(this.fx.minions.length < 3 ? ['raise'] : []), 'fists', 'obsidian', 'danza', 'daggers', 'ddash', 'stampede', 'obsidian', 'danza', 'erupt', 'erupt', 'sol', 'sol', 'gate', 'gate', 'juggle', ...(this.fx.minions.length < 4 ? ['legion', 'legion'] : [])];
  }

  // ================================================================ ACT I - THE LAST HARVEST
  /** MACHETE: he walks in close, then a three-swing combo (slash, backhand, overhead chop). */
  start_machete(match, a) { this.countUp('machete'); this.k.wp = 'machete'; a.st = 'walk'; a.i = 0; }
  /** One frame of MACHETE. */
  atk_machete(match, a, out) {
    const K = this.k, tg = this.victim(match);
    if (a.st === 'walk') { if (!tg || this.walkTo(tg.x - Math.sign(tg.x - K.x || 1) * MACHETE.near, this.speed() * 1.4) || a.t > 90) { this.faceTo(tg); a.st = 'swing'; a.t0 = a.t; } return false; }
    const f = a.t - a.t0, per = this.sp(MACHETE.wind) + MACHETE.gap, i = Math.floor(f / per), q = f % per;
    if (i >= 3) return f > 3 * per + 16;
    const poses = [['slash2', 'slash1'], ['slash1', 'slash2'], ['wind', 'chop']][i];
    if (q < this.sp(MACHETE.wind)) { this.aim(poses[0], 0.25); if (q === 1 && i === 2) { this.word('HYAH!', '#ffc23a'); sfx('whoosh', 0.5, 0.7); } return false; }
    this.aim(poses[1], 0.5);
    if (q === this.sp(MACHETE.wind)) { sfx('shing', 0.7, 0.9 + i * 0.1); this.nudge(14); const j = this.joints(); this.arc(j.chest.x, j.chest.y, 50, -1.4 * K.dir, 1.2 * K.dir, P.mari2); if (i === 2) { match.shake(5, 6); this.dirt(match, j.tip.x); } }
    if (q < this.sp(MACHETE.wind) + 6) this.toolHits(out, this.sid('mc' + i + a.id), MACHETE.hits[i]);
    return false;
  }
  /** HOE SLAM: he raises the hoe and slams it into the ground - a row of corn stalks bursts up out of the earth toward you. */
  start_hoe(match, a) { this.countUp('hoe'); this.k.wp = 'hoe'; const tg = this.victim(match); this.faceTo(tg); a.dir = this.k.dir; }
  /** One frame of HOE SLAM. */
  atk_hoe(match, a) {
    const w = this.sp(HOE.wind), K = this.k;
    if (a.t < w) { this.aim('wind', 0.15); if (a.t === 1) sfx('whoosh', 0.6, 0.6); return false; }
    this.aim('chop', 0.5);
    if (a.t === w) {
      sfx('bighit', 0.8, 0.7); match.shake(7, 10); const j = this.joints(); this.dirt(match, j.tip.x);
      for (let i = 0; i < HOE.stalks; i++) this.fx.stalks.push({ x: j.tip.x + a.dir * (20 + i * HOE.step), t: -i * HOE.every, id: this.sid('st'), w: this.act ? 'living' : null, side: i % 2 });
    }
    if (a.t > w + 30) this.k.wp = this.k.form === 'farmer' ? 'machete' : null;
    return a.t > w + 40;
  }
  /** CORN SPRAY: he raises a corn cob and blasts kernels in fans that arc down and bounce once. */
  start_kernels(match, a) { this.countUp('kernels'); this.k.wp = 'cob'; this.faceTo(this.victim(match)); }
  /** One frame of CORN SPRAY. */
  atk_kernels(match, a) {
    const w = this.sp(KERNELS.wind), per = KERNELS.gap;
    if (a.t < w) { this.aim('throw', 0.12); return false; }
    const f = a.t - w;
    if (f % per === 0 && f / per < KERNELS.volleys) {
      const j = this.joints(), tg = this.victim(match), d = this.k.dir, dist = tg ? Math.abs(tg.x - j.tip.x) : 200;
      sfx('pop', 0.7, 1.2 + f / 100); sfx('whoosh', 0.3, 1.4);
      for (let i = 0; i < KERNELS.n; i++) { const q = -0.95 + (i / (KERNELS.n - 1)) * KERNELS.spread - (f / per) * 0.12, v = KERNELS.v * (0.75 + dist / 600); this.fx.shots.push({ kind: 'kernel', x: j.tip.x, y: j.tip.y, vx: Math.cos(q) * v * d, vy: Math.sin(q) * v, g: KERNELS.grav, r: KERNELS.r, hit: KERNELS.hit, id: this.sid('kn'), bounce: 1, life: 160, w: null }); }
      this.aim('throw', 1); this.nudge(-4);
    }
    if (f > KERNELS.volleys * per + 14) { this.k.wp = 'machete'; return true; }
    return false;
  }
  /** SICKLE THROW: he hurls his sickle spinning out at ledge height; it curves back low along the ground to his hand. */
  start_sickle(match, a) { this.countUp('sickle'); this.k.wp = 'sickle'; this.faceTo(this.victim(match)); }
  /** One frame of SICKLE THROW. */
  atk_sickle(match, a) {
    const w = this.sp(SICKLE.wind);
    if (a.t < w) { this.aim('wind', 0.15); return false; }
    if (a.t === w) { const j = this.joints(); this.k.wp = null; this.aim('throw', 1); sfx('whoosh', 0.8, 1.1); this.fx.shots.push({ kind: 'sickle', x: j.h1.x, y: j.h1.y - 40, vx: SICKLE.v * this.k.dir, vy: -0.4, g: 0, r: SICKLE.r, hit: SICKLE.hit, id: this.sid('sk'), life: 400, t: 0, home: false, w: null }); }
    const s = this.fx.shots.find((q) => q.kind === 'sickle');
    if (!s) { this.k.wp = 'machete'; return true; }
    return false;
  }
  /** XOLO: he whistles - his little xoloitzcuintle alebrije (painted, glowing) bounds out, runs at you and leaps. Three hits pop it. */
  start_xolo(match, a) { this.countUp('xolo'); this.aim('raise', 0.4); sfx('ding', 0.8, 1.6); this.word('¡XOLO!', '#16d0c0'); }
  /** One frame of XOLO. */
  atk_xolo(match, a) {
    if (a.t < 26) { this.aim('raise', 0.1); return false; }
    if (a.t === 26) { const tg = this.victim(match), d = tg ? Math.sign(tg.x - this.k.x) || 1 : this.k.dir; this.fx.beasts.push({ kind: 'xolo', x: this.k.x, y: 0, vy: 0, dir: d, t: 0, hp: XOLO.hp, id: this.sid('xo'), w: this.act ? 'dead' : null, leapt: 0 }); sfx('bark', 0.8, 1); sfx('pop', 0.8, 0.9); }
    return a.t > 40;
  }

  // ================================================================ ACT II - EL LUCHADOR
  /** UPPERCUT: he dashes in low and rockets up fist-first, hangs at the top, then crashes down with an elbow - shockwaves both ways. */
  start_uppercut(match, a) { this.countUp('uppercut'); a.st = 'dash'; this.faceTo(this.victim(match)); sfx('whoosh', 0.7, 0.8); }
  /** One frame of UPPERCUT. */
  atk_uppercut(match, a, out) {
    const K = this.k, tg = this.victim(match);
    if (a.st === 'dash') {
      this.aim('crouch', 0.3); this.nudge(UPPER.dash); if (a.t % 3 === 0) this.ghost();
      if ((tg && Math.abs(tg.x - K.x) < UPPER.near) || a.t > 46 || Math.abs(K.x) >= 250) { a.st = 'rise'; a.t0 = a.t; this.word('¡ARRIBA!', '#ff3a9a'); sfx('shing', 0.8, 0.7); }
      return false;
    }
    const f = a.t - a.t0;
    if (a.st === 'rise') {
      this.aim('uppercut', 0.4); K.y = -150 * Math.sin(Math.min(1, f / UPPER.rise) * Math.PI / 2); this.nudge(1.5); if (f % 2 === 0) this.ghost();
      const j = this.joints(); out.push(this.bhit(this.sid('up') + a.id, j.h1.x - 20, j.h1.y - 24, j.h1.x + 20, K.y + 10, ...UPPER.hit));
      if (f >= UPPER.rise + UPPER.hang) { a.st = 'fall'; a.t0 = a.t; }
      return false;
    }
    if (a.st === 'fall') {
      this.aim('chop', 0.3); K.y = Math.min(0, K.y + 150 / UPPER.fall);
      const j = this.joints(); out.push(this.bhit('ed' + a.id, j.e1.x - 26, j.e1.y - 10, j.e1.x + 26, K.y + 6, ...UPPER.drop));
      if (K.y >= 0) { K.y = 0; a.st = 'land'; a.t0 = a.t; this.slamWaves(match, K.x, UPPER.wave, null); this.word('¡PUM!', '#ffc23a'); }
      return false;
    }
    this.aim('crouch', 0.2); return f > 26;
  }
  /** FLYING HEADBUTT: he crouches and launches himself head-first in an arc at where you stand, skids on landing and is dizzy for a moment (his head takes more). */
  start_headbutt(match, a) { this.countUp('headbutt'); const tg = this.victim(match); this.faceTo(tg); a.tx = clamp(tg ? tg.x : 0, -250, 250); a.x0 = this.k.x; a.st = 'crouch'; }
  /** One frame of FLYING HEADBUTT. */
  atk_headbutt(match, a, out) {
    const K = this.k;
    if (a.st === 'crouch') { this.aim('crouch', 0.2); if (a.t >= this.sp(HEADBUTT.crouch)) { a.st = 'air'; a.t0 = a.t; sfx('whoosh', 0.9, 0.7); this.word('¡CABEZAZO!', '#ff3a9a'); } return false; }
    const f = a.t - a.t0;
    if (a.st === 'air') {
      const k = Math.min(1, f / HEADBUTT.air); K.x = lerp(a.x0, a.tx, k); K.y = -Math.sin(k * Math.PI) * 110; this.aim('headbutt', 0.35);
      if (f % 2 === 0) this.ghost();
      const j = this.joints(), r = HEADBUTT.r; out.push(this.bhit('hb' + a.id, j.head.x - r, j.head.y - r, j.head.x + r, j.head.y + r, ...HEADBUTT.hit, { dirX: K.dir }));
      if (k >= 1) { K.y = 0; a.st = 'skid'; a.t0 = a.t; sfx('land', 0.8, 0.6); match.shake(6, 8); this.dirt(match, K.x); }
      return false;
    }
    if (a.st === 'skid') { this.nudge(Math.max(0, 6 - f * 0.3)); this.aim('kneel', 0.15); if (f >= HEADBUTT.skid) { a.st = 'dizzy'; a.t0 = a.t; this.dizzy = HEADBUTT.dizzy; match.popText({ x: K.x, y: -150 }, 'DIZZY!', '#ffe060'); } return false; }
    this.aim('kneel', 0.1); this.k.p.head = 0.5 + Math.sin(a.t * 0.4) * 0.2;
    if (f >= HEADBUTT.dizzy) { this.dizzy = 0; return true; }
    return false;
  }
  /** GRAB & SUPLEX: his hands flash red, he lunges with both arms out - catch someone and he lifts them, arches back and slams them down behind him. */
  start_suplex(match, a) { this.countUp('suplex'); this.faceTo(this.victim(match)); a.st = 'wind'; this.holder = this.holder || { holdsSeized: (f) => this.held === f }; }
  /** One frame of GRAB & SUPLEX. */
  atk_suplex(match, a, out) {
    const K = this.k;
    if (a.st === 'wind') { this.aim('grab', 0.12); this.grabFlash = a.t; if (a.t >= this.sp(SUPLEX.wind)) { a.st = 'lunge'; a.t0 = a.t; sfx('whoosh', 0.8, 0.9); } return false; }
    const f = a.t - a.t0;
    if (a.st === 'lunge') {
      this.aim('grab', 0.4); this.nudge(SUPLEX.speed); this.ghost();
      const j = this.joints();
      for (const v of match.fighters) {
        if (!this.fair(v)) continue;
        if (Math.abs(v.x - (j.h1.x + K.dir * 6)) < SUPLEX.reach && v.y > j.h1.y - 40 && v.y < j.h1.y + 70) { this.seize(v); a.st = 'hold'; a.t0 = a.t; sfx('grab', 0.9, 1) ; sfx('bighit', 0.4, 1.4); this.word('¡TE TENGO!', '#ff3a9a'); return false; }
      }
      if (f >= SUPLEX.lunge) { a.st = 'miss'; a.t0 = a.t; }
      return false;
    }
    if (a.st === 'miss') { this.aim('kneel', 0.12); this.dizzy = 1; return f >= SUPLEX.miss && !(this.dizzy = 0); }
    const v = this.held;
    if (a.st === 'hold') {
      this.aim('grab', 0.2); const j = this.joints();
      if (v) { v.x = j.h1.x + K.dir * 8; v.y = j.h1.y + 30; v.vx = v.vy = 0; }
      if (f >= SUPLEX.hold) { a.st = 'arc'; a.t0 = a.t; sfx('whoosh', 1, 0.6); }
      if (!v) return true;
      return false;
    }
    if (a.st === 'arc') {
      const k = Math.min(1, f / SUPLEX.arc); this.aim('suplex', 0.25);
      const ang = lerp(-0.3, Math.PI + 0.3, k), cx = K.x, cy = -60;                         // carried in an arc over his head to behind him
      if (v) { v.x = cx + Math.cos(ang) * 60 * K.dir; v.y = cy - Math.sin(ang) * 70 + 50; v.vx = v.vy = 0; }
      if (k >= 1) {
        a.st = 'land'; a.t0 = a.t; const x = v ? v.x : cx - K.dir * 60; this.release();
        out.push(this.bhit('sx' + a.id, x - 34, -70, x + 34, 4, ...SUPLEX.hit, { dirX: -K.dir }));
        sfx('bighit', 1, 0.5); match.shake(14, 18); this.dirt(match, x); this.word('¡SUPLEX!', '#ffc23a');
        this.slamWaves(match, x, UPPER.wave, null);
      }
      return false;
    }
    this.aim('stance', 0.1); return f > 30;
  }
  /** BIG SPLASH: he leaps out of sight, his shadow hunts you, then he belly-flops down - shockwaves both ways. */
  start_splash(match, a) { this.countUp('splash'); a.st = 'rise'; sfx('whoosh', 0.9, 0.6); this.word('¡VUELA!', '#ff3a9a'); }
  /** One frame of BIG SPLASH. */
  atk_splash(match, a, out) {
    const K = this.k, tg = this.victim(match);
    if (a.st === 'rise') { this.aim('air', 0.2); K.y -= 22; if (a.t >= SPLASH.rise) { a.st = 'hunt'; a.t0 = a.t; K.hidden = true; a.mx = K.x; } return false; }
    const f = a.t - a.t0;
    if (a.st === 'hunt') {
      if (tg && f < this.sp(SPLASH.hunt) - 12) a.mx = lerp(a.mx, clamp(tg.x, -240, 240), 0.08);
      this.fx.marks.push({ x: a.mx, w: SPLASH.w * 1.4, col: P.pink, k: f / this.sp(SPLASH.hunt), life: 1 });
      if (f >= this.sp(SPLASH.hunt)) { a.st = 'fall'; a.t0 = a.t; K.x = a.mx; K.y = -480; K.hidden = false; sfx('whoosh', 1, 0.5); }
      return false;
    }
    if (a.st === 'fall') {
      this.aim('splash', 0.6); K.y = Math.min(0, K.y + 480 / SPLASH.fall);
      out.push(this.bhit('sp' + a.id, K.x - SPLASH.w, K.y - 70, K.x + SPLASH.w, K.y + 10, ...SPLASH.hit, { radial: true }));
      if (K.y >= 0) { a.st = 'land'; a.t0 = a.t; sfx('bighit', 1, 0.4); match.shake(16, 20); this.slamWaves(match, K.x, SPLASH.wave, null); this.dirt(match, K.x - 30); this.dirt(match, K.x + 30); this.word('¡SPLASH!', '#ffc23a'); }
      return false;
    }
    this.aim('kneel', 0.15); return f > 34;
  }
  /** MARIGOLD STORM: he spins and a storm of marigold petals sweeps across in lanes - each wave leaves one lane clear, and each belongs to one world. */
  start_storm(match, a) { this.countUp('storm'); a.wave = -1; a.next = 0; sfx('wind', 0.7, 1); this.word('¡CEMPASÚCHIL!', '#ff9a1a'); }
  /** One frame of MARIGOLD STORM. */
  atk_storm(match, a) {
    this.aim('raise', 0.1); this.k.p.lean = Math.sin(a.t * 0.2) * 0.2;
    if (a.t >= a.next && a.wave < STORM.waves - 1) {
      a.wave++; a.next = a.t + this.sp(STORM.warn) + STORM.sweep - 10;
      const lanes = Object.keys(STORM.lanes), safe = lanes[Math.floor(Math.random() * lanes.length)], dir = a.wave % 2 ? -1 : 1, w = this.act ? (a.wave % 2 ? 'dead' : 'living') : null;
      for (const ln of lanes) if (ln !== safe) { const [y1, y2] = STORM.lanes[ln]; this.fx.bands.push({ y1, y2, dir, t: -this.sp(STORM.warn), x: dir > 0 ? FLOOR.x1 - 80 : FLOOR.x2 + 80, v: (FLOOR.x2 - FLOOR.x1 + 160) / STORM.sweep, id: this.sid('bd'), w, hit: STORM.hit, kind: 'petal' }); }
    }
    return a.wave >= STORM.waves - 1 && !this.fx.bands.length;
  }
  /** CAMBIO: he plants his feet, claps his hands over his head - and the arena flips to the other world. */
  start_cambio(match, a) { this.count++; sfx('ding', 0.7, 0.7); }
  /** One frame of CAMBIO. */
  atk_cambio(match, a) {
    this.aim(a.t < CAMBIO.pose ? 'raise' : 'stance', 0.2);
    if (a.t === CAMBIO.pose) { this.flipWorld(match); this.word('¡CAMBIO!', this.world === 'dead' ? '#16d0c0' : '#ff9a1a'); sfx('clap', 1, 1); }
    return a.t >= CAMBIO.pose + CAMBIO.after;
  }

  // ================================================================ ACT III - THE MARIGOLD BRIDGE
  /** LASSO: he whirls his lasso of marigold fire and lashes it out at you (high, then low). */
  start_lasso(match, a) { this.countUp('lasso'); a.i = 0; a.t0 = 0; this.faceTo(this.victim(match)); }
  /** One frame of LASSO. */
  atk_lasso(match, a, out) {
    const K = this.k, per = this.sp(LASSO.wind) + LASSO.out + LASSO.hold + LASSO.back, f = a.t - a.i * per;
    if (a.i >= LASSO.n) return a.t > a.i * per + 10;
    const j = this.joints();
    if (f === 1) { this.faceTo(this.victim(match)); const tg = this.victim(match); a.ang = tg ? Math.atan2((tg.y - 30) - j.h1.y, tg.x - j.h1.x) : 0; if (a.i === 1) a.ang += 0.12 * (Math.cos(a.ang) > 0 ? 1 : -1); }
    if (f < this.sp(LASSO.wind)) { this.aim('spin', 0.2); this.fx.lasso = { kind: 'twirl', x: j.h1.x, y: j.h1.y - 30, r: 22, a: a.t * 0.5 }; if (f % 8 === 0) sfx('whoosh', 0.3, 1.3); return false; }
    const g = f - this.sp(LASSO.wind);
    let len;
    if (g < LASSO.out) len = LASSO.len * (g / LASSO.out); else if (g < LASSO.out + LASSO.hold) len = LASSO.len; else len = LASSO.len * (1 - (g - LASSO.out - LASSO.hold) / LASSO.back);
    this.aim('throw', 0.4);
    if (g === 0) { sfx('whip', 0.9, 1); this.word('¡ZAS!', '#ff9a1a'); }
    const ex = j.h1.x + Math.cos(a.ang) * len, ey = j.h1.y + Math.sin(a.ang) * len;
    this.fx.lasso = { kind: 'line', x1: j.h1.x, y1: j.h1.y, x2: ex, y2: ey };
    if (g < LASSO.out + LASSO.hold) for (let i = 1; i <= 6; i++) { const q = i / 6, x = lerp(j.h1.x, ex, q), y = lerp(j.h1.y, ey, q); out.push(this.bhit('ls' + a.id + a.i + i, x - 12, y - 12, x + 12, y + 12, ...LASSO.hit, { dirX: Math.sign(Math.cos(a.ang)) || 1 })); }
    if (g >= LASSO.out + LASSO.hold + LASSO.back) { a.i++; this.fx.lasso = null; }
    return false;
  }
  /** LASSO SPIN: he spins a huge loop of fire round himself and walks at you - the burning rope sweeps the circle (jump it or get behind it). */
  start_lspin(match, a) { this.countUp('lspin'); a.ang = 0; sfx('whoosh', 0.6, 0.8); }
  /** One frame of LASSO SPIN. */
  atk_lspin(match, a, out) {
    const K = this.k, j = this.joints();
    this.aim('spin', 0.2);
    if (a.t < this.sp(LSPIN.wind)) { this.fx.lasso = { kind: 'twirl', x: j.h1.x, y: j.h1.y - 30, r: 22 + a.t, a: a.t * 0.4 }; return false; }
    const tg = this.victim(match); if (tg) this.walkTo(tg.x, LSPIN.walk); this.aim('spin', 0.3);
    a.ang += LSPIN.turn * (1 + this.energy() * 0.4);
    const cx = K.x, cy = -LSPIN.r * 0.55, R = LSPIN.r;
    this.fx.lasso = { kind: 'ring', x: cx, y: cy, r: R, a: a.ang };
    for (let k = 0; k < 3; k++) { const q = a.ang - k * 0.22, x = cx + Math.cos(q) * R, y = cy + Math.sin(q) * R * 0.55; out.push(this.bhit('lsp' + a.id + Math.floor(a.t / 20), x - LSPIN.hb, y - LSPIN.hb, x + LSPIN.hb, y + LSPIN.hb, ...LSPIN.hit, { radial: true })); }
    if (a.t % 16 === 0) sfx('whoosh', 0.4, 1.1);
    if (a.t >= this.sp(LSPIN.wind) + LSPIN.life) { this.fx.lasso = null; return true; }
    return false;
  }
  /** LASSO CATCH: he aims (a marigold line tracks you), throws the loop - catch someone and he yanks them in, swings them overhead and slams them on the bridge. */
  start_catch(match, a) { this.countUp('catch'); a.st = 'aim'; this.holder = this.holder || { holdsSeized: (f) => this.held === f }; }
  /** One frame of LASSO CATCH. */
  atk_catch(match, a, out) {
    const K = this.k, j = this.joints(), tg = this.victim(match);
    if (a.st === 'aim') {
      this.aim('spin', 0.15); this.faceTo(tg);
      if (tg) { a.tx = tg.x; a.ty = tg.y - 30; }
      this.fx.lasso = { kind: 'twirl', x: j.h1.x, y: j.h1.y - 30, r: 24, a: a.t * 0.5 };
      if (a.tx !== undefined) this.fx.marks.push({ line: true, x1: j.h1.x, y1: j.h1.y, x2: a.tx, y2: a.ty, col: P.mari, life: 1, k: a.t / this.sp(CATCH.aim) });
      if (a.t >= this.sp(CATCH.aim)) { a.st = 'fly'; a.t0 = a.t; a.x0 = j.h1.x; a.y0 = j.h1.y; const L = Math.hypot((a.tx ?? K.x) - a.x0, (a.ty ?? 0) - a.y0) || 1; a.ux = ((a.tx ?? K.x + K.dir) - a.x0) / L; a.uy = ((a.ty ?? -30) - a.y0) / L; sfx('whip', 1, 0.8); }
      return false;
    }
    const f = a.t - a.t0;
    if (a.st === 'fly') {
      this.aim('throw', 0.4); const d = Math.min(1, f / CATCH.fly) * CATCH.reach, lx = a.x0 + a.ux * d, ly = a.y0 + a.uy * d;
      this.fx.lasso = { kind: 'loop', x1: j.h1.x, y1: j.h1.y, x2: lx, y2: ly };
      for (const v of match.fighters) if (this.fair(v) && Math.abs(v.x - lx) < CATCH.r && Math.abs(v.y - 30 - ly) < CATCH.r + 14) { this.seize(v); a.st = 'pull'; a.t0 = a.t; sfx('grab', 1, 0.9); this.word('¡LAZADO!', '#ff9a1a'); return false; }
      if (f >= CATCH.fly + 8) { this.fx.lasso = null; a.st = 'miss'; a.t0 = a.t; }
      return false;
    }
    if (a.st === 'miss') { this.aim('stance', 0.1); return f > 24; }
    const v = this.held;
    if (a.st === 'pull') {
      const k = Math.min(1, f / CATCH.pull), tx = K.x + K.dir * 40;
      if (v) { v.x = lerp(v.x, tx, 0.25); v.y = lerp(v.y, -40, 0.25); v.vx = v.vy = 0; this.fx.lasso = { kind: 'loop', x1: j.h1.x, y1: j.h1.y, x2: v.x, y2: v.y - 30 }; }
      if (k >= 1) { a.st = 'swing'; a.t0 = a.t; sfx('whoosh', 1, 0.6); }
      if (!v) { this.fx.lasso = null; return true; }
      return false;
    }
    if (a.st === 'swing') {
      const k = Math.min(1, f / CATCH.swing), ang = lerp(0.2, Math.PI * 1.15, k); this.aim('spin', 0.3);
      if (v) { v.x = K.x + Math.cos(ang) * 90 * K.dir; v.y = -60 - Math.sin(ang) * 90 + 40; v.vx = v.vy = 0; this.fx.lasso = { kind: 'loop', x1: j.h1.x, y1: j.h1.y, x2: v.x, y2: v.y - 30 }; }
      if (k >= 1) {
        const x = v ? v.x : K.x - K.dir * 80; this.release(); this.fx.lasso = null;
        out.push(this.bhit('ct' + a.id, x - 36, -70, x + 36, 4, ...CATCH.hit, { dirX: -K.dir }));
        sfx('bighit', 1, 0.5); match.shake(14, 16); this.word('¡OLÉ!', '#ffc23a'); this.petalBurst(match, x, -10);
        a.st = 'end'; a.t0 = a.t;
      }
      return false;
    }
    this.aim('stance', 0.1); return f > 28;
  }
  /** SPIRIT GUIDE: his giant xolo alebrije - the dog that leads souls to Mictlan - charges the length of the bridge, then leaps back across high. */
  start_guide(match, a) { this.countUp('guide'); a.side = Math.random() < 0.5 ? -1 : 1; a.pass = 0; a.st = 'warn'; this.aim('raise', 0.3); sfx('howl', 0.9, 0.8); this.word('¡GUÍAME!', '#16d0c0'); }
  /** One frame of SPIRIT GUIDE. */
  atk_guide(match, a) {
    this.aim('raise', 0.1);
    if (a.st === 'warn') {
      this.fx.marks.push({ lane: true, y1: a.pass === 0 ? -GUIDE.h : -GUIDE.h - 100, y2: a.pass === 0 ? 0 : -100, col: P.teal, life: 1, k: a.t / this.sp(GUIDE.warn), w: this.act ? 'dead' : null });
      if (a.t >= this.sp(GUIDE.warn)) {
        a.st = 'run'; const dir = -a.side;
        this.fx.beasts.push({ kind: 'guide', x: a.side * 380, y: a.pass === 0 ? 0 : -100, dir, t: 0, id: this.sid('gd'), w: this.act ? 'dead' : null, leap: a.pass === 1 });
        sfx('roar', 0.6, 1.3);
      }
      return false;
    }
    if (!this.fx.beasts.some((b) => b.kind === 'guide')) { a.pass++; if (a.pass >= GUIDE.passes) return true; a.st = 'warn'; a.t = 0; a.side = -a.side; }
    return false;
  }
  /** JAGUAR: a spotted jaguar alebrije pounces at you out of the dark - three leaps, each on a warning ring. */
  start_jaguar(match, a) { this.countUp('jaguar'); a.i = 0; a.next = 1; this.aim('raise', 0.3); sfx('roar', 0.7, 1.5); }
  /** One frame of JAGUAR. */
  atk_jaguar(match, a) {
    this.aim('raise', 0.1);
    if (a.t === a.next && a.i < JAGUAR.n) {
      const tg = this.victim(match), tx = clamp(tg ? tg.x : 0, -250, 250), from = clamp(tx + (Math.random() < 0.5 ? -1 : 1) * 170, -300, 300);
      this.fx.beasts.push({ kind: 'jaguar', x: from, y: 0, x0: from, tx, t: -this.sp(JAGUAR.warn), id: this.sid('jg'), w: this.act ? 'dead' : null, dir: Math.sign(tx - from) || 1 });
      a.i++; a.next = a.t + this.sp(JAGUAR.warn) + JAGUAR.air + JAGUAR.gap;
    }
    return a.i >= JAGUAR.n && !this.fx.beasts.some((b) => b.kind === 'jaguar');
  }
  /** EAGLE: a golden eagle alebrije circles high, dives on a mark, then sweeps the length of the arena at ledge height. */
  start_eagle(match, a) { this.countUp('eagle'); this.fx.beasts.push({ kind: 'eagle', x: 0, y: -260, t: 0, st: 'circle', id: this.sid('eg'), w: this.act ? 'living' : null, dir: 1 }); sfx('screech', 0.8, 1); this.word('¡ÁGUILA!', '#ffc23a'); }
  /** One frame of EAGLE. */
  atk_eagle(match, a) { this.aim('raise', 0.1); return a.t > 20 && !this.fx.beasts.some((b) => b.kind === 'eagle'); }
  /** CRUMBLE: he stamps his heel - stretches of the bridge under you crack, shake, and fall away into the abyss for a while. */
  start_crumble(match, a) { this.countUp('crumble'); }
  /** One frame of CRUMBLE. */
  atk_crumble(match, a) {
    if (a.t < this.sp(CRUMBLE.wind)) { this.aim('wind', 0.15); return false; }
    if (a.t === this.sp(CRUMBLE.wind)) {
      this.aim('chop', 1); sfx('bighit', 0.9, 0.6); match.shake(10, 16); this.word('¡SE CAE!', '#ff3a2a');
      const T = this.boss ? Math.min(2, this.boss.cfg.tier) : 0, n = CRUMBLE.n[T], live = match.fighters.filter((f) => f.alive), used = [];
      for (let i = 0; i < n; i++) {
        let x = live.length ? live[i % live.length].x + (i >= live.length ? (Math.random() - 0.5) * 240 : 0) : (Math.random() - 0.5) * 400;
        x = clamp(Math.round(x / 20) * 20, FLOOR.x1 + 40, FLOOR.x2 - 40 - CRUMBLE.w);
        if (Math.abs(x - this.k.x) < 50) x += this.k.x > 0 ? -90 : 90;                       // never under his own feet
        if (used.some((u) => Math.abs(u - x) < CRUMBLE.w + 20)) continue; used.push(x);
        this.fx.holes.push({ x1: x, x2: x + CRUMBLE.w, warn: this.sp(CRUMBLE.warn), gone: 0 });
      }
    }
    return a.t > this.sp(CRUMBLE.wind) + 20;
  }
  /** The bridge's holes: cracking (warn), then gone for `CRUMBLE.gone` frames (the floor split round them), then back. */
  stepHoles(match) {
    let changed = false;
    for (const h of this.fx.holes) {
      if (h.warn > 0) { h.warn--; if (h.warn === 0) { h.gone = CRUMBLE.gone; changed = true; sfx('glass', 0.7, 0.7); match.shake(4, 6); this.petalBurst(match, (h.x1 + h.x2) / 2, 4); } else if (h.warn % 10 === 0) sfx('clang', 0.25, 0.6); }
      else if (h.gone > 0) { h.gone--; if (h.gone === 0) { h.done = true; changed = true; sfx('ding', 0.5, 1.5); } }
    }
    if (this.fx.holes.some((h) => h.done)) this.fx.holes = this.fx.holes.filter((h) => !h.done);
    if (changed && ACTS[this.act].id === 'bridge') this.layout(match);
  }

  // ================================================================ ACT IV - LORD OF MICTLAN
  /** RAISE THE DEAD: he lifts his arms and graves of neon light open in the ground - skeletons claw up out of them to fight for him (smash them). */
  start_raise(match, a) {
    this.countUp('raise'); sfx('rumble', 0.9, 0.6); this.word('¡LEVÁNTENSE!', '#ff3ab8');
    const T = this.boss ? Math.min(2, this.boss.cfg.tier) : 0, n = Math.min(RAISE.n[T], RAISE.max - this.fx.minions.length);
    a.spots = Array.from({ length: n }, (_, i) => ({ x: clamp(-220 + (i + 0.5) * (440 / n) + (Math.random() - 0.5) * 40, -250, 250), kind: i % 2 ? 'thrower' : 'grunt' }));
  }
  /** One frame of RAISE THE DEAD. */
  atk_raise(match, a) {
    this.aim('raise', 0.12);
    if (a.t < this.sp(RAISE.wind)) { for (const s of a.spots) this.fx.marks.push({ x: s.x, w: 44, col: P.neonP, k: a.t / this.sp(RAISE.wind), life: 1 }); return false; }
    if (a.t === this.sp(RAISE.wind)) {
      for (const s of a.spots) { const M = s.kind === 'grunt' ? RAISE.grunt : RAISE.thrower; this.fx.minions.push({ kind: s.kind, x: s.x, y: 0, dir: 1, hp: M.hp, t: -RAISE.up, st: 'rise', id: this.sid('mn'), life: RAISE.life, cd: 40 + Math.random() * 40, swing: 0 }); this.petalBurst(match, s.x, -4, true); }
      sfx('bighit', 0.6, 0.7); match.shake(6, 10);
    }
    return a.t > this.sp(RAISE.wind) + 30;
  }
  /** SUPERCHARGED FISTS: his fists ignite into huge neon flames; three punches into the ground each send a line of fire pillars racing at you (each line in the world showing), then a double-fist slam. */
  start_fists(match, a) { this.countUp('fists'); this.fx.fists = { k: 0 }; sfx('roar', 0.7, 1.2); this.word('¡PUÑOS DE FUEGO!', '#ff3ab8'); a.i = 0; }
  /** One frame of SUPERCHARGED FISTS. */
  atk_fists(match, a, out) {
    const F = this.fx.fists, K = this.k; if (F) F.k = Math.min(1.4, F.k + 0.05);
    const ig = this.sp(FISTS.ignite), per = this.sp(FISTS.punch);
    if (a.t < ig) { this.aim('roar', 0.1); return false; }
    const f = a.t - ig, i = Math.floor(f / per), q = f % per;
    if (i < FISTS.n) {
      if (q === 0) this.faceTo(this.victim(match));
      this.aim(q < per / 2 ? 'wind' : 'pound', 0.3);
      if (q === Math.floor(per / 2)) {
        const x = K.x + K.dir * 30; sfx('bighit', 0.9, 0.7); match.shake(8, 10);
        this.fx.pillars.push({ x, dir: K.dir, n: 0, next: 0, id: this.sid('pl'), w: this.world, alt: i });
        if (i === 1) { this.flipWorld(match); this.word('¡CAMBIO!', this.world === 'dead' ? '#3af0ff' : '#ff3ab8'); }
      }
      return false;
    }
    const g = f - FISTS.n * per;
    if (g < 26) { this.aim('pound', 0.2); K.y = -Math.sin(Math.min(1, g / 26) * Math.PI / 2) * 50; return false; }
    if (g === 26) { K.y = 0; this.aim('chop', 1); sfx('bighit', 1, 0.4); match.shake(16, 20); out.push(this.bhit('fs' + a.id, K.x - 60, -60, K.x + 60, 6, ...FISTS.slam, { radial: true })); this.slamWaves(match, K.x, FISTS.wave, null); this.word('¡BOOM!', '#ffc23a'); }
    if (g > 50) { this.fx.fists = null; return true; }
    return false;
  }
  /** ROCKET PUNCH: his spirit fist tears loose and rockets at you, curving after you a little, then flies home. */
  start_rocket(match, a) { this.countUp('rocket'); this.fx.fists = { k: 0.6 }; this.faceTo(this.victim(match)); }
  /** One frame of ROCKET PUNCH. */
  atk_rocket(match, a) {
    if (a.t < this.sp(ROCKET.wind)) { this.aim('wind', 0.15); if (this.fx.fists) this.fx.fists.k = Math.min(1.3, this.fx.fists.k + 0.03); return false; }
    if (a.t === this.sp(ROCKET.wind)) { const j = this.joints(); this.aim('punch', 1); this.fx.fists = null; sfx('laser', 0.9, 0.6); sfx('whoosh', 1, 0.5); this.word('¡COHETE!', '#ff3ab8'); this.fx.shots.push({ kind: 'rocket', x: j.h1.x, y: j.h1.y, vx: ROCKET.v * this.k.dir, vy: 0, g: 0, r: ROCKET.r, hit: ROCKET.hit, id: this.sid('rk'), life: 400, t: 0, w: null }); }
    if (!this.fx.shots.some((s) => s.kind === 'rocket')) return a.t > this.sp(ROCKET.wind) + 4;
    this.aim('punch', 0.1); return false;
  }
  /** DAGGER STORM: he throws fans of flaming spirit daggers - each volley in the world showing, then he flips the world - they stick, then all fly back to his hands. */
  start_daggers(match, a) { this.countUp('daggers'); a.i = 0; a.next = 14; this.word('¡DAGAS!', '#3af0ff'); }
  /** One frame of DAGGER STORM. */
  atk_daggers(match, a) {
    const K = this.k;
    if (a.i < DAGGERS.volleys) {
      this.aim(a.t % DAGGERS.gap < DAGGERS.gap / 2 ? 'cross' : 'xopen', 0.3);
      if (a.t === a.next) {
        const tg = this.victim(match); this.faceTo(tg); const j = this.joints(), base = tg ? Math.atan2((tg.y - 30) - j.chest.y, tg.x - j.chest.x) : 0;
        for (let i = 0; i < DAGGERS.n; i++) { const q = base + (i - (DAGGERS.n - 1) / 2) * DAGGERS.spread / (DAGGERS.n - 1) * 2 * 0.5; this.fx.shots.push({ kind: 'dagger', x: j.chest.x, y: j.chest.y, vx: Math.cos(q) * DAGGERS.v, vy: Math.sin(q) * DAGGERS.v, g: 0, r: 9, hit: DAGGERS.hit, id: this.sid('dg'), life: 900, t: 0, st: 'fly', w: this.world, col: i % 2 ? P.neonC : P.neonP }); }
        sfx('shing', 0.8, 1.2 + a.i * 0.1); a.i++; a.next = a.t + this.sp(DAGGERS.gap);
        if (a.i === 2) this.flipWorld(match);
      }
      return false;
    }
    if (a.i === DAGGERS.volleys) { if (a.t >= a.next + DAGGERS.stick) { a.i++; for (const s of this.fx.shots) if (s.kind === 'dagger') { s.st = 'back'; s.id = this.sid('dgb'); } sfx('whoosh', 1, 0.8); this.word('¡VUELVAN!', '#ff3ab8'); this.aim('raise', 1); } return false; }
    this.aim('raise', 0.1);
    return !this.fx.shots.some((s) => s.kind === 'dagger');
  }
  /** DAGGER DASH: he vanishes in neon, reappears off to a side, a cross-shaped aim line locks on you - then he dashes straight through it with both daggers. Three times. */
  start_ddash(match, a) { this.countUp('ddash'); a.i = 0; a.st = 'out'; a.t0 = 0; }
  /** One frame of DAGGER DASH. */
  atk_ddash(match, a, out) {
    const K = this.k, f = a.t - a.t0;
    if (a.i >= DDASH.n) { K.hidden = false; K.alpha = 1; return f > 20; }
    if (a.st === 'out') {
      K.alpha = Math.max(0, 1 - f / DDASH.out); this.aim('cross', 0.2);
      if (f >= DDASH.out) {
        const tg = this.victim(match), tx = tg ? tg.x : 0, ty = tg ? Math.min(0, tg.y) : 0, side = Math.random() < 0.5 ? -1 : 1, high = a.i === 1;
        a.x0 = clamp(tx + side * 200, -280, 280); a.y0 = high ? -150 : 0; const L = Math.hypot(tx - a.x0, ty - a.y0) || 1; a.ux = (tx - a.x0) / L; a.uy = (ty - a.y0) / L;
        K.x = a.x0; K.y = a.y0; K.dir = Math.sign(a.ux) || 1; a.st = 'aim'; a.t0 = a.t; sfx('glitch', 0.6, 1.3);
      }
      return false;
    }
    if (a.st === 'aim') {
      K.alpha = Math.min(1, f / 8); this.aim('cross', 0.3);
      this.fx.marks.push({ line: true, x1: a.x0, y1: a.y0 - 40, x2: a.x0 + a.ux * DDASH.len, y2: a.y0 - 40 + a.uy * DDASH.len, col: a.i % 2 ? P.neonC : P.neonP, life: 1, k: f / this.sp(DDASH.aim), w2: 14 });
      if (f >= this.sp(DDASH.aim)) { a.st = 'dash'; a.t0 = a.t; sfx('shing', 1, 0.7); this.word('¡X!', '#ffffff'); }
      return false;
    }
    if (a.st === 'dash') {
      const k = Math.min(1, f / DDASH.dash); K.x = clamp(a.x0 + a.ux * DDASH.len * k, -290, 290); K.y = Math.min(0, a.y0 + a.uy * DDASH.len * k); this.aim('xopen', 0.5); this.ghost(a.i % 2 ? P.neonC : P.neonP);
      const j = this.joints(); out.push(this.bhit('dd' + a.id + a.i, j.chest.x - 28, j.chest.y - 40, j.chest.x + 28, j.chest.y + 50, ...DDASH.hit, { dirX: Math.sign(a.ux) || 1 }));
      if (k >= 1) { this.arc(j.chest.x, j.chest.y, 60, -2.2, 0.6, P.neonP); this.arc(j.chest.x, j.chest.y, 60, 2.2, -0.6, P.neonC); a.i++; a.st = 'out'; a.t0 = a.t; if (a.i >= DDASH.n) { K.y = 0; K.x = clamp(K.x, -240, 240); } }
      return false;
    }
    return true;
  }
  /** ALEBRIJE STAMPEDE: neon alebrijes stampede across the arena in lanes (low / high) - each wave leaves one lane clear and belongs to one world; he flips the world as they come. */
  start_stampede(match, a) { this.countUp('stampede'); a.wave = -1; a.next = 0; sfx('rumble', 1, 0.7); this.word('¡ESTAMPIDA!', '#b8ff3a'); }
  /** One frame of ALEBRIJE STAMPEDE. */
  atk_stampede(match, a) {
    this.aim('raise', 0.1); this.k.p.head = -0.4;
    if (a.t >= a.next && a.wave < STAMPEDE.waves - 1) {
      a.wave++; a.next = a.t + this.sp(STAMPEDE.warn) + STAMPEDE.gap + 20;
      const lanes = Object.keys(STAMPEDE.lanes), safe = lanes[Math.floor(Math.random() * 2)], dir = Math.random() < 0.5 ? -1 : 1, w = a.wave % 2 ? 'dead' : 'living';
      if (a.wave === 2) this.flipWorld(match);
      for (const ln of lanes) if (ln !== safe) { const [y1, y2] = STAMPEDE.lanes[ln]; this.fx.bands.push({ y1, y2, dir, t: -this.sp(STAMPEDE.warn), x: dir > 0 ? FLOOR.x1 - 100 : FLOOR.x2 + 100, v: STAMPEDE.run, id: this.sid('stp'), w, hit: STAMPEDE.hit, kind: 'beasts', breed: (a.wave + (ln === 'hi' ? 1 : 0)) % 3 }); }
    }
    return a.wave >= STAMPEDE.waves - 1 && !this.fx.bands.length;
  }

  // ================================================================ shared bits
  /** Whether a fighter can be grabbed. */
  fair(f) { return f.alive && f.state !== 'respawn' && f.state !== 'seized' && f.state !== 'dying' && !(f.invincible > 0) && !(f.isIntangible && f.isIntangible()); }
  /** Grabs a fighter: they're held (`seized`) wherever he puts them until `release`. */
  seize(f) { this.held = f; f.setState('seized'); f.seizedBy = this.holder; f.vx = f.vy = 0; f.hitstun = 0; }
  /** Lets go of whoever he's holding. */
  release() { const f = this.held; this.held = null; if (f && f.seizedBy === this.holder) { f.seizedBy = null; if (f.state === 'seized') f.setState('air'); } }
  /** Two shockwaves running away from x along the floor. */
  slamWaves(match, x, W, w) { for (const d of [-1, 1]) this.fx.waves.push({ x, dir: d, v: W.v, life: W.life, h: W.h, hit: W.hit, id: this.sid('wv'), w, col: this.k.form === 'lord' ? P.neonP : P.mari }); }
  /** A puff of dirt (or petals / neon) where something hits the ground. */
  dirt(match, x) { const id = ACTS[this.act].id, cols = id === 'milpa' ? [0x9a6a42, 0x6a4028, 0x3e8a32] : id === 'mictlan' ? [P.neonP, P.neonC, 0x2a1a3a] : [P.mari, P.mari2, 0x8a86a0]; for (let i = 0; i < 16; i++) match.particles.push({ x: x + (Math.random() - 0.5) * 30, y: -4, vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 5, life: 26, color: cols[i % 3], size: 3, grav: 0.3 }); }
  /** A burst of marigold petals (or neon sparks). */
  petalBurst(match, x, y, neon = false) { for (let i = 0; i < 22; i++) { const q = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4; match.particles.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s - 2, life: 30, color: neon ? [P.neonP, P.neonC, P.neonL][i % 3] : [P.mari, P.mari2, 0xffffff][i % 3], size: 3, grav: 0.12, drag: 0.96 }); } }

  /** Moves every lasting effect one frame and pushes the hits of the ones that are real in this world. */
  stepFx(match, out) {
    const F = this.fx, K = this.k, j = this.joints();
    if (this.dizzy > 0) this.dizzy--;
    F.marks = F.marks.filter((m) => --m.life >= 0);
    for (const s of F.shots) {
      s.t = (s.t || 0) + 1;
      if (s.kind === 'sickle') {                                                              // out at ledge height, curving back low to his hand
        if (s.t > SICKLE.out) { const tx = j.h1.x, ty = Math.min(-20, s.t > SICKLE.out + 20 ? j.h1.y : -24); s.vx += (tx - s.x) * 0.012 - s.vx * 0.04; s.vy += (ty - s.y) * 0.012 - s.vy * 0.04; if (s.t > SICKLE.out + 20 && Math.hypot(tx - s.x, ty - s.y) < 22) s.dead = true; }
      } else if (s.kind === 'rocket') {
        if (s.t < ROCKET.out) { const tg = this.victim(match); if (tg) { const a2 = Math.atan2(tg.y - 30 - s.y, tg.x - s.x), sp = Math.hypot(s.vx, s.vy), cur = Math.atan2(s.vy, s.vx); let d = a2 - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; const na = cur + clamp(d, -ROCKET.home, ROCKET.home); s.vx = Math.cos(na) * sp; s.vy = Math.sin(na) * sp; } }
        else { if (s.t === ROCKET.out) s.id = this.sid('rkb'); const dx = j.h1.x - s.x, dy = j.h1.y - s.y, L = Math.hypot(dx, dy) || 1; s.vx = dx / L * ROCKET.v * 1.2; s.vy = dy / L * ROCKET.v * 1.2; if (L < 20) s.dead = true; }
      } else if (s.kind === 'dagger') {
        if (s.st === 'fly') { if (s.y >= -4 || Math.abs(s.x) > 300 || s.y < -380) { s.st = 'stuck'; s.vx = s.vy = 0; s.y = Math.min(s.y, -4); sfx('clang', 0.25, 1.6); } }
        else if (s.st === 'back') { const tx = j.chest.x, ty = j.chest.y, dx = tx - s.x, dy = ty - s.y, L = Math.hypot(dx, dy) || 1; s.vx = dx / L * DAGGERS.back; s.vy = dy / L * DAGGERS.back; if (L < 14) s.dead = true; }
      } else if (s.kind === 'bone') { /* (a skeleton's thrown bone: just gravity) */ }
      s.vy += s.g || 0; s.x += s.vx; s.y += s.vy; s.life--;
      if (s.bounce && s.y >= -s.r && s.vy > 0) { s.y = -s.r; s.vy *= -0.5; s.vx *= 0.8; s.bounce--; }
      else if (!s.bounce && (s.kind === 'kernel' || s.kind === 'bone') && s.y >= -2) s.dead = true;
      if (s.life <= 0 || Math.abs(s.x) > 520 || s.y > 200) s.dead = true;
      if (s.kind === 'dagger' && s.st === 'stuck') continue;
      if (!s.dead) this.hitIf(out, s.w, this.bhit(s.id, s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r, ...s.hit, { dirX: Math.sign(s.vx) || 1 }));
    }
    F.shots = F.shots.filter((s) => !s.dead);
    for (const w of F.waves) { w.x += w.v * w.dir; w.life--; this.hitIf(out, w.w, this.bhit(w.id, w.x - 14, -w.h, w.x + 14, 2, ...w.hit, { dirX: w.dir })); }
    F.waves = F.waves.filter((w) => w.life > 0 && Math.abs(w.x) < 330);
    for (const s of F.stalks) {                                                               // corn stalks: a rumble, then they burst up
      s.t++;
      if (s.t === HOE.warn) { sfx('pop', 0.4, 0.8 + s.side * 0.2); for (let i = 0; i < 5; i++) match.particles.push({ x: s.x, y: -2, vx: (Math.random() - 0.5) * 3, vy: -2 - Math.random() * 3, life: 18, color: 0x6a4028, size: 3, grav: 0.3 }); }
      if (s.t >= HOE.warn && s.t < HOE.warn + HOE.up) this.hitIf(out, s.w, this.bhit(s.id, s.x - 11, -HOE.h, s.x + 11, 2, ...HOE.hit));
    }
    F.stalks = F.stalks.filter((s) => s.t < HOE.warn + HOE.up + HOE.stay && Math.abs(s.x) < FLOOR.x2 + 10);
    for (const P2 of F.pillars) {                                                             // fire pillars racing along the floor
      P2.next--;
      if (P2.next <= 0 && P2.n < FISTS.pillar.n) { P2.next = FISTS.pillar.every; const x = P2.x + P2.dir * (P2.n + 1) * FISTS.pillar.step; if (Math.abs(x) < FLOOR.x2) (P2.cols = P2.cols || []).push({ x, t: -FISTS.pillar.warn, id: this.sid('plc') }); P2.n++; }
      for (const c of P2.cols || []) { c.t++; if (c.t === 0) sfx('geyser', 0.4, 1.3); if (c.t >= 0 && c.t < FISTS.pillar.up) this.hitIf(out, P2.w, this.bhit(c.id, c.x - FISTS.pillar.w / 2, -FISTS.pillar.h, c.x + FISTS.pillar.w / 2, 2, ...FISTS.pillar.hit)); }
      P2.cols = (P2.cols || []).filter((c) => c.t < FISTS.pillar.up + 10);
    }
    F.pillars = F.pillars.filter((p) => p.n < FISTS.pillar.n || (p.cols && p.cols.length));
    for (const b of F.bands) {                                                                // lanes of petals / stampeding alebrijes
      b.t++; if (b.t === 0) sfx(b.kind === 'beasts' ? 'rumble' : 'wind', 0.6, b.kind === 'beasts' ? 1 : 1.3);
      if (b.t < 0) continue;
      b.x += b.v * b.dir; const w0 = b.kind === 'beasts' ? 70 : 90;
      this.hitIf(out, b.w, this.bhit(b.id, b.x - w0, b.y1, b.x + w0, b.y2, ...b.hit, { dirX: b.dir }));
    }
    F.bands = F.bands.filter((b) => b.t < 0 || (b.dir > 0 ? b.x < FLOOR.x2 + 140 : b.x > FLOOR.x1 - 140));
    for (const b of F.beasts) this.stepBeast(match, b, out);
    F.beasts = F.beasts.filter((b) => !b.dead);
    for (const m of F.minions) this.stepMinion(match, m, out);
    F.minions = F.minions.filter((m) => !m.dead);
    if (this.held && (!this.held.alive || this.held.state !== 'seized')) this.release();
    if (this.boss && !this.boss.atk) { if (!['farmer'].includes(K.form)) F.lasso = null; if (K.form === 'farmer' && K.wp !== 'machete' && !this.rest) K.wp = 'machete'; }
  }
  /** One alebrije for one frame: the XOLO (runs and leaps, hittable), the giant GUIDE xolo, the JAGUAR (pounces), the EAGLE (circles, dives, sweeps). */
  stepBeast(match, b, out) {
    b.t++;
    if (b.kind === 'xolo') {
      const tg = this.nearest(match, b.x);
      if (tg && b.y >= 0 && Math.abs(tg.x - b.x) < 90 && !b.leapt) { b.vy = -XOLO.leap; b.leapt = 40; sfx('bark', 0.6, 1.2); }
      if (b.leapt > 0) b.leapt--;
      if (tg && b.y >= 0 && b.leapt <= 0 && b.t % 30 === 0) b.dir = Math.sign(tg.x - b.x) || b.dir;
      b.x = clamp(b.x + b.dir * XOLO.run, -270, 270); b.vy += 0.45; b.y = Math.min(0, b.y + b.vy); if (b.y >= 0) b.vy = 0;
      this.hitIf(out, b.w, this.bhit(b.id + Math.floor(b.t / 40), b.x - 18, b.y - 30, b.x + 18, b.y, ...XOLO.hit, { dirX: b.dir }));
      if (b.t > XOLO.life) { b.dead = true; this.petalBurst(match, b.x, b.y - 14); }
      return;
    }
    if (b.kind === 'guide') {
      b.x += b.dir * GUIDE.run * (1 + this.energy() * 0.3);
      if (b.leap) b.y = -100 - Math.sin(clamp((b.x * -b.dir + 380) / 760, 0, 1) * Math.PI) * 60;
      if (b.t % 6 === 0) sfx('land', 0.3, 0.8);
      this.hitIf(out, b.w, this.bhit(b.id, b.x - GUIDE.w / 2, b.y - GUIDE.h, b.x + GUIDE.w / 2, b.y + 4, ...GUIDE.hit, { dirX: b.dir }));
      if (Math.abs(b.x) > 420 && b.t > 20) b.dead = true;
      return;
    }
    if (b.kind === 'jaguar') {
      if (b.t < 0) return;                                                                      // (its warning ring shows first)
      if (b.t === 0) sfx('roar', 0.6, 1.6);
      const k = Math.min(1, b.t / JAGUAR.air); b.x = lerp(b.x0, b.tx, k); b.y = -Math.sin(k * Math.PI) * 90;
      this.hitIf(out, b.w, this.bhit(b.id, b.x - JAGUAR.r, b.y - JAGUAR.r * 1.5, b.x + JAGUAR.r, b.y + 4, ...JAGUAR.hit, { dirX: b.dir }));
      if (k >= 1) { b.dead = true; this.petalBurst(match, b.x, -10); sfx('land', 0.6, 1.2); }
      return;
    }
    if (b.kind === 'eagle') {
      const tg = this.nearest(match, b.x);
      if (b.st === 'circle') { b.x = Math.sin(b.t * 0.06) * 160; b.y = -240 + Math.cos(b.t * 0.12) * 20; if (tg) { b.mx = tg.x; } if (b.t >= EAGLE.circle) { b.st = 'dive'; b.t = 0; b.x0 = b.x; b.y0 = b.y; b.tx = b.mx ?? 0; sfx('screech', 0.9, 1.2); } return; }
      if (b.st === 'dive') { const k = Math.min(1, b.t / EAGLE.dive); b.x = lerp(b.x0, b.tx, k); b.y = lerp(b.y0, -20, k * k); b.dir = Math.sign(b.tx - b.x0) || 1; this.hitIf(out, b.w, this.bhit(b.id, b.x - EAGLE.r, b.y - EAGLE.r, b.x + EAGLE.r, b.y + EAGLE.r, ...EAGLE.hit, { radial: true })); if (k >= 1) { b.st = 'sweep'; b.t = 0; b.dir = b.x > 0 ? -1 : 1; b.id = this.sid('egs'); sfx('whoosh', 0.8, 1.1); } return; }
      b.x += b.dir * 12; b.y = lerp(b.y, -112, 0.2);
      this.hitIf(out, b.w, this.bhit(b.id, b.x - EAGLE.r * 1.5, b.y - EAGLE.r, b.x + EAGLE.r * 1.5, b.y + EAGLE.r, ...EAGLE.hit, { dirX: b.dir }));
      if (Math.abs(b.x) > 400) b.dead = true;
    }
  }
  /** One skeleton minion for one frame: claws up out of its grave, then GRUNTS shamble at you and swing; THROWERS keep back and lob bones. */
  stepMinion(match, m, out) {
    m.t++; m.life--;
    if (m.life <= 0 || m.hp <= 0) { if (!m.dead) { m.dead = true; this.petalBurst(match, m.x, -24, true); sfx('glass', 0.4, 1.6); } return; }
    if (m.t < 0) return;                                                                        // still clawing its way up
    if (this.stepLegion(match, m, out)) return;                                                  // (LA LEGIÓN's kinds: elmuenoLegion.js)
    const tg = this.nearest(match, m.x); if (!tg) return;
    m.dir = Math.sign(tg.x - m.x) || m.dir;
    if (m.kind === 'grunt') {
      const dx = tg.x - m.x;
      if (m.swing > 0) { m.swing--; if (m.swing === 8) this.hitIf(out, null, this.bhit(m.id + Math.floor(m.t / 30), m.x + m.dir * 6, -54, m.x + m.dir * 40, -4, ...RAISE.grunt.hit, { dirX: m.dir })); return; }
      if (Math.abs(dx) > 32) m.x = clamp(m.x + m.dir * RAISE.grunt.walk * (1 + this.energy() * 0.4), -265, 265);
      else if (--m.cd <= 0) { m.swing = 20; m.cd = 50; sfx('whoosh', 0.3, 1.5); }
      return;
    }
    if (--m.cd <= 0) { m.cd = RAISE.thrower.every; const dx = tg.x - m.x; this.fx.shots.push({ kind: 'bone', x: m.x, y: -46, vx: clamp(dx / 40, -6, 6), vy: -7, g: 0.35, r: 7, hit: RAISE.thrower.hit, id: this.sid('bn'), life: 120, w: null, spin: 0 }); sfx('whoosh', 0.25, 1.7); m.swing = 12; }
    if (m.swing > 0) m.swing--;
  }
  /** Players' hits: they smash his minions and his little xolo (three hits each, two for throwers), then the usual hit on him. */
  strikeTargets(match, hbs) {
    for (const hb of hbs) {
      if (!hb.owner) continue;
      for (const m of this.fx.minions) {
        if (m.dead || m.t < 0 || (m.seen && m.seen.has(hb.id))) continue;
        const [bx1, by1, bx2, by2] = this.minionBox(m);
        if (hb.x1 < bx2 && hb.x2 > bx1 && hb.y1 < by2 && hb.y2 > by1) { (m.seen = m.seen || new Set()).add(hb.id); m.hp--; m.x = clamp(m.x + Math.sign(m.x - hb.owner.x || 1) * 10, -265, 265); sfx('hit', 0.5, 1.4); match.puff(m.x, -30, P.bone, 5); if (m.hp <= 0) match.popText({ x: m.x, y: -70 }, 'SMASH!', '#ff3ab8'); }
      }
      for (const b of this.fx.beasts) {
        if (b.kind !== 'xolo' || b.dead || !this.real(b.w) || (b.seen && b.seen.has(hb.id))) continue;
        if (hb.x1 < b.x + 18 && hb.x2 > b.x - 18 && hb.y1 < b.y && hb.y2 > b.y - 32) { (b.seen = b.seen || new Set()).add(hb.id); b.hp--; sfx('hit', 0.5, 1.6); match.puff(b.x, b.y - 16, P.teal, 5); if (b.hp <= 0) { b.dead = true; this.petalBurst(match, b.x, b.y - 14); match.popText({ x: b.x, y: b.y - 50 }, 'POOF!', '#16d0c0'); } }
      }
    }
    this.strikeBones(match, hbs); this.strikeFolk(match, hbs);
    BossArena.prototype.strikeTargets.call(this, match, hbs);
  }
  /** Clears his effects in flight (a cutscene, a change of act); whoever he holds is let go. */
  clearFx() {
    this.release(); this.clearErupt(); this.clearSol(); this.clearFolk(); this.clearFist(); this.clearGate(); this.clearSalsa(); this.clearJuggle();
    const F = this.fx; F.shots = []; F.waves = []; F.stalks = []; F.beasts = []; F.bands = []; F.pillars = []; F.marks = []; F.lasso = null; F.fists = null;
    Object.assign(this.k, { hidden: false, alpha: 1, y: 0, sink: 0 }); this.dizzy = 0;
    this.clearBones();
  }

  // ================================================================ drawing his effects
  /** The warnings on the ground and in the air: shadows / rings (`x`, `w`), aim lines (`line`), lane bands (`lane`), the bridge's cracks. */
  drawMarks(g, t) {
    for (const m of this.fx.marks) {
      const a = (0.25 + 0.5 * (m.k || 0)) * (t % 6 < 3 ? 1 : 0.6) * this.wa(m.w);
      if (m.line) { const n = Math.ceil(Math.hypot(m.x2 - m.x1, m.y2 - m.y1) / 10); for (let i = 0; i < n; i++) if ((i + Math.floor(t / 2)) % 2) { g.fillStyle(m.col, a); g.fillCircle(lerp(m.x1, m.x2, i / n), lerp(m.y1, m.y2, i / n), (m.w2 ? 3 : 2) + (m.k || 0) * 2); } continue; }
      if (m.lane) { g.fillStyle(m.col, a * 0.35); g.fillRect(FLOOR.x1 - 60, m.y1, FLOOR.x2 - FLOOR.x1 + 120, m.y2 - m.y1); continue; }
      const w = m.w * (0.5 + 0.5 * (m.k || 0)); g.fillStyle(m.col, a); g.fillEllipse(m.x, 0, w, 10); g.lineStyle(2, m.col, a); g.strokeEllipse(m.x, 0, w * 1.3, 14); g.lineStyle(0);
    }
    for (const b of this.fx.beasts) if (b.kind === 'jaguar' && b.t < 0) { const k = 1 + b.t / this.sp(JAGUAR.warn); g.lineStyle(2, P.teal, (0.3 + 0.6 * k) * this.wa(b.w)); g.strokeCircle(b.tx, -20, 40 * (1.4 - k * 0.6)); g.lineStyle(0); }
    for (const b of this.fx.bands) if (b.t < 0) {                                              // dashed lane warnings, in the lane's world colour
      const col = b.w === 'dead' ? P.teal : b.w === 'living' ? P.mari : P.pink, a = (0.25 + 0.4 * (1 + b.t / 40)) * (t % 6 < 3 ? 1 : 0.6) * this.wa(b.w);
      for (let x = FLOOR.x1 - 40; x < FLOOR.x2 + 40; x += 22) { g.fillStyle(col, a); g.fillRect(x, b.y1, 12, 3); g.fillRect(x, b.y2 - 3, 12, 3); }
      g.fillStyle(col, a * 0.18); g.fillRect(FLOOR.x1 - 40, b.y1, FLOOR.x2 - FLOOR.x1 + 80, b.y2 - b.y1);
      const ax = b.dir > 0 ? FLOOR.x1 - 30 : FLOOR.x2 + 30, ay = (b.y1 + b.y2) / 2; g.fillStyle(col, a * 1.5); g.fillTriangle(ax + b.dir * 14, ay, ax - b.dir * 4, ay - 9, ax - b.dir * 4, ay + 9);
    }
    for (const s of this.fx.stalks) if (s.t > 0 && s.t < HOE.warn) { g.fillStyle(0x3e2a1a, 0.6); g.fillEllipse(s.x + (Math.random() - 0.5) * 2, -1, 22, 5); }
    for (const P2 of this.fx.pillars) for (const c of P2.cols || []) if (c.t < 0) { g.fillStyle(P2.w === 'dead' ? P.neonC : 0xff6a1a, 0.5 * this.wa(P2.w)); g.fillEllipse(c.x, -1, 26, 6); }
    for (const h of this.fx.holes) if (h.warn > 0) { g.fillStyle(0xff3a2a, 0.3 + 0.3 * (t % 8 < 4 ? 1 : 0)); g.fillRect(h.x1, -3, h.x2 - h.x1, 4); }
  }
  /** Every lasting effect, faint when it belongs to the other world. */
  drawFx(g, gl, t) {
    const F = this.fx;
    for (const a of F.arcs) { const k = a.life / 12; g.lineStyle(10 * k, a.col, 0.45 * k); g.beginPath(); g.arc(a.x, a.y, a.r, Math.min(a.a0, a.a1), Math.max(a.a0, a.a1)); g.strokePath(); g.lineStyle(3 * k, 0xffffff, 0.9 * k); g.beginPath(); g.arc(a.x, a.y, a.r, Math.min(a.a0, a.a1), Math.max(a.a0, a.a1)); g.strokePath(); g.lineStyle(0); }
    for (const s of F.stalks) {
      if (s.t < HOE.warn) continue;
      const a = this.wa(s.w), k = Math.min(1, (s.t - HOE.warn) / 5), h = HOE.h * k, fade = s.t > HOE.warn + HOE.up + HOE.stay - 12 ? (HOE.warn + HOE.up + HOE.stay - s.t) / 12 : 1;
      g.lineStyle(7, INK, a * fade); g.lineBetween(s.x, 0, s.x + 2, -h); g.lineStyle(4, 0x4aa83a, a * fade); g.lineBetween(s.x, 0, s.x + 2, -h); g.lineStyle(0);
      for (let i = 0; i < 3; i++) { const y = -h * (0.25 + i * 0.25), sd = i % 2 ? 1 : -1; this.poly(g, [{ x: s.x, y }, { x: s.x + sd * 20, y: y - 16 }, { x: s.x + sd * 5, y: y - 3 }], 0x5ab84a, a * fade, 1); }
      if (k >= 1) { g.fillStyle(INK, a * fade); g.fillEllipse(s.x + 7, -h * 0.6, 10, 22); g.fillStyle(P.yellow, a * fade); g.fillEllipse(s.x + 7, -h * 0.6, 7, 19); }
    }
    for (const w of F.waves) { const a = this.wa(w.w) * Math.min(1, w.life / 12); this.poly(g, [{ x: w.x - 16 * w.dir, y: 0 }, { x: w.x + 8 * w.dir, y: -w.h }, { x: w.x + 16 * w.dir, y: 0 }], w.col, a, 2); gl.fillStyle(w.col, 0.25 * a); gl.fillEllipse(w.x, -w.h / 2, 40, w.h); }
    for (const P2 of F.pillars) for (const c of P2.cols || []) if (c.t >= 0) { const a = this.wa(P2.w), col = P2.w === 'dead' ? P.neonC : 0xff6a1a, h = FISTS.pillar.h * Math.min(1, c.t / 4) * (c.t > FISTS.pillar.up ? 1 - (c.t - FISTS.pillar.up) / 10 : 1); g.fillStyle(col, 0.8 * a); g.fillRect(c.x - FISTS.pillar.w / 2, -h, FISTS.pillar.w, h); this.flame(g, c.x, 0, FISTS.pillar.w * 0.6, h + 14, t + c.x, col); gl.fillStyle(col, 0.3 * a); gl.fillRect(c.x - FISTS.pillar.w, -h - 10, FISTS.pillar.w * 2, h + 10); }
    for (const b of F.bands) {
      if (b.t < 0) continue;
      const a = this.wa(b.w), cx = b.x, w0 = b.kind === 'beasts' ? 70 : 90;
      if (b.kind === 'petal') {
        for (let i = 0; i < 22; i++) { const x = cx - w0 + ((i * 37 + t * 7) % (w0 * 2)), y = lerp(b.y1, b.y2, ((i * 53) % 100) / 100) + Math.sin(t * 0.3 + i) * 4; g.fillStyle(b.w === 'dead' ? [P.teal, 0xc8fff4][i % 2] : [P.mari, P.mari2][i % 2], 0.9 * a); g.fillEllipse(x, y, 9, 5); }
        gl.fillStyle(b.w === 'dead' ? P.teal : P.mari, 0.15 * a); gl.fillRect(cx - w0, b.y1, w0 * 2, b.y2 - b.y1);
      } else for (let i = 0; i < 2; i++) this.drawAlebrije(g, gl, ['jaguar', 'xolo', 'deer'][(b.breed + i) % 3], cx - b.dir * i * 70, b.y2, b.dir, t, a, 1.1, b.w);
    }
    for (const b of F.beasts) {
      const a = this.wa(b.w);
      if (b.kind === 'xolo') this.drawAlebrije(g, gl, 'xolo', b.x, b.y, b.dir, t, a, 0.8, b.w);
      else if (b.kind === 'guide') this.drawAlebrije(g, gl, 'xolo', b.x, b.y, b.dir, t, a, 2.6, b.w);
      else if (b.kind === 'jaguar' && b.t >= 0) this.drawAlebrije(g, gl, 'jaguar', b.x, b.y, b.dir, t, a, 1.2, b.w);
      else if (b.kind === 'eagle') this.drawEagle(g, gl, b, t, a);
    }
    for (const m of F.minions) this.drawMinion(g, gl, m, t);
    for (const s of F.shots) {
      const a = this.wa(s.w);
      if (s.kind === 'kernel') { g.fillStyle(INK, a); g.fillEllipse(s.x, s.y, 9, 11); g.fillStyle(P.yellow, a); g.fillEllipse(s.x, s.y, 6, 8); }
      else if (s.kind === 'sickle') { const ang = s.t * 0.5; g.lineStyle(6, INK, a); g.beginPath(); g.arc(s.x, s.y, 13, ang, ang + 4); g.strokePath(); g.lineStyle(3, 0xd8dce8, a); g.beginPath(); g.arc(s.x, s.y, 13, ang, ang + 4); g.strokePath(); g.lineStyle(0); this.limb(g, { x: s.x + Math.cos(ang) * 13, y: s.y + Math.sin(ang) * 13 }, { x: s.x + Math.cos(ang) * 22, y: s.y + Math.sin(ang) * 22 }, 3, 0x5a2a1a, a); }
      else if (s.kind === 'bone') { const ang = s.t * 0.4, ex = Math.cos(ang) * 10, ey = Math.sin(ang) * 10; this.limb(g, { x: s.x - ex, y: s.y - ey }, { x: s.x + ex, y: s.y + ey }, 3, P.bone, a); }
      else if (s.kind === 'rocket') { const ang = Math.atan2(s.vy, s.vx); for (let i = 0; i < 5; i++) this.flame(g, s.x - Math.cos(ang) * (16 + i * 6), s.y - Math.sin(ang) * (16 + i * 6) + 4, 6 - i, 14 - i * 2, t + i * 3, i % 2 ? P.neonC : P.neonP); this.dot(g, s.x, s.y, 16, P.obs, a); g.fillStyle(P.neonP, 1); for (let i = -1; i <= 1; i++) g.fillRect(s.x - 12, s.y + i * 6 - 1, 24, 2); gl.fillStyle(P.neonP, 0.4); gl.fillCircle(s.x, s.y, 30); }
      else if (s.kind === 'dagger') {
        const ang = s.st === 'stuck' ? Math.atan2(s.vy0 ?? 1, s.vx0 ?? 0) : Math.atan2(s.vy, s.vx); if (s.st !== 'stuck') { s.vx0 = s.vx; s.vy0 = s.vy; }
        const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy, ny = ux, col = s.col;
        g.fillStyle(col, 0.95 * a); g.fillTriangle(s.x - ux * 6 + nx * 5, s.y - uy * 6 + ny * 5, s.x - ux * 6 - nx * 5, s.y - uy * 6 - ny * 5, s.x + ux * 16, s.y + uy * 16);
        g.fillStyle(0xffffff, a); g.fillTriangle(s.x - ux * 4 + nx * 2, s.y - uy * 4 + ny * 2, s.x - ux * 4 - nx * 2, s.y - uy * 4 - ny * 2, s.x + ux * 10, s.y + uy * 10);
        this.limb(g, { x: s.x - ux * 16, y: s.y - uy * 16 }, { x: s.x - ux * 6, y: s.y - uy * 6 }, 3, P.bone, a);
        gl.fillStyle(col, 0.3 * a); gl.fillCircle(s.x, s.y, 14);
      }
    }
    const L = F.lasso;                                                                         // the lasso of marigold fire
    if (L) {
      const rope = (pts) => { g.lineStyle(5, INK, 1); g.strokePoints(pts); g.lineStyle(3, P.mari, 1); g.strokePoints(pts); g.lineStyle(1, P.mari2, 1); g.strokePoints(pts); g.lineStyle(0); gl.lineStyle(9, P.mari, 0.3); gl.strokePoints(pts); gl.lineStyle(0); };
      if (L.kind === 'twirl' || L.kind === 'ring') { const pts = []; for (let i = 0; i <= 24; i++) { const q = i / 24 * Math.PI * 2; pts.push({ x: L.x + Math.cos(q) * L.r, y: L.y + Math.sin(q) * L.r * (L.kind === 'ring' ? 0.55 : 0.35) }); } rope(pts); const hx = L.x + Math.cos(L.a) * L.r, hy = L.y + Math.sin(L.a) * L.r * (L.kind === 'ring' ? 0.55 : 0.35); this.flame(g, hx, hy + 4, 5, 14, t, P.mari); gl.fillStyle(P.mari, 0.4); gl.fillCircle(hx, hy, 14); }
      else { const pts = []; for (let i = 0; i <= 12; i++) { const q = i / 12; pts.push({ x: lerp(L.x1, L.x2, q), y: lerp(L.y1, L.y2, q) + Math.sin(q * Math.PI) * 8 * Math.sin(t * 0.6) }); } rope(pts); if (L.kind === 'loop') { const lp = []; for (let i = 0; i <= 16; i++) { const q = i / 16 * Math.PI * 2; lp.push({ x: L.x2 + Math.cos(q) * 16, y: L.y2 + Math.sin(q) * 12 }); } rope(lp); } this.flame(g, L.x2, L.y2 + 4, 4, 12, t, P.mari); }
    }
    if (this.held && this.k.form === 'luchador') { const j = this.joints(); gl.fillStyle(P.pink, 0.3); gl.fillCircle(j.h1.x, j.h1.y, 22); }
    if (this.grabFlash && this.boss && this.boss.atk && this.boss.atk.name === 'suplex' && this.boss.atk.st === 'wind' && t % 6 < 3) { const j = this.joints(); gl.fillStyle(0xff2a2a, 0.6); gl.fillCircle(j.h1.x, j.h1.y, 12); gl.fillCircle(j.h2.x, j.h2.y, 12); }
    if (this.dizzy > 0) { const j = this.joints(); for (let i = 0; i < 3; i++) { const q = t * 0.15 + i * 2.1; this.drawStar(g, j.head.x + Math.cos(q) * 18, j.head.y - 20 + Math.sin(q) * 5, 4, P.yellow); } }
  }
  /** A five-point star. */
  drawStar(g, x, y, r, col) { const pts = []; for (let i = 0; i < 10; i++) { const q = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push({ x: x + Math.cos(q) * rr, y: y + Math.sin(q) * rr }); } this.poly(g, pts, col, 1, 1); }
  /**
   * An alebrije - a folk-art spirit animal in wild colours and patterns (a xolo dog, a spotted jaguar, a deer), standing
   * on (x, y), facing dir, scaled by s, glowing; `w` its world (teal glow for the dead, warm for the living).
   */
  drawAlebrije(g, gl, kind, x, y, dir, t, a, s, w) {
    const run = Math.sin(t * 0.5 + x * 0.05), d = dir, glowC = w === 'dead' ? P.teal : P.mari;
    const body = { xolo: 0x2a3a8a, jaguar: 0xff9a1a, deer: 0xff3a9a }[kind], belly = { xolo: P.pink, jaguar: P.yellow, deer: P.teal }[kind];
    gl.fillStyle(glowC, 0.25 * a); gl.fillEllipse(x, y - 22 * s, 80 * s, 50 * s);
    const leg = (lx, ph) => { const k = Math.sin(t * 0.5 + ph) * 8 * s; this.limb(g, { x: x + lx * d * s, y: y - 18 * s }, { x: x + lx * d * s + k * d, y }, 4 * s, body, a); };
    leg(-16, 0); leg(14, Math.PI);
    this.poly(g, [{ x: x - 26 * d * s, y: y - 30 * s + run }, { x: x + 20 * d * s, y: y - 34 * s }, { x: x + 26 * d * s, y: y - 18 * s }, { x: x - 22 * d * s, y: y - 14 * s }], body, a);   // body
    g.fillStyle(belly, a); g.fillEllipse(x, y - 18 * s, 30 * s, 6 * s);
    for (let i = 0; i < 4; i++) { g.fillStyle([P.yellow, P.teal, P.pink, P.green][(i + (kind === 'jaguar' ? 1 : 0)) % 4], a); g.fillCircle(x + (-16 + i * 10) * d * s, y - 26 * s + (i % 2) * 4, 3 * s); g.fillStyle(INK, a); g.fillCircle(x + (-16 + i * 10) * d * s, y - 26 * s + (i % 2) * 4, 1.2 * s); }   // painted spots
    leg(-10, Math.PI * 0.5); leg(20, Math.PI * 1.5);
    const hx = x + 30 * d * s, hy = y - 40 * s + run * 0.5;                                    // head
    if (kind === 'deer') { for (const sd of [-1, 1]) { g.lineStyle(3, INK, a); g.lineBetween(hx, hy - 8 * s, hx + sd * 8 * s, hy - 24 * s); g.lineStyle(2, P.yellow, a); g.lineBetween(hx, hy - 8 * s, hx + sd * 8 * s, hy - 24 * s); g.lineStyle(0); } }
    this.poly(g, [{ x: hx - 10 * d * s, y: hy - 8 * s }, { x: hx + 14 * d * s, y: hy - 2 * s }, { x: hx + 12 * d * s, y: hy + 6 * s }, { x: hx - 8 * d * s, y: hy + 8 * s }], body, a);
    if (kind !== 'deer') { this.poly(g, [{ x: hx - 6 * d * s, y: hy - 6 * s }, { x: hx - 2 * d * s, y: hy - 22 * s }, { x: hx + 2 * d * s, y: hy - 6 * s }], body, a, 1.5); this.poly(g, [{ x: hx + 2 * d * s, y: hy - 6 * s }, { x: hx + 7 * d * s, y: hy - 20 * s }, { x: hx + 10 * d * s, y: hy - 4 * s }], body, a, 1.5); }
    g.fillStyle(0xffffff, a); g.fillCircle(hx + 4 * d * s, hy - 1 * s, 3 * s); g.fillStyle(INK, a); g.fillCircle(hx + 5 * d * s, hy - 1 * s, 1.5 * s);
    g.lineStyle(2, belly, a); g.lineBetween(hx - 8 * d * s, hy + 2 * s, hx + 8 * d * s, hy + 4 * s); g.lineStyle(0);
    const tx = x - 26 * d * s, ty = y - 30 * s; g.lineStyle(4 * s, INK, a); g.lineBetween(tx, ty, tx - 14 * d * s, ty - 12 * s + run * 2); g.lineStyle(2 * s, belly, a); g.lineBetween(tx, ty, tx - 14 * d * s, ty - 12 * s + run * 2); g.lineStyle(0);
  }
  /** The EAGLE alebrije: golden, wings spread and beating, painted feathers. */
  drawEagle(g, gl, b, t, a) {
    const x = b.x, y = b.y, d = b.dir, flap = Math.sin(t * 0.4) * (b.st === 'dive' ? 0.2 : 1);
    gl.fillStyle(P.mari, 0.25 * a); gl.fillEllipse(x, y, 110, 50);
    for (const sd of [-1, 1]) this.poly(g, [{ x, y }, { x: x + sd * 46, y: y - 20 - flap * 18 }, { x: x + sd * 56, y: y - 6 - flap * 10 }, { x: x + sd * 40, y: y + 6 }, { x: x + sd * 16, y: y + 6 }], P.gold, a);
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { g.fillStyle([P.red, P.teal, P.pink][i], a); g.fillRect(x + sd * (24 + i * 9), y - 6 - flap * 8, 5, 3); }
    this.poly(g, [{ x: x - 10 * d, y: y - 8 }, { x: x + 14 * d, y: y - 6 }, { x: x + 16 * d, y: y + 8 }, { x: x - 14 * d, y: y + 10 }], 0x8a4a1a, a);
    this.dot(g, x + 18 * d, y - 8, 7, 0xf6eedb, a); this.poly(g, [{ x: x + 23 * d, y: y - 10 }, { x: x + 32 * d, y: y - 6 }, { x: x + 23 * d, y: y - 3 }], P.yellow, a, 1.5);
    g.fillStyle(INK, a); g.fillCircle(x + 20 * d, y - 9, 1.6);
  }
  /** A skeleton minion of Mictlan: a black skeleton with a neon glow (a bandana on the grunts, a bag of bones on the throwers), clawing up out of the ground first. */
  drawMinion(g, gl, m, t) {
    if (this.drawLegion(g, gl, m, t)) return;
    const sink = m.t < 0 ? (-m.t / RAISE.up) * 60 : 0, x = m.x, y = sink, d = m.dir, sw = m.swing > 0 ? (m.kind === 'grunt' ? (m.swing > 8 ? -1 : 1) : 1) : 0, walk = Math.sin(t * 0.25 + x) * 5;
    const neon = m.kind === 'grunt' ? P.neonL : P.neonC;
    gl.fillStyle(neon, 0.2); gl.fillCircle(x, y - 32, 26);
    const hip = { x, y: y - 24 }, ch = { x: x + d * 3, y: y - 46 }, head = { x: x + d * 4, y: y - 58 };
    this.limb(g, hip, { x: x - 6 + walk, y }, 3, P.obs); this.limb(g, hip, { x: x + 6 - walk, y }, 3, P.obs);
    this.limb(g, hip, ch, 4, P.obs); for (let i = 0; i < 3; i++) this.limb(g, { x: ch.x - 6, y: ch.y + 4 + i * 5 }, { x: ch.x + 6, y: ch.y + 4 + i * 5 }, 2, P.obs);
    const hand = sw ? { x: ch.x + d * 24, y: ch.y + (sw < 0 ? -16 : 6) } : { x: ch.x + d * 10, y: ch.y + 16 };
    this.limb(g, ch, hand, 3, P.obs); this.limb(g, ch, { x: ch.x - d * 8, y: ch.y + 16 }, 3, P.obs);
    if (m.kind === 'grunt') { this.limb(g, hand, { x: hand.x + d * 14, y: hand.y - 10 }, 3, P.bone); }
    g.fillStyle(neon, 1); g.fillRect(ch.x - 1, ch.y, 2, 22);
    this.dot(g, head.x, head.y, 8, P.obs); g.fillStyle(neon, 1); g.fillCircle(head.x + d * 3, head.y - 1, 2); g.fillCircle(head.x - d * 1, head.y - 1, 1.5);
    if (m.kind === 'grunt') { g.fillStyle(P.red, 1); g.fillRect(head.x - 8, head.y - 7, 16, 3); }
    if (m.t < 0) { g.fillStyle(0x1a0a20, 1); g.fillEllipse(x, 0, 50, 10); g.lineStyle(2, P.neonP, 0.8); g.strokeEllipse(x, 0, 50, 10); g.lineStyle(0); }
  }
}
