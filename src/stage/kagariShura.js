// ROKUJIN, THE SIX-BLADED - KAGARI's FOURTH MASK (replaces the old kaiju; methods copied onto KagariBossStage like
// KagariNeon / KagariBrick - a name clash throws on load). His form key is still 'kaiju' inside (hurt boxes, the CLASH,
// the death card) - only the look, the moves, the finisher and the death are this file's.
//   THE LOOK (`drawShura`): a towering demon that FLOATS over the roof, its lower body a tattered robe of ink that
//   drags into smoke on the floor; a lean black torso split by glowing red cracks round the burning CORE (still the weak
//   point); SIX ARMS on three pairs of shoulders, a black demon katana with a red-hot edge in every hand, fanned out
//   behind him like a wheel at rest (`STANCE`); ALL TEN MASKS FUSED INTO ONE FACE - half red oni, half white fox, a
//   glowing violet seam down the middle, three eyes (the fox's blue slit, the oni's ember, the HOLLOW's eye standing
//   open in the brow), oni horns, a crest of tengu feathers, a shark's grin; his black hair streaming back like ink;
//   behind his head a burning HALO carrying the ten masks round, turning. Every blade leaves a trail when it moves fast.
//   THE MOVES (`SHURA_MOVES`): ROKUDOU SENPU (`whirl`: the six blades spin into a wheel and he sweeps the roof),
//   SENJIN - A THOUSAND BLADES (`senjin`: he rises and every arm slashes the air - volleys of crescents converge on
//   you), SIX GRAVES (`impale`: all six blades driven into the roof; a line of ink blades bursts up out of it, marching
//   at you), SIX-CROSS (`xcut`: he melts into ink, reforms behind you and cuts three X's at once), MASK HALO (`halo`:
//   the masks in his halo lock onto spots and fire beams), and the CORE BEAM.
//   HIS FINISHER - ROKUDOU: SIX PATHS (`catchKO` -> cutscene 'exec'): when the hit that would end the fight lands, the
//   world stops; he's in front of you, a seal of six paths under you; SIX PATHS. / SIX CUTS. / ...REST, HUNTER.; he
//   vanishes - six cuts split the screen - he's behind you, lowering his blades - ...ZAN. - and you burst into ink.
//   HIS DEATH (`shuraDeath`): the arms break off one by one, every blade shattering; the fused mask cracks and splits
//   back into ten masks that fly off and fall broken on the roof; the demon melts into black rain - and KAGARI is left
//   kneeling in it.
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const INK = 0x07060c;
// his colours: ink skin, its sheen, the red of his cracks, the blades (black steel, red-hot edge), the halo's fire, the mask
const SC = { skin: 0x100c16, skin2: 0x241c2e, crack: 0xff2a3a, crack2: 0xffa060, steel: 0x18141e, steel2: 0x3a3444, edge: 0xff3a3a,
  tsuba: 0xd4a43a, wrap: 0x8a1a2a, halo: 0xff3a2a, halo2: 0xffa030, oni: 0xc8202a, fox: 0xf6f2ea, seam: 0xb06aff, gold: 0xf2c84a,
  core: [0xffffff, 0xfff0a0, 0xffa030, 0xff5a1a] };
// his body (x size): how high he floats, torso, neck, arms, blades (lower pairs shorter), shoulder offsets per pair
const BODY = { float: 42, hip: 52, torso: 42, neck: 30, upper: 24, fore: 22, blade: [76, 68, 60], pairY: [-2, 12, 26], side: 9 };
// THE STANCES: [upper arm, forearm, blade] per arm (0 = straight down, + = the way he faces; arms 0/2/4 in front, 1/3/5 behind)
const STANCE = {
  wheel: [[2.5, 2.8, 3.0], [-2.5, -2.8, -3.0], [1.6, 1.9, 2.1], [-1.6, -1.9, -2.1], [0.8, 1.1, 1.3], [-0.8, -1.1, -1.3]],
  guard: [[2.0, 2.2, 2.3], [1.7, 1.9, 2.6], [1.4, 1.6, 1.7], [1.1, 1.4, 2.0], [0.9, 1.2, 1.2], [0.6, 1.0, 1.5]],
  raise: [[2.9, 3.0, 3.1], [-2.9, -3.0, -3.0], [2.6, 2.8, 2.9], [-2.6, -2.8, -2.9], [2.2, 2.6, 2.8], [-2.2, -2.6, -2.8]],
  thrust: [[1.6, 1.6, 1.6], [1.3, 1.5, 1.5], [1.5, 1.6, 1.7], [1.2, 1.5, 1.6], [1.4, 1.5, 1.8], [1.1, 1.4, 1.7]],
  plunge: [[0.5, 0.15, 0.05], [-0.5, -0.15, -0.05], [0.7, 0.25, 0.1], [-0.7, -0.25, -0.1], [0.9, 0.35, 0.15], [-0.9, -0.35, -0.15]],
  cross: [[2.4, 2.0, 0.9], [-1.0, -0.6, 2.6], [2.2, 1.6, 0.6], [-0.8, -0.5, 2.4], [1.8, 1.3, 0.5], [-0.6, -0.3, 2.2]],
};
// ROKUDOU SENPU: wind-up, glide speed, passes across the roof, the wheel's reach, how often it hits, its hits
const WHIRL = { wind: 38, speed: 6, passes: 2, r: 74, tick: 8, hit: [6, [60, 4.4, 0.45]], end: [12, [50, 6.4, 0.9]] };
// SENJIN: rise, volleys of `n` crescents (by tier), the gap between volleys, their speed, how wide each volley fans
const SENJIN = { rise: 30, volleys: [3, 3, 4], gap: 24, n: 6, speed: 6.2, spread: 0.9, r: 12, hit: [6, [50, 4.4, 0.55]] };
// SIX GRAVES: wind-up, how many blades rise, how far apart, frames between them, each one's warning and rise, its size, its hit
const IMPALE = { wind: 34, n: 7, step: 62, every: 8, warn: 24, up: 22, w: 26, h: 128, hit: [12, [85, 6, 0.85]] };
// SIX-CROSS: how many times (by tier), the melt, the warning behind you, the cut, its reach, its hit
const XCUT = { n: [2, 2, 3], melt: 16, warn: 26, cut: 10, behind: 70, r: 78, hit: [13, [45, 6.2, 0.9]] };
// MASK HALO: charge, how many beams (by tier), the lock-on, how long they fire, their width, their hit
const HALO = { charge: 44, n: [4, 5, 6], lock: 24, fire: 30, w: 9, hit: [9, [60, 5, 0.6]] };
// HIS FINISHER (frames): blink in, the seal, his lines, vanish, the six cuts, ZAN, the burst, the end
const EXEC = { n: 270, blink: 18, seal: 30, l1: 46, l2: 86, l3: 128, raise: 140, vanish: 152, cuts: [166, 172, 178, 184, 190, 196], zan: 214, burst: 228 };
// HIS DEATH (frames): shaking, each arm snapping off, the mask splitting, melting, his lines
const SDIE = { n: 440, arms: [56, 76, 96, 116, 136, 156], split: 184, melt: [198, 292], man: 246,
  lines: [[30, '...SIX BLADES...', 70], [120, '...AND YOU BROKE EVERY ONE.', 80], [300, '...NOT BAD, HUNTER.', 70], [372, 'THE ROOF\'S YOURS. FOR TONIGHT.', 60]] };
// the ten masks in his halo
// his six demon blades, one per arm: their shape (wave / saw / fork / bone / zig / hook) and the tint down the edge
const BLADES = [{ wave: true, tint: 0xff5a2a }, { saw: true, tint: 0xb06aff }, { fork: true, tint: 0xff2a5a }, { bone: true, tint: 0xffa040 }, { zig: true, tint: 0x5ab8ff }, { hook: true, tint: 0xff3a3a }];
const HALO_MASKS = ['fox', 'shark', 'oni', 'tengu', 'kumo', 'hollow', 'raijin', 'doku', 'yami', 'hlb'];

/** ROKUJIN, THE SIX-BLADED: his look, moves, finisher and death. */
export class KagariShura {
  /** His demon state (made on first use): the arms (eased angles), their targets, spin, the halo, trails and effects. */
  shuFx() {
    if (!this.shu) {
      this.shu = { arms: STANCE.wheel.map(([u, f, s]) => ({ u, f, s })), tgt: 'wheel', spin: 0, grow: 1, halo: 0, trail: [[], [], [], [], [], []],
        cuts: [], spikes: [], beams: [], ink: [], gone: [false, false, false, false, false, false], crack: 0, melt: 0, fade: 1, haloOff: false, puddle: 0 };
    }
    return this.shu;
  }
  /** His moves as ROKUJIN (more of them once THE CORE IS EXPOSED). */
  shuraPattern() { return this.low ? ['xcut', 'whirl', 'swords', 'senjin', 'impale', 'halo', 'beam', 'xcut'] : ['whirl', 'senjin', 'swords', 'impale', 'xcut', 'halo', 'beam']; }
  /** Eases his six arms toward a stance (k = how fast). */
  shuraStance(name, k = 0.15) { const S = this.shuFx(), T = STANCE[name]; S.tgt = name; S.arms.forEach((A, i) => { A.u = lerp(A.u, T[i][0], k); A.f = lerp(A.f, T[i][1], k); A.s = lerp(A.s, T[i][2], k); }); }

