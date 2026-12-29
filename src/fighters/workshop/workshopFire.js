// FLAME drawing kit for fighters made in Mason's character creator ("Marvin's workshop") with its FLAME animation pack:
// licking tongues of fire, jets, burning fists and feet, stars, rings - the workshop's own shapes (flame.js / kit-bat.js
// PX), redrawn on a Phaser Graphics. Polygons go through fillPoints (one draw each, not one per pixel row) so a screen
// full of fire stays cheap. Used by fighterWorkshop.js.

// the fire's four colours, deep to white-hot, and the ember black of its outlines
export const RR = 0xc92a12, OO = 0xff7a1f, YY = 0xffc832, VV = 0xfff6cf, EM = 0x3a0f12;
const LAYERS = [[1, RR], [0.76, OO], [0.5, YY], [0.24, VV]];

/** Shape tools on a Phaser Graphics. `a` is the alpha every fill uses (set it, draw, set it back to 1). */
export const PX = {
  a: 1,
  /** A filled polygon from [x, y] pairs. */
  poly(g, pts, c) { if (pts.length < 3) return; g.fillStyle(c, this.a); g.fillPoints(pts.map((p) => ({ x: p[0], y: p[1] })), true); },
  /** A star of n points, radius r, turned by rot; `inner` is how deep the notches go, `wob` roughens the tips. */
  star(g, x, y, r, n, rot, c, inner = 0.45, wob = 0) {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = rot + i / n * Math.PI, q = i % 2 ? r * inner : r * (1 - wob * ((i * 7) % 5) / 5); p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); }
    this.poly(g, p, c);
  },
  /** A filled disc (sq < 1 squashes it). */
  disc(g, x, y, r, c, sq = 1) { if (r <= 0) return; g.fillStyle(c, this.a); if (sq === 1) g.fillCircle(x, y, r); else g.fillEllipse(x, y, r * 2, r * 2 * sq); },
  /** n square dots of size w round a circle of radius r. */
  ring(g, x, y, r, n, c, w, turn = 0, sq = 1) {
    g.fillStyle(c, this.a);
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + turn; g.fillRect(Math.round(x + Math.cos(a) * r - w / 2), Math.round(y + Math.sin(a) * r * sq - w / 2), w, w); }
  },
  /** Speed lines bursting out from r0 to about r1. */
  lines(g, x, y, r0, r1, n, c, turn = 0, w = 2) {
    g.lineStyle(w, c, this.a);
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + turn + Math.sin(i * 5.3) * 0.12, e = r1 * (0.7 + 0.3 * Math.abs(Math.sin(i * 3.1)));
      g.lineBetween(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * e, y + Math.sin(a) * e);
    }
  },
  /** A plain rectangle. */
  rect(g, x, y, w, h, c) { g.fillStyle(c, this.a); g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); },
};

/** The workshop's fire shapes (flame.js `Fire`). T is a ticking clock that makes them lick and sway. */
export const Fire = {
  /** One licking tongue of fire: base at x,y, w wide, h tall, leaning dx, four colours deep. */
  tongue(g, x, y, w, h, dx, seed, T) {
    const a = Math.sin(T * 0.31 + seed) * w * 0.5, b = Math.sin(T * 0.47 + seed * 2.3) * w * 0.45, hh = h * (0.82 + 0.24 * Math.sin(T * 0.39 + seed * 1.7));
    for (const [m, c] of LAYERS) {
      const W = w * m, H = hh * m;
      PX.poly(g, [[x - W, y - H * 0.12], [x - W * 0.5, y + W * 0.5], [x + W * 0.5, y + W * 0.5], [x + W, y - H * 0.12], [x + W * 0.62 + dx * 0.45 + a * m, y - H * 0.5],
        [x + dx * m + b * m, y - H], [x - W * 0.2 + dx * 0.5, y - H * 0.56], [x - W * 0.8 + dx * 0.3 + a * m, y - H * 0.72]], c);
    }
  },
  /** A jet of fire from (x0, y0) to (x1, y1), w wide at its head - burning limbs and comet tails. */
  jet(g, x0, y0, x1, y1, w, seed, T) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L;
    for (const [m0, c] of [[1, RR], [0.76, OO], [0.5, YY], [0.26, VV]]) {
      const p = [], q = [];
      for (let i = 0; i <= 6; i++) {
        const u = i / 6, k = w * m0 * (0.25 + 0.75 * u) * (0.85 + 0.25 * Math.sin(T * 0.6 + i * 1.9 + seed)), s = Math.sin(T * 0.45 + i * 1.2 + seed) * (1 - u) * w * 0.5;
        const X = x0 + (x1 - x0) * (1 - (1 - u) * m0) + -uy * s, Y = y0 + (y1 - y0) * (1 - (1 - u) * m0) + ux * s;
        p.push([X - uy * k, Y + ux * k]); q.unshift([X + uy * k, Y - ux * k]);
      }
      PX.poly(g, [...p, ...q], c);
    }
  },
  /** A burning fist, radius r, pointing at angle a. */
  fist(g, x, y, r, a) {
    const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + (c * u - s * v) * r, y + (s * u + c * v) * r];
    PX.poly(g, [P(-0.95, -0.8), P(0.5, -1.05), P(1.12, -0.75), P(1.12, 0.75), P(0.5, 1.05), P(-0.95, 0.8)], EM);
    PX.poly(g, [P(-0.8, -0.65), P(0.45, -0.88), P(0.95, -0.62), P(0.95, 0.62), P(0.45, 0.88), P(-0.8, 0.65)], OO);
    PX.poly(g, [P(-0.5, -0.5), P(0.4, -0.7), P(0.8, -0.5), P(0.8, 0.1), P(-0.5, 0.1)], YY);
    for (let i = 0; i < 4; i++) { const q = P(0.72, -0.6 + i * 0.4); PX.disc(g, q[0], q[1], Math.max(1, r * 0.16), VV); }
    g.lineStyle(1, RR, PX.a);
    for (let i = 0; i < 3; i++) { const p = P(0.98, -0.4 + i * 0.4), q = P(0.4, -0.4 + i * 0.4); g.lineBetween(q[0], q[1], p[0], p[1]); }
  },
  /** A burning foot, radius r, pointing at angle a. */
  foot(g, x, y, r, a) {
    const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + (c * u - s * v) * r, y + (s * u + c * v) * r];
    PX.poly(g, [P(-1, -0.75), P(0.55, -0.95), P(1.15, -1.5), P(1.35, -0.2), P(1, 0.95), P(-1, 0.75)], EM);
    PX.poly(g, [P(-0.85, -0.6), P(0.6, -0.78), P(1.08, -1.25), P(1.18, -0.2), P(0.88, 0.78), P(-0.85, 0.6)], OO);
    PX.poly(g, [P(-0.4, -0.35), P(0.6, -0.5), P(0.95, -0.85), P(0.98, 0), P(0.5, 0.35), P(-0.4, 0.3)], YY);
    const q = P(0.6, -0.1); PX.disc(g, q[0], q[1], r * 0.32, VV);
  },
};

/** n embers flying off (x, y) into the match's particles, speed sp. */
export function embers(M, x, y, n = 1, sp = 1) {
  const R = Math.random, C = [VV, YY, OO, OO, RR];
  for (let i = 0; i < n; i++) M.particles.push({ x: x + (R() - 0.5) * 6, y: y + (R() - 0.5) * 6, vx: (R() * 2 - 1) * sp, vy: (R() * 2 - 1) * sp - 1, life: 10 + R() * 16, color: C[Math.floor(R() * 5)], grav: -0.03, size: R() < 0.33 ? 2 : 3 });
}
