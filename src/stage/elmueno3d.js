// DON ELMUENO IN 3D (copied onto ElmuenoBossStage at the bottom of elmuenoBossStage.js; a name used twice throws).
// His body is a real 3D model, built every frame from the same 2D rig the fight uses (`joints()` - so every hitbox,
// pose and attack lines up exactly): the rig's plane is turned toward you (`YAW`, a three-quarter view), his near limbs
// come forward and his far limbs go back (`LAT`), and every bone, knob, rib, vertebra, finger and toe, his skull, jaw,
// teeth, hats, clothes, cape and tools is a rounded mesh (poly3d.js's `ballFaces` / `tubeFaces`).
// `Model3D` draws them like a cel-shaded cartoon: whole parts sorted back to front, each with a thick ink outline under
// it (so parts in front get an outline over the parts behind - the game's ink look), then its faces lit in three soft
// toon bands with a coloured rim light (his aura's colour) and a glossy highlight on metal and obsidian; `emit` parts
// glow at full colour (the LORD's neon joints, his heart, the daggers). Flames, glows and his eye-lights stay 2D on
// the additive layer, placed where the 3D points project.
import { ballFaces, tubeFaces } from './poly3d.js';
import { INK, P } from './elmuenoBossStage.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nrm = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mid = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k) });
// how far his body is turned toward you (radians: a three-quarter view) and the perspective's focal length (px)
const YAW = 0.42, SY = Math.sin(YAW), CY = Math.cos(YAW), TY = Math.tan(YAW), FOC = 700;
// the light (pointing toward it: from the upper left, in front) and the highlight's half-vector
const LIT = nrm([-0.5, -0.8, -0.55]), HV = nrm([LIT[0], LIT[1], LIT[2] - 1]);
// the ink outline's thickness (px) and his limbs' depth: legs, arms (near side -, far side +)
const INKW = 3.2, LAT = { leg: 7, arm: 11 };
// how far his skull turns its face toward the camera (radians)
const SKULL_TURN = 0.6;
// THE LORD's crown, in the skull's frame (px at size 1): `c` = the cranium's centre (fw, up, lat) it sits on; the band from
// `lo` (radii `rLo`, just outside the dome there) to `hi` (radii `rHi`, flared); `seg` band facets; `spikes`; spike heights
// [base, extra on every other, extra in front]; `flare` = how far the tips lean out
const CROWN = { c: [-2, 3.5, 0], lo: 7, hi: 13.5, rLo: [12.7, 10.5], rHi: [14.2, 12], seg: 18, spikes: 9, h: [9, 6, 13], flare: 3 };
// clothes, metal and other colours that aren't in P
// the LORD's obsidian bones (a little lighter than P.obs so the 3D shading shows)
const OBS3 = 0x2e2644;
const C = { metal: 0xd8dce8, wood: 0x9a6a34, leather: 0x5a2a1a, rope: 0x8a5a2a, black: 0x1a1418, silver: 0xd8d8e8, tights: 0x1a1020, boot: 0xd8202a, sash: 0x5a1a8a, wine: 0x7a0a2a, cape: 0x2a0a3a, greave: 0x2a1a10, inner: 0xc8bea8 };

