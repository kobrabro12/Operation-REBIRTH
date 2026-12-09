// "THE TAKE": STORY MODE's own stage, used only for freeing the possessed fighters (RESCUES in src/data/story.js) -
// never on the stage select or RANDOM. The hollow place under the Star-Eater's night where the fighters he swallowed
// are kept: a gloomy cavern of nothing, ribbed with black arches like the inside of something alive, chains hanging
// out of the dark, huge pale eyes opening and closing far back in it, ash drifting up, a violet fog lying on the
// floor. One cracked obsidian slab and three floating stones. All art drawn in code.
// Hazards (HazardCycle): THE GRASP - shadow hands claw up out of the floor on a marked spot; THE PULL - the dark
//   breathes in and drags everyone toward the middle of the slab for a few seconds.
import { HazardCycle } from './hazardCycle.js';
import { sfx } from '../audio/sfx.js';

// the stage's colours
const PAL = {
  void: [0x020106, 0x04030c, 0x070512, 0x0a0718, 0x0d091e, 0x100b22], arch: 0x08060f, archLit: 0x16102a,
  rock: 0x14101e, rockLit: 0x2a2240, rockDark: 0x07050c, crack: 0x9a5af0, fog: 0x3a2a5a, eye: 0xe8e0d0, iris: 0x8a1a3a,
  chain: 0x1e1a2a, ash: 0xb8a8d8, hand: 0x05030a, handRim: 0x6a3aa8, warn: 0xb45cff,
};
// THE GRASP: how long it warns (frames), how long the hands stay up, how wide and tall they reach, how hard they hit
const GRASP = { warn: 80, up: 34, w: 44, h: 90, dmg: 13, angle: 85, base: 4.5, growth: 5.2 };
// THE PULL: how long the dark breathes in (frames) and the strongest drag toward the middle (px a frame)
const PULL = { len: 300, push: 0.85 };
// how many eyes open in the dark, and how many flecks of ash drift up
const LOOK = { eyes: 5, ash: 46 };

/** THE TAKE (see the top of the file). */
export class TakeStage {
  constructor(scene) {
    this.scene = scene;
    this.platforms = [
      { x1: -250, x2: 250, y: 0, solid: true, bottom: 70 },
      { x1: -200, x2: -95, y: -88, solid: false },
      { x1: 95, x2: 200, y: -88, solid: false },
      { x1: -55, x2: 55, y: -170, solid: false },
    ];
    this.spawns = [{ x: -150, y: 0 }, { x: 150, y: 0 }, { x: -50, y: 0 }, { x: 50, y: 0 }];
    this.hazardsOn = true;
    this.music = 'bgm_the_take';
    this.t = 0;
    this.cycle = new HazardCycle(this, ['grasp', 'pull'], { gap: 720, color: '#c9a8ff', stroke: '#07040e' });
  }

