// DON ELMUENO as THE LORD OF MICTLAN never touches the ground: he floats. He hovers a body's height up, bobbing on a
// slow double wave, his legs hanging limp with the toes pointing down, drifting about the arena in lazy loops on his
// side of you, leaning into the way he's going - a ghost-king gliding round his court. He sinks lower to strike
// (`low` while attacking) and settles all the way down to rest (elmuenoRest.js), for cutscenes and when he dies.
// Every part of him follows: `lift` raises the hips in joints(), so his hurt boxes, his hits and his drawing come up
// together. Under him a shadow on the floor that shrinks the higher he is, and neon motes dripping off his feet.
// Mixed in to ElmuenoBossStage (elmuenoBossStage.js) like his other topic files.
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// how high he hovers (px): drifting about, while attacking; how fast he rises / settles toward it
const HOVER = { high: 40, low: 14, ease: 0.06 };
// the bob: two slow waves (size px, speed)
const BOB = [[7, 0.05], [3, 0.13]];
// drifting: how far to his side of you he keeps, how wide his loops swing, their speed, his top speed and how fast he eases into it
const DRIFT = { keep: 150, swing: 70, speed: 0.017, max: 3.2, ease: 0.08 };
// his hanging legs (the rig's leg angles) and how quickly they go limp
const DANGLE = { t1: 0.32, s1: -0.18, t2: 0.02, s2: -0.42, k: 0.2 };
// the arena's edges he drifts between
const EDGE = 252;

/** THE LORD floats instead of walking: hover height, bob, gliding drift, limp legs, his shadow and dripping motes. */
export class ElmuenoFloat {
  /** Is he floating now (his final form, not resting / in a cutscene / dying)? */
  floating() { const B = this.boss; return this.k.form === 'lord' && !!B && !B.dying && !B.gloat && !this.rest && !this.cut; }
  /** One frame: eases his hover height toward where it should be, bobs, lets his legs hang, drips motes. */
  stepFloat(match) {
    const K = this.k, on = this.floating(), B = this.boss;
    const low = B && B.atk && B.atk.name !== 'erupt' && B.atk.name !== 'sol';                                          // (LA ERUPCIÓN keeps him up high, and its laugh lifts him higher: liftBoost)
    const want = on ? (low ? HOVER.low : HOVER.high) + (this.liftBoost || 0) + BOB.reduce((s, [a, w]) => s + Math.sin(this.t * w) * a, 0) : 0;
    this.lift = lerp(this.lift || 0, want, HOVER.ease);
    if (this.lift < 0.3 && !on) this.lift = 0;
    if (this.lift > 4) {
      const p = K.p; for (const key of ['t1', 's1', 't2', 's2']) p[key] = lerp(p[key], DANGLE[key] + Math.sin(this.t * 0.06 + (key.endsWith('2') ? 1.3 : 0)) * 0.08, DANGLE.k);
      if (match && this.t % 3 === 0 && !K.hidden) {
        const j = this.joints(), f = Math.random() < 0.5 ? j.ft1 : j.ft2, cols = this.world === 'dead' ? [0x3af0ff, 0x9a5aff] : [0xff3ab8, 0xffb84a];
        match.particles.push({ x: f.x + (Math.random() - 0.5) * 6, y: f.y, vx: (Math.random() - 0.5) * 0.3, vy: 0.5 + Math.random() * 0.6, life: 22, color: cols[(Math.random() * 2) | 0], size: 2, drag: 0.97 });
      }
    }
  }
  /**
   * Between attacks, floating: he drifts in slow loops on his side of you (never planting his feet), turns to face
   * you, holds his daggers low and leans into the way he's moving.
   */
  floatIdle(match) {
    const K = this.k, tg = this.victim(match);
    if (K.y < 0) K.y = Math.min(0, K.y + 8);
    const side = tg ? (Math.sign(K.x - tg.x) || 1) : 1;
    let tx = (tg ? tg.x : 0) + side * DRIFT.keep + Math.sin(this.t * DRIFT.speed) * DRIFT.swing;
    if (Math.abs(tx) > EDGE) tx = (tg ? tg.x : 0) - side * DRIFT.keep * 0.7;                   // (no room on his side: float over to the other)
    this.glide(clamp(tx, -EDGE, EDGE));
    this.faceTo(tg);
    this.aim('hover', 0.1);
    K.p.lean += (this.vx || 0) * K.dir * 0.006;                                                // (settles about 0.2 rad of lean at full drift)
  }
  /** Floats toward x: eased speed (so he drifts, never marches), leaning into it. Returns true once he's there. */
  glide(x, max = DRIFT.max) {
    const K = this.k, dx = x - K.x;
    this.vx = lerp(this.vx || 0, clamp(dx * 0.04, -max, max), DRIFT.ease);
    K.x = clamp(K.x + this.vx, -EDGE, EDGE);
    return Math.abs(dx) < 6;
  }
  /** His shadow on the floor under him: smaller and fainter the higher he floats. */
  drawFloatShadow(g) {
    const L = this.lift || 0; if (L < 2 || this.k.hidden) return;
    const k = clamp(1 - L / 90, 0.35, 1), x = this.k.x;
    g.fillStyle(0x000000, 0.35 * k); g.fillEllipse(x, -2, 58 * k, 9 * k);
    g.fillStyle(this.world === 'dead' ? 0x3af0ff : 0xff3ab8, 0.12 * k); g.fillEllipse(x, -2, 80 * k, 12 * k);
  }
}