/** The cel-shaded 3D renderer for DON ELMUENO (one Graphics; parts added each frame, drawn by flush). */
export class Model3D {
  /** @param {Phaser.GameObjects.Graphics} g - the layer he's drawn on */
  constructor(g) { this.g = g; this.parts = []; this.org = [0, 0]; this.cur = {}; this.look = { rim: P.mari, rimK: 0.4, spec: 0 }; }
  /** Starts a frame: no parts yet; `look` = the rim light's colour / strength and the default gloss. */
  begin(look) { this.parts.length = 0; Object.assign(this.look, look); }
  /** Adds a part: its faces, its ink (lines `l` a-b of width w, ellipses `c` rx/ry, polygons `poly`), options (emit, spec, rimK, bias, a). */
  add(faces, ink, o = {}) { this.parts.push({ faces, ink, o: { ...this.cur, ...o }, org: this.org }); }
  /** A point projected to the screen in perspective round the part's origin (s = its scale there). */
  pr(p, org = this.org) { const s = FOC / (FOC + Math.max(-FOC + 40, p[2])); return { x: org[0] + (p[0] - org[0]) * s, y: org[1] + (p[1] - org[1]) * s, s }; }
  /** A rounded tube from a to b (radius r, n sides), outlined. */
  tube(a, b, r, col, o = {}) { this.add(tubeFaces(a, b, r, col, o.n || 6), [{ l: 1, a, b, w: r * 2, e: o.e }], o); }
  /** Several tubes joined end to end (a rib, a jaw, a sarape), one part; `cols` = a colour per segment. */
  chain(pts, r, col, o = {}) { const f = [], ink = []; for (let i = 1; i < pts.length; i++) { f.push(...tubeFaces(pts[i - 1], pts[i], r, o.cols ? o.cols[(i - 1) % o.cols.length] : col, o.n || 5)); ink.push({ l: 1, a: pts[i - 1], b: pts[i], w: r * 2, e: o.e }); } this.add(f, ink, o); }
  /** A smooth ellipsoid at c, outlined (o.paint(u) paints markings by direction; o.seg / o.rings = detail; o.keep(u) drops facets). */
  ball(c, rx, ry, rz, col, o = {}) {
    let f = ballFaces(c[0], c[1], c[2], rx, ry, rz, col, { seg: o.seg || 8, rings: o.rings || 5, paint: o.paint });
    if (o.keep) f = f.filter((F) => { const m = F.p.reduce((q, v) => [q[0] + v[0], q[1] + v[1], q[2] + v[2]], [0, 0, 0]).map((v, i) => v / F.p.length - c[i]); return o.keep(nrm(m)); });
    if (o.inner) f = f.concat(f.map((F) => ({ p: F.p, n: F.n.map((v) => -v), vn: F.vn.map((n) => n.map((v) => -v)), c: o.inner })));   // (an open shell: its inside, darker)
    this.add(f, o.noInk ? [] : [{ c, rx, ry, e: o.e }], o);
  }
  /** A flat polygon (a blade, a tooth, a leaf) drawn from both sides, outlined. */
  flat(pts, col, o = {}) {
    const a = pts[0], b = pts[1], c = pts[2], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = nrm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); if (n[2] > 0) n = n.map((q) => -q);
    this.add([{ p: pts, n: null, fn: n, c: col }], [{ poly: pts, e: o.e ?? 2 }], o);
  }
  /**
   * A DECAL: a flat shape laid on an ellipsoid's surface (centre `C`, radii `R`, both in the caller's own frame) round
   * the direction `dir`, curved to the surface; `shape` = [[across, up], ...] in that frame's units; `to(fw, up, lat)`
   * maps the frame into the world. Drawn over the surface (`zb` nudges it nearer) and hidden when it faces away - his
   * eye sockets, nose and teeth, which painted on the facets came out as square blocks.
   */
  decal(to, C, R, dir, shape, col, o = {}) {
    const n = nrm(dir), up = [0, 1, 0], k = dot3(up, n), t1 = nrm([-n[0] * k, 1 - n[1] * k, -n[2] * k]);
    const t2 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]], rm = (R[0] + R[1] + R[2]) / 3, lift = o.lift ?? 1.02;
    const on = (v) => { const q = nrm(v); return to(C[0] + R[0] * q[0] * lift, C[1] + R[1] * q[1] * lift, C[2] + R[2] * q[2] * lift); };
    const pts = shape.map(([a, b]) => on([n[0] + (t2[0] * a + t1[0] * b) / rm, n[1] + (t2[1] * a + t1[1] * b) / rm, n[2] + (t2[2] * a + t1[2] * b) / rm]));
    const c = on(n), c0 = to(C[0], C[1], C[2]), out = nrm([c[0] - c0[0], c[1] - c0[1], c[2] - c0[2]]);
    this.add([{ p: pts, n: out, c: col, zb: o.zb ?? -2 }], [], o);
  }
  /** Raw faces as one part (the cape, the crown's spikes), with an optional ink polyline (open). */
  mesh(faces, inkPts, o = {}) { this.add(faces, inkPts ? [{ pl: inkPts, e: o.e ?? 2.4 }] : [], o); }
  /**
   * A colour lit at a normal: three soft toon bands from the light, a rim light in the look's colour on the edges
   * turned away from it, a glossy highlight (spec), the hit flash; `emit` parts keep their colour.
   */
  tone(col, n, o) {
    if (o.emit) return o.flash ? 0xffffff : col;
    const L = this.look, d = dot3(n, LIT);
    const b = 0.5 + 0.34 * ss(-0.12, 0.1, d) + 0.22 * ss(0.5, 0.66, d);
    const rim = Math.pow(1 - Math.min(1, Math.abs(n[2])), 2.2) * (o.rimK ?? L.rimK) * (0.35 + 0.65 * ss(0.3, -0.3, d));
    const sk = o.spec ?? L.spec, sp = sk ? Math.pow(Math.max(0, dot3(n, HV)), 24) * sk : 0, rc = o.rim ?? L.rim;
    const ch = (sh) => { let v = ((col >> sh) & 255) * b + ((rc >> sh) & 255) * rim + 255 * sp; if (o.flash) v = (v + 255) / 2; return clamp(v, 0, 255) | 0; };
    return (ch(16) << 16) | (ch(8) << 8) | ch(0);
  }
  /** Draws the frame: any stamped copies first (`stamps`, from `stamp`), then the parts back to front. */
  flush(alpha = 1) {
    const g = this.g; g.clear(); g.setAlpha(alpha);
    for (const S of this.stamps || []) this.drawOps(S.ops, S.dx, S.dy);
    this.stamps = [];
    this.drawOps(this.compile(this.parts), 0, 0);
  }
  /**
   * Freezes the parts added since `from` into a ready-to-draw picture (screen-space ink and triangles) and takes them
   * out of this frame's list - so one built figure can be drawn several times, shifted (the false dancers).
   */
  capture(from) { const ps = this.parts.splice(from); return this.compile(ps); }
  /** Draws a captured picture again this frame, moved by (dx, dy) (behind the main figure). */
  stamp(ops, dx, dy) { (this.stamps = this.stamps || []).push({ ops, dx, dy }); }
  /** Turns parts into a list of draw operations: parts back to front, each its outline in ink then its lit faces. */
  compile(parts) {
    parts = this.grouped(parts);
    for (const pt of parts) { let zs = 0, n = 0; for (const F of pt.faces) for (const v of F.p) { zs += v[2]; n++; } pt.z = (n ? zs / n : 0) + (pt.o.bias || 0); }
    parts.sort((a, b) => b.z - a.z);
    const ops = [];
    for (const pt of parts) this.compilePart(pt, ops);
    return ops;
  }
  /**
   * Merges the parts that share an `o.group` (his skull) into one: all their ink is drawn first, then all their faces
   * by depth, so the pieces read as one shape with one outline instead of an ink line where each piece meets the next.
   * Each face keeps its own part's options (gloss, glow) as `po`.
   */
  grouped(parts) {
    const gs = new Map(), out = [];
    for (const pt of parts) {
      const id = pt.o.group;
      if (!id) { out.push(pt); continue; }
      let G = gs.get(id);
      if (!G) { G = { faces: [], ink: [], o: pt.o, org: pt.org }; gs.set(id, G); out.push(G); }
      for (const F of pt.faces) { F.po = pt.o; G.faces.push(F); }
      G.ink.push(...pt.ink);
    }
    return out;
  }
  /** One part's operations: its outline in ink (lines with round ends, ellipses, polygons), then its faces (back faces dropped, back to front, a colour per corner). */
  compilePart(pt, ops) {
    const o = pt.o, org = pt.org, al = o.a ?? 1;
    for (const k of pt.ink) {
      const e = k.e ?? INKW;
      if (k.l) { const a = this.pr(k.a, org), b = this.pr(k.b, org); ops.push({ t: 1, x1: a.x, y1: a.y, x2: b.x, y2: b.y, w: k.w * a.s + e, a: al }); }
      else if (k.c) { const c = this.pr(k.c, org); ops.push({ t: 2, x: c.x, y: c.y, w: k.rx * c.s * 2 + e * 1.6, h: k.ry * c.s * 2 + e * 1.6, a: al }); }
      else if (k.poly || k.pl) ops.push({ t: 3, ps: (k.poly || k.pl).map((p) => this.pr(p, org)), closed: !!k.poly, w: e, a: al });
    }
    const fl = [];
    for (const F of pt.faces) {
      let cx = 0, cy = 0, cz = 0; for (const v of F.p) { cx += v[0]; cy += v[1]; cz += v[2]; } const m = F.p.length; cx /= m; cy /= m; cz /= m;
      if (F.n && F.n[0] * (cx - org[0]) + F.n[1] * (cy - org[1]) + F.n[2] * (cz + FOC) > 0) continue;   // facing away
      fl.push([F, cz + (F.zb || 0)]);
    }
    fl.sort((a, b) => b[1] - a[1]);
    for (const [F] of fl) ops.push({ t: 4, ps: F.p.map((v) => this.pr(v, org)), cs: F.p.map((v, i) => this.tone(F.c, F.vn ? F.vn[i] : (F.n || F.fn || [0, 0, -1]), F.po || o)), a: al });
  }
  /** Draws a list of operations, shifted by (dx, dy). */
  drawOps(ops, dx, dy) {
    const g = this.g;
    for (const q of ops) {
      if (q.t === 1) { g.lineStyle(q.w, INK, q.a); g.lineBetween(q.x1 + dx, q.y1 + dy, q.x2 + dx, q.y2 + dy); g.lineStyle(0); g.fillStyle(INK, q.a); g.fillCircle(q.x1 + dx, q.y1 + dy, q.w / 2); g.fillCircle(q.x2 + dx, q.y2 + dy, q.w / 2); }
      else if (q.t === 2) { g.fillStyle(INK, q.a); g.fillEllipse(q.x + dx, q.y + dy, q.w, q.h); }
      else if (q.t === 3) { g.lineStyle(q.w, INK, q.a); g.strokePoints(dx || dy ? q.ps.map((p) => ({ x: p.x + dx, y: p.y + dy })) : q.ps, q.closed); g.lineStyle(0); }
      else { const p = q.ps, c = q.cs; for (let i = 1; i < p.length - 1; i++) { g.fillGradientStyle(c[0], c[i], c[i + 1], c[i + 1], q.a); g.fillTriangle(p[0].x + dx, p[0].y + dy, p[i].x + dx, p[i].y + dy, p[i + 1].x + dx, p[i + 1].y + dy); } }
    }
  }
}

/** DON ELMUENO's 3D body (mixed into ElmuenoBossStage). */
export class ElmuenoModel {
  /** A rig point (2D) with a sideways depth s (+ = his far side) as a 3D point, his body turned toward you round ox (facing d). */
  W(q, s = 0, ox = this.k.x, d = this.k.dir) { return [q.x + d * s * SY, q.y, -(q.x - ox) * d * TY + s * CY]; }
  /** A 2D direction in his body's plane as a 3D direction (facing d). */
  D(v, d = this.k.dir) { return nrm([v.x, v.y, -v.x * d * TY]); }
  /** Glows a line of neon along a bone on the additive layer (the LORD's rave bones). */
  glowLine(gl, a, b, col, w = 6) { const M = this.m3, p = M.pr(a), q = M.pr(b); gl.lineStyle(w, col, 0.3); gl.lineBetween(p.x, p.y, q.x, q.y); gl.lineStyle(1.5, col, 0.9); gl.lineBetween(p.x, p.y, q.x, q.y); gl.lineStyle(0); }

