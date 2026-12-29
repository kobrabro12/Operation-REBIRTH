// Shared pieces for the three MYTH stages (SUNKEN ATLANTIS, YGGDRASIL, MOUNT OLYMPUS): platforms that move and
// carry whoever stands on them, platforms that come and go, water you can swim in, a notice line under the
// CAUTION banner, and a few drawing helpers in the hard-banded 16-bit look.
import { FONT } from '../config.js';

/** Hard colour bands, top to bottom (no smooth gradients): `cols` spread evenly over h. */
export function bands(g, x, y, w, h, cols) {
  const bh = h / cols.length;
  cols.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, Math.floor(y + i * bh), w, Math.ceil(bh) + 1); });
}

/** A two-colour checker dither between two bands at y (h rows), so a band edge reads as a soft 16-bit blend. */
export function dither(g, x, y, w, h, c, step = 4) {
  g.fillStyle(c, 1);
  for (let yy = 0; yy < h; yy += 2) for (let xx = (yy / 2) % 2 ? step / 2 : 0; xx < w; xx += step) g.fillRect(x + xx, y + yy, 2, 2);
}

/** Moves platform `p` by (dx, dy) and everyone standing on it with it. */
export function carry(match, p, dx, dy) {
  if (!dx && !dy) return;
  p.x1 += dx; p.x2 += dx; p.y += dy; if (p.bottom !== undefined) p.bottom += dy;
  for (const f of match.fighters) if (f.grounded && f.platform === p) { f.x += dx; f.y += dy; }
}

/** Puts platform `p` at (x1, y) keeping its width, carrying whoever stands on it. */
export function moveTo(match, p, x1, y) { carry(match, p, Math.round(x1) - p.x1, Math.round(y) - p.y); }

/**
 * Sets which platforms exist right now: `stage.platforms` becomes `list` (the main floor must stay first - the CPU
 * reads platforms[0]). Anyone standing on a platform that's gone drops into the air.
 */
export function setPlatforms(stage, match, list) {
  const gone = stage.platforms.filter((p) => !list.includes(p));
  stage.platforms = list;
  if (!match || !gone.length) return;
  for (const f of match.fighters) {
    if (f.grounded && gone.includes(f.platform)) {
      f.grounded = false; f.platform = null;
      if (['idle', 'run', 'crouch', 'land', 'taunt'].includes(f.state)) f.setState('air');
    }
  }
}

/**
 * Water: everyone below `surface(x)` is slowed, and anyone off the floor floats back up to the surface (a jump
 * out of the water is refreshed so they can climb out). Returns the fighters in the water.
 */
export function swim(match, surface, W = WATER) {
  const wet = [];
  for (const f of match.fighters) {
    if (!f.alive || f.state === 'respawn' || f.state === 'seized' || f.state === 'limit') continue;
    const s = surface(f.x);
    if (f.y <= s) { f.mythWet = 0; continue; }
    wet.push(f);
    if (!f.mythWet) { f.mythWet = 1; match.puff(f.x, s, 0xd8f4ff, 8); }
    f.vx *= W.drag; f.lx *= W.kbDrag; f.ly *= W.kbDrag;
    if (!f.grounded) {
      const deep = f.y - f.body.h * 0.5 > s;                               // over the head: rise
      f.vy = Math.min(f.vy * W.drag, W.sink) - (deep ? W.lift : W.lift * 0.4);
      if (f.y - s < 6 && f.vy < 0) f.vy *= 0.5;                            // bob at the surface
      if (f.jumpsLeft < 1) f.jumpsLeft = 1;                                  // kick out of the water
    }
  }
  return wet;
}
// how water handles: drag on movement, on knockback, the fastest you sink, how hard you float up
export const WATER = { drag: 0.93, kbDrag: 0.96, sink: 2.2, lift: 0.55 };

/** A stage hazard hitbox (hazards ignore shields and counters). */
export function hz(x1, x2, y1, y2, dmg, angle, base, growth, id, more = {}) {
  return { x1, x2, y1, y2, dmg, angle, base, growth, id, hazard: true, ...more };
}

/** The nearest living fighter to x (or null). */
export function nearest(match, x) {
  let best = null, bd = 1e9;
  for (const f of match.fighters) if (f.alive && f.state !== 'respawn') { const d = Math.abs(f.x - x); if (d < bd) { bd = d; best = f; } }
  return best;
}

/** A random living fighter's x (or `fallback`), kept between lo and hi. */
export function targetX(match, lo, hi, fallback = 0) {
  const a = match.fighters.filter((f) => f.alive && f.state !== 'respawn');
  const x = a.length ? a[Math.floor(Math.random() * a.length)].x : fallback;
  return Math.max(lo, Math.min(hi, Math.round(x)));
}

/**
 * A line of big text under the CAUTION banner (the stage's own news: THE TIDE IS RISING!, AUTUMN...): `show(text,
 * color, frames)`, `step()` every frame. Lives on the HUD camera like the banner.
 */
export class Notice {
  constructor(scene, y = 100) {
    this.t = 0;
    this.text = scene.add.text(320, y, '', { fontFamily: FONT, fontSize: '10px', color: '#ffffff', stroke: '#0a0418', strokeThickness: 4, align: 'center' })
      .setOrigin(0.5).setScrollFactor(0).setDepth(40).setVisible(false);
    scene.addUI(this.text);
  }
  /** Shows `msg` in `color` for `frames`. */
  show(msg, color = '#ffffff', frames = 150) { this.t = frames; this.text.setText(msg).setColor(color).setVisible(true).setAlpha(1); }
  /** Counts down and fades out. */
  step() { if (this.t > 0 && --this.t < 30) this.text.setAlpha(this.t / 30); if (this.t <= 0) this.text.setVisible(false); }
}

/** A background Graphics drawn in SCREEN coordinates (0..640, 0..360 at the camera's resting spot) that scrolls
 *  at `f` of the camera's speed (0 = fixed sky, 1 = with the stage). */
export function screenLayer(scene, f) {
  const g = scene.add.graphics().setScrollFactor(f); g.x = -320 * f; g.y = -260 * f; return g;
}
