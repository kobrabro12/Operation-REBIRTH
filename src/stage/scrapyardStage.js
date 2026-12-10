// "THE SCRAPYARD": LIMIT's home - a junkyard at night under the Neon District's overpass. The main floor is a row of
// crushed cars stacked into a wall; a wrecked car roof on the left and a stack of tyres on the right to jump through,
// and the crane's girder up top. Floodlights, neon on the overpass, smog over a sodium-orange skyline.
// Hazards (HazardCycle): THE CRUSHER (a hydraulic press slams down on one side), THE MAGNET (the crane's
// electromagnet sweeps across, lifting fighters and dropping scrap), LOOSE BLADE (a giant saw blade breaks loose and
// rolls across the floor). Every bit of art is drawn in code from `SY`.
import { sfx } from '../audio/sfx.js';
import { HazardCycle } from './hazardCycle.js';

// the palette: night smog, sodium light, rust, car paint, neon
export const SY = {
  sky: [0x0c0818, 0x140c22, 0x1e1028, 0x2a142c, 0x3a1a2c, 0x50222a, 0x6a2e26, 0x8a4022],
  smog: 0xc86a2a, city: 0x1a1020, cityLit: 0xffb84a, over: 0x221a2a, overLit: 0x3a2e44,
  neon: [0xff2a6a, 0x2ae8ff, 0xffd23f], rust: [0xc8743a, 0x9a4a22, 0x6a2e14, 0x3a1808], steel: [0xd8dce6, 0xa0a6b8, 0x5e6474, 0x2a2e38],
  cars: [[0x7a3230, 0x3e1a1a], [0x34506a, 0x1a2a3e], [0x7e6a36, 0x443818], [0x3e5e36, 0x1e3018], [0x6a6660, 0x3a3834], [0x4e3a5e, 0x281e34]],   // (faded, grimy paint)
  glass: 0x2a3a4a, glassLit: 0x6a8aa8, tyre: 0x1a1a20, tyreLit: 0x3a3a44, ink: 0x08060c, flood: 0xfff0b0, spark: [0xfff0a0, 0xffc83a, 0xff8a2a],
};
// THE CRUSHER: how wide, how long it warns, how fast it falls, how long it stays down, its hit
const CRUSH = { w: 120, warn: 70, fall: 10, hold: 40, rise: 50, hit: { dmg: 18, angle: 50, base: 6.0, growth: 5.4 } };
// THE MAGNET: how fast it crosses, how high it rides, how hard it lifts (up to `reach` below it), the scrap it drops
const MAG = { speed: 2.2, y: -250, reach: 220, lift: 0.62, every: 34, scrap: { dmg: 7, angle: 70, base: 3.6, growth: 3.4 } };
// LOOSE BLADE: its size, speed, the warning, its hit
const BLADE = { r: 26, speed: 5.4, warn: 60, hit: { dmg: 13, angle: 60, base: 5.0, growth: 4.8 } };

/** THE SCRAPYARD: LIMIT's junkyard stage - a wall of crushed cars, two ledges and a girder, with THE CRUSHER, THE MAGNET and LOOSE BLADE. */
export class ScrapyardStage {
  constructor(scene) {
    this.scene = scene;
    this.platforms = [
      { x1: -270, x2: 270, y: 0, solid: true, bottom: 70 },          // the wall of crushed cars
      { x1: -200, x2: -96, y: -86, solid: false },                     // a wrecked car roof
      { x1: 96, x2: 196, y: -86, solid: false },                       // a stack of tyres
      { x1: -58, x2: 58, y: -172, solid: false },                      // the crane's girder
    ];
    this.spawns = [{ x: -150, y: 0 }, { x: 150, y: 0 }, { x: -50, y: 0 }, { x: 50, y: 0 }];
    this.hazardsOn = true;
    this.music = 'bgm_scrapyard';
    this.t = 0; this.sparks = [];
    this.cycle = new HazardCycle(this, ['crusher', 'magnet', 'blade'], { color: '#ffb84a', stroke: '#1a0804', gap: 640 });
  }

