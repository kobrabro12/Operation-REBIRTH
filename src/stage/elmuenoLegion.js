// LA LEGIÓN - one of THE LORD OF MICTLAN's attacks (act IV): he throws his arms wide - ¡MI LEGIÓN! - and calls up one
// of each of three kinds of skeleton (two of one kind more on NIGHTMARE), who fight for him until smashed or until
// their time runs out. They live with RAISE THE DEAD's grunts and throwers in `fx.minions` (stepMinion / drawMinion /
// strikeTargets in elmuenoMoves.js hand these kinds over to here):
//   EL MARIACHI  (`mariachi`) claws up out of a grave in a huge sombrero with a guitarrón, keeps his distance and
//                strums: a run of neon NOTES floats at you on a wave (`m.notes`). 3 hits.
//   EL LUCHADOR  (`luchador`) a giant masked skeleton wrestler who drops out of the sky onto the floor; he lumbers after
//                you, crouches (a red mark under you), LEAPS and BODY-SLAMS (a big blast and two shockwaves), then
//                stands there winded. 6 hits.
//   EL ALADO     (`alado`) bursts out of a neon portal in the air on bat wings of bone; it circles over you, shrieks,
//                and DIVE-BOMBS straight at where you are (an aim line first), then climbs back up. 2 hits.
// Mixed in to ElmuenoBossStage (elmuenoBossStage.js) like his other topic files.
import { sfx } from '../audio/sfx.js';
import { P, INK } from './elmuenoBossStage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
// the summoning: wind-up frames, how long they last (frames), how many of each kind by tier, the most minions at once
const LEGION = { wind: 40, life: 900, kinds: [['mariachi', 'luchador', 'alado'], ['mariachi', 'luchador', 'alado'], ['mariachi', 'luchador', 'alado', 'alado']], max: 7 };
// EL MARIACHI: hits, how far from you he keeps, his walk, frames between songs, strum frames, notes a song, frames between
// notes, a note's speed / wave (size, speed) / life, its hit
const MARIACHI = { hp: 3, keep: 170, walk: 0.9, every: 130, strum: 30, notes: 4, gap: 9, v: 2.3, wave: [18, 0.09], life: 170, r: 9, hit: [6, [50, 3.6, 0.4]] };
// EL LUCHADOR: hits, size, walk, how near he gets before he leaps, crouch / air / winded frames, leap height, blast radius and hit, shockwave speed / reach / hit
const LUCHA = { hp: 6, size: 1.55, walk: 0.75, reach: 170, crouch: 26, air: 42, tired: 54, top: 130, r: 52, hit: [12, [70, 5.5, 0.7]], wave: { v: 5, reach: 190, hit: [7, [40, 4, 0.4]] } };
// EL ALADO: hits, how high it circles, its swing over you, frames between dives, the aim, dive speed and hit
const ALADO = { hp: 2, high: -150, swing: 70, every: 150, aim: 30, v: 7.5, r: 16, hit: [8, [60, 4.6, 0.5]] };

/** LA LEGIÓN: three new kinds of skeleton minion - EL MARIACHI, EL LUCHADOR, EL ALADO. */
export class ElmuenoLegion {
  /** He calls the legion: their spots are chosen (graves on the floor, the luchador's drop, the alado's portal in the air). */
  start_legion(match, a) {
    this.countUp('legion'); sfx('rumble', 0.9, 0.5); sfx('roar', 0.6, 0.9); this.word('¡MI LEGIÓN!', '#ff3ab8');
    const T = Math.min(2, (this.boss && this.boss.cfg.tier) || 0), room = LEGION.max - this.fx.minions.length;
    const tg = this.victim(match), kinds = LEGION.kinds[T].slice(0, Math.max(0, room));
    a.spots = kinds.map((kind, i) => ({ kind, x: clamp((tg ? tg.x : 0) + [-150, 150, -60, 80][i % 4] + (Math.random() - 0.5) * 40, -240, 240), y: kind === 'alado' ? ALADO.high + (i % 2) * 30 : 0 }));
  }
  /** One frame of LA LEGIÓN: arms out, the spots glow, then they come. */
  atk_legion(match, a) {
    const w = this.sp(LEGION.wind);
    this.aim(a.t < w ? 'raise' : 'xopen', 0.12);
    if (a.t < w) {
      for (const s of a.spots) if (s.kind !== 'alado') this.fx.marks.push({ x: s.x, w: s.kind === 'luchador' ? 70 : 44, col: s.kind === 'luchador' ? P.red : P.neonP, k: a.t / w, life: 1 });
      return false;
    }
    if (a.t === w) {
      for (const s of a.spots) {
        const hp = { mariachi: MARIACHI.hp, luchador: LUCHA.hp, alado: ALADO.hp }[s.kind];
        const m = { kind: s.kind, x: s.x, y: s.y, dir: 1, hp, t: s.kind === 'mariachi' ? -40 : 0, st: s.kind === 'luchador' ? 'drop' : 'go', id: this.sid('lg'), life: LEGION.life, cd: 50 + Math.random() * 50, swing: 0, notes: [], vy: 0 };
        if (s.kind === 'luchador') { m.y = -420; }
        if (s.kind === 'alado') { m.portal = 30; this.puffAt(match, s.x, s.y, 20); }
        this.fx.minions.push(m);
        if (s.kind === 'mariachi') this.petalBurst(match, s.x, -4, true);
      }
      sfx('bighit', 0.6, 0.6); match.shake(6, 10);
    }
    return a.t > w + 40;
  }

