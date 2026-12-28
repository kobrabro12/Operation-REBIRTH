// THE LIVING ROAD - DON ELMUENO's arena moves (mixed in to ElmuenoBossStage like his other topic files). Each act has
// something that changes the fight, plus life in its sky:
//   I   LA MILPA      EL VIENTO: every so often the wind rises - the corn bends, husks and leaves stream across, ¡VIENTO!
//                     - and for a few seconds it shoves every fighter one way (`GUST`). Crows lift off the field.
//   II  LA FIESTA     LA CARROZA: a parade float decked in marigolds and papel picado rolls back and forth through the
//                     middle of the cemetery on its own - a platform that carries whoever rides it (`FLOAT`). Fireworks
//                     burst over the fiesta.
//   III EL PUENTE     LAS LINTERNAS: paper lanterns rise out of the void beside the bridge one after another and float up
//                     past the ledges - platforms that lift you, then flicker and go out (`LANTERN`). Spirit lights drift up.
//   IV  MICTLAN       LAS LOSAS: two slabs of obsidian carved with neon calaveras orbit over the temple floor
//                     (`SLAB`) - platforms on a slow ellipse. Neon lightning splits the black sky now and then.
// Everything pauses during his cutscenes and intro (`liveOn`). The moving platforms join the act's platforms in
// `layout()` (`livePlats`); they're kept objects, moved by mythKit's `moveTo` (which carries whoever stands on them).
import { sfx } from '../audio/sfx.js';
import { moveTo } from './mythKit.js';
import { P, INK, ACTS } from './elmuenoBossStage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// EL VIENTO: frames between gusts, the warning, how long it blows, how hard (px a frame)
const GUST = { every: [540, 840], warn: 80, blow: 160, push: 0.6 };
// LA CARROZA: its width, the height of its deck, how far it rolls each way from the middle, frames for one trip
const FLOAT = { w: 96, y: -70, range: 170, trip: 420 };
// LAS LINTERNAS: their width, where they appear (y) and go out, rising speed, frames between them, how many at most
const LANTERN = { w: 44, from: 20, to: -250, rise: 0.42, every: 170, max: 3, xs: [-210, -110, 0, 110, 210] };
// LAS LOSAS: their width, the ellipse (centre y, radii), frames for one orbit
const SLAB = { w: 72, cy: -150, rx: 175, ry: 42, orbit: 900 };

