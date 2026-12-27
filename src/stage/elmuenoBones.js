// DON ELMUENO's skeleton tricks - attacks only a skeleton could do (copied onto ElmuenoBossStage at the bottom of
// elmuenoBossStage.js; a name used twice throws). Their state lives in `this.bx`, moved and hit by `stepBones`, drawn
// by `drawBones` (and `drawDancers`, behind him), hit by players through `strikeBones`; `clearBones` resets it.
//   ACT I   skulltoss  CABEZA LOCA         - he pulls his own skull off and throws it; it bounces after you chomping, then flies home
//           scatter    SE DESARMA          - he clatters apart into a pile of bones, they skitter along the ground at you
//                                            (jump them), and he rebuilds himself under you in an uppercut
//   ACT II  armfly     BRAZOS VOLADORES    - his forearms fly off and grab you, drag you back, and he piledrives you (CALACA DRIVER)
//           ribdrum    TAMBOR DE COSTILLAS - he plays his ribs like a marimba: every note sends a wave low (jump) or high (stay
//                                            down) along the ground, and the last chord is a ring round him
//   ACT III ribcage    JAULA DE COSTILLAS  - giant ribs burst out of the bridge round you and close like a cage - get out first
//           serpent    SERPIENTE DE HUESO  - a serpent of vertebrae slithers out of the bridge, hunts you and leaps at you
//   ACT IV  obsidian   VIENTO DE OBSIDIANA - a wall of skulls rises; then the obsidian wind of Mictlan blows across everything -
//                                            only the wall's shadow is safe
//           danza      DANZA MACABRA       - he splits into a ring of dancing skeletons round you; only the one with a burning
//                                            heart is him (hit him and the dance breaks); then they lunge in one by one
import { sfx } from '../audio/sfx.js';
import { INK, P, FLOOR } from './elmuenoBossStage.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------- tunables (frames at NORMAL - sp() shortens them)
// CABEZA LOCA: the pull, the throw, the bounces (v = how fast it rolls, bounce = how high), how long it hunts, how many hits knock it home (then he's dizzy)
const SKULL = { wind: 30, v: 4.4, bounce: 7.4, grav: 0.4, life: 170, r: 16, hp: 2, dizzy: 70, hit: [9, [55, 5.2, 0.6]] };
// SE DESARMA: rattle, lie in a pile, the crawl at you (bones hurt low - jump them), the rebuild under you (the uppercut)
const SCATTER = { shake: 26, lie: 26, crawl: 72, rise: 20, after: 24, hit: [5, [70, 4, 0.4]], up: [15, [88, 6.6, 0.95]] };
// BRAZOS VOLADORES: wind-up, the arms' flight (speed, frames, reach), the drag back, the leap and the drop
const ARMS = { wind: 26, v: 8.5, fly: 36, reach: 26, drag: 7, jump: 28, top: 120, drop: 12, miss: 40, hit: [16, [80, 6.6, 0.95]], wave: { v: 7, life: 40, h: 26, hit: [7, [60, 5, 0.6]] } };
// TAMBOR DE COSTILLAS: notes, the gap between them, the waves (lo: jump it, hi: stay on the ground), the last chord's ring
const DRUM = { wind: 22, beats: 6, gap: 22, v: 5.4, life: 84, w: 18, lo: [-30, 0], hi: [-108, -64], fin: { grow: 6, max: 150, band: 16, hit: [12, [70, 6.4, 0.9]] }, hit: [7, [50, 4.8, 0.55]] };
// JAULA DE COSTILLAS: the stomp, the rib tips poking up (get out!), the close, how long it stands, its size
const CAGE = { wind: 24, warn: 44, close: 14, hold: 34, r: 78, h: 118, n: 5, hit: [15, [88, 6.6, 0.95]], burst: [6, [70, 4.2, 0.4]] };
// SERPIENTE DE HUESO: summon, segments (spacing in path frames), slither speed, leaps, the leap's power
const SNAKE = { wind: 30, n: 15, gap: 5, v: 5.2, leaps: 2, leapV: 9.5, grav: 0.34, near: 80, hit: [11, [60, 5.8, 0.8]] };
// VIENTO DE OBSIDIANA: summon, the wall rising, the warning, the wind (a tick every `tick`), the wall's size and its shadow
const OBS = { wind: 26, wall: 26, warn: 64, blow: 120, tick: 14, w: 34, h: 128, shadow: 78, hit: [4, [18, 3.6, 0.3]] };
// DANZA MACABRA: the split, dancers by difficulty (him included), ring size, spin, the dance, each lunge, the stagger if you find him
const DANZA = { split: 34, n: [4, 5, 6], ring: 130, spin: 0.03, dance: 96, lunge: 16, gap: 14, stag: 70, hit: [10, [50, 5.8, 0.8]] };

/** DON ELMUENO's skeleton tricks (mixed into ElmuenoBossStage). */
export class ElmuenoBones {
  /** Puts his body back together and empties the tricks' state (a cutscene, a new act, a clear). */
  clearBones() {
    if (this.bx && this.bx.arms.some((a) => a.prey)) this.release();
    this.bx = { skull: null, heldSkull: false, bones: [], arms: [], waves: [], ring: null, cage: null, snake: null, wall: null, wind: null, dance: null };
    Object.assign(this.k, { noHead: false, noArms: false, noHeart: false, jaw: 0 });
  }