  // ---------------------------------------------------------------- drawing (built once)
  /** The yard: smog sky, skyline, the neon overpass, junk heaps and a crane far off (parallax), the floodlights, the
   *  wall of crushed cars, the car roof, the tyres and the girder. */
  draw(worldLayer, bgLayer) {
    const s = this.scene;
    const sky = s.add.graphics().setScrollFactor(0);
    SY.sky.forEach((c, i) => { sky.fillStyle(c, 1); sky.fillRect(-400, -60 + i * 50, 1440, 51); });
    sky.fillStyle(SY.sky[SY.sky.length - 1], 1); sky.fillRect(-400, -60 + SY.sky.length * 50, 1440, 400);
    for (let i = 0; i < 40; i++) { sky.fillStyle(0xffffff, 0.25 + (i % 3) * 0.15); sky.fillRect((i * 97) % 640, (i * 53) % 120, 1, 1); }   // a few stars through the smog
    bgLayer.push(sky);
    const city = s.add.graphics().setScrollFactor(0.15);                  // the skyline, sodium-lit
    for (let i = 0; i < 26; i++) {
      const w = 22 + (i * 37) % 30, h = 50 + (i * 61) % 110, x = -200 + i * 42;
      city.fillStyle(SY.city, 1); city.fillRect(x, 300 - h, w, h + 100);
      for (let wy = 300 - h + 6; wy < 296; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 5) if ((wx * 7 + wy * 13 + i) % 5 === 0) { city.fillStyle(SY.cityLit, 0.7); city.fillRect(wx, wy, 2, 3); }
    }
    city.fillStyle(SY.smog, 0.18); city.fillRect(-300, 240, 1400, 80);
    bgLayer.push(city);
    const over = s.add.graphics().setScrollFactor(0.35);                  // the overpass and its neon
    over.fillStyle(SY.over, 1); over.fillRect(-300, 150, 1400, 26);
    over.fillStyle(SY.overLit, 1); over.fillRect(-300, 150, 1400, 3);
    for (let x = -260; x < 1100; x += 150) { over.fillStyle(SY.over, 1); over.fillRect(x, 176, 18, 200); over.fillStyle(SY.overLit, 1); over.fillRect(x, 176, 3, 200); }
    [[40, 'SCRAP', 0], [330, 'OPEN 24H', 1], [620, 'CASH 4 CARS', 2]].forEach(([x, , c]) => {   // neon signs (bars of light)
      over.fillStyle(SY.ink, 1); over.fillRect(x, 124, 70, 22);
      over.fillStyle(SY.neon[c], 0.9); over.fillRect(x + 4, 128, 62, 3); over.fillRect(x + 4, 137, 40, 3);
      over.fillStyle(SY.neon[c], 0.2); over.fillRect(x - 4, 120, 78, 30);
    });
    bgLayer.push(over);
    const heaps = s.add.graphics().setScrollFactor(0.6);                  // junk heaps and the crane
    for (let i = 0; i < 9; i++) {
      const x = -220 + i * 120, w = 140 + (i * 53) % 80, h = 40 + (i * 29) % 50;
      heaps.fillStyle(0x1e1420, 1); heaps.fillTriangle(x - w / 2, 330, x + w / 2, 330, x + ((i % 3) - 1) * 20, 330 - h);
      for (let k = 0; k < 6; k++) { heaps.fillStyle(SY.rust[(i + k) % 4], 0.5); heaps.fillRect(x - w / 4 + k * 9, 320 - (k * 7) % (h - 6), 6, 3); }
    }
    heaps.fillStyle(0x2a1e2a, 1); heaps.fillRect(470, 120, 8, 220); heaps.fillRect(380, 116, 200, 6);           // the crane: mast and jib
    for (let x = 384; x < 576; x += 10) { heaps.fillStyle(0x2a1e2a, 1); heaps.fillTriangle(x, 122, x + 10, 122, x + 5, 130); }
    heaps.fillStyle(0xff2a2a, 1); heaps.fillRect(574, 112, 3, 3);
    bgLayer.push(heaps);
    this.lightG = s.add.graphics().setScrollFactor(0.8); bgLayer.push(this.lightG);   // floodlight cones (animated)

    // the wall of crushed cars
    const g = s.add.graphics(), P = this.platforms[0];
    g.fillStyle(SY.ink, 1); g.fillRect(P.x1 - 3, -3, P.x2 - P.x1 + 6, P.bottom + 6);
    let k = 0;
    for (let row = 0; row < 3; row++) {
      const y = row * 23, off = row % 2 ? 22 : 0;
      for (let x = P.x1 + off - (row % 2 ? 44 : 0); x < P.x2; x += 44) {
        const x1 = Math.max(P.x1, x), x2 = Math.min(P.x2, x + 44); if (x2 - x1 < 4) continue;
        this.crushedCar(g, x1, y, x2 - x1, 23, SY.cars[(k++ * 5 + row) % SY.cars.length], k);
      }
    }
    g.fillStyle(0x1a0e10, 0.28); g.fillRect(P.x1, 0, P.x2 - P.x1, P.bottom);                       // smog and grime over the lot
    g.fillStyle(0x08060c, 0.3); g.fillRect(P.x1, P.bottom - 24, P.x2 - P.x1, 24);                  // the bottom row in shadow
    g.fillStyle(SY.steel[2], 1); g.fillRect(P.x1, -2, P.x2 - P.x1, 3);                        // a steel lip on top
    g.fillStyle(SY.steel[0], 1); g.fillRect(P.x1, -2, P.x2 - P.x1, 1);
    for (let x = P.x1 + 8; x < P.x2; x += 36) { g.fillStyle(SY.rust[1], 1); g.fillRect(x, -1, 4, 2); }   // rust on it
    worldLayer.push(g);
    // the wrecked car roof
    const c = s.add.graphics(), R = this.platforms[1], cw = R.x2 - R.x1;
    c.fillStyle(SY.ink, 1); c.fillRect(R.x1 - 2, R.y - 3, cw + 4, 16);
    c.fillStyle(SY.cars[1][0], 1); c.fillRect(R.x1, R.y - 1, cw, 6); c.fillStyle(SY.cars[1][1], 1); c.fillRect(R.x1, R.y + 5, cw, 6);
    c.fillStyle(SY.glass, 1); c.fillRect(R.x1 + 10, R.y + 5, 24, 5); c.fillRect(R.x1 + cw - 34, R.y + 5, 24, 5);
    c.fillStyle(SY.glassLit, 1); c.fillRect(R.x1 + 12, R.y + 5, 6, 1);
    c.fillStyle(0xffffff, 0.5); c.fillRect(R.x1 + 4, R.y - 1, cw - 8, 1);
    for (const x of [R.x1 + 8, R.x2 - 12]) { c.fillStyle(SY.rust[2], 1); c.fillRect(x, R.y + 11, 4, 40); }   // the props it sits on
    worldLayer.push(c);
    // the stack of tyres
    const t = s.add.graphics(), T = this.platforms[2];
    for (let i = 0; i < 4; i++) {
      const x = T.x1 + 4 + i * 24, y = T.y;
      t.fillStyle(SY.ink, 1); t.fillRect(x - 1, y - 3, 24, 12);
      t.fillStyle(SY.tyre, 1); t.fillRect(x, y - 2, 22, 10); t.fillStyle(SY.tyreLit, 1); t.fillRect(x, y - 2, 22, 2);
      t.fillStyle(SY.ink, 1); t.fillRect(x + 8, y + 1, 6, 4);
      t.fillStyle(SY.tyre, 1); t.fillRect(x + 3, y + 8, 16, 44); t.fillStyle(SY.tyreLit, 1); for (let yy = y + 12; yy < y + 52; yy += 9) t.fillRect(x + 3, yy, 16, 2);
    }
    worldLayer.push(t);
    // the girder, hung off the crane
    const gr = s.add.graphics(), G = this.platforms[3];
    gr.fillStyle(SY.ink, 1); gr.fillRect(G.x1 - 2, G.y - 3, G.x2 - G.x1 + 4, 12);
    gr.fillStyle(0xe8b818, 1); gr.fillRect(G.x1, G.y - 1, G.x2 - G.x1, 8);
    for (let x = G.x1; x < G.x2; x += 10) { gr.fillStyle(SY.ink, 1); gr.fillTriangle(x, G.y + 7, x + 5, G.y - 1, x + 10, G.y + 7); }
    gr.fillStyle(SY.steel[2], 1); gr.fillRect(G.x1 + 10, G.y - 200, 2, 197); gr.fillRect(G.x2 - 12, G.y - 200, 2, 197);   // its cables
    worldLayer.push(gr);
    this.hzG = s.add.graphics(); worldLayer.push(this.hzG);
    this.cycle.makeBanner(s);
  }