  /** Builds the backdrop (void, arches, eyes, chains), the slab and stones, and the layers that move each frame. */
  draw(worldLayer, bgLayer) {
    const s = this.scene;
    const sky = s.add.graphics().setScrollFactor(0);                       // the void: hard bands of near-black violet
    PAL.void.forEach((c, i) => { sky.fillStyle(c, 1); sky.fillRect(-400, -60 + i * 72, 1440, 73); });
    bgLayer.push(sky);
    const far = s.add.graphics().setScrollFactor(0.25);                   // ribs of black arches, like being inside something
    for (let i = 0; i < 9; i++) {
      const x = -260 + i * 140, w = 120 + (i % 3) * 30, top = 30 + (i % 2) * 40;
      far.fillStyle(PAL.archLit, 1); far.fillEllipse(x, top + 150, w + 14, 330);
      far.fillStyle(PAL.arch, 1); far.fillEllipse(x, top + 156, w, 330);
      far.fillStyle(PAL.void[1], 1); far.fillEllipse(x, top + 180, w - 40, 300);
    }
    bgLayer.push(far);
    this.eyesG = s.add.graphics().setScrollFactor(0.15); bgLayer.push(this.eyesG);   // the eyes in the dark (drawn each frame)
    this.eyes = Array.from({ length: LOOK.eyes }, (_, i) => ({ x: 60 + i * 130 + (i % 2) * 40, y: 70 + ((i * 53) % 120), r: 7 + (i % 3) * 4, t: 200 + i * 170, open: 0 }));
    const chains = s.add.graphics().setScrollFactor(0.55);                // chains hanging out of the dark
    for (let i = 0; i < 7; i++) {
      const x = -340 + i * 130 + (i % 2) * 30, len = 120 + (i * 47) % 160;
      for (let y = -200; y < -200 + len; y += 10) { chains.fillStyle(PAL.chain, 1); chains.fillRect(x - 3, y, 6, 8); chains.fillStyle(PAL.void[0], 1); chains.fillRect(x - 1, y + 2, 2, 4); }
      if (i % 3 === 0) { chains.fillStyle(PAL.chain, 1); chains.fillRect(x - 8, -200 + len, 16, 6); chains.fillRect(x - 8, -200 + len, 3, 14); chains.fillRect(x + 5, -200 + len, 3, 14); }   // an empty shackle
    }
    bgLayer.push(chains);
    this.fogG = s.add.graphics(); worldLayer.push(this.fogG);             // the fog on the floor, the ash, the hazards
    const g = s.add.graphics(), P = this.platforms[0];                     // the slab: cracked obsidian, tapering into the dark
    for (let row = 0; row < 12; row++) {
      const inset = Math.floor(row * row * 1.1) + row * 5, x1 = P.x1 + inset, x2 = P.x2 - inset, y = 8 + row * 8;
      if (x2 - x1 < 14) break;
      g.fillStyle(row < 2 ? PAL.rock : PAL.rockDark, 1); g.fillRect(x1, y, x2 - x1, 8);
      g.fillStyle(PAL.void[0], 1); g.fillRect(x1 - 2, y, 2, 8); g.fillRect(x2, y, 2, 8);
      for (let k = x1 + 8 + (row * 11) % 19; k < x2 - 8; k += 29) { g.fillStyle(PAL.crack, 0.35 - row * 0.025); g.fillRect(k, y + 3, 2, 2); }
    }
    for (let k = P.x1 + 24; k < P.x2 - 20; k += 37) { g.fillStyle(PAL.rockDark, 1); g.fillRect(k, 16, 2, 14 + (k % 7) * 3); g.fillRect(k - 2, 28 + (k % 7) * 3, 6, 2); }   // tendrils hanging off it
    g.fillStyle(PAL.void[0], 1); g.fillRect(P.x1 - 2, -2, P.x2 - P.x1 + 4, 12);
    g.fillStyle(PAL.rock, 1); g.fillRect(P.x1, 0, P.x2 - P.x1, 8); g.fillStyle(PAL.rockLit, 1); g.fillRect(P.x1, 0, P.x2 - P.x1, 2);
    for (const [a, b] of [[-190, -150], [-60, -10], [40, 95], [150, 205]]) {   // cracks with violet light in them
      g.fillStyle(PAL.crack, 0.9); g.fillRect(a, 2, 2, 4); g.fillRect(a + 2, 4, (b - a) / 2, 1); g.fillRect(a + (b - a) / 2, 4, 2, 5); g.fillRect(a + (b - a) / 2, 7, (b - a) / 2, 1);
    }
    for (const L of this.platforms.slice(1)) {                             // the floating stones
      g.fillStyle(PAL.void[0], 1); g.fillRect(L.x1 - 2, L.y - 2, L.x2 - L.x1 + 4, 10);
      g.fillStyle(PAL.rock, 1); g.fillRect(L.x1, L.y, L.x2 - L.x1, 6); g.fillStyle(PAL.rockLit, 1); g.fillRect(L.x1, L.y, L.x2 - L.x1, 1);
      for (let r = 1; r < 4; r++) { g.fillStyle(PAL.rockDark, 1); g.fillRect(L.x1 + r * 10, L.y + 6 + (r - 1) * 5, L.x2 - L.x1 - r * 20, 5); }
      g.fillStyle(PAL.crack, 0.5); g.fillRect((L.x1 + L.x2) / 2 - 1, L.y + 8, 2, 8);
    }
    worldLayer.push(g);
    this.hz = s.add.graphics(); worldLayer.push(this.hz);
    this.ash = Array.from({ length: LOOK.ash }, (_, i) => ({ x: -400 + (i * 97) % 800, y: -300 + (i * 61) % 360, v: 0.15 + (i % 5) * 0.08, ph: i }));
    this.cycle.makeBanner(s);
  }