  // ================================================================ ACT I
  /** CABEZA LOCA: he grips his skull with both hands, twists it off his neck - CLACK - and bowls it at you. */
  start_skulltoss(match, a) { this.countUp('skulltoss'); this.faceTo(this.victim(match)); a.st = 'pull'; }
  /** One frame of CABEZA LOCA (him headless, groping about, while it's out; dizzy if you knocked it home). */
  atk_skulltoss(match, a, out) {
    const K = this.k, X = this.bx, W = this.sp(SKULL.wind);
    if (a.st === 'pull') {
      this.aim('raise', 0.18); K.p.f1 = 3.4; K.p.f2 = 3.3;
      if (a.t === Math.round(W / 2)) { K.noHead = true; X.heldSkull = true; sfx('clack', 0.9, 0.8); sfx('clack', 0.7, 1.1); this.word('¡CABEZA LOCA!', '#ffc23a'); }
      if (a.t >= W) {
        const j = this.joints(), tg = this.victim(match); this.faceTo(tg); this.aim('throw', 1);
        X.heldSkull = false; X.skull = { x: j.h1.x, y: j.h1.y - 10, vx: K.dir * SKULL.v * 1.3, vy: -5.5, t: 0, rot: 0, hp: SKULL.hp, st: 'out', id: this.sid('sk'), jaw: 0, dir: K.dir };
        sfx('whoosh', 0.8, 1.1); a.st = 'wait'; a.t0 = a.t;
      }
      return false;
    }
    const S = X.skull;
    if (a.st === 'wait') {                                                                    // headless: arms out, feeling about
      const q = Math.sin(a.t * 0.15); this.aim('xopen', 0.1); K.p.u1 = 1.4 + q * 0.4; K.p.u2 = 1.2 - q * 0.4; K.p.lean = 0.1 + q * 0.05;
      if (!S || S.st === 'home') { K.noHead = false; return true; }
      if (S.st === 'knocked' && S.home) { a.st = 'dizzy'; a.t0 = a.t; this.dizzy = SKULL.dizzy; K.noHead = false; X.skull = null; this.word('¡AY, MI CABEZA!', '#ffe060'); }
      return a.t - a.t0 > 320 && !(K.noHead = false) && !(X.skull = null);
    }
    this.aim('kneel', 0.12); K.p.head = 0.6 + Math.sin(a.t * 0.4) * 0.3;
    return this.dizzy <= 0;
  }
  /** SE DESARMA: he rattles, falls apart into a pile of bones, the bones skitter along the ground at you, and he rebuilds himself under you. */
  start_scatter(match, a) { this.countUp('scatter'); a.st = 'shake'; a.tg = this.victim(match); }
  /** One frame of SE DESARMA. */
  atk_scatter(match, a, out) {
    const K = this.k, X = this.bx, f = a.t - (a.t0 || 0);
    if (a.st === 'shake') {
      this.aim(a.t % 6 < 3 ? 'xopen' : 'idle', 0.4); K.x += (a.t % 4 < 2 ? 2 : -2); K.jaw = a.t % 6 < 3 ? 1 : 0;
      if (a.t % 4 === 0) sfx('clack', 0.5, 0.8 + Math.random() * 0.6);
      if (a.t === 2) this.word('¡CLAC CLAC CLAC!', '#f4ecd8');
      if (a.t >= this.sp(SCATTER.shake)) {
        const j = this.joints(), kinds = ['skull', 'ribs', 'pelvis', 'long', 'long', 'long', 'long', 'short', 'short', 'short', 'short', 'long'];
        const from = [j.head, j.chest, j.hip, j.kn1, j.kn2, j.e1, j.e2, j.ft1, j.ft2, j.h1, j.h2, j.s1];
        X.bones = kinds.map((kind, i) => ({ kind, x: from[i].x, y: from[i].y, vx: (Math.random() - 0.5) * 7, vy: -2 - Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.5, st: 'fly', delay: i * 3, id: this.sid('bn' + i) }));
        K.hidden = true; K.jaw = 0; sfx('bighit', 0.6, 1.3); for (let i = 0; i < 5; i++) sfx('clack', 0.6, 0.7 + i * 0.15);
        a.st = 'lie'; a.t0 = a.t; a.tx = a.tg ? a.tg.x : K.x;
      }
      return false;
    }
    const tg = this.victim(match) || a.tg;
    if (a.st === 'lie') { if (f >= this.sp(SCATTER.lie)) { a.st = 'crawl'; a.t0 = a.t; sfx('clack', 0.7, 1.4); } return false; }
    if (a.st === 'crawl') {
      if (tg) a.tx = clamp(lerp(a.tx, tg.x, 0.035), FLOOR.x1 + 30, FLOOR.x2 - 30);
      this.fx.marks.push({ x: a.tx, w: 70, col: P.mari, k: f / this.sp(SCATTER.crawl), life: 1 });
      for (const b of X.bones) if (b.st === 'lie' || b.st === 'crawl') {                       // each bone hops along the ground toward the mark
        b.st = 'crawl'; const dx = a.tx - b.x;
        b.x += Math.sign(dx) * Math.min(Math.abs(dx), 2.2 + (b.delay % 5) * 0.5); b.y = -2 - Math.abs(Math.sin(a.t * 0.4 + b.delay)) * 5; b.rot += Math.sign(dx) * 0.2;
        if (Math.abs(dx) > 14) out.push(this.bhit(b.id + ':' + Math.floor(f / 30), b.x - 9, -14, b.x + 9, 2, ...SCATTER.hit, { dirX: Math.sign(dx) || 1 }));
      }
      if (f % 6 === 0) sfx('clack', 0.35, 1 + Math.random() * 0.8);
      if (f >= this.sp(SCATTER.crawl)) { a.st = 'rise'; a.t0 = a.t; for (const b of X.bones) { b.st = 'rise'; b.sx = b.x; b.sy = b.y; } sfx('rumble', 0.7, 1.2); }
      return false;
    }
    if (a.st === 'rise') {                                                                    // the bones whirl up into a column - and there he is
      const k = f / this.sp(SCATTER.rise);
      X.bones.forEach((b, i) => { const q = i / X.bones.length * Math.PI * 2 + k * 8; b.x = lerp(b.sx, a.tx + Math.cos(q) * 20 * (1 - k), k); b.y = lerp(b.sy, -20 - i * 9 * k, k); b.rot += 0.4; });
      if (k >= 1) {
        X.bones = []; K.x = a.tx; K.y = 0; K.hidden = false; this.faceTo(tg); this.aim('uppercut', 1); K.jaw = 1;
        out.push(this.bhit('sc' + a.id, a.tx - 32, -170, a.tx + 32, 4, ...SCATTER.up, { dirX: K.dir }));
        this.word('¡AQUÍ ESTOY!', '#ff9a1a'); sfx('bighit', 0.9, 0.9); sfx('clack', 0.9, 0.7); match.shake(7, 10); this.dirt(match, a.tx); this.petalBurst(match, a.tx, -60);
        a.st = 'after'; a.t0 = a.t;
      }
      return false;
    }
    if (f < 6) out.push(this.bhit('sc' + a.id, a.tx - 32, -170, a.tx + 32, 4, ...SCATTER.up, { dirX: K.dir }));
    this.aim('stance', 0.08); if (f > 10) K.jaw = 0;
    return f >= SCATTER.after;
  }

