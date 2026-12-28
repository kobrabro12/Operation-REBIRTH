// THREE FOLK TRICKS - one more attack for each of DON ELMUENO's first three acts (mixed in to ElmuenoBossStage like his
// other topic files; state in `this.fo`, stepped by `stepFolk` / drawn by `drawFolk` from the stage's step / render,
// hit through `strikeFolk` (strikeTargets), cleared by `clearFolk` (clearFx)):
//   I   EL ESPANTAPÁJAROS (`scarecrow`): he whistles and the scarecrow tears itself out of his field - a straw man in a
//       plaid shirt with a burlap face and his old hat - and POGOS after you on its own pole: three hops, each landing
//       on a ring under you with a thump and two little shockwaves. Then it throws its arms wide, its chest bursts open
//       and a MURDER OF CROWS pours out, circles, and dives at you one by one on dashed aim lines - and the scarecrow
//       burns down in marigold fire. Four hits knock it over first (¡PAJA!) and its crows scatter. A hit pops a crow.
//   II  ¡LOTERÍA! (`loteria`): he's the caller. He deals three giant Lotería cards into the sky, flips them one at a time
//       and calls each - and the picture comes to life: EL GALLO (a rooster charges along the floor - jump it), LA LUNA
//       (a crescent moon rolls across at ledge height - stay low), EL CORAZÓN (a heart drops on your mark and beats out
//       three rings), LA ESTRELLA (stars fall on marks), LA CALAVERA (a giant sugar skull rolls across the floor). Then
//       ¡LOTERÍA! - and he flings the three cards at you, spinning.
//   III LA TRAJINERA (`trajinera`): ¡SÚBANSE! A ghost trajinera - a painted Xochimilco boat with MARÍA on its arch of
//       flowers - rises out of the mist below the bridge and sails across it: its hull rams anyone on the floor, but
//       its canopy roof is a platform (it carries you). The skeleton boatman at its stern swings his pole over the roof
//       now and then (it glows first - jump). It turns at the far end and sails back at ledge height.
import { sfx } from '../audio/sfx.js';
import { moveTo } from './mythKit.js';
import { P, INK, FLOOR } from './elmuenoBossStage.js';
import { FONT } from '../config.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
// EL ESPANTAPÁJAROS: frames to rise, hops, frames in the air, hop height, its hp, the landing (hit, shockwaves), crows by
// tier, frames they circle, aim line frames, dive speed, frames between dives, a crow's hit and size, frames it burns
const SCARE = { rise: 40, hops: 3, air: 34, high: 84, hp: 4, land: [9, [70, 5, 0.6]], wave: { v: 5.5, life: 46, h: 22, hit: [6, [50, 4.4, 0.45]] },
  crows: [6, 8, 10], open: 24, circle: 54, aim: 22, dive: 6.4, gap: 14, crow: [6, [50, 4, 0.45]], r: 11, burn: 70 };
// ¡LOTERÍA!: frames to deal, to flip a card, its picture hanging before it comes to life, between cards, the cards' slots
// in the sky, their size; the final throw (speed, how hard they home, their hit)
const LOT = { deal: 34, flip: 14, show: 26, gap: 100, xs: [-140, 0, 140], y: -246, w: 70, h: 88, throwV: 5.5, home: 0.06, throwHit: [8, [60, 4.6, 0.5]] };
// the cards: their number, name, the call, border colour
const CARDS = {
  gallo: { n: 1, name: 'EL GALLO', call: '¡EL GALLO! HE CROWS AND HE CHARGES!', col: 0xd8302a },
  luna: { n: 23, name: 'LA LUNA', call: '¡LA LUNA! KEEP YOUR HEAD DOWN, AMIGO!', col: 0x2a5ac8 },
  corazon: { n: 27, name: 'EL CORAZÓN', call: '¡EL CORAZÓN! FEEL IT BEAT!', col: 0xc81a4a },
  estrella: { n: 35, name: 'LA ESTRELLA', call: '¡LA ESTRELLA! MAKE A WISH!', col: 0x1a9a7a },
  calavera: { n: 13, name: 'LA CALAVERA', call: '¡LA CALAVERA! ROLL WITH IT!', col: 0x6a2a8a },
};
// what each card brings to life
const GALLO = { warn: 34, v: 6.8, w: 44, h: 50, hit: [11, [60, 5.6, 0.8]] };
const LUNA = { warn: 34, y: -112, v: 6, r: 38, hit: [12, [75, 5.8, 0.8]] };
const CORAZON = { fall: 28, beats: 3, every: 34, r0: 30, r1: 120, ring: 18, hit: [8, [60, 4.8, 0.55]], drop: [12, [85, 5.6, 0.7]] };
const ESTRELLA = { n: [5, 7, 9], warn: 32, gap: 9, fall: 14, r: 20, hit: [7, [75, 4.4, 0.5]] };
const CALAVERA = { warn: 30, r: 32, v: 5.4, hit: [12, [60, 5.8, 0.8]] };
// LA TRAJINERA: frames of mist, its hull width / height, its roof's height over the hull's bottom, speed, the two passes'
// heights (hull bottom), frames between pole swings, its warning, the swing's reach; the ram and the pole's hits
const TRAJ = { mist: 56, w: 150, hull: 26, roof: 56, v: 3.1, ys: [0, -106], swing: 84, warn: 24, reach: 100, hit: [10, [60, 5.4, 0.7]], pole: [9, [70, 5.2, 0.7]] };
// the trajinera's painted bands, and the name on its arch (his wife's - see his death in elmuenoEndings.js)
const BOAT = { bands: [0xd8302a, 0xffc23a, 0x2aa84a, 0x2a5ac8], name: 'MARÍA' };

/** DON ELMUENO's three folk tricks: EL ESPANTAPÁJAROS, ¡LOTERÍA!, LA TRAJINERA. */
export class ElmuenoFolk {
  /** The tricks' state, made on first use. */
  folk() { return this.fo || (this.fo = { scare: null, crows: [], cards: [], lot: [], thrown: [], traj: null }); }
  /** A tier 0..2 (NORMAL / HARD / NIGHTMARE). */
  folkTier() { return Math.min(2, (this.boss && this.boss.cfg && this.boss.cfg.tier) || 0); }