  /** Every frame: the eyes open and close, the fog rolls, ash drifts up; runs the hazards. Returns their hitboxes. */
  step(match) {
    this.t++; const t = this.t;
    const e = this.eyesG; e.clear();
    for (const E of this.eyes) {                                           // an eye opens, looks, and shuts again
      if (--E.t <= 0) { E.t = 300 + Math.floor(Math.random() * 500); E.life = 160; }
      if (E.life > 0) E.life--;
      const k = E.life > 0 ? Math.min(1, E.life / 20, (160 - E.life) / 20) : 0; if (k <= 0) continue;
      const tgt = match.fighters.find((f) => f.alive), look = tgt ? Math.max(-1, Math.min(1, tgt.x / 250)) * E.r * 0.35 : 0;
      e.fillStyle(PAL.eye, 0.5 * k); e.fillEllipse(E.x, E.y, E.r * 3.2, E.r * 1.6 * k);
      e.fillStyle(PAL.iris, 0.8 * k); e.fillCircle(E.x + look, E.y, E.r * 0.6 * k); e.fillStyle(0x000000, k); e.fillCircle(E.x + look, E.y, E.r * 0.25 * k);
    }
    const f = this.fogG; f.clear();
    for (let i = 0; i < 12; i++) { const x = -330 + ((i * 70 + t * 0.25) % 700), y = -6 + (i % 3) * 5; f.fillStyle(PAL.fog, 0.16); f.fillEllipse(x, y, 140, 22); }
    for (const a of this.ash) {                                            // ash drifting up out of the dark
      a.y -= a.v; a.x += Math.sin(t * 0.02 + a.ph) * 0.3; if (a.y < -360) { a.y = 60; a.x = -400 + Math.random() * 800; }
      f.fillStyle(PAL.ash, 0.35 + 0.3 * Math.sin(t * 0.05 + a.ph)); f.fillRect(a.x, a.y, 1 + (a.ph % 2), 1 + (a.ph % 2));
    }
    this.hz.clear();
    return this.cycle.run(match, []);
  }

  /** THE GRASP starts: a spot under someone on the slab. */
  start_grasp(match, h) {
    h.title = 'THE GRASP!';
    const alive = match.fighters.filter((q) => q.alive), tgt = alive.length ? alive[Math.floor(Math.random() * alive.length)].x : 0;
    h.x = Math.max(-220, Math.min(220, Math.round(tgt + Math.random() * 60 - 30)));
  }

  /** THE GRASP: the mark pulses, then black hands with violet rims claw up out of the floor and sink back. */
  step_grasp(match, h, out) {
    const g = this.hz, T = GRASP;
    if (h.t < T.warn) {
      const a = 0.4 + 0.4 * Math.sin(h.t * 0.3);
      g.fillStyle(PAL.warn, a); g.fillEllipse(h.x, 2, T.w * 1.4, 8); g.fillStyle(PAL.hand, 0.6); g.fillEllipse(h.x, 2, T.w, 5);
      if (h.t === T.warn - 1) { sfx('curse', 0.8, 0.7); match.shake(6, 3); }
      return false;
    }
    const u = h.t - T.warn, k = Math.min(1, u / 6, (T.up - u) / 8); if (u >= T.up) return true;
    for (let i = 0; i < 4; i++) {                                         // four hands, fingers spread
      const x = h.x - T.w / 2 + 6 + i * 11 + Math.sin(u * 0.4 + i) * 2, top = -T.h * k * (0.75 + (i % 2) * 0.25);
      g.fillStyle(PAL.handRim, 1); g.fillRect(x - 4, top - 1, 10, -top + 2); g.fillStyle(PAL.hand, 1); g.fillRect(x - 3, top, 8, -top);
      for (let q = 0; q < 3; q++) { g.fillStyle(PAL.handRim, 1); g.fillRect(x - 4 + q * 4, top - 9, 3, 10); g.fillStyle(PAL.hand, 1); g.fillRect(x - 3 + q * 4, top - 8, 1, 9); }
    }
    if (u < T.up - 6) out.push({ x1: h.x - T.w / 2, x2: h.x + T.w / 2, y1: -T.h * k, y2: 4, dmg: T.dmg, angle: T.angle, base: T.base, growth: T.growth, id: 'grasp' + h.id, hazard: true });
    return false;
  }

