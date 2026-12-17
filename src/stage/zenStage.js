// ZEN GARDEN (`zen-garden`): a peaceful stone garden on a floating terrace above a sea of mist at dawn - and a
// tournament-legal stage: NO HAZARDS, a flat main floor with clean ledges, two side slabs and a top platform in the
// classic three-platform layout (`ZEN`). Everything that moves is scenery only.
// - The floor (`paintFloor`): a raked gravel garden seen a little from above (rake lines, rings round mossy stones -
//   `paintGravel`, which can be drawn part way for the opening's rake), a pond with koi (`drawLive`), two stone lanterns
//   that glow, a bamboo deer-scarer by the pond that fills, tips and knocks (`SCARER`, sound zen_tok), a wooden edge, a
//   cut-stone wall and a floating rock underneath with moss, roots and a little waterfall pouring off the front.
// - The platforms: two floating mossy stone slabs and, on top, the beam of a red gate standing behind the garden.
// - Behind: dawn bands, a rising sun, three layers of misty mountains with a pagoda, drifting cloud streaks, cranes
//   flying by, a sea of mist below; a maple (red) and a cherry (pink) behind the garden, bamboo at the far edges, and
//   leaves and petals drifting across (`leaves`).
// - THE OPENING (`startIntro` / `introStep` / `skipIntro` / `introCam`, like THE UNDERGROUND's - MatchScene runs it
//   before the countdown, not in training / the title demo / the sim; a fresh press skips; `holdMusic`): `OPEN` -
//   still (close on the pond in the dark: one drop falls from a bamboo leaf, rings spread, 静 STILLNESS), wake (the
//   camera draws back while an unseen rake draws the gravel's lines, the lanterns light one by one, the sun rises, the
//   flute begins), gust (wind - a storm of leaves and petals, cranes, a stroke of ink across the screen with the
//   stage's name), arrive (each fighter appears out of a swirl of petals).
// Music `bgm_zen_garden` ("Still Water", tools/audio/zen_music.py: bamboo flute, koto, a sho-like drone, water).
import { FONT, VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { settings } from '../settings.js';
import { JP_FONT } from '../fighters/jpVoice.js';

// the layout: main floor ends, the two side slabs [x1, x2, y], the top platform (the gate's beam)
export const ZEN = { main: [-232, 232], side: [[-152, -66, -88], [66, 152, -88]], top: [-50, 50, -166], bottom: 84 };
// colours
const PAL = {
  sky: [0x2b2452, 0x3d2f68, 0x573b7a, 0x7a4a86, 0xa45e8a, 0xcc7a88, 0xe89c88, 0xf4be8c, 0xf8d8a0, 0xfbe8bc],
  sun: 0xfff1cc, mtn: [0xb89ab8, 0x92739c, 0x6a5280], mist: 0xf2e2dc,
  gravel: 0xe8e0d0, gravelD: 0xc8bca8, gravelL: 0xf8f2e6, wood: 0x5a3a24, woodL: 0xa07850, stone: 0x8a8478, stoneD: 0x5e5a52, stoneL: 0xb4ae9e,
  moss: 0x5e8a3a, mossD: 0x3e6228, mossL: 0x8ab84e, rock: 0x4a4250, rockD: 0x2e2838, water: 0x3a6a7a, waterL: 0x7ab0b8,
  red: 0xc8382a, redD: 0x8a2018, redL: 0xe86a48, maple: [0xc83a2a, 0xe0582e, 0xf08a3a, 0x9a2a22], sakura: [0xf2b8c8, 0xf8d4de, 0xe090a8, 0xffffff],
  bamboo: 0x6a9a4a, bambooD: 0x4a7232, ink: 0x14101a,
};
// the deer-scarer: frames to fill, to tip and knock, to rise back
const SCARER = { fill: 600, tip: 10, rise: 50, x: 118, y: -14 };
// THE OPENING (frames of each phase)
const OPEN = { still: 150, wake: 190, gust: 150, arrive: 90 };
// where the pond and stones are (heart of the garden)
const POND = { x: 34, y: -9, rx: 64, ry: 6.5 };
const STONES = [[-168, -8, 16], [-92, -11, 9], [174, -9, 13]];

const lerp = (a, b, k) => a + (b - a) * k;
const io = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };

/** ZEN GARDEN: a still, tournament-legal stage with a dawn garden that breathes, and its own opening. */
export class ZenStage {
  constructor(scene) {
    this.scene = scene;
    const [x1, x2] = ZEN.main;
    this.platforms = [
      { x1, x2, y: 0, solid: true, bottom: ZEN.bottom },
      ...ZEN.side.map(([a, b, y]) => ({ x1: a, x2: b, y, solid: false })),
      { x1: ZEN.top[0], x2: ZEN.top[1], y: ZEN.top[2], solid: false },
    ];
    this.spawns = [{ x: -150, y: 0 }, { x: 150, y: 0 }, { x: -55, y: 0 }, { x: 55, y: 0 }];
    this.hazardsOn = true;
    this.music = 'bgm_zen_garden';
    this.holdMusic = true;                                      // (the opening starts the flute itself)
    this.t = 0;
    this.leaves = []; this.ripples = []; this.cranes = null;
    this.scarer = { t: 0, a: 0 };
    this.rakeX = ZEN.main[1]; this.lit = [1, 1]; this.sunK = 1;
  }