  // ================================================================ I - EL ESPANTAPÁJAROS
  /** He whistles: the scarecrow rises out of the corn on the far side from you. */
  start_scarecrow(match, a) {
    this.countUp('scarecrow');
    const F = this.folk(), tg = this.victim(match), side = tg ? -Math.sign(tg.x || 1) : 1;
    F.scare = { x: side * 225, y: 60, st: 'rise', t: 0, hp: SCARE.hp, hop: 0, x0: 0, tx: 0, tilt: 0, arms: 0, open: 0, burn: 0, id: this.sid('scr') };
    this.aim('raise', 0.3); sfx('ding', 0.7, 1.8); sfx('wind', 0.5, 0.8); this.word('¡ESPANTAPÁJAROS!', '#ffc23a');
  }
  /** One frame of EL ESPANTAPÁJAROS (the scarecrow and its crows move in stepFolk): he waits, arms crossed, until it's done. */
  atk_scarecrow(match, a) {
    const F = this.folk();
    this.aim(a.t < 30 ? 'raise' : 'idle', 0.1);
    if (a.t === 6) this.say('¡DESPIERTA, COMPADRE! WE HAVE A GUEST!', 'DON ELMUENO', 70);
    return a.t > 40 && !F.scare && !F.crows.length;
  }
  /** The scarecrow for one frame: rise, pogo hops onto rings under you, the chest bursting into crows, burning down. */
  stepScare(match, out) {
    const F = this.fo, S = F.scare; if (!S) return;
    S.t++;
    if (S.st === 'rise') { S.y = lerp(60, 0, Math.min(1, S.t / SCARE.rise) ** 0.6); S.tilt = Math.sin(S.t * 0.3) * 0.1; if (S.t % 8 === 0) this.dirt(match, S.x); if (S.t >= SCARE.rise) { S.st = 'hop'; S.t = 0; S.hop = 0; this.scareHop(match, S); } return; }
    if (S.st === 'hop') {
      const air = this.sp(SCARE.air), q = Math.min(1, S.t / air);
      S.x = lerp(S.x0, S.tx, q); S.y = -Math.sin(q * Math.PI) * SCARE.high; S.tilt = Math.sign(S.tx - S.x0) * 0.25 * Math.sin(q * Math.PI); S.arms = Math.sin(q * Math.PI);
      this.fx.marks.push({ x: S.tx, w: 70, col: P.mari, life: 1, k: q });
      if (q >= 1) {                                                                                // THUMP: the landing, two little shockwaves
        S.y = 0; sfx('bighit', 0.6, 1.1); sfx('clack', 0.5, 0.7); match.shake(5, 8); this.dirt(match, S.x);
        out.push(this.bhit(this.sid('scl'), S.x - 28, -70, S.x + 28, 2, ...SCARE.land));
        for (const d of [-1, 1]) this.fx.waves.push({ x: S.x, dir: d, v: SCARE.wave.v, life: SCARE.wave.life, h: SCARE.wave.h, hit: SCARE.wave.hit, id: this.sid('scw'), w: null, col: 0xd8b860 });
        S.hop++;
        if (S.hop >= SCARE.hops) { S.st = 'open'; S.t = 0; } else { S.t = -10; S.st = 'wait'; }
      }
      return;
    }
    if (S.st === 'wait') { S.tilt *= 0.8; S.arms *= 0.85; if (S.t >= 0) { S.st = 'hop'; this.scareHop(match, S); } return; }
    if (S.st === 'open') {                                                                         // arms wide... its chest bursts
      S.arms = Math.min(1.4, S.arms + 0.08); S.tilt = Math.sin(S.t * 0.8) * 0.05;
      if (S.t === 4) { sfx('screech', 0.6, 0.7); this.word('¡CRA! ¡CRA!', '#d8d0e8'); }
      if (S.t >= SCARE.open) {
        S.st = 'burst'; S.t = 0; S.open = 1; sfx('bighit', 0.7, 0.8); sfx('screech', 0.9, 1.1); match.shake(6, 10);
        const n = SCARE.crows[this.folkTier()];
        for (let i = 0; i < n; i++) { const q = -Math.PI / 2 + (i / (n - 1) - 0.5) * 2.4; F.crows.push({ x: S.x, y: -72, vx: Math.cos(q) * 4, vy: Math.sin(q) * 4, st: 'circle', t: 0, i, ang: q, id: this.sid('crw'), dive: SCARE.circle + i * SCARE.gap }); }
        for (let i = 0; i < 16; i++) match.particles.push({ x: S.x, y: -70, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 34, color: [0xe8c860, 0xc89a40][i % 2], size: 2, grav: 0.15 });
      }
      return;
    }
    if (S.st === 'burst') {                                                                        // it burns down in marigold fire
      S.burn = Math.min(1, S.t / SCARE.burn); S.arms *= 0.98;
      if (S.t % 5 === 0) match.particles.push({ x: S.x + (Math.random() - 0.5) * 40, y: -40 - Math.random() * 50, vx: (Math.random() - 0.5) * 0.6, vy: -1 - Math.random(), life: 26, color: [P.mari, P.mari2, 0xff5a2a][S.t % 3], size: 2, grav: -0.02 });
      if (S.t === 10) sfx('flame', 0.6, 0.8);
      if (S.t >= SCARE.burn) F.scare = null;
      return;
    }
    if (S.st === 'down') { S.tilt = Math.min(1.5, S.tilt + 0.09); S.y = Math.min(0, S.y + 4); if (S.t > 50) F.scare = null; }
  }
  /** The next pogo hop: from where it is to where you are (a ring marks it). */
  scareHop(match, S) {
    const tg = this.victim(match); S.x0 = S.x; S.tx = clamp(tg ? tg.x : 0, FLOOR.x1 + 30, FLOOR.x2 - 30); S.t = 0;
    sfx('jump', 0.6, 0.6); sfx('clack', 0.3, 1.4);
  }
  /** The crows for one frame: circling over the scarecrow, a dashed aim line, a dive through you, gone. */
  stepCrows(match, out) {
    const F = this.fo; if (!F.crows.length) return;
    const S = F.scare, cx = S ? S.x : 0;
    for (const c of F.crows) {
      c.t++;
      if (c.st === 'circle') {
        c.ang += 0.07; const tx = cx + Math.cos(c.ang) * (60 + (c.i % 3) * 18), ty = -170 + Math.sin(c.ang * 2) * 26;
        c.vx += (tx - c.x) * 0.02 - c.vx * 0.08; c.vy += (ty - c.y) * 0.02 - c.vy * 0.08; c.x += c.vx; c.y += c.vy;
        if (c.t >= c.dive) { c.st = 'aim'; c.t = 0; const tg = this.victim(match); c.ax = tg ? tg.x : 0; c.ay = tg ? tg.y - 24 : -30; sfx('screech', 0.35, 1.3 + Math.random() * 0.3); }
        continue;
      }
      if (c.st === 'aim') {
        c.x += Math.sin(c.t * 0.5) * 0.6; const k = c.t / this.sp(SCARE.aim);
        this.fx.marks.push({ line: true, x1: c.x, y1: c.y, x2: c.ax, y2: c.ay, col: 0xd8d0e8, life: 1, k });
        if (k >= 1) { c.st = 'dive'; const L = Math.hypot(c.ax - c.x, c.ay - c.y) || 1; c.vx = (c.ax - c.x) / L * SCARE.dive; c.vy = (c.ay - c.y) / L * SCARE.dive; sfx('whoosh', 0.4, 1.4); }
        continue;
      }
      if (c.st === 'dive') { c.x += c.vx; c.y += c.vy; if (c.y > 4) { c.vy = -Math.abs(c.vy) * 0.6; c.st = 'leave'; } out.push(this.bhit(c.id, c.x - SCARE.r, c.y - SCARE.r, c.x + SCARE.r, c.y + SCARE.r, ...SCARE.crow, { dirX: Math.sign(c.vx) || 1 })); if (Math.abs(c.x) > 420) c.dead = true; continue; }
      if (c.st === 'leave' || c.st === 'flee') { c.vy -= 0.12; c.x += c.vx; c.y += c.vy; if (c.y < -420 || Math.abs(c.x) > 460) c.dead = true; }
    }
    F.crows = F.crows.filter((c) => !c.dead);
  }