  /** THE PULL starts. */
  start_pull(match, h) { h.title = 'THE PULL!'; }

  /** THE PULL: after the warning the dark breathes in - a vortex in the middle of the slab drags everyone toward it. */
  step_pull(match, h) {
    const g = this.hz, W = 90, u = h.t - W;
    const k = u < 0 ? h.t / W * 0.3 : Math.min(1, (PULL.len - u) / 40, 1);
    for (let r = 0; r < 6; r++) {                                          // the swirl
      const a = h.t * 0.06 + r * 1.05, rad = 30 + r * 22;
      g.lineStyle(2, r % 2 ? PAL.crack : PAL.fog, 0.5 * k); g.beginPath(); g.arc(0, -60, rad, a, a + 1.4); g.strokePath();
    }
    g.lineStyle(0); g.fillStyle(0x000000, 0.8 * k); g.fillCircle(0, -60, 14 * k); g.fillStyle(PAL.crack, 0.4 * k); g.fillCircle(0, -60, 6 * k);
    if (u < 0) { if (h.t === W - 1) sfx('portal', 0.7, 0.6); return false; }
    if (u >= PULL.len) return true;
    for (const f of match.fighters) {                                       // the drag
      if (!f.alive || ['grabbed', 'seized', 'ledge', 'ledgeclimb', 'respawn'].includes(f.state)) continue;
      const d = -f.x, push = Math.sign(d) * Math.min(Math.abs(d) / 120, 1) * PULL.push * k;
      f.x += push * (f.grounded ? 0.6 : 1);
    }
    return false;
  }
}

/** The select-screen style miniature of THE TAKE (the story card shows it): void, an arch, an eye, the slab. */
export function drawTakePreview(g, x, y, w, h) {
  PAL.void.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, y + i * h / PAL.void.length, w, h / PAL.void.length + 1); });
  g.fillStyle(PAL.archLit, 1); g.fillEllipse(x + w / 2, y + h * 0.75, w * 0.8, h * 1.3); g.fillStyle(PAL.void[1], 1); g.fillEllipse(x + w / 2, y + h * 0.82, w * 0.6, h * 1.2);
  g.fillStyle(PAL.eye, 0.6); g.fillEllipse(x + w * 0.72, y + h * 0.28, w * 0.14, h * 0.07); g.fillStyle(PAL.iris, 1); g.fillCircle(x + w * 0.72, y + h * 0.28, w * 0.025);
  g.fillStyle(PAL.chain, 1); for (const cx of [0.18, 0.86]) g.fillRect(x + w * cx, y, 3, h * 0.4);
  g.fillStyle(PAL.rock, 1); g.fillRect(x + w * 0.12, y + h * 0.7, w * 0.76, h * 0.08); g.fillStyle(PAL.rockDark, 1); g.fillTriangle(x + w * 0.12, y + h * 0.78, x + w * 0.88, y + h * 0.78, x + w / 2, y + h * 0.98);
  g.fillStyle(PAL.crack, 0.8); g.fillRect(x + w * 0.3, y + h * 0.71, w * 0.1, 1); g.fillRect(x + w * 0.6, y + h * 0.71, w * 0.12, 1);
  g.fillStyle(PAL.fog, 0.35); g.fillEllipse(x + w / 2, y + h * 0.7, w * 0.9, h * 0.08);
}