  /**
   * His skeleton as ROKUJIN in world space, shaped like the man's (so the hurt boxes, the CLASH, the CORE BEAM and the
   * afterimages work unchanged): hips (floating), chest, head, the two top arms as s1/e1/h1 and s2/e2/h2, the robe's
   * end on the floor as the 'feet' - plus `arms`: all six (shoulder, elbow, hand, blade tip, blade direction).
   */
  shuraJoints() {
    const K = this.k, S = this.shuFx(), d = K.dir, sc = K.size, g = S.grow, bob = Math.sin(this.t * 0.05) * 4 * sc;
    const add = (a, v) => ({ x: a.x + v.x, y: a.y + v.y }), down = (a, l) => ({ x: Math.sin(a) * d * l, y: Math.cos(a) * l });
    const hip = { x: K.x, y: K.y + K.sink - BODY.hip - (BODY.float * sc + bob) * g * (1 - S.melt) };
    const lean = (K.p && K.p.lean || 0) * 0.3;
    const chest = { x: hip.x + d * (6 + lean * 20) * sc, y: hip.y - BODY.torso * sc * (1 - S.melt * 0.6) };
    const head = { x: chest.x + d * 5 * sc + Math.sin(this.t * 0.03) * 1.5, y: chest.y - BODY.neck * sc };
    const arms = S.arms.map((A, i) => {
      const p = i >> 1, back = i & 1, ag = clamp(g * 1.7 - i * 0.12, 0, 1), sp = S.spin;
      const s = { x: chest.x + (back ? -d : d) * BODY.side * sc, y: chest.y + BODY.pairY[p] * sc };
      const e = add(s, down(A.u + sp, BODY.upper * sc * ag)), h = add(e, down(A.f + sp, BODY.fore * sc * ag));
      const sv = down(A.s + sp, 1), L = BODY.blade[p] * sc * ag;
      return { s, e, h, sv, tip: { x: h.x + sv.x * L, y: h.y + sv.y * L }, L, back, p, ag };
    });
    const ft = { x: hip.x - d * 8 * sc, y: K.y };
    const a0 = arms[0], a1 = arms[1];
    return { hip, chest, head, s1: a0.s, e1: a0.e, h1: a0.h, s2: a1.s, e2: a1.e, h2: a1.h, kn1: { x: hip.x, y: (hip.y + K.y) / 2 }, ft1: ft, kn2: { x: hip.x - d * 4, y: (hip.y + K.y) / 2 }, ft2: ft,
      sv: { x: a0.sv.x, y: a0.sv.y }, tip: a0.tip, arms };
  }
  /** At rest as ROKUJIN: he floats, the six blades fanned behind him like a wheel, breathing. */
  shuraIdle() { const S = this.shuFx(); S.spin = lerp(S.spin, 0, 0.1); this.shuraStance('wheel', 0.08); S.arms.forEach((A, i) => { A.s += Math.sin(this.t * 0.06 + i) * 0.01; }); }
  /** The transformation's growth (0..1): the arms tear out one after another, the halo kindles. */
  shuraGrow(g) { const S = this.shuFx(); S.grow = g; S.halo = g; S.melt = 0; S.fade = 1; S.gone.fill(false); S.haloOff = false; S.crack = 0; }
  /** Clears his flying cuts, rising blades and beams (a cutscene, a clear). */
  shuraClear() { const S = this.shu; if (!S) return; S.cuts = []; S.spikes = []; S.beams = []; S.swords = []; S.spin = 0; S.ring = null; }

