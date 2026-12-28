// Lacy's DE LOS MUERTOS win cutscene (spread into SKIN_CUTS in winSkins.js; MuertosShots mixed into WinScene, a clash
// throws), ¡NOS VEMOS! - a celebration of remembering, all drawn in code; music = DON ELMUENO's mariachi theme:
//   [0]   LA OFRENDA  night in the cemetery: a three-step ofrenda covered in marigolds, sugar skulls and candles under
//                     papel picado, the beaten's portraits in frames on its top step; she lights the candles one by one
//   [180] EL DESFILE  the street parade: strings of papel picado, giant skeleton puppets bobbing over the crowd, petals
//                     falling - the beaten dance along behind her painted as calaveras
//   [360] EL PUENTE   the marigold bridge to the land of the dead under the stars; she stands on it as the beaten drift
//                     up off it as glowing spirits
//   [520] LA CATRINA  her portrait: a giant marigold sun blazing behind her, a frame of papel picado, fireworks bursting
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';

const W = VIEW_W, H = VIEW_H;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const clamp = (v) => Math.max(0, Math.min(1, v));
// her colours: night, marigold, gold, magenta, teal, violet, bone, ink, wax, flame
const MU = { night: [0x07040f, 0x120a24, 0x1e1036, 0x2c1646], mari: 0xff9a1a, gold: 0xffc23a, pink: 0xff3ab8, teal: 0x16d0c0, violet: 0x9a4aff,
  bone: 0xfff4e8, ink: 0x140a18, wax: 0xfff0d0, flame: 0xffc060, picado: [0xff3ab8, 0x16d0c0, 0xffc23a, 0x9a4aff, 0xff9a1a] };

export const MUERTOS_CUTS = {
  'hero-knight:DE LOS MUERTOS': { fn: 'mu', len: 720, card: 600, name: 'LACY', sub: 'DE LOS MUERTOS', line: '¡NOS VEMOS EL AÑO QUE VIENE!', music: 'bgm_boss_elmueno',
    color: '#ffc23a', stroke: '#5a0a3a', shots: [[0, 'ofrenda'], [180, 'parade'], [360, 'bridge'], [520, 'catrina']] },
};

