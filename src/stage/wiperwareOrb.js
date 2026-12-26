// THE BUFFERING EYE - WIPERWARE's web orb, redrawn and given a will of its own (copied onto WiperwareBossStage at the
// bottom of wiperwareBossStage.js, like the cinema and the viruses; a name used twice throws on load).
// THE LOOK (drawn every frame as real pixel art by a PixelPen - `orbPen`, canvas `ww_orbpen` - shown at `ORBX.sc`x
// like his renders, in place of the old 8-frame `orb.png`): a black glass globe with a red wireframe world turning
// inside it, tilted on its axis; in its middle AN EYE - the iris is a BUFFERING WHEEL (eight dots chasing round, a
// white head fading to red) and the pupil is a tiny MOUSE CURSOR; it looks at the nearest fighter, blinks, squints
// shut into ^ ^ when he laughs, turns into a red X for a moment when he's hurt, spins white-hot when it charges.
// A tilted ring orbits it with THREE SATELLITE NODES riding it (four in DECAY MODE), passing behind and in front,
// beaming packets into it. Red / cyan copies split off it when it glitches (`orbGhost`), it leaves afterimages when it
// moves fast, kicks back when it fires, and it cracks as the fight goes on (phase 2: a hairline, phase 3: split).
// DECAY MODE turns it blood-red and black like everything else.
// THREE ATTACKS OF ITS OWN (tunables `NF`, `TRACE`, `MESH`):
//   404 NOT FOUND (`nf`): the orb glitches out of existence ("404") and blinks back in somewhere near you (a dotted
//     "?" outline shows where first), bursting a ring of links each time; the last time it appears right over you and
//     plunges into the board - shockwaves both ways.
//   TRACEROUTE (`trace`): numbered HOPS pop up round the arena joined by dotted lines (low, high, low...), then a
//     packet shoots from the orb hop to hop, burning each line into a beam behind it for a moment. Read the route.
//   MESH NETWORK (`mesh`, phase 2+): the satellites tear off the ring and spread round the arena; the lines between
//     them crackle (dashed), then go solid - a web of beams - three layouts in a row. Find the hole.
import { sfx } from '../audio/sfx.js';
import { PixelPen } from './pixelPen.js';

// the look: canvas size (art pixels), shown at this scale, the globe's radius (art px), how far the eye looks,
// how often it blinks (frames between, random within), the orbit ring's size and tilt
export const ORBX = { pen: 80, sc: 2.5, r: 17, look: 4.5, blink: [140, 300], ring: [31, 8, -0.38] };
// 404 NOT FOUND: hops by difficulty, the warning before each, links in each burst and their speed / hit, the plunge
export const NF = { hops: [3, 4, 5], warn: 34, burst: [6, 8, 10], v: 3.6, hit: [7, [60, 4.4, 0.6]], drop: { warn: 44, v: 15, r: 30, hit: [14, [80, 6.2, 0.9]] } };
// TRACEROUTE: hops by difficulty, frames to show the route, frames per hop for the packet, how long a burnt line stays
// live, its half-width, its hit
export const TRACE = { hops: [4, 5, 6], warn: 66, each: 10, linger: 24, w: 7, hit: [9, [45, 5.2, 0.7]] };
// MESH NETWORK: layouts in a row, the crackle before, how long the beams are live, the move to the next layout, the
// beam's half-width and hit, the layouts (art: x, y of each node; 3-node ones first, 4-node from HARD)
export const MESH = {
  rounds: 3, warn: 50, live: 24, move: 36, w: 7, hit: [11, [90, 5.4, 0.7]],
  three: [[[-235, -22], [235, -22], [0, -215]], [[-235, -175], [235, -175], [0, -24]], [[-240, -120], [60, -22], [180, -215]], [[240, -120], [-60, -22], [-180, -215]]],
  four: [[[-125, -210], [125, -210], [235, -36], [-235, -36]], [[-235, -190], [-30, -22], [30, -22], [235, -190]], [[-200, -24], [0, -130], [200, -24], [0, -235]]],
};
// colours: normal and DECAY MODE
const PAL = {
  base: { ink: 0x0a0206, glass: 0x1c040a, glass2: 0x2c0810, grid: 0x8e1420, grid2: 0xe0303c, ring: 0x9e1018, ring2: 0xff5a5a, node: 0xd6d4d0, beam: 0xff3a4a, eye: 0x060004, white: 0xffffff },
  decay: { ink: 0x000000, glass: 0x100000, glass2: 0x1e0000, grid: 0x5a0000, grid2: 0xd00010, ring: 0x7a0008, ring2: 0xff2020, node: 0xff8a8a, beam: 0xff1010, eye: 0x000000, white: 0xffd0d0 },
};
// the buffering wheel's dots, head first
const WHEEL = [0xffffff, 0xffc8c8, 0xff7a7a, 0xe02a3a, 0xa01020, 0x6a0a16, 0x4a0810, 0x3a060c];
const lerp = (a, b, k) => a + (b - a) * k;