  /** A legion minion's box players can hit it in (the old grunts / throwers keep theirs). */
  minionBox(m) {
    if (m.kind === 'luchador') return [m.x - 24, m.y - 96, m.x + 24, m.y];
    if (m.kind === 'alado') return [m.x - 20, m.y - 22, m.x + 20, m.y + 20];
    return [m.x - 14, (m.y || 0) - 60, m.x + 14, m.y || 0];
  }
  /** One frame of a legion minion (returns false for the old kinds, which elmuenoMoves.js runs itself). */
  stepLegion(match, m, out) {
    if (m.kind === 'mariachi') { this.stepMariachi(match, m, out); return true; }
    if (m.kind === 'luchador') { this.stepLuchador(match, m, out); return true; }
    if (m.kind === 'alado') { this.stepAlado(match, m, out); return true; }
    return false;
  }
  /** EL MARIACHI: keeps his distance from you, and every so often strums a song of notes that float at you on a wave. */
  stepMariachi(match, m, out) {
    for (const n of m.notes) {
      n.t++; n.x += n.vx; n.y = n.y0 + Math.sin(n.t * MARIACHI.wave[1] + n.ph) * MARIACHI.wave[0];
      if (n.t > 6) out.push(this.bhit(n.id, n.x - MARIACHI.r, n.y - MARIACHI.r, n.x + MARIACHI.r, n.y + MARIACHI.r, ...MARIACHI.hit, { dirX: Math.sign(n.vx) }));
    }
    m.notes = m.notes.filter((n) => n.t < MARIACHI.life && Math.abs(n.x) < 340);
    const tg = this.nearest(match, m.x); if (!tg) return;
    m.dir = Math.sign(tg.x - m.x) || m.dir;
    if (m.swing > 0) {                                                                          // strumming
      m.swing--; const f = MARIACHI.strum - m.swing;
      if (f > 8 && (f - 8) % MARIACHI.gap === 0 && m.sent < MARIACHI.notes) {
        m.notes.push({ x: m.x + m.dir * 16, y0: -44, y: -44, vx: m.dir * MARIACHI.v, t: 0, ph: m.sent * 1.3, id: this.sid('nt'), c: [P.neonP, P.neonC, P.neonL, P.gold][m.sent % 4] });
        sfx('xylo', 0.4, 1 + m.sent * 0.12); m.sent++;
      }
      return;
    }
    const want = tg.x - m.dir * MARIACHI.keep, dx = clamp(want, -260, 260) - m.x;
    if (Math.abs(dx) > 8) m.x = clamp(m.x + Math.sign(dx) * MARIACHI.walk, -262, 262);
    if (--m.cd <= 0) { m.cd = this.sp(MARIACHI.every); m.swing = MARIACHI.strum + MARIACHI.notes * MARIACHI.gap; m.sent = 0; sfx('whoosh', 0.3, 1.2); }
  }
  /** EL LUCHADOR: drops in, lumbers after you, then crouch - leap - BODY SLAM (blast + shockwaves) - winded. */
  stepLuchador(match, m, out) {
    for (const wv of m.waves || []) { wv.x += wv.v; wv.d += Math.abs(wv.v); out.push(this.bhit(wv.id, wv.x - 12, -26, wv.x + 12, 0, ...LUCHA.wave.hit, { dirX: Math.sign(wv.v) })); }
    if (m.waves) m.waves = m.waves.filter((wv) => wv.d < LUCHA.wave.reach);
    if (m.st === 'drop') {                                                                      // falling out of the sky
      m.vy += 0.6; m.y = Math.min(0, m.y + m.vy);
      if (m.y >= 0) { m.st = 'go'; this.slamDown(match, m, out); }
      return;
    }
    const tg = this.nearest(match, m.x); if (!tg) return;
    const f = m.t - (m.t0 || 0);
    if (m.st === 'crouch') { if (f >= LUCHA.crouch) { m.st = 'air'; m.t0 = m.t; m.x0 = m.x; sfx('whoosh', 0.7, 0.6); } else this.fx.marks.push({ x: m.tx, w: LUCHA.r * 2, col: P.red, k: f / LUCHA.crouch, life: 1 }); return; }
    if (m.st === 'air') {
      const k = Math.min(1, f / LUCHA.air); m.x = lerp(m.x0, m.tx, k); m.y = -Math.sin(k * Math.PI) * LUCHA.top;
      this.fx.marks.push({ x: m.tx, w: LUCHA.r * 2, col: P.red, k: 1, life: 1 });
      if (k >= 1) { m.y = 0; m.st = 'tired'; m.t0 = m.t; this.slamDown(match, m, out); }
      return;
    }
    if (m.st === 'tired') { if (f >= LUCHA.tired) { m.st = 'go'; m.cd = 30; } return; }
    m.dir = Math.sign(tg.x - m.x) || m.dir;
    const dx = tg.x - m.x;
    if (Math.abs(dx) > LUCHA.reach || --m.cd > 0) { if (Math.abs(dx) > 40) m.x = clamp(m.x + m.dir * LUCHA.walk, -255, 255); return; }
    m.st = 'crouch'; m.t0 = m.t; m.tx = clamp(tg.x, -250, 250); sfx('roar', 0.4, 1.4);
  }
  /** The luchador lands: a big blast round him, two shockwaves along the floor, dust, a shake. */
  slamDown(match, m, out) {
    out.push(this.bhit(m.id + 's' + m.t, m.x - LUCHA.r, -LUCHA.r * 1.3, m.x + LUCHA.r, 6, ...LUCHA.hit, { radial: true }));
    m.waves = [-1, 1].map((s) => ({ x: m.x + s * 30, v: s * LUCHA.wave.v, d: 0, id: m.id + 'w' + s + m.t }));
    this.dirt(match, m.x); sfx('bighit', 0.9, 0.55); match.shake(9, 14); this.word('¡PLANCHA!', '#b8ff3a');
  }
  /** EL ALADO: out of its portal, circling over you, then a shriek, an aim line and a dive straight at you; back up. */
  stepAlado(match, m, out) {
    if (m.portal > 0) { m.portal--; return; }
    const tg = this.nearest(match, m.x); if (!tg) return;
    const f = m.t - (m.t0 || 0);
    if (m.st === 'aim') {
      m.ax = tg.x; m.ay = tg.y - 26; m.dir = Math.sign(tg.x - m.x) || m.dir;
      if (f >= ALADO.aim) { m.st = 'dive'; m.t0 = m.t; const L = Math.hypot(m.ax - m.x, m.ay - m.y) || 1; m.vx = (m.ax - m.x) / L * ALADO.v; m.vy = (m.ay - m.y) / L * ALADO.v; sfx('screech', 0.5, 1.4); }
      return;
    }
    if (m.st === 'dive') {
      m.x += m.vx; m.y += m.vy;
      out.push(this.bhit(m.id + 'd' + m.t0, m.x - ALADO.r, m.y - ALADO.r, m.x + ALADO.r, m.y + ALADO.r, ...ALADO.hit, { dirX: Math.sign(m.vx) }));
      if (m.y >= -10 || f > 70 || Math.abs(m.x) > 300) { m.st = 'go'; m.cd = this.sp(ALADO.every); }
      return;
    }
    const tx = clamp(tg.x + Math.sin(m.t * 0.03 + m.x * 0.01) * ALADO.swing, -250, 250), ty = ALADO.high + Math.sin(m.t * 0.07) * 14;
    m.x = lerp(m.x, tx, 0.025); m.y = lerp(m.y, ty, 0.04); m.dir = Math.sign(tg.x - m.x) || m.dir;
    if (--m.cd <= 0) { m.st = 'aim'; m.t0 = m.t; sfx('screech', 0.35, 1.8); }
  }

