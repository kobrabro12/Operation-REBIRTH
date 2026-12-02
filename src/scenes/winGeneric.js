// The two win cutscenes ANY fighter can get (mixed into WinScene like winSkins.js): a fighter with no cutscene of its
// own (and no costume outro) gets one of these at random - `pickGeneric` / WinScene.create. 12 s each, with music
// from tools/audio/win_generic.py.
//   THE SUNSHINE STATE  sunset on the causeway over the bay: the winner drives a pink convertible past the palms with
//                       the beaten in the back seat; night on the neon deco strip, police lights strobing and the HEAT
//                       stars filling up as the car tears past; then the poster - three slanted panels of painted
//                       key-art: the winner big in the middle, the beaten in the side panels with a flamingo and a gator
//   SCARY STORIES       a campfire in a pine forest at night, the beaten sitting on logs round it; the winner holds a
//                       torch under their chin and tells the story; the story: a huge shadow in the misty woods with
//                       two burning eyes; back at the fire everyone jumps and the winner laughs; then all is quiet...
//                       and in the dark trees behind them two eyes open
// No real game, city or brand: the vibe only (our own palms, motels and stars).
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';

const W = VIEW_W, H = VIEW_H;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// the sunset's bands, top to bottom
const DUSK = [0x2a0a4a, 0x4a1260, 0x7a1e6e, 0xb02a72, 0xe0466a, 0xff6a5a, 0xff9a50, 0xffc860];

export const GENERIC_CUTS = {
  sunshine: { fn: 'gen_sun', len: 720, card: 470, sub: 'THE SUNSHINE STATE', line: 'ONLY IN FLORIDA.', music: 'bgm_outro_sunshine',
    color: '#ff6ac8', stroke: '#1a0630', shots: [[0, 'drive'], [200, 'strip'], [380, 'poster']] },
  campfire: { fn: 'gen_camp', len: 720, card: 590, sub: 'SCARY STORIES', line: "...IT'S JUST A STORY. RIGHT?", music: 'bgm_outro_campfire',
    color: '#ffb04a', stroke: '#1a0804', shots: [[0, 'camp'], [170, 'torch'], [330, 'tale'], [460, 'jump'], [560, 'eyes']] },
};

/** One of the generic cutscenes, named for the winner (WinScene.create): `want` (a GENERIC_CUTS key - tests,
 *  `?wincut=` in the URL) or one at random. */
export function pickGeneric(name, want) {
  const keys = Object.keys(GENERIC_CUTS), k = GENERIC_CUTS[want] ? want : keys[Math.floor(Math.random() * keys.length)];
  return { ...GENERIC_CUTS[k], name };
}