  /**
   * Draws DON ELMUENO this frame as a 3D model (into this.m3; flushed by render). His aura and the 2D glows go on gl;
   * `flash` = the hit flash. `this.lodK` < 1 = fewer facets (the false dancers). Flags as before: noHead, noHat,
   * noArms, noHeart (and hidden is checked by render).
   */
  drawHim(g, gl, flash, t) {
    const K = this.k, M = this.m3, j = this.joints(), f = K.form, d = K.dir, sc = K.size, en = this.energy(), lord = f === 'lord', lod = this.lodK || 1;
    M.org = [K.x, K.y - 70 * sc]; M.cur = { flash: !!flash };
    const auraR = 30 + en * 40 + this.act * 10;                                                  // his aura: soft as a farmer, wilder each act
    for (let i = 3; i > 0; i--) { gl.fillStyle(this.aura(), (0.03 + en * 0.05) * i * K.alpha); gl.fillCircle(j.chest.x, j.chest.y + 6, auraR + i * 10 + Math.sin(t * 0.15) * 4); }
    const BC = lord ? OBS3 : P.bone, nk = this.neonK ?? 1, W = (q, s = 0) => this.W(q, s);
    const neon = (i) => (lord && (nk >= 1 || Math.random() < nk) ? [P.neonP, P.neonC, P.neonL][i % 3] : null);
    const bo = lord ? { spec: 0.9 } : { spec: 0.15 }, kseg = lod < 1 ? 5 : 6;
    const knob = (q, s, r, i) => { const nc = neon(i); M.ball(W(q, s), r * sc, r * sc, r * sc, nc || BC, { seg: kseg, rings: 3, emit: !!nc, e: 2.6 }); };
    const long = (a, b, sa, sb, r, i) => { const A = W(a, sa), B = W(b, sb); M.tube(A, B, r * sc, BC, { n: 5, ...bo }); const nc = neon(i); if (nc) this.glowLine(gl, A, B, nc); };
    const pair = (a, b, sa, sb, r, i) => { for (const [o2, k] of [[-1.7, 1], [1.7, 0.82]]) { const A = W(a, sa + o2 * sc), B = W(b, sb + o2 * 0.8 * sc); M.tube(A, B, r * k * sc, BC, { n: 4, ...bo, e: 2.6 }); const nc = neon(i + (k < 1 ? 1 : 0)); if (nc) this.glowLine(gl, A, B, nc, 4); } };
    const LL = LAT.leg * sc, LA = LAT.arm * sc;
    if (lord && (this.capeK ?? 1) > 0) this.cape3d(gl, j, t);
    // legs (far, near): thigh, knee, the shin's two bones, ankle, foot, clothes
    for (const [kn, ft, s, i] of [[j.kn2, j.ft2, LL, 1], [j.kn1, j.ft1, -LL, 2]]) {
      knob(j.hip, s * 0.8, 3.2, i); long(j.hip, kn, s * 0.8, s, 2.6, i); knob(kn, s, 3.1, i + 1); pair(kn, ft, s, s, 1.6, i); knob(ft, s, 2.1, i + 2);
      this.foot3d(ft, s, f, BC, kseg); this.legCloth3d(j.hip, kn, ft, s, f);
    }
    // arms (far, near): upper arm, elbow, the forearm's two bones, wrist, hand, tool
    for (const [sh, el, hd, s, wp, tip, sv, i, back] of [[j.s2, j.e2, j.h2, LA, K.wp2, j.tip2, j.sv2, 0, true], [j.s1, j.e1, j.h1, -LA, K.wp, j.tip, j.sv, 1, false]]) {
      knob(sh, s, 3.3, i); long(sh, el, s, s, 2.3, i); knob(el, s, 2.8, i + 1);
      if (!K.noArms) { pair(el, hd, s, s * 0.92, 1.35, i); knob(hd, s * 0.92, 1.9, i + 2); this.hand3d(hd, el, s * 0.92, !!wp, BC, d, this.k.x); this.tool3d(gl, wp, hd, tip, sv, s * 0.92, back, t); }
      else { M.ball(W(el, s), 2.6 * sc, 2.6 * sc, 2.6 * sc, BC); const p = M.pr(W(el, s)); this.flame(gl, p.x, p.y + 2, 3 * sc, 10 * sc, t, lord ? P.neonP : P.mari); }
      this.armCloth3d(sh, el, s, f);
    }
    if (lord) { const p = W(j.s1, -LA); M.ball([p[0], p[1] - 2, p[2]], 9 * sc, 6 * sc, 9 * sc, P.gold, { spec: 0.8 }); M.mesh(this.spike(p[0], p[1] - 5, p[2], 6 * sc, 16 * sc, P.obs), null, { spec: 0.9 }); }
    this.torso3d(gl, j, t, lod);
    if (!K.noHead) this.head3d(gl, j, t, lod);
    else for (let i = 1; i <= 2; i++) { const q = mid(j.chest, j.head, 0.2 + i * 0.18); M.ball(W(q), 2.6 * sc, 2.6 * sc, 2.6 * sc, BC, { seg: kseg, rings: 4 }); if (i === 2) { const p = M.pr(W(q)); this.flame(gl, p.x, p.y - 3, 3 * sc, 10 * sc + Math.sin(t * 0.5) * 2, t, lord ? P.neonP : P.mari); } }
    if (this.fx.fists) this.drawFists(this.fxG, gl, j, t);
    M.cur = {};
  }

