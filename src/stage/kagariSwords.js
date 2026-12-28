// SANJUU-TOU - THIRTY SWORDS (ROKUJIN's move `swords`; methods copied onto KagariBossStage like the other KAGARI mixins).
// He rises and spreads all six arms; thirty katanas tear out of the air in a huge fan behind him, one after another, each
// out of a splash of ink with a red flash; they all swing round to point at you as a reticle closes on you; then he
// FLINGS them - one after another, faster and faster, each a red streak that leaves afterimages, his arms whipping in
// turn - every one that misses sticks quivering in the roof - and the last six he holds back, then fires all at once:
// ZAN!! They converge on you from six angles. The stuck swords shatter a moment later.
import { sfx } from '../audio/sfx.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const INK = 0x07060c;
// the swords: how many, the rise, frames between each one appearing, how long each takes to form, the aim, frames between
// throws (by tier), the pause before the last six, the speed, how long a stuck one stays, its size; how far the fan reaches
const SW = { n: 30, last: 6, rise: 24, every: 2, form: 12, aim: 34, gap: [4, 3, 3], hold: 18, speed: 12.5, stick: 46, len: 54,
  fan: { a0: -3.1, a1: -0.04, rows: [96, 134, 172], squash: 0.5 }, spread: 14, lead: 8 };
// a thrown sword's hit, and the last six's
const SWHIT = { one: [3, [30, 2.6, 0.3]], last: [6, [45, 5.4, 0.8]], r: 11 };