  // ================================================================ II - ¡LOTERÍA!
  /** He pulls out his deck: three cards from the five (no repeats) are dealt into the sky, face down. */
  start_loteria(match, a) {
    this.countUp('loteria');
    const F = this.folk(), pool = Object.keys(CARDS);
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    this.lotTexts(match);
    F.cards = pool.slice(0, 3).map((kind, i) => ({ kind, i, x: this.k.x, y: -60, tx: LOT.xs[i], ty: LOT.y, flip: 0, st: 'deal', t: -i * 8, rot: 0 }));
    a.i = 0; a.next = this.sp(LOT.deal) + 20; a.st = 'cards';
    this.say('¡CORRE Y SE VA! LET\'S PLAY LOTERÍA, AMIGO!', 'DON ELMUENO', 80); sfx('clack', 0.6, 1.6);
  }
  /** One frame of ¡LOTERÍA!: each card in turn flips, is called and comes to life; then ¡LOTERÍA! and the cards fly at you. */
  atk_loteria(match, a, out) {
    const F = this.folk();
    this.aim(a.t < this.sp(LOT.deal) ? 'throw' : 'raise', 0.12);
    if (a.t % 8 === 0 && a.t < this.sp(LOT.deal)) sfx('clack', 0.35, 1.8);
    if (a.st === 'cards' && a.t === a.next) {
      const c = F.cards[a.i];
      if (c) { c.st = 'flip'; c.t = 0; sfx('whoosh', 0.5, 1.6); a.i++; a.next = a.t + this.sp(LOT.gap); }
      else { a.st = 'final'; a.t0 = a.t; this.word('¡LOTERÍA!', '#ff3ab8'); sfx('airhorn', 0.5, 1.2); sfx('bighit', 0.6, 1.2); this.flashW = 6; }
    }
    if (a.st === 'final') {                                                                        // the cards flung at you, one after another
      const f = a.t - a.t0;
      this.aim('throw', 0.2);
      for (const c of F.cards) if (c.st === 'shown' && f === 14 + c.i * 12) { c.st = 'thrown'; const tg = this.victim(match), L = Math.hypot((tg ? tg.x : 0) - c.x, (tg ? tg.y - 30 : -30) - c.y) || 1; c.vx = ((tg ? tg.x : 0) - c.x) / L * LOT.throwV; c.vy = ((tg ? tg.y - 30 : -30) - c.y) / L * LOT.throwV; c.id = this.sid('ltc'); sfx('whoosh', 0.6, 1.3); }
      if (f > 14 + 3 * 12 + 10 && !F.cards.length && !F.lot.length) return true;
      if (f > 400) { F.cards = []; return true; }
    }
    return false;
  }
  /** The cards' names (world text, made once): one per slot. */
  lotTexts(match) {
    if (this.lotT || !match.add) return;
    this.lotT = [0, 1, 2].map(() => { const o = match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '6px', color: '#1a0c08', align: 'center' }).setScale(0.8).setOrigin(0.5).setVisible(false).setDepth(6); match.addWorld(o); return o; });
    this.lotN = [0, 1, 2].map(() => { const o = match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '7px', color: '#1a0c08' }).setOrigin(0, 0).setVisible(false).setDepth(6); match.addWorld(o); return o; });
  }
  /** The cards and what they bring to life, for one frame. */
  stepLoteria(match, out) {
    const F = this.fo; if (!F.cards.length && !F.lot.length) return;
    for (const c of F.cards) {
      c.t++;
      if (c.st === 'deal') { if (c.t > 0) { const q = Math.min(1, c.t / 26); c.x = lerp(this.k.x, c.tx, q); c.y = lerp(-60, c.ty, q) - Math.sin(q * Math.PI) * 40; c.rot = (1 - q) * 6; if (q >= 1) { c.st = 'down'; c.rot = 0; } } continue; }
      if (c.st === 'down') { c.y = c.ty + Math.sin((this.t + c.i * 20) * 0.08) * 2; continue; }
      if (c.st === 'flip') {
        c.flip = Math.min(1, c.t / LOT.flip);
        if (c.t === LOT.flip) { const C = CARDS[c.kind]; this.word(C.name + '!', '#ffc23a'); this.say(C.call, 'DON ELMUENO', 60); sfx('ding', 0.6, 1.2); }
        if (c.t >= LOT.flip + this.sp(LOT.show)) { c.st = 'shown'; this.lotLive(match, c); }
        continue;
      }
      if (c.st === 'shown') { c.y = c.ty + Math.sin((this.t + c.i * 20) * 0.08) * 2; continue; }
      if (c.st === 'thrown') {
        const tg = this.victim(match); if (tg) { c.vx += ((tg.x - c.x) > 0 ? 1 : -1) * LOT.home; c.vy += ((tg.y - 30 - c.y) > 0 ? 1 : -1) * LOT.home; }
        c.x += c.vx; c.y += c.vy; c.rot += 0.4;
        out.push(this.bhit(c.id, c.x - 18, c.y - 18, c.x + 18, c.y + 18, ...LOT.throwHit, { dirX: Math.sign(c.vx) || 1 }));
        if (c.y > 10 || Math.abs(c.x) > 420 || c.t > 160) { c.dead = true; for (let i = 0; i < 8; i++) match.particles.push({ x: c.x, y: Math.min(c.y, -4), vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, life: 30, color: [P.pink, P.mari, P.teal, CARDS[c.kind].col][i % 4], shape: 'picado', grav: 0.08 }); sfx('pop', 0.4, 1.4); }
      }
    }
    F.cards = F.cards.filter((c) => !c.dead);
    for (const L of F.lot) this.stepLot(match, L, out);
    F.lot = F.lot.filter((L) => !L.dead);
  }
  /** A card comes to life: what its picture does. */
  lotLive(match, c) {
    const F = this.fo, tg = this.victim(match), tx = clamp(tg ? tg.x : 0, FLOOR.x1 + 20, FLOOR.x2 - 20), side = tx > 0 ? -1 : 1;
    if (c.kind === 'gallo') { F.lot.push({ kind: 'gallo', x: side * 340, dir: -side, t: -this.sp(GALLO.warn), id: this.sid('lg') }); sfx('screech', 0.7, 1.7); this.word('¡KIKIRIKÍ!', '#ff5a2a'); }
    if (c.kind === 'luna') F.lot.push({ kind: 'luna', x: side * 360, dir: -side, rot: 0, t: -this.sp(LUNA.warn), id: this.sid('ll') });
    if (c.kind === 'corazon') F.lot.push({ kind: 'corazon', x: tx, y: -300, t: -this.sp(CORAZON.fall), beat: 0, id: this.sid('lc') });
    if (c.kind === 'estrella') { const n = ESTRELLA.n[this.folkTier()]; for (let i = 0; i < n; i++) F.lot.push({ kind: 'estrella', x: clamp(tx + (i - (n - 1) / 2) * 52 + (Math.random() - 0.5) * 20, FLOOR.x1 + 14, FLOOR.x2 - 14), t: -this.sp(ESTRELLA.warn) - i * ESTRELLA.gap, id: this.sid('le') }); }
    if (c.kind === 'calavera') F.lot.push({ kind: 'calavera', x: side * 350, dir: -side, rot: 0, t: -this.sp(CALAVERA.warn), id: this.sid('lk') });
  }
  /** One living picture for one frame. */
  stepLot(match, L, out) {
    L.t++;
    if (L.kind === 'gallo') {
      if (L.t < 0) { this.fx.marks.push({ lane: true, y1: -GALLO.h, y2: 0, col: 0xff5a2a, life: 1, k: 1 + L.t / this.sp(GALLO.warn) }); return; }
      L.x += GALLO.v * L.dir; if (L.t % 10 === 0) { sfx('clack', 0.25, 2); this.dirt(match, L.x); }
      out.push(this.bhit(L.id, L.x - GALLO.w / 2, -GALLO.h, L.x + GALLO.w / 2, 2, ...GALLO.hit, { dirX: L.dir }));
      if (Math.abs(L.x) > 380) L.dead = true; return;
    }
    if (L.kind === 'luna') {
      if (L.t < 0) { this.fx.marks.push({ lane: true, y1: LUNA.y - LUNA.r, y2: LUNA.y + LUNA.r, col: 0x8ab8ff, life: 1, k: 1 + L.t / this.sp(LUNA.warn) }); return; }
      if (L.t === 0) sfx('whoosh', 0.8, 0.6);
      L.x += LUNA.v * L.dir; L.rot += 0.16 * L.dir;
      out.push(this.bhit(L.id, L.x - LUNA.r, LUNA.y - LUNA.r, L.x + LUNA.r, LUNA.y + LUNA.r, ...LUNA.hit, { dirX: L.dir }));
      if (Math.abs(L.x) > 400) L.dead = true; return;
    }
    if (L.kind === 'corazon') {
      if (L.t < 0) { const k = 1 + L.t / this.sp(CORAZON.fall); this.fx.marks.push({ x: L.x, w: 90, col: 0xff3a6a, life: 1, k }); L.y = lerp(-300, -30, k * k); return; }
      if (L.t === 0) { L.y = -30; sfx('bighit', 0.7, 0.9); match.shake(5, 8); out.push(this.bhit(L.id + 'd', L.x - 30, -64, L.x + 30, 2, ...CORAZON.drop)); }
      const per = CORAZON.every, b = Math.floor(L.t / per), q = (L.t % per) / per;
      if (b >= CORAZON.beats) { L.dead = true; this.petalBurst(match, L.x, -30); return; }
      if (L.t % per === 4) { sfx('taiko', 0.7, 0.8 + b * 0.1); L.beat = 1; }
      L.beat *= 0.85;
      const R = lerp(CORAZON.r0, CORAZON.r1, q);                                                 // a ring of boxes round the heart, growing
      if (q > 0.1) for (let i = 0; i < 10; i++) { const ang = i / 10 * Math.PI * 2, x = L.x + Math.cos(ang) * R, y = -30 + Math.sin(ang) * R * 0.8; if (y > 4) continue; out.push(this.bhit(L.id + 'r' + b + '_' + i, x - CORAZON.ring / 2, y - CORAZON.ring / 2, x + CORAZON.ring / 2, y + CORAZON.ring / 2, ...CORAZON.hit, { dirX: Math.sign(x - L.x) || 1 })); }
      L.R = R; L.q = q; return;
    }
    if (L.kind === 'estrella') {
      if (L.t < 0) { this.fx.marks.push({ x: L.x, w: 40, col: 0xffe060, life: 1, k: Math.max(0, 1 + L.t / this.sp(ESTRELLA.warn)) }); return; }
      L.y = lerp(-320, -10, Math.min(1, L.t / ESTRELLA.fall));
      if (L.t === ESTRELLA.fall) { sfx('ding', 0.4, 1.6 + Math.random() * 0.4); for (let i = 0; i < 6; i++) match.particles.push({ x: L.x, y: -6, vx: (Math.random() - 0.5) * 4, vy: -1 - Math.random() * 2, life: 22, color: [0xffe060, 0xffffff][i % 2], shape: 'star', size: 2, grav: 0.08 }); }
      if (L.t >= ESTRELLA.fall - 4 && L.t <= ESTRELLA.fall + 4) out.push(this.bhit(L.id, L.x - ESTRELLA.r, L.y - ESTRELLA.r, L.x + ESTRELLA.r, 2, ...ESTRELLA.hit));
      if (L.t > ESTRELLA.fall + 18) L.dead = true; return;
    }
    if (L.kind === 'calavera') {
      if (L.t < 0) { this.fx.marks.push({ lane: true, y1: -CALAVERA.r * 2, y2: 0, col: P.purple, life: 1, k: 1 + L.t / this.sp(CALAVERA.warn) }); return; }
      if (L.t === 0) sfx('rumble', 0.7, 1.2);
      L.x += CALAVERA.v * L.dir; L.rot += CALAVERA.v / CALAVERA.r * L.dir;
      out.push(this.bhit(L.id, L.x - CALAVERA.r, -CALAVERA.r * 2, L.x + CALAVERA.r, 2, ...CALAVERA.hit, { dirX: L.dir }));
      if (Math.abs(L.x) > 400) L.dead = true;
    }
  }

  // ================================================================ III - LA TRAJINERA
  /** ¡SÚBANSE! The ghost trajinera rises out of the mist at the far side of the bridge. */
  start_trajinera(match, a) {
    this.countUp('trajinera');
    const F = this.folk(), tg = this.victim(match), side = tg && tg.x > 0 ? -1 : 1;
    F.traj = { x: side * 300, y: 120, dir: -side, pass: 0, st: 'rise', t: 0, swing: 0, sw: -1, id: this.sid('tj'), roof: null, row: 0 };
    F.traj.roof = { x1: F.traj.x - TRAJ.w / 2 + 14, x2: F.traj.x + TRAJ.w / 2 - 14, y: 120 - TRAJ.roof, solid: false, live: 'trajinera' };
    this.layout(match);
    this.aim('raise', 0.3); this.word('¡SÚBANSE!', '#16d0c0'); sfx('wind', 0.6, 0.6); sfx('ding', 0.5, 0.9);
    this.say('ALL ABOARD, AMIGO! THE BOAT TO THE OTHER SIDE...', 'DON ELMUENO', 70);
  }
  /** One frame of LA TRAJINERA: he waves it across and back, then it sinks back into the mist. */
  atk_trajinera(match, a) { this.aim(a.t < 40 ? 'raise' : 'idle', 0.08); return a.t > 30 && !this.folk().traj; }
  /** The boat for one frame: rising, sailing (its hull rams, its roof carries), the boatman's pole, turning, sinking. */
  stepTraj(match, out) {
    const T = this.fo.traj; if (!T) return;
    T.t++; T.row += 0.08;
    const goalY = TRAJ.ys[T.pass], half = TRAJ.w / 2;
    if (T.st === 'rise') { T.y = lerp(T.y, goalY, 0.08); if (T.t % 6 === 0) this.trajMist(match, T); if (T.t >= this.sp(TRAJ.mist)) { T.st = 'sail'; T.t = 0; sfx('whoosh', 0.5, 0.7); } }
    else if (T.st === 'sail') {
      T.x += TRAJ.v * T.dir; T.y = goalY + Math.sin(T.t * 0.05) * 2;
      if (Math.abs(T.y - goalY) < 8) this.hitIf(out, null, this.bhit(T.id + 'h' + T.pass, T.x - half, T.y - TRAJ.hull, T.x + half, T.y + 2, ...TRAJ.hit, { dirX: T.dir }));
      T.swing = (T.swing + 1) % TRAJ.swing;                                                        // the boatman's pole: glows, then sweeps over the roof
      if (T.swing === TRAJ.swing - TRAJ.warn) sfx('whoosh', 0.3, 0.8);
      if (T.swing < 12) { const sx = T.x - T.dir * half, ry = T.y - TRAJ.roof; out.push(this.bhit(T.id + 'p' + T.pass + '_' + Math.floor(T.t / TRAJ.swing), Math.min(sx, sx + T.dir * TRAJ.reach), ry - 46, Math.max(sx, sx + T.dir * TRAJ.reach), ry + 2, ...TRAJ.pole, { dirX: T.dir })); if (T.swing === 1) sfx('swing', 0.6, 0.8); }
      if ((T.dir > 0 && T.x > FLOOR.x2 + 10) || (T.dir < 0 && T.x < FLOOR.x1 - 10)) {
        if (T.pass + 1 < TRAJ.ys.length) { T.pass++; T.dir = -T.dir; T.st = 'turn'; T.t = 0; sfx('ding', 0.4, 0.8); }
        else { T.st = 'sink'; T.t = 0; }
      }
    } else if (T.st === 'turn') { T.y = lerp(T.y, TRAJ.ys[T.pass], 0.07); if (T.t % 8 === 0) this.trajMist(match, T); if (T.t >= 40) { T.st = 'sail'; T.t = 0; } }
    else if (T.st === 'sink') { T.y += 2.2; if (T.t % 6 === 0) this.trajMist(match, T); if (T.t >= 50) { this.fo.traj = null; this.layout(match); return; } }
    moveTo(match, T.roof, T.x - half + 14, T.y - TRAJ.roof);
  }
  /** A puff of the soul river's mist round the boat. */
  trajMist(match, T) { for (let i = 0; i < 3; i++) match.particles.push({ x: T.x + (Math.random() - 0.5) * TRAJ.w, y: T.y + 4, vx: (Math.random() - 0.5) * 0.8, vy: -0.4 - Math.random() * 0.6, life: 40, color: 0xc8fff4, shape: 'smoke', size: 4, grav: -0.01 }); }
  /** The trajinera's roof while it sails (layout adds it to the platforms). */
  folkPlats() { const T = this.fo && this.fo.traj; return T ? [T.roof] : []; }

  // ================================================================ hits, clearing
  /** One frame of all three: the scarecrow and its crows, the cards and their pictures, the boat. */
  stepFolk(match, out) {
    this.foMatch = match;
    if (!this.fo) return;
    this.stepScare(match, out); this.stepCrows(match, out); this.stepLoteria(match, out); this.stepTraj(match, out);
  }
  /** Players' hits on the scarecrow (four knock it over and its crows scatter) and on the crows (one pops one). */
  strikeFolk(match, hbs) {
    const F = this.fo; if (!F) return;
    for (const hb of hbs) {
      if (!hb.owner) continue;
      const S = F.scare;
      if (S && S.st !== 'down' && S.st !== 'burst' && !(S.seen && S.seen.has(hb.id)) && hb.x1 < S.x + 18 && hb.x2 > S.x - 18 && hb.y1 < S.y && hb.y2 > S.y - 110) {
        (S.seen = S.seen || new Set()).add(hb.id); S.hp--; sfx('hit', 0.5, 1.2); match.puff(S.x, S.y - 70, 0xe8c860, 6);
        if (S.hp <= 0) { S.st = 'down'; S.t = 0; sfx('clack', 0.7, 0.8); match.popText({ x: S.x, y: S.y - 120 }, '¡PAJA!', '#ffc23a'); for (const c of F.crows) { c.st = 'flee'; c.vy = -3; } for (let i = 0; i < 18; i++) match.particles.push({ x: S.x, y: S.y - 60, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 34, color: [0xe8c860, 0xc89a40][i % 2], size: 2, grav: 0.15 }); }
      }
      for (const c of F.crows) {
        if (c.dead || c.st === 'flee' || (c.seen && c.seen.has(hb.id))) continue;
        if (hb.x1 < c.x + 10 && hb.x2 > c.x - 10 && hb.y1 < c.y + 10 && hb.y2 > c.y - 10) { (c.seen = c.seen || new Set()).add(hb.id); c.dead = true; sfx('pop', 0.5, 1.5); for (let i = 0; i < 6; i++) match.particles.push({ x: c.x, y: c.y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 24, color: 0x1a1020, size: 2, grav: 0.05 }); }
      }
    }
  }
  /** Clears all three (a cutscene, an act change). */
  clearFolk(match = this.foMatch) {
    if (!this.fo) return;
    const hadBoat = !!this.fo.traj;
    this.fo = null;
    if (this.lotT) for (const o of [...this.lotT, ...this.lotN]) o.setVisible(false);
    if (hadBoat && match) this.layout(match);
  }

  // ================================================================ drawing
  /** Draws all three: `g` = in front of the fighters, `b` = behind them, `gl` = glows. */
  drawFolk(g, b, gl, t) {
    if (this.lotT) for (const o of [...this.lotT, ...this.lotN]) o.setVisible(false);
    const F = this.fo; if (!F) return;
    if (F.scare) this.drawScarecrow(b, gl, F.scare, t);
    for (const c of F.crows) this.drawCrow(g, c, t);
    for (const L of F.lot) this.drawLot(g, gl, L, t);
    for (const c of F.cards) this.drawCard(g, gl, c, t);
    if (F.traj) this.drawTraj(b, g, gl, F.traj, t);
  }
  /** The scarecrow: its pole, a plaid shirt stuffed with straw on a crossbar, a burlap face with a stitched grin and button eyes, his old straw hat. */
  drawScarecrow(g, gl, S, t) {
    const c = Math.cos(S.tilt), s = Math.sin(S.tilt), R = (dx, dy) => ({ x: S.x + dx * c - dy * s, y: S.y + dx * s + dy * c });
    const burn = S.burn || 0, a = 1 - burn * 0.85;
    const pole = [R(0, 0), R(0, -104)]; this.limb(g, pole[0], pole[1], 5, 0x6a4a2a, a);
    const sh = 0.9 * (S.arms || 0), arm = (d) => [R(0, -80), R(d * 34, -80 - sh * 22)];
    for (const d of [-1, 1]) { const [p0, p1] = arm(d); this.limb(g, p0, p1, 4, 0x6a4a2a, a); this.limb(g, p0, { x: lerp(p0.x, p1.x, 0.85), y: lerp(p0.y, p1.y, 0.85) }, 9, 0xa8382a, a);
      for (let i = 0; i < 4; i++) { const q = (i - 1.5) * 0.5; this.limb(g, p1, { x: p1.x + d * Math.cos(q) * 9, y: p1.y + Math.sin(q) * 9 + 3 }, 2, 0xe8c860, a); } }   // straw hands
    this.poly(g, [R(-16, -84), R(16, -84), R(12, -46), R(-12, -46)], 0xa8382a, a, 2);                // the plaid shirt
    g.lineStyle(1, 0x5a1a1a, 0.8 * a); for (let i = -12; i <= 12; i += 6) { const p0 = R(i, -84), p1 = R(i * 0.75, -46); g.lineBetween(p0.x, p0.y, p1.x, p1.y); } for (let y = -78; y < -46; y += 8) { const p0 = R(-14, y), p1 = R(14, y); g.lineBetween(p0.x, p0.y, p1.x, p1.y); } g.lineStyle(0);
    for (let i = 0; i < 6; i++) { const p = R(-11 + i * 4.4, -46); this.limb(g, p, { x: p.x + (i - 2.5) * 1.5, y: p.y + 10 }, 2, 0xe8c860, a); }   // straw out of the waist
    if (S.open) { const p = R(0, -66); g.fillStyle(0x1a0c06, a); g.fillEllipse(p.x, p.y, 16, 22); for (let i = 0; i < 5; i++) { this.limb(g, p, { x: p.x + Math.cos(i * 1.3) * 12, y: p.y + Math.sin(i * 1.3) * 14 }, 2, 0xe8c860, a); } }
    const h = R(0, -100);                                                                          // the burlap head
    g.fillStyle(INK, a); g.fillCircle(h.x, h.y, 14); g.fillStyle(0xc8a868, a); g.fillCircle(h.x, h.y, 12.5);
    g.lineStyle(1, 0x8a6a3a, 0.6 * a); g.lineBetween(h.x - 10, h.y - 4, h.x + 10, h.y - 5); g.lineBetween(h.x - 9, h.y + 5, h.x + 9, h.y + 6); g.lineStyle(0);
    g.fillStyle(INK, a); g.fillCircle(h.x - 5, h.y - 3, 2.6); g.fillCircle(h.x + 5, h.y - 3, 2.6); g.fillStyle(S.st === 'open' || S.open ? 0xff3a2a : P.mari, a); g.fillCircle(h.x - 5, h.y - 3, 1.2); g.fillCircle(h.x + 5, h.y - 3, 1.2);
    g.lineStyle(1.5, INK, a); g.beginPath(); g.arc(h.x, h.y + 2, 7, 0.2, Math.PI - 0.2); g.strokePath(); for (let i = -2; i <= 2; i++) { const x = h.x + i * 3, y = h.y + 2 + Math.sqrt(Math.max(0, 49 - (i * 3) ** 2)); g.lineBetween(x, y - 2, x, y + 2); } g.lineStyle(0);
    const hb = R(0, -110), ang = S.tilt;                                                             // his old straw hat, a little too big
    const hc = Math.cos(ang), hs = Math.sin(ang), HR = (dx, dy) => ({ x: hb.x + dx * hc - dy * hs, y: hb.y + dx * hs + dy * hc });
    this.poly(g, [HR(-22, 2), HR(22, 2), HR(18, -2), HR(-18, -2)], P.straw, a, 2); this.poly(g, [HR(-8, -1), HR(-6, -12), HR(6, -12), HR(8, -1)], P.straw, a, 2);
    if (S.st === 'open' && t % 4 < 2) { gl.fillStyle(0xff3a2a, 0.3); gl.fillCircle(h.x, h.y - 3, 14); }
    if (burn > 0) { for (let i = 0; i < 4; i++) this.flame(g, S.x + (i - 1.5) * 12, S.y - 20 - i * 8, 6, 18 + burn * 40 + Math.sin(t * 0.3 + i) * 4, t + i * 7, P.mari); gl.fillStyle(P.mari, 0.3 * burn); gl.fillCircle(S.x, S.y - 60, 60); }
  }
  /** A crow: black, wings flapping (or tucked in a dive), one red eye. */
  drawCrow(g, c, t) {
    const dir = c.vx >= 0 ? 1 : -1, flap = c.st === 'dive' ? -0.2 : Math.sin(t * 0.6 + c.i) * 0.9;
    g.fillStyle(0x140a18, 1);
    for (const sd of [-1, 1]) g.fillTriangle(c.x, c.y, c.x - dir * 4, c.y, c.x - dir * 2 + sd * 2, c.y - 11 * Math.cos(flap) * (sd < 0 ? 0.7 : 1));
    g.fillEllipse(c.x, c.y, 15, 7); g.fillCircle(c.x + dir * 6, c.y - 2, 3.5); g.fillTriangle(c.x - dir * 7, c.y, c.x - dir * 13, c.y - 3, c.x - dir * 12, c.y + 3);
    g.fillStyle(0xd8b040, 1); g.fillTriangle(c.x + dir * 9, c.y - 3, c.x + dir * 13, c.y - 1, c.x + dir * 9, c.y);
    g.fillStyle(0xff3a2a, 1); g.fillRect(c.x + dir * 6, c.y - 3, 1.5, 1.5);
  }
  /** A Lotería card: face down (a marigold back), flipping, then its painted picture, number and name. */
  drawCard(g, gl, c, t) {
    const C = CARDS[c.kind], w = LOT.w, h = LOT.h, sx = c.st === 'flip' ? Math.abs(Math.cos(c.flip * Math.PI)) : 1, face = c.st !== 'deal' && c.st !== 'down' && !(c.st === 'flip' && c.flip < 0.5);
    const x = c.x, y = c.y, W = w * Math.max(0.05, sx), rot = c.rot || 0;
    const cr = Math.cos(rot), sr = Math.sin(rot), Q = (dx, dy) => ({ x: x + dx * cr - dy * sr, y: y + dx * sr + dy * cr });
    gl.fillStyle(face ? C.col : P.mari, 0.18); gl.fillCircle(x, y, 50);
    this.poly(g, [Q(-W / 2 - 2, -h / 2 - 2), Q(W / 2 + 2, -h / 2 - 2), Q(W / 2 + 2, h / 2 + 2), Q(-W / 2 - 2, h / 2 + 2)], INK, 1, 0);
    if (!face) {                                                                                     // the back: marigold, a cut-paper pattern
      this.poly(g, [Q(-W / 2, -h / 2), Q(W / 2, -h / 2), Q(W / 2, h / 2), Q(-W / 2, h / 2)], 0xd8302a, 1, 0);
      if (sx > 0.3) { this.poly(g, [Q(-W / 2 + 4, -h / 2 + 4), Q(W / 2 - 4, -h / 2 + 4), Q(W / 2 - 4, h / 2 - 4), Q(-W / 2 + 4, h / 2 - 4)], P.mari, 1, 0); const m = Q(0, 0); this.marigold(g, m.x, m.y, 9 * sx); for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const p = Q(dx * W * 0.28, dy * h * 0.32); this.marigold(g, p.x, p.y, 4 * sx); } }
      return;
    }
    this.poly(g, [Q(-W / 2, -h / 2), Q(W / 2, -h / 2), Q(W / 2, h / 2), Q(-W / 2, h / 2)], C.col, 1, 0);
    this.poly(g, [Q(-W / 2 + 3, -h / 2 + 3), Q(W / 2 - 3, -h / 2 + 3), Q(W / 2 - 3, h / 2 - 3), Q(-W / 2 + 3, h / 2 - 3)], 0xf8ecd0, 1, 0);
    if (sx < 0.6 || rot) return;
    const px = x, py = y - 4;                                                                        // the picture
    if (c.kind === 'gallo') { this.drawRooster(g, px, py + 12, 1, 0.9, t); }
    if (c.kind === 'luna') { g.fillStyle(0x1a2a6a, 1); g.fillRect(px - 22, py - 24, 44, 44); this.drawMoon(g, px, py - 2, 15, 0); for (let i = 0; i < 5; i++) { g.fillStyle(0xffffff, 1); g.fillRect(px - 18 + i * 9, py - 20 + (i * 7) % 14, 1.5, 1.5); } }
    if (c.kind === 'corazon') this.drawHeart(g, px, py - 2, 1, 0, true);
    if (c.kind === 'estrella') { g.fillStyle(0x1a2a6a, 1); g.fillRect(px - 22, py - 24, 44, 44); this.drawLotStar(g, px, py - 2, 17, t * 0.02); }
    if (c.kind === 'calavera') { g.fillStyle(0x2a1a3a, 1); g.fillRect(px - 22, py - 24, 44, 44); this.drawSugarSkull(g, px, py - 2, 1.3, 0); }
    if (this.lotT) { const T = this.lotT[c.i], N = this.lotN[c.i]; T.setText(C.name).setPosition(x, y + h / 2 - 9).setVisible(true); N.setText(String(C.n)).setPosition(x - W / 2 + 4, y - h / 2 + 4).setVisible(true); }
  }
  /** A painted rooster (EL GALLO): red comb and wattle, a white-and-orange body, a tail of green and blue sickle feathers, yellow legs. */
  drawRooster(g, x, y, dir, s, t, run = 0) {
    const X = (dx) => x + dx * dir * s, Y = (dy) => y + dy * s;
    for (let i = 0; i < 4; i++) { g.lineStyle(4 * s, [0x1a7a3a, 0x2a5ac8, 0x1a7a3a, 0x0a3a6a][i], 1); g.beginPath(); g.arc(X(-10), Y(-22), (12 + i * 3) * s, dir > 0 ? Math.PI * 0.9 : -Math.PI * 0.4, dir > 0 ? Math.PI * 1.45 : Math.PI * 0.1); g.strokePath(); } g.lineStyle(0);
    const lg = Math.sin(run * 0.6) * 5;
    for (const [d, ph] of [[-3, lg], [3, -lg]]) { g.lineStyle(2 * s, 0xe8b020, 1); g.lineBetween(X(d), Y(-8), X(d + ph * 0.6), Y(0)); g.lineStyle(0); }
    g.fillStyle(INK, 1); g.fillEllipse(X(0), Y(-16), 26 * s, 20 * s); g.fillStyle(0xf8f0e0, 1); g.fillEllipse(X(0), Y(-16), 23 * s, 17 * s);
    g.fillStyle(0xe87a2a, 1); g.fillEllipse(X(-2), Y(-14), 16 * s, 10 * s);
    g.fillStyle(INK, 1); g.fillCircle(X(9), Y(-28), 7 * s); g.fillStyle(0xf8f0e0, 1); g.fillCircle(X(9), Y(-28), 5.8 * s);
    g.fillStyle(0xd8302a, 1); for (let i = 0; i < 3; i++) g.fillCircle(X(6 + i * 3), Y(-34), 2.4 * s); g.fillEllipse(X(12), Y(-23), 3 * s, 5 * s);
    g.fillStyle(0xe8b020, 1); g.fillTriangle(X(14), Y(-29), X(19), Y(-27), X(14), Y(-26)); g.fillStyle(INK, 1); g.fillCircle(X(10), Y(-29), 1.2 * s);
  }
  /** A crescent moon with a sleepy face (LA LUNA), turned `rot`. */
  drawMoon(g, x, y, r, rot) {
    const pts = [], back = rot + Math.PI;                                                               // a real crescent: the outer arc, then back along a smaller arc set off toward its back
    for (let i = 0; i <= 14; i++) { const q = back - 2.5 + 5 * i / 14; pts.push({ x: x + Math.cos(q) * r, y: y + Math.sin(q) * r }); }
    const cx = x - Math.cos(back) * r * 0.42, cy = y - Math.sin(back) * r * 0.42;
    for (let i = 14; i >= 0; i--) { const q = back - 1.75 + 3.5 * i / 14; pts.push({ x: cx + Math.cos(q) * r * 0.78, y: cy + Math.sin(q) * r * 0.78 }); }
    this.poly(g, pts, 0xfff0a0, 1, 2);
    const ex = x + Math.cos(back) * r * 0.62, ey = y + Math.sin(back) * r * 0.62;                     // its sleepy eye
    g.lineStyle(1.5, INK, 1); g.lineBetween(ex - 2, ey, ex + 2, ey); g.lineStyle(0);
  }
  /** A red heart (EL CORAZÓN) with a shine, swelling by `beat`; on the card, an arrow through it. */
  drawHeart(g, x, y, s, beat, arrow) {
    const k = s * (1 + beat * 0.25), H = (r, c) => { g.fillStyle(c, 1); g.fillCircle(x - 6 * k, y - 4 * k, r * k); g.fillCircle(x + 6 * k, y - 4 * k, r * k); g.fillTriangle(x - (6 + r) * k, y - 2 * k, x + (6 + r) * k, y - 2 * k, x, y + 16 * k); };
    H(9.5, INK); H(8, 0xd81a3a); g.fillStyle(0xff8aa0, 1); g.fillCircle(x - 8 * k, y - 7 * k, 2.5 * k);
    if (arrow) { g.lineStyle(2, 0x6a4a2a, 1); g.lineBetween(x - 20, y + 10, x + 18, y - 14); g.lineStyle(0); g.fillStyle(0xc8c8d0, 1); g.fillTriangle(x + 18, y - 14, x + 12, y - 14, x + 16, y - 8); }
  }
  /** A five-pointed star (LA ESTRELLA). */
  drawLotStar(g, x, y, r, rot) {
    const pts = []; for (let i = 0; i < 10; i++) { const q = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; pts.push({ x: x + Math.cos(q) * rr, y: y + Math.sin(q) * rr }); }
    this.poly(g, pts, 0xffe060, 1, 2);
  }
  /** One living picture: the rooster charging, the moon rolling, the heart beating its rings, a star falling, the skull rolling. */
  drawLot(g, gl, L, t) {
    if (L.t < 0) return;
    if (L.kind === 'gallo') { this.drawRooster(g, L.x, 0, L.dir, 1.6, t, L.t); for (let i = 0; i < 3; i++) { g.fillStyle(0xd8b860, 0.5 - i * 0.15); g.fillCircle(L.x - L.dir * (30 + i * 12), -4, 6 - i); } }
    if (L.kind === 'luna') { gl.fillStyle(0xfff0a0, 0.25); gl.fillCircle(L.x, LUNA.y, LUNA.r * 1.6); this.drawMoon(g, L.x, LUNA.y, LUNA.r, L.rot); }
    if (L.kind === 'corazon') {
      if (L.R) { g.lineStyle(6, 0xff3a6a, 0.55 * (1 - L.q)); g.strokeEllipse(L.x, -30, L.R * 2, L.R * 1.6); g.lineStyle(2, 0xffc8d8, 0.9 * (1 - L.q)); g.strokeEllipse(L.x, -30, L.R * 2, L.R * 1.6); g.lineStyle(0); }
      gl.fillStyle(0xff3a6a, 0.25 + L.beat * 0.3); gl.fillCircle(L.x, L.y, 40); this.drawHeart(g, L.x, L.y, 2.2, L.beat, false);
    }
    if (L.kind === 'estrella' && L.y !== undefined) { gl.fillStyle(0xffe060, 0.3); gl.fillCircle(L.x, L.y, 22); this.drawLotStar(g, L.x, L.y, ESTRELLA.r, L.t * 0.2); g.lineStyle(2, 0xffe060, 0.5); g.lineBetween(L.x, L.y - 10, L.x, L.y - 60); g.lineStyle(0); }
    if (L.kind === 'calavera') { gl.fillStyle(P.purple, 0.2); gl.fillCircle(L.x, -CALAVERA.r, CALAVERA.r * 1.4); this.drawSugarSkull(g, L.x, -CALAVERA.r, 2.6, L.rot); }
  }
  /** LA TRAJINERA: a painted hull, a canopy roof on posts, an arch of flowers with MARÍA on it, a skeleton boatman with his pole, a skeleton guitarist on board, mist. */
  drawTraj(b, g, gl, T, t) {
    const half = TRAJ.w / 2, x = T.x, y = T.y, d = T.dir, roofY = y - TRAJ.roof, ghost = 0.92;
    gl.fillStyle(0x8affe8, 0.15); gl.fillEllipse(x, y - 20, TRAJ.w * 1.3, 90);
    for (const px of [x - half + 14, x - half / 3, x + half / 3, x + half - 14]) this.box(b, px - 2, roofY, 4, y - TRAJ.hull - roofY, 0x5a3a20);   // posts
    this.box(b, x - half + 8, roofY - 5, TRAJ.w - 16, 6, 0xf8ecd0); for (let i = 0; i < 10; i++) { const fx = x - half + 12 + i * (TRAJ.w - 24) / 9; b.fillStyle(BOAT.bands[i % 4], 1); b.fillTriangle(fx - 6, roofY + 1, fx + 6, roofY + 1, fx, roofY + 8); }   // the canopy + its scalloped edge
    const ax = x + d * (half - 22), ay = roofY - 4;                                                   // the arch of flowers at the bow
    for (let i = 0; i <= 12; i++) { const q = Math.PI * (i / 12); this.marigold(b, ax + Math.cos(q) * 26, ay - Math.sin(q) * 22, 4); }
    b.fillStyle(INK, ghost); b.fillRect(ax - 22, ay - 16, 44, 10); b.fillStyle(0xf8ecd0, ghost); b.fillRect(ax - 21, ay - 15, 42, 8);
    for (let i = 0; i < BOAT.name.length; i++) { b.fillStyle(BOAT.bands[i % 4], 1); b.fillRect(ax - 17 + i * 7.5, ay - 13, 5, 4); }   // MARÍA, painted letter by letter
    this.drawSkelSmall(b, x - d * 10, y - TRAJ.hull, d, t, 'guitar');                                // a skeleton strumming on board
    const sx = x - d * (half - 8), sy = y - TRAJ.hull, sw = T.swing < 12 ? T.swing / 12 : T.swing > TRAJ.swing - TRAJ.warn ? -0.25 : 0;   // the boatman at the stern
    this.drawSkelSmall(b, sx, sy, d, t, 'row');
    const pa = sw > 0 ? lerp(-2.0, -0.15, sw) : sw < 0 ? -2.0 : 2.2;                                // his pole (0 = ahead, -1.57 = up): poling back in the mist, raised, swept over the roof
    const pe = { x: sx, y: sy - 30 }, L = TRAJ.reach * 1.1, tip = { x: sx + Math.cos(pa) * d * L, y: sy - 30 + Math.sin(pa) * L };
    this.limb(g, { x: pe.x - (tip.x - pe.x) * 0.15, y: pe.y - (tip.y - pe.y) * 0.15 }, tip, 3, 0x8a6a3a);
    if (T.swing > TRAJ.swing - TRAJ.warn) { gl.fillStyle(0x8affe8, 0.5); gl.fillCircle(tip.x, tip.y, 8); }
    if (T.swing > 0 && T.swing < 12) { for (let i = 0; i < 6; i++) { const q = lerp(-2.0, pa, i / 5), r = L * 0.95; g.fillStyle(0x8affe8, 0.15 + i * 0.08); g.fillCircle(sx + Math.cos(q) * d * r, sy - 30 + Math.sin(q) * r, 5); } }
    this.poly(g, [{ x: x - half, y: y - TRAJ.hull }, { x: x + half, y: y - TRAJ.hull }, { x: x + half - 10, y }, { x: x - half + 10, y }], BOAT.bands[0], ghost, 2);   // the hull, its painted bands and flowers
    for (let i = 1; i < 4; i++) { g.fillStyle(BOAT.bands[i], ghost); g.fillRect(x - half + 4 + i * 2, y - TRAJ.hull + i * 6, TRAJ.w - 8 - i * 4, 4); }
    for (let i = 0; i < 6; i++) this.marigold(g, x - half + 18 + i * (TRAJ.w - 36) / 5, y - TRAJ.hull + 4, 3.5);
    for (let i = 0; i < 4; i++) { const k = ((t * 0.02 + i / 4) % 1); g.fillStyle(0xc8fff4, 0.3 * (1 - k)); g.fillEllipse(x + (i - 1.5) * 40, y + 6 + k * 6, 60 + k * 30, 10); }   // mist under the keel
  }
  /** A little skeleton on the boat: the boatman standing at the stern, or a guitarist sitting. */
  drawSkelSmall(g, x, y, d, t, kind) {
    const bone = P.bone, bob = Math.sin(t * 0.15) * 1.5;
    if (kind === 'row') {
      this.limb(g, { x, y }, { x: x - d * 3, y: y - 16 }, 3, bone); this.limb(g, { x: x + d * 4, y }, { x: x - d * 3, y: y - 16 }, 3, bone);
      this.limb(g, { x: x - d * 3, y: y - 16 }, { x: x - d * 2, y: y - 32 + bob }, 4, bone);
      g.fillStyle(INK, 1); g.fillCircle(x - d * 2, y - 39 + bob, 6.5); g.fillStyle(bone, 1); g.fillCircle(x - d * 2, y - 39 + bob, 5.5); g.fillStyle(INK, 1); g.fillCircle(x, y - 40 + bob, 1.6); g.fillCircle(x - d * 4, y - 40 + bob, 1.6);
      this.poly(g, [{ x: x - d * 2 - 12, y: y - 43 + bob }, { x: x - d * 2 + 12, y: y - 43 + bob }, { x: x - d * 2 + 5, y: y - 50 + bob }, { x: x - d * 2 - 5, y: y - 50 + bob }], P.straw, 1, 1);
      return;
    }
    this.limb(g, { x: x - 6, y }, { x: x + 4, y: y - 8 }, 3, bone); this.limb(g, { x: x + 4, y: y - 8 }, { x: x + 2, y: y - 22 }, 4, bone);
    g.fillStyle(INK, 1); g.fillCircle(x + 2, y - 29 + bob, 6); g.fillStyle(bone, 1); g.fillCircle(x + 2, y - 29 + bob, 5); g.fillStyle(INK, 1); g.fillCircle(x, y - 30 + bob, 1.4); g.fillCircle(x + 4, y - 30 + bob, 1.4);
    g.fillStyle(INK, 1); g.fillEllipse(x + 6, y - 14, 15, 10); g.fillStyle(0xc87a3a, 1); g.fillEllipse(x + 6, y - 14, 13, 8); g.fillStyle(INK, 1); g.fillCircle(x + 6, y - 14, 2);
    this.limb(g, { x: x + 10, y: y - 16 }, { x: x + 22, y: y - 26 }, 2, 0x6a4a2a);
  }
}