/** THE BUFFERING EYE: the web orb's look and its three attacks (mixed into WiperwareBossStage). */
export class WiperOrb {
  // ------------------------------------------------------------------ the look
  /** Makes its pixel pen, glitch ghosts and effects layers (from draw(), where the old orb image sat). */
  orbMakeWorld(s, world) {
    const O = this.orb;
    Object.assign(O, { spin: 0, ring: 0, wheel: 0, eye: 1, blinkT: 120, lx: 0, ly: 0, kick: 0, kx: 0, ky: 0, gone: 0, split: 0, hurt: 0, trail: [], lastX: O.x, lastY: O.y, sats: null });
    this.orbFxG = s.add.graphics(); world.push(this.orbFxG);
    this.orbGhost = [0xff2040, 0x40e0ff].map((c) => { const im = s.add.image(0, 0, 'ww_orbpen').setScale(ORBX.sc).setOrigin(0).setTint(c).setBlendMode(1).setVisible(false); return im; });
    this.orbPen = new PixelPen(s, 'ww_orbpen', ORBX.pen, ORBX.pen);
    for (const im of this.orbGhost) { im.setTexture('ww_orbpen'); world.push(im); }
    this.orbPen.img.setScale(ORBX.sc); world.push(this.orbPen.img);
    this.orbTopG = s.add.graphics(); world.push(this.orbTopG);
    this.orbNF = null; this.orbTrace = null; this.orbMesh = null;
  }
  /** Every frame of its own life (from step): blinks, kicks, glitches, its afterimages, where it looks. */
  stepOrb(match) {
    const O = this.orb; if (!O || O.spin === undefined) return;
    const live = match.fighters.filter((f) => f.alive && f.state !== 'respawn');
    const tg = live.length ? live.reduce((a, f) => (Math.hypot(f.x - O.x, f.y - O.y) < Math.hypot(a.x - O.x, a.y - O.y) ? f : a)) : null;
    const dx = tg ? tg.x - O.x : 0, dy = tg ? tg.y - 30 - O.y : 40, d = Math.hypot(dx, dy) || 1;
    O.lx = lerp(O.lx, dx / d * ORBX.look, 0.15); O.ly = lerp(O.ly, dy / d * ORBX.look, 0.15);
    const hot = Math.max(0, O.glow);
    O.spin += 0.025 + hot * 0.12; O.ring += 0.035 + hot * 0.1; O.wheel += 0.18 + hot * 0.5;
    if (--O.blinkT <= 0) { O.blinkT = ORBX.blink[0] + Math.floor(Math.random() * (ORBX.blink[1] - ORBX.blink[0])); O.blinking = 10; }
    if (O.blinking > 0) O.blinking--;
    O.eye = O.blinking > 0 ? Math.abs(O.blinking - 5) / 5 : lerp(O.eye, 1, 0.3);
    O.kick *= 0.82; O.split *= 0.9; if (O.hurt > 0) O.hurt--;
    if (this.boss && this.boss.flash > 6) O.hurt = 22;
    if (this.glitchK > 0 || this.face === 'corrupted') O.split = Math.max(O.split, 0.8);
    if (Math.random() < 0.006) O.split = 1;                                // (now and then it glitches by itself)
    const v = Math.hypot(O.x - O.lastX, O.y - O.lastY);
    if (v > 3.5 && this.t % 2 === 0) O.trail.push({ x: O.x, y: O.y, life: 12 });
    for (const p of O.trail) p.life--; O.trail = O.trail.filter((p) => p.life > 0);
    O.lastX = O.x; O.lastY = O.y;
    if (hot > 0.3 && this.t % 2 === 0) {                                   // charging: sparks stream into it
      const q = Math.random() * Math.PI * 2, r = 50 + Math.random() * 30;
      this.pix.push({ x: O.x + Math.cos(q) * r, y: O.y + Math.sin(q) * r, vx: -Math.cos(q) * r / 14, vy: -Math.sin(q) * r / 14, life: 14, s: 2 + Math.random() * 2, c: this.decayed ? 0xff2020 : [0xffffff, 0xff5a5a][this.t % 2] });
    }
  }
  /** Kicks the orb back (it just fired toward dx, dy) and flares it. */
  orbKick(dx, dy) { const O = this.orb, d = Math.hypot(dx, dy) || 1; O.kick = 1; O.kx = -dx / d; O.ky = -dy / d; O.glow = 1; }
  /** Draws it: the pen's pixel-art globe, its ghosts, aura, afterimages and the detached satellites (from renderHim). */
  drawOrb(vis) {
    const O = this.orb, pen = this.orbPen; if (!pen) return;
    if (this.orbIm) this.orbIm.setVisible(false);
    const fx = this.orbFxG, top = this.orbTopG; fx.clear(); top.clear();
    const show = vis && !this.orbGone && O.gone < 0.98;
    pen.img.setVisible(show); this.orbGhost.forEach((im) => im.setVisible(false));
    this.drawOrbAttacks(fx, top);
    if (!show) return;
    const P = this.decayed ? PAL.decay : PAL.base, t = this.t, R = ORBX.r, C = ORBX.pen / 2, hot = Math.max(0, O.glow);
    const ox = O.x + O.kx * O.kick * 10, oy = O.y + O.ky * O.kick * 10 + (O.tx === null ? 0 : Math.sin(t * 0.2) * 1.5);
    // behind it: a soft aura that breathes (brighter while it charges), afterimages where it's been
    const RR = R * ORBX.sc, br = Math.sin(t * 0.08) * 3;                  // a pool of dark so it stands out of his red void, a red rim breathing round it
    for (let i = 4; i >= 0; i--) { fx.fillStyle(0x000000, 0.16 * (1 - O.gone)); fx.fillCircle(ox, oy, RR + 4 + i * 8 + br); }
    fx.lineStyle(2, P.beam, (0.35 + hot * 0.5) * (1 - O.gone)); fx.strokeCircle(ox, oy, RR + 14 + br);
    fx.lineStyle(1, P.beam, (0.15 + hot * 0.3) * (1 - O.gone)); fx.strokeCircle(ox, oy, RR + 24 + br * 1.6);
    for (const p of O.trail) { fx.fillStyle(P.ring2, p.life / 12 * 0.35); fx.fillCircle(p.x, p.y, R * ORBX.sc * (0.6 + p.life / 40)); fx.lineStyle(1, P.white, p.life / 12 * 0.3); fx.strokeCircle(p.x, p.y, R * ORBX.sc * 0.9); }
    const redraw = !O.drawn || this.t % (this.watched ? 2 : 8) === 0;      // (the pixel art is redrawn at 30 fps while someone watches - plenty for pixel art, half the cost - and rarely in the sim)
    if (redraw) {
      O.drawn = true;
      pen.begin(0, 0);
      // the orbit ring and its satellites: the back half first, behind the globe
      const [ra, rb, tilt] = ORBX.ring, ct = Math.cos(tilt), st = Math.sin(tilt);
      const ringAt = (q, s = 1) => { const x = Math.cos(q) * ra * s, y = Math.sin(q) * rb * s; return { x: C + x * ct - y * st, y: C + x * st + y * ct, z: Math.sin(q) }; };
      const nSat = this.decayed ? 4 : 3, sats = O.sats ? [] : Array.from({ length: nSat }, (_, i) => ({ q: O.ring + i * Math.PI * 2 / nSat }));
      const ringPts = (back) => { const pts = []; for (let k = 0; k <= 24; k++) { const q = (back ? Math.PI : 0) + k / 24 * Math.PI; pts.push(ringAt(q)); } return pts; };
      pen.lineStyle(1, P.ring, 1); pen.strokePoints(ringPts(true));
      for (const s of sats) { const p = ringAt(s.q); if (p.z < 0) { pen.fillStyle(P.ring, 1); pen.fillRect(p.x - 1, p.y - 1, 3, 3); } }
      // the globe: black glass, a darker lower half, the turning wireframe world (tilted), cracks by phase
      pen.fillStyle(P.glass, 1); pen.fillCircle(C, C, R);
      pen.fillStyle(P.glass2, 1); pen.fillEllipse(C - 3, C - 4, R * 1.2, R * 1.1);
      const axis = 0.35, ca = Math.cos(axis), sa = Math.sin(axis), proj = (lat, lon) => {
        const x = Math.cos(lat) * Math.sin(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon);
        return { x: C + (x * ca - y * sa) * (R - 1), y: C + (x * sa + y * ca) * (R - 1), z };
      };
      const gridC = hot > 0.4 ? P.grid2 : P.grid;
      pen.lineStyle(1, gridC, 1);
      for (let j = 0; j < 6; j++) {                                          // longitudes (only their front halves)
        const lon = O.spin + j * Math.PI / 6; let run = [];
        for (let k = 0; k <= 16; k++) { const p = proj(-Math.PI / 2 + k / 16 * Math.PI, lon); if (p.z > 0) run.push(p); else { if (run.length > 1) pen.strokePoints(run); run = []; } }
        if (run.length > 1) pen.strokePoints(run);
    }
    for (const lat of [-0.95, -0.5, 0, 0.5, 0.95]) {                       // latitudes
      let run = [];
      for (let k = 0; k <= 24; k++) { const p = proj(lat, O.spin + k / 24 * Math.PI * 2); if (p.z > 0) run.push(p); else { if (run.length > 1) pen.strokePoints(run); run = []; } }
      if (run.length > 1) pen.strokePoints(run);
    }
    if (this.ph >= 2) { pen.lineStyle(1, P.ring2, 1); pen.strokePoints([{ x: C + 6, y: C - R + 1 }, { x: C + 3, y: C - 9 }, { x: C + 7, y: C - 6 }, { x: C + 4, y: C - 2 }]); }
    if (this.ph >= 3) pen.strokePoints([{ x: C - R + 2, y: C + 5 }, { x: C - 9, y: C + 4 }, { x: C - 7, y: C + 8 }, { x: C - 2, y: C + 9 }, { x: C + 1, y: C + R - 1 }]);
    // THE EYE: a socket, the buffering-wheel iris looking at you, the cursor pupil; X when hurt, ^ when he laughs
    const ex = C + O.lx, ey = C + O.ly, laugh = this.face === 'laughing' || this.face === 'kl_grin';
    pen.fillStyle(P.eye, 1); pen.fillEllipse(ex, ey, 20, 20 * Math.max(0.25, O.eye));
    if (O.hurt > 0) {                                                     // ERROR: a red X
      pen.lineStyle(2, P.ring2, 1); pen.lineBetween(ex - 4, ey - 4, ex + 4, ey + 4); pen.lineBetween(ex + 4, ey - 4, ex - 4, ey + 4);
    } else if (laugh) {                                                   // squinting shut, ^
      pen.lineStyle(2, P.ring2, 1); pen.strokePoints([{ x: ex - 5, y: ey + 2 }, { x: ex, y: ey - 3 }, { x: ex + 5, y: ey + 2 }]);
    } else if (O.eye < 0.3) {                                             // mid-blink: a slit
      pen.fillStyle(P.ring2, 1); pen.fillRect(ex - 5, ey, 10, 1);
    } else {
      const head = Math.floor(O.wheel) % 8;
      for (let i = 0; i < 8; i++) {
        const q = i / 8 * Math.PI * 2 - Math.PI / 2, age = (head - i + 8) % 8, c = hot > 0.4 ? (age < 4 ? P.white : WHEEL[age]) : WHEEL[age];
        pen.fillStyle(this.decayed && age > 0 ? [0xff4a4a, 0xd01010, 0x900008, 0x600004, 0x400000, 0x300000, 0x200000][age - 1] : c, 1);
        pen.fillRect(ex + Math.cos(q) * 6.5 - 1, ey + Math.sin(q) * 6.5 * O.eye - 1, 2, 2);
      }
      pen.fillStyle(P.white, 1);                                          // the pupil: a tiny mouse cursor
      const px = Math.round(ex - 1), py = Math.round(ey - 2);
      pen.fillRect(px, py, 1, 4); pen.fillRect(px + 1, py + 1, 1, 2); pen.fillRect(px + 2, py + 2, 1, 1);
    }
    pen.fillStyle(P.white, 1); pen.fillRect(C - 9, C - 10, 2, 2); pen.fillRect(C - 11, C - 7, 1, 1);   // the glass's shine
    // the front half of the ring, its satellites with packets running into the globe
    pen.lineStyle(1, P.ring2, 1); pen.strokePoints(ringPts(false));
    for (const s of sats) {
      const p = ringAt(s.q); if (p.z < 0) continue;
      const u = ((t * 0.04 + s.q) % 1 + 1) % 1;
      pen.fillStyle(P.beam, 1); pen.fillRect(lerp(p.x, C, u), lerp(p.y, C, u), 1, 1);
      pen.fillStyle(P.node, 1); pen.fillRect(p.x - 1, p.y - 1, 3, 3); pen.fillStyle(P.beam, 1); pen.fillRect(p.x, p.y, 1, 1);
    }
    pen.finish(P.ink, (this.boss && this.boss.flash > 0 && this.boss.flash % 4 < 2) || O.kick > 0.85);
    }
    const x0 = Math.round(ox - C * ORBX.sc), y0 = Math.round(oy - C * ORBX.sc), fade = 1 - O.gone;
    pen.img.setPosition(x0, y0).setAlpha(fade);
    if (O.split > 0.1) this.orbGhost.forEach((im, i) => im.setVisible(true).setPosition(x0 + (i ? 1 : -1) * O.split * 6, y0 + (Math.random() - 0.5) * O.split * 3).setAlpha(0.55 * O.split * fade));
    // in front: a shine on the kick, a ring of light while it's hot
    if (hot > 0.2) { top.lineStyle(2, P.white, hot * 0.6); top.strokeCircle(ox, oy, R * ORBX.sc + 6 + (1 - hot) * 20); }
  }