/** THIRTY SWORDS: summon, aim, throw, and draw. */
export class KagariSwords {
  start_swords(match, a) { this.countUp('swords'); a.n = 0; a.fired = 0; this.shuFx().swords = []; this.word('SANJUU-TOU!', '#ff3a3a'); if (this.watched) this.say('THIRTY BLADES. ...ALL OF THEM FOR YOU.', 'KAGARI', 70); sfx('limitready', 0.7, 0.45); }
  /** THIRTY SWORDS, frame by frame: rise, the fan of swords tearing into being, the lock-on, the barrage and the final six. */
  atk_swords(match, a, out) {
    const K = this.k, S = this.shuFx(), t = a.t, tier = Math.min(2, (this.boss.cfg && this.boss.cfg.tier) || 0), r = this.sp(SW.rise);
    const sumEnd = r + SW.n * SW.every + SW.form, aimEnd = sumEnd + this.sp(SW.aim), gap = SW.gap[tier];
    const tg = this.nearest(match, K.x), tx = tg ? tg.x : 0, ty = tg ? tg.y - 24 : -24;
    if (t <= sumEnd + 4) { K.y = lerp(K.y, -24, 0.08); this.shuraStance('raise', 0.12); }
    if (t > r && t <= r + SW.n * SW.every && (t - r) % SW.every === 0 && a.n < SW.n) {   // one more sword tears out of the air
      const i = a.n++, row = i % 3, k = Math.floor(i / 3) / (SW.n / 3 - 1), q = lerp(SW.fan.a0, SW.fan.a1, row === 1 ? k : k * 0.96 + 0.02);
      S.swords.push({ i, row, q, st: 'form', t: 0, x: 0, y: 0, a: q, id: this.sid('sw'), last: i >= SW.n - SW.last, trail: [] });
      sfx('shing', 0.35, 0.8 + (i % 6) * 0.08); if (i % 5 === 0) match.shake(2, 3);
    }
    if (t > sumEnd && t <= aimEnd) {                                                   // the lock-on
      a.ret = { x: tx, y: ty, k: (t - sumEnd) / (aimEnd - sumEnd) }; this.shuraStance('guard', 0.1);
      if ((t - sumEnd) % 8 === 0) sfx('buzz', 0.3, 0.6 + a.ret.k);
    }
    if (t > aimEnd) {
      a.ret = { x: tx, y: ty, k: 1 };
      const f = t - aimEnd, single = SW.n - SW.last;
      if (a.fired < single && f % gap === 0) {                                          // throw the next one
        const s = S.swords.find((w) => w.st === 'hold' && !w.last); if (s) this.throwSword(match, s, tg, 1);
        a.fired++; this.shuraStance(a.fired % 2 ? 'thrust' : 'cross', 0.6);
        if (a.fired % 4 === 0) this.word(['SHIN!', 'ZAN!', 'SHAN!'][(a.fired / 4) % 3], '#ffffff');
      }
      const finale = single * gap + this.sp(SW.hold);
      if (f > single * gap && f < finale) { this.shuraStance('raise', 0.25); a.ret.big = true; }
      if (f === finale) {                                                               // the last six - all at once
        S.swords.filter((w) => w.st === 'hold').forEach((s) => this.throwSword(match, s, tg, 1.25));
        this.shuraStance('cross', 1); this.word('ZAN!!', '#ff3a3a'); sfx('slash', 1, 0.45); sfx('bighit', 0.7, 0.5); match.shake(10, 12); this.flashW = 4; this.speedLines = 14;
      }
      if (f > finale) { a.ret = null; K.y = lerp(K.y, 0, 0.12); this.shuraStance('wheel', 0.06); }
      if (f > finale + 50 && !S.swords.some((w) => w.st === 'fly')) { K.y = 0; return true; }
    }
    return false;
  }
  /** Flings one sword at the target (aimed where they're going, a little off), its arm whipping; `k` = speed multiplier. */
  throwSword(match, s, tg, k) {
    const tx = (tg ? tg.x + (tg.vx || 0) * SW.lead : 0) + (Math.random() * 2 - 1) * SW.spread * (s.last ? 0.3 : 1), ty = (tg ? tg.y - 24 : -24) + (Math.random() * 2 - 1) * SW.spread * 0.6;
    const ang = Math.atan2(ty - s.y, tx - s.x), v = SW.speed * k;
    Object.assign(s, { st: 'fly', t: 0, a: ang, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v });
    sfx('whoosh', 0.5, 1.1 + Math.random() * 0.4); sfx('shing', 0.25, 1.4);
    this.arcs.push({ x: s.x, y: s.y, r: 22, a0: ang - 1.2, a1: ang + 1.2, col: 0xff3a3a, life: 8 });
  }
  /** Moves the swords: forming ones grow in place, held ones ride the fan behind him and turn to aim, thrown ones fly (and hit), then stick in the roof and shatter. */
  stepSwords(match, out) {
    const S = this.shu; if (!S || !S.swords || !S.swords.length) return;
    const a = this.boss.atk && this.boss.atk.name === 'swords' ? this.boss.atk : null, j = this.joints(), sc = this.k.size, ret = a && a.ret;
    for (const s of S.swords) {
      s.t++;
      if (s.st === 'form' || s.st === 'hold') {
        const R = SW.fan.rows[s.row] * sc * 0.85, wob = Math.sin(this.t * 0.07 + s.i) * 3;
        s.x = j.chest.x + Math.cos(s.q) * R; s.y = j.chest.y + 10 + Math.sin(s.q) * R * SW.fan.squash + wob;
        const want = ret ? Math.atan2(ret.y - s.y, ret.x - s.x) : s.q;
        let d = want - s.a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; s.a += d * (ret ? 0.12 + s.row * 0.03 : 0.2);
        if (s.st === 'form' && s.t >= SW.form) s.st = 'hold';
        if (s.st === 'form' && s.t === 1) for (let i = 0; i < 6; i++) match.particles.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, life: 16, color: i % 2 ? INK : 0xff3a3a, size: 3, drag: 0.9 });
      } else if (s.st === 'fly') {
        s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > 7) s.trail.shift();
        s.x += s.vx; s.y += s.vy;
        const tipX = s.x + Math.cos(s.a) * SW.len * 0.5, tipY = s.y + Math.sin(s.a) * SW.len * 0.5, H = s.last ? SWHIT.last : SWHIT.one;
        out.push(this.bhit(s.id, tipX - SWHIT.r, tipY - SWHIT.r, tipX + SWHIT.r, tipY + SWHIT.r, ...H, { dirX: Math.sign(s.vx) || 1 }));
        if (tipY >= -1 && Math.abs(tipX) < 300) {                                         // it sticks in the roof
          s.st = 'stuck'; s.t = 0; s.y += 7 - tipY;                                   // buried a little: the roof hides its tip
          sfx('clang', 0.35, 1.2 + Math.random() * 0.4); match.shake(s.last ? 6 : 2, 3);
          for (let i = 0; i < 5; i++) match.particles.push({ x: tipX, y: -2, vx: (Math.random() - 0.5) * 4, vy: -1 - Math.random() * 3, life: 18, color: i % 2 ? 0xffa060 : 0x3a3444, size: 2, grav: 0.25 });
        } else if (Math.abs(s.x) > 640 || s.y > 340 || s.y < -460) s.st = 'gone';
      } else if (s.st === 'stuck') {
        if (s.t === SW.stick) {                                                           // and shatters
          s.st = 'gone'; sfx('glass', 0.3, 1.3 + Math.random() * 0.4);
          for (let i = 0; i < 8; i++) match.particles.push({ x: s.x, y: s.y, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, life: 24, color: i % 3 ? 0x3a3444 : 0xff3a3a, size: 2, grav: 0.3 });
        }
      }
    }
    S.swords = S.swords.filter((s) => s.st !== 'gone');
  }
  /** Draws the swords and the lock-on reticle: forming ones out of a slit of red light, held ones glowing, flying ones as red streaks with afterimages, stuck ones quivering. */
  drawSwords(g, t) {
    const S = this.shu; if (!S || !S.swords) return;
    const a = this.boss.atk && this.boss.atk.name === 'swords' ? this.boss.atk : null;
    for (const s of S.swords) {
      if (s.st === 'fly') {
        for (let i = 0; i < s.trail.length; i++) { const p = s.trail[i], k = (i + 1) / s.trail.length; this.drawOneSword(g, p.x, p.y, s.a, 0.25 * k, k, true); }
        const tx = s.x - Math.cos(s.a) * 90, ty = s.y - Math.sin(s.a) * 90;
        g.lineStyle(7, 0xff3a3a, 0.25); g.lineBetween(tx, ty, s.x, s.y); g.lineStyle(2, 0xffffff, 0.8); g.lineBetween(lerp(tx, s.x, 0.4), lerp(ty, s.y, 0.4), s.x, s.y); g.lineStyle(0);
        this.drawOneSword(g, s.x, s.y, s.a, 1, 1.1, false, false, s.i);
      } else if (s.st === 'stuck') {
        const q = Math.sin(s.t * 1.3) * Math.max(0, 1 - s.t / 18) * 0.12;
        this.drawOneSword(g, s.x, s.y, s.a + q, 1, 1, false, true, s.i);
      } else {
        const k = Math.min(1, s.t / SW.form);
        if (k < 1) { g.fillStyle(0xff3a3a, 0.6 * (1 - k)); g.fillEllipse(s.x, s.y, 50 * (1 - k) + 6, 6); g.fillStyle(0xffffff, 0.8 * (1 - k)); g.fillRect(s.x - 20 * (1 - k), s.y - 1, 40 * (1 - k), 2); }
        this.drawOneSword(g, s.x, s.y, s.a, k, 0.4 + 0.6 * k, false, false, s.i);
        if (a && a.ret && s.st === 'hold') { g.fillStyle(0xff3a3a, 0.15 + 0.15 * Math.sin(t * 0.3 + s.i)); g.fillCircle(s.x + Math.cos(s.a) * SW.len * 0.5, s.y + Math.sin(s.a) * SW.len * 0.5, 4); }
      }
    }
    const R = a && a.ret;
    if (R) {                                                                              // the reticle closing on you
      const r = 40 - 26 * Math.min(1, R.k) + (R.big ? Math.sin(t * 0.8) * 3 : 0), sp = t * 0.06, col = R.big ? 0xffffff : 0xff3a3a;
      g.lineStyle(2, col, 0.8); g.strokeCircle(R.x, R.y, r); g.lineStyle(1, col, 0.5); g.strokeCircle(R.x, R.y, r + 8);
      for (let i = 0; i < 6; i++) { const q = sp + i / 6 * Math.PI * 2; g.lineStyle(2, col, 0.9); g.lineBetween(R.x + Math.cos(q) * (r + 4), R.y + Math.sin(q) * (r + 4), R.x + Math.cos(q) * (r + 14), R.y + Math.sin(q) * (r + 14)); }
      g.lineStyle(0); g.fillStyle(col, 0.8); g.fillCircle(R.x, R.y, 2);
    }
  }
  /** One katana at (x,y) pointing along `ang` (its middle at x,y): black blade, red-hot edge, gold guard, wrapped grip. `ghost` = a faint afterimage; `buried` = only the part above the roof; `vi` = which of his six demon blades it copies. */
  drawOneSword(g, x, y, ang, alpha, k, ghost, buried, vi = 0) {
    const L = SW.len * k, c = Math.cos(ang), s = Math.sin(ang);
    const hilt = { x: x - c * L * 0.5, y: y - s * L * 0.5 }; let tip = { x: x + c * L * 0.5, y: y + s * L * 0.5 };
    if (buried && tip.y > 0 && Math.abs(s) > 0.05) { const u = (0 - hilt.y) / (tip.y - hilt.y); tip = { x: lerp(hilt.x, tip.x, clamp(u, 0, 1)), y: Math.min(0, tip.y) }; }
    if (ghost) { g.lineStyle(4 * k, 0xff3a3a, alpha); g.lineBetween(hilt.x, hilt.y, tip.x, tip.y); g.lineStyle(0); return; }
    if (buried) { this.drawOneSwordBuried(g, hilt, tip, c, s, k, alpha); return; }
    this.drawDemonBlade(g, hilt, { x: c, y: s }, L * 0.9, k, alpha, this.t, vi, false, true);
  }
  /** A thrown sword stuck in the roof: only the part above it, a black blade with its red edge, the eye guard still glowing. */
  drawOneSwordBuried(g, hilt, tip, c, s, k, alpha) {
    const nx = -s, ny = c, w = 3.6 * k;
    g.lineStyle(10 * k, 0xff3a3a, 0.2 * alpha); g.lineBetween(hilt.x, hilt.y, tip.x, tip.y); g.lineStyle(0);
    g.fillStyle(0x161018, alpha); g.fillTriangle(hilt.x + nx * w, hilt.y + ny * w, hilt.x - nx * w * 0.5, hilt.y - ny * w * 0.5, tip.x, tip.y);
    g.lineStyle(2.2, 0xff3a3a, alpha); g.lineBetween(hilt.x + nx * w, hilt.y + ny * w, tip.x, tip.y); g.lineStyle(0);
    g.fillStyle(0x07060c, alpha); g.fillCircle(hilt.x, hilt.y, 5 * k); g.fillStyle(0xd4a43a, alpha); g.fillCircle(hilt.x, hilt.y, 3.5 * k); g.fillStyle(0xff2a2a, alpha); g.fillCircle(hilt.x, hilt.y, 1.8 * k);
  }
}