  // ---------------------------------------------------------------- his moves
  start_whirl(match, a) { this.countUp('whirl'); a.pass = 0; this.faceTo(this.nearest(match, this.k.x)); sfx('shing', 0.8, 0.6); this.word('ROKUDOU SENPU!', '#ff3a3a'); }
  /** ROKUDOU SENPU: the blades fan out and start to turn, faster and faster, into a wheel of steel; he sweeps the roof with it and back. */
  atk_whirl(match, a, out) {
    const K = this.k, S = this.shuFx(), t = a.t, w = this.sp(WHIRL.wind), j = this.joints();
    if (t < w) { this.shuraStance('wheel', 0.15); S.spin += 0.02 + (t / w) * 0.35; S.ring = { x: j.chest.x, y: j.chest.y, r: WHIRL.r * K.size * (t / w), k: t / w }; if (t % 8 === 0) sfx('whoosh', 0.4, 0.6 + t / w); return false; }
    S.spin += 0.5; S.ring = { x: j.chest.x, y: j.chest.y, r: WHIRL.r * K.size, k: 1 };
    if (t % 6 === 0) sfx('whoosh', 0.6, 1.2);
    const r = WHIRL.r * K.size, end = K.dir > 0 ? 240 : -240;
    K.x = clamp(K.x + K.dir * WHIRL.speed, -252, 252); this.ghost(0xff3a3a); this.speedLines = 4;
    if (t % WHIRL.tick === 0) out.push(this.bhit('wh' + a.id + '_' + t, j.chest.x - r, j.chest.y - r, j.chest.x + r, j.chest.y + r, ...WHIRL.hit, { radial: true }));
    if ((K.dir > 0 && K.x >= end) || (K.dir < 0 && K.x <= end)) {
      a.pass++; K.dir = -K.dir; sfx('clang', 0.7, 0.7); match.shake(4, 6);
      if (a.pass >= WHIRL.passes) { out.push(this.bhit('whe' + a.id, j.chest.x - r, j.chest.y - r, j.chest.x + r, j.chest.y + r, ...WHIRL.end, { radial: true })); S.ring = null; a.st = 'done'; a.t0 = t; }
    }
    if (a.st === 'done') { S.spin = lerp(S.spin, Math.round(S.spin / (Math.PI * 2)) * Math.PI * 2, 0.2); return t - a.t0 > 30; }
    return false;
  }
  start_senjin(match, a) { this.countUp('senjin'); a.v = 0; this.word('SENJIN!', '#ff3a3a'); sfx('shing', 0.9, 0.5); }
  /** SENJIN - A THOUSAND BLADES: he rises over the roof and every arm cuts the air - volleys of crescent cuts fan out and converge on you. */
  atk_senjin(match, a, out) {
    const K = this.k, S = this.shuFx(), t = a.t, r = this.sp(SENJIN.rise), g = this.sp(SENJIN.gap), tier = this.tierK();
    if (t <= r) { K.y = lerp(K.y, -70, 0.1); this.shuraStance('raise', 0.15); return false; }
    const f = t - r, n = SENJIN.volleys[tier];
    if (f % g === 0 && a.v < n) {
      a.v++; const j = this.joints(), tg = this.nearest(match, K.x), tx = tg ? tg.x : 0, ty = tg ? tg.y - 24 : -20;
      this.shuraStance(a.v % 2 ? 'cross' : 'thrust', 1);
      for (let i = 0; i < SENJIN.n; i++) {
        const A = j.arms[i], base = Math.atan2(ty - A.tip.y, tx - A.tip.x) + (i / (SENJIN.n - 1) - 0.5) * SENJIN.spread * (a.v % 2 ? 1 : -1) * 0.5;
        S.cuts.push({ x: A.tip.x, y: A.tip.y, vx: Math.cos(base) * SENJIN.speed, vy: Math.sin(base) * SENJIN.speed, a: base, id: this.sid('sen'), t: 0 });
        this.arc(A.h.x, A.h.y, 30 * K.size, -1.2, 1.2, 0xff3a3a);
      }
      sfx('slash', 1, 0.7 + a.v * 0.08); sfx('shing', 0.6, 1.2); match.shake(3, 4);
    } else if (f % g > 10) this.shuraStance('raise', 0.12);
    if (a.v >= n && f > n * g + 20) { K.y = lerp(K.y, 0, 0.15); if (K.y > -2) { K.y = 0; return true; } }
    return false;
  }
  start_impale(match, a) { this.countUp('impale'); this.faceTo(this.nearest(match, this.k.x)); a.n = 0; this.word('SIX GRAVES', '#ff3a3a'); }
  /** SIX GRAVES: he raises all six blades and drives them into the roof - then a line of ink blades bursts up out of it, one after another, marching at you. */
  atk_impale(match, a, out) {
    const K = this.k, S = this.shuFx(), t = a.t, w = this.sp(IMPALE.wind);
    if (t < w * 0.6) { this.shuraStance('raise', 0.2); K.y = lerp(K.y, -30, 0.1); return false; }
    if (t < w) { this.shuraStance('plunge', 0.35); K.y = lerp(K.y, 0, 0.3); return false; }
    if (t === w) { sfx('bighit', 1, 0.4); sfx('clang', 0.9, 0.5); match.shake(12, 14); this.impact(K.x, 0); this.debrisBurst(match, K.x, 0xff3a3a); }
    this.shuraStance('plunge', 0.2);
    const f = t - w;
    if (f % IMPALE.every === 0 && a.n < IMPALE.n) {
      a.n++; const x = clamp(K.x + K.dir * (40 + a.n * IMPALE.step * 0.9), -275, 275);
      S.spikes.push({ x, t: 0, warn: this.sp(IMPALE.warn), id: this.sid('imp'), lean: (Math.random() - 0.5) * 0.4 });
    }
    return f > IMPALE.n * IMPALE.every + IMPALE.warn + IMPALE.up + 40;
  }
  start_xcut(match, a) { this.countUp('xcut'); a.n = 0; a.st = 'melt'; a.t0 = 0; }
  /** SIX-CROSS: he melts into a splash of ink, a red seal blooms behind you, he reforms there and cuts three X's at once with all six blades. */
  atk_xcut(match, a, out) {
    const K = this.k, S = this.shuFx(), t = a.t, f = t - a.t0, tier = this.tierK();
    if (a.st === 'melt') {
      if (f === 1) { S.ink.push({ x: K.x, y: this.joints().chest.y, t: 0 }); sfx('whoosh', 0.8, 0.5); }
      K.alpha = Math.max(0, 1 - f / XCUT.melt);
      if (f >= XCUT.melt) { K.hidden = true; const tg = this.nearest(match, K.x); a.tx = tg ? clamp(tg.x - (tg.facing || 1) * XCUT.behind, -250, 250) : 0; a.ty = tg ? Math.min(0, tg.y) : 0; a.st = 'warn'; a.t0 = t; }
      return false;
    }
    if (a.st === 'warn') {
      const tg = this.nearest(match, a.tx); if (tg && f < XCUT.warn * 0.6) { a.tx = clamp(lerp(a.tx, tg.x - (tg.facing || 1) * XCUT.behind, 0.2), -250, 250); a.ty = Math.min(0, tg.y); }
      this.mark = { x: a.tx, k: f / this.sp(XCUT.warn), col: 0xff2a3a }; if (a.ty < -10) this.mark = null; a.seal = { x: a.tx, y: a.ty, k: f / this.sp(XCUT.warn) };
      if (f >= this.sp(XCUT.warn)) { K.hidden = false; K.alpha = 1; K.x = a.tx; K.y = a.ty; this.faceTo(tg); S.ink.push({ x: K.x, y: this.joints().chest.y, t: 0 }); a.st = 'cut'; a.t0 = t; a.seal = null; this.mark = null; this.shuraStance('raise', 1); sfx('shing', 1, 0.6); }
      return false;
    }
    if (a.st === 'cut') {
      const j = this.joints(), r = XCUT.r * K.size;
      if (f === 2) {
        this.shuraStance('cross', 1); sfx('slash', 1, 0.5); sfx('slash', 0.8, 0.8); match.shake(8, 8); this.impact(j.chest.x + K.dir * 40, j.chest.y + 20);
        const cx = j.chest.x + K.dir * 44 * K.size, cy = j.chest.y + 26 * K.size;
        out.push(this.bhit('xc' + a.id + a.n, cx - r, cy - r, cx + r, cy + r, ...XCUT.hit, { dirX: K.dir }));
        for (let i = 0; i < 3; i++) { this.arcs.push({ line: false, x: cx, y: cy - 20 + i * 20, r: r * (0.8 + i * 0.15), a0: -0.9, a1: 0.9, col: 0xff3a3a, life: 14 }); this.arcs.push({ x: cx, y: cy - 20 + i * 20, r: r * (0.8 + i * 0.15), a0: 0.9, a1: -0.9, col: 0xffffff, life: 14 }); }
        this.word(['SHAN!', 'ZAN!', 'SHIN!'][a.n % 3], '#ffffff');
      }
      if (f > XCUT.cut + 18) {
        a.n++;
        if (a.n >= XCUT.n[tier]) return true;
        a.st = 'melt'; a.t0 = t;
      }
      return false;
    }
    return true;
  }
  start_halo(match, a) { this.countUp('halo'); sfx('limitready', 0.6, 0.6); this.word('MASK HALO', '#b06aff'); }
  /** MASK HALO: his halo spins up and the ten masks on it lock onto spots on the roof (one on you) - lines, then beams from their eyes. */
  atk_halo(match, a, out) {
    const K = this.k, S = this.shuFx(), t = a.t, c = this.sp(HALO.charge), tier = this.tierK(), j = this.joints();
    this.shuraStance('guard', 0.1);
    if (t < c) { S.haloSpin = (S.haloSpin || 0) + 0.02 + t / c * 0.12; if (t % 10 === 0) sfx('buzz', 0.3, 0.5 + t / c); return false; }
    if (t === c) {
      const tg = this.nearest(match, K.x), n = HALO.n[tier];
      for (let i = 0; i < n; i++) {
        const q = (i / n) * Math.PI * 2 + S.halo * 0 + (this.t * 0.01), r = 52 * K.size, sx = j.head.x + Math.cos(q) * r, sy = j.head.y + Math.sin(q) * r;
        const tx = i === 0 && tg ? tg.x : clamp((Math.random() * 2 - 1) * 250, -260, 260), ty = i === 0 && tg ? tg.y - 20 : (Math.random() < 0.3 ? -130 : -12);
        S.beams.push({ sx, sy, tx, ty, t: 0, lock: this.sp(HALO.lock) + i * 4, fire: HALO.fire, id: this.sid('halo'), m: HALO_MASKS[i % HALO_MASKS.length] });
      }
      sfx('laser', 0.6, 0.6);
    }
    return t > c + this.sp(HALO.lock) + 6 * 4 + HALO.fire + 20;
  }
  /** Difficulty tier 0-2. */
  tierK() { return Math.min(2, (this.boss && this.boss.cfg && this.boss.cfg.tier) || 0); }

  /** Moves his flying cuts, the rising blades, the halo's beams and the ink splashes; pushes their hits. */
  stepShura(match, out) {
    const S = this.shu; if (!S) return;
    this.stepSwords(match, out);
    for (const c of S.cuts) {
      c.t++; c.x += c.vx; c.y += c.vy;
      out.push(this.bhit(c.id, c.x - SENJIN.r, c.y - SENJIN.r, c.x + SENJIN.r, c.y + SENJIN.r, ...SENJIN.hit, { dirX: Math.sign(c.vx) || 1 }));
      if (c.y > 4 || Math.abs(c.x) > 620 || c.y < -500 || c.t > 160) { c.dead = true; if (c.y > 0) match.particles.push({ x: c.x, y: -2, vx: 0, vy: -1, life: 12, color: 0xff3a3a, size: 3 }); }
    }
    S.cuts = S.cuts.filter((c) => !c.dead);
    for (const p of S.spikes) {
      p.t++;
      if (p.t === p.warn) { sfx('shing', 0.7, 0.7 + Math.random() * 0.3); this.debrisBurst(match, p.x, 0xff3a3a); match.shake(3, 4); }
      if (p.t >= p.warn && p.t < p.warn + IMPALE.up + 16) { const h = IMPALE.h * Math.min(1, (p.t - p.warn) / 5); out.push(this.bhit(p.id, p.x - IMPALE.w, -h, p.x + IMPALE.w, 0, ...IMPALE.hit, { dirX: Math.sign(p.x - this.k.x) || 1 })); }
      if (p.t > p.warn + IMPALE.up + 40) p.dead = true;
    }
    S.spikes = S.spikes.filter((p) => !p.dead);
    for (const b of S.beams) {
      b.t++;
      if (b.t === b.lock) sfx('laser', 0.6, 1.1);
      if (b.t >= b.lock && b.t < b.lock + b.fire) {
        const dx = b.tx - b.sx, dy = b.ty - b.sy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
        for (let i = 1; i <= Math.ceil(L / 30) + 3; i++) { const x = b.sx + ux * i * 30, y = b.sy + uy * i * 30; if (y > 6) break; out.push(this.bhit(b.id, x - HALO.w, y - HALO.w, x + HALO.w, y + HALO.w, ...HALO.hit, { dirX: Math.sign(ux) || 1 })); }
      }
      if (b.t > b.lock + b.fire) b.dead = true;
    }
    S.beams = S.beams.filter((b) => !b.dead);
    for (const k of S.ink) k.t++; S.ink = S.ink.filter((k) => k.t < 30);
    if (this.boss && !this.boss.atk) S.ring = null;
    if (this.k.form === 'kaiju' && this.t % 5 === 0 && S.grow > 0.5 && !this.k.hidden) {   // ink drips off him, embers off the halo
      const j = this.joints();
      match.particles.push({ x: j.hip.x + (Math.random() - 0.5) * 30, y: j.hip.y + 10, vx: (Math.random() - 0.5) * 0.4, vy: 0.5, life: 30, color: INK, size: 3, grav: 0.12 });
      if (!S.haloOff) { const q = Math.random() * Math.PI * 2, r = 52 * this.k.size; match.particles.push({ x: j.head.x + Math.cos(q) * r, y: j.head.y + Math.sin(q) * r, vx: 0, vy: -0.8, life: 22, color: SC.halo2, size: 2, grav: -0.02 }); }
    }
  }