/** DE LOS MUERTOS' shots (WinScene methods shot_mu_<name>(t, k, s)) and the pieces they're drawn from. */
export class MuertosShots {
  // ---------------------------------------------------------------- pieces
  /** A night sky in hard bands down to `hz`, with stars. */
  muNight(g, t, hz = H) {
    MU.night.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, Math.floor(i * hz / 4), W, Math.ceil(hz / 4) + 1); });
    for (let i = 0; i < 40; i++) { const sp = this.spots[i]; g.fillStyle(0xffffff, 0.3 + 0.5 * ((t + i * 13) % 70 < 45)); g.fillRect(sp[0] * W, sp[1] * hz * 0.8, 1 + (i % 7 === 0), 1); }
  }
  /** A marigold at (x, y), radius r. */
  muFlower(g, x, y, r, col = MU.mari, rot = 0, a = 1) {
    for (let i = 0; i < 8; i++) { const q = rot + i / 8 * Math.PI * 2; g.fillStyle(i % 2 ? MU.gold : col, a); g.fillCircle(x + Math.cos(q) * r * 0.7, y + Math.sin(q) * r * 0.7, r * 0.55); }
    g.fillStyle(0x8a3a08, a); g.fillCircle(x, y, r * 0.35);
  }
  /** A string of papel picado from x0 to x1 at y, `n` flags, swinging with t. */
  muPicado(g, x0, x1, y, n, t, sc = 1) {
    g.lineStyle(1, 0xd8c8b0, 0.8); g.lineBetween(x0, y, x1, y); g.lineStyle(0);
    for (let i = 0; i < n; i++) {
      const fx = x0 + (i + 0.5) * (x1 - x0) / n, sag = Math.sin((i + 0.5) / n * Math.PI) * 10 * sc, sw = Math.sin(t * 0.1 + i) * 2 * sc, w = 9 * sc, h = 18 * sc;
      g.fillStyle(MU.picado[i % 5], 1); g.fillRect(fx - w + sw, y + sag, w * 2, h * 0.6); g.fillTriangle(fx - w + sw, y + sag + h * 0.6, fx + w + sw, y + sag + h * 0.6, fx + sw, y + sag + h);
      g.fillStyle(MU.ink, 0.55); g.fillRect(fx - 2 * sc + sw, y + sag + 3 * sc, 4 * sc, 4 * sc); g.fillRect(fx - 6 * sc + sw, y + sag + 6 * sc, 2 * sc, 2 * sc); g.fillRect(fx + 4 * sc + sw, y + sag + 6 * sc, 2 * sc, 2 * sc);
    }
  }
  /** A candle at (x, y) (its foot), `lit` 0..1. */
  muCandle(g, fx, x, y, h, lit, t) {
    g.fillStyle(MU.ink, 1); g.fillRect(x - 3, y - h - 1, 6, h + 1); g.fillStyle(MU.wax, 1); g.fillRect(x - 2, y - h, 4, h);
    if (lit <= 0) return;
    const f = Math.sin(t * 0.5 + x) * 1.5;
    this.glow(fx, x, y - h - 5, 16, MU.mari, 0.35 * lit);
    fx.fillStyle(MU.flame, lit); fx.fillTriangle(x - 2.5, y - h, x + 2.5, y - h, x + f * 0.5, y - h - 9 - f); fx.fillStyle(0xffffff, lit); fx.fillRect(x - 0.5, y - h - 4, 1, 3);
  }
  /** A sugar skull at (x, y), radius r. */
  muSkull(g, x, y, r, a = 1) {
    g.fillStyle(MU.ink, a); g.fillCircle(x, y, r + 1.5); g.fillRect(x - r * 0.55 - 1.5, y + r * 0.3, r * 1.1 + 3, r * 0.7 + 1.5);
    g.fillStyle(MU.bone, a); g.fillCircle(x, y, r); g.fillRect(x - r * 0.55, y + r * 0.3, r * 1.1, r * 0.7);
    for (const [sx, c] of [[-0.42, MU.pink], [0.42, MU.teal]]) { g.fillStyle(c, a); g.fillCircle(x + sx * r, y + 0.05 * r, r * 0.34); g.fillStyle(MU.ink, a); g.fillCircle(x + sx * r, y + 0.05 * r, r * 0.22); }
    g.fillStyle(MU.ink, a); g.fillTriangle(x, y + 0.3 * r, x - 0.12 * r, y + 0.5 * r, x + 0.12 * r, y + 0.5 * r);
    for (let i = -2; i <= 2; i++) g.fillRect(x + i * r * 0.2 - 0.5, y + r * 0.68, 1, r * 0.3);
    this.muFlower(g, x, y - r * 0.55, r * 0.2, MU.mari, 0, a);
  }
  /** A giant skeleton puppet (a mojiganga) at (x, y) (its foot), bobbing - a tall dress, long arms, a big painted skull. */
  muPuppet(g, x, y, sc, t, col) {
    const b = Math.sin(t * 0.08 + x) * 4 * sc, sw = Math.sin(t * 0.06 + x) * 0.25;
    g.fillStyle(col, 1); g.fillTriangle(x - 22 * sc, y, x + 22 * sc, y, x, y - 70 * sc + b);
    g.fillStyle(MU.ink, 0.35); for (let i = 0; i < 3; i++) g.fillRect(x - 18 * sc + i * 6 * sc, y - 10 * sc - i * 8 * sc, 36 * sc - i * 12 * sc, 2 * sc);
    for (const s of [-1, 1]) { g.lineStyle(3 * sc, MU.bone, 1); g.lineBetween(x + s * 6 * sc, y - 62 * sc + b, x + s * (26 + Math.sin(t * 0.1 + s) * 6) * sc, y - (40 + 18 * Math.sin(sw + s)) * sc + b); g.lineStyle(0); }
    this.muSkull(g, x, y - 80 * sc + b, 15 * sc);
    for (let i = -1; i <= 1; i++) this.muFlower(g, x + i * 9 * sc, y - 95 * sc + b, 3.5 * sc, i ? MU.pink : MU.mari);
  }
  /** Petals drifting down the whole screen. */
  muPetals(g, t, n = 30) {
    for (let i = 0; i < n; i++) { const sp = this.spots[i % 40], x = (sp[0] * W + Math.sin(t * 0.03 + i) * 20 + i * 11) % W, y = (sp[1] * H + t * (0.8 + sp[2])) % (H + 10) - 5; g.fillStyle(i % 4 === 0 ? MU.pink : i % 3 ? MU.mari : MU.gold, 0.9); g.fillRect(x, y, 3, 2); }
  }

  // ---------------------------------------------------------------- the shots
  /** [0] LA OFRENDA: the cemetery at night, the ofrenda with the beaten's portraits, candles lighting one by one. */
  shot_mu_ofrenda(t, k, s) {
    const g = this.bg, m = this.mid, fy = 300;
    this.muNight(g, t, fy);
    g.fillStyle(0x24123a, 1); g.fillRect(0, fy, W, H - fy);
    for (let i = 0; i < 6; i++) { const x = 30 + i * 108 + (i % 2) * 20; g.fillStyle(0x3a2a4a, 1); g.fillRoundedRect(x, fy - 34 - (i % 3) * 6, 26, 40, { tl: 12, tr: 12, bl: 0, br: 0 }); g.fillRect(x + 11, fy - 56 - (i % 3) * 6, 4, 22); g.fillRect(x + 4, fy - 50 - (i % 3) * 6, 18, 4); }   // graves
    const ox = 390;                                                                     // the ofrenda: three steps
    for (let i = 0; i < 3; i++) { const w = 240 - i * 60, y = fy - (i + 1) * 40; m.fillStyle([0xff3ab8, 0x9a4aff, 0x16d0c0][i], 1); m.fillRect(ox - w / 2, y, w, 40); m.fillStyle(0xffffff, 0.15); m.fillRect(ox - w / 2, y, w, 4); for (let j = 0; j < w / 10; j++) m.fillStyle(MU.ink, 0.25).fillRect(ox - w / 2 + j * 10 + 3, y + 30, 4, 6); }
    for (let a = 0; a <= 18; a++) { const q = Math.PI + a / 18 * Math.PI; this.muFlower(m, ox + Math.cos(q) * 110, fy - 40 + Math.sin(q) * 150, 6, a % 3 ? MU.mari : MU.pink, a); }   // the marigold arch
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6 - i * 2; j++) this.muFlower(m, ox - 100 + i * 30 + j * 34, fy - i * 40 - 4, 5, j % 2 ? MU.gold : MU.mari, j);
    this.muSkull(m, ox - 70, fy - 52, 9); this.muSkull(m, ox + 70, fy - 52, 9); this.muSkull(m, ox, fy - 92, 8);
    for (let i = 0; i < 3; i++) { g.fillStyle(0xf4e4c4, 1); g.fillRect(ox - 52 + i * 52 - 19, fy - 169, 38, 44); g.fillStyle(0xe0c89a, 1); g.fillRect(ox - 52 + i * 52 - 19, fy - 140, 38, 15); }   // the portraits' paper
    this.posLosers([[ox - 52, fy - 126, 0.55, 0, 1], [ox, fy - 126, 0.55, 0, 1], [ox + 52, fy - 126, 0.55, 0, 1]], 0x3a1a3a);   // their portraits on the top step
    for (let i = 0; i < 3; i++) { const x = ox - 52 + i * 52; this.front.lineStyle(4, MU.gold, 1); this.front.strokeRect(x - 20, fy - 170, 40, 46); this.front.lineStyle(0); this.muFlower(this.front, x + 18, fy - 168, 4, MU.pink); }
    for (let i = 0; i < 8; i++) { const x = ox - 105 + i * 30, lit = clamp((s - 20 - i * 14) / 8); this.muCandle(m, this.fx, x, fy - 80 + (i % 2) * 40 - (i > 1 && i < 6 ? 40 : 0), 12, lit, t); if (s === 20 + i * 14) sfx('ding', 0.25, 1.2 + i * 0.06); }
    this.muPicado(this.front, 0, W, 26, 14, t);
    this.idle(130, fy + 2, 2.1, s);
    this.vignette(this.over, 0.5);
  }
  /** [180] EL DESFILE: the street parade - puppets bobbing, papel picado, the beaten dancing along as calaveras. */
  shot_mu_parade(t, k, s) {
    const g = this.bg, fy = 300;
    this.muNight(g, t, 200);
    g.fillStyle(0x2c1646, 1); g.fillRect(0, 200, W, 100); for (let i = 0; i < 9; i++) { g.fillStyle([0x4a2a5a, 0x5a2a3a, 0x3a3a5a][i % 3], 1); g.fillRect(i * 74, 150 + (i % 3) * 14, 70, 150); for (let j = 0; j < 3; j++) g.fillStyle(MU.flame, 0.7).fillRect(i * 74 + 12 + j * 18, 180 + (i % 3) * 14, 8, 12); }   // the houses, lit windows
    g.fillStyle(0x1a0e28, 1); g.fillRect(0, fy, W, H - fy);
    for (let i = 0; i < 4; i++) this.muPuppet(this.mid, ((i * 190 - s * 0.6) % (W + 200) + W + 200) % (W + 200) - 60, fy - 20, 1.1, t, [MU.pink, MU.teal, MU.violet, MU.mari][i]);
    this.mid.fillStyle(0x0c0614, 1); for (let i = 0; i < 26; i++) this.mid.fillCircle(i * 26 + (i % 2) * 8, fy - 4 + Math.sin(t * 0.2 + i) * 2, 13);   // the crowd
    for (const [y, n] of [[60, 12], [110, 10]]) this.muPicado(this.front, -20, W + 20, y, n, t + y, 1.1);
    this.posLosers([0, 1, 2].map((i) => [160 + i * 60, fy + 6 + Math.abs(Math.sin(s * 0.18 + i)) * -10, 1.2, Math.sin(s * 0.18 + i) * 0.25, 1]), MU.bone);   // dancing as calaveras
    const x = -30 + ease(s / 150) * 470;
    if (s < 150) this.bchStrip('run', s / 6, x, fy + 8, 2.0); else this.idle(x, fy + 8, 2.0, s);
    this.muPetals(this.fx, t, 36);
    if (s % 40 === 0) sfx('xylo', 0.3, 1 + (s / 40 % 4) * 0.12);
    this.vignette(this.over, 0.45);
  }
  /** [360] EL PUENTE: the marigold bridge to the land of the dead; the beaten drift up off it as glowing spirits. */
  shot_mu_bridge(t, k, s) {
    const g = this.bg, cx = W / 2;
    this.muNight(g, t, H);
    this.glow(g, 540, 70, 60, MU.gold, 0.35); g.fillStyle(0xfff0c0, 1); g.fillCircle(540, 70, 18);   // the moon
    for (let i = 0; i < 8; i++) { g.fillStyle(0x2c1646, 1); g.fillTriangle(i * 90 - 20, H, i * 90 + 30, 250 - (i % 3) * 20, i * 90 + 80, H); }   // far towers of the land of the dead
    for (let i = 0; i < 20; i++) { const sp = this.spots[i]; g.fillStyle(MU.flame, 0.6); g.fillRect(sp[0] * W, 270 + sp[1] * 60, 2, 3); }
    const arc = (u) => 300 - Math.sin(u * Math.PI) * 120;                               // the bridge: an arc of marigolds
    for (let i = 0; i <= 60; i++) { const u = i / 60, x = -20 + u * (W + 40); this.muFlower(this.mid, x, arc(u), 7, i % 4 === 0 ? MU.pink : i % 2 ? MU.mari : MU.gold, i + t * 0.01); this.muFlower(this.mid, x + 6, arc(u) + 9, 5, MU.mari, i); }
    for (let i = 0; i < 10; i++) { const u = (i + 0.5) / 10; this.fx.fillStyle(MU.gold, 0.5 + 0.4 * Math.sin(t * 0.2 + i)); this.fx.fillCircle(-20 + u * (W + 40), arc(u) - 14, 2); }
    const up = (i) => ease((s - 30 - i * 20) / 100);
    this.posLosers([0, 1, 2].map((i) => [cx - 120 + i * 120 + Math.sin(s * 0.05 + i) * 10, arc(0.3 + i * 0.2) - 8 - up(i) * 200, 1.1, Math.sin(s * 0.06 + i) * 0.15, 0.85 - up(i) * 0.6]), MU.gold);
    for (let i = 0; i < 3; i++) if (up(i) > 0) this.glow(this.fx, cx - 120 + i * 120, arc(0.3 + i * 0.2) - 40 - up(i) * 200, 26, MU.gold, 0.4 * (1 - up(i)));
    if (s === 40 || s === 60 || s === 80) sfx('ding', 0.35, 1.5 + s / 200);
    this.idle(cx, arc(0.5) - 6, 1.8, s);
    this.muPetals(this.fx, t, 20);
    this.vignette(this.over, 0.45);
  }
  /** [520] LA CATRINA: her portrait in front of a blazing marigold sun, framed in papel picado, fireworks bursting. */
  shot_mu_catrina(t, k, s) {
    const g = this.bg, cx = W / 2, cy = 170;
    this.muNight(g, t, H);
    for (let i = 0; i < 24; i++) { const q = i / 24 * Math.PI * 2 + t * 0.004, L = 230; g.fillStyle(i % 2 ? MU.mari : MU.pink, 0.22); g.fillTriangle(cx, cy, cx + Math.cos(q - 0.07) * L, cy + Math.sin(q - 0.07) * L, cx + Math.cos(q + 0.07) * L, cy + Math.sin(q + 0.07) * L); }   // the sun's rays
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 18 + ring * 8; i++) { const q = i / (18 + ring * 8) * Math.PI * 2 + (ring % 2 ? -1 : 1) * t * 0.006, r = 62 + ring * 22; this.muFlower(g, cx + Math.cos(q) * r, cy + Math.sin(q) * r, 7 - ring, ring === 1 ? MU.pink : MU.mari, q); }   // the marigold sun
    this.glow(g, cx, cy, 70, MU.gold, 0.5);
    for (let i = 0; i < 4; i++) {                                                         // fireworks: a rocket, then a burst
      const st = 10 + i * 24, f = (s - st) % 96, bx = [120, 520, 200, 450][i], by = [80, 70, 130, 120][i];
      if (f >= 0 && f < 20) { this.fx.fillStyle(MU.gold, 1); this.fx.fillRect(bx, H - (f / 20) * (H - by), 2, 6); }
      if (f >= 20 && f < 60) { const q2 = (f - 20) / 40, col = MU.picado[i % 5]; for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; this.fx.fillStyle(col, 1 - q2); this.fx.fillCircle(bx + Math.cos(a) * q2 * 50, by + Math.sin(a) * q2 * 50 + q2 * q2 * 14, 2); } }
      if (f === 20) sfx('pop', 0.4, 0.8 + i * 0.1);
    }
    this.muPicado(this.front, -10, W + 10, 8, 16, t, 1.2);                            // the frame of papel picado
    this.front.fillStyle(MU.ink, 1); this.front.fillRect(0, H - 22, W, 22); for (let i = 0; i < W / 16; i++) this.muFlower(this.front, i * 16 + 8, H - 12, 6, i % 3 ? MU.mari : MU.pink, i);
    this.hideLosers();
    this.idle(cx - 10, 312, 3.2, s);
    this.muPetals(this.fx, t, 40);
    if (s === 6) { sfx('bighit', 0.5, 1.1); sfx('petal', 0.7, 1); }
    this.vignette(this.over, 0.4);
  }
}