  /**
   * His torso: a spine of vertebrae, ten ribs curving round from it to the sternum (the far five behind his heart, the
   * near five in front - they really wrap round in 3D), collarbones, a pelvis; his heart-flame inside; then his clothes
   * (the farmer's open shirt and sarape, the luchador's belt, the charro's open jacket and sash, the LORD's gorget and sash).
   */
  torso3d(gl, j, t, lod) {
    const K = this.k, M = this.m3, f = K.form, d = K.dir, sc = K.size, lord = f === 'lord', hip = j.hip, ch = j.chest, BC = lord ? OBS3 : P.bone;
    const ax = ch.x - hip.x, ay = ch.y - hip.y, L = Math.hypot(ax, ay) || 1, ux = ax / L, uy = ay / L, nx = -uy * d, ny = ux * d;
    const T = (k, fw, lat = 0) => this.W({ x: hip.x + ax * k + nx * fw * sc, y: hip.y + ay * k + ny * fw * sc }, lat * sc);
    const Fb = this.D({ x: nx, y: ny }), bo = lord ? { spec: 0.9 } : { spec: 0.12 }, nk = this.neonK ?? 1;
    const ncol = (i) => (lord && (nk >= 1 || Math.random() < nk) ? [P.neonP, P.neonC, P.neonL][i % 3] : null);
    // the spine (one part: its outline reads as one bumpy column) and the sacrum
    { const pts = []; for (let i = 0; i < 9; i++) pts.push(T(0.08 + i * 0.11, -7)); const fs = [], ink = []; for (const p of pts) { fs.push(...ballFaces(p[0], p[1], p[2], 3 * sc, 2.6 * sc, 3 * sc, BC, { seg: 5, rings: 3 })); ink.push({ c: p, rx: 3 * sc, ry: 2.6 * sc, e: 2.4 }); } M.add(fs, ink, bo); }
    // the ribs: each one a chain from the spine round to the front, both sides
    for (const side of [1, -1]) for (let i = 0; i < 5; i++) {
      const k0 = 0.9 - i * 0.09, R = (12.5 - i * 0.7), pts = [];
      for (let q = 0; q <= 4; q++) { const th = q / 4 * Math.PI; pts.push(T(k0 - 0.07 * q / 4 - (i > 3 ? 0.03 : 0), -7 + 16.5 * (1 - Math.cos(th)) / 2, side * R * Math.sin(th) * (i > 3 ? 0.8 : 1))); }
      if (i > 3) pts.length = 4;                                                                     // (the last pair float - shorter)
      const nc = ncol(i + (side > 0 ? 0 : 1));
      M.chain(pts, 1.55 * sc, nc && side < 0 ? nc : BC, { n: 4, e: 2.4, emit: !!(nc && side < 0), ...bo });
    }
    M.tube(T(0.95, 9.5), T(0.6, 10), 2.2 * sc, BC, { n: 5, e: 2.4 });                               // the sternum
    for (const [s, sh] of [[1, j.s2], [-1, j.s1]]) M.tube(T(0.99, 7, s * 2), this.W(sh, s * LAT.arm * sc), 1.6 * sc, BC, { n: 5, e: 2.4 });   // collarbones
    for (const s of [1, -1]) M.ball(T(0.04, -1, s * 8), 7 * sc, 8 * sc, 3.2 * sc, BC, { seg: 8, rings: 5, ...bo });   // the pelvis's wings
    // his heart: a ball of light inside the ribs and a flame over it (DANZA MACABRA: the real one blazes, the false ones are cold)
    const hc = T(0.66, 2);
    if (!K.noHeart) {
      const en = this.energy(), hk = lord ? 1.3 : 0.45 + en * 0.8, col = lord ? P.neonP : P.mari, p = M.pr(hc);
      M.ball(hc, 3.4 * sc * hk, 4 * sc * hk, 3.4 * sc * hk, col, { emit: true, seg: 7, rings: 4, e: 1.5 });
      gl.fillStyle(col, 0.3 + en * 0.3); gl.fillCircle(p.x, p.y, 11 * sc * hk); this.flame(gl, p.x, p.y + 4, 4 * sc * hk, 12 * sc * hk, t, col);
      if (this.bx.dance) { gl.fillStyle(P.mari, 0.6); gl.fillCircle(p.x, p.y, 24 * sc); this.flame(gl, p.x, p.y + 6, 7 * sc, 24 * sc, t, P.mari); }
    } else M.ball(hc, 3 * sc, 3.6 * sc, 3 * sc, 0x2a2a3a, { seg: 6, rings: 4 });
    // clothes
    const open = (lim) => (u) => dot3(u, Fb) < lim && u[1] > -0.8 && u[1] < 0.92;
    const seg = Math.max(8, Math.round(13 * lod)), rings = Math.max(5, Math.round(7 * lod));
    if (f === 'farmer') {
      M.ball(T(0.56, -2.5), 15.5 * sc, 24 * sc, 14.5 * sc, P.manta, { seg, rings, keep: open(0.32), inner: C.inner, noInk: true, bias: 1 });   // his old shirt, hanging open over his ribs
      M.ball(T(1.02, 0.5), 8 * sc, 3.2 * sc, 7.5 * sc, P.red, { seg: 10, rings: 4 });                // the bandana
      const sar = [P.red, P.mari, P.teal, P.yellow, P.pink, P.green];                                  // the sarape over his far shoulder
      M.chain([T(0.36, 9, 9), T(0.62, 9, 10.5), T(0.9, 5, 11), this.W(j.s2, (LAT.arm + 2) * sc), T(0.9, -11, 10), T(0.6, -13, 9.5), T(0.32, -12, 8)], 3.6 * sc, P.red, { cols: sar, n: 6 });
      M.ball(T(-0.06, -0.5), 13.5 * sc, 8 * sc, 11.5 * sc, P.manta, { seg: 12, rings: 6 });       // the waist of his trousers and a rope belt
      M.ball(T(0.04, 0), 14 * sc, 2.4 * sc, 12 * sc, C.rope, { seg: 12, rings: 4, e: 2.2 });
    } else if (f === 'luchador') {
      M.ball(T(-0.06, -0.5), 13.5 * sc, 8 * sc, 11.5 * sc, C.tights, { seg: 12, rings: 6 });
      M.ball(T(0.04, 0), 14.6 * sc, 4.6 * sc, 12.5 * sc, P.gold, { seg: 14, rings: 5, spec: 0.8 });   // the champion's belt (just his - no titles), a marigold buckle, studs
      M.ball(T(0.04, 13.5), 4.8 * sc, 4.2 * sc, 2.4 * sc, P.mari, { emit: true, seg: 8, rings: 4, e: 2.2 });
      for (const s of [-1, 1]) M.ball(T(0.04, 10, s * 8), 1.8 * sc, 1.8 * sc, 1.8 * sc, this.world === 'dead' ? P.teal : P.pink, { emit: true, seg: 6, rings: 3, e: 1.6 });
    } else if (f === 'charro') {
      M.ball(T(0.8, -1.5), 16 * sc, 13 * sc, 15 * sc, C.black, { seg, rings, keep: open(0.2), inner: C.wine, noInk: true, bias: 1, paint: (u) => (dot3(u, Fb) > 0.02 ? C.silver : C.black) });   // the open jacket, silver-trimmed
      M.ball(T(0.04, 0), 14 * sc, 4.6 * sc, 12 * sc, P.red, { seg: 12, rings: 5 });                 // the sash
      M.ball(T(-0.06, -0.5), 13.5 * sc, 8 * sc, 11.5 * sc, C.black, { seg: 12, rings: 6 });
      M.ball(T(1.04, 10), 3.6 * sc, 2.2 * sc, 4.8 * sc, P.red, { seg: 8, rings: 4, e: 2 });           // the bow tie
    } else {
      M.ball(T(0.97, 0), 12.5 * sc, 3.6 * sc, 11.5 * sc, P.gold, { seg: 14, rings: 5, spec: 0.9 });   // the gorget and its sun-skull, the waist sash
      M.ball(T(0.97, 12), 3.4 * sc, 3.4 * sc, 2 * sc, this.world === 'dead' ? P.neonC : P.neonP, { emit: true, seg: 7, rings: 4, e: 2 });
      M.ball(T(0.02, 0), 14 * sc, 5 * sc, 12 * sc, C.sash, { seg: 12, rings: 5 });
    }
  }