  // ---------------------------------------------------------------- drawing
  /** Builds the sky, mountains, garden, gate and platforms once, and the layers that move. */
  draw(worldLayer, bgLayer) {
    const s = this.scene;
    const sky = s.add.graphics().setScrollFactor(0);
    PAL.sky.forEach((c, i) => { sky.fillStyle(c, 1); sky.fillRect(0, i * 26 - 4, VIEW_W, 27); });
    sky.fillStyle(PAL.sky[PAL.sky.length - 1], 1); sky.fillRect(0, PAL.sky.length * 26 - 4, VIEW_W, VIEW_H);
    bgLayer.push(sky);
    this.sunG = s.add.graphics().setScrollFactor(0.03); bgLayer.push(this.sunG);
    this.cloudG = s.add.graphics().setScrollFactor(0.08); bgLayer.push(this.cloudG);
    [0.08, 0.14, 0.22].forEach((sf, i) => { const m = s.add.graphics().setScrollFactor(sf); this.paintMountains(m, i); bgLayer.push(m); });
    this.craneG = s.add.graphics().setScrollFactor(0.25); bgLayer.push(this.craneG);
    this.mistG = s.add.graphics().setScrollFactor(0.4); bgLayer.push(this.mistG);
    this.dawnG = s.add.graphics().setScrollFactor(0); bgLayer.push(this.dawnG);   // (the opening's darkness over the sky)

    const back = s.add.graphics();
    this.paintBack(back);
    worldLayer.push(back);
    this.glowG = s.add.graphics().setBlendMode(Phaser.BlendModes.ADD); worldLayer.push(this.glowG);
    const floor = s.add.graphics();
    this.paintFloor(floor);
    worldLayer.push(floor);
    this.rakeG = s.add.graphics(); this.paintGravel(this.rakeG, ZEN.main[1]); worldLayer.push(this.rakeG);
    this.liveG = s.add.graphics(); worldLayer.push(this.liveG);
    const plats = s.add.graphics(); this.paintPlatforms(plats); worldLayer.push(plats);
    this.leafG = s.add.graphics(); worldLayer.push(this.leafG);
    this.animate();
  }

  /** One of the three mountain layers (screen coordinates): jagged ridges, mist in the valleys; a pagoda on the middle one. */
  paintMountains(g, i) {
    const base = [196, 222, 250][i], h = [70, 62, 46][i], col = PAL.mtn[i], seed = [3, 7, 11][i];
    g.fillStyle(col, 1);
    const pts = [{ x: -120, y: VIEW_H + 40 }];
    for (let x = -120; x <= VIEW_W + 120; x += 12) {
      const y = base - h * (0.45 + 0.35 * Math.sin(x * 0.011 + seed) + 0.2 * Math.sin(x * 0.037 + seed * 2)) - ((x * 7 + seed * 13) % 9);
      pts.push({ x, y });
    }
    pts.push({ x: VIEW_W + 120, y: VIEW_H + 40 });
    g.fillPoints(pts, true);
    g.fillStyle(PAL.mist, 0.28 - i * 0.06); g.fillRect(-120, base - 8, VIEW_W + 240, 10); g.fillRect(-120, base + 8, VIEW_W + 240, 6);
    if (i === 1) {                                                                           // a pagoda on the ridge
      const px = 140, py = base - h * 0.82;
      g.fillStyle(PAL.mtn[2], 1);
      for (let k = 0; k < 5; k++) { const w = 26 - k * 4, y = py - k * 9; g.fillRect(px - w / 2 + 3, y - 5, w - 6, 6); g.fillTriangle(px - w / 2 - 3, y - 4, px + w / 2 + 3, y - 4, px, y - 9); }
      g.fillRect(px - 1, py - 56, 2, 12);
    }
  }

  /** Behind the garden (world): bamboo at the far edges, the maple and the cherry, the red gate whose beam is the top platform. */
  paintBack(g) {
    for (const side of [-1, 1]) {                                                            // bamboo groves
      for (let k = 0; k < 7; k++) {
        const x = side * (262 + k * 11 + (k % 2) * 4), top = -300 + (k * 37) % 80;
        g.fillStyle(k % 2 ? PAL.bambooD : PAL.bamboo, 0.9); g.fillRect(x - 3, top, 6, 340 - top);
        g.fillStyle(PAL.bambooD, 1); for (let y = top + 20; y < 40; y += 34) g.fillRect(x - 4, y, 8, 2);
        g.fillStyle(PAL.mossL, 0.8); for (let j = 0; j < 4; j++) { const y = top + 10 + j * 50; g.fillTriangle(x, y, x + side * 22, y - 6, x + side * 18, y + 2); }
      }
    }
    const tree = (x, cols, sz) => {                                                          // a tree: trunk and a cloud of leaves
      g.fillStyle(0x3a2420, 1); g.fillTriangle(x - 10, 0, x + 10, 0, x + 2, -120); g.fillRect(x - 4, -150, 8, 150);
      g.lineStyle(6, 0x3a2420, 1); g.lineBetween(x, -110, x - 50 * Math.sign(x), -180); g.lineBetween(x, -130, x + 34 * Math.sign(x), -200);
      for (let k = 0; k < 26; k++) {
        const a = k * 2.4, r = (k * 17) % sz, cx = x + Math.cos(a) * r * 1.3, cy = -190 + Math.sin(a) * r * 0.55;
        g.fillStyle(cols[k % cols.length], 0.92); g.fillCircle(cx, cy, 16 + (k * 7) % 12);
      }
    };
    tree(-196, PAL.maple, 70); tree(206, PAL.sakura, 64);
    // THE GATE: two pillars standing on the garden, a lower beam, and the top beam (the top platform)
    const [x1, x2, ty] = ZEN.top;
    for (const x of [x1 + 6, x2 - 6]) { g.fillStyle(PAL.redD, 1); g.fillRect(x - 6, ty, 12, -ty - 14); g.fillStyle(PAL.red, 1); g.fillRect(x - 4, ty, 7, -ty - 14); g.fillStyle(PAL.ink, 1); g.fillRect(x - 8, -24, 16, 12); }
    g.fillStyle(PAL.red, 1); g.fillRect(x1 - 4, ty + 28, x2 - x1 + 8, 7); g.fillStyle(PAL.redD, 1); g.fillRect(x1 - 4, ty + 33, x2 - x1 + 8, 2);
    g.fillStyle(PAL.ink, 1); g.fillRect(-10, ty + 10, 20, 18); g.fillStyle(0xd8b060, 1); g.fillRect(-7, ty + 13, 14, 12);   // (the name plaque)
  }