  /** One crushed car in the wall: a slab in its paint, its shadow, a crumpled window strip, a wheel rim, dents, rust. */
  crushedCar(g, x, y, w, h, [paint, dark], k) {
    g.fillStyle(dark, 1); g.fillRect(x, y, w, h);
    g.fillStyle(paint, 1); g.fillRect(x + 1, y + 1, w - 2, h - 8);
    g.fillStyle(SY.glass, 1); g.fillRect(x + 4, y + 6 + (k % 3), w - 10, 4);
    g.fillStyle(SY.glassLit, 1); g.fillRect(x + 5, y + 6 + (k % 3), 4, 1);
    if (k % 2) { g.fillStyle(SY.steel[1], 1); g.fillRect(x + w - 12, y + h - 8, 7, 6); g.fillStyle(SY.ink, 1); g.fillRect(x + w - 10, y + h - 6, 3, 2); }
    g.fillStyle(SY.rust[1], 0.8); g.fillRect(x + (k * 7) % Math.max(1, w - 6), y + h - 6, 5, 3);
    g.fillStyle(SY.rust[2], 0.7); g.fillRect(x + (k * 13) % Math.max(1, w - 3), y + 2, 2, h - 6);                // a rust streak running down
    g.fillStyle(0x000000, 0.22); g.fillRect(x + (k * 5) % Math.max(1, w - 10), y + 2 + (k % 4), 8, 3);           // a dent
    g.fillStyle(0x1a1010, 0.35); g.fillRect(x, y + h - 8, w, 8);                                                 // grime along the crease
    if (k % 3 === 0) { g.fillStyle(SY.steel[2], 1); g.fillRect(x + 2, y + h - 9, w - 4, 1); }                  // a crushed bumper line
    g.fillStyle(SY.ink, 1); g.fillRect(x, y, 1, h); g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, w, 1);
  }

  // ---------------------------------------------------------------- every frame
  /** Floodlights sweeping, sparks from a cutting torch somewhere in the heaps, then the hazards. */
  step(match) {
    this.t++;
    const L = this.lightG; L.clear();
    for (const [x0, ph] of [[90, 0], [560, 2.1]]) {                       // two floodlights sweeping
      const a = Math.sin(this.t * 0.012 + ph) * 0.5, len = 380;
      L.fillStyle(SY.flood, 0.06); L.fillTriangle(x0, 60, x0 + Math.sin(a - 0.18) * len, 60 + Math.cos(a - 0.18) * len, x0 + Math.sin(a + 0.18) * len, 60 + Math.cos(a + 0.18) * len);
      L.fillStyle(SY.flood, 1); L.fillRect(x0 - 4, 56, 8, 5);
    }
    if (this.t % 90 < 30 && this.t % 3 === 0) this.sparks.push({ x: 300 + (this.t % 7), y: 250, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, life: 20 });
    this.sparks = this.sparks.filter((p) => { p.x += p.vx; p.y += p.vy; p.vy += 0.2; p.life--; L.fillStyle(SY.spark[p.life % 3], 1); L.fillRect(p.x, p.y, 2, 2); return p.life > 0; });
    this.hzG.clear();
    return this.cycle.run(match, []);
  }

  // ---------------------------------------------------------------- THE CRUSHER
  /** Picks a side for the press. */
  start_crusher(match, h) { h.title = 'THE CRUSHER!'; h.x = (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 120); h.y = -340; }
  /** The press: red lights and its shadow on the floor (`warn`), then it slams down (`fall`), holds, and hauls back up.
   *  It hits anyone under it as it lands and squashes for the first frames it's down. */
  step_crusher(match, h, out) {
    const g = this.hzG, W = CRUSH.w, t = h.t, x1 = h.x - W / 2, top = -360;
    const down = CRUSH.warn + CRUSH.fall, up = down + CRUSH.hold;
    let y;                                                                 // the press's bottom edge
    if (t < CRUSH.warn) y = -230 + Math.sin(t * 0.4) * 2;
    else if (t < down) y = -230 + (t - CRUSH.warn) / CRUSH.fall * 230;
    else if (t < up) y = 0;
    else y = -(t - up) / CRUSH.rise * 230;
    if (t < down) {                                                        // its shadow on the floor, and the warning lights
      g.fillStyle(0x000000, 0.25 + 0.2 * (t % 10 < 5)); g.fillRect(x1, -6, W, 6);
      g.fillStyle(0xff2a2a, t % 10 < 5 ? 1 : 0.3); g.fillRect(x1 + 4, y - 30, 6, 6); g.fillRect(x1 + W - 10, y - 30, 6, 6);
    }
    g.fillStyle(SY.steel[3], 1); g.fillRect(h.x - 10, top, 20, y - top - 40);                 // the piston
    g.fillStyle(SY.steel[1], 1); g.fillRect(h.x - 6, top, 4, y - top - 40);
    g.fillStyle(SY.ink, 1); g.fillRect(x1 - 2, y - 42, W + 4, 44);                           // the head
    g.fillStyle(0xe8b818, 1); g.fillRect(x1, y - 40, W, 40);
    for (let x = x1; x < x1 + W; x += 16) { g.fillStyle(SY.ink, 1); g.fillTriangle(x, y - 40, x + 8, y - 40, x, y - 32); g.fillTriangle(x + 8, y - 8, x + 16, y - 8, x + 16, y); }   // hazard stripes
    g.fillStyle(SY.steel[2], 1); g.fillRect(x1, y - 6, W, 6);
    if (t === CRUSH.warn) sfx('whoosh', 0.6, 0.6);
    if (t === down) { sfx('bighit', 0.9, 0.5); sfx('clang', 0.7, 0.5); match.shake(12, 14); for (let i = 0; i < 14; i++) match.particles.push({ x: x1 + Math.random() * W, y: -2, vx: (Math.random() - 0.5) * 6, vy: -Math.random() * 4, life: 24, color: SY.spark[i % 3], size: 2, grav: 0.2, drag: 0.95 }); }
    if (t >= down - 3 && t < down + 6) out.push({ x1, x2: x1 + W, y1: y - 40, y2: y + 2, ...CRUSH.hit, dirX: 0, id: 'crush' + h.id, hazard: true, radial: true });
    return t > up + CRUSH.rise;
  }

  // ---------------------------------------------------------------- THE MAGNET
  /** The crane's electromagnet comes in from one side. */
  start_magnet(match, h) { h.title = 'THE MAGNET!'; h.side = Math.random() < 0.5 ? -1 : 1; h.x = -h.side * 520; h.drops = 0; }
  /** The magnet crosses overhead, crackling: fighters below it within `reach` are lifted toward it (less the further
   *  down they are), and every `every` frames it lets go of a piece of scrap that falls and hits. */
  step_magnet(match, h, out) {
    const g = this.hzG, y = MAG.y;
    h.x += h.side * MAG.speed;
    g.fillStyle(SY.steel[3], 1); g.fillRect(h.x - 1, y - 200, 2, 170);                       // its cable
    g.fillStyle(SY.ink, 1); g.fillRect(h.x - 32, y - 32, 64, 28);
    g.fillStyle(SY.steel[2], 1); g.fillRect(h.x - 30, y - 30, 60, 24); g.fillStyle(SY.steel[0], 1); g.fillRect(h.x - 30, y - 30, 60, 3);
    g.fillStyle(0xe8323a, 1); g.fillRect(h.x - 30, y - 10, 60, 4);
    if (h.t % 4 < 2) { g.lineStyle(1, 0x7ad8ff, 0.8); for (let i = 0; i < 3; i++) { const x = h.x - 24 + i * 24; g.lineBetween(x, y - 6, x + (Math.random() - 0.5) * 16, y + 14); } g.lineStyle(0); }
    g.fillStyle(0x7ad8ff, 0.06); g.fillTriangle(h.x - 30, y - 6, h.x + 30, y - 6, h.x, y + MAG.reach);
    for (const f of match.fighters) {
      if (!f.alive || f.state === 'respawn' || f.isIntangible?.()) continue;
      const dx = Math.abs(f.x - h.x), dy = f.y - y;
      if (dx < 40 && dy > 0 && dy < MAG.reach) { const k = 1 - dy / MAG.reach; f.vy -= MAG.lift * k + 0.42; f.vx += (h.x - f.x) * 0.01; if (f.grounded) f.vy = Math.min(f.vy, -3); }
    }
    if (h.t % 50 === 0) sfx('buzz', 0.35, 1.2);
    if (h.t % MAG.every === 0 && Math.abs(h.x) < 300) (h.scrap = h.scrap || []).push({ x: h.x, y: y + 4, vy: 0, id: ++h.drops, k: h.drops % SY.cars.length });
    h.scrap = (h.scrap || []).filter((p) => {
      p.vy = Math.min(9, p.vy + 0.4); p.y += p.vy;
      const [paint, dark] = SY.cars[p.k];
      g.fillStyle(SY.ink, 1); g.fillRect(p.x - 9, p.y - 7, 18, 14); g.fillStyle(paint, 1); g.fillRect(p.x - 8, p.y - 6, 16, 8); g.fillStyle(dark, 1); g.fillRect(p.x - 8, p.y + 2, 16, 4);
      out.push({ x1: p.x - 9, x2: p.x + 9, y1: p.y - 7, y2: p.y + 7, ...MAG.scrap, dirX: 0, id: 'scrap' + h.id + ':' + p.id, hazard: true });
      if (p.y > -4 && Math.abs(p.x) < 272) { sfx('clang', 0.4, 0.8); match.puff?.(p.x, -2, 0x8a7e6a, 4); return false; }
      return p.y < 340;
    });
    return Math.abs(h.x) > 540 && !h.scrap.length;
  }

  // ---------------------------------------------------------------- LOOSE BLADE
  /** A giant saw blade breaks loose from one side. */
  start_blade(match, h) { h.title = 'LOOSE BLADE!\nJUMP!'; h.side = Math.random() < 0.5 ? -1 : 1; h.x = h.side * 300; }
  /** It spins in its mount at the edge throwing sparks (`warn`), then rolls across the whole floor and off the other
   *  side - jump over it. */
  step_blade(match, h, out) {
    const g = this.hzG, r = BLADE.r, y = -r - 1;
    if (h.t >= BLADE.warn) h.x -= h.side * BLADE.speed;
    if (h.t === BLADE.warn) sfx('saw', 0.8, 0.8);
    if (h.t > BLADE.warn && h.t % 10 === 0) sfx('saw', 0.4, 1.1);
    const a = h.t * 0.5 * -h.side;
    g.fillStyle(SY.ink, 1); g.fillCircle(h.x, y, r + 2);
    g.fillStyle(SY.steel[1], 1); g.fillCircle(h.x, y, r);
    for (let i = 0; i < 16; i++) {                                         // the teeth
      const q = a + i * Math.PI / 8, c = Math.cos(q), s = Math.sin(q);
      g.fillStyle(SY.steel[0], 1); g.fillTriangle(h.x + c * r, y + s * r, h.x + Math.cos(q + 0.3) * r, y + Math.sin(q + 0.3) * r, h.x + c * (r + 6), y + s * (r + 6));
    }
    g.fillStyle(SY.steel[2], 1); g.fillCircle(h.x, y, r * 0.45); g.fillStyle(SY.ink, 1); g.fillCircle(h.x, y, 4);
    for (let i = 0; i < 3; i++) { const q = a + i * 2.09; g.fillStyle(SY.steel[3], 1); g.fillRect(h.x + Math.cos(q) * r * 0.7 - 2, y + Math.sin(q) * r * 0.7 - 2, 4, 4); }
    if (h.t % 2 === 0) match.particles.push({ x: h.x + h.side * r * 0.6, y: -2, vx: h.side * (2 + Math.random() * 3), vy: -1 - Math.random() * 3, life: 18, color: SY.spark[h.t % 3], size: 2, grav: 0.2, drag: 0.95 });
    if (h.t >= BLADE.warn) out.push({ x1: h.x - r, x2: h.x + r, y1: y - r, y2: y + r, ...BLADE.hit, dirX: -h.side, id: 'blade' + h.id, hazard: true });
    return h.t > BLADE.warn && Math.abs(h.x) > 640;
  }
}