  // ---------------------------------------------------------------- his look
  /** Draws ROKUJIN (back to front): the halo, the back arms, the ink robe, the torso and its core, the fused mask, the front arms; trails. */
  drawShura(g, flash, t) {
    const K = this.k, S = this.shuFx(), j = this.joints(), d = K.dir, sc = K.size, A = K.alpha * S.fade;
    if (A < 0.02) return;
    g.fillStyle(SC.crack, 0.06 * A); g.fillEllipse(j.chest.x, j.chest.y, 170 * sc, 220 * sc);
    if (!S.haloOff && S.halo > 0) this.drawShuraHalo(g, j.head, sc, S.halo * A, t);
    for (let i = 1; i < 6; i += 2) if (!S.gone[i]) this.drawShuraArm(g, j.arms[i], sc, A, t, i);
    this.drawShuraRobe(g, j, sc, A, t);
    this.drawShuraTorso(g, j, sc, A, t, flash);
    this.drawShuraHead(g, j.head, d, sc, A, t);
    for (let i = 0; i < 6; i += 2) if (!S.gone[i]) this.drawShuraArm(g, j.arms[i], sc, A, t, i);
    j.arms.forEach((a, i) => {                                                                  // blade trails: a red ribbon behind any blade moving fast
      const T = S.trail[i]; T.push({ x: a.tip.x, y: a.tip.y, hx: a.h.x, hy: a.h.y }); if (T.length > 6) T.shift();
      if (S.gone[i] || T.length < 2) return;
      const fast = Math.hypot(T[T.length - 1].x - T[0].x, T[T.length - 1].y - T[0].y) > 40;
      if (!fast) return;
      for (let k = 1; k < T.length; k++) { const p = T[k - 1], q = T[k], al = k / T.length * 0.5 * A; g.fillStyle(k === T.length - 1 ? 0xffffff : SC.edge, al); g.fillTriangle(p.x, p.y, q.x, q.y, lerp(q.hx, q.x, 0.4), lerp(q.hy, q.y, 0.4)); }
    });
  }
  /** The burning halo behind his head: a ring of fire with the ten masks riding it round, turning. */
  drawShuraHalo(g, h, sc, a, t) {
    const S = this.shu, r = 52 * sc, spin = (S.haloSpin || 0) + t * 0.006;
    g.lineStyle(10 * sc, SC.halo, 0.25 * a); g.strokeCircle(h.x, h.y, r); g.lineStyle(4 * sc, SC.halo2, 0.8 * a); g.strokeCircle(h.x, h.y, r); g.lineStyle(1.5, 0xffffff, 0.7 * a); g.strokeCircle(h.x, h.y, r - 1); g.lineStyle(0);
    for (let i = 0; i < 14; i++) { const q = spin * 1.5 + i / 14 * Math.PI * 2, x = h.x + Math.cos(q) * r, y = h.y + Math.sin(q) * r; this.flame(g, x, y, 4 * sc * a, (10 + Math.sin(t * 0.3 + i) * 4) * sc * a, t + i * 5, i % 2 ? SC.halo : SC.halo2); }
    HALO_MASKS.forEach((m, i) => { const q = spin + i / HALO_MASKS.length * Math.PI * 2; if (a > 0.3) this.drawMask(g, m, h.x + Math.cos(q) * r, h.y + Math.sin(q) * r, 0.85 * sc * Math.min(1, a), 1, q + Math.PI / 2, S.crack > 0.5); });
  }
  /** One arm and its katana: a black arm cut with red veins, a clawed hand, a gold guard, a black blade with a red-hot edge and a glint. */
  drawShuraArm(g, A, sc, a, t, i) {
    if (A.ag <= 0.01) return;
    const back = A.back, skin = back ? 0x0a0810 : SC.skin, w = (back ? 7 : 8) * sc;
    this.limb(g, A.s, A.e, w * 1.1, skin); this.limb(g, A.e, A.h, w, skin);
    g.lineStyle(1.5, SC.crack, (back ? 0.5 : 0.9) * a); g.lineBetween(A.s.x, A.s.y + 2, A.e.x, A.e.y); g.lineBetween(A.e.x, A.e.y + 1, A.h.x, A.h.y); g.lineStyle(0);
    g.fillStyle(SC.crack, 0.9 * a); g.fillCircle(A.e.x, A.e.y, 2 * sc);
    if (A.L < 2) return;
    this.drawDemonBlade(g, A.h, A.sv, A.L, sc, a, t, i, back, false);
  }
  /**
   * One of his six DEMON BLADES - each arm's is its own (`BLADES[i % 6]`): a black blade whose shape comes from its
   * edge / spine profile (wave = a flamberge, saw = a serrated spine, fork = a split tip, bone = a spine of knuckles,
   * zig = a lightning-bolt edge, hook = a curved cleaver), a red-hot edge, glowing runes that pulse down the flat in
   * turn, black fire licking off it, red lightning crackling now and then, a DEMON EYE for a guard (it looks around and
   * blinks), a wrapped grip and a chain with a little bell swinging off the pommel. `h` = the hand, `sv` = which way the
   * blade points, `L` = its length; `lite` (the thirty thrown swords) skips the fire, lightning and chain.
   */
  drawDemonBlade(g, h, sv, L, sc, a, t, i, back, lite) {
    const B = BLADES[i % BLADES.length], nx = -sv.y, ny = sv.x, bw = 6.8 * sc, N = 12, da = back ? 0.65 : 1;
    const C = (u) => { const bend = B.hook ? u * u * bw * 2.6 : 0; return { x: h.x + sv.x * (5 * sc + u * L) - nx * bend, y: h.y + sv.y * (5 * sc + u * L) - ny * bend }; };
    const edgeW = (u) => { const taper = bw * (1 - u * 0.85); if (B.wave) return taper + Math.sin(u * Math.PI * 6) * bw * 0.35; if (B.zig) return taper + (Math.floor(u * N) % 2 ? bw * 0.55 : -bw * 0.15); if (B.hook) return taper * 1.6; return taper; };
    const spineW = (u) => { const base = bw * 0.45 * (1 - u * 0.7); if (B.saw) return base + (Math.floor(u * N * 1.5) % 2 ? bw * 0.6 : 0); if (B.fork && u > 0.72) return base + bw * 1.1 * (u - 0.72) / 0.28; return base; };
    const edge = [], spine = [];
    for (let k = 0; k <= N; k++) { const u = k / N, c = C(u); edge.push({ x: c.x + nx * edgeW(u), y: c.y + ny * edgeW(u) }); spine.push({ x: c.x - nx * spineW(u), y: c.y - ny * spineW(u) }); }
    const tip = C(1.06), tipF = B.fork ? C(0.98) : null;
    const pts = [...edge, tip, ...(tipF ? [{ x: tipF.x - nx * bw * 1.4, y: tipF.y - ny * bw * 1.4 }, C(0.86)] : []), ...spine.reverse()];
    // the aura: red heat round the whole blade, pulsing
    const pul = 0.6 + 0.4 * Math.sin(t * 0.15 + i);
    g.fillStyle(SC.edge, 0.16 * pul * a * da); g.fillPoints(pts.map((p) => { const c = C(0.5); return { x: c.x + (p.x - c.x) * 1.35, y: c.y + (p.y - c.y) * 1.35 }; }), true);
    this.poly(g, pts, back ? 0x120a14 : 0x161018, a);
    g.fillStyle(0x4a4252, 0.9 * a * da); g.fillPoints([...spine.slice().reverse().slice(1, N - 1).map((p, k) => { const c = C((k + 1) / N); return { x: lerp(p.x, c.x, 0.45), y: lerp(p.y, c.y, 0.45) }; }), C(0.9), C(0.1)], true);   // the blade's steel flat
    g.fillStyle(B.tint, 0.75 * a * da); g.fillPoints([...edge.slice(0, N), ...edge.slice(0, N).reverse().map((p, k) => { const c = C(1 - k / N); return { x: lerp(p.x, c.x, 0.5), y: lerp(p.y, c.y, 0.5) }; })], true);
    g.lineStyle(2.4 * sc, SC.edge, a * da); for (let k = 1; k < edge.length; k++) g.lineBetween(edge[k - 1].x, edge[k - 1].y, edge[k].x, edge[k].y); g.lineBetween(edge[N].x, edge[N].y, tip.x, tip.y);
    g.lineStyle(1, 0xffd0a0, 0.8 * pul * a * da); for (let k = 2; k < edge.length; k += 2) g.lineBetween(edge[k - 1].x, edge[k - 1].y, edge[k].x, edge[k].y); g.lineStyle(0);
    if (B.bone) for (let k = 1; k < N; k += 2) { const c = C(k / N); g.fillStyle(0xd8ccb0, a * da); g.fillCircle(c.x - nx * bw * 0.5, c.y - ny * bw * 0.5, 1.8 * sc); }
    for (let k = 0; k < 5; k++) {                                                             // the runes, lit one after another down the flat
      const u = 0.16 + k * 0.15, c = C(u), on = (Math.floor(t / 6) + i) % 5 === k ? 1 : 0.35, rs = 1.6 * sc;
      g.lineStyle(1.2, k % 2 ? 0xff4a2a : 0xffa040, on * a * da);
      g.lineBetween(c.x - sv.x * rs, c.y - sv.y * rs, c.x + sv.x * rs, c.y + sv.y * rs); g.lineBetween(c.x + nx * rs * (k % 2 ? 1 : -1), c.y + ny * rs * (k % 2 ? 1 : -1), c.x, c.y);
    }
    g.lineStyle(0);
    const gl = (t * 0.03 + i * 0.37) % 1; if (gl < 0.25 && !back) { const c = C(gl / 0.25); g.fillStyle(0xffffff, 0.95 * a); g.fillCircle(c.x + nx * bw * 0.7, c.y + ny * bw * 0.7, 2 * sc); g.fillStyle(0xffffff, 0.4 * a); g.fillCircle(c.x + nx * bw * 0.7, c.y + ny * bw * 0.7, 4 * sc); }
    if (!lite) {
      for (let k = 0; k < 3; k++) { const u = 0.3 + k * 0.25, c = C(u); this.flame(g, c.x - nx * spineW(u), c.y - ny * spineW(u), 3.5 * sc, (10 + Math.sin(t * 0.3 + k + i) * 3) * sc, t + i * 9 + k * 5, k % 2 ? INK : 0x3a0610); }   // black fire off the spine
      const z = (t + i * 17) % 50;
      if (z < 4) {                                                                          // red lightning crackling off it
        let p = C(0.3 + ((i * 7 + Math.floor(t / 50)) % 5) * 0.12); g.lineStyle(1.5, z < 2 ? 0xffffff : 0xff3a3a, a);
        for (let k = 0; k < 4; k++) { const q = { x: p.x + nx * (6 + k * 3) * sc * (k % 2 ? 1 : 0.4) + sv.x * (k - 1.5) * 4, y: p.y + ny * (6 + k * 3) * sc * (k % 2 ? 1 : 0.4) + sv.y * (k - 1.5) * 4 }; g.lineBetween(p.x, p.y, q.x, q.y); p = q; }
        g.lineStyle(0);
      }
    }
    // the grip and the chain
    const end = { x: h.x - sv.x * 11 * sc, y: h.y - sv.y * 11 * sc };
    g.lineStyle(4.5 * sc, SC.wrap, a * da); g.lineBetween(end.x, end.y, h.x, h.y); g.lineStyle(1, 0x2a0a10, a * da);
    for (let k = 1; k < 4; k++) { const c = { x: lerp(end.x, h.x, k / 4), y: lerp(end.y, h.y, k / 4) }; g.lineBetween(c.x + nx * 2 * sc, c.y + ny * 2 * sc, c.x - nx * 2 * sc, c.y - ny * 2 * sc); }
    g.lineStyle(0);
    if (!lite) {
      let p = end; const sw = Math.sin(t * 0.09 + i * 1.3) * 0.6;
      for (let k = 0; k < 4; k++) { const q = { x: p.x + Math.sin(sw * (k + 1) * 0.4) * 4 * sc, y: p.y + 4 * sc }; g.lineStyle(1.5, 0x8a8494, a * da); g.strokeCircle(q.x, q.y, 1.4 * sc); p = q; }
      g.lineStyle(0); g.fillStyle(SC.tsuba, a * da); g.fillCircle(p.x, p.y + 2.5 * sc, 2.2 * sc); g.fillStyle(0x000000, a * da); g.fillRect(p.x - 0.5, p.y + 3 * sc, 1, 1.5 * sc);
    }
    // the guard: a demon's eye, looking about and blinking now and then
    const gx = h.x + sv.x * 3 * sc, gy = h.y + sv.y * 3 * sc, r = 5.2 * sc, blink = ((t + i * 41) % 150) < 6 ? 0.15 : 1;
    g.fillStyle(INK, a); g.fillEllipse(gx, gy, r * 2.6, r * 2.6); for (let k = 0; k < 6; k++) { const q = k / 6 * Math.PI * 2 + i; g.fillTriangle(gx + Math.cos(q - 0.25) * r, gy + Math.sin(q - 0.25) * r, gx + Math.cos(q + 0.25) * r, gy + Math.sin(q + 0.25) * r, gx + Math.cos(q) * r * 1.65, gy + Math.sin(q) * r * 1.65); }
    g.fillStyle(SC.tsuba, a); g.fillEllipse(gx, gy, r * 2, r * 2 * blink * 0.8);
    if (blink > 0.5) { const lk = Math.sin(t * 0.04 + i * 2), lx = gx + lk * r * 0.3 * this.k.dir, ly = gy + Math.cos(t * 0.05 + i) * r * 0.15; g.fillStyle(0xff2a2a, a); g.fillCircle(lx, ly, r * 0.55); g.fillStyle(0x000000, a); g.fillEllipse(lx, ly, r * 0.22, r * 0.9); g.fillStyle(0xffffff, 0.9 * a); g.fillCircle(lx + r * 0.2, ly - r * 0.25, 0.9 * sc); }
  }
  /** His lower body: a tattered robe of ink from the hips, dragging into smoke on the roof, red lining showing as it sways. */
  drawShuraRobe(g, j, sc, a, t) {
    const S = this.shu, hip = j.hip, floorY = this.k.y, d = this.k.dir, n = 9, w = 18 * sc;
    const top = [{ x: hip.x - w, y: hip.y - 6 * sc }, { x: hip.x + w, y: hip.y - 6 * sc }];
    const bottom = []; for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(hip.x + w * 1.4, hip.x - w * 1.6, u) - d * Math.sin(t * 0.05) * 6, y = floorY - 4 + Math.sin(t * 0.12 + i * 1.7) * 6 + (i % 2 ? -14 * sc : 0); bottom.push({ x: x - d * u * 10 * sc, y: Math.min(floorY, y) }); }
    g.fillStyle(SC.crack, 0.5 * a); g.fillPoints([top[1], ...bottom.map((p) => ({ x: p.x + 3, y: p.y - 3 })), top[0]], true);
    this.poly(g, [top[1], ...bottom, top[0]], 0x0a0810, a);
    g.lineStyle(1, SC.skin2, 0.8 * a); for (let i = 1; i < n; i += 2) g.lineBetween(hip.x + (i / n - 0.5) * w, hip.y, bottom[i].x, bottom[i].y - 4); g.lineStyle(0);
    g.fillStyle(INK, 0.4 * a); g.fillEllipse(hip.x, floorY, 110 * sc * (1 + S.melt), 14);                                             // the smoke pooling on the roof
    for (let i = 0; i < 5; i++) { const q = (t * 0.01 + i / 5) % 1; g.fillStyle(INK, 0.3 * (1 - q) * a); g.fillCircle(hip.x + (i - 2) * 22 * sc, floorY - q * 30, (6 + q * 10) * sc); }
  }
  /** His torso: lean, ink-black, ridged like ribs, split by glowing red cracks round the CORE in his chest (white-hot as it charges). */
  drawShuraTorso(g, j, sc, a, t, flash) {
    const d = this.k.dir, c = j.chest, h = j.hip;
    const pts = [{ x: c.x - 22 * sc, y: c.y - 6 * sc }, { x: c.x + 22 * sc, y: c.y - 6 * sc }, { x: c.x + 16 * sc, y: c.y + 18 * sc }, { x: h.x + 12 * sc, y: h.y - 4 }, { x: h.x - 12 * sc, y: h.y - 4 }, { x: c.x - 16 * sc, y: c.y + 18 * sc }];
    this.poly(g, pts, SC.skin, this.k.alpha * this.shu.fade);
    g.fillStyle(SC.skin2, 0.8 * a); g.fillTriangle(c.x + d * 4 * sc, c.y - 4 * sc, c.x + d * 20 * sc, c.y - 4 * sc, c.x + d * 12 * sc, c.y + 14 * sc);
    for (let i = 0; i < 4; i++) { const y = c.y + (8 + i * 7) * sc; g.lineStyle(1.5, SC.skin2, a); g.lineBetween(c.x - (16 - i * 2) * sc, y, c.x - 4 * sc, y + 3); g.lineBetween(c.x + 4 * sc, y + 3, c.x + (16 - i * 2) * sc, y); }
    g.lineStyle(0);
    for (let i = 0; i < 4; i++) { const q = -0.6 + i * 0.5 + Math.sin(t * 0.05) * 0.05, r = 20 * sc; g.lineStyle(1.5, SC.crack, (0.6 + 0.4 * Math.sin(t * 0.2 + i)) * a); g.lineBetween(c.x, c.y + 10 * sc, c.x + Math.cos(q) * r * (i % 2 ? 1 : -1), c.y + 10 * sc + Math.sin(q) * r); }
    g.lineStyle(0);
    const k = this.beam && this.beam.st === 'charge' ? this.beam.k : this.low ? 0.6 : 0.2, pul = 0.5 + 0.5 * Math.sin(t * 0.25), cr = (6 + k * 4 + pul * 1.5) * sc, cy = c.y + 10 * sc;
    g.fillStyle(SC.core[3], 0.35 * a); g.fillCircle(c.x, cy, cr * 2.2); g.fillStyle(SC.core[2], a); g.fillCircle(c.x, cy, cr * 1.3); g.fillStyle(SC.core[1], a); g.fillCircle(c.x, cy, cr); g.fillStyle(SC.core[0], a); g.fillCircle(c.x, cy, cr * 0.5);
    if (this.lowCracked) { g.lineStyle(2, INK, a); g.lineBetween(c.x - cr, cy - cr, c.x + cr * 0.3, cy); g.lineBetween(c.x + cr * 0.3, cy, c.x - cr * 0.2, cy + cr); g.lineStyle(0); }
    if (flash) { g.fillStyle(0xffffff, 0.4); g.fillCircle(c.x, cy, 50 * sc); }
  }
  /**
   * The FUSED MASK - all ten masks become his face: half red oni, half white fox, a violet seam down the middle; the
   * oni's ember eye, the fox's blue slit, the HOLLOW's eye standing open in his brow; oni horns, a crest of tengu
   * feathers, a shark's grin; his black hair streaming back like ink. Cracks spread across it as he dies.
   */
  drawShuraHead(g, h, d, sc, a, t) {
    const S = this.shu, s = sc * 1.2, P = (x, y) => ({ x: h.x + x * d * s, y: h.y + y * s });
    for (let i = 0; i < 5; i++) {                                                                // his hair, streaming back like ink
      const L = (26 + i * 6) * s, q = Math.sin(t * 0.08 + i) * 4, root = P(-4, -6 + i * 3);
      this.poly(g, [root, P(-4 - L / s * 0.5, -10 + i * 4 + q * 0.4), P(-4 - L / s, -2 + i * 5 + q), P(-4, 2 + i * 3)], i === 2 ? 0x7a1020 : INK, a);
    }
    for (let i = 0; i < 5; i++) this.poly(g, [P(-2, -12), P(-6 - i * 3, -26 - i * 2 + (i % 2) * 4), P(-1 - i * 2, -12)], i % 2 ? 0x15121c : 0x2a2434, a);   // the tengu crest
    this.poly(g, [P(4, -11), P(8, -24), P(14, -30), P(9, -20), P(7, -10)], SC.oni, a); g.fillStyle(SC.gold, a); g.fillTriangle(P(12, -27).x, P(12, -27).y, P(14, -30).x, P(14, -30).y, P(11, -24).x, P(11, -24).y);   // the oni horns
    this.poly(g, [P(-5, -11), P(-6, -23), P(-2, -30), P(-1, -20), P(-1, -10)], SC.oni, a);
    const face = [P(-11, -12), P(0, -14), P(11, -12), P(13, -2), P(10, 8), P(4, 14), P(-4, 14), P(-10, 8), P(-13, -2)];
    this.poly(g, face, SC.fox, a);
    g.fillStyle(SC.oni, a); g.fillPoints([P(0, -14), P(11, -12), P(13, -2), P(10, 8), P(4, 14), P(1, 14), P(2, 4), P(-1, -4)], true);
    g.fillStyle(SC.oni, a); g.fillTriangle(P(-9, -6).x, P(-9, -6).y, P(-4, -7).x, P(-4, -7).y, P(-7, 2).x, P(-7, 2).y);           // the fox's red markings
    g.lineStyle(2, SC.seam, a); const sm = [P(0, -14), P(-1, -4), P(2, 4), P(1, 14)]; for (let i = 1; i < sm.length; i++) g.lineBetween(sm[i - 1].x, sm[i - 1].y, sm[i].x, sm[i].y);
    g.lineStyle(5, SC.seam, 0.25 * a); for (let i = 1; i < sm.length; i++) g.lineBetween(sm[i - 1].x, sm[i - 1].y, sm[i].x, sm[i].y); g.lineStyle(0);
    const blink = (Math.floor(t / 90) % 7 === 0 && t % 90 < 6) ? 0.2 : 1;
    g.fillStyle(INK, a); g.fillPoints([P(3, -5), P(10, -6), P(9, -2), P(4, -2)], true); g.fillStyle(0xffa030, a); g.fillEllipse(P(7, -4).x, P(7, -4).y, 4 * s, 2.4 * s * blink);   // the oni's ember eye
    g.fillStyle(INK, a); g.fillPoints([P(-3, -5), P(-10, -7), P(-9, -2), P(-4, -2)], true); g.fillStyle(0x5ab8ff, a); g.fillEllipse(P(-7, -4).x, P(-7, -4).y, 4 * s, 1.4 * s * blink);   // the fox's blue slit
    g.fillStyle(INK, a); g.fillEllipse(P(0.5, -10).x, P(0.5, -10).y, 3.4 * s, 6 * s); g.fillStyle(SC.seam, a); g.fillEllipse(P(0.5, -10).x, P(0.5, -10).y, 2 * s, 4.6 * s * blink); g.fillStyle(0xffffff, a); g.fillCircle(P(0.5, -10).x, P(0.5, -10).y, 0.8 * s);   // the HOLLOW's eye
    g.fillStyle(SC.seam, 0.25 * a); g.fillCircle(P(0.5, -10).x, P(0.5, -10).y, 5 * s);
    g.fillStyle(INK, a); g.fillPoints([P(-7, 5), P(8, 4), P(6, 11), P(-5, 11)], true);                                              // the shark's grin
    g.fillStyle(0xf2f2f2, a); for (let i = 0; i < 6; i++) { const x0 = -6 + i * 2.4; g.fillTriangle(P(x0, 5).x, P(x0, 5).y, P(x0 + 2.2, 5).x, P(x0 + 2.2, 5).y, P(x0 + 1.1, 8).x, P(x0 + 1.1, 8).y); g.fillTriangle(P(x0 + 1, 11).x, P(x0 + 1, 11).y, P(x0 + 3, 11).x, P(x0 + 3, 11).y, P(x0 + 2, 8.5).x, P(x0 + 2, 8.5).y); }
    g.fillStyle(SC.crack, 0.4 * a); g.fillRect(P(-5, 8).x, P(-5, 8).y, 10 * s * d, 1);
    if (S.crack > 0) { g.lineStyle(2, 0xffffff, a); const cr = [[0, -14, -4, -6, 3, 2, -2, 14], [11, -12, 5, -4, 9, 6], [-12, -2, -5, 1, -8, 9]]; cr.forEach((L, i) => { if (S.crack > i * 0.3) for (let k = 2; k < L.length; k += 2) { const p = P(L[k - 2], L[k - 1]), q = P(L[k], L[k + 1]); g.lineBetween(p.x, p.y, q.x, q.y); } }); g.lineStyle(0); }
  }
  /** His moves' effects: flying cuts, rising ink blades with their warning cracks, the halo's lock lines and beams, the whirl's ring, the ink splashes, the X-cut's seal. */
  drawShuraFx(g, t) {
    const S = this.shu; if (!S) return;
    this.drawSwords(g, t);
    if (S.ring) { g.lineStyle(2, SC.edge, 0.3 + 0.5 * S.ring.k); g.strokeCircle(S.ring.x, S.ring.y, S.ring.r); g.lineStyle(0); }
    for (const c of S.cuts) {                                                                     // a crescent cut, turned along its flight
      const ca = Math.cos(c.a), sa = Math.sin(c.a), P = (u, v) => ({ x: c.x + u * ca - v * sa, y: c.y + u * sa + v * ca }), pts = [];
      for (let i = 0; i <= 8; i++) { const q = -1.2 + i * 0.3; pts.push(P(Math.cos(q) * 16, Math.sin(q) * 20)); }
      for (let i = 8; i >= 0; i--) { const q = -1.2 + i * 0.3; pts.push(P(Math.cos(q) * 9 - 4, Math.sin(q) * 14)); }
      g.fillStyle(SC.edge, 0.3); g.fillCircle(c.x, c.y, 18); this.poly(g, pts, SC.edge); const w0 = P(14, -6), w1 = P(14, 6); g.lineStyle(2, 0xffffff, 1); g.lineBetween(w0.x, w0.y, w1.x, w1.y); g.lineStyle(0);
      g.lineStyle(2, SC.edge, 0.4); g.lineBetween(c.x, c.y, c.x - c.vx * 4, c.y - c.vy * 4); g.lineStyle(0);
    }
    for (const p of S.spikes) {                                                                   // SIX GRAVES: a red crack, then a blade of ink bursts up
      if (p.t < p.warn) { const k = p.t / p.warn; g.fillStyle(SC.crack, 0.3 + 0.5 * k * (t % 4 < 2 ? 1 : 0.6)); g.fillRect(p.x - IMPALE.w * k, -3, IMPALE.w * 2 * k, 3); g.lineStyle(1, SC.crack2, k); g.lineBetween(p.x - 10, -1, p.x + 10, -1); g.lineStyle(0); continue; }
      const up = Math.min(1, (p.t - p.warn) / 5), out = p.t > p.warn + IMPALE.up + 16 ? 1 - (p.t - p.warn - IMPALE.up - 16) / 24 : 1, h = IMPALE.h * up * out, w = IMPALE.w, lx = p.lean * h;
      const blade = [{ x: p.x - w * 0.7, y: 0 }, { x: p.x + w * 0.7, y: 0 }, { x: p.x + w * 0.35 + lx, y: -h * 0.7 }, { x: p.x + lx, y: -h }, { x: p.x - w * 0.5 + lx * 0.7, y: -h * 0.6 }];
      g.fillStyle(SC.edge, 0.25 * out); g.fillPoints(blade.map((q) => ({ x: p.x + (q.x - p.x) * 1.8, y: q.y * 1.06 })), true);
      this.poly(g, blade, 0x2a1420); g.fillStyle(SC.steel2, 1); g.fillTriangle(p.x, 0, p.x + w * 0.7, 0, p.x + lx, -h);
      g.lineStyle(1.5, 0xffffff, 0.9 * out); g.lineBetween(p.x + w * 0.1, -4, p.x + lx, -h); g.lineStyle(3, SC.edge, 1); g.lineBetween(p.x + w * 0.7, 0, p.x + w * 0.35 + lx, -h * 0.7); g.lineBetween(p.x + w * 0.35 + lx, -h * 0.7, p.x + lx, -h); g.lineStyle(0);
      g.fillStyle(SC.crack, 0.3 * out); g.fillEllipse(p.x, 0, w * 4, 10);
    }
    for (const b of S.beams) {                                                                    // MASK HALO: a thin line locks, then a beam
      if (b.t < b.lock) { const k = b.t / b.lock; g.lineStyle(1, SC.seam, 0.3 + 0.6 * k * (t % 4 < 2 ? 1 : 0.5)); g.lineBetween(b.sx, b.sy, b.tx, b.ty); g.lineStyle(0); g.fillStyle(SC.seam, 0.3 * k); g.fillCircle(b.tx, b.ty, 10 * (1 - k) + 4); continue; }
      const k = 1 - (b.t - b.lock) / b.fire, dx = b.tx - b.sx, dy = b.ty - b.sy, L = Math.hypot(dx, dy) || 1, ex = b.sx + dx / L * (L + 400), ey = b.sy + dy / L * (L + 400);
      g.lineStyle(HALO.w * 2.6 * k, SC.seam, 0.4); g.lineBetween(b.sx, b.sy, ex, ey); g.lineStyle(HALO.w * k, 0xffffff, 0.95); g.lineBetween(b.sx, b.sy, ex, ey); g.lineStyle(0);
      g.fillStyle(0xffffff, 0.8 * k); g.fillCircle(b.sx, b.sy, 8 * k);
    }
    for (const k of S.ink) { const q = k.t / 30; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + i, r = 20 + q * 60; g.fillStyle(i % 3 ? INK : SC.crack, 0.8 * (1 - q)); g.fillCircle(k.x + Math.cos(a) * r, k.y + Math.sin(a) * r * 0.7, (8 - q * 6) * (1 + (i % 2))); } }
    const a = this.boss && this.boss.atk; if (a && a.name === 'xcut' && a.seal) this.drawSeal(g, a.seal.x, a.seal.y, 50 * (0.4 + 0.6 * a.seal.k), a.seal.k, t);
    if (S.exec) { const E = S.exec; if (E.seal > 0) this.drawSeal(g, E.f.x, E.f.y - 4, 70, E.seal, t); }
    if (S.puddle > 0) { g.fillStyle(INK, 0.7 * S.puddle); g.fillEllipse(S.px, -1, 180 * S.puddle, 16); g.fillStyle(SC.crack, 0.25 * S.puddle); g.fillEllipse(S.px, -2, 120 * S.puddle, 8); }
  }
  /** A red seal on the roof: two rings and six spokes (the six paths), turning. */
  drawSeal(g, x, y, r, k, t) {
    const q0 = t * 0.03;
    g.lineStyle(2, SC.crack, 0.8 * k); g.strokeEllipse(x, y, r * 2, r * 0.5); g.strokeEllipse(x, y, r * 1.5, r * 0.36);
    for (let i = 0; i < 6; i++) { const q = q0 + i / 6 * Math.PI * 2; g.lineBetween(x + Math.cos(q) * r * 0.75, y + Math.sin(q) * r * 0.18, x + Math.cos(q) * r, y + Math.sin(q) * r * 0.25); }
    g.lineStyle(0); g.fillStyle(SC.crack, 0.15 * k); g.fillEllipse(x, y, r * 2, r * 0.5);
  }

  // ---------------------------------------------------------------- HIS FINISHER: ROKUDOU - SIX PATHS
  /**
   * MatchScene.onKO asks first: is this the KO that ends the fight (the last player standing, on their last life), with
   * him as ROKUJIN and someone watching? Then he catches it - the world stops and ROKUDOU plays (returns true).
   */
  catchKO(match, f) {
    const B = this.boss;
    if (!B || B.dying || B.gloat || match.over || this.cut || f.kgKill || this.k.form !== 'kaiju') return false;
    if (!this.watched || match.mode === 'time' || match.mode === 'stamina' || match.isTraining) return false;
    if (f.stocks !== 1 || match.fighters.some((o) => o !== f && !o.eliminated)) return false;
    f.x = clamp(f.x, -300, 300); f.y = clamp(f.y, -260, 0); f.vx = 0; f.vy = 0;
    if (f.grabbed) { f.grabbed.grabbedBy = null; f.grabbed.setState('air'); f.grabbed = null; }
    if (f.grabbedBy) { f.grabbedBy.grabbed = null; f.grabbedBy.setState('idle'); f.grabbedBy = null; }
    if (f.stopChargeSound) f.stopChargeSound();
    B.atk = null; this.clearFx();
    this.startCut(match, 'exec', EXEC.n);
    this.shuFx().exec = { f, t: 0, seal: 0, cuts: [], dark: 0 };
    this.cut.shot = { x: f.x, y: f.y - 80, zoom: 1.3 }; this.cut.snap = true;
    duckMusic(0.3); sfx('shing', 1, 0.4); sfx('bighit', 0.6, 0.3); this.impact(f.x, f.y - 20); this.word('...', '#ffffff');
    return true;
  }
  /** One frame of ROKUDOU (cutStep, kind 'exec'). */
  execStep(match) {
    const C2 = this.cut, t = ++C2.t, K = this.k, S = this.shuFx(), E = S.exec; if (!E) { this.endExec(match); return; }
    const f = E.f, once = (key, at) => t >= at && !C2.once.has(key) && !!C2.once.add(key);
    this.t++; this.tickFx(); E.t = t; E.dark = Math.min(1, t / 20);
    f.vx = 0; f.vy = 0;
    const side = f.x > 0 ? -1 : 1;
    if (once('blink', 2)) { S.ink.push({ x: K.x, y: this.joints().chest.y, t: 0 }); K.hidden = true; }
    if (once('in', EXEC.blink)) { K.hidden = false; K.alpha = 1; K.x = clamp(f.x + side * 80, -280, 280); K.y = Math.min(0, f.y); K.dir = -side; S.ink.push({ x: K.x, y: this.joints().chest.y, t: 0 }); sfx('whoosh', 0.9, 0.5); }
    if (t > EXEC.blink && t < EXEC.raise) { this.shuraStance('guard', 0.1); }
    if (t >= EXEC.seal) E.seal = Math.min(1, (t - EXEC.seal) / 20);
    if (once('seal', EXEC.seal)) sfx('limitready', 0.7, 0.5);
    if (once('l1', EXEC.l1)) this.say('ROKUDOU. SIX PATHS.', 'KAGARI', 40);
    if (once('l2', EXEC.l2)) this.say('SIX CUTS. ONE FOR EVERY MASK YOU MADE ME WEAR.', 'KAGARI', 46);
    if (once('l3', EXEC.l3)) this.say('...REST, HUNTER.', 'KAGARI', 40);
    if (t >= EXEC.raise && t < EXEC.vanish) { this.shuraStance('raise', 0.2); if (t % 4 === 0) sfx('shing', 0.3, 1.6); }
    if (once('vanish', EXEC.vanish)) { K.hidden = true; S.ink.push({ x: K.x, y: this.joints().chest.y, t: 0 }); sfx('whoosh', 1, 0.4); duckMusic(0.05); }
    EXEC.cuts.forEach((at, i) => { if (once('cut' + i, at)) { E.cuts.push({ a: -0.9 + i * 0.36 + (i % 2) * 0.2, t: 0 }); sfx('slash', 1, 0.6 + i * 0.08); sfx('shing', 0.7, 1 + i * 0.1); match.shake(5, 4); this.flashW = 3; } });
    for (const c of E.cuts) c.t++;
    if (once('zan', EXEC.zan)) { K.hidden = false; K.x = clamp(f.x - side * 90, -280, 280); K.dir = side; this.shuraStance('plunge', 1); sfx('clack', 1, 0.5); this.word('...ZAN.', '#ff3a3a'); }
    if (t > EXEC.zan) this.shuraStance('wheel', 0.05);
    if (once('burst', EXEC.burst)) {
      sfx('bighit', 1, 0.3); sfx('glass', 0.8, 0.5); match.shake(16, 20); this.impact(f.x, f.y - 24); this.flashW = 10;
      for (let i = 0; i < 70; i++) { const q = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 7; match.particles.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - 24 + (Math.random() - 0.5) * 30, vx: Math.cos(q) * sp, vy: Math.sin(q) * sp - 1, life: 40 + Math.random() * 30, color: [INK, SC.crack, 0x7a1020, 0xffffff][i % 4], size: 2 + (i % 3), grav: 0.15, drag: 0.97 }); }
      f.alive = false; f.sprite.setVisible(false); if (f.tag) f.tag.setVisible(false); if (f.fx) f.fx.clear(); if (f.fxBack) f.fxBack.clear();
      duckMusic(1);
    }
    if (this.rageText) this.rageText.setVisible(false);
    C2.shot = t < EXEC.vanish ? { x: (f.x + K.x) / 2, y: f.y - 95, zoom: lerp(1.05, 1.3, ease(t / EXEC.vanish)) } : t < EXEC.zan ? { x: f.x, y: f.y - 40, zoom: 1.8 } : { x: (f.x + K.x) / 2, y: f.y - 95, zoom: 1.15 };
    if (t >= C2.n) this.endExec(match);
  }
  /** ROKUDOU is over (or skipped): the real KO ends the fight. */
  endExec(match) {
    const S = this.shuFx(), E = S.exec; S.exec = null; this.endCut(); duckMusic(1);
    Object.assign(this.k, { hidden: false, alpha: 1 });
    if (E) { const f = E.f; f.kgKill = true; f.alive = true; if (!f.eliminated) match.onKO(f); }
  }
  /** The finisher on the screen: the world goes dark and red, and the six cuts split the picture. */
  drawExecScreen(g, t) {
    const E = this.shu && this.shu.exec; if (!E) return;
    const W = 640, H = 360;
    g.fillStyle(0x1a0006, 0.45 * E.dark); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 8; i++) { g.fillStyle(0x000000, 0.08 * E.dark); g.fillRect(0, 0, W, 20 + i * 6); g.fillRect(0, H - 20 - i * 6, W, 20 + i * 6); }
    for (const c of E.cuts) {
      const k = Math.min(1, c.t / 4), fade = c.t > 40 ? Math.max(0, 1 - (c.t - 40) / 40) : 1, cx = W / 2, cy = H / 2, L = 420 * k;
      const ux = Math.cos(c.a), uy = Math.sin(c.a);
      g.lineStyle(10, SC.crack, 0.5 * fade); g.lineBetween(cx - ux * L, cy - uy * L, cx + ux * L, cy + uy * L);
      g.lineStyle(3, 0xffffff, fade); g.lineBetween(cx - ux * L, cy - uy * L, cx + ux * L, cy + uy * L); g.lineStyle(0);
    }
  }

  // ---------------------------------------------------------------- HIS DEATH
  /**
   * ROKUJIN falls: he shakes, the cracks spread; one by one his arms snap off and their blades SHATTER; the fused
   * mask cracks, splits - an impact frame - and the ten masks fly off and clatter onto the roof broken; the demon
   * melts down into black rain and a pool of ink, and KAGARI is left kneeling in it. His last words in the letterbox.
   */
  shuraDeath(match) {
    const B = this.boss, t = B.dying, K = this.k, S = this.shuFx(), j = this.joints();
    K.hidden = false; K.alpha = 1;
    if (t < SDIE.split) { this.shuraStance('raise', 0.04); S.spin = Math.sin(t * 0.9) * 0.04; K.x += Math.sin(t * 1.1) * 0.6; S.crack = Math.min(1, t / SDIE.split); if (t % 9 === 0) { sfx('clack', 0.5, 0.6 + t / 300); match.shake(3, 4); } }
    SDIE.arms.forEach((at, i) => {
      if (t !== at) return;
      const A = j.arms[i]; S.gone[i] = true;
      for (let k = 0; k < 14; k++) { const u = k / 14, x = lerp(A.h.x, A.tip.x, u), y = lerp(A.h.y, A.tip.y, u); match.particles.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 5, life: 30 + Math.random() * 20, color: k % 3 ? SC.steel2 : SC.edge, size: 2 + (k % 2), grav: 0.25 }); }
      for (let k = 0; k < 10; k++) match.particles.push({ x: A.e.x, y: A.e.y, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, life: 30, color: INK, size: 4, grav: 0.1 });
      sfx('glass', 0.9, 0.7 + i * 0.08); sfx('clang', 0.7, 0.6); match.shake(6, 6); this.word(['SNAP!', 'KRAK!', 'SHATTER!'][i % 3], '#ffffff');
    });
    if (t === SDIE.split) {
      sfx('glass', 1, 0.4); sfx('bighit', 1, 0.35); match.shake(18, 22); this.impact(j.head.x, j.head.y); this.flashW = 12; this.word('CRACK!!', '#b06aff');
      S.haloOff = true; const BL = this.beltList ? this.beltList() : HALO_MASKS;
      this.fallen = BL.map((m, i) => ({ m, x: j.head.x, y: j.head.y, vx: (i - BL.length / 2) * 1.3, vy: -5 - (i % 4), a: 0, va: (i - 5) * 0.12, rest: false }));
      for (let i = 0; i < 40; i++) { const q = i / 40 * Math.PI * 2; match.particles.push({ x: j.head.x, y: j.head.y, vx: Math.cos(q) * 7, vy: Math.sin(q) * 7, life: 36, color: [SC.seam, 0xffffff, SC.crack][i % 3], size: 4, drag: 0.93 }); }
    }
    if (t > SDIE.split) {
      const m = clamp((t - SDIE.melt[0]) / (SDIE.melt[1] - SDIE.melt[0]), 0, 1);
      S.melt = ease(m); S.fade = 1 - ease(clamp((m - 0.3) / 0.6, 0, 1)); S.px = K.x; S.puddle = Math.min(1, m * 1.5) * (t > SDIE.n - 60 ? Math.max(0, (SDIE.n - t) / 60) : 1);
      if (m > 0 && m < 1 && t % 2 === 0) for (let i = 0; i < 3; i++) match.particles.push({ x: K.x + (Math.random() - 0.5) * 90, y: j.chest.y + (Math.random() - 0.5) * 80, vx: 0, vy: 2 + Math.random() * 2, life: 30, color: INK, size: 3, grav: 0.2 });
      if (t === SDIE.split + 30) this.leaveHell();
      if (t === SDIE.man) { K.form = 'man'; K.size = 1; K.mask = null; K.y = 0; if (this.barName) this.barName.setText('KAGARI, THE MASK HUNTER'); sfx('whoosh', 0.6, 0.5); }
      if (K.form === 'man') { this.aim('kneel', 0.08); K.p.sw = lerp(K.p.sw, 3.14, 0.1); }
    }
    for (const m of this.fallen || []) { if (m.rest) continue; m.vy += 0.3; m.x = clamp(m.x + m.vx, -262, 262); m.y += m.vy; m.a += m.va; if (m.y >= -4) { m.y = -4; m.rest = true; m.a = Math.round(m.a / Math.PI) * Math.PI + 0.3; sfx('clang', 0.4, 1.4); } }
    if (this.watched) { for (const [at, line, life] of SDIE.lines) if (t === at) this.say(line, 'KAGARI', life); }
    else if (t === 300) match.popText({ x: j.head.x, y: j.head.y - 40 }, '...NOT BAD, HUNTER.', '#ffffff');
  }
  /** You lost to ROKUJIN: he raises all six blades and turns them slowly overhead like a wheel, laughing. */
  shuraGloat(match, t) {
    const S = this.shuFx(); this.shuraStance('raise', 0.08); S.spin = Math.sin(t * 0.04) * 0.3; S.haloSpin = (S.haloSpin || 0) + 0.03;
    if (t === 10) { sfx('laugh', 0.8, 0.6); this.word('HAHAHAHA...', '#ff3a3a'); }
  }
}

export { SDIE };