  /** The garden floor: the gravel's base, the pond, mossy stones, the lanterns, the wooden edge, the wall and the rock under it. */
  paintFloor(g) {
    const [x1, x2] = ZEN.main, top = -20;
    g.fillStyle(PAL.gravelD, 1); g.fillRect(x1, top, x2 - x1, -top);
    g.fillStyle(PAL.gravel, 1); g.fillRect(x1 + 2, top + 1, x2 - x1 - 4, -top - 2);
    g.fillStyle(PAL.mossD, 1); g.fillRect(x1, top - 2, x2 - x1, 3); g.fillStyle(PAL.moss, 1); for (let x = x1; x < x2; x += 7) g.fillRect(x, top - 4 + (x % 3), 4, 3);   // (the moss border at the back)
    // the pond and its stone rim
    g.fillStyle(PAL.stoneD, 1); g.fillEllipse(POND.x, POND.y, POND.rx * 2 + 10, POND.ry * 2 + 5);
    g.fillStyle(PAL.water, 1); g.fillEllipse(POND.x, POND.y, POND.rx * 2, POND.ry * 2);
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; g.fillStyle(k % 2 ? PAL.stone : PAL.stoneL, 1); g.fillEllipse(POND.x + Math.cos(a) * (POND.rx + 4), POND.y + Math.sin(a) * (POND.ry + 2), 12, 5); }
    for (const [x, y, r] of STONES) {                                                        // mossy stones in the gravel
      g.fillStyle(PAL.stoneD, 1); g.fillEllipse(x, y + 1, r * 2.2, r * 0.9); g.fillStyle(PAL.stone, 1); g.fillEllipse(x - 1, y - r * 0.3, r * 1.9, r * 1.1);
      g.fillStyle(PAL.stoneL, 1); g.fillEllipse(x - r * 0.35, y - r * 0.55, r * 0.8, r * 0.35); g.fillStyle(PAL.moss, 1); g.fillEllipse(x + r * 0.2, y - r * 0.75, r * 1.1, r * 0.35);
    }
    for (const x of [-208, 208]) this.paintLantern(g, x, top + 4);
    this.paintScarerBase(g);
    // the wooden edge, the cut-stone wall, the floating rock under it
    g.fillStyle(PAL.wood, 1); g.fillRect(x1, 0, x2 - x1, 7); g.fillStyle(PAL.woodL, 1); g.fillRect(x1, 0, x2 - x1, 2);
    for (let x = x1 + 30; x < x2; x += 58) { g.fillStyle(0x3a2414, 1); g.fillRect(x, 2, 2, 5); }
    for (let row = 0; row < 3; row++) for (let x = x1 + (row % 2) * 14; x < x2; x += 28) {
      g.fillStyle(row % 2 ? PAL.stone : PAL.stoneD, 1); g.fillRect(Math.max(x1, x), 7 + row * 7, Math.min(27, x2 - x), 6);
      g.fillStyle(PAL.stoneL, 0.5); g.fillRect(Math.max(x1, x), 7 + row * 7, Math.min(27, x2 - x), 1);
    }
    for (let row = 0; row < 12; row++) {
      const inset = Math.floor(row * row * 1.1) + row * 5, y = 28 + row * 8, a = x1 + inset, b = x2 - inset;
      if (b - a < 20) break;
      g.fillStyle(row < 4 ? PAL.rock : PAL.rockD, 1); g.fillRect(a, y, b - a, 8);
      g.fillStyle(PAL.ink, 1); g.fillRect(a - 2, y, 2, 8); g.fillRect(b, y, 2, 8);
      if (row < 3) { g.fillStyle(PAL.moss, 1); for (let x = a + 4 + row * 9; x < b - 4; x += 21) g.fillRect(x, y, 8, 3); }
    }
    g.lineStyle(1, 0x3a2420, 1);                                                             // roots hanging under it
    for (let k = 0; k < 9; k++) { const x = -150 + k * 37, y0 = 40 + (k % 3) * 18; g.beginPath(); g.moveTo(x, y0); for (let j = 1; j < 6; j++) g.lineTo(x + Math.sin(j + k) * 4, y0 + j * 9); g.strokePath(); }
  }

  /** The raked gravel: lines that ripple round the stones and the pond - drawn only left of `upto` (the opening's rake). */
  paintGravel(g, upto) {
    g.clear();
    const [x1] = ZEN.main;
    if (upto <= x1) return;
    g.lineStyle(1, PAL.gravelD, 0.9);
    for (let r = 0; r < 4; r++) {
      const y = -17 + r * 4.4;
      g.beginPath(); let started = false;
      for (let x = x1 + 2; x <= Math.min(upto, ZEN.main[1] - 2); x += 3) {
        let off = 0;
        for (const [sx, sy, sr] of STONES) { const d = Math.hypot((x - sx) / 2.2, (y - sy)) - sr * 0.9; if (d < 10) off += (10 - d) * 0.35 * Math.sign(y - sy || 1); }
        const dp = Math.hypot((x - POND.x) / (POND.rx + 8), (y - POND.y) / (POND.ry + 4));
        if (dp < 1.05) { started = false; continue; }
        const py = y + off + Math.sin(x * 0.08 + r) * 0.4;
        if (!started) { g.moveTo(x, py); started = true; } else g.lineTo(x, py);
      }
      g.strokePath();
    }
    for (const [sx, sy, sr] of STONES) {                                                     // the rings round each stone
      if (sx > upto) continue;
      for (let k = 1; k <= 2; k++) { g.lineStyle(1, PAL.gravelD, 0.9); g.strokeEllipse(sx, sy + 1, (sr + k * 6) * 2.3, Math.min(17, (sr + k * 6) * 0.55)); }
    }
    g.fillStyle(PAL.gravelL, 0.6); for (let x = x1 + 5; x < Math.min(upto, ZEN.main[1]); x += 13) g.fillRect(x, -18 + ((x * 7) % 17), 1, 1);
  }

  /** A stone lantern standing at the back of the garden. */
  paintLantern(g, x, y) {
    g.fillStyle(PAL.stoneD, 1); g.fillRect(x - 9, y - 4, 18, 4); g.fillRect(x - 3, y - 22, 6, 18); g.fillRect(x - 8, y - 25, 16, 3);
    g.fillStyle(PAL.stone, 1); g.fillRect(x - 7, y - 36, 14, 11); g.fillStyle(PAL.ink, 1); g.fillRect(x - 4, y - 34, 8, 7);
    g.fillStyle(PAL.stoneD, 1); g.fillTriangle(x - 13, y - 36, x + 13, y - 36, x, y - 46); g.fillStyle(PAL.stone, 1); g.fillRect(x - 13, y - 38, 26, 2); g.fillCircle(x, y - 47, 2);
    g.fillStyle(PAL.moss, 0.8); g.fillRect(x - 12, y - 39, 7, 1);
  }

  /** The deer-scarer's stand and the spout above it (the tipping tube is drawn live). */
  paintScarerBase(g) {
    const { x, y } = SCARER;
    g.fillStyle(PAL.bambooD, 1); g.fillRect(x - 1, y - 12, 3, 12); g.fillRect(x + 7, y - 12, 3, 12);
    g.fillStyle(PAL.bamboo, 1); g.fillRect(x - 22, y - 30, 3, 30); g.fillRect(x - 22, y - 31, 14, 3);   // (the spout pouring into it)
    g.fillStyle(PAL.stoneD, 1); g.fillEllipse(x + 18, y, 12, 4);                                       // (the stone it knocks on)
  }

  /** The two floating slabs (mossy granite) and the gate's top beam with its upturned ends - the top platform. */
  paintPlatforms(g) {
    for (const [x1, x2, y] of ZEN.side) {
      g.fillStyle(PAL.stoneD, 1); g.fillRect(x1, y, x2 - x1, 12); g.fillStyle(PAL.stone, 1); g.fillRect(x1 + 1, y, x2 - x1 - 2, 8);
      g.fillStyle(PAL.stoneL, 1); g.fillRect(x1 + 1, y, x2 - x1 - 2, 2);
      g.fillStyle(PAL.moss, 1); for (let x = x1; x < x2; x += 6) g.fillRect(x, y - 2 + (x % 3 ? 0 : 1), 4, 3);
      g.fillStyle(PAL.rockD, 1); g.fillTriangle(x1 + 6, y + 12, x2 - 6, y + 12, (x1 + x2) / 2 + 4, y + 30);
      g.lineStyle(1, PAL.mossD, 1); for (let k = 0; k < 4; k++) { const x = x1 + 12 + k * 20; g.lineBetween(x, y + 12, x + (k % 2 ? 2 : -2), y + 20 + (k * 5) % 12); }
    }
    const [x1, x2, y] = ZEN.top;
    g.fillStyle(PAL.ink, 1); g.fillRect(x1 - 22, y - 7, x2 - x1 + 44, 4);
    g.fillStyle(PAL.ink, 1); g.fillTriangle(x1 - 30, y - 11, x1 - 18, y - 6, x1 - 18, y - 3); g.fillTriangle(x2 + 30, y - 11, x2 + 18, y - 6, x2 + 18, y - 3);
    g.fillStyle(PAL.red, 1); g.fillRect(x1 - 16, y - 3, x2 - x1 + 32, 9); g.fillStyle(PAL.redL, 1); g.fillRect(x1 - 16, y - 3, x2 - x1 + 32, 2); g.fillStyle(PAL.redD, 1); g.fillRect(x1 - 16, y + 4, x2 - x1 + 32, 2);
  }

  // ---------------------------------------------------------------- what moves
  /** A frame of scenery (also during the opening): never anything that touches the fight. */
  step() { this.t++; this.animate(); return null; }

  /** The camera wants nothing extra. */
  camPoints() { return []; }

  /** Everything that moves: the sun, clouds, cranes, mist, the koi and water, the waterfall, the lanterns, the deer-scarer, leaves. */
  animate() {
    if (!this.liveG) return;
    const t = this.t, sk = this.sunK;
    // the sun (rising in the opening) and clouds
    const g0 = this.sunG; g0.clear();
    const sy = lerp(300, 150, io(sk));
    for (let i = 4; i > 0; i--) { g0.fillStyle(PAL.sun, 0.07 * i); g0.fillCircle(430, sy, 34 + i * 14); }
    g0.fillStyle(PAL.sun, 1); g0.fillCircle(430, sy, 30);
    const cg = this.cloudG; cg.clear();
    for (let i = 0; i < 7; i++) {
      const w = 90 + (i * 53) % 80, x = ((i * 173 + t * (0.05 + (i % 3) * 0.03)) % (VIEW_W + 300)) - 150, y = 60 + (i * 41) % 110;
      cg.fillStyle(0xffffff, 0.22 + (i % 2) * 0.1); cg.fillRoundedRect(x, y, w, 5, 2); cg.fillRoundedRect(x + 20, y - 4, w * 0.6, 4, 2);
    }
    // cranes now and then
    const kg = this.craneG; kg.clear();
    if (!this.cranes && t % 1500 === 200) this.cranes = { x: -60, y: 90 + (t % 60), t: 0 };
    if (this.cranes) {
      const C = this.cranes; C.t++; C.x += 0.7; C.y -= 0.05;
      for (let k = 0; k < 3; k++) {
        const x = C.x - k * 18, y = C.y + k * 7, f = Math.sin(C.t * 0.15 + k) * 5;
        kg.lineStyle(2, 0x4a3a5a, 0.8); kg.lineBetween(x - 9, y - f, x, y); kg.lineBetween(x, y, x + 9, y - f); kg.lineBetween(x - 2, y, x + 5, y + 1);
      }
      if (C.x > VIEW_W + 80) this.cranes = null;
    }
    // the sea of mist below
    const mg = this.mistG; mg.clear();
    for (let i = 0; i < 5; i++) { const y = 262 + i * 16, x = Math.sin(t * 0.004 + i) * 30 - 60; mg.fillStyle(PAL.mist, 0.35 + i * 0.1); mg.fillRoundedRect(x, y, VIEW_W + 120, 14, 7); }
    // the opening's darkness
    this.dawnG.clear(); if (this.dark > 0) { this.dawnG.fillStyle(0x0a0818, this.dark); this.dawnG.fillRect(0, 0, VIEW_W, VIEW_H); }

    const g = this.liveG; g.clear();
    // the pond: koi, a shimmer, ripples
    for (let k = 0; k < 4; k++) {
      const a = t * (0.006 + k * 0.0015) + k * 1.7, x = POND.x + Math.cos(a) * (POND.rx - 14 - k * 6), y = POND.y + Math.sin(a) * (POND.ry - 2.5), dir = -Math.sin(a) > 0 ? 1 : -1;
      g.fillStyle(k % 2 ? 0xf8f0e8 : 0xf08030, 1); g.fillEllipse(x, y, 9, 3); g.fillStyle(k === 1 ? 0xf08030 : 0xd84a20, 1); g.fillEllipse(x + dir * 1.5, y, 3, 2);
      g.fillStyle(k % 2 ? 0xf8f0e8 : 0xf08030, 0.8); g.fillTriangle(x - dir * 4, y, x - dir * 8, y - 2 + Math.sin(t * 0.3 + k) * 1.5, x - dir * 8, y + 2 + Math.sin(t * 0.3 + k) * 1.5);
    }
    g.fillStyle(PAL.waterL, 0.5); for (let k = 0; k < 6; k++) g.fillRect(POND.x - 50 + ((k * 23 + t * 0.2) % 100), POND.y - 3 + (k % 3) * 2, 6, 1);
    if (t % 240 === 30) this.ripples.push({ x: POND.x + Math.sin(t) * 40, y: POND.y + Math.cos(t) * 2, r: 0 });
    this.ripples = this.ripples.filter((R) => { R.r += 0.35; const k = 1 - R.r / 40; if (k <= 0) return false; g.lineStyle(1, 0xdcf0f4, k * 0.8); g.strokeEllipse(R.x, R.y, R.r * 2, R.r * 0.4); return true; });
    // the waterfall pouring off the front, under the pond's overflow
    for (let k = 0; k < 7; k++) { const x = 96 + k * 3, y = 6 + ((t * 2 + k * 17) % 60); g.fillStyle(0xdcf0f4, 0.55 - (y - 6) / 200); g.fillRect(x, 6, 2, 104); g.fillStyle(0xffffff, 0.8); g.fillRect(x, y, 2, 7); }
    for (let k = 0; k < 6; k++) { g.fillStyle(0xffffff, 0.15); g.fillCircle(104 + Math.sin(t * 0.05 + k) * 10, 108 + k * 2, 6 + k); }
    // the deer-scarer: fills, tips, knocks, rises
    const S = this.scarer; S.t++;
    const F = SCARER.fill, T = F + SCARER.tip, Rr = T + SCARER.rise;
    S.a = S.t < F ? -0.35 + (S.t / F) * 0.15 : S.t < T ? -0.2 + (S.t - F) / SCARER.tip * 0.75 : S.t < Rr ? 0.55 - (S.t - T) / SCARER.rise * 0.9 : -0.35;
    if (S.t === T) { this.playFx('zen_tok', 0.35); this.ripples.push({ x: SCARER.x - 18, y: POND.y + 1, r: 0 }); }
    if (S.t >= Rr) S.t = 0;
    const { x, y } = SCARER, ca = Math.cos(S.a), sa = Math.sin(S.a);
    g.lineStyle(5, PAL.bamboo, 1); g.lineBetween(x + 4 - ca * 16, y - 10 - sa * 16, x + 4 + ca * 16, y - 10 + sa * 16);
    g.lineStyle(1, PAL.bambooD, 1); g.lineBetween(x + 4, y - 13, x + 4, y - 7);
    if (S.t % 40 < 30) { g.fillStyle(0xdcf0f4, 0.8); g.fillRect(x - 10, y - 28 + (S.t % 10), 1, 3); }   // (the trickle into it)
    // the lanterns' glow (lit one by one in the opening)
    const gg = this.glowG; gg.clear();
    [-208, 208].forEach((lx, i) => { const k = this.lit[i]; if (!k) return; const fl = 0.85 + 0.15 * Math.sin(t * 0.3 + i * 2) * Math.sin(t * 0.07); gg.fillStyle(0xffb050, 0.12 * k * fl); gg.fillCircle(lx, -46, 22); gg.fillStyle(0xffd080, 0.5 * k * fl); gg.fillRect(lx - 4, -46, 8, 7); });
    // leaves and petals drifting across
    if (t % 18 === 0 && this.leaves.length < 40) this.addLeaf(-360 + Math.random() * 300, -320 + Math.random() * 120, 0.5 + Math.random() * 0.6);
    const lg = this.leafG; lg.clear();
    this.leaves = this.leaves.filter((L) => {
      L.t++; L.x += L.vx + Math.sin(L.t * 0.05 + L.p) * 0.4; L.y += L.vy; L.vx *= L.drag; L.vx = Math.max(L.vx, 0.3);
      const s = Math.sin(L.t * 0.12 + L.p) * L.sz;
      lg.fillStyle(L.c, 0.9); lg.fillTriangle(L.x - L.sz, L.y, L.x + L.sz, L.y + s * 0.4, L.x, L.y + Math.abs(s) + 1);
      return L.x < 380 && L.y < 200;
    });
  }

  /** A leaf (maple) or a petal (cherry) at x, y with sideways speed vx. */
  addLeaf(x, y, vx, gust = 1) {
    const petal = Math.random() < 0.45, cols = petal ? PAL.sakura : PAL.maple;
    this.leaves.push({ x, y, vx: vx * gust, vy: 0.25 + Math.random() * 0.35, drag: gust > 1 ? 0.985 : 1, t: 0, p: Math.random() * 6, sz: petal ? 2 : 3, c: cols[Math.floor(Math.random() * cols.length)] });
  }

  /** Plays one of the garden's sounds (loaded by MatchScene.preload for this stage), when there and not in the title demo. */
  playFx(key, vol = 1) { const s = this.scene; if (s.demo || !s.cache.audio.exists(key) || !(settings.sfxVolume > 0)) return; s.sound.play(key, { volume: Math.min(1, vol * settings.sfxVolume) }); }

  // ---------------------------------------------------------------- the opening
  /** Starts the opening: the garden in the dark, the rake's lines and the lanterns undone, the fighters not yet here. */
  startIntro(match) {
    this.match = match;
    this.intro = { t: 0, said: {} };
    this.dark = 1; this.sunK = 0; this.lit = [0, 0]; this.rakeX = ZEN.main[0]; this.paintGravel(this.rakeG, this.rakeX);
    this.introW = match.add.graphics(); match.addWorld(this.introW);
    this.introG = match.add.graphics().setDepth(40);
    const T = (font, size, color, stroke = 4) => match.add.text(VIEW_W / 2, 0, '', { fontFamily: font, fontSize: size + 'px', color, stroke: '#14101a', strokeThickness: stroke, align: 'center' }).setOrigin(0.5).setDepth(41).setVisible(false);
    this.kanji = T(JP_FONT, 46, '#f4ece0', 0); this.kanjiSub = T(FONT, 8, '#d8ccd8', 3);
    this.title = T(FONT, 22, '#ffffff', 5); this.titleJp = T(JP_FONT, 16, '#f8d8c8', 3); this.titleSub = T(FONT, 7, '#e8dcd0', 3);
    this.introParts = [this.introG, this.kanji, this.kanjiSub, this.title, this.titleJp, this.titleSub];
    match.addUI(...this.introParts);
    for (const f of match.fighters) { f.sprite.setVisible(false); if (f.tag) f.tag.setVisible(false); }
    this.hidUI = [];
  }

  /** Which phase of the opening, frames into it, and 0..1 through it. */
  introPhase() {
    let t = this.intro.t;
    for (const ph of ['still', 'wake', 'gust', 'arrive']) { if (t < OPEN[ph]) return { ph, f: t, k: t / OPEN[ph] }; t -= OPEN[ph]; }
    return { ph: 'done', f: t, k: 1 };
  }

  /** Runs `fn` once, the first frame `f` reaches `at` (keyed). */
  once(key, f, at, fn) { if (f >= at && !this.intro.said[key]) { this.intro.said[key] = true; fn(); } }

  /** One frame of the opening; true when it's over. */
  introStep(match) {
    const I = this.intro; if (!I) return true;
    I.t++; this.t++;
    if (!I.hid) { I.hid = true; this.hidUI = match.uiList.filter((o) => o.visible && !this.introParts.includes(o)); for (const o of this.hidUI) o.setVisible(false); }
    const P = this.introPhase();
    if (P.ph === 'still') {
      this.dark = 0.85;
      this.once('drip', P.f, 100, () => { this.playFx('zen_drip', 0.9); this.ripples.push({ x: POND.x, y: POND.y, r: 0 }, { x: POND.x, y: POND.y, r: -6 }, { x: POND.x, y: POND.y, r: -12 }); });
    } else if (P.ph === 'wake') {
      this.once('music', P.f, 0, () => match.startMusic());
      this.dark = 0.85 * (1 - io(P.k));
      this.sunK = io(P.k * 1.1);
      this.rakeX = lerp(ZEN.main[0], ZEN.main[1] + 4, io(P.f / 150)); this.paintGravel(this.rakeG, this.rakeX);
      this.once('l1', P.f, 60, () => { this.lit[0] = 0.01; this.playFx('zen_bell', 0.5); });
      this.once('l2', P.f, 110, () => { this.lit[1] = 0.01; });
      this.lit = this.lit.map((k) => (k > 0 ? Math.min(1, k + 0.04) : 0));
    } else if (P.ph === 'gust') {
      this.dark = 0; this.sunK = 1; this.lit = [1, 1]; if (this.rakeX < ZEN.main[1]) { this.rakeX = ZEN.main[1]; this.paintGravel(this.rakeG, this.rakeX); }
      this.once('gust', P.f, 0, () => { this.playFx('zen_gust', 0.8); for (let i = 0; i < 70; i++) this.addLeaf(-420 - Math.random() * 200, -300 + Math.random() * 300, 3 + Math.random() * 3, 1.6); this.cranes = { x: -40, y: 80, t: 0 }; });
    } else if (P.ph === 'arrive') {
      match.fighters.forEach((f, i) => this.once('f' + i, P.f, i * 14, () => {
        f.sprite.setVisible(true); if (f.tag) f.tag.setVisible(true);
        for (let k = 0; k < 18; k++) this.addLeaf(f.x - 20 + Math.random() * 40, f.y - 60 + Math.random() * 40, 0.5 + Math.random() * 1.5);
        sfx('menu', 0.25, 0.7 + i * 0.1);
      }));
    } else { this.endIntro(); return true; }
    this.animate();
    this.drawIntro(P);
    return false;
  }

  /** Skips the rest of the opening (a fresh press): the music starts, the garden as it should be, straight to the countdown. */
  skipIntro(match) { if (!this.intro) return; if (!this.intro.said.music) match.startMusic(); this.endIntro(); }

  /** The opening is over: the garden finished, the fighters there, the HUD back, the words fade. */
  endIntro() {
    const s = this.match;
    this.intro = null; this.dark = 0; this.sunK = 1; this.lit = [1, 1];
    if (this.rakeX < ZEN.main[1]) { this.rakeX = ZEN.main[1]; this.paintGravel(this.rakeG, this.rakeX); }
    this.introW.clear();
    for (const f of s.fighters) { f.sprite.setVisible(true); if (f.tag) f.tag.setVisible(true); }
    s.tweens.add({ targets: this.introParts.filter((o) => o.visible), alpha: 0, duration: 500, onComplete: () => this.introParts.forEach((o) => o.setVisible(false)) });
    for (const o of this.hidUI) o.setVisible(true);
  }

  /** The opening's camera: close on the pond, drawing back over the garden, wide for the gust, settling for the arrival. */
  introCam() {
    if (!this.intro) return null;
    const P = this.introPhase();
    if (P.ph === 'still') return { x: POND.x, y: POND.y - 14 - P.k * 4, zoom: 3.2 - P.k * 0.2, exact: true };
    if (P.ph === 'wake') { const k = io(P.k); return { x: lerp(POND.x, 0, k), y: lerp(-32, -96, k), zoom: lerp(3.0, 1.15, k), exact: true }; }
    if (P.ph === 'gust') return { x: Math.sin(P.f * 0.01) * 8, y: -110 + P.k * 10, zoom: lerp(1.15, 0.95, io(P.k)), exact: true };
    return { x: 0, y: -100, zoom: lerp(0.95, 1.05, io(P.k)), exact: true };
  }

  /** The opening's drawing: the falling drop, the rake, 静 STILLNESS, the stroke of ink with the stage's name. */
  drawIntro(P) {
    const w = this.introW, g = this.introG; w.clear(); g.clear();
    for (const o of this.introParts.slice(1)) o.setVisible(false);
    if (P.ph === 'still') {
      if (P.f < 40) { g.fillStyle(0x000000, 1 - P.f / 40); g.fillRect(0, 0, VIEW_W, VIEW_H); }
      w.fillStyle(PAL.bamboo, 1); w.fillTriangle(POND.x - 40, -64, POND.x + 4, -50, POND.x - 30, -58);   // (a bamboo leaf above the pond)
      if (P.f >= 60 && P.f < 100) { const k = (P.f - 60) / 40; w.fillStyle(0xdcf0f4, 1); w.fillEllipse(POND.x + 2, lerp(-49, POND.y, k * k), 2, 3); }
      else if (P.f < 60) { const k = P.f / 60; w.fillStyle(0xdcf0f4, 1); w.fillCircle(POND.x + 2, -49, 0.5 + k * 1.2); }
      if (P.f >= 105) { const k = Math.min(1, (P.f - 105) / 25); this.kanji.setVisible(true).setText('静').setPosition(VIEW_W / 2, VIEW_H * 0.3).setAlpha(k * 0.9); this.kanjiSub.setVisible(true).setText('S T I L L N E S S').setPosition(VIEW_W / 2, VIEW_H * 0.3 + 38).setAlpha(k); }
    } else if (P.ph === 'wake') {
      if (P.f < 30) { const k = 1 - P.f / 30; this.kanji.setVisible(true).setText('静').setPosition(VIEW_W / 2, VIEW_H * 0.3).setAlpha(k * 0.9); this.kanjiSub.setVisible(true).setText('S T I L L N E S S').setPosition(VIEW_W / 2, VIEW_H * 0.3 + 38).setAlpha(k); }
      if (this.rakeX < ZEN.main[1]) {                                                        // the rake drawing the lines
        const x = this.rakeX;
        w.lineStyle(2, PAL.wood, 1); w.lineBetween(x - 2, -20, x + 26, -70); w.fillStyle(PAL.woodL, 1); w.fillRect(x - 4, -20, 6, 18);
        for (let k = 0; k < 4; k++) w.fillRect(x - 6, -18 + k * 4.4, 4, 1);
      }
    } else if (P.ph === 'gust') {
      const k = Math.min(1, (P.f - 20) / 26), out = Math.min(1, (OPEN.gust - P.f) / 20);
      if (P.f >= 20) {                                                                       // a stroke of ink across the screen
        const cy = VIEW_H * 0.42, x2 = 40 + (VIEW_W - 80) * io(k);
        g.fillStyle(PAL.ink, 0.86 * out);
        for (let i = 0; i < 16; i++) { const y = cy - 26 + i * 3.4, wob = Math.sin(i * 1.7) * 14; g.fillRect(40 + Math.abs(Math.sin(i * 2.3)) * 18, y, Math.max(0, x2 - 40 + wob - Math.abs(Math.cos(i)) * 22), 3.6); }
        for (let i = 0; i < 6; i++) { g.fillCircle(x2 + Math.sin(i * 3) * 8, cy - 18 + i * 7, 2 + (i % 3)); }
        if (k > 0.6) {
          const a = Math.min(1, (k - 0.6) / 0.4) * out;
          this.title.setVisible(true).setText('ZEN GARDEN').setPosition(VIEW_W / 2, cy - 2).setAlpha(a);
          this.titleJp.setVisible(true).setText('禅 の 庭').setPosition(VIEW_W / 2, cy - 34).setAlpha(a);
          this.titleSub.setVisible(true).setText('-  THE GARDEN OF STILL WATER  -').setPosition(VIEW_W / 2, cy + 26).setAlpha(a);
        }
      }
    }
    if (P.ph === 'still' || P.ph === 'wake') { g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, 22); g.fillRect(0, VIEW_H - 22, VIEW_W, 22); }   // (a letterbox)
  }
}