/** The shots (WinScene methods shot_<fn>_<name>(t, k, s)) and their scenery. */
export class GenericShots {
  // ---------------------------------------------------------------- THE SUNSHINE STATE
  /** A palm tree's silhouette: a curved trunk from (x, y) up `h`, leaning `lean`, and a burst of drooping fronds. */
  genPalm(g, x, y, h, col, lean = 0.25) {
    g.fillStyle(col, 1);
    let px = x, py = y;
    for (let i = 0; i < 14; i++) {
      const u = i / 14, nx = x + lean * h * u * u, ny = y - h * u, w = 6 - u * 3;
      g.fillRect(nx - w / 2, ny - h / 14, w, h / 14 + 1); px = nx; py = ny;
    }
    for (let f = 0; f < 7; f++) {
      const a = -Math.PI + f * (Math.PI / 6), len = h * 0.42;
      for (let j = 0; j < 10; j++) {
        const u = j / 10, fx = px + Math.cos(a) * len * u, fy = py + Math.sin(a) * len * u * 0.5 + u * u * len * 0.55;
        g.fillCircle(fx, fy, 3.5 - u * 2.5);
      }
    }
  }
  /** A sunset sky in bands down to the horizon `hz`, a striped sun at (sx, sy), the sea below with its reflection. */
  genDusk(g, t, hz, sx, sy) {
    const bh = hz / DUSK.length;
    DUSK.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, Math.floor(i * bh), W, Math.ceil(bh) + 1); });
    this.glow(g, sx, sy, 140, 0xffc870, 0.35);
    for (let y = -70; y < 70; y += 3) {
      if (y > 0 && ((y + Math.floor(t / 3)) % 12) < 4) continue;
      const half = Math.sqrt(70 * 70 - y * y); g.fillStyle(y < -30 ? 0xffe890 : y < 10 ? 0xffb860 : 0xff7a5a, 1); g.fillRect(sx - half, sy + y, half * 2, 3);
    }
    g.fillStyle(0x1a2a6a, 1); g.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < 9; i++) { g.fillStyle([0x2a3a8a, 0x3a2a7a, 0x5a2a7a][i % 3], 1); g.fillRect(0, hz + i * 9, W, 4); }
    for (let i = 0; i < 12; i++) {                                                // the sun's path on the water
      const y = hz + 4 + i * 6, w = 120 - i * 7 + ((t + i * 5) % 8 < 4 ? 10 : 0);
      g.fillStyle(i % 2 ? 0xffb860 : 0xffe890, 0.85); g.fillRect(sx - w / 2, y, w, 2);
    }
  }
  /** The pink convertible (drawn in front of the winner and the beaten): body, chrome, white-wall wheels, fins. */
  genCar(g, x, y, t, dir = 1) {
    const b = Math.sin(t * 0.5) > 0 ? 1 : 0;
    g.fillStyle(0x10061a, 0.4); g.fillEllipse(x, y + 22, 230, 14);
    g.fillStyle(0xff5ab0, 1); g.fillRoundedRect(x - 110, y - 26 + b, 220, 38, 10);
    g.fillTriangle(x - 110 * dir, y - 26 + b, x - 120 * dir, y - 40 + b, x - 86 * dir, y - 26 + b);   // the tail fin
    g.fillStyle(0xffa0d8, 1); g.fillRect(x - 104, y - 24 + b, 208, 5);
    g.fillStyle(0xd8f0ff, 1); g.fillRect(x - 110, y - 4 + b, 220, 3);           // chrome stripe
    g.fillStyle(0x8ad8ff, 0.7); g.fillTriangle(x + 40 * dir, y - 26 + b, x + 58 * dir, y - 52 + b, x + 66 * dir, y - 26 + b);   // windscreen
    g.fillStyle(0xfff4c0, 1); g.fillCircle(x + 106 * dir, y - 12 + b, 5);
    for (const wx of [x - 66, x + 66]) {
      g.fillStyle(0x14101c, 1); g.fillCircle(wx, y + 12, 17); g.fillStyle(0xf0f0f0, 1); g.fillCircle(wx, y + 12, 11); g.fillStyle(0xc8c8d0, 1); g.fillCircle(wx, y + 12, 6);
      g.fillStyle(0x14101c, 1); g.fillRect(wx - 1 + ((t * 3) % 6) - 3, y + 7, 2, 10);
    }
  }
  /** The drive: sunset on the causeway, palms rushing past, the winner at the wheel and the beaten in the back. */
  shot_gen_sun_drive(t, k, s) {
    const g = this.bg, hz = 214;
    this.genDusk(g, t, hz, 470, 170);
    g.fillStyle(0x2a0a3a, 1);                                                     // the far shore's skyline
    for (let i = 0; i < 18; i++) { const bw = 14 + (i * 7) % 12, bh = 14 + (i * 13) % 30; g.fillRect(20 + i * 22, hz - bh, bw, bh); }
    for (let i = 0; i < 4; i++) this.genPalm(g, ((i * 190 - s * 1.2) % 820 + 820) % 820 - 90, hz + 2, 60, 0x3a0e3a, 0.2);
    g.fillStyle(0x1a1020, 1); g.fillRect(0, 300, W, H - 300);                     // the causeway
    g.fillStyle(0x2a2030, 1); g.fillRect(0, 300, W, 6);
    for (let i = 0; i < 12; i++) { const x = ((i * 70 - s * 9) % 840 + 840) % 840 - 100; g.fillStyle(0xffd860, 1); g.fillRect(x, 326, 34, 3); }
    for (let i = 0; i < 20; i++) { const x = ((i * 40 - s * 9) % 800 + 800) % 800 - 80; g.fillStyle(0x3a2a4a, 1); g.fillRect(x, 282, 4, 18); }
    g.fillStyle(0x3a2a4a, 1); g.fillRect(0, 282, W, 3);                            // the railing
    const cx = 300, cy = 292;
    this.idle(cx + 34, cy, 1.6, t);                                               // the winner at the wheel
    this.posLosers([[cx - 52, cy - 2, 1.5], [cx - 18, cy - 4, 1.5], [cx - 82, cy - 2, 1.4]], 0x2a0a2a);   // the beaten in the back
    this.genCar(this.fx, cx, cy, t);
    for (let i = 0; i < 4; i++) this.genPalm(this.front, ((i * 260 - s * 14) % 1040 + 1040) % 1040 - 200, H, 210, 0x14041a, -0.15);   // palms whipping past up close
    for (let i = 0; i < 10; i++) { const sp = this.spots[i]; this.fx.fillStyle(0xffffff, 0.35); this.fx.fillRect(((sp[0] * W - s * 16) % W + W) % W, 236 + sp[1] * 50, 26, 1); }   // speed lines
    if (s === 6) sfx('whoosh', 0.4, 1.2);
  }
  /** The neon strip at night: deco hotels outlined in neon, police lights strobing, the HEAT stars filling up. */
  shot_gen_sun_strip(t, k, s) {
    const g = this.bg;
    this.sky(g, 0x07021a, 0x2a0a4a, 8);
    for (let i = 0; i < 30; i++) { const sp = this.spots[i]; g.fillStyle(0xffd8ff, 0.6); g.fillRect(sp[0] * W, sp[1] * 120, 2, 2); }
    const hotels = [[10, 120, 130, 0xff5ac8, 'CORAL'], [150, 90, 110, 0x5af0ff, 'DECO'], [270, 140, 120, 0xffd860, 'SUNSET'], [400, 100, 120, 0xff5ac8, 'PALMETTO'], [530, 130, 120, 0x5af0ff, 'TIDES']];
    hotels.forEach(([x, top, w, col, nm], i) => {
      g.fillStyle([0x1a0a2a, 0x220e34, 0x1a0a2a][i % 3], 1); g.fillRect(x, top, w, 300 - top);
      g.fillStyle(0x2a1440, 1); g.fillRect(x + w / 2 - 12, top - 26, 24, 26); g.fillTriangle(x + w / 2 - 12, top - 26, x + w / 2, top - 44, x + w / 2 + 12, top - 26);   // deco crown
      g.lineStyle(2, col, 0.9 + 0.1 * Math.sin(t * 0.3 + i)); g.strokeRect(x + 3, top + 3, w - 6, 300 - top - 6); g.lineBetween(x + w / 2 - 12, top - 26, x + w / 2, top - 44); g.lineBetween(x + w / 2, top - 44, x + w / 2 + 12, top - 26); g.lineStyle(0);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle((i + r + c) % 3 ? 0xffc870 : 0x3a2a5a, 0.8); g.fillRect(x + 12 + c * (w - 24) / 4, top + 34 + r * 30, (w - 40) / 4, 12); }
      this.label(i, nm, x + w / 2, top + 14, 9, '#' + col.toString(16).padStart(6, '0')).setOrigin(0.5, 0.5);
    });
    for (let i = 0; i < 3; i++) this.genPalm(g, 130 + i * 260, 300, 120, 0x0a0414, 0.15 * (i % 2 ? 1 : -1));
    g.fillStyle(0x0c0614, 1); g.fillRect(0, 300, W, H - 300);
    for (let i = 0; i < 40; i++) { const sp = this.spots[i]; g.fillStyle(i % 2 ? 0xff5ac8 : 0x5af0ff, 0.5); g.fillRect(sp[0] * W, 306 + sp[1] * 20, 8, 1); }   // the wet street
    const cx = W + 160 - s * 6;                                                    // the car tears past
    this.idle(cx + 34, 322, 1.4, t, true);
    this.posLosers([[cx - 50, 320, 1.3], [cx - 18, 318, 1.3], [cx - 80, 320, 1.2]], 0x1a0614);
    this.genCar(this.fx, cx, 322, t, -1);
    const blue = Math.floor(s / 5) % 2 === 0;                                     // the police lights
    this.front.fillStyle(blue ? 0x2a5aff : 0xff2a3a, 0.16); this.front.fillRect(0, 0, W, H);
    const lit = Math.min(5, Math.floor(s / 22));                                  // the HEAT stars fill up one by one
    for (let i = 0; i < 5; i++) {
      const x = W - 150 + i * 26, y = 58, on = i < lit;
      this.front.fillStyle(0x000000, 0.8); this.genStar(this.front, x + 1, y + 1, 11);
      this.front.fillStyle(on ? (blue ? 0xffffff : 0xffd860) : 0x3a3a4a, 1); this.genStar(this.front, x, y, 10);
      if (on && i === lit - 1 && s % 22 === 0) sfx('ding', 0.4, 1.4 + i * 0.1);
    }
    this.label(6, 'HEAT', W - 160, 52, 10, '#ffffff').setOrigin(1, 0.5).setStroke('#000000', 4);
    if (s === 20) sfx('whoosh', 0.6, 0.8);
  }
  /** A filled five-pointed star of radius r at (x, y). */
  genStar(g, x, y, r) {
    const p = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push({ x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr }); }
    g.fillPoints(p, true);
  }
  /** A slanted panel (a parallelogram) with a thick white border, its scene drawn by fn(g) clipped by eye to its box. */
  genPanel(g, x0, y0, x1, y1, slant, fill) {
    g.fillStyle(0xffffff, 1); g.fillPoints([{ x: x0 - 5 + slant, y: y0 - 5 }, { x: x1 + 5 + slant, y: y0 - 5 }, { x: x1 + 5, y: y1 + 5 }, { x: x0 - 5, y: y1 + 5 }], true);
    g.fillStyle(fill, 1); g.fillPoints([{ x: x0 + slant, y: y0 }, { x: x1 + slant, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }], true);
  }
  /** The poster: three slanted panels of key-art - the winner big in the middle, the beaten either side. */
  shot_gen_sun_poster(t, k, s) {
    const g = this.bg, m = this.mid;
    g.fillStyle(0x1a0630, 1); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { g.fillStyle(i % 2 ? 0x2a0a4a : 0x220840, 1); g.fillRect(0, i * 24, W, 12); }
    const slide = ease(s / 24);
    // left panel: palms at sunset, a flamingo, the first of the beaten
    const lx = -200 + slide * 200;
    this.genPanel(g, lx + 30, 110, lx + 210, 320, 26, 0xff7a5a);
    for (let i = 0; i < 5; i++) { g.fillStyle(DUSK[3 + i], 1); g.fillPoints([{ x: lx + 30 + 26 * (1 - i / 5), y: 110 + i * 26 }, { x: lx + 210 + 26 * (1 - i / 5), y: 110 + i * 26 }, { x: lx + 210 + 26 * (1 - (i + 1) / 5), y: 136 + i * 26 }, { x: lx + 30 + 26 * (1 - (i + 1) / 5), y: 136 + i * 26 }], true); }
    this.genPalm(m, lx + 60, 320, 140, 0x2a0a3a, 0.3);
    m.fillStyle(0xff7ab8, 1); m.fillEllipse(lx + 170, 268, 30, 16); m.fillRect(lx + 168, 272, 2, 40); m.fillRect(lx + 176, 272, 2, 40);   // the flamingo
    m.lineStyle(3, 0xff7ab8, 1); m.beginPath(); m.moveTo(lx + 158, 264); m.lineTo(lx + 150, 236); m.lineTo(lx + 158, 228); m.strokePath(); m.lineStyle(0);
    m.fillStyle(0x1a0a1a, 1); m.fillTriangle(lx + 158, 228, lx + 166, 232, lx + 158, 236);
    // right panel: a canal under a pink sky, a gator, the other beaten
    const rx = 200 - slide * 200;
    this.genPanel(g, rx + 440, 120, rx + 610, 320, 26, 0x5ad8e0);
    g.fillStyle(0xffb0d8, 1); g.fillPoints([{ x: rx + 466, y: 120 }, { x: rx + 636, y: 120 }, { x: rx + 625, y: 200 }, { x: rx + 455, y: 200 }], true);
    g.fillStyle(0x2a8a7a, 1); g.fillPoints([{ x: rx + 455, y: 200 }, { x: rx + 625, y: 200 }, { x: rx + 616, y: 260 }, { x: rx + 446, y: 260 }], true);
    m.fillStyle(0x2a5a2a, 1); m.fillRoundedRect(rx + 470, 262, 90, 14, 6); m.fillTriangle(rx + 560, 264, rx + 600, 270, rx + 560, 276);   // the gator
    for (let i = 0; i < 6; i++) m.fillTriangle(rx + 480 + i * 12, 262, rx + 486 + i * 12, 256, rx + 492 + i * 12, 262);
    m.fillStyle(0xffe060, 1); m.fillCircle(rx + 484, 264, 2);
    this.posLosers([[lx + 120, 318, 2.0], [rx + 520, 318, 2.0], [rx + 580, 318, 1.6]], 0x2a0a2a);
    // the middle panel: the winner, big, in a pink-to-teal light
    const up = ease((s - 8) / 26), cx = W / 2;
    this.genPanel(g, cx - 110, 60 + (1 - up) * 300, cx + 90, 340, 30, 0xff5ab0);
    for (let i = 0; i < 6; i++) { g.fillStyle([0xff5ab0, 0xff7ac0, 0xd86ad8, 0x9a7aff, 0x6ab0ff, 0x5ae0ff][i], 1); const y0 = 60 + i * 47 + (1 - up) * 300; if (y0 < 340) g.fillPoints([{ x: cx - 110 + 30 * (1 - (y0 - 60) / 280), y: y0 }, { x: cx + 90 + 30 * (1 - (y0 - 60) / 280), y: y0 }, { x: cx + 90 + 30 * (1 - (y0 - 13) / 280), y: Math.min(340, y0 + 47) }, { x: cx - 110 + 30 * (1 - (y0 - 13) / 280), y: Math.min(340, y0 + 47) }], true); }
    this.glow(m, cx, 220, 90, 0xffffff, 0.25 * up);
    this.idle(cx, 336 + (1 - up) * 300, 3.2, t);
    if (s === 8) sfx('whoosh', 0.6, 0.7);
  }

  // ---------------------------------------------------------------- SCARY STORIES
  /** A campfire at (x, y): stones, logs, flickering flames in three colours, sparks, and its warm glow (`big` flares it). */
  genFire(g, x, y, t, big = 1) {
    this.glow(g, x, y - 20, 170 * big, 0xff8a2a, 0.22);
    g.fillStyle(0x3a2a24, 1); for (let i = 0; i < 8; i++) g.fillCircle(x - 34 + i * 10, y + 4 + (i % 2) * 2, 6);
    g.fillStyle(0x4a2a14, 1); g.fillRect(x - 26, y - 6, 52, 8); g.fillStyle(0x3a2010, 1); g.fillRect(x - 20, y - 10, 40, 6);
    for (const [col, sc] of [[0xd8301a, 1], [0xff8a2a, 0.72], [0xffe070, 0.42]]) {
      g.fillStyle(col, 1);
      for (let i = 0; i < 5; i++) {
        const fx = x - 18 + i * 9, h = (34 + 16 * Math.sin(t * 0.37 + i * 1.7) + 8 * Math.sin(t * 0.9 + i)) * sc * big;
        g.fillTriangle(fx - 8 * sc, y - 6, fx + 8 * sc, y - 6, fx + Math.sin(t * 0.3 + i) * 4, y - 6 - h);
      }
    }
    for (let i = 0; i < 8; i++) {                                                 // sparks rising
      const sp = this.spots[i + 20], age = (t * 1.4 + sp[0] * 90) % 90;
      g.fillStyle(0xffc860, 1 - age / 90); g.fillRect(x - 20 + sp[1] * 40 + Math.sin(age * 0.2 + i) * 6, y - 20 - age * 1.6, 2, 2);
    }
  }
  /** The camp: night sky with a moon and stars, pine treeline, the clearing, logs; the fire's light (`big`). */
  genCamp(g, t, big = 1) {
    this.sky(g, 0x02040e, 0x0e1a2e, 8);
    for (let i = 0; i < 34; i++) { const sp = this.spots[i]; if ((t + i * 11) % 70 > 2) { g.fillStyle(0xe8f0ff, 0.7); g.fillRect(sp[0] * W, sp[1] * 150, 2, 2); } }
    g.fillStyle(0xe8f0ff, 0.9); g.fillCircle(520, 80, 18); g.fillStyle(0x0e1a2e, 0.9); g.fillCircle(528, 74, 16);
    for (const [base, col, sc] of [[230, 0x0a1220, 0.9], [262, 0x060a14, 1.2]]) {   // pines, two rows
      g.fillStyle(col, 1);
      for (let i = -1; i < 16; i++) { const x = i * 46 * sc + (base % 3) * 10, h = (70 + (i * 37) % 40) * sc; g.fillTriangle(x - 22 * sc, base, x + 22 * sc, base, x, base - h); g.fillTriangle(x - 16 * sc, base - h * 0.4, x + 16 * sc, base - h * 0.4, x, base - h * 1.1); }
      g.fillRect(0, base, W, 4);
    }
    g.fillStyle(0x10140e, 1); g.fillRect(0, 262, W, H - 262);
    this.glow(g, 320, 300, 230 * big, 0xff7a2a, 0.12);
    g.fillStyle(0x3a2414, 1); g.fillRoundedRect(150, 300, 90, 14, 6); g.fillRoundedRect(400, 302, 90, 14, 6);   // the logs they sit on
    g.fillStyle(0x5a3a1e, 1); g.fillRect(156, 300, 78, 3); g.fillRect(406, 302, 78, 3);
  }
  /** The camp at night, the beaten on the logs round the fire, the winner standing by it. */
  shot_gen_camp_camp(t, k, s) {
    this.genCamp(this.bg, t);
    this.posLosers([[170, 306, 1.6, 0, 1, true], [470, 308, 1.6, 0, 1, true], [214, 306, 1.4, 0, 1, true]], 0x3a1a0c);
    this.idle(404, 312, 2, t, true);
    this.hero.setTintMode(Phaser.TintModes.MULTIPLY).setTint(0xffc890);
    this.genFire(this.fx, 320, 312, t);
    if (s % 40 === 0) sfx('flame', 0.15, 0.8);
  }
  /** The torch under the chin: a close-up of the winner, blue-white light from below, darkness all round. */
  shot_gen_camp_torch(t, k, s) {
    this.bg.fillStyle(0x020306, 1); this.bg.fillRect(0, 0, W, H);
    this.hideLosers();
    this.closeUp(W / 2, 168, 5, t);
    this.hero.setTintMode(Phaser.TintModes.MULTIPLY).setTint(0xb8d0ff);
    const f = this.front;
    for (let i = 0; i < 8; i++) { f.fillStyle(0x000000, 0.12); f.fillRect(0, 0, W, 40 + i * 14); }   // darker toward the top: lit from below
    f.fillStyle(0xd8e8ff, 0.08); f.fillTriangle(W / 2 - 30, H, W / 2 + 30, H, W / 2, 190);   // the torch's beam
    this.glow(f, W / 2, 300, 50, 0xe8f0ff, 0.5);
    if (s === 1) sfx('menu', 0.4, 0.6);
    const line = '...AND THEY SAY IT STILL WALKS THESE WOODS.', n = Math.max(0, Math.floor((s - 14) / 2));
    if (s >= 14) this.storyT.setText(line.slice(0, n)).setPosition(W / 2, H - 58).setVisible(true);
  }
  /** The story: misty blue woods under the moon, a huge shadow walking between the trunks, two burning eyes. */
  shot_gen_camp_tale(t, k, s) {
    const g = this.bg;
    this.sky(g, 0x0a1020, 0x2a3a50, 8);
    g.fillStyle(0xd8e0f0, 0.9); g.fillCircle(180, 90, 30);
    for (const [col, n, w] of [[0x1a2434, 9, 14], [0x10161f, 7, 22]]) { g.fillStyle(col, 1); for (let i = 0; i < n; i++) g.fillRect(i * (W / n) + (w * 1.3) % 30, 0, w, H); }
    g.fillStyle(0x0a0e14, 1); g.fillRect(0, 290, W, H - 290);
    const x = 120 + s * 2.4;                                                      // the shadow, walking
    this.idle(x, 340, 4.5, t);
    this.hero.setTintMode(Phaser.TintModes.FILL).setTint(0x020306).setAlpha(0.92);
    const [hx, hy, ox, oy] = this.headOf(this.def);
    const ex = x + (hx - ox) * 4.5 * (this.hero.flipX ? -1 : 1), ey = 340 + (hy - oy) * 4.5;
    for (const d of [-10, 10]) { this.glow(this.fx, ex + d, ey, 12, 0xff3a1a, 0.6); this.fx.fillStyle(0xffe070, 1); this.fx.fillRect(ex + d - 2, ey - 1, 4, 3); }
    for (let i = 0; i < 6; i++) { this.front.fillStyle(0xc8d8f0, 0.07); this.front.fillEllipse(((i * 140 + s * (1 + i % 2)) % (W + 200)) - 100, 270 + (i % 3) * 18, 260, 30); }   // fog
    this.hideLosers();
    const line = 'SOMETHING TALL. SOMETHING HUNGRY.', n = Math.max(0, Math.floor((s - 20) / 2));
    if (s >= 20) this.storyT.setText(line.slice(0, n)).setPosition(W / 2, H - 58).setVisible(true);
    if (s === 30) sfx('rumble', 0.4, 0.6);
  }
  /** Back at the fire: BOO - everyone jumps, the fire flares, the winner laughs. */
  shot_gen_camp_jump(t, k, s) {
    const jump = s < 30 ? Math.sin(Math.min(1, s / 12) * Math.PI) * 40 : 0, shake = s < 24 ? (s % 2 ? 3 : -3) : 0;
    this.genCamp(this.bg, t, s < 20 ? 1.4 : 1);
    this.posLosers([[170 + shake, 306 - jump, 1.6, -0.15], [470 - shake, 308 - jump * 0.8, 1.6, 0.15], [214, 306 - jump * 1.2, 1.4, 0.1]], 0x3a1a0c);
    this.losers.forEach((l, i) => { if (l.def && l.s.visible) this.label(i, '!!', l.s.x, l.s.y - 120 - jump * 0.2, 16, '#ffffff').setOrigin(0.5).setStroke('#000000', 4); });
    this.idle(404, 312 - Math.abs(Math.sin(s * 0.3)) * 6, 2, t, true);
    this.hero.setTintMode(Phaser.TintModes.MULTIPLY).setTint(0xffc890);
    if (s > 16) this.label(5, 'HA HA HA!', 404, 196, 12, '#ffd860').setOrigin(0.5).setStroke('#000000', 4);
    this.genFire(this.fx, 320, 312, t, s < 20 ? 1.6 : 1);
    if (s === 0) { sfx('bighit', 0.6, 1.4); this.cameras.main.shake(140, 0.012); }
  }
  /** All quiet again... and in the trees behind them, two eyes open. */
  shot_gen_camp_eyes(t, k, s) {
    this.genCamp(this.bg, t);
    this.posLosers([[170, 306, 1.6, 0, 1, true], [470, 308, 1.6, 0, 1, true], [214, 306, 1.4, 0, 1, true]], 0x3a1a0c);
    this.idle(404, 312, 2, t, true);
    this.hero.setTintMode(Phaser.TintModes.MULTIPLY).setTint(0xffc890);
    this.genFire(this.fx, 320, 312, t);
    const open = ease((s - 40) / 20), blink = (s > 100 && s < 106) ? 0.1 : 1;
    if (open > 0) for (const d of [-9, 9]) { this.glow(this.bg, 112 + d, 214, 10, 0xff2a1a, 0.5 * open); this.bg.fillStyle(0xffe070, open); this.bg.fillRect(112 + d - 3, 213 - 2 * open * blink, 6, Math.max(1, 4 * open * blink)); }
    if (s === 40) sfx('curse', 0.4, 0.7);
  }
}