  /** His neck (three vertebrae) and his skull (with its hat or crown), from the rig; his eye-lights. */
  head3d(gl, j, t, lod) {
    const K = this.k, M = this.m3, f = K.form, sc = K.size, BC = f === 'lord' ? OBS3 : P.bone;
    for (let i = 1; i <= 3; i++) M.ball(this.W(mid(j.chest, j.head, 0.16 + i * 0.16)), 2.6 * sc, 2.3 * sc, 2.6 * sc, BC, { seg: 6, rings: 4, e: 2.2 });
    const tilt = K.p.lean + K.p.head;
    this.skull3d(gl, j.head, tilt, K.dir, sc, f, K.jaw || this.talkJaw(), this.k.x, lod, t);
    if ((f === 'farmer' || f === 'charro') && !K.noHat) this.hat3d(j.head, tilt, K.dir, sc, f, this.k.x, lod);
    if (f === 'lord' && (this.crownK ?? 1) > 0) this.crown3d(gl, j.head, tilt, K.dir, sc, t);
  }
  /** A point in a head's own frame (fw forward, up, lat sideways - px at size 1) for the head at h turned by tilt, facing d. */
  hq(h, tilt, d, sc, ox, fw, up, lat) {
    const f2 = { x: Math.cos(tilt) * d, y: Math.sin(tilt) }, u2 = { x: Math.sin(tilt) * d, y: -Math.cos(tilt) };
    return this.W({ x: h.x + f2.x * fw * sc + u2.x * up * sc, y: h.y + f2.y * fw * sc + u2.y * up * sc }, lat * sc, ox, d);
  }
  /**
   * A skull in 3D at h (turned by tilt, facing d, round origin ox): a cranium painted by form (deep eye sockets with
   * sugar-skull flowers round them, a seam - the luchador's mask over the top, the LORD's neon war paint), a muzzle with
   * the nose's dark heart, a row of upper teeth, a jaw on its hinge (opened by jaw 0..1) with its own teeth; its
   * eye-lights on gl. Also his thrown and loose skulls.
   */
  skull3d(gl, h, tilt, d, sc, f, jaw, ox, lod = 1, t = this.t) {
    // the skull turns its face part way to the camera (TURN), so both eye sockets show - seen side on it read as a ball with one eye
    const tc = Math.cos(SKULL_TURN), ts = Math.sin(SKULL_TURN);
    const M = this.m3, Q = (fw, up, lat) => this.hq(h, tilt, d, sc, ox, tc * fw + ts * lat, up, -ts * fw + tc * lat), lord = f === 'lord', BC = lord ? OBS3 : P.bone;
    const F0 = this.D({ x: Math.cos(tilt) * d, y: Math.sin(tilt) }, d), Un = this.D({ x: Math.sin(tilt) * d, y: -Math.cos(tilt) }, d), L0 = [d * SY, 0, CY];
    const Fn = nrm(F0.map((v, i) => tc * v - ts * L0[i])), Ln = nrm(L0.map((v, i) => ts * F0[i] + tc * v));
    const m1 = this.world === 'dead' ? P.teal : P.pink, m2 = this.world === 'dead' ? P.purple : P.teal;
    const loc = (u) => [dot3(u, Fn), dot3(u, Un), dot3(u, Ln)];
    const flowers = [P.pink, P.teal, P.yellow, P.purple, P.mari, P.teal];
    const gloss = lord ? 0.9 : 0.2, lux = f === 'luchador';
    const CC = [-2, 3.5, 0], CR = [13, 11.5, 10.5], eyeDir = (s) => [0.84, 0.12, s * 0.5];
    const ring = (w, h, n = 14, flat = 0.25) => Array.from({ length: n }, (_, i) => { const q = (i / n) * Math.PI * 2, y = Math.sin(q); return [Math.cos(q) * w, (y > 0 ? y * (1 - flat) : y) * h]; });   // (a flattened-top oval: the brow)
    // the cranium: a smooth dome, a touch longer front to back, with its markings (the farmer's marigold and seam, the mask, the neon)
    const paint = (u) => {
      const l = loc(u);
      if (lux) { if (l[1] > -0.25) return Math.abs(l[2]) < 0.07 && l[1] > 0.3 ? P.gold : m1; return BC; }
      if (lord) { if (l[1] > 0.4 && l[0] > -0.2 && ((l[2] + 1) * 7) % 1 < 0.2) return [P.neonP, P.neonC, P.neonL][Math.floor((l[2] + 1) * 7) % 3]; return BC; }
      const fh = dot3(l, nrm([0.45, 0.89, 0]));
      if (fh > 0.975) return P.mari; if (fh > 0.95 && Math.floor(Math.atan2(l[2], l[0]) * 5) % 2) return P.pink;
      if (l[1] > 0.4 && l[0] < 0.3 && Math.abs(l[2] - 0.06 * Math.sin(l[0] * 18)) < 0.03) return P.bone2;   // the seam over the top
      return BC;
    };
    const seg = Math.max(12, Math.round(22 * lod)), rings = Math.max(8, Math.round(12 * lod)), was = M.cur;
    M.cur = { ...was, group: 'skull' + (this.gid = (this.gid || 0) + 1) };
    M.ball(Q(...CC), CR[0] * sc, CR[1] * sc, CR[2] * sc, BC, { seg, rings, paint, spec: gloss });
    // the eye sockets: big dark ovals with a flat brow, ringed per form (the farmer's petals, the mask's gold, the neon)
    for (const s of [-1, 1]) {
      const e = eyeDir(s), w = 3.5, h = 4;
      if (lux) { M.decal(Q, CC, CR, e, ring(w + 2.2, h + 2.2), P.gold, { zb: -1.4 }); M.decal(Q, CC, CR, e, ring(w + 1.2, h + 1.2), m2, { zb: -1.7 }); }
      else if (lord) M.decal(Q, CC, CR, e, ring(w + 1.1, h + 1.1), this.world === 'dead' ? P.neonC : P.neonP, { zb: -1.7, emit: true });
      else if (lod >= 1) for (let i = 0; i < 6; i++) {
        const q = -Math.PI / 2 + (i + 0.5) / 6 * Math.PI * 2, r = 1.15, cx = Math.cos(q) * (w + 1.5), cy = Math.sin(q) * (h + 1.4);
        M.decal(Q, CC, CR, e, ring(r, r, 8, 0).map(([a, b]) => [a + cx, b + cy]), flowers[i], { zb: -1.6 });
      }
      M.decal(Q, CC, CR, e, ring(w * 0.94 + 0.7, h * 0.94 + 0.7), lord ? OBS3 : P.bone2, { zb: -1.85 });   // (the socket's sunken rim)
      M.decal(Q, CC, CR, e, ring(w, h), INK, { zb: -2.1, lift: 1.025 });
    }
    // cheekbones tucked under the sockets, then the upper face: an upside-down-heart nose hole and a row of teeth
    M.decal(Q, CC, CR, [0.95, -0.22, 0], [[0, 1.9], [1.5, -0.7], [1.1, -1.5], [0.35, -1.7], [0, -1.2], [-0.35, -1.7], [-1.1, -1.5], [-1.5, -0.7]].map(([a, b]) => [a * 1.35, b * 1.35]), INK, { zb: -2.2, lift: 1.03 });
    // the mouth: a dark inside, then the upper teeth set in an arch of bone under the nose, molars wider at the back
    const TC = lord ? P.neonC : 0xfff8e8, nT = lod >= 1 ? 8 : 5;
    const arch = (cf, rf, rl, q, up) => [cf + rf * Math.cos(q), up, rl * Math.sin(q)];
    M.ball(Q(3.6, -8.4, 0), 4 * sc, 2.8 * sc, 4.6 * sc, 0x1a0e1c, { seg: 10, rings: 6, noInk: true, spec: 0 });
    M.chain(Array.from({ length: 7 }, (_, i) => Q(...arch(3.4, 5.6, 5.6, -1.75 + i * (3.5 / 6), -5.3))), 1.6 * sc, BC, { n: 5, spec: gloss });
    for (let i = 0; i < nT; i++) {
      const q = -1.6 + (i + 0.5) * (3.2 / nT), back = Math.abs(q) / 1.6, r = (0.72 + back * 0.32) * sc;
      M.tube(Q(...arch(3.4, 5.4, 5.4, q, -5.8)), Q(...arch(3.4, 5.3, 5.3, q, -8.4 + back * 0.6)), r, TC, { n: 6, spec: lord ? 0.9 : 0.35, emit: lord });
    }
    // the jaw on its hinge: a U-shaped jawbone with a square chin, its two arms rising back to the hinge, and its teeth
    const ja = clamp(jaw, 0, 1) * 0.6, ca = Math.cos(ja), sa = Math.sin(ja), hx = -2.5, hy = -3.6;
    const J = (fw, up, lat) => { const x = fw - hx, y = up - hy; return Q(hx + x * ca + y * sa, hy - x * sa + y * ca, lat); };
    const U = (rf, up, n = 9) => Array.from({ length: n }, (_, i) => J(...arch(3.2, rf, rf, -1.75 + i * (3.5 / (n - 1)), up)));
    M.chain(U(5.2, -11.2), 1.5 * sc, BC, { n: 5, spec: gloss });
    M.chain(U(5.3, -12.7), 1.7 * sc, BC, { n: 5, spec: gloss });
    M.ball(J(8.2, -12.6, 0), 1.9 * sc, 2 * sc, 2.6 * sc, BC, { seg: 8, rings: 5, spec: gloss });     // (the chin)
    for (const s of [-1, 1]) {
      const end = arch(3.2, 5.3, 5.3, s * 1.75, -12.2);
      M.chain([J(...end), J(end[0] - 1.6, -9, s * 5.9), J(hx, hy, s * 6.4)], 1.6 * sc, BC, { n: 5, spec: gloss });   // (the jaw's arm up to the hinge)
      M.ball(J(hx, hy, s * 6.4), 1.8 * sc, 1.6 * sc, 1.6 * sc, BC, { seg: 7, rings: 4, spec: gloss });
    }
    for (let i = 0; i < nT - 1; i++) {
      const q = -1.45 + (i + 0.5) * (2.9 / (nT - 1)), back = Math.abs(q) / 1.45, r = (0.66 + back * 0.3) * sc;
      M.tube(J(...arch(3.2, 4.9, 4.9, q, -11)), J(...arch(3.2, 5, 5, q, -9.1 - back * 0.5)), r, TC, { n: 6, spec: lord ? 0.9 : 0.35, emit: lord });
    }
    M.cur = was;
    // the eye-lights
    const eyeCol = lord ? (this.world === 'dead' ? P.neonC : P.neonP) : P.mari2, en = this.energy(), gr = (1.8 + en * 2 + this.act * 0.5 + (this.eyeFlare || 0) * 0.15) * sc;
    for (const s of [-1, 1]) {
      const ed = nrm([0.84, 0.12, s * 0.5]), p = M.pr(Q(-2 + 13 * ed[0] * 0.98, 3.5 + 11.5 * ed[1] * 0.98, 10.5 * ed[2] * 0.98)), near = s < 0 ? 1 : 0.55;
      const gk = lord ? 0.55 : 1; gl.fillStyle(eyeCol, (0.22 + en * 0.15) * near * gk); gl.fillCircle(p.x, p.y, gr * 1.3 * near * gk);
      gl.fillStyle(eyeCol, near); gl.fillCircle(p.x, p.y, gr * 0.62 * near); gl.fillStyle(0xffffff, near); gl.fillCircle(p.x + d * 0.4, p.y - 0.4, gr * 0.28 * near);
      if ((lord || this.act >= 2) && s < 0) this.flame(gl, p.x, p.y - 1, 2.5 * sc, 9 * sc + Math.sin(t * 0.4) * 2, t, eyeCol);
    }
  }
  /** His sombrero in 3D: a woven straw brim (the charro's black one, wider, silver-edged), the crown, the band. */
  hat3d(h, tilt, d, sc, f, ox, lod) {
    const M = this.m3, Q = (fw, up, lat) => this.hq(h, tilt * 0.7, d, sc, ox, fw, up, lat), char = f === 'charro';
    const brim = char ? C.black : P.straw, brim2 = char ? 0x2a2228 : P.straw2, R = char ? 36 : 31;
    M.ball(Q(-1, 13.5, 0), R * sc, 2.3 * sc, (R - 4) * sc, brim, { seg: Math.max(12, Math.round(18 * lod)), rings: 4, paint: (u) => (char ? (Math.abs(u[1]) < 0.45 ? C.silver : brim) : (u[1] > 0.2 ? brim2 : Math.floor((Math.atan2(u[2], u[0]) + 4) * 4) % 2 ? brim : brim2)) });
    M.ball(Q(-1, char ? 23 : 20.5, 0), (char ? 9.5 : 10.5) * sc, (char ? 11 : 8) * sc, (char ? 9 : 10) * sc, brim, { seg: 10, rings: 6, spec: char ? 0.35 : 0, paint: (u) => (u[1] < -0.6 && !char ? brim2 : brim) });
    M.ball(Q(-1, 15.8, 0), 11.2 * sc, 2.4 * sc, 10.6 * sc, char ? C.silver : P.red, { seg: 12, rings: 4, e: 2.2, spec: char ? 0.6 : 0 });
  }
  /**
   * The LORD's crown in 3D, fitted to his skull: built in the skull's own frame (turned SKULL_TURN like it, centred on
   * the cranium `CRANIUM`), a flared gold band that wraps the dome where it's widest enough to hold it, studded with neon
   * gems, and a wild ring of obsidian spikes rising from its rim along the head's own up (so it tilts with him), fire on
   * every tip, the tallest in front over a big gem. Split into a back half (drawn behind the skull) and a front half.
   */
  crown3d(gl, h, tilt, d, sc, t) {
    const M = this.m3, tc = Math.cos(SKULL_TURN), ts = Math.sin(SKULL_TURN);
    const Q = (fw, up, lat) => this.hq(h, tilt, d, sc, this.k.x, tc * fw + ts * lat, up, -ts * fw + tc * lat);
    const gem = this.world === 'dead' ? P.neonC : P.neonP, gem2 = this.world === 'dead' ? P.neonP : P.neonL, k = this.crownK ?? 1;
    const [cf, cu, cl] = CROWN.c, N = CROWN.seg, rim = (a, up, r) => Q(cf + Math.cos(a) * r[0], up, cl + Math.sin(a) * r[1]);
    const ctr = Q(cf, cu, cl), side = (p) => (p[2] > ctr[2] ? 'back' : 'front');
    const halves = { back: { f: [], ink: [] }, front: { f: [], ink: [] } };
    const out = (pts, ref) => { const m = pts.reduce((q, w) => [q[0] + w[0] / pts.length, q[1] + w[1] / pts.length, q[2] + w[2] / pts.length], [0, 0, 0]); return nrm([m[0] - ref[0], m[1] - ref[1], m[2] - ref[2]]); };
    // the band: a ring of quads from its bottom edge (hugging the dome) to its flared top edge, gold outside, dark gold inside
    for (let i = 0; i < N; i++) {
      const a0 = i / N * Math.PI * 2, a1 = (i + 1) / N * Math.PI * 2;
      const p = [rim(a0, CROWN.lo, CROWN.rLo), rim(a1, CROWN.lo, CROWN.rLo), rim(a1, CROWN.hi, CROWN.rHi), rim(a0, CROWN.hi, CROWN.rHi)];
      const n = out(p, Q(cf, (CROWN.lo + CROWN.hi) / 2, cl)), H = halves[side(p[0])];
      H.f.push({ p, n, c: i % 2 ? P.gold : 0xffd24a }, { p, n: n.map((v) => -v), c: 0x7a5410 });
      H.ink.push({ pl: [p[0], p[1]], e: 2.2 }, { pl: [p[3], p[2]], e: 2.2 });
    }
    M.add(halves.back.f, halves.back.ink, { spec: 0.9, bias: 3 });
    // the spikes, rising from the rim (tallest in front), each its own little pyramid with fire on its tip
    for (let i = 0; i < CROWN.spikes; i++) {
      const a = i / CROWN.spikes * Math.PI * 2, front = Math.cos(a), hgt = (CROWN.h[0] + (front > 0.9 ? CROWN.h[2] : (i % 2 ? CROWN.h[1] : 0)) + Math.sin(t * 0.12 + i) * 1.2) * k;
      const w = (front > 0.9 ? 4.6 : 3.2), da = w / CROWN.rHi[0], fl = CROWN.flare;
      const b0 = rim(a - da, CROWN.hi - 0.5, CROWN.rHi), b1 = rim(a + da, CROWN.hi - 0.5, CROWN.rHi), b2 = rim(a, CROWN.hi - 0.5, [CROWN.rHi[0] - w, CROWN.rHi[1] - w]);
      const tip = Q(cf + Math.cos(a) * (CROWN.rHi[0] + fl), CROWN.hi + hgt, cl + Math.sin(a) * (CROWN.rHi[1] + fl));
      const fs = [[b0, b1, tip], [b1, b2, tip], [b2, b0, tip]].map((q) => ({ p: q, n: out(q, Q(cf + Math.cos(a) * (CROWN.rHi[0] - w / 2), CROWN.hi + hgt / 3, cl + Math.sin(a) * (CROWN.rHi[1] - w / 2))), c: front > 0.9 || i % 3 === 1 ? P.gold : P.obs }));
      const back = side(tip) === 'back';
      M.add(fs, [{ poly: [b0, tip, b1], e: 2.2 }], { spec: 0.9, bias: back ? 2.5 : -4 });
      if (k > 0.3) { const tp = M.pr(tip); this.flame(gl, tp.x, tp.y + 2, 1.6 * sc, (5 + hgt * 0.25) * sc, t + i * 7, P.mari); gl.fillStyle(P.mari, 0.14); gl.fillCircle(tp.x, tp.y, 4 * sc); }
    }
    M.add(halves.front.f, halves.front.ink, { spec: 0.9, bias: -5 });
    // the gems on the band: a big one in front, smaller ones round it
    for (const [a, r, c] of [[0, 2.6, gem], [0.9, 1.5, gem2], [-0.9, 1.5, gem2], [1.8, 1.3, gem], [-1.8, 1.3, gem]]) {
      const g0 = rim(a, (CROWN.lo + CROWN.hi) / 2, [CROWN.rLo[0] + 1.6, CROWN.rLo[1] + 1.6]);
      if (side(g0) === 'back') continue;
      M.ball(g0, r * sc, r * sc, r * 0.7 * sc, c, { emit: true, seg: 7, rings: 4, e: 1.8, bias: -6 });
      if (a === 0) { const p = M.pr(g0); gl.fillStyle(c, 0.35); gl.fillCircle(p.x, p.y, 5 * sc); }
    }
  }
  /** A four-sided spike standing up from (x, y, z): base w, height h (faces only). */
  spike(x, y, z, w, h, col) {
    const a = [x - w / 2, y, z - w / 2], b = [x + w / 2, y, z - w / 2], c = [x + w / 2, y, z + w / 2], e = [x - w / 2, y, z + w / 2], tp = [x, y - h, z];
    return [[a, b], [b, c], [c, e], [e, a]].map(([p, q]) => { const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [tp[0] - p[0], tp[1] - p[1], tp[2] - p[2]]; return { p: [p, q, tp], n: nrm([-(u[1] * v[2] - u[2] * v[1]), -(u[2] * v[0] - u[0] * v[2]), -(u[0] * v[1] - u[1] * v[0])]), c: col }; });
  }
  /** The LORD's cape in 3D: a sheet hanging from both shoulders round his back to his ankles, rippling - violet outside, wine-red inside, a neon hem. */
  cape3d(gl, j, t) {
    const K = this.k, M = this.m3, d = K.dir, sc = K.size, ch = j.chest, hip = j.hip, R = 5, Cn = 6, hem = this.world === 'dead' ? P.neonC : P.neonP;
    const ax = ch.x - hip.x, ay = ch.y - hip.y, L = Math.hypot(ax, ay) || 1, nx = -ay / L * d, ny = ax / L * d, bot = Math.max(j.ft1.y, j.ft2.y) - 4;
    const pt = (r, c) => { const u = c / Cn, k = r / R, back = (6 + 8 * Math.sin(Math.PI * u) + k * 14 + Math.sin(t * 0.12 + r * 0.9 + u * 2.2) * 3 * k) * sc; return this.W({ x: ch.x - nx * back + (k * 0) , y: lerp(ch.y + 2, bot, k) - ny * back * 0.2 }, lerp(-LAT.arm - 3, LAT.arm + 3, u) * sc * (1 + k * 0.25)); };
    const G = []; for (let r = 0; r <= R; r++) { G.push([]); for (let c = 0; c <= Cn; c++) G[r].push(pt(r, c)); }
    const cen = this.W(mid(hip, ch, 0.5)), fs = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < Cn; c++) {
      const p = [G[r][c], G[r][c + 1], G[r + 1][c + 1], G[r + 1][c]], u = p[1].map((v, i) => v - p[0][i]), v = p[3].map((q, i) => q - p[0][i]);
      let n = nrm([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); const m = p.reduce((q, w) => [q[0] + w[0] / 4, q[1] + w[1] / 4, q[2] + w[2] / 4], [0, 0, 0]);
      if (dot3(n, [m[0] - cen[0], m[1] - cen[1], m[2] - cen[2]]) < 0) n = n.map((q) => -q);
      fs.push({ p, n, c: C.cape }, { p, n: n.map((q) => -q), c: C.wine });
    }
    const hemPts = G[R]; M.mesh(fs, [G[0][0], ...G.map((row) => row[0]).slice(1), ...hemPts.slice(1), ...G.map((row) => row[Cn]).reverse().slice(1)], { rimK: 0.7, rim: hem });
    for (let c = 0; c < Cn; c++) this.glowLine(gl, hemPts[c], hemPts[c + 1], hem, 7);
  }
  /** A hand of bones in 3D at h (from the elbow e, depth s): a palm, four two-jointed fingers spread in depth and curled round what it holds, a thumb - one part. */
  hand3d(h, e, s, holding, BC, d, ox) {
    const M = this.m3, sc = this.k.size, a0 = Math.atan2(h.y - e.y, h.x - e.x), W = (q, l) => this.W(q, l, ox, d), fs = [], ink = [];
    const seg = (p, q, l1, l2, r) => { const A = W(p, l1), B = W(q, l2); fs.push(...tubeFaces(A, B, r, BC, 3)); ink.push({ l: 1, a: A, b: B, w: r * 2, e: 1.8 }); };
    const palm = W(h, s); fs.push(...ballFaces(palm[0], palm[1], palm[2], 2.6 * sc, 2.6 * sc, 2.2 * sc, BC, { seg: 6, rings: 4 })); ink.push({ c: palm, rx: 2.6 * sc, ry: 2.6 * sc, e: 1.8 });
    for (let i = 0; i < 4; i++) {
      const c = holding ? 1.45 : 0.3 + i * 0.12, l = s + (i - 1.5) * 1.5 * sc, b0 = { x: h.x + Math.cos(a0) * 2.4 * sc, y: h.y + Math.sin(a0) * 2.4 * sc };
      const b1 = { x: b0.x + Math.cos(a0) * 3.8 * sc, y: b0.y + Math.sin(a0) * 3.8 * sc }, b2 = { x: b1.x + Math.cos(a0 + c * d) * 3.2 * sc, y: b1.y + Math.sin(a0 + c * d) * 3.2 * sc };
      seg(b0, b1, l, l, 0.9 * sc); seg(b1, b2, l, l, 0.8 * sc);
    }
    seg(h, { x: h.x + Math.cos(a0 - 0.9 * d) * 4.6 * sc, y: h.y + Math.sin(a0 - 0.9 * d) * 4.6 * sc }, s - 2.6 * sc, s - 3.2 * sc, 0.95 * sc);
    M.add(fs, ink, this.k.form === 'lord' ? { spec: 0.9 } : {});
  }
  /** A foot in 3D: bone (heel, the foot's long bones, three toes spread in depth) on a woven huarache sole (farmer) or in a boot (red luchador, black charro with a silver spur). */
  foot3d(ft, s, f, BC, kseg) {
    const M = this.m3, sc = this.k.size, d = this.k.dir, W = (q, l = s) => this.W(q, l);
    if (f === 'luchador' || f === 'charro') {
      M.ball(W({ x: ft.x + d * 2.5 * sc, y: ft.y - 3.6 * sc }), 9.5 * sc, 4.4 * sc, 5 * sc, f === 'luchador' ? C.boot : C.black, { seg: 10, rings: 5, spec: f === 'charro' ? 0.6 : 0.2 });
      if (f === 'charro') M.ball(W({ x: ft.x - d * 7 * sc, y: ft.y - 3 * sc }), 2.4 * sc, 2.4 * sc, 2.4 * sc, C.silver, { seg: 6, rings: 3, spec: 0.8, e: 2 });
      return;
    }
    const fs = [], ink = [], heel = W({ x: ft.x - d * 3.5 * sc, y: ft.y - 3.2 * sc }), toe = W({ x: ft.x + d * 7 * sc, y: ft.y - 2.4 * sc });
    fs.push(...ballFaces(heel[0], heel[1], heel[2], 2.6 * sc, 2.6 * sc, 2.6 * sc, BC, { seg: kseg, rings: 4 }), ...tubeFaces(heel, toe, 1.9 * sc, BC, 5)); ink.push({ c: heel, rx: 2.6 * sc, ry: 2.6 * sc, e: 2.2 }, { l: 1, a: heel, b: toe, w: 3.8 * sc, e: 2.2 });
    for (let i = 0; i < 3; i++) { const tp = W({ x: ft.x + d * 9.6 * sc, y: ft.y - 1.6 * sc }, s + (i - 1) * 1.8 * sc); fs.push(...ballFaces(tp[0], tp[1], tp[2], 1.3 * sc, 1.3 * sc, 1.3 * sc, BC, { seg: 5, rings: 3 })); ink.push({ c: tp, rx: 1.3 * sc, ry: 1.3 * sc, e: 1.6 }); }
    M.add(fs, ink, f === 'lord' ? { spec: 0.9 } : {});
    if (f === 'farmer') M.ball(W({ x: ft.x + d * 2.5 * sc, y: ft.y - 0.6 }), 10 * sc, 1.2 * sc, 4.6 * sc, C.rope, { seg: 10, rings: 3, e: 2, bias: 0.6 });
    if (f === 'lord') M.ball(W({ x: ft.x - d * 1 * sc, y: ft.y - 4.2 * sc }), 3 * sc, 1.4 * sc, 3 * sc, P.gold, { seg: 8, rings: 3, spec: 0.9, e: 1.8 });
  }
  /** Clothes on a leg in 3D: the farmer's rolled-up trousers (his shins bare), the luchador's tights and boots, the charro's trousers, the LORD's greave. */
  legCloth3d(hip, kn, ft, s, f) {
    const M = this.m3, sc = this.k.size, W = (q, l = s) => this.W(q, l);
    if (f === 'farmer') { M.tube(W(hip, s * 0.8), W(mid(hip, kn, 0.72)), 4.8 * sc, P.manta, { n: 8 }); M.ball(W(mid(hip, kn, 0.74)), 5.6 * sc, 2.6 * sc, 5.6 * sc, C.inner, { seg: 8, rings: 4, e: 2.2 }); }
    if (f === 'luchador') { M.tube(W(hip, s * 0.8), W(mid(hip, kn, 0.95)), 4.9 * sc, C.tights, { n: 8 }); M.tube(W(mid(kn, ft, 0.45)), W(mid(kn, ft, 0.92)), 4.3 * sc, C.boot, { n: 8 }); }
    if (f === 'charro') { M.tube(W(hip, s * 0.8), W(kn), 4.8 * sc, C.black, { n: 8 }); M.tube(W(kn), W(mid(kn, ft, 0.6)), 4.2 * sc, C.black, { n: 8 }); if (s < 0) for (let q = 0.2; q < 1; q += 0.25) M.ball(W(mid(hip, kn, q), s - 4.6 * sc), 1.3 * sc, 1.3 * sc, 1.3 * sc, C.silver, { seg: 5, rings: 3, e: 1.4, spec: 0.8 }); }
    if (f === 'lord') { M.tube(W(mid(kn, ft, 0.3)), W(mid(kn, ft, 0.8)), 3.5 * sc, C.greave, { n: 7, spec: 0.5 }); M.ball(W(kn), 4.2 * sc, 4.2 * sc, 4.2 * sc, P.gold, { seg: 8, rings: 4, spec: 0.9 }); }
  }
  /** Clothes on an upper arm in 3D: the farmer's short sleeve, the charro's jacket sleeve. */
  armCloth3d(sh, el, s, f) {
    const M = this.m3, sc = this.k.size;
    if (f === 'farmer') M.tube(this.W(sh, s), this.W(mid(sh, el, 0.5), s), 4.6 * sc, P.manta, { n: 8 });
    if (f === 'charro') M.tube(this.W(sh, s), this.W(mid(sh, el, 0.9), s), 4.6 * sc, C.black, { n: 8, spec: 0.3 });
  }
  /** What a hand holds, in 3D: the machete, the hoe, the sickle, a corn cob, a spirit dagger (its blade is flame - glowing, with fire on gl). */
  tool3d(gl, wp, h, tip, sv, s, back, t) {
    if (!wp) return;
    const M = this.m3, sc = this.k.size, W = (q, l = s) => this.W(q, l), nx = -sv.y, ny = sv.x, at = (p, k1, k2 = 0) => ({ x: p.x + sv.x * k1 + nx * k2, y: p.y + sv.y * k1 + ny * k2 });
    if (wp === 'machete') {
      const b0 = at(h, 10 * sc); M.tube(W(h), W(b0), 2.1 * sc, C.leather, { n: 6 });
      M.flat([W(at(b0, 0, 3)), W(at(tip, 0, 5)), W(at(tip, 0, -1)), W(at(b0, 0, -3))], C.metal, { spec: 1, rimK: 0.6 });
    } else if (wp === 'hoe') {
      M.tube(W(at(h, -18 * sc)), W(tip), 1.8 * sc, C.wood, { n: 6 });
      M.flat([W(at(tip, 0, -2)), W(at(tip, 0, 18 * sc)), W(at(tip, 8, 16 * sc)), W(at(tip, 6))], 0x8a8a98, { spec: 0.8 });
    } else if (wp === 'sickle') {
      M.tube(W(h), W(at(h, 10)), 1.8 * sc, C.leather, { n: 6 });
      const c0 = at(tip, 0, 8), a0 = Math.atan2(sv.y, sv.x), pts = []; for (let i = 0; i <= 6; i++) { const a = a0 - 2.6 + i / 6 * 3; pts.push(W({ x: c0.x + Math.cos(a) * 12 * sc, y: c0.y + Math.sin(a) * 12 * sc })); }
      M.chain(pts, 1.4 * sc, C.metal, { n: 4, spec: 1 });
    } else if (wp === 'cob') {
      M.ball(W(tip), 4.6 * sc, 9.5 * sc, 4.6 * sc, P.yellow, { seg: 8, rings: 6, paint: (u) => (Math.floor((u[1] + 1) * 6) % 2 ? P.yellow : 0xe8a820) });
      M.flat([W(h), W(at(h, 0, -8)), W({ x: tip.x - 5, y: tip.y + 6 })], 0x6aba4a, { e: 1.6 });
    } else if (wp === 'dagger') {
      const col = back ? P.neonC : P.neonP, g0 = at(h, 6);
      M.tube(W(at(h, -6)), W(g0), 1.9 * sc, P.bone, { n: 6 }); M.tube(W(g0, s - 6 * sc), W(g0, s + 6 * sc), 1.4 * sc, P.gold, { n: 5, spec: 0.9 });
      M.flat([W(at(g0, 0, -3)), W(tip), W(at(g0, 0, 3))], col, { emit: true, e: 2 });
      const a = M.pr(W(g0)), b = M.pr(W(tip)); gl.lineStyle(10, col, 0.3); gl.lineBetween(a.x, a.y, b.x, b.y); gl.lineStyle(0);
      for (let i = 0; i < 3; i++) { const q = mid(a, b, 0.3 + i * 0.3); this.flame(gl, q.x, q.y, 3 * sc, 10 * sc, t + i * 5, col); }
    } else if (wp === 'cup') {                                                                  // (UN CAFECITO: a clay jarrito of hot chocolate, a white band, a loop handle)
      const top = at(h, 9 * sc), mid2 = at(h, 4 * sc);
      M.tube(W(at(h, -2 * sc)), W(top), 3.6 * sc, 0xa8542a, { n: 8, spec: 0.3 });
      M.tube(W(at(mid2, -0.8 * sc)), W(at(mid2, 0.8 * sc)), 3.75 * sc, 0xf4ecd8, { n: 8 });
      M.ball(W(top), 3.1 * sc, 1.1 * sc, 3.1 * sc, 0x4a2410, { seg: 8, rings: 3, noInk: true, spec: 0.6 });
      M.chain([W(at(h, 1 * sc, 3.6 * sc)), W(at(h, 2 * sc, 6.2 * sc)), W(at(h, 6 * sc, 6.2 * sc)), W(at(h, 7 * sc, 3.6 * sc))], 1 * sc, 0xa8542a, { n: 4 });
    }
  }
  /** One loose bone in 3D (SE DESARMA's pile, a burst): his skull, ribs, pelvis, a long or a short bone - at x,y turned by rot. */
  bonePiece3d(gl, x, y, rot, kind, t) {
    const M = this.m3, sc = this.k.size, f = this.k.form, BC = f === 'lord' ? OBS3 : P.bone, d = this.k.dir; M.org = [x, y];
    if (kind === 'skull') { this.skull3d(gl, { x, y: y - 8 }, rot, d, sc * 0.9, f, 0.3, x, 0.7, t); return; }
    const c = Math.cos(rot), s = Math.sin(rot), R = (dx, dy, l = 0) => this.W({ x: x + dx * c - dy * s, y: y + dx * s + dy * c }, l, x, d);
    if (kind === 'ribs') { for (let i = 0; i < 4; i++) M.chain([R(-1, -10 + i * 5, -9), R(4, -12 + i * 5, -4), R(6, -12 + i * 5, 3), R(3, -10 + i * 5, 9)], 1.5 * sc, BC, { n: 4, e: 2.2 }); M.tube(R(-2, -12), R(-2, 8), 2 * sc, BC, { n: 5 }); return; }
    if (kind === 'pelvis') { for (const l of [-6, 6]) M.ball(R(0, 0, l), 7 * sc, 6 * sc, 3 * sc, BC, { seg: 8, rings: 4 }); return; }
    const L = kind === 'long' ? 15 : 8; M.tube(R(-L, 0), R(L, 0), 2.2 * sc, BC, { n: 6 }); for (const e of [-L, L]) for (const l of [-2, 2]) M.ball(R(e, 0, l), 2.6 * sc, 2.6 * sc, 2.6 * sc, BC, { seg: 6, rings: 3, e: 2.2 });
  }
  /** A flying forearm in 3D (BRAZOS VOLADORES): its two bones and a grasping hand at (x, y), flying along (vx, vy). */
  arm3d(gl, arm) {
    const M = this.m3, sc = this.k.size, f = this.k.form, BC = f === 'lord' ? OBS3 : P.bone, d = this.k.dir, L = Math.hypot(arm.vx, arm.vy) || 1, ux = arm.vx / L || d, uy = arm.vy / L;
    const e = { x: arm.x - ux * 22 * sc, y: arm.y - uy * 22 * sc }; M.org = [arm.x, arm.y];
    for (const l of [-1.7, 1.7]) M.tube(this.W(e, l * sc, arm.x, d), this.W(arm, l * 0.8 * sc, arm.x, d), 1.4 * sc, BC, { n: 5, e: 2.4 });
    this.hand3d(arm, e, 0, !!arm.prey, BC, d, arm.x);
    for (let i = 1; i < 5; i++) { gl.fillStyle(f === 'lord' ? P.neonP : P.mari, 0.3 - i * 0.05); gl.fillCircle(e.x - ux * i * 8, e.y - uy * i * 8, 6 - i); }
  }
}