/** ZEN GARDEN's miniature for the stage select: dawn, the sun, mountains, the garden on its rock, the gate. */
export function drawZenPreview(g, x, y, w, h) {
  const u = w / 100, v = h / 60;
  PAL.sky.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, y + i * h / 10, w, h / 10 + 1); });
  g.fillStyle(PAL.sun, 1); g.fillCircle(x + 68 * u, y + 22 * v, 7 * u);
  PAL.mtn.forEach((c, i) => { g.fillStyle(c, 1); g.fillTriangle(x + (i * 30 - 10) * u, y + h, x + (i * 30 + 25) * u, y + (24 + i * 6) * v, x + (i * 30 + 60) * u, y + h); });
  g.fillStyle(PAL.mist, 0.7); g.fillRect(x, y + 48 * v, w, 12 * v);
  g.fillStyle(PAL.rock, 1); g.fillTriangle(x + 18 * u, y + 40 * v, x + 82 * u, y + 40 * v, x + 50 * u, y + 58 * v);
  g.fillStyle(PAL.gravel, 1); g.fillRect(x + 18 * u, y + 36 * v, 64 * u, 4 * v); g.fillStyle(PAL.water, 1); g.fillEllipse(x + 54 * u, y + 38 * v, 14 * u, 2 * v);
  g.fillStyle(PAL.red, 1); g.fillRect(x + 42 * u, y + 20 * v, 2 * u, 16 * v); g.fillRect(x + 56 * u, y + 20 * v, 2 * u, 16 * v); g.fillRect(x + 38 * u, y + 19 * v, 24 * u, 2 * v);
  g.fillStyle(PAL.stone, 1); g.fillRect(x + 24 * u, y + 28 * v, 14 * u, 2 * v); g.fillRect(x + 62 * u, y + 28 * v, 14 * u, 2 * v);
  g.fillStyle(PAL.maple[0], 1); g.fillCircle(x + 22 * u, y + 24 * v, 6 * u); g.fillStyle(PAL.sakura[0], 1); g.fillCircle(x + 80 * u, y + 24 * v, 6 * u);
}