  // ---------------------------------------------------------------- drawing
  /** Draws a legion minion (returns false for the old kinds). */
  drawLegion(g, gl, m, t) {
    if (m.kind === 'mariachi') { this.drawMariachi(g, gl, m, t); return true; }
    if (m.kind === 'luchador') { this.drawLuchador(g, gl, m, t); return true; }
    if (m.kind === 'alado') { this.drawAlado(g, gl, m, t); return true; }
    return false;
  }
  /** A skeleton's skull at (x, y), radius r, facing d, with neon eyes. */
  minSkull(g, x, y, r, d, eye) {
    this.dot(g, x, y, r, P.obs);
    g.fillStyle(INK, 1); g.fillCircle(x + d * r * 0.35, y - r * 0.1, r * 0.32); g.fillCircle(x - d * r * 0.2, y - r * 0.1, r * 0.26);
    g.fillStyle(eye, 1); g.fillCircle(x + d * r * 0.35, y - r * 0.1, r * 0.15); g.fillCircle(x - d * r * 0.2, y - r * 0.1, r * 0.12);
    g.fillStyle(P.bone2, 1); for (let i = -1; i <= 1; i++) g.fillRect(x + d * r * 0.2 + i * r * 0.22 - 1, y + r * 0.55, 2, r * 0.3);
  }
  /** EL MARIACHI: a black skeleton in a gold-trimmed bolero and a huge sombrero, a guitarrón across his ribs; he strums. His notes float out on a wave. */
  drawMariachi(g, gl, m, t) {
    for (const n of m.notes) {
      gl.fillStyle(n.c, 0.35); gl.fillCircle(n.x, n.y, 13);
      g.fillStyle(INK, 1); g.fillEllipse(n.x, n.y + 3, 13, 10); g.fillRect(n.x + 3, n.y - 14, 4, 17);
      g.fillStyle(n.c, 1); g.fillEllipse(n.x, n.y + 3, 10, 7); g.fillRect(n.x + 4, n.y - 13, 2, 15); g.fillTriangle(n.x + 6, n.y - 13, n.x + 12, n.y - 8, n.x + 6, n.y - 8);
    }
    const sink = m.t < 0 ? (-m.t / 40) * 60 : 0, x = m.x, y = sink, d = m.dir, strum = m.swing > 0 ? Math.sin(t * 0.9) : 0, walk = m.swing > 0 ? 0 : Math.sin(t * 0.2 + x) * 4;
    gl.fillStyle(P.neonP, 0.18); gl.fillCircle(x, y - 34, 30);
    const hip = { x, y: y - 24 }, ch = { x: x + d * 2, y: y - 46 }, head = { x: x + d * 3, y: y - 60 };
    this.limb(g, hip, { x: x - 6 + walk, y }, 3, P.obs); this.limb(g, hip, { x: x + 6 - walk, y }, 3, P.obs);
    this.limb(g, hip, ch, 4, P.obs);
    this.poly(g, [{ x: ch.x - 9, y: ch.y - 2 }, { x: ch.x + 9, y: ch.y - 2 }, { x: ch.x + 7, y: ch.y + 12 }, { x: ch.x - 7, y: ch.y + 12 }], 0x1a1020);   // the bolero
    for (let i = 0; i < 4; i++) { g.fillStyle(P.gold, 1); g.fillCircle(ch.x - 7 + i * 4.6, ch.y + 11, 1.2); }
    const gb = { x: ch.x + d * 4, y: ch.y + 14 };                                               // the guitarrón: a big round-backed body, a short neck up and back
    this.dot(g, gb.x, gb.y, 11, 0xa8542a); g.fillStyle(0xc87a3a, 1); g.fillCircle(gb.x - 2, gb.y - 2, 6); g.fillStyle(INK, 1); g.fillCircle(gb.x, gb.y, 3.5);
    this.limb(g, gb, { x: gb.x - d * 20, y: gb.y - 22 }, 3, 0x5a2a14);
    g.lineStyle(1, 0xfff0d0, 0.8); g.lineBetween(gb.x, gb.y, gb.x - d * 20, gb.y - 22); g.lineStyle(0);
    this.limb(g, ch, { x: gb.x - d * 14, y: gb.y - 16 }, 3, P.obs);                                // fretting hand
    this.limb(g, ch, { x: gb.x + d * 2 + strum * 4, y: gb.y + 2 + strum * 3 }, 3, P.obs);          // strumming hand
    this.minSkull(g, head.x, head.y, 8, d, P.neonP);
    g.fillStyle(INK, 1); g.fillEllipse(head.x, head.y - 7, 46, 11); g.fillStyle(0x1a1020, 1); g.fillEllipse(head.x, head.y - 7, 43, 8);   // the sombrero
    this.poly(g, [{ x: head.x - 10, y: head.y - 8 }, { x: head.x - 7, y: head.y - 22 }, { x: head.x + 7, y: head.y - 22 }, { x: head.x + 10, y: head.y - 8 }], 0x1a1020);
    g.lineStyle(2, P.gold, 1); g.strokeEllipse(head.x, head.y - 7, 40, 7); g.lineBetween(head.x - 9, head.y - 11, head.x + 9, head.y - 11); g.lineStyle(0);
    if (m.t < 0) { g.fillStyle(0x1a0a20, 1); g.fillEllipse(x, 0, 50, 10); g.lineStyle(2, P.neonP, 0.8); g.strokeEllipse(x, 0, 50, 10); g.lineStyle(0); }
  }
  /** EL LUCHADOR: a giant black skeleton in a neon-green wrestling mask, a gold title belt and trunks; crouches, flies, lands. */
  drawLuchador(g, gl, m, t) {
    for (const wv of m.waves || []) { const a = 1 - wv.d / LUCHA.wave.reach; gl.fillStyle(P.neonL, 0.5 * a); gl.fillTriangle(wv.x - 14, 0, wv.x + 14, 0, wv.x, -26 * a - 6); }
    const s = LUCHA.size, x = m.x, y = m.y, d = m.dir, cr = m.st === 'crouch' ? 10 : m.st === 'tired' ? 6 : 0, walk = m.st === 'go' ? Math.sin(t * 0.15 + x) * 5 : 0;
    gl.fillStyle(P.neonL, 0.18); gl.fillCircle(x, y - 50 * s, 42 * s);
    if (y < -4) { const k = clamp(1 + y / 300, 0.3, 1); g.fillStyle(0x000000, 0.35); g.fillEllipse(x, -2, 70 * k, 10 * k); }
    const hip = { x, y: y - 26 * s + cr }, ch = { x: x + d * 3, y: y - 52 * s + cr * 1.3 }, head = { x: x + d * 5, y: y - 66 * s + cr * 1.4 };
    const air = m.st === 'air' || m.st === 'drop', armUp = air ? -18 : m.st === 'tired' ? 14 : 4;
    this.limb(g, hip, { x: x - 9 * s + walk, y: y - 12 + cr * 0.5 }, 5, P.obs); this.limb(g, { x: x - 9 * s + walk, y: y - 12 + cr * 0.5 }, { x: x - 8 * s + walk, y }, 5, P.obs);
    this.limb(g, hip, { x: x + 9 * s - walk, y: y - 12 + cr * 0.5 }, 5, P.obs); this.limb(g, { x: x + 9 * s - walk, y: y - 12 + cr * 0.5 }, { x: x + 8 * s - walk, y }, 5, P.obs);
    this.limb(g, hip, ch, 7, P.obs);
    for (let i = 0; i < 4; i++) this.limb(g, { x: ch.x - 12, y: ch.y + 3 + i * 6 }, { x: ch.x + 12, y: ch.y + 3 + i * 6 }, 3, P.obs);   // a barrel of ribs
    this.poly(g, [{ x: hip.x - 13, y: hip.y - 6 }, { x: hip.x + 13, y: hip.y - 6 }, { x: hip.x + 11, y: hip.y + 8 }, { x: hip.x - 11, y: hip.y + 8 }], 0x2a6a1a);   // trunks
    g.fillStyle(INK, 1); g.fillRect(hip.x - 15, hip.y - 11, 30, 8); g.fillStyle(P.gold, 1); g.fillRect(hip.x - 14, hip.y - 10, 28, 6); this.dot(g, hip.x, hip.y - 7, 6, P.gold); g.fillStyle(0xfff0a0, 1); g.fillCircle(hip.x - 1, hip.y - 8, 2.5);   // the title belt
    for (const sd of [1, -1]) {                                                                 // big arms
      const sh = { x: ch.x + sd * 13, y: ch.y - 4 }, el = { x: sh.x + sd * 12, y: sh.y + 10 + armUp }, hd = { x: el.x + sd * 4, y: el.y + 16 + armUp };
      this.limb(g, sh, el, 6, P.obs); this.limb(g, el, hd, 6, P.obs); this.dot(g, hd.x, hd.y, 5, P.obs);
    }
    this.minSkull(g, head.x, head.y, 12, d, P.neonL);
    g.fillStyle(P.neonL, 0.9); g.slice(head.x, head.y, 12.5, Math.PI * 1.05, Math.PI * 1.95, false); g.fillPath();   // the mask over his cranium
    g.fillStyle(P.purple, 1); for (const sd of [-1, 1]) g.fillTriangle(head.x + sd * 3, head.y - 11, head.x + sd * 9, head.y - 4, head.x + sd * 2, head.y - 3);
    g.fillStyle(INK, 1); g.fillCircle(head.x + d * 4, head.y - 1, 3.5); g.fillCircle(head.x - d * 2.5, head.y - 1, 3); g.fillStyle(P.neonL, 1); g.fillCircle(head.x + d * 4, head.y - 1, 1.6);
  }
  /** EL ALADO: a skeleton on bat wings of bone (neon membranes) that flap; its portal in the air when it arrives; an aim line before it dives. */
  drawAlado(g, gl, m, t) {
    const x = m.x, y = m.y, d = m.dir;
    if (m.portal > 0) { const k = 1 - m.portal / 30; gl.fillStyle(P.neonC, 0.6 * k); gl.fillEllipse(x, y, 60 * k, 16 * k); g.lineStyle(2, P.neonC, k); g.strokeEllipse(x, y, 60 * k, 16 * k); g.lineStyle(0); return; }
    if (m.st === 'aim') { g.lineStyle(2, P.neonC, 0.3 + 0.5 * ((t >> 2) % 2)); g.lineBetween(x, y, m.ax, m.ay); g.lineStyle(0); }
    const flap = m.st === 'dive' ? -0.9 : Math.sin(t * 0.35 + x * 0.1), tilt = m.st === 'dive' ? Math.atan2(m.vy, m.vx * d) * 0.5 : 0;
    gl.fillStyle(P.neonC, 0.2); gl.fillCircle(x, y, 30);
    for (const sd of [-1, 1]) {                                                                // the wings: a bone arm and three finger-spars with neon skin between
      const sh = { x: x + sd * 4, y: y - 6 }, el = { x: sh.x + sd * 16, y: sh.y - 10 - flap * 10 }, tips = [0, 1, 2].map((i) => ({ x: el.x + sd * (14 + i * 3), y: el.y + 4 + i * 9 + flap * (8 - i * 3) }));
      g.fillStyle(P.neonC, 0.45); g.fillTriangle(sh.x, sh.y, el.x, el.y, tips[0].x, tips[0].y); g.fillTriangle(sh.x, sh.y, tips[0].x, tips[0].y, tips[2].x, tips[2].y); g.fillTriangle(sh.x, sh.y + 8, tips[2].x, tips[2].y, sh.x + sd * 4, sh.y + 16);
      this.limb(g, sh, el, 2.5, P.obs); for (const tp of tips) this.limb(g, el, tp, 1.6, P.obs);
    }
    const ch = { x, y: y - 4 }, hip = { x: x - d * 2 * Math.cos(tilt), y: y + 12 };
    this.limb(g, ch, hip, 3.5, P.obs); for (let i = 0; i < 3; i++) this.limb(g, { x: ch.x - 5, y: ch.y + 1 + i * 4 }, { x: ch.x + 5, y: ch.y + 1 + i * 4 }, 2, P.obs);
    const legK = m.st === 'dive' ? -6 : Math.sin(t * 0.2) * 3;
    this.limb(g, hip, { x: hip.x - 4 + legK, y: hip.y + 14 }, 2.5, P.obs); this.limb(g, hip, { x: hip.x + 4 + legK, y: hip.y + 14 }, 2.5, P.obs);
    this.minSkull(g, x + d * 2, y - 16, 7, d, P.neonC);
    if (m.st === 'aim') { g.fillStyle(INK, 1); g.fillEllipse(x + d * 4, y - 10, 6, 5); }       // (its jaw drops: the shriek)
  }
}