  // ================================================================ ACT II
  /** BRAZOS VOLADORES: his forearms fly off at you; catch someone and they drag them back to him for the CALACA DRIVER. */
  start_armfly(match, a) { this.countUp('armfly'); this.faceTo(this.victim(match)); a.st = 'wind'; this.holder = this.holder || { holdsSeized: (f) => this.held === f }; }
  /** One frame of BRAZOS VOLADORES. */
  atk_armfly(match, a, out) {
    const K = this.k, X = this.bx, f = a.t - (a.t0 || 0);
    if (a.st === 'wind') {
      this.aim('grab', 0.14); this.grabFlash = a.t;
      if (a.t >= this.sp(ARMS.wind)) {
        const j = this.joints(), tg = this.victim(match);
        X.arms = [[j.e1, j.h1, -20], [j.e2, j.h2, -64]].map(([e, h, hy]) => {
          const ty = tg ? tg.y + hy * 0.5 - 20 : h.y, tx = tg ? tg.x : h.x + K.dir * 200, L = Math.hypot(tx - h.x, ty - h.y) || 1;
          return { x: h.x, y: h.y, vx: (tx - h.x) / L * ARMS.v, vy: (ty - h.y) / L * ARMS.v, st: 'fly', prey: null };
        });
        K.noArms = true; this.word('¡BRAZOS VOLADORES!', '#ff3a9a'); sfx('whoosh', 0.9, 0.9); sfx('clack', 0.8, 0.9);
        a.st = 'fly'; a.t0 = a.t;
      }
      return false;
    }
    const j = this.joints(), home = (arm, i) => (i ? j.e2 : j.e1);
    if (a.st === 'fly') {
      this.aim('xopen', 0.1);
      for (const arm of X.arms) {
        arm.x += arm.vx; arm.y += arm.vy; arm.vy *= 0.99;
        for (const v of match.fighters) {
          if (!this.fair(v) || X.arms.some((o) => o.prey)) continue;
          if (Math.abs(v.x - arm.x) < ARMS.reach && arm.y > v.y - 70 && arm.y < v.y + 10) { arm.prey = v; this.seize(v); sfx('grab', 0.9, 1); sfx('clack', 0.9, 1.2); this.word('¡TE TENGO!', '#ff3a9a'); }
        }
      }
      if (X.arms.some((o) => o.prey)) { a.st = 'drag'; a.t0 = a.t; }
      else if (f >= ARMS.fly) { a.st = 'back'; a.t0 = a.t; }
      return false;
    }
    if (a.st === 'back' || a.st === 'drag') {
      let all = true;
      X.arms.forEach((arm, i) => {
        const e = home(arm, i), dx = e.x - arm.x, dy = e.y - arm.y, L = Math.hypot(dx, dy), sp = a.st === 'drag' ? ARMS.drag : ARMS.v;
        if (L > sp) { arm.x += dx / L * sp; arm.y += dy / L * sp; all = false; } else { arm.x = e.x; arm.y = e.y; }
        if (arm.prey) { arm.prey.x = arm.x; arm.prey.y = arm.y + 34; arm.prey.vx = arm.prey.vy = 0; }
      });
      this.aim(a.st === 'drag' ? 'grab' : 'xopen', 0.1);
      if (all || f > 120) {
        K.noArms = false;
        if (a.st === 'back') { a.st = 'miss'; a.t0 = a.t; this.dizzy = ARMS.miss; X.arms = []; sfx('clack', 0.8, 0.8); }
        else { a.st = 'jump'; a.t0 = a.t; X.arms = []; sfx('whoosh', 1, 0.6); this.word('¡CALACA DRIVER!', '#ffc23a'); }
      }
      if (a.st === 'drag' && !this.held) { K.noArms = false; X.arms = []; return true; }
      return false;
    }
    if (a.st === 'miss') { this.aim('kneel', 0.12); return f >= ARMS.miss; }
    const v = this.held;
    if (a.st === 'jump') {                                                                    // up with them held over his head...
      const k = f / ARMS.jump; K.y = -Math.sin(Math.min(1, k) * Math.PI / 2) * ARMS.top; this.aim('raise', 0.25);
      if (v) { const jj = this.joints(); v.x = jj.head.x; v.y = jj.head.y - 26; v.vx = v.vy = 0; }
      if (k >= 1) { a.st = 'drop'; a.t0 = a.t; }
      return false;
    }
    if (a.st === 'drop') {                                                                    // ...and straight down, head first
      const k = f / ARMS.drop; K.y = -ARMS.top * (1 - k); this.aim('splash', 0.3);
      if (v) { v.x = K.x + K.dir * 10; v.y = K.y - 10; v.vx = v.vy = 0; }
      if (k >= 1) {
        K.y = 0; const x = K.x + K.dir * 10; this.release();
        out.push(this.bhit('ad' + a.id, x - 36, -60, x + 36, 4, ...ARMS.hit, { dirX: K.dir }));
        this.slamWaves(match, x, ARMS.wave, null); match.shake(12, 18); sfx('bighit', 1, 0.6); this.dirt(match, x); this.petalBurst(match, x, -10);
        a.st = 'land'; a.t0 = a.t;
      }
      return false;
    }
    this.aim('crouch', 0.1);
    return f >= 30;
  }
  /** TAMBOR DE COSTILLAS: he drums his own ribs - each note a wave rolling out both ways, low or high - and ends on a chord: a ring round him. */
  start_ribdrum(match, a) {
    this.countUp('ribdrum'); this.faceTo(this.victim(match)); a.st = 'wind'; a.i = 0;
    a.seq = Array.from({ length: DRUM.beats }, (_, i) => (i === 0 ? 'lo' : Math.random() < 0.5 ? 'lo' : 'hi'));
  }
  /** One frame of TAMBOR DE COSTILLAS (low notes = the low ribs, a low pitch; high notes = the high ribs). */
  atk_ribdrum(match, a, out) {
    const K = this.k, X = this.bx;
    if (a.st === 'wind') { this.aim('stance', 0.12); if (a.t === 2) this.word('¡A BAILAR!', '#ff9a1a'); if (a.t >= this.sp(DRUM.wind)) { a.st = 'play'; a.t0 = a.t; } return false; }
    const f = a.t - a.t0, gap = this.sp(DRUM.gap);
    if (a.st === 'play') {
      const i = Math.floor(f / gap), q = f % gap, kind = a.seq[Math.min(i, a.seq.length - 1)], front = i % 2 === 0;
      this.aim('idle', 0.2); K.p.lean = 0.02; K.jaw = q < 6 ? 1 : 0;
      const lift = q < gap - 8 ? 0 : 1, up = kind === 'hi';                                     // the arm draws back, then strikes its rib
      if (front) { K.p.u1 = up ? 1.1 : 0.5; K.p.f1 = (up ? 3.9 : 3.4) - lift * 0.8; } else { K.p.u2 = up ? 1.0 : 0.4; K.p.f2 = (up ? 3.8 : 3.3) - lift * 0.8; }
      if (i < a.seq.length && q === 0) {
        sfx('xylo', 0.9, up ? 1.5 : 0.85); sfx('clack', 0.5, up ? 1.4 : 0.9);
        for (const d of [-1, 1]) X.waves.push({ x: K.x + d * 14, dir: d, kind, life: DRUM.life, id: this.sid('dr'), t: 0 });
        const j = this.joints(); match.particles.push({ shape: 'ring', x: j.chest.x, y: j.chest.y + (up ? -8 : 10), vx: 0, vy: 0, life: 14, maxLife: 14, color: up ? P.teal : P.pink, grav: 0, r: 6, dr: 3 });
      }
      if (i >= a.seq.length) { a.st = 'chord'; a.t0 = a.t; this.aim('raise', 1); X.ring = { x: K.x, r: 10, id: this.sid('ch') }; sfx('xylo', 1, 0.6); sfx('xylo', 1, 0.9); sfx('xylo', 1, 1.2); this.word('¡OLÉ!', '#ff3a9a'); match.shake(6, 10); }
      return false;
    }
    this.aim('raise', 0.1); K.jaw = 1;
    if (!X.ring) { K.jaw = 0; return f >= 20; }
    return false;
  }