/** The select screen's miniature: the smog sky, the overpass with a neon bar, a heap, the wall of crushed cars. */
export function drawScrapyardPreview(g, x, y, w, h) {
  const bh = Math.ceil(h / SY.sky.length);
  SY.sky.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, y + i * bh, w, Math.min(bh, h - i * bh)); });
  g.fillStyle(SY.over, 1); g.fillRect(x, y + h * 0.36, w, h * 0.07);
  g.fillStyle(SY.neon[0], 1); g.fillRect(x + w * 0.1, y + h * 0.31, w * 0.18, 2); g.fillStyle(SY.neon[1], 1); g.fillRect(x + w * 0.6, y + h * 0.31, w * 0.2, 2);
  g.fillStyle(0x1e1420, 1); g.fillTriangle(x, y + h * 0.75, x + w * 0.5, y + h * 0.75, x + w * 0.2, y + h * 0.5); g.fillTriangle(x + w * 0.45, y + h * 0.75, x + w, y + h * 0.75, x + w * 0.75, y + h * 0.48);
  const cw = w * 0.84 / 6, top = y + h * 0.72;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const [p, d] = SY.cars[(i * 5 + r) % SY.cars.length]; g.fillStyle(d, 1); g.fillRect(x + w * 0.08 + i * cw, top + r * h * 0.08, cw - 1, h * 0.08 - 1); g.fillStyle(p, 1); g.fillRect(x + w * 0.08 + i * cw, top + r * h * 0.08, cw - 1, h * 0.05); }
  g.fillStyle(0xe8b818, 1); g.fillRect(x + w * 0.42, y + h * 0.5, w * 0.16, 2);
}