  // ------------------------------------------------------------------ 404 NOT FOUND
  /** 404 NOT FOUND starts: the orb picks its first hop near you. */
  start_nf(match, a) {
    const T = this.boss ? this.boss.cfg.tier : 0;
    a.n = NF.hops[Math.max(0, Math.min(2, T))]; a.burst = NF.burst[Math.max(0, Math.min(2, T))]; a.i = 0; a.st = 'out'; a.t0 = 0;
    this.setFace('smug', 260); this.quip('nf', '404: TARGET NOT FOUND. ...JUST KIDDING.');
    this.orbNF = { tags: [], next: null, col: null };
    this.nfPick(match, a);
  }
  /** Picks where the orb blinks in next (near a fighter; the last one is right over them). */
  nfPick(match, a) {
    const f = this.victim(match), fx = f ? f.x : 0, last = a.i >= a.n - 1;
    const x = last ? Math.max(-250, Math.min(250, fx)) : Math.max(-250, Math.min(250, fx + (Math.random() < 0.5 ? -1 : 1) * (70 + Math.random() * 90)));
    const y = last ? -250 : -130 - Math.random() * 110;
    this.orbNF.next = { x, y, last };
  }
  /** One frame of 404 NOT FOUND: blink out, the "?" where it'll be, blink in with a ring of links; the plunge. */
  atk_nf(match, a, out) {
    const O = this.orb, N = this.orbNF; if (!N) return true;
    a.t0++;
    if (a.st === 'out') {                                                 // glitching out of existence
      O.gone = Math.min(1, a.t0 / 8); O.split = 1; O.tx = O.x; O.ty = O.y; O.k = 1;
      if (a.t0 === 1) { N.tags.push({ x: O.x, y: O.y, t: 0 }); sfx('glitch', 0.6, 1.4); }
      if (a.t0 >= NF.warn) { a.st = 'in'; a.t0 = 0; }
      return false;
    }
    if (a.st === 'in') {                                                  // blink back in where the "?" was
      const n = N.next; O.x = O.tx = n.x; O.y = O.ty = n.y; O.k = 1; O.gone = 0; O.split = 1;
      O.trail = []; O.lastX = O.x; O.lastY = O.y;
      sfx('ding', 0.7, 1.6); sfx('laser', 0.4, 1.8); this.flash(0xff3a3a, 0.12);
      for (let i = 0; i < 14; i++) { const q = i / 14 * Math.PI * 2; this.pix.push({ x: O.x, y: O.y, vx: Math.cos(q) * 3, vy: Math.sin(q) * 3, life: 16, s: 3, c: [0xffffff, 0xff3a3a][i % 2] }); }
      if (n.last) { a.st = 'hang'; a.t0 = 0; N.col = { x: n.x }; sfx('warn', 0.7, 1.2); return false; }
      const off = Math.random() * Math.PI;
      for (let i = 0; i < a.burst; i++) { const q = off + i / a.burst * Math.PI * 2; this.shots.push({ kind: 'link', x: O.x, y: O.y, ux: Math.cos(q), uy: Math.sin(q), v: NF.v, s: 0, delay: 0, ph: 0, straight: true, id: this.nid('nf'), hit: NF.hit, r: 7 }); }
      this.orbKick(0, -1);
      a.i++; this.nfPick(match, a); a.st = 'wait'; a.t0 = 0;
      return false;
    }
    if (a.st === 'wait') { if (a.t0 >= 10) { a.st = 'out'; a.t0 = 0; } return false; }
    if (a.st === 'hang') {                                                // over you: a red column on the board, it charges
      O.glow = 1; const f = this.victim(match);
      if (f && a.t0 < NF.drop.warn - 14) { N.col.x = lerp(N.col.x, Math.max(-250, Math.min(250, f.x)), 0.08); O.tx = N.col.x; O.k = 0.2; }
      if (a.t0 >= NF.drop.warn) { a.st = 'drop'; a.t0 = 0; a.id = this.nid('nfdrop'); sfx('whoosh', 0.8, 0.8); }
      return false;
    }
    if (a.st === 'drop') {                                                // the plunge
      O.k = 1; O.ty = O.y = Math.min(-26, O.y + NF.drop.v); O.tx = O.x;
      const r = NF.drop.r; if (out) out.push(this.bhit(a.id, O.x - r, O.y - r, O.x + r, O.y + r, ...NF.drop.hit, { radial: true }));
      if (O.y <= -26 && a.t0 > 2) {
        a.st = 'land'; a.t0 = 0; N.col = null;
        for (const d of [-1, 1]) this.waves.push({ x: O.x, dir: d, id: this.nid('nfw'), v: 6.5 });
        sfx('bighit', 1, 0.7); sfx('glass', 0.6, 1.4); match.shake(10, 14); this.impact(match, O.x, 0); this.flash(0xffffff, 0.25); O.split = 1;
      }
      return false;
    }
    if (a.st === 'land') {                                                // stuck in the board a moment, then home
      if (a.t0 === 30) { O.tx = null; O.k = 0.06; }
      if (a.t0 >= 50) { this.orbNF = null; return true; }
      return false;
    }
    return true;
  }