  // ================================================================ ACT III
  /** JAULA DE COSTILLAS: he stomps; rib tips poke up out of the bridge round you, then a giant ribcage closes over that spot. */
  start_ribcage(match, a) { this.countUp('ribcage'); const tg = this.victim(match); this.faceTo(tg); a.st = 'wind'; a.x = clamp(tg ? tg.x : 0, FLOOR.x1 + CAGE.r - 20, FLOOR.x2 - CAGE.r + 20); }
  /** One frame of JAULA DE COSTILLAS. */
  atk_ribcage(match, a, out) {
    const K = this.k, X = this.bx;
    if (a.st === 'wind') {
      this.aim('pound', 0.15);
      if (a.t >= this.sp(CAGE.wind)) { this.aim('chop', 1); match.shake(8, 10); sfx('bighit', 0.8, 0.7); this.dirt(match, K.x); X.cage = { x: a.x, st: 'warn', t: 0, k: 0, id: this.sid('cg') }; this.word('¡JAULA!', '#ff9a1a'); a.st = 'wait'; }
      return false;
    }
    this.aim('stance', 0.08);
    return !X.cage;
  }
  /** SERPIENTE DE HUESO: he pulls a serpent of vertebrae out of the bridge - it slithers after you and leaps, twice. */
  start_serpent(match, a) {
    this.countUp('serpent'); const tg = this.victim(match); this.faceTo(tg); a.st = 'wind';
    const side = tg && tg.x < 0 ? 1 : -1;
    this.bx.snake = null; a.ex = clamp((tg ? tg.x : 0) + side * 230, FLOOR.x1 + 20, FLOOR.x2 - 20); a.dir = -side;
  }
  /** One frame of SERPIENTE DE HUESO (he stands calling it - that's your opening). */
  atk_serpent(match, a, out) {
    const X = this.bx;
    if (a.st === 'wind') {
      this.aim('raise', 0.12);
      this.fx.marks.push({ x: a.ex, w: 60, col: P.teal, k: a.t / this.sp(SNAKE.wind), life: 1 });
      if (a.t >= this.sp(SNAKE.wind)) { X.snake = { hx: a.ex, hy: 30, vx: 0, vy: 0, dir: a.dir, st: 'rise', path: [], leaps: 0, t: 0, id: this.sid('sn') }; sfx('rumble', 0.8, 1.1); this.word('¡SERPIENTE!', '#16d0c0'); a.st = 'wait'; }
      return false;
    }
    this.aim(a.t % 40 < 20 ? 'raise' : 'stance', 0.06);
    return !X.snake || a.t > 600;
  }

  // ================================================================ ACT IV
  /** VIENTO DE OBSIDIANA: a wall of skulls bursts up; then the obsidian wind of Mictlan tears across the land - hide in the wall's shadow. */
  start_obsidian(match, a) {
    this.countUp('obsidian'); a.st = 'wind'; a.wd = Math.random() < 0.5 ? 1 : -1;
    a.wx = clamp(Math.round((Math.random() - 0.5) * 260), -140, 140); a.edge = -a.wd * 225;
  }
  /** One frame of VIENTO DE OBSIDIANA (he stands upwind, arms wide, in the storm he called). */
  atk_obsidian(match, a, out) {
    const K = this.k, X = this.bx;
    if (a.st === 'wind') {
      this.aim('raise', 0.12);
      if (a.t === 2) { this.ghost(); this.petalBurst(match, K.x, -60, true); K.x = a.edge; K.dir = a.wd; this.petalBurst(match, K.x, -60, true); sfx('whoosh', 0.8, 0.7); }
      if (a.t >= this.sp(OBS.wind)) { X.wall = { x: a.wx, k: 0, st: 'up', t: 0 }; sfx('rumble', 1, 0.7); this.word('¡ESCÓNDANSE!', '#ff3ab8'); a.st = 'wall'; a.t0 = a.t; }
      return false;
    }
    const f = a.t - a.t0;
    this.aim('raise', 0.08); K.p.u1 = 2.4 + Math.sin(a.t * 0.2) * 0.2; K.p.u2 = 2.4 - Math.sin(a.t * 0.2) * 0.2;
    if (a.st === 'wall') { if (f >= this.sp(OBS.wall)) { a.st = 'warn'; a.t0 = a.t; X.wind = { wd: a.wd, st: 'warn', t: 0, wx: a.wx, id: this.sid('ow') }; sfx('wind', 0.6, 0.7); } return false; }
    if (a.st === 'warn') { if (!X.wind) return true; if (X.wind.st === 'blow') { a.st = 'blow'; a.t0 = a.t; } return false; }
    if (!X.wind) { if (X.wall) X.wall.st = 'down'; return f > 20; }
    return false;
  }
  /** DANZA MACABRA: he spins and splits into a ring of dancing skeletons round you - only the one with a burning heart is him. */
  start_danza(match, a) {
    this.countUp('danza'); const tg = this.victim(match), T = this.boss ? Math.min(2, this.boss.cfg.tier) : 0, n = DANZA.n[T];
    const real = Math.floor(Math.random() * n), cx = clamp(tg ? tg.x : 0, FLOOR.x1 + 60, FLOOR.x2 - 60);
    this.bx.dance = { cx, n, real, ang: Math.random() * 6, st: 'split', t: 0, tg, ds: Array.from({ length: n }, (_, i) => ({ i, x: this.k.x, sx: this.k.x, dead: false, real: i === real, hp: 1, lunge: null, ph: i * 9 })) };
    a.st = 'go';
    if (!this.danzaHinted) { this.danzaHinted = true; match.popText({ x: cx, y: -170 }, 'FIND THE ONE WITH A BURNING HEART!', '#ff9a1a'); }
    sfx('whoosh', 0.9, 0.8); this.word('¡DANZA MACABRA!', '#ff3ab8');
  }
  /** One frame of DANZA MACABRA (the dance itself runs in stepBones; this waits for it to end). */
  atk_danza(match, a, out) { const D = this.bx.dance; if (!D) { this.aim(this.dizzy > 0 ? 'kneel' : 'stance', 0.1); return a.t > 4 && this.dizzy <= 0; } return false; }
  /** A hit on him mid-dance (onHurt): found! Every copy bursts and he's left staggered. */
  danzaHurt(match) {
    const D = this.bx.dance; if (!D || D.st === 'lunge' || D.st === 'done') return;
    for (const d of D.ds) if (!d.real && !d.dead) this.burstBones(match, d.x, -60);
    this.bx.dance = null; this.dizzy = DANZA.stag; match.popText({ x: this.k.x, y: -170 }, '¡ME ENCONTRASTE!', '#ffc23a'); sfx('glass', 0.7, 1.2);
  }

