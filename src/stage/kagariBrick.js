// KAGARI in HLB - HIT LIKE A BRICK (kagariBossStage.js): how he looks and how his hits land while he wears it.
//
// THE LOOK: once the brick mask goes on he changes - his coat goes charcoal with ember cracks glowing through it
// (the palette swap `HLB_LOOK` lives in kagariBossStage.js), his hair goes ash-white, his sword arm is bound in red
// bandages, a pauldron of bricks sits on his sword shoulder, the mask's slits burn, and his katana becomes a heavy
// cleaver of dark iron with a red-hot edge. RED DEMON GHOSTS pour off the blade all the time (`DEMON`): little
// horned wisps with slit eyes that drift up and fade - a swarm while he winds up, a burst when he lands a hit.
// THE CHOPS: his HLB moves swing like a hero's executioner's chop - the blade glints and flares before the swing,
// a huge red-gold arc follows it, a flash and burst of sparks where it lands (`hatchet`) - and every HLB hit leaves
// you STUNNED (`STUN`: a long hitstun with little knockback, stars and tiny demons spinning round your head).
// This class's methods are copied onto KagariBossStage (the loop at the bottom of kagariBossStage.js; a clash throws).

import { sfx } from '../audio/sfx.js';

const lerp = (a, b, k) => a + (b - a) * k;
const INK = 0x07060c;

// the demon ghosts: frames between new ones (idle / winding up), how long one lives, how fast it rises, its size range
export const DEMON = { every: 6, everyCharge: 2, life: 60, rise: 0.7, size: [7, 11], burst: 16 };
// how long each HLB hit leaves you STUNNED (frames 'dizzy' once you're back on the ground - the hit's `daze`)
export const STUN = { chop: 110, wave: 70, wall: 80, cave: 80 };
// the stunned marker's colours: stars, the little demons
const STUN_COL = [0xffd040, 0xff5a2a, 0xffffff];

/** KAGARI's HLB look, his demon ghosts, the executioner's-chop effects and the STUNNED markers - copied onto KagariBossStage. */
export class KagariBrick {
  /** True while he's a man in the HLB mask (his look and his demons). */
  isHlb() { return this.k.form === 'man' && this.k.mask === 'hlb' && !this.k.hidden; }

