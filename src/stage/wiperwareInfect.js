// WIPERWARE's INFECTED BOARD (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js; a name used twice
// throws): in FORMAT C: (phase 2), after he bashes the RAM sticks together, he sweeps a glaring beam out of his screen
// along the board and laughs - and from then on the board is infected: standing on it costs 1% every second, with no
// knockback and no flinch. Jump, stand on a pop-up, or keep moving off it. The ticks start again from where they left
// off when you land (no free reset by hopping).
import { LIMIT_MAX } from '../config.js';
import { sfx } from '../audio/sfx.js';

// the infection: damage per tick, frames of standing on the board per tick, its colours (DECAY MODE: red)
export const INFECT = { dmg: 1, tick: 60, col: 0x7dff3a, dark: 0x2a6a10, decay: 0xff2a2a };
// THE GLARE (frames): how long the beam takes to sweep the board, how wide it is
export const GLARE = { n: 84, w: 16 };

/** WIPERWARE's infected board: the 1% tick and its look, and the glare that spreads it. */
export class WiperInfect {
  /** Starts THE GLARE: a beam from his screen sweeps the board left to right, infecting it as it goes. */
  startGlare() { this.glare = { t: 0, n: GLARE.n }; this.infectX = -9999; this.infectK = 0.01; }
  /** The infection is everywhere at once (FORMAT C: skipped, or in the sim). */
  infectNow() { this.glare = null; this.infectX = 9999; this.infectK = 1; }
  /** One frame of THE GLARE (from the FORMAT C: cutscene): the beam's spot moves along the board, the board behind it infected. */
  stepGlare(match) {
    const G = this.glare; if (!G) return;
    G.t++;
    const k = Math.min(1, G.t / G.n), x = -this.half + k * this.half * 2;
    this.infectX = Math.max(this.infectX, x);
    if (G.t % 3 === 0 && this.pix) for (let i = 0; i < 3; i++) this.pix.push({ x: x + (Math.random() - 0.5) * 20, y: -2, vx: (Math.random() - 0.5) * 3, vy: -1 - Math.random() * 3, g: 0.12, life: 30 + Math.random() * 20, s: 2 + Math.random() * 3, c: [INFECT.col, 0xffffff, 0xff3a3a][i] });
    if (G.t % 6 === 0) { sfx('buzz', 0.35, 1.6); match.shake(2, 3); }
    if (k >= 1) { this.glare = null; this.infectX = 9999; this.infectK = 1; }
  }
  /**
   * Every frame of the fight from FORMAT C: on: each fighter standing on the board (not a ledge, a pop-up or the
   * respawn platform) counts up; every INFECT.tick frames of it they take INFECT.dmg % - straight onto their %, no
   * hit, no knockback, no flinch (and it fills their Limit like any damage). A green puff on each tick.
   */
  stepInfect(match) {
    if (!(this.infectK >= 1) || this.ph < 2 || this.cut) return;
    for (const f of match.fighters) {
      if (!f.alive || f.eliminated || !f.grounded || !this.floorObj.includes(f.platform) || f.invincible > 0 || f.state === 'respawn') continue;
      f.wwInfect = (f.wwInfect || 0) + 1;
      if (f.wwInfect % INFECT.tick) continue;
      if (match.mode === 'stamina') f.hp -= INFECT.dmg; else f.percent = Math.min(999, f.percent + INFECT.dmg);
      if (f.state !== 'limit') f.limit = Math.min(LIMIT_MAX, f.limit + INFECT.dmg);
      if (!f.wwInfected) { f.wwInfected = true; match.popText(f, 'INFECTED', '#7dff3a'); }
      sfx('buzz', 0.18, 1.9);
      const c = this.ph >= 4 ? INFECT.decay : INFECT.col;
      if (this.pix) for (let i = 0; i < 8; i++) this.pix.push({ x: f.x + (Math.random() - 0.5) * 18, y: f.y - Math.random() * 30, vx: (Math.random() - 0.5) * 1.6, vy: -0.6 - Math.random() * 1.6, life: 26 + Math.random() * 14, s: 2 + Math.random() * 2, c });
    }
  }
  /** The infected board (world, behind the fighters): a sickly glow along its top, veins crawling, drips rising - green, red in DECAY MODE; and THE GLARE's beam while it sweeps. */
  drawInfect(g, T) {
    const X = this.infectX; if (!(X > -9999) && !this.glare) return;
    const c = this.ph >= 4 ? INFECT.decay : INFECT.col, d = this.ph >= 4 ? 0x5a0006 : INFECT.dark, pulse = 0.5 + 0.5 * Math.sin(this.t * 0.12);
    for (const P of this.floorObj) {
      const x1 = P.x1, x2 = Math.min(P.x2, X); if (x2 <= x1) continue;
      g.fillStyle(c, 0.16 + 0.1 * pulse); g.fillRect(x1, -3, x2 - x1, 8); g.fillStyle(c, 0.6); g.fillRect(x1, -1, x2 - x1, 2);
      for (let x = Math.ceil(x1 / 23) * 23; x < x2; x += 23) {                                       // veins down the board's face
        const h = 10 + ((x * 7) & 15), wob = Math.sin(this.t * 0.05 + x) * 2;
        g.lineStyle(2, d, 0.9); g.lineBetween(x, 1, x + wob, 1 + h); g.lineStyle(1, c, 0.5 + 0.4 * pulse); g.lineBetween(x + 4, 1, x + 4 - wob, 1 + h * 0.7);
      }
      if (this.t % 7 === 0 && this.pix) this.pix.push({ x: x1 + Math.random() * (x2 - x1), y: -2, vx: 0, vy: -0.4 - Math.random() * 0.6, life: 34, s: 2 + Math.random() * 2, c });
    }
    const G = this.glare; if (!G || !T) return;
    const s = this.screenAt(), k = Math.min(1, G.t / G.n), bx = -this.half + k * this.half * 2, w = GLARE.w * (0.8 + 0.3 * Math.random());
    T.fillStyle(0xff2a2a, 0.35); T.fillTriangle(s.x - w * 0.6, s.y, s.x + w * 0.6, s.y, bx, -2); T.fillTriangle(s.x - w * 1.6, s.y, s.x + w * 1.6, s.y, bx + w, -2);   // the beam, red...
    T.fillStyle(0xffe0d0, 0.9); T.fillTriangle(s.x - w * 0.25, s.y, s.x + w * 0.25, s.y, bx, -2);                                                       // ...white-hot in the middle
    T.fillStyle(0xffffff, 0.8); T.fillCircle(bx, -2, 8 + Math.random() * 4); T.fillStyle(c, 0.5); T.fillCircle(bx, -2, 18 + Math.random() * 6);
    T.fillStyle(0xffffff, 0.5); T.fillCircle(s.x, s.y, 16 + Math.random() * 6);                                                                    // (the glare off his screen)
  }
}