  // ================================================================ moving them
  /** Moves the tricks' lasting effects one frame and pushes their hits. */
  stepBones(match, out) {
    const X = this.bx, K = this.k;
    // CABEZA LOCA's skull
    const S = X.skull;
    if (S) {
      S.t++; S.jaw = Math.abs(Math.sin(S.t * 0.35));
      if (S.st === 'out') {
        const tg = this.victim(match);
        S.vy += SKULL.grav; S.x += S.vx; S.y += S.vy; S.rot += S.vx * 0.09;
        if (tg) S.vx = clamp(S.vx + Math.sign(tg.x - S.x) * 0.12, -SKULL.v, SKULL.v);
        if (S.y > -SKULL.r) { S.y = -SKULL.r; S.vy = -SKULL.bounce * (0.85 + Math.random() * 0.3); S.id = this.sid('sk'); sfx('clack', 0.7, 0.9 + Math.random() * 0.3); match.puff(S.x, 0, 0xd8cdb4, 4); }
        if (S.x < FLOOR.x1 - 20 || S.x > FLOOR.x2 + 20) { S.vx = -S.vx; S.x = clamp(S.x, FLOOR.x1 - 20, FLOOR.x2 + 20); }
        S.dir = Math.sign(S.vx) || S.dir;
        out.push(this.bhit(S.id, S.x - SKULL.r, S.y - SKULL.r, S.x + SKULL.r, S.y + SKULL.r, ...SKULL.hit, { dirX: S.dir }));
        if (S.t > SKULL.life) S.st = 'back';
      } else {                                                                                  // flying home to his neck (faster if you knocked it)
        const j = this.joints(), dx = j.head.x - S.x, dy = j.head.y - S.y, L = Math.hypot(dx, dy), sp = S.st === 'knocked' ? 9 : 6;
        S.rot += 0.3;
        if (L < sp + 4) { if (S.st === 'knocked') S.home = true; else { S.st = 'home'; X.skull = null; K.noHead = false; sfx('clack', 0.9, 0.7); this.word('CLICK', '#f4ecd8'); } }
        else { S.x += dx / L * sp; S.y += dy / L * sp - Math.sin(Math.min(1, L / 200) * Math.PI) * 1.5; }
      }
    }
    // SE DESARMA's bones flying out and settling
    for (const b of X.bones) if (b.st === 'fly') { b.vy += 0.4; b.x += b.vx; b.y += b.vy; b.rot += b.vr; b.x = clamp(b.x, FLOOR.x1 + 6, FLOOR.x2 - 6); if (b.y >= -3) { b.y = -3; b.st = 'lie'; b.vx = 0; sfx('clack', 0.3, 1 + Math.random()); } }
    // TAMBOR's waves and its last chord
    for (const w of X.waves) {
      w.t++; w.x += w.dir * DRUM.v; w.life--;
      const [y1, y2] = DRUM[w.kind];
      out.push(this.bhit(w.id, w.x - DRUM.w / 2, y1, w.x + DRUM.w / 2, y2, ...DRUM.hit, { dirX: w.dir }));
    }
    X.waves = X.waves.filter((w) => w.life > 0 && w.x > FLOOR.x1 - 80 && w.x < FLOOR.x2 + 80);
    if (X.ring) {
      const R = X.ring; R.r += DRUM.fin.grow; const b = DRUM.fin.band;
      for (let i = 0; i <= 8; i++) { const q = Math.PI * i / 8, x = R.x + Math.cos(q) * R.r, y = -Math.sin(q) * R.r * 0.8; out.push(this.bhit(R.id, x - b, y - b, x + b, Math.min(4, y + b), ...DRUM.fin.hit, { dirX: Math.sign(x - R.x) || 1 })); }
      if (R.r > DRUM.fin.max) X.ring = null;
    }
    // JAULA DE COSTILLAS
    const C = X.cage;
    if (C) {
      C.t++;
      if (C.st === 'warn') { C.k = C.t / this.sp(CAGE.warn); if (C.t % 10 === 0) sfx('clack', 0.5, 0.8 + C.k); if (C.k >= 1) { C.st = 'close'; C.t = 0; sfx('whoosh', 1, 0.6); } }
      else if (C.st === 'close') {
        const k = Math.min(1, C.t / CAGE.close); C.k = k;
        for (const s of [-1, 1]) for (let i = 0; i <= 6; i++) { const q = i / 6 * Math.PI / 2 * k, x = C.x + s * Math.cos(q) * CAGE.r, y = -Math.sin(q) * CAGE.h; out.push(this.bhit(C.id, x - 12, y - 12, x + 12, Math.min(4, y + 12), ...CAGE.hit, { dirX: -s })); }
        if (k >= 1) { out.push(this.bhit(C.id, C.x - CAGE.r + 8, -CAGE.h + 10, C.x + CAGE.r - 8, 4, ...CAGE.hit, { dirX: K.dir })); C.st = 'hold'; C.t = 0; sfx('bighit', 1, 0.7); sfx('clack', 1, 0.6); match.shake(9, 12); this.word('¡CLAC!', '#f4ecd8'); }
      } else if (C.st === 'hold') { if (C.t >= CAGE.hold) { C.st = 'burst'; out.push(this.bhit(this.sid('cgb'), C.x - CAGE.r, -CAGE.h, C.x + CAGE.r, 4, ...CAGE.burst, { radial: true })); this.burstBones(match, C.x, -60); this.burstBones(match, C.x, -20); sfx('glass', 0.7, 0.8); X.cage = null; } }
    }
    // SERPIENTE DE HUESO
    const N = X.snake;
    if (N) {
      N.t++; const tg = this.victim(match);
      if (N.st === 'rise') { N.hy -= 3.5; if (N.hy <= -14) { N.hy = -14; N.st = 'slither'; } }
      else if (N.st === 'slither') {
        if (tg) N.dir = Math.sign(tg.x - N.hx) || N.dir;
        N.hx += N.dir * SNAKE.v; N.hy = -14 + Math.sin(N.t * 0.35) * 5;
        if (tg && Math.abs(tg.x - N.hx) < SNAKE.near) { N.st = 'leap'; N.vx = N.dir * SNAKE.v * 1.15; N.vy = -SNAKE.leapV; sfx('whoosh', 0.8, 1.2); }
        if (N.hx < FLOOR.x1 - 30 || N.hx > FLOOR.x2 + 30) { N.st = 'leap'; N.vx = -N.dir * 2; N.vy = -4; }
      } else if (N.st === 'leap') { N.hx += N.vx; N.hy += N.vy; N.vy += SNAKE.grav; if (N.hy > 30) { N.leaps++; N.st = N.leaps < SNAKE.leaps ? 'under' : 'sink'; N.t2 = 0; this.dirt(match, N.hx); sfx('rumble', 0.5, 1.3); } }
      else if (N.st === 'under') { N.t2++; N.hy = 60; if (N.t2 > 26 && tg) { N.hx = clamp(tg.x - (Math.sign(tg.x) || 1) * 150, FLOOR.x1 + 20, FLOOR.x2 - 20); N.dir = Math.sign(tg.x - N.hx) || 1; N.hy = 30; N.st = 'rise'; N.path = N.path.map(() => ({ x: N.hx, y: 60 })); this.fx.marks.push({ x: N.hx, w: 50, col: P.teal, k: 1, life: 14 }); } }
      else if (N.st === 'sink') { N.t2++; N.hy = 60; }
      N.path.push({ x: N.hx, y: N.hy }); if (N.path.length > SNAKE.n * SNAKE.gap + 2) N.path.shift();
      if (N.st !== 'under' && N.st !== 'sink' && N.hy < 4) out.push(this.bhit(N.id + ':' + Math.floor(N.t / 40), N.hx - 18, N.hy - 16, N.hx + 18, N.hy + 14, ...SNAKE.hit, { dirX: N.dir }));
      for (let i = 1; i <= SNAKE.n; i++) { const q = this.snakeAt(i); if (q && q.y < 2) out.push(this.bhit(N.id + 'b:' + Math.floor(N.t / 40), q.x - 10, q.y - 10, q.x + 10, Math.min(4, q.y + 10), ...SNAKE.hit, { dirX: N.dir })); }
      if (N.st === 'sink' && N.t2 > SNAKE.n * SNAKE.gap + 10) X.snake = null;
    }
    // VIENTO DE OBSIDIANA: the wall, then the wind
    const Wl = X.wall;
    if (Wl) { Wl.t++; if (Wl.st === 'up') Wl.k = Math.min(1, Wl.k + 1 / this.sp(OBS.wall)); else { Wl.k -= 0.05; if (Wl.k <= 0) { X.wall = null; this.burstBones(match, Wl.x, -30); } } }
    const Wd = X.wind;
    if (Wd) {
      Wd.t++;
      if (Wd.st === 'warn') {
        if (Wd.t % 3 === 0) match.particles.push({ x: Wd.wd > 0 ? FLOOR.x1 - 60 : FLOOR.x2 + 60, y: -Math.random() * 240, vx: Wd.wd * 9, vy: 0, life: 30, color: 0x8a6aff, size: 2, drag: 1 });
        if (Wd.t >= this.sp(OBS.warn)) { Wd.st = 'blow'; Wd.t = 0; sfx('wind', 1, 0.5); sfx('roar', 0.5, 1.6); this.word('¡VIENTO DE OBSIDIANA!', '#c89aff'); }
      } else {
        const w2 = OBS.w / 2, pl = Wd.wd > 0 ? Wd.wx - w2 : Wd.wx - w2 - OBS.shadow, pr = Wd.wd > 0 ? Wd.wx + w2 + OBS.shadow : Wd.wx + w2;
        const id = Wd.id + ':' + Math.floor(Wd.t / OBS.tick), m = { dirX: Wd.wd };
        out.push(this.bhit(id, -440, -320, pl, 10, ...OBS.hit, m), this.bhit(id, pr, -320, 440, 10, ...OBS.hit, m), this.bhit(id, pl, -320, pr, -OBS.h, ...OBS.hit, m));
        if (Wd.t % 12 === 0) match.shake(2, 6);
        if (Wd.t >= OBS.blow) X.wind = null;
      }
    }
    // DANZA MACABRA
    const D = X.dance;
    if (D) this.stepDance(match, D, out);
  }
  /** Where the serpent's i-th vertebra is now (following its head's path), or null while it's still underground. */
  snakeAt(i) { const N = this.bx.snake, p = N && N.path[N.path.length - 1 - i * SNAKE.gap]; return p || null; }
  /** One frame of DANZA MACABRA: the split onto the ring, the dance round you (his body on his slot), then the lunges, his last. */
  stepDance(match, D, out) {
    const K = this.k; D.t++;
    if (D.tg && D.st !== 'lunge') D.cx = clamp(lerp(D.cx, D.tg.x, 0.02), FLOOR.x1 + 60, FLOOR.x2 - 60);
    D.ang += DANZA.spin;
    const slot = (d) => D.cx + Math.cos(D.ang + d.i / D.n * Math.PI * 2) * DANZA.ring;
    if (D.st === 'split' || D.st === 'dance') {
      const k = D.st === 'split' ? Math.min(1, D.t / DANZA.split) : 1;
      for (const d of D.ds) { if (d.dead) continue; d.x = lerp(d.sx, slot(d), k * k * (3 - 2 * k)); d.dir = Math.sign(D.cx - d.x) || 1; }
      const R = D.ds[D.real]; K.x = R.x; K.dir = R.dir; this.dancePose(K.p, D.t + R.ph);
      if (D.st === 'split' && k >= 1) { D.st = 'dance'; D.t = 0; }
      else if (D.st === 'dance') { if (D.t % 11 === 0) sfx('clack', 0.4, 1 + (D.t % 22 ? 0.3 : 0)); if (D.t >= DANZA.dance) { D.st = 'lunge'; D.t = 0; D.order = D.ds.filter((d) => !d.dead && !d.real).concat(D.ds[D.real]); D.li = 0; } }
      return;
    }
    if (D.st === 'lunge') {
      const d = D.order[D.li], tg = this.victim(match);
      if (!d) { D.st = 'done'; this.bx.dance = null; return; }
      if (!d.lunge) { d.lunge = { t: 0, x0: d.x, x1: clamp((tg ? tg.x : D.cx) + (Math.sign((tg ? tg.x : D.cx) - d.x) || 1) * 70, FLOOR.x1, FLOOR.x2) }; d.dir = Math.sign(d.lunge.x1 - d.x) || 1; sfx('shing', 0.7, 1 + D.li * 0.08); }
      const L = d.lunge; L.t++;
      const k = Math.min(1, L.t / this.sp(DANZA.lunge)); d.x = lerp(L.x0, L.x1, k * k);
      if (d.real) { K.x = d.x; K.dir = d.dir; this.aim('slash1', 0.4); if (L.t % 3 === 0) this.ghost(); }
      out.push(this.bhit('dz' + D.li + ':' + d.i + this.bx.dance.real, d.x - 26, -110, d.x + 26, 4, ...DANZA.hit, { dirX: d.dir }));
      if (L.t >= this.sp(DANZA.lunge) + DANZA.gap) { if (!d.real) { d.dead = true; this.burstBones(match, d.x, -60); } D.li++; }
    }
  }
  /** A dancing pose (a zapateado: heels kicking, arms swinging overhead) at time t, written into p (or nothing if p is null). */
  dancePose(p, t) {
    if (!p) return;
    const s = Math.sin(t * 0.32), c = Math.cos(t * 0.16);
    Object.assign(p, { lean: 0.05 + c * 0.08, head: -0.1 + s * 0.1, u1: 2.5 + c * 0.4, f1: 2.9 + s * 0.3, u2: 2.4 - c * 0.4, f2: 2.8 - s * 0.3, sw: 1.2, sw2: 1.4, t1: 0.3 + s * 0.45, s1: -0.1 - Math.max(0, s) * 0.8, t2: -0.3 + s * 0.45, s2: -0.4 - Math.max(0, -s) * 0.8 });
  }
  /** A burst of bones flying apart (a copy found, the cage breaking, the wall crumbling). */
  burstBones(match, x, y) { for (let i = 0; i < 14; i++) { const q = Math.random() * Math.PI * 2, s = 2 + Math.random() * 4; match.particles.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s - 2, life: 34, color: i % 3 ? P.bone : P.bone2, size: 3, drag: 0.96, grav: 0.2 }); } sfx('clack', 0.8, 0.9); sfx('clack', 0.6, 1.3); }
  /** Players' hits on his tricks: his thrown skull (two knocks send it home and leave him dizzy) and the false dancers (one hit each). */
  strikeBones(match, hbs) {
    const X = this.bx;
    for (const hb of hbs) {
      if (!hb.owner) continue;
      const S = X.skull;
      if (S && S.st === 'out' && !(S.seen && S.seen.has(hb.id)) && hb.x1 < S.x + SKULL.r && hb.x2 > S.x - SKULL.r && hb.y1 < S.y + SKULL.r && hb.y2 > S.y - SKULL.r) {
        (S.seen = S.seen || new Set()).add(hb.id); S.hp--; S.vx = Math.sign(S.x - hb.owner.x || 1) * 6; S.vy = -6; sfx('clack', 0.9, 1.5); match.puff(S.x, S.y, 0xffffff, 5);
        if (S.hp <= 0) { S.st = 'knocked'; match.popText({ x: S.x, y: S.y - 30 }, 'BONK!', '#ffe060'); }
      }
      const D = X.dance;
      if (D && D.st !== 'done') for (const d of D.ds) {
        if (d.dead || d.real || (d.lunge && d.lunge.t > 0)) continue;
        if (hb.x1 < d.x + 18 && hb.x2 > d.x - 18 && hb.y1 < 0 && hb.y2 > -140) { d.dead = true; this.burstBones(match, d.x, -60); match.popText({ x: d.x, y: -150 }, 'FAKE!', '#c8c0d8'); }
      }
    }
  }

  // ================================================================ drawing them
  /** The false dancers of DANZA MACABRA: drawn like him (his own drawHim, moved onto each), but with no fire in their hearts. */
  drawDancers(g, gl, t) {
    const D = this.bx.dance; if (!D) return;
    const K = this.k, keep = { x: K.x, dir: K.dir, p: { ...K.p }, noHeart: K.noHeart, hidden: K.hidden };
    for (const d of D.ds) {
      if (d.dead || d.real) continue;
      K.x = d.x; K.dir = d.dir || 1; K.noHeart = true;
      if (d.lunge) this.aim('slash1', 1); else this.dancePose(K.p, D.t + d.ph);
      this.drawHim(g, gl, false, t);
    }
    Object.assign(K, keep);
  }
  /** Draws the tricks: the skull in flight (or in his hand), the scattered bones, flying forearms, drum waves and chord, the cage, the serpent, the wall and the wind. */
  drawBones(g, gl, t) {
    const X = this.bx, K = this.k, sc = K.size, f = K.form;
    if (X.heldSkull) { const j = this.joints(); this.skull(g, gl, { x: j.h1.x, y: j.h1.y - 12 }, 0.3, K.dir, sc, f, t, 0.5); }
    if (X.skull) { const S = X.skull; gl.fillStyle(P.mari, 0.25); gl.fillCircle(S.x, S.y, 22); this.skull(g, gl, S, S.rot, S.dir, sc * 0.95, f, t, S.jaw); if (S.st === 'out') { g.fillStyle(INK, 0.25); g.fillEllipse(S.x, 0, 26, 6); } }
    for (const b of X.bones) this.drawBonePiece(g, gl, b.x, b.y, b.rot, b.kind, sc, t);
    for (const arm of X.arms) {                                                               // a flying forearm: two bones, a grasping hand, a marigold trail
      const L = Math.hypot(arm.vx, arm.vy) || 1, ux = arm.vx / L || this.k.dir, uy = arm.vy / L, e = { x: arm.x - ux * 22 * sc, y: arm.y - uy * 22 * sc };
      for (let i = 1; i < 5; i++) { gl.fillStyle(f === 'lord' ? P.neonP : P.mari, 0.3 - i * 0.05); gl.fillCircle(e.x - ux * i * 8, e.y - uy * i * 8, 6 - i); }
      this.bone(g, e, arm, 4.6 * sc, gl, null, true); this.hand(g, arm, f, t, gl, true, e, !!arm.prey);
    }
    for (const w of X.waves) {                                                                // a rolling note: arcs of sound and a note glyph
      const [y1, y2] = DRUM[w.kind], cy = (y1 + y2) / 2, col = w.kind === 'hi' ? P.teal : P.pink, a = Math.min(1, w.life / 20);
      for (let i = 0; i < 3; i++) { g.lineStyle(3 - i * 0.6, col, a * (1 - i * 0.25)); g.beginPath(); g.arc(w.x - w.dir * i * 7, cy, (y2 - y1) / 2 + 2, w.dir > 0 ? -1.1 : Math.PI - 1.1, w.dir > 0 ? 1.1 : Math.PI + 1.1); g.strokePath(); }
      g.lineStyle(0); gl.fillStyle(col, 0.22 * a); gl.fillEllipse(w.x, cy, DRUM.w * 2, y2 - y1 + 10);
      const nx = w.x - w.dir * 4, ny = cy + 3 + Math.sin(w.t * 0.3) * 2; g.fillStyle(INK, a); g.fillEllipse(nx, ny, 9, 7); g.fillRect(nx + 2.5, ny - 14, 2.5, 14); g.fillStyle(P.bone, a); g.fillEllipse(nx, ny, 6, 4.5);
    }
    if (X.ring) { const R = X.ring, a = 1 - R.r / DRUM.fin.max; g.lineStyle(10, P.pink, a); g.beginPath(); g.arc(R.x, 0, R.r, Math.PI, 0); g.strokePath(); g.lineStyle(4, 0xffffff, a); g.beginPath(); g.arc(R.x, 0, R.r, Math.PI, 0); g.strokePath(); g.lineStyle(0); gl.lineStyle(16, P.pink, a * 0.4); gl.beginPath(); gl.arc(R.x, 0, R.r, Math.PI, 0); gl.strokePath(); gl.lineStyle(0); }
    if (X.cage) this.drawCage(g, gl, X.cage, t);
    if (X.snake) this.drawSnake(g, gl, t);
    if (X.wall) this.drawWall(g, gl, X.wall, t);
    if (X.wind) this.drawWind(g, gl, X.wind, t);
  }
  /** One loose bone lying about (SE DESARMA): his skull, his ribcage, his pelvis, a long bone or a short one. */
  drawBonePiece(g, gl, x, y, rot, kind, sc, t) {
    const f = this.k.form;
    if (kind === 'skull') { this.skull(g, gl, { x, y: y - 8 }, rot, this.k.dir, sc * 0.9, f, t, 0.3); return; }
    const c = Math.cos(rot), s = Math.sin(rot), R = (dx, dy) => ({ x: x + dx * c - dy * s, y: y + dx * s + dy * c }), col = f === 'lord' ? P.obs : P.bone;
    if (kind === 'ribs') { for (let i = 0; i < 4; i++) { const p0 = R(-10, -8 + i * 5), p1 = R(0, -11 + i * 5), p2 = R(10, -8 + i * 5); g.lineStyle(5, INK, 1); g.strokePoints([p0, p1, p2], false); g.lineStyle(2.4, col, 1); g.strokePoints([p0, p1, p2], false); g.lineStyle(0); } this.limb(g, R(0, -12), R(0, 8), 3, col); return; }
    if (kind === 'pelvis') { this.poly(g, [R(-12, -4), R(12, -4), R(8, 6), R(0, 8), R(-8, 6)], col); g.fillStyle(INK, 1); g.fillCircle(R(-5, 1).x, R(-5, 1).y, 2.5); g.fillCircle(R(5, 1).x, R(5, 1).y, 2.5); return; }
    const L = kind === 'long' ? 15 : 8; this.bone(g, R(-L, 0), R(L, 0), 4.4 * sc, gl, null);
  }
  /** JAULA DE COSTILLAS: rib tips poking up out of the ground (the warning), then two banks of giant ribs arching over and meeting, a spine along the top. */
  drawCage(g, gl, C, t) {
    const col = this.k.form === 'lord' ? P.obs : P.bone;
    if (C.st === 'warn') {
      const a = (0.3 + 0.6 * C.k) * (t % 6 < 3 ? 1 : 0.6); g.fillStyle(P.mari, a * 0.4); g.fillEllipse(C.x, 0, CAGE.r * 2.3, 14); g.lineStyle(2, P.mari, a); g.strokeEllipse(C.x, 0, CAGE.r * 2.5, 18); g.lineStyle(0);
      for (let i = 0; i < CAGE.n; i++) for (const s of [-1, 1]) { const x = C.x + s * (CAGE.r - i * 6), h = 6 + C.k * 18 + Math.sin(t * 0.5 + i) * 2; this.poly(g, [{ x: x - 4, y: 0 }, { x: x + 4, y: 0 }, { x, y: -h }], col, 1, 1.5); }
      return;
    }
    const k = C.st === 'close' ? C.k : 1;
    for (let i = 0; i < CAGE.n; i++) for (const s of [-1, 1]) {
      const r = CAGE.r - i * 5, h = CAGE.h - i * 6, pts = [];
      for (let q = 0; q <= 8; q++) { const a = q / 8 * Math.PI / 2 * k; pts.push({ x: C.x + s * Math.cos(a) * r + s * i * 2, y: -Math.sin(a) * h }); }
      g.lineStyle(12 - i, INK, 1); g.strokePoints(pts, false); g.lineStyle(8 - i, col, 1); g.strokePoints(pts, false); g.lineStyle(2, P.bone2, 1); g.strokePoints(pts.map((p) => ({ x: p.x + s * 2, y: p.y + 2 })), false); g.lineStyle(0);
    }
    if (k >= 1) { for (let i = -3; i <= 3; i++) this.dot(g, C.x + i * 10, -CAGE.h - 2 + Math.abs(i) * 1.5, 5, col); gl.fillStyle(P.mari, 0.15); gl.fillRect(C.x - CAGE.r, -CAGE.h, CAGE.r * 2, CAGE.h); }
  }
  /** SERPIENTE DE HUESO: a chain of vertebrae with spurs, a skull head with marigold eyes and a fanged jaw; ripples where it breaks the ground. */
  drawSnake(g, gl, t) {
    const N = this.bx.snake, col = P.bone;
    for (let i = SNAKE.n; i >= 1; i--) {
      const q = this.snakeAt(i); if (!q || q.y > 4) continue;
      const s = 1 - i / (SNAKE.n + 4); this.dot(g, q.x, q.y, 7 * s + 2, col);
      const p = this.snakeAt(i + 1) || q, a = Math.atan2(q.y - p.y, q.x - p.x) - Math.PI / 2;
      g.fillStyle(INK, 1); g.fillTriangle(q.x + Math.cos(a) * 4, q.y + Math.sin(a) * 4, q.x - Math.cos(a) * 4, q.y - Math.sin(a) * 4, q.x + Math.cos(a) * 0 - Math.sin(a) * 0 + Math.cos(a + Math.PI / 2) * 0, q.y - 12 * s);
      g.fillStyle(col, 1); g.fillTriangle(q.x + Math.cos(a) * 2.5, q.y + Math.sin(a) * 2.5, q.x - Math.cos(a) * 2.5, q.y - Math.sin(a) * 2.5, q.x, q.y - 10 * s);
    }
    if (N.hy < 6) {
      const x = N.hx, y = N.hy, d = N.st === 'leap' ? Math.sign(N.vx) || N.dir : N.dir, open = Math.abs(Math.sin(N.t * 0.3));
      this.poly(g, [{ x: x - 12 * d, y: y - 6 }, { x: x + 4 * d, y: y - 12 }, { x: x + 18 * d, y: y - 6 }, { x: x + 20 * d, y: y }, { x: x - 10 * d, y: y + 4 }], col);
      this.poly(g, [{ x: x - 8 * d, y: y + 3 }, { x: x + 18 * d, y: y + 2 + open * 8 }, { x: x + 14 * d, y: y + 8 + open * 8 }, { x: x - 8 * d, y: y + 8 }], col);
      g.fillStyle(0xffffff, 1); for (let i = 0; i < 3; i++) { g.fillTriangle(x + (6 + i * 4) * d, y, x + (8 + i * 4) * d, y, x + (7 + i * 4) * d, y + 4); g.fillTriangle(x + (6 + i * 4) * d, y + 2 + open * 8, x + (8 + i * 4) * d, y + 2 + open * 8, x + (7 + i * 4) * d, y - 2 + open * 8); }
      g.fillStyle(INK, 1); g.fillCircle(x + 6 * d, y - 6, 4); this.marigold(g, x + 6 * d, y - 6, 2.5); gl.fillStyle(P.mari, 0.5); gl.fillCircle(x + 6 * d, y - 6, 9);
    }
    for (const q of [N.path[N.path.length - 1], this.snakeAt(SNAKE.n)]) if (q && Math.abs(q.y) < 18) { g.lineStyle(2, P.teal, 0.6); g.strokeEllipse(q.x, 2, 40 + Math.sin(t * 0.3) * 6, 8); g.lineStyle(0); }
  }
  /** VIENTO DE OBSIDIANA's wall: a tower of stacked skulls and bones rising out of the ground, marigolds at its foot, its shadow side lit. */
  drawWall(g, gl, Wl, t) {
    const h = OBS.h * Wl.k, x = Wl.x, w = OBS.w;
    this.poly(g, [{ x: x - w / 2, y: 2 }, { x: x - w / 2 + 3, y: -h }, { x: x + w / 2 - 3, y: -h }, { x: x + w / 2, y: 2 }], 0x2a1a3a);
    for (let r = 0; r * 16 < h - 6; r++) for (let c = 0; c < 2; c++) { const sx = x - 8 + c * 16 + (r % 2) * 3 - 1.5, sy = -10 - r * 16; this.drawSugarSkull(g, sx, sy, 0.55, 0); }
    for (let i = -1; i <= 1; i++) this.marigold(g, x + i * 12, -2, 4.5);
    if (this.bx.wind && this.bx.wind.st === 'blow') { const wd = this.bx.wind.wd, sx = wd > 0 ? x + w / 2 : x - w / 2 - OBS.shadow; gl.fillStyle(P.mari, 0.12); gl.fillRect(sx, -h, OBS.shadow, h); }
  }
  /** The obsidian wind: the warning (violet streaks and a SAFE mark in the wall's shadow), then a storm of black glass shards and wind lines. */
  drawWind(g, gl, Wd, t) {
    const w2 = OBS.w / 2, sx = Wd.wd > 0 ? Wd.wx + w2 : Wd.wx - w2 - OBS.shadow;
    if (Wd.st === 'warn') {
      const a = (0.25 + 0.5 * Wd.t / this.sp(OBS.warn)) * (t % 8 < 4 ? 1 : 0.5);
      g.fillStyle(0x8a6aff, a * 0.18); g.fillRect(FLOOR.x1 - 80, -300, FLOOR.x2 - FLOOR.x1 + 160, 300);
      g.fillStyle(P.mari, a * 0.5); g.fillRect(sx, -OBS.h + 10, OBS.shadow, OBS.h - 10);
      for (let i = 0; i < 5; i++) { const ax = (Wd.wd > 0 ? FLOOR.x1 - 40 : FLOOR.x2 + 40) + Wd.wd * ((t * 4 + i * 60) % 200), ay = -40 - i * 45; g.fillStyle(0xc89aff, a); g.fillTriangle(ax + Wd.wd * 16, ay, ax - Wd.wd * 6, ay - 10, ax - Wd.wd * 6, ay + 10); }
      return;
    }
    for (let i = 0; i < 60; i++) {
      const y = -((i * 47) % 300), x = ((Wd.wd > 0 ? -460 : 460) + Wd.wd * ((t * 18 + i * 73) % 920));
      if (x > sx && x < sx + OBS.shadow + OBS.w && y > -OBS.h + 10) continue;
      g.fillStyle(i % 3 ? 0x1a0a24 : 0x6a4a9a, 0.9); g.fillTriangle(x, y, x - Wd.wd * 14, y - 3, x - Wd.wd * 10, y + 3);
      if (i % 4 === 0) { gl.lineStyle(1, 0xc89aff, 0.5); gl.lineBetween(x - Wd.wd * 40, y, x, y); gl.lineStyle(0); }
    }
    g.fillStyle(0x6a3aaa, 0.12); g.fillRect(-460, -320, 920, 330);
  }
}