  // ------------------------------------------------------------------ TRACEROUTE
  /** TRACEROUTE starts: the orb goes to a corner, the route's hops are laid out (low, high, low ... across the board). */
  start_trace(match, a) {
    const T = this.boss ? this.boss.cfg.tier : 0, n = TRACE.hops[Math.max(0, Math.min(2, T))], f = this.victim(match);
    const sd = f && f.x > 0 ? -1 : 1; this.orb.tx = sd * 250; this.orb.ty = -260; this.orb.k = 0.08;
    const hops = [];
    for (let i = 0; i < n; i++) { const k = n > 1 ? i / (n - 1) : 0.5; hops.push({ x: sd * (230 - 460 * k) + (Math.random() - 0.5) * 40, y: i % 2 ? -150 - Math.random() * 60 : -26 - Math.random() * 14, ms: 3 + Math.floor(Math.random() * 90) }); }
    this.orbTrace = { hops, shown: 0, seg: -1, u: 0, live: [], px: null, py: null };
    a.t0 = 0; a.st = 'show';
    this.setFace('scanning', 200); this.quip('trace', 'TRACING ROUTE TO USER...');
    sfx('dialup', 0.25, 1.8);
  }
  /** One frame of TRACEROUTE: the hops appear one by one, then the packet runs the route burning each line. */
  atk_trace(match, a, out) {
    const R = this.orbTrace, O = this.orb; if (!R) return true;
    a.t0++;
    const W = TRACE.w;
    for (const L of R.live) {                                             // burnt lines: live for a moment
      L.t++;
      if (out && L.t <= TRACE.linger) { const n = Math.max(1, Math.ceil(Math.hypot(L.x2 - L.x1, L.y2 - L.y1) / 14)); for (let k = 0; k <= n; k++) { const x = lerp(L.x1, L.x2, k / n), y = lerp(L.y1, L.y2, k / n); out.push(this.bhit(L.id, x - W, y - W, x + W, y + W, ...TRACE.hit, { dirX: Math.sign(L.x2 - L.x1) || 1 })); } }
    }
    R.live = R.live.filter((L) => L.t < TRACE.linger + 14);
    if (a.st === 'show') {
      O.glow = 0.6;
      const per = this.sp(TRACE.warn) / R.hops.length, n = Math.min(R.hops.length, Math.floor(a.t0 / per) + 1);
      if (n > R.shown) { R.shown = n; sfx('select', 0.6, 1 + n * 0.1); }
      if (a.t0 >= this.sp(TRACE.warn) + 16) { a.st = 'run'; a.t0 = 0; R.seg = 0; R.u = 0; R.px = O.x; R.py = O.y; this.orbKick(R.hops[0].x - O.x, R.hops[0].y - O.y); sfx('laser', 0.7, 1.4); }
      return false;
    }
    if (a.st === 'run') {
      const from = R.seg === 0 ? { x: O.x, y: O.y } : R.hops[R.seg - 1], to = R.hops[R.seg];
      R.u += 1 / TRACE.each; R.px = lerp(from.x, to.x, Math.min(1, R.u)); R.py = lerp(from.y, to.y, Math.min(1, R.u));
      if (R.u >= 1) {
        R.live.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, t: 0, id: this.nid('trace') });
        match.popText({ x: to.x, y: to.y - 16 }, 'HOP ' + (R.seg + 1) + '  ' + to.ms + 'ms', '#ff8a8a');
        sfx('ding', 0.5, 1.3 + R.seg * 0.12); match.shake(2, 3);
        R.seg++; R.u = 0;
        if (R.seg >= R.hops.length) { a.st = 'end'; a.t0 = 0; R.px = null; match.popText({ x: to.x, y: to.y - 34 }, 'USER REACHED', '#ffffff'); }
      }
      return false;
    }
    if (a.st === 'end') { if (a.t0 >= TRACE.linger + 16) { this.orbTrace = null; O.tx = null; return true; } return false; }
    return true;
  }

  // ------------------------------------------------------------------ MESH NETWORK
  /** MESH NETWORK starts: the orb rises to the middle and its satellites tear off the ring. */
  start_mesh(match, a) {
    const O = this.orb, T = this.boss ? this.boss.cfg.tier : 0;
    O.tx = 0; O.ty = -280; O.k = 0.06;
    const four = T >= 1 || this.decayed, pick = (L) => L[Math.floor(Math.random() * L.length)];
    a.layouts = Array.from({ length: MESH.rounds }, () => pick(four ? MESH.four : MESH.three));
    const n = a.layouts[0].length;
    O.sats = Array.from({ length: n }, (_, i) => ({ x: O.x + Math.cos(i * 2) * 30, y: O.y + Math.sin(i * 2) * 10, tx: 0, ty: 0 }));
    this.orbMesh = { lines: [], st: 'go', live: 0, round: 0 };
    a.r = 0; a.t0 = 0; a.st = 'go';
    this.meshPlace(a);
    this.setFace('smug', 300); this.quip('mesh', 'CONNECTING NODES... ALL OF THEM.');
    sfx('servo', 0.7, 1.4); sfx('dialup', 0.3, 1.5);
  }
  /** Sends the satellites to this round's layout (a little shuffled) and links them up in a ring. */
  meshPlace(a) {
    const L = a.layouts[a.r], S = this.orb.sats;
    S.forEach((s, i) => { const p = L[i % L.length]; s.tx = p[0] + (Math.random() - 0.5) * 24; s.ty = p[1] + (Math.random() - 0.5) * 14; });
    this.orbMesh.lines = S.map((s, i) => ({ a: i, b: (i + 1) % S.length, id: this.nid('mesh') }));
  }
  /** One frame of MESH NETWORK: the nodes move into place, crackle, go live, move on; three times, then home. */
  atk_mesh(match, a, out) {
    const M = this.orbMesh, S = this.orb.sats; if (!M || !S) return true;
    a.t0++;
    for (const s of S) { s.x = lerp(s.x, s.tx, 0.12); s.y = lerp(s.y, s.ty, 0.12); }
    M.st = a.st;
    if (a.st === 'go') { if (a.t0 >= this.sp(MESH.move)) { a.st = 'warn'; a.t0 = 0; sfx('buzz', 0.4, 1.6); } return false; }
    if (a.st === 'warn') { this.orb.glow = 0.7; if (a.t0 % 12 === 0) sfx('buzz', 0.25, 1.8 + Math.random() * 0.4); if (a.t0 >= this.sp(MESH.warn)) { a.st = 'live'; a.t0 = 0; sfx('laser', 0.9, 0.8); sfx('bighit', 0.4, 1.6); match.shake(5, 8); this.flash(0xff3a3a, 0.15); this.orbKick(0, 1); } return false; }
    if (a.st === 'live') {
      if (out) for (const L of M.lines) {
        const p = S[L.a], q = S[L.b], n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 14)), W = MESH.w;
        for (let k = 0; k <= n; k++) { const x = lerp(p.x, q.x, k / n), y = lerp(p.y, q.y, k / n); out.push(this.bhit(L.id, x - W, y - W, x + W, y + W, ...MESH.hit, { radial: true })); }
      }
      if (a.t0 >= MESH.live) {
        a.r++; a.t0 = 0;
        if (a.r >= MESH.rounds) { a.st = 'home'; for (const s of S) { s.tx = this.orb.x; s.ty = this.orb.y; } this.orb.tx = null; sfx('servo', 0.6, 1.2); }
        else { a.st = 'go'; this.meshPlace(a); sfx('servo', 0.5, 1.5); }
      }
      return false;
    }
    if (a.st === 'home') {
      for (const s of S) { s.tx = this.orb.x; s.ty = this.orb.y; }
      if (a.t0 >= 30) { this.orb.sats = null; this.orbMesh = null; return true; }
      return false;
    }
    return true;
  }

  // ------------------------------------------------------------------ the attacks' pictures, clearing
  /** Draws 404's tags and "?", TRACEROUTE's route and packet, MESH NETWORK's nodes and beams (`g` behind, `top` in front). */
  drawOrbAttacks(g, top) {
    const t = this.t, P = this.decayed ? PAL.decay : PAL.base, O = this.orb;
    const N = this.orbNF;
    if (N) {
      for (const tag of N.tags) tag.t++;
      N.tags = N.tags.filter((tag) => tag.t < 40);
      for (const tag of N.tags) {                                         // where it was: a broken "404" box
        const k = 1 - tag.t / 40, w = 46, h = 18, x = tag.x + (Math.random() - 0.5) * 4 * k, y = tag.y - tag.t * 0.6;
        top.fillStyle(0x14040a, 0.8 * k); top.fillRect(x - w / 2, y - h / 2, w, h); top.lineStyle(1, P.ring2, k); top.strokeRect(x - w / 2, y - h / 2, w, h);
        this.pixelText(top, '404', x - 11, y - 3, P.ring2, k, 2);
      }
      if (N.next && this.boss && this.boss.atk) {                         // where it'll be: a dotted outline with a ?
        const n = N.next, r = ORBX.r * ORBX.sc + 4;
        for (let i = 0; i < 16; i++) { if ((i + Math.floor(t / 3)) % 2) continue; const q = i / 16 * Math.PI * 2; top.fillStyle(P.ring2, 0.8); top.fillRect(n.x + Math.cos(q) * r - 1, n.y + Math.sin(q) * r - 1, 3, 3); }
        if (t % 20 < 14) this.pixelText(top, '?', n.x - 3, n.y - 5, P.white, 0.9, 3);
      }
      if (N.col) {                                                        // the plunge's column on the board
        const x = N.col.x, pulse = 0.5 + 0.5 * Math.sin(t * 0.5);
        g.fillStyle(P.beam, 0.08 + 0.1 * pulse); g.fillRect(x - NF.drop.r, O.y, NF.drop.r * 2, -O.y);
        g.fillStyle(P.beam, 0.5 + 0.4 * pulse); g.fillRect(x - NF.drop.r, -4, NF.drop.r * 2, 4);
      }
    }
    const R = this.orbTrace;
    if (R) {
      const hops = R.hops.slice(0, R.shown);
      let px = O.x, py = O.y;
      hops.forEach((h, i) => {                                            // the route: dotted lines, numbered hops
        const done = i < R.seg, len = Math.hypot(h.x - px, h.y - py), n = Math.ceil(len / 10);
        if (!done) for (let k = 0; k < n; k++) { if ((k + Math.floor(t / 2)) % 2) continue; g.fillStyle(P.ring2, 0.7); g.fillRect(lerp(px, h.x, k / n) - 1, lerp(py, h.y, k / n) - 1, 3, 3); }
        top.fillStyle(0x14040a, 0.9); top.fillRect(h.x - 9, h.y - 9, 18, 18); top.lineStyle(2, i < R.seg ? 0x555555 : P.ring2, 1); top.strokeRect(h.x - 9, h.y - 9, 18, 18);
        this.pixelText(top, String(i + 1), h.x - 2, h.y - 3, P.white, 1, 2);
        px = h.x; py = h.y;
      });
      for (const L of R.live) {                                           // burnt lines: a white-hot beam that fades
        const k = L.t <= TRACE.linger ? 1 : 1 - (L.t - TRACE.linger) / 14, w = TRACE.w * 2 * k;
        top.lineStyle(w + 6, P.beam, 0.3 * k); top.lineBetween(L.x1, L.y1, L.x2, L.y2);
        top.lineStyle(w, P.beam, 0.9 * k); top.lineBetween(L.x1, L.y1, L.x2, L.y2);
        top.lineStyle(Math.max(1, w / 3), P.white, k); top.lineBetween(L.x1, L.y1, L.x2, L.y2);
      }
      if (R.px !== null) { top.fillStyle(P.white, 1); top.fillRect(R.px - 4, R.py - 4, 8, 8); top.fillStyle(P.beam, 0.5); top.fillCircle(R.px, R.py, 12); }
    }
    const M = this.orbMesh, S = O.sats;
    if (S) {
      if (M) for (const L of M.lines) {                                   // the links between the nodes
        const p = S[L.a], q = S[L.b];
        if (M.st === 'warn') {
          const n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 9);
          for (let k = 0; k < n; k++) { if ((k + Math.floor(t / 2)) % 3 === 0) continue; const j = (Math.random() - 0.5) * 3; top.fillStyle(k % 2 ? P.ring2 : P.white, 0.95); top.fillRect(lerp(p.x, q.x, k / n) - 2 + j, lerp(p.y, q.y, k / n) - 2 + j, 4, 3); }
          top.lineStyle(1, P.beam, 0.35 + 0.3 * Math.sin(t * 0.6)); top.lineBetween(p.x, p.y, q.x, q.y);
        } else if (M.st === 'live') {
          const pts = []; for (let k = 0; k <= 10; k++) pts.push({ x: lerp(p.x, q.x, k / 10) + (k % 10 ? (Math.random() - 0.5) * 6 : 0), y: lerp(p.y, q.y, k / 10) + (k % 10 ? (Math.random() - 0.5) * 6 : 0) });
          top.lineStyle(MESH.w * 2 + 8, P.beam, 0.25); top.strokePoints(pts);
          top.lineStyle(MESH.w * 2, P.beam, 0.9); top.strokePoints(pts);
          top.lineStyle(3, P.white, 1); top.strokePoints(pts);
        } else { g.lineStyle(1, P.ring, 0.4); g.lineBetween(p.x, p.y, q.x, q.y); }
      }
      for (const s of S) {                                                // the nodes: little servers with a blinking light, tethered to the orb
        g.lineStyle(1, P.ring, 0.35); g.lineBetween(O.x, O.y, s.x, s.y);
        const on = M && (M.st === 'live' || M.st === 'warn'), sp = (t * 0.06 + s.x * 0.01) % (Math.PI * 2);
        top.lineStyle(2, P.beam, on ? 0.9 : 0.45); top.strokeCircle(s.x, s.y, 15 + Math.sin(t * 0.2) * 2);   // a spinning ring of light round it
        for (let k = 0; k < 4; k++) { const q = sp + k * Math.PI / 2; top.fillStyle(P.white, 0.9); top.fillRect(s.x + Math.cos(q) * 15 - 1, s.y + Math.sin(q) * 15 - 1, 3, 3); }
        top.fillStyle(P.ink, 1); top.fillRect(s.x - 10, s.y - 12, 20, 24);                                 // a little server tower
        top.fillStyle(P.node, 1); top.fillRect(s.x - 8, s.y - 10, 16, 20);
        top.fillStyle(P.ink, 1); for (let k = 0; k < 3; k++) top.fillRect(s.x - 6, s.y - 7 + k * 5, 12, 2);
        top.fillStyle(t % 16 < 8 || on ? P.beam : P.ink, 1); top.fillRect(s.x + 3, s.y + 6, 3, 2);
      }
    }
  }
  /** Tiny blocky text (digits, ?, 4, 0) drawn in pixels at scale `sc`, so it stays crisp in the world. */
  pixelText(g, str, x, y, c, a, sc) {
    const G = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], '?': ['111', '001', '011', '000', '010'] };
    g.fillStyle(c, a);
    [...str].forEach((ch, i) => { const rows = G[ch]; if (!rows) return; rows.forEach((r, yy) => [...r].forEach((b, xx) => { if (b === '1') g.fillRect(x + (i * 4 + xx) * sc, y + yy * sc, sc, sc); })); });
  }
  /** Ends the orb's attacks at once (a cutscene starts): the satellites back on the ring, the orb back in sight. */
  clearOrb() {
    this.orbNF = null; this.orbTrace = null; this.orbMesh = null;
    if (this.orb) { this.orb.sats = null; this.orb.gone = 0; }
  }
}