/** THE LIVING ROAD: each act's moving platform or stage event and its sky life. */
export class ElmuenoLive {
  /** Whether the stage moves right now (not during his intro or a cutscene). */
  liveOn() { return !this.intro && !this.cut; }
  /** The live state for the act showing (made fresh when the act changes). */
  liveState() {
    const id = ACTS[this.act].id;
    if (!this.lv || this.lv.id !== id) {
      this.lv = { id, t: 0, gust: { next: 300, st: 'calm', f: 0, dir: 1 }, crows: [], bursts: [], lanterns: [], nextLantern: 60, lights: [], bolt: null, nextBolt: 200,
        float: id === 'fiesta' ? { x1: -FLOAT.w / 2, x2: FLOAT.w / 2, y: FLOAT.y, solid: false, live: 'float' } : null,
        slabs: id === 'mictlan' ? [0, 1].map((i) => ({ x1: 0, x2: SLAB.w, y: SLAB.cy, solid: false, live: 'slab', ph: i * Math.PI })) : [] };
      for (const s of this.lv.slabs) { const a = s.ph; s.x1 = Math.round(Math.cos(a) * SLAB.rx - SLAB.w / 2); s.x2 = s.x1 + SLAB.w; s.y = Math.round(SLAB.cy + Math.sin(a) * SLAB.ry); }
    }
    return this.lv;
  }
  /** The act's moving platforms (for layout): the float, the lanterns, the slabs. */
  livePlats() {
    const L = this.liveState();
    return [...(L.float ? [L.float] : []), ...L.lanterns.filter((n) => !n.out).map((n) => n.p), ...L.slabs];
  }
  /** One frame of the living stage: the act's event / platforms move, its sky life. */
  stepLive(match) {
    const L = this.liveState(); if (!this.liveOn()) return;
    L.t++;
    const R = Math.random;
    if (L.id === 'milpa') {                                                               // EL VIENTO
      const G = L.gust; G.f++;
      if (G.st === 'calm' && G.f >= G.next) { G.st = 'warn'; G.f = 0; G.dir = R() < 0.5 ? -1 : 1; sfx('wind', 0.5, 0.8); }
      else if (G.st === 'warn' && G.f >= GUST.warn) { G.st = 'blow'; G.f = 0; sfx('wind', 0.9, 0.6); this.word('¡VIENTO!', '#e8d8a0'); }
      else if (G.st === 'blow') {
        const k = Math.min(1, G.f / 20) * Math.min(1, (GUST.blow - G.f) / 20);
        for (const f of match.fighters) if (f.alive && f.state !== 'respawn' && !f.eliminated) f.x += G.dir * GUST.push * k;
        if (G.f % 50 === 0) sfx('wind', 0.5, 0.7);
        if (G.f >= GUST.blow) { G.st = 'calm'; G.f = 0; G.next = GUST.every[0] + R() * (GUST.every[1] - GUST.every[0]); }
      }
      if (L.t % 400 === 0 || (G.st === 'blow' && G.f === 1)) for (let i = 0; i < 5; i++) L.crows.push({ x: -200 + R() * 400, y: -60 - R() * 30, vx: (R() - 0.5) * 2 + (G.st === 'blow' ? G.dir * 2 : 0), vy: -1.2 - R(), t: 0 });
      for (const c of L.crows) { c.t++; c.x += c.vx; c.y += c.vy; c.vy *= 0.99; }
      L.crows = L.crows.filter((c) => c.t < 220);
    }
    if (L.id === 'fiesta' && L.float) {                                                   // LA CARROZA
      const x = Math.sin(L.t / FLOAT.trip * Math.PI * 2) * FLOAT.range, bob = Math.round(Math.sin(L.t * 0.08) * 1.5);
      moveTo(match, L.float, x - FLOAT.w / 2, FLOAT.y + bob);
      if (L.t % 70 === 0) { L.bursts.push({ x: -250 + R() * 500, y: -250 + R() * 70, t: 0, c: [P.pink, P.teal, P.mari, P.yellow, P.purple][Math.floor(R() * 5)], n: 14 + Math.floor(R() * 8) }); sfx('pop', 0.18, 0.7 + R() * 0.4); }
      for (const b of L.bursts) b.t++;
      L.bursts = L.bursts.filter((b) => b.t < 60);
    }
    if (L.id === 'bridge') {                                                              // LAS LINTERNAS
      if (--L.nextLantern <= 0 && L.lanterns.filter((n) => !n.out).length < LANTERN.max) {
        const free = LANTERN.xs.filter((x) => !L.lanterns.some((n) => !n.out && Math.abs(n.x - x) < 60));
        const x = free[Math.floor(R() * free.length)] ?? 0;
        L.lanterns.push({ x, t: 0, out: 0, p: { x1: x - LANTERN.w / 2, x2: x + LANTERN.w / 2, y: LANTERN.from, solid: false, live: 'lantern' } });
        L.nextLantern = LANTERN.every; this.layout(match);
      }
      let changed = false;
      for (const n of L.lanterns) {
        n.t++;
        if (n.out) { n.out++; continue; }
        moveTo(match, n.p, n.p.x1, Math.round(LANTERN.from - n.t * LANTERN.rise));
        if (n.p.y <= LANTERN.to) { n.out = 1; changed = true; sfx('flame', 0.3, 1.6); }
      }
      L.lanterns = L.lanterns.filter((n) => !n.out || n.out < 30);
      if (changed) this.layout(match);
      if (L.t % 9 === 0) L.lights.push({ x: -300 + R() * 600, y: 40, vy: -0.6 - R() * 0.6, t: 0, ph: R() * 6 });
      for (const l of L.lights) { l.t++; l.y += l.vy; }
      L.lights = L.lights.filter((l) => l.t < 400);
    }
    if (L.id === 'mictlan') {                                                             // LAS LOSAS
      for (const s of L.slabs) {
        const a = s.ph + L.t / SLAB.orbit * Math.PI * 2;
        moveTo(match, s, Math.cos(a) * SLAB.rx - SLAB.w / 2, SLAB.cy + Math.sin(a) * SLAB.ry);
      }
      if (--L.nextBolt <= 0) {
        const x = -280 + R() * 560, pts = [{ x, y: -380 }]; let y = -380, px = x;
        while (y < -170) { y += 14 + R() * 20; px += (R() - 0.5) * 34; pts.push({ x: px, y }); }
        L.bolt = { pts, t: 0, c: this.world === 'dead' ? P.neonC : P.neonP }; L.nextBolt = 180 + R() * 220;
        sfx('thunder', 0.35, 0.9 + R() * 0.3);
      }
      if (L.bolt && ++L.bolt.t > 16) L.bolt = null;
    }
  }
  /** Draws the living stage: platforms on `b` (behind the fighters), sky life on `sky`, glows on `gl`. */
  drawLive(b, sky, gl, t) {
    const L = this.liveState();
    if (L.id === 'milpa') {
      const G = L.gust, k = G.st === 'blow' ? Math.min(1, G.f / 20) * Math.min(1, (GUST.blow - G.f) / 20) : G.st === 'warn' ? (G.f / GUST.warn) * 0.4 : 0;
      if (k > 0) for (let i = 0; i < 26; i++) {                                           // wind streaks, husks and leaves streaming
        const sp = (i * 97) % 600, y = -230 + ((i * 53) % 240), x = ((sp + t * 9 * G.dir) % 640 + 640) % 640 - 320;
        b.lineStyle(2, 0xfff6dc, 0.55 * k); b.lineBetween(x, y, x - G.dir * 34, y); b.lineStyle(0);
        if (i % 2 === 0) { b.fillStyle(i % 4 ? 0xd8b860 : 0x7aa040, k); b.fillRect(x - G.dir * 8, y + Math.sin(t * 0.3 + i) * 4, 5, 3); }
      }
      for (const c of L.crows) { const f = Math.sin(c.t * 0.5) > 0; sky.fillStyle(0x1a1018, 1); sky.fillTriangle(c.x - 6, c.y + (f ? -3 : 2), c.x, c.y, c.x - 1, c.y + 2); sky.fillTriangle(c.x + 6, c.y + (f ? -3 : 2), c.x, c.y, c.x + 1, c.y + 2); sky.fillRect(c.x - 1, c.y - 1, 3, 3); }
    }
    if (L.id === 'fiesta') {
      for (const bu of L.bursts) {                                                        // fireworks
        const q = bu.t / 60;
        if (q < 0.15) { gl.fillStyle(0xfff4c0, 1 - q / 0.15); gl.fillCircle(bu.x, bu.y, 5); }
        for (let i = 0; i < bu.n; i++) { const a = i / bu.n * Math.PI * 2, r = 8 + q * 46; gl.fillStyle(bu.c, 1 - q); gl.fillRect(bu.x + Math.cos(a) * r - 1, bu.y + Math.sin(a) * r + q * q * 18 - 1, 3, 3); }
        gl.fillStyle(bu.c, 0.15 * (1 - q)); gl.fillCircle(bu.x, bu.y, 30 + q * 30);
      }
      const F = L.float; if (F) this.drawFloat(b, gl, F, t);
    }
    if (L.id === 'bridge') {
      for (const l of L.lights) { const a = Math.min(1, l.t / 30) * Math.min(1, (400 - l.t) / 60); gl.fillStyle(P.mari, 0.35 * a); gl.fillCircle(l.x + Math.sin(l.t * 0.03 + l.ph) * 8, l.y, 3); }
      for (const n of L.lanterns) this.drawLantern(b, gl, n, t);
    }
    if (L.id === 'mictlan') {
      if (L.bolt) {                                                                       // neon lightning far off
        const a = 1 - L.bolt.t / 16;
        sky.fillStyle(L.bolt.c, 0.12 * a); sky.fillRect(-400, -400, 800, 260);
        for (const w of [5, 2]) { sky.lineStyle(w, w > 2 ? L.bolt.c : 0xffffff, a); for (let i = 1; i < L.bolt.pts.length; i++) sky.lineBetween(L.bolt.pts[i - 1].x, L.bolt.pts[i - 1].y, L.bolt.pts[i].x, L.bolt.pts[i].y); } sky.lineStyle(0);
      }
      for (const s of L.slabs) this.drawSlab(b, gl, s, t);
    }
  }
  /** LA CARROZA: a little parade float - wheels, a marigold-heaped deck, a papel picado canopy on poles, a sugar skull up front. */
  drawFloat(g, gl, F, t) {
    const x1 = F.x1, x2 = F.x2, y = F.y, w = x2 - x1, cx = (x1 + x2) / 2;
    g.fillStyle(INK, 1); g.fillRect(x1 - 2, y - 2, w + 4, 16); g.fillStyle(0x7a2a5a, 1); g.fillRect(x1, y, w, 12);   // the deck
    for (let i = 0; i < w; i += 12) { g.fillStyle([P.pink, P.teal, P.mari][(i / 12) % 3], 1); g.fillTriangle(x1 + i, y + 12, x1 + i + 12, y + 12, x1 + i + 6, y + 20); }   // a scalloped skirt
    for (const wx of [x1 + 14, x2 - 14]) { g.fillStyle(INK, 1); g.fillCircle(wx, y + 22, 8); g.fillStyle(0xc89a40, 1); g.fillCircle(wx, y + 22, 6); g.lineStyle(1, INK, 1); const a = t * 0.12; g.lineBetween(wx - Math.cos(a) * 6, y + 22 - Math.sin(a) * 6, wx + Math.cos(a) * 6, y + 22 + Math.sin(a) * 6); g.lineStyle(0); }
    for (let i = 0; i < 9; i++) this.marigold(g, x1 + 6 + i * (w - 12) / 8, y - 1, 4);   // marigolds heaped on its edge
    for (const px of [x1 + 3, x2 - 3]) { g.fillStyle(INK, 1); g.fillRect(px - 1.5, y - 44, 3, 44); }   // the canopy: two poles and a string of papel picado
    g.lineStyle(1, 0xd8c8b0, 1); g.lineBetween(x1 + 3, y - 44, x2 - 3, y - 44); g.lineStyle(0);
    for (let i = 0; i < 6; i++) { const fx = x1 + 10 + i * (w - 20) / 5, sw = Math.sin(t * 0.1 + i) * 1.5; g.fillStyle([P.pink, P.teal, P.yellow, P.purple, P.mari][i % 5], 1); g.fillRect(fx - 5 + sw, y - 44, 10, 6); g.fillTriangle(fx - 5 + sw, y - 38, fx + 5 + sw, y - 38, fx + sw, y - 33); }
    this.drawSugarSkull(g, cx, y - 14, 0.9, Math.sin(t * 0.05) * 0.1, 1);
    gl.fillStyle(P.mari, 0.12); gl.fillCircle(cx, y - 10, 40);
  }
  /** A paper lantern platform: a glowing ribbed paper lantern hanging under a little wooden deck. */
  drawLantern(g, gl, n, t) {
    const p = n.p, cx = (p.x1 + p.x2) / 2, y = p.y, fade = n.out ? Math.max(0, 1 - n.out / 30) : Math.min(1, n.t / 30), fl = n.out ? (Math.floor(n.out / 3) % 2 ? 0.3 : 1) : 1;
    const a = fade * fl;
    gl.fillStyle(P.mari, 0.3 * a); gl.fillCircle(cx, y + 18, 26);
    g.fillStyle(INK, a); g.fillRect(p.x1 - 1, y - 1, p.x2 - p.x1 + 2, 6); g.fillStyle(0x8a5a30, a); g.fillRect(p.x1, y, p.x2 - p.x1, 4);   // the little deck you stand on
    g.fillStyle(INK, a); g.fillEllipse(cx, y + 18, 26, 26); g.fillStyle(n.x % 220 === 0 ? P.pink : P.mari, a); g.fillEllipse(cx, y + 18, 23, 23);   // the paper body
    g.fillStyle(0xfff0b0, 0.8 * a); g.fillEllipse(cx, y + 18, 10, 14);
    g.lineStyle(1, INK, 0.5 * a); for (const dx of [-6, 0, 6]) g.lineBetween(cx + dx, y + 7, cx + dx * 1.3, y + 29); g.lineStyle(0);
    g.fillStyle(INK, a); g.fillRect(cx - 5, y + 4, 10, 3); g.fillRect(cx - 4, y + 29, 8, 3);
    if (!n.out && n.t % 6 < 3) { g.fillStyle(P.mari, a); g.fillRect(cx - 1, y + 33 + (n.t % 6), 2, 2); }   // embers dripping off the bottom
  }
  /** An obsidian slab: a jagged black stone with a neon calavera carved in it and a glow under it. */
  drawSlab(g, gl, s, t) {
    const x1 = s.x1, x2 = s.x2, y = s.y, cx = (x1 + x2) / 2, neon = this.world === 'dead' ? P.neonC : P.neonP;
    gl.fillStyle(neon, 0.18); gl.fillEllipse(cx, y + 14, (x2 - x1) * 1.2, 24);
    const pts = [{ x: x1, y }, { x: x2, y }, { x: x2 - 6, y: y + 10 }, { x: cx + 14, y: y + 22 }, { x: cx, y: y + 30 }, { x: cx - 16, y: y + 20 }, { x: x1 + 5, y: y + 11 }];
    this.poly(g, pts, P.obs, 1, 2);
    g.fillStyle(0x3a2a4a, 1); g.fillRect(x1 + 2, y + 1, x2 - x1 - 4, 2);
    const k = 0.6 + 0.4 * Math.sin(t * 0.1 + s.ph);                                      // the carved calavera, glowing
    g.lineStyle(1.5, neon, k); g.strokeCircle(cx, y + 11, 6); g.lineStyle(0);
    g.fillStyle(neon, k); g.fillRect(cx - 4, y + 9, 3, 3); g.fillRect(cx + 1, y + 9, 3, 3); g.fillRect(cx - 3, y + 16, 6, 1);
    for (let i = 0; i < 2; i++) { const dy = ((t * 0.8 + i * 20 + s.ph * 10) % 40); g.fillStyle(neon, 1 - dy / 40); g.fillRect(cx - 6 + i * 12, y + 26 + dy * 0.5, 2, 2); }   // motes dripping off it
  }
}