  // ---------------------------------------------------------------- his look
  /** The coat in HLB: glowing ember cracks running down from the shoulders to the hem. */
  drawHlbCoat(g, coat, t) {
    const n = coat.length, glow = 0.55 + 0.3 * Math.sin(t * 0.15);
    for (let i = 2; i < n - 1; i += 2) {
      const a = coat[i < 4 ? 0 : 1], b = coat[i], mx = lerp(a.x, b.x, 0.5) + Math.sin(i * 3.1) * 5, my = lerp(a.y, b.y, 0.5);
      g.lineStyle(2, 0xff5a1a, glow * 0.5); g.lineBetween(lerp(a.x, b.x, 0.2), lerp(a.y, b.y, 0.2), mx, my); g.lineBetween(mx, my, lerp(a.x, b.x, 0.9), lerp(a.y, b.y, 0.9));
      g.lineStyle(1, 0xffd060, glow); g.lineBetween(lerp(a.x, b.x, 0.2), lerp(a.y, b.y, 0.2), mx, my); g.lineBetween(mx, my, lerp(a.x, b.x, 0.9), lerp(a.y, b.y, 0.9));
    }
    g.lineStyle(0);
  }
  /**
   * The rest of the HLB look, drawn over him: the cleaver (dark iron, cracks, a red-hot edge, brighter while he
   * charges), red bandages round his sword arm, a pauldron of bricks on his sword shoulder, the mask's slits burning.
   */
  drawHlbGear(g, j, t) {
    const sv = j.sv, nx = -sv.y, ny = sv.x, b0 = { x: j.h1.x + sv.x * 6, y: j.h1.y + sv.y * 6 }, tip = j.tip, ch = this.charge || 0;
    const w0 = 6, w1 = 9;                                                                  // the cleaver: wider toward the end, flat-tipped
    const blade = [{ x: b0.x + nx * 2, y: b0.y + ny * 2 }, { x: tip.x + nx * 2, y: tip.y + ny * 2 }, { x: tip.x - nx * w1, y: tip.y - ny * w1 }, { x: b0.x - nx * w0, y: b0.y - ny * w0 }];
    this.poly(g, blade, 0x2a2228);
    g.lineStyle(2.5, 0xff4a1a, 0.85 + 0.15 * Math.sin(t * 0.3)); g.lineBetween(b0.x - nx * (w0 - 1), b0.y - ny * (w0 - 1), tip.x - nx * (w1 - 1), tip.y - ny * (w1 - 1));
    g.lineStyle(1, 0xffe0a0, 1); g.lineBetween(b0.x - nx * (w0 - 1.5), b0.y - ny * (w0 - 1.5), tip.x - nx * (w1 - 1.5), tip.y - ny * (w1 - 1.5));
    for (let i = 1; i < 4; i++) { const q = i / 4, px = lerp(b0.x, tip.x, q) - nx * 3, py = lerp(b0.y, tip.y, q) - ny * 3; g.lineStyle(1, 0xff7a2a, 0.8); g.lineBetween(px, py, px + sv.x * 4 - nx * 2, py + sv.y * 4 - ny * 2); }
    if (ch > 0) { g.lineStyle(10 * ch, 0xff3a1a, 0.25 * ch); g.lineBetween(b0.x, b0.y, tip.x, tip.y); g.lineStyle(4 * ch, 0xffd060, 0.5 * ch); g.lineBetween(b0.x, b0.y, tip.x, tip.y); }
    g.lineStyle(0);
    for (let i = 1; i <= 4; i++) {                                                         // red bandages round his forearm
      const px = lerp(j.e1.x, j.h1.x, i / 5), py = lerp(j.e1.y, j.h1.y, i / 5), dx = j.h1.x - j.e1.x, dy = j.h1.y - j.e1.y, L = Math.hypot(dx, dy) || 1, ux = -dy / L * 4, uy = dx / L * 4;
      g.lineStyle(2, 0xb0182a, 1); g.lineBetween(px - ux, py - uy, px + ux + dx / L * 2, py + uy + dy / L * 2);
    }
    const tail = Math.sin(t * 0.2) * 3; g.lineStyle(2, 0xb0182a, 1); g.lineBetween(j.h1.x, j.h1.y, j.h1.x - this.k.dir * 8, j.h1.y + 8 + tail); g.lineStyle(0);
    const s = j.s1, d = this.k.dir;                                                        // the brick pauldron
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const bx = s.x - 7 + c * 7 + (r % 2) * 3 * d, by = s.y - 7 + r * 5;
      g.fillStyle(INK, 1); g.fillRect(bx - 1, by - 1, 8, 6); g.fillStyle(r ? 0x8a3a22 : 0xa8442a, 1); g.fillRect(bx, by, 6, 4); g.fillStyle(0xd8704a, 1); g.fillRect(bx, by, 6, 1);
    }
    const h = j.head, k = 0.6 + 0.4 * Math.sin(t * 0.25);                                  // the slits burn
    g.fillStyle(0xff5a1a, 0.35 * k); g.fillCircle(h.x + d * 3, h.y - 2, 9);
    g.fillStyle(0xffd060, k); g.fillRect(h.x + d * 1 - 3, h.y - 3, 7, 1.5);
  }

  // ---------------------------------------------------------------- the red demon ghosts
  /**
   * Spawns and draws the red demon ghosts pouring off his blade (drawing only - from render, so the match logic never
   * depends on them): a new one every `DEMON.every` frames (`everyCharge` while he winds up), each drifting up and
   * back with a wobble, fading out. `burstDemons` throws a ring of them when a chop lands.
   */
  drawDemons(x, t) {
    this.demons = this.demons || [];
    if (this.boss && this.isHlb() && !this.boss.dying) {
      const ev = this.charge > 0 ? DEMON.everyCharge : DEMON.every;
      if (t % ev === 0) {
        const j = this.joints(), q = 0.25 + Math.random() * 0.75, d = this.k.dir;
        this.demons.push({ x: lerp(j.h1.x, j.tip.x, q), y: lerp(j.h1.y, j.tip.y, q), vx: -d * (0.2 + Math.random() * 0.6), vy: -DEMON.rise * (0.6 + Math.random() * 0.8), life: DEMON.life, max: DEMON.life, s: lerp(DEMON.size[0], DEMON.size[1], Math.random()), ph: Math.random() * 6, f: -d });
      }
    }
    for (const D of this.demons) { D.life--; D.x += D.vx + Math.sin(D.life * 0.15 + D.ph) * 0.5; D.y += D.vy; D.vy *= 0.995; }
    this.demons = this.demons.filter((D) => D.life > 0);
    for (const D of this.demons) this.drawDemon(x, D);
  }
  /** Throws a ring of demon ghosts out of a chop's landing point. */
  burstDemons(x0, y0) {
    this.demons = this.demons || [];
    for (let i = 0; i < DEMON.burst; i++) { const q = i / DEMON.burst * Math.PI * 2; this.demons.push({ x: x0, y: y0, vx: Math.cos(q) * 2.2, vy: Math.sin(q) * 1.4 - 1.2, life: 40, max: 40, s: 6 + (i % 3), ph: i, f: Math.cos(q) > 0 ? 1 : -1 }); }
  }
  /** One demon ghost: a red teardrop head trailing a wispy tail, two little horns, slit eyes and a jagged grin. */
  drawDemon(g, D) {
    const a = Math.min(1, D.life / 14, (D.max - D.life + 4) / 8) * 0.85, s = D.s, f = D.f, x = D.x, y = D.y;
    const wob = Math.sin(D.life * 0.3 + D.ph) * s * 0.3;
    g.fillStyle(0xff2a2a, a * 0.25); g.fillCircle(x, y, s * 1.6);
    g.fillStyle(0xd8182a, a); g.fillTriangle(x - s * 0.8, y, x + s * 0.8, y, x - f * s * 1.8 + wob, y + s * 2.2);
    g.fillCircle(x, y - s * 0.1, s * 0.85);
    g.fillTriangle(x - s * 0.7, y - s * 0.5, x - s * 0.4, y - s * 0.4, x - s * 0.9, y - s * 1.4);
    g.fillTriangle(x + s * 0.7, y - s * 0.5, x + s * 0.4, y - s * 0.4, x + s * 0.9, y - s * 1.4);
    g.fillStyle(0xffe070, a); g.fillRect(x + f * s * 0.15 - s * 0.45, y - s * 0.3, s * 0.35, s * 0.18); g.fillRect(x + f * s * 0.15 + s * 0.1, y - s * 0.3, s * 0.35, s * 0.18);
    g.lineStyle(1, 0x3a0008, a); g.lineBetween(x - s * 0.35, y + s * 0.3, x - s * 0.1, y + s * 0.45); g.lineBetween(x - s * 0.1, y + s * 0.45, x + s * 0.15, y + s * 0.3); g.lineBetween(x + s * 0.15, y + s * 0.3, x + s * 0.4, y + s * 0.45); g.lineStyle(0);
  }

  // ---------------------------------------------------------------- the chops
  /**
   * The executioner's-chop flourish before a swing: a glint flashes on the blade's tip and the blade flares red-gold.
   * Call on the frame the swing starts.
   */
  hatchetGlint(match) {
    const j = this.joints(); this.glint = { x: j.tip.x, y: j.tip.y, t: 0 };
    sfx('shing', 0.9, 0.6); sfx('laser', 0.4, 0.4);
  }
  /**
   * A chop lands at (x, y): a huge red-gold arc along the swing (`r` px), a white flash, sparks and embers, a burst of
   * demon ghosts, a sound word and an impact frame.
   */
  hatchet(match, x, y, r, word) {
    const j = this.joints();
    this.arcs.push({ x: j.chest.x, y: j.chest.y, r, a0: -2.2, a1: 1.1, col: 0xff4a1a, life: 16 });
    this.arcs.push({ x: j.chest.x, y: j.chest.y, r: r * 0.8, a0: -2.0, a1: 1.0, col: 0xffd060, life: 12 });
    this.impact(x, y); this.flashW = 8; if (word) this.word(word, '#ff7a3a');
    for (let i = 0; i < 26; i++) { const q = -Math.PI * Math.random(), s = 2 + Math.random() * 7; match.particles.push({ x, y, vx: Math.cos(q) * s, vy: Math.sin(q) * s, life: 20 + Math.random() * 16, color: STUN_COL[i % 3], size: 2 + (i % 2), grav: 0.2 }); }
    match.particles.push({ shape: 'ring', x, y: y - 6, vx: 0, vy: 0, life: 16, maxLife: 16, color: 0xff7a3a, grav: 0, r: 8, dr: 6 });
    this.burstDemons(x, y - 10);
  }

  // ---------------------------------------------------------------- STUNNED
  /** From step: who's STUNNED (dizzy - an HLB hit's `daze`) - a popup when it starts, and stars + demons round their head while it lasts. */
  watchStun(match) {
    this.stunned = this.stunned || new Map();
    for (const f of match.fighters) {
      const on = f.alive && f.state === 'dizzy';
      if (on && !this.stunned.has(f)) { this.stunned.set(f, 1); match.popText(f, 'STUNNED!', '#ff7a3a'); sfx('ding', 0.5, 0.6); }
      if (!on) this.stunned.delete(f);
    }
  }
  /** The STUNNED marker: three stars and two little red demons circling the stunned fighter's head; the chop's glint. */
  drawStun(g, t) {
    if (this.glint) {
      const G = this.glint, k = 1 - G.t / 14, r = 4 + G.t * 2; G.t++; if (G.t > 14) this.glint = null;
      g.fillStyle(0xffffff, k); g.fillTriangle(G.x - r, G.y, G.x + r, G.y, G.x, G.y - 2); g.fillTriangle(G.x - r, G.y, G.x + r, G.y, G.x, G.y + 2);
      g.fillTriangle(G.x, G.y - r, G.x, G.y + r, G.x - 2, G.y); g.fillTriangle(G.x, G.y - r, G.x, G.y + r, G.x + 2, G.y);
      g.fillStyle(0xff7a3a, 0.5 * k); g.fillCircle(G.x, G.y, r * 0.5);
    }
    if (!this.stunned) return;
    for (const [f] of this.stunned) {
      const cx = f.x, cy = f.y - (f.def.headTop ? Math.abs(f.def.headTop) : 52) - 6;
      for (let i = 0; i < 5; i++) {
        const q = t * 0.12 + i * Math.PI * 2 / 5, x = cx + Math.cos(q) * 16, y = cy + Math.sin(q) * 5;
        if (i < 3) { g.fillStyle(STUN_COL[i], 1); g.fillTriangle(x - 3, y, x + 3, y, x, y - 3); g.fillTriangle(x - 3, y, x + 3, y, x, y + 3); }
        else this.drawDemon(g, { x, y, s: 3.5, f: Math.cos(q) > 0 ? -1 : 1, life: 30, max: 60, ph: i });
      }
    }
  }
}
