// STORY MODE's world map (THE BIG 3's lands - ROOFTOP ROW, THE ROAD OF MARIGOLDS, SECTOR ZERO - get their skies from `landSkyBig3`), drawn in code (StoryMap's methods are copied onto StoryScene at the bottom of
// StoryScene.js; a name clash throws): the night sky and the regions' land (`drawWorld`, `decorate`), clouds
// over regions not in sight yet (`drawFog`), the paths and nodes every frame (`drawMap`, `drawNode`: spirits not
// freed yet as flaming balls of shadow (`drawShadowFlame`), freed ones as discs with the spirit's picture, rescue diamonds with the hollow fighter, warden crests, STAR CACHE chests, VESPERION's
// star), the little life in each region (`ambient`: motes, fireflies, neon flicker, pages, embers, sparks, shooting
// stars) and the trail you leave walking.
import { MAP, REGIONS, NODES, TIERS, nodeById, spiritById, nodeState, ART } from '../data/story.js';
import { showFighter, fighterById } from '../fighters/roster.js';

/** A tiny repeatable random number (the map's decorations are the same every visit). */
export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// how a new node fades in (frames), the spirit discs' size (radius px, picture scale)
const REVEAL = 50, DISC = { r: 14, art: 0.25 };
// a spirit not freed yet, as a flaming ball of shadow: its size (radius px), how many tongues of fire, how often its eyes open (frames)
const SHADE = { r: 12, tongues: 9, eyes: 400 };
// what drifts over each region (colour, how many alive at once, how they move): see `ambient`
const LIFE = {
  sanctum: { c: [0xd8b4ff, 0xffffff], n: 14, vy: -0.25, size: 1 }, gravemoon: { c: [0xc8ff7a, 0x7ad8e0], n: 16, vy: 0, size: 1, blink: true },
  neon: { c: [0xff4ad8, 0x3ae0ff], n: 12, vy: 0, size: 2, blink: true }, archive: { c: [0xf0e6c8], n: 10, vy: 0.3, size: 3, page: true },
  wilds: { c: [0xff8a3a, 0xffd060], n: 18, vy: -0.5, size: 1 }, machines: { c: [0x7aff9a], n: 12, vy: 0, size: 1, blink: true },
  edge: { c: [0xffffff, 0xd8b4ff], n: 10, vy: 0, size: 1, star: true },
  parade: { c: [0xffb0c8, 0xff8aa8, 0xff3a5a], n: 18, vy: 0.3, size: 2, page: true }, canvas: { c: [0xff6a8a, 0x5ab8ff, 0xffd060, 0x5ad86a], n: 14, vy: 0.35, size: 2 },
  foundry: { c: [0xffb03a, 0xff6a1a, 0xd8d8e0], n: 18, vy: -0.6, size: 1 },
  nomans: { c: [0xfff4b0, 0xffffff, 0x000000], n: 20, vy: 0, size: 2, blink: true },
  softhours: { c: [0xffffff, 0xffc8e6, 0x9af0e8], n: 16, vy: -0.2, size: 2, page: true },
  gameland: { c: [0xffd23f, 0xff6a8a, 0x5ae06a, 0x5ab8ff], n: 18, vy: -0.3, size: 2, star: true },
  mictlan: { c: [0xffa020, 0xffd040, 0xff6a1a, 0xff4a8a], n: 20, vy: 0.3, size: 2, page: true }, sector: { c: [0x3aff6a, 0xff2a2a, 0xffffff], n: 18, vy: 0.6, size: 1, blink: true, code: true },
};

/** The map's drawing (see the top of the file). */
export class StoryMap {
  /** The night sky, the stars, and each region's land shaped by its nodes, with its own things on it. */
  drawWorld(g) {
    const bands = [0x05040e, 0x07061a, 0x0a0824, 0x0d0a2c, 0x100c34];
    bands.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(-200, -200 + i * (MAP.h + 400) / bands.length, MAP.w + 400, (MAP.h + 400) / bands.length + 1); });
    for (let i = 0; i < 420; i++) { const x = rnd(i) * MAP.w, y = rnd(i + 999) * MAP.h, b = rnd(i + 77); g.fillStyle(b > 0.9 ? 0xffe08a : b > 0.75 ? 0xb48aff : 0xffffff, 0.25 + b * 0.6); g.fillRect(x, y, b > 0.93 ? 2 : 1, b > 0.93 ? 2 : 1); }
    for (let i = 0; i < 6; i++) { const x = rnd(i * 5 + 1) * MAP.w, y = rnd(i * 5 + 2) * MAP.h; g.fillStyle(0x3a1a6a, 0.08); g.fillCircle(x, y, 120 + rnd(i) * 120); }   // nebulae
    this.landSky(g);
    for (const [k, G] of Object.entries(REGIONS)) {
      const ns = NODES.filter((n) => n.region === k && !n.secret);         // (a SECRET's islet is drawn only once it's found - drawMap)
      g.fillStyle(0x020108, 1); for (const n of ns) g.fillCircle(n.x + 5, n.y + 12, 60);           // the island's shadow far below
      g.fillStyle(0x1a1228, 1); for (const n of ns) g.fillCircle(n.x, n.y + 7, 58);                // its cliff edge
      g.fillStyle(0x07060e, 1); for (const n of ns) g.fillCircle(n.x, n.y, 58);
      g.fillStyle(G.ground, 1); for (const n of ns) g.fillCircle(n.x, n.y, 54);
      g.fillStyle(0xffffff, 0.035); for (const n of ns) g.fillCircle(n.x - 6, n.y - 8, 40);
      const cx = ns.reduce((a, n) => a + n.x, 0) / ns.length, cy = ns.reduce((a, n) => a + n.y, 0) / ns.length;
      g.fillStyle(G.glow, 0.05); g.fillCircle(cx, cy, 150);
      this.decorate(g, k, G, ns);
    }
  }

  /** The wardens' lands' sky, drawn behind every island: THE NIGHT PARADE's blood moon, VIDEO GAME LAND's pixel
   *  rainbow and sun, THE BRASS FOUNDRY's giant gears and smokestack. */
  landSky(g) {
    {                                                   // a huge blood moon over the parade
      g.fillStyle(0xff3a5a, 0.08); g.fillCircle(330, 1160, 150); g.fillStyle(0x8a0a1e, 0.9); g.fillCircle(90, 1030, 34); g.fillStyle(0xc81e2a, 1); g.fillCircle(90, 1030, 30); g.fillStyle(0xff5a6a, 0.6); g.fillCircle(82, 1022, 12);
    }
    {                                                  // VIDEO GAME LAND: a big pixel rainbow over it and a smiling sun
      const RB = [0xff5a5a, 0xffb03a, 0xffe85a, 0x5ae06a, 0x5ab8ff, 0xb48aff];
      RB.forEach((c, i) => { for (let a = 0; a <= 40; a++) { const ang = Math.PI + a / 40 * Math.PI, rr = 210 - i * 8; g.fillStyle(c, 0.28); g.fillRect(830 + Math.cos(ang) * rr - 4, 610 + Math.sin(ang) * rr * 0.75 - 4, 8, 8); } });
      g.fillStyle(0xffe85a, 0.5); g.fillCircle(1040, 470, 20); g.fillStyle(0x07060e, 0.6); g.fillRect(1033, 465, 4, 4); g.fillRect(1043, 465, 4, 4); g.fillRect(1034, 474, 12, 2);
    }
    {                                                  // two giant gear silhouettes turning behind the land, a smokestack
      for (const [gx, gy, r] of [[1990, 520, 80], [1620, 330, 50]]) { g.fillStyle(0x1a120a, 0.9); g.fillCircle(gx, gy, r); for (let t = 0; t < 14; t++) { const a = t * Math.PI / 7; g.fillCircle(gx + Math.cos(a) * r, gy + Math.sin(a) * r, r * 0.16); } g.fillStyle(0x07060e, 1); g.fillCircle(gx, gy, r * 0.35); }
      g.fillStyle(0x2a2018, 1); g.fillRect(1975, 180, 14, 90); g.fillStyle(0xffb03a, 0.7); g.fillRect(1975, 176, 14, 4);
    }
    this.landSkyBig3(g);
  }

  /** THE BIG 3's skies: under the Night Parade's ROOFTOP ROW a burning city under a black eclipse (ROKUJIN's hell); over
   *  THE ROAD OF MARIGOLDS a setting marigold sun, strings of papel picado, a temple and a smoking volcano; behind SECTOR
   *  ZERO a giant dead monitor with WIPERWARE's red face, cables, falling code and error windows. */
  landSkyBig3(g) {
    {                                                  // ROOFTOP ROW: the burning city below the rooftops, a black eclipse
      g.fillStyle(0xff3a1a, 0.07); g.fillCircle(540, 1440, 220);
      g.fillStyle(0xff7a2a, 0.5); g.fillCircle(860, 1395, 30); g.fillStyle(0x000000, 1); g.fillCircle(860, 1395, 25); g.fillStyle(0xffd080, 0.9); g.fillCircle(878, 1378, 2);
      for (let i = 0; i < 22; i++) {
        const x = 230 + i * 30 + rnd(i + 300) * 10, h = 30 + rnd(i + 310) * 60; g.fillStyle(0x0a0306, 1); g.fillRect(x, 1480 - h, 24, h);
        for (let w = 0; w < 5; w++) if (rnd(i * 7 + w) > 0.45) { g.fillStyle(rnd(w + i) > 0.5 ? 0xff7a2a : 0xffb04a, 0.8); g.fillRect(x + 4 + (w % 3) * 6, 1480 - h + 6 + Math.floor(w / 3) * 8, 3, 4); }
        if (i % 3 === 0) { g.fillStyle(0xff4a1a, 0.9); g.fillTriangle(x + 4, 1480 - h, x + 12, 1480 - h - 14, x + 20, 1480 - h); g.fillStyle(0xffd060, 0.9); g.fillTriangle(x + 9, 1480 - h, x + 12, 1480 - h - 7, x + 15, 1480 - h); }
      }
    }
    {                                                  // THE ROAD OF MARIGOLDS: a setting marigold sun, a temple, a volcano, papel picado
      g.fillStyle(0xffa020, 0.08); g.fillCircle(2310, 220, 260);
      g.fillStyle(0xff8a1a, 0.35); g.fillCircle(2560, 30, 46); g.fillStyle(0xffc040, 0.5); g.fillCircle(2560, 30, 32);
      g.fillStyle(0x1a0c08, 1); for (let st = 0; st < 5; st++) g.fillRect(2540 + st * 8, 480 - (st + 1) * 14, 84 - st * 16, 14); g.fillStyle(0xffa020, 0.6); g.fillRect(2576, 405, 12, 5);   // a stepped temple with a fire on top
      g.fillStyle(0x1a0c08, 1); g.fillTriangle(1990, 260, 2040, 150, 2090, 260); g.fillStyle(0xff5a1a, 0.7); g.fillRect(2032, 150, 16, 4); g.fillStyle(0x3a1a10, 0.4); g.fillCircle(2040, 130, 14); g.fillCircle(2050, 112, 18);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) {         // three strings of papel picado over the land
        const x = 2070 + i * 20, y = 40 + r * 150 + Math.sin(i / 23 * Math.PI) * 26; g.fillStyle(0x3a2a20, 1); g.fillRect(x, y, 20, 1);
        g.fillStyle([0xff4a8a, 0xffd040, 0x3ad8c8, 0xff7a1a, 0xb05aff][(i + r) % 5], 0.85); g.fillRect(x + 3, y + 1, 13, 10); g.fillStyle(0x07060e, 0.6); g.fillRect(x + 7, y + 4, 2, 2); g.fillRect(x + 11, y + 4, 2, 2);
      }
    }
    {                                                  // SECTOR ZERO: a giant dead monitor with his face, cables, falling code
      const mx = 2140, my = 980; g.fillStyle(0x0c0e0c, 1); g.fillRect(mx - 120, my - 90, 240, 180); g.fillStyle(0x1a1e1a, 1); g.fillRect(mx - 110, my - 80, 220, 150);
      g.fillStyle(0x200404, 1); g.fillRect(mx - 100, my - 70, 200, 130); g.fillStyle(0xff2a2a, 0.8); g.fillRect(mx - 50, my - 30, 22, 8); g.fillRect(mx + 28, my - 30, 22, 8);
      for (let q = 0; q < 9; q++) g.fillRect(mx - 45 + q * 10, my + 18 + (q % 2) * 6, 7, 6);                      // his grin
      for (let y = my - 70; y < my + 60; y += 3) { g.fillStyle(0x000000, 0.3); g.fillRect(mx - 100, y, 200, 1); }
      g.fillStyle(0x0c0e0c, 1); g.fillRect(mx - 20, my + 90, 40, 30);
      for (let c = 0; c < 6; c++) { g.lineStyle(3, 0x0a0c0a, 1); g.beginPath(); g.moveTo(mx + 120, my - 40 + c * 18); for (let k = 1; k <= 6; k++) g.lineTo(mx + 120 + k * 60, my - 40 + c * 18 + Math.sin(k + c) * 30 - k * 20 + c * 10); g.strokePath(); }
      g.lineStyle(0);
      for (let i = 0; i < 40; i++) { const x = 2100 + rnd(i + 500) * 500, y = 480 + rnd(i + 520) * 700; g.fillStyle(0x3aff6a, 0.12 + rnd(i) * 0.15); for (let k = 0; k < 6; k++) g.fillRect(x, y + k * 6, 2, 4); }   // columns of falling code
      for (const [x, y] of [[2580, 470], [2160, 560], [2590, 1010]]) { g.fillStyle(0xd8d8d8, 0.8); g.fillRect(x - 30, y - 16, 60, 32); g.fillStyle(0xc81e1e, 0.9); g.fillRect(x - 30, y - 16, 60, 7); g.fillStyle(0x07060e, 0.8); g.fillRect(x - 20, y - 2, 40, 2); g.fillRect(x - 20, y + 4, 28, 2); }
    }
  }

  /** The things on a region: scattered round its nodes but never on top of one. */
  decorate(g, k, G, ns) {
    const spots = [];
    for (let i = 0; i < ns.length * 4; i++) {
      const n = ns[i % ns.length], a = rnd(i * 3 + k.length) * Math.PI * 2, r = 22 + rnd(i * 7 + k.length) * 30, x = n.x + Math.cos(a) * r, y = n.y + Math.sin(a) * r;
      if (NODES.every((m) => Math.hypot(m.x - x, m.y - y) > 20)) spots.push([x, y, i]);
    }
    const D = 0x07060e;
    for (const [x, y, i] of spots) {
      const v = rnd(i + 5);
      if (k === 'sanctum') {
        if (v < 0.5) { g.fillStyle(0xd8d0e8, 1); g.fillRect(x - 2, y - 10 + v * 8, 4, 10 - v * 8); g.fillStyle(0x8a84a8, 1); g.fillRect(x + 1, y - 10 + v * 8, 1, 10 - v * 8); g.fillStyle(D, 1); g.fillRect(x - 3, y, 6, 1); }   // broken columns
        else { g.fillStyle([0xff5a7a, 0x5ab8ff, 0xffd060, 0x9a5af0][i % 4], 0.8); g.fillTriangle(x, y - 4, x + 4, y + 2, x - 3, y + 3); }                  // shards of the window
      } else if (k === 'gravemoon') {
        if (v < 0.45) { g.fillStyle(0x8a9aa8, 1); g.fillRoundedRect(x - 3, y - 8, 7, 9, 3); g.fillStyle(D, 1); g.fillRect(x - 1, y - 6, 3, 1); }         // gravestones
        else if (v < 0.75) { g.fillStyle(0x1a4a5a, 1); g.fillEllipse(x, y, 22, 6); g.fillStyle(0x7ad8e0, 0.4); g.fillRect(x - 6, y - 1, 5, 1); }          // black water
        else { g.fillStyle(0x0a1a12, 1); g.fillTriangle(x, y - 16, x - 6, y, x + 6, y); }                                                                 // dead pines
      } else if (k === 'neon') {
        const h = 10 + v * 18; g.fillStyle(0x140a20, 1); g.fillRect(x - 5, y - h, 10, h);
        for (let w = 0; w < h - 4; w += 4) { g.fillStyle(rnd(i + w) > 0.5 ? 0xff4ad8 : 0x3ae0ff, rnd(i * w + 1) > 0.4 ? 0.9 : 0.15); g.fillRect(x - 3, y - h + 2 + w, 2, 2); g.fillRect(x + 1, y - h + 2 + w, 2, 2); }
      } else if (k === 'archive') {
        if (v < 0.55) { g.fillStyle(0x4a2a14, 1); g.fillRect(x - 7, y - 14, 14, 14); for (let s = 0; s < 6; s++) { g.fillStyle([0xb83a3a, 0x3a6ab8, 0xd8a838, 0x4a9a5a][(i + s) % 4], 1); g.fillRect(x - 6 + s * 2, y - 13 + (s % 2) * 7, 2, 6); } }   // shelves
        else { g.fillStyle(0xf0e6c8, 0.9); g.fillRect(x - 4, y - 3, 8, 6); g.fillStyle(0x8a7a5a, 1); g.fillRect(x - 3, y - 1, 6, 1); }                       // loose pages
      } else if (k === 'wilds') {
        if (v < 0.5) { g.fillStyle(0x1a4a1e, 1); g.fillTriangle(x, y - 18, x - 7, y, x + 7, y); g.fillStyle(0x3a2a14, 1); g.fillRect(x - 1, y, 2, 3); }    // trees
        else if (v < 0.8) { g.fillStyle(0xff6a1a, 1); g.fillTriangle(x, y - 10, x - 4, y, x + 4, y); g.fillStyle(0xffd060, 1); g.fillTriangle(x, y - 5, x - 2, y, x + 2, y); }   // fires
        else { g.fillStyle(0x1a4a7a, 1); g.fillEllipse(x, y, 20, 7); }                                                                                    // pools
      } else if (k === 'machines') {
        if (v < 0.5) { g.fillStyle(0x6a6a5a, 1); g.fillCircle(x, y, 6); for (let t = 0; t < 8; t++) g.fillRect(x + Math.cos(t * 0.785) * 7 - 1, y + Math.sin(t * 0.785) * 7 - 1, 3, 3); g.fillStyle(G.ground, 1); g.fillCircle(x, y, 2); }   // gears
        else { g.fillStyle(0x3a3a2e, 1); g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle(0x7aff9a, 0.7); g.fillRect(x - 3, y - 3, 6, 1); }                  // blocks
      } else if (k === 'parade' && y <= 1320) {
        if (v < 0.3) { g.fillStyle(0xc81e2a, 1); g.fillRect(x - 7, y - 14, 2, 14); g.fillRect(x + 5, y - 14, 2, 14); g.fillRect(x - 10, y - 16, 20, 3); g.fillRect(x - 8, y - 11, 16, 2); g.fillStyle(0x1a0a0a, 1); g.fillRect(x - 10, y - 17, 20, 1); }   // torii gates
        else if (v < 0.6) { g.fillStyle(0x2a1a14, 1); g.fillRect(x, y - 16, 1, 6); g.fillStyle(0xff6a3a, 1); g.fillRoundedRect(x - 3, y - 11, 7, 9, 3); g.fillStyle(0xffd060, 0.8); g.fillRect(x - 1, y - 9, 3, 5); }   // paper lanterns
        else { g.fillStyle(0x2a1418, 1); g.fillRect(x - 1, y - 10, 2, 10); g.fillStyle(0xff8aa8, 0.9); g.fillCircle(x - 4, y - 12, 5); g.fillCircle(x + 4, y - 13, 5); g.fillStyle(0xffb0c8, 0.9); g.fillCircle(x, y - 16, 4); }   // cherry trees
      } else if (k === 'canvas') {
        if (v < 0.6) { g.fillStyle([0xff6a8a, 0x5ab8ff, 0xffd060, 0x5ad86a, 0x9a5af0][i % 5], 0.9); g.fillCircle(x, y, 3 + v * 6); g.fillCircle(x + 5, y + 2, 2); }   // paint splats
        else { g.fillStyle(0x8a5a2a, 1); g.fillRect(x - 1, y - 12, 2, 12); g.fillStyle(0xf0ead8, 1); g.fillRect(x - 6, y - 14, 12, 9); }                // little easels
      } else if (k === 'foundry') {
        if (v < 0.4) { g.fillStyle(0x2a2018, 1); g.fillRect(x - 3, y - 22, 6, 22); g.fillStyle(0xffb03a, 0.8); g.fillRect(x - 3, y - 24, 6, 2); }       // chimneys
        else if (v < 0.75) { g.fillStyle(0x8a6a3a, 1); g.fillCircle(x, y, 5); for (let t = 0; t < 6; t++) g.fillRect(x + Math.cos(t * 1.05) * 6 - 1, y + Math.sin(t * 1.05) * 6 - 1, 3, 3); g.fillStyle(G.ground, 1); g.fillCircle(x, y, 2); }   // brass gears
        else { g.fillStyle(0x5a5a62, 1); g.fillRect(x - 10, y - 2, 20, 4); g.fillStyle(0x7a7a82, 1); g.fillRect(x - 10, y - 2, 20, 1); }                // pipes
      } else if (k === 'nomans') {
        if (v < 0.35) { g.fillStyle(0xc8b860, 1); g.fillRect(x - 9, y - 16, 18, 16); g.fillStyle(0xa89848, 1); for (let s = 0; s < 4; s++) g.fillRect(x - 8 + s * 5, y - 16, 1, 16); g.fillStyle(0x07060e, 1); g.fillRect(x - 3, y - 10, 6, 10); }   // a wall with a doorway into nothing
        else if (v < 0.6) { g.fillStyle(0xfff8d0, 0.9); g.fillRect(x - 7, y - 2, 14, 3); g.fillStyle(0xfff8d0, 0.12); g.fillEllipse(x, y, 30, 10); }                 // a strip light lying on the floor
        else if (v < 0.8) { g.fillStyle(0x1a1408, 1); g.fillEllipse(x, y, 16, 6); g.fillStyle(0x07060e, 1); g.fillEllipse(x, y, 10, 3); }                          // a dark wet stain
        else { g.fillStyle(0x07060e, 1); g.fillRect(x - 1, y - 14, 2, 14); g.fillStyle(0x3aff6a, 0.9); g.fillRect(x - 6, y - 18, 12, 5); }                         // an EXIT sign on a pole
      } else if (k === 'softhours') {
        if (v < 0.35) { g.fillStyle(0xf8f8ff, 1); g.fillRect(x - 10, y - 5, 20, 10); g.fillStyle(0x9af0e8, 1); g.fillRect(x - 8, y - 3, 16, 6); g.fillStyle(0xffffff, 0.7); g.fillRect(x - 6, y - 2, 6, 1); }                   // a little tiled pool
        else if (v < 0.55) { g.fillStyle(0xff9ad0, 1); g.fillRect(x - 3, y - 14, 7, 12); g.fillStyle(0xffe85a, 1); g.fillRect(x + 2, y - 8, 1, 1); g.fillStyle(0x000000, 0.2); g.fillEllipse(x, y + 1, 10, 3); }        // a door standing on its own
        else if (v < 0.8) { g.fillStyle(0xffffff, 0.9); g.fillCircle(x - 4, y - 12, 5); g.fillCircle(x + 3, y - 13, 6); g.fillStyle(0x3ab8b0, 1); g.fillCircle(x, y - 12, 1.5); }                                  // a cloud with an eye, low to the ground
        else { g.fillStyle(0xd8d0e8, 1); for (let st = 0; st < 4; st++) g.fillRect(x - 6 + st * 3, y - 3 - st * 4, 4, 3); }                                                                                        // stairs to nowhere
      } else if (k === 'gameland') {
        if (v < 0.3) { g.fillStyle(0x07060e, 1); g.fillRect(x - 6, y - 14, 12, 12); g.fillStyle(0xf8b030, 1); g.fillRect(x - 5, y - 13, 10, 10); g.fillStyle(0xffffff, 1); g.fillRect(x - 2, y - 11, 4, 1); g.fillRect(x + 1, y - 10, 1, 2); g.fillRect(x - 1, y - 8, 2, 1); g.fillRect(x - 1, y - 6, 2, 1); }   // ? blocks
        else if (v < 0.55) { g.fillStyle(0x07060e, 1); g.fillRect(x - 7, y - 16, 14, 16); g.fillStyle(0x3ac84a, 1); g.fillRect(x - 5, y - 12, 10, 12); g.fillRect(x - 7, y - 16, 14, 5); g.fillStyle(0x9af09a, 1); g.fillRect(x - 4, y - 15, 2, 15); }   // green pipes
        else if (v < 0.8) { g.fillStyle(0xffd23f, 1); g.fillEllipse(x, y - 4, 5, 8); g.fillStyle(0xfff0a0, 1); g.fillRect(x - 1, y - 7, 1, 5); }                                // coins
        else { g.fillStyle(0x2a8a2a, 1); g.fillCircle(x, y - 6, 7); g.fillCircle(x + 6, y - 4, 5); g.fillStyle(0x07060e, 1); g.fillRect(x - 2, y - 7, 1, 2); g.fillRect(x + 2, y - 7, 1, 2); }   // smiling bushes
      } else if (k === 'parade' && y > 1320) {                            // ROOFTOP ROW: rooftops, water towers, neon signs, hanging masks
        if (v < 0.3) { g.fillStyle(0x3a2a20, 1); g.fillRect(x - 6, y - 10, 12, 8); g.fillRect(x - 5, y - 2, 1, 6); g.fillRect(x + 4, y - 2, 1, 6); g.fillStyle(0x4a3a2a, 1); g.fillTriangle(x - 7, y - 10, x, y - 15, x + 7, y - 10); }   // a water tower
        else if (v < 0.55) { g.fillStyle(0x07060e, 1); g.fillRect(x - 2, y - 18, 5, 18); g.fillStyle(rnd(i) > 0.5 ? 0xff3a6a : 0x3ae0ff, 0.9); for (let q = 0; q < 4; q++) g.fillRect(x - 1, y - 16 + q * 4, 3, 2); }     // a neon sign
        else if (v < 0.8) { g.fillStyle(0x2a1a14, 1); g.fillRect(x - 9, y - 12, 18, 1); for (let q = 0; q < 3; q++) { g.fillStyle([0xf0f0e8, 0xc8202a, 0x3aa8c8][q], 1); g.fillRoundedRect(x - 8 + q * 6, y - 11, 5, 6, 2); g.fillStyle(0x07060e, 1); g.fillRect(x - 7 + q * 6, y - 9, 1, 1); g.fillRect(x - 5 + q * 6, y - 9, 1, 1); } }   // masks hung on a line
        else { g.fillStyle(0x5a5a62, 1); g.fillRect(x - 6, y - 6, 12, 6); g.fillStyle(0x3a3a42, 1); g.fillCircle(x, y - 3, 2); }   // an AC unit
      } else if (k === 'mictlan') {
        if (v < 0.3) { g.fillStyle(0x7a5a3a, 1); g.fillRect(x - 1, y - 14, 2, 14); g.fillRect(x - 5, y - 10, 10, 2); g.fillStyle(0xff9a1a, 1); g.fillCircle(x - 3, y, 2); g.fillCircle(x + 3, y, 2); g.fillCircle(x, y - 1, 2); }   // a wooden cross with marigolds
        else if (v < 0.55) { g.fillStyle(0xf0e8d8, 1); g.fillRect(x - 2, y - 6, 4, 6); g.fillStyle(0xffd060, 1); g.fillTriangle(x - 2, y - 6, x, y - 11 - Math.floor(v * 4), x + 2, y - 6); g.fillStyle(0xffd060, 0.15); g.fillCircle(x, y - 7, 7); }   // a candle
        else if (v < 0.8) { g.fillStyle(0xf8f0e0, 1); g.fillCircle(x, y - 5, 5); g.fillRect(x - 3, y - 2, 6, 3); g.fillStyle(0x07060e, 1); g.fillRect(x - 3, y - 6, 2, 2); g.fillRect(x + 1, y - 6, 2, 2); g.fillStyle([0xff4a8a, 0x3ad8c8, 0xffa020][i % 3], 1); g.fillRect(x - 1, y - 10, 2, 2); }   // a sugar skull
        else { g.fillStyle(0xff8a1a, 1); for (let q = 0; q < 5; q++) g.fillCircle(x + Math.cos(q * 1.26) * 3, y + Math.sin(q * 1.26) * 3, 2); g.fillStyle(0xffd040, 1); g.fillCircle(x, y, 2); }   // a marigold
      } else if (k === 'sector') {
        if (v < 0.3) { g.fillStyle(0x1a1e1a, 1); g.fillRect(x - 7, y - 14, 14, 14); for (let q = 0; q < 4; q++) { g.fillStyle(rnd(i + q) > 0.5 ? 0x3aff6a : 0xff2a2a, 0.9); g.fillRect(x - 5, y - 12 + q * 3, 2, 1); } }   // a server rack
        else if (v < 0.55) { g.fillStyle(0x2a2e2a, 1); g.fillRect(x - 6, y - 10, 12, 9); g.fillStyle(rnd(i) > 0.4 ? 0x1a3a8a : 0x200404, 1); g.fillRect(x - 5, y - 9, 10, 6); g.fillStyle(0x2a2e2a, 1); g.fillRect(x - 2, y - 1, 4, 2); }   // a dead CRT
        else if (v < 0.8) { g.fillStyle(0x07060e, 1); g.fillRect(x - 10, y - 1, 20, 2); g.fillStyle(0x3aff6a, 0.6); g.fillRect(x - 10 + (i * 3) % 18, y - 1, 2, 2); }   // a cable with data in it
        else { g.fillStyle(0xd8d8d8, 1); g.fillRect(x - 7, y - 8, 14, 9); g.fillStyle(0xc81e1e, 1); g.fillRect(x - 7, y - 8, 14, 3); g.fillStyle(0x07060e, 1); g.fillRect(x - 4, y - 3, 8, 1); }   // an error window lying on the ground
      } else if (k === 'edge') {
        g.fillStyle(0xffffff, 0.3 + v * 0.6); g.fillRect(x - 1, y - 4, 2, 8); g.fillRect(x - 4, y - 1, 8, 2);                                             // fallen stars
      }
    }
    if (k === 'sanctum') { const [wx, wy] = [290, 535]; g.lineStyle(3, 0xd8d0e8, 0.6); g.strokeCircle(wx, wy, 26); g.lineStyle(1, 0xd8d0e8, 0.4); for (let s = 0; s < 8; s++) if (s !== 2 && s !== 5) g.lineBetween(wx, wy, wx + Math.cos(s * 0.785) * 26, wy + Math.sin(s * 0.785) * 26); }   // the empty rose window
    if (k === 'gravemoon') { g.fillStyle(0xe8f0e0, 0.9); g.fillCircle(620, 200, 26); g.fillStyle(0x08061c, 1); g.fillCircle(632, 194, 24); }   // a moon bitten away
    if (k === 'parade') for (let i = 0; i < 18; i++) {                    // a string of paper lanterns along the parade's road
      const n = i / 17, x = 120 + n * 520, y = 1150 + Math.sin(n * Math.PI * 2) * 30 + (i % 2) * 3;
      g.fillStyle(0x2a1a14, 1); g.fillRect(x - 15, y - 4, 30, 1); g.fillStyle(i % 3 ? 0xff6a3a : 0xffd060, 0.85); g.fillRoundedRect(x - 2, y - 3, 5, 7, 2);
    }
    if (k === 'canvas') for (let i = 0; i < 60; i++) {                    // one great wet brush stroke across the land
      const x = 1200 + i * 10, y = 1160 + Math.sin(i * 0.11) * 24;
      if (NODES.every((m) => Math.hypot(m.x - x, m.y - y) > 18)) { g.fillStyle([0xff6a8a, 0xffd060, 0x5ab8ff][Math.floor(i / 20)], 0.3); g.fillCircle(x, y, 7 - Math.abs(i - 30) / 10); }
    }
    if (k === 'mictlan') for (let i = 0; i < 46; i++) {                    // a road of marigold petals winding through the land
      const n = i / 45, x = 2090 + n * 440, y = 220 + Math.sin(n * Math.PI * 3) * 60;
      if (NODES.every((m) => Math.hypot(m.x - x, m.y - y) > 18)) { g.fillStyle(i % 2 ? 0xff9a1a : 0xffc040, 0.75); g.fillCircle(x, y, 2.5); g.fillCircle(x + 4, y + 2, 2); }
    }
    if (k === 'sector') for (let i = 0; i < 30; i++) {                     // circuit traces glowing across the ground
      const n = rnd(i + 900), x0 = 2200 + n * 340, y0 = 560 + rnd(i + 910) * 500, len = 20 + rnd(i + 920) * 40;
      if (NODES.every((m) => Math.hypot(m.x - x0, m.y - y0) > 18)) { g.fillStyle(0x3aff6a, 0.35); g.fillRect(x0, y0, len, 1); g.fillRect(x0 + len, y0, 1, 10); g.fillStyle(0x3aff6a, 0.7); g.fillRect(x0 + len - 1, y0 + 9, 3, 3); }
    }
    if (k === 'edge') { const f = nodeById('final'); g.fillStyle(0x1a1040, 1); g.fillCircle(f.x, f.y + 4, 34); g.fillStyle(0x07060e, 1); g.fillRect(f.x - 34, f.y + 4, 68, 34); }   // the observatory's dome
    g.lineStyle(0);
  }

  /** Clouds over the regions not in sight yet: soft heaps of puffs, lit on top (the layer drifts a little). */
  drawFog(g) {
    g.clear();
    for (const k of Object.keys(REGIONS)) {
      const ns = NODES.filter((n) => n.region === k && !n.secret); if (ns.some((n) => nodeState(n.id) !== 'hidden')) continue;
      g.fillStyle(0x0b0919, 0.96); for (const n of ns) g.fillCircle(n.x, n.y, 66);                 // a bank of night cloud
      ns.forEach((n, i) => {
        for (let q = 0; q < 3; q++) {
          const a = rnd(i * 9 + q) * Math.PI * 2, d = 14 + rnd(i * 13 + q) * 34, r = 18 + rnd(i + q * 3) * 14;
          g.fillStyle(0x1a1530, 0.7); g.fillEllipse(n.x + Math.cos(a) * d, n.y + Math.sin(a) * d * 0.6, r * 2.6, r);
        }
      });
      const cx = ns.reduce((a, n) => a + n.x, 0) / ns.length, cy = ns.reduce((a, n) => a + n.y, 0) / ns.length;
      g.fillStyle(0x2c2450, 0.9); g.fillCircle(cx, cy, 11); g.fillStyle(0x8a84a8, 1); g.fillRect(cx - 3, cy - 6, 6, 2); g.fillRect(cx + 2, cy - 5, 2, 4); g.fillRect(cx - 1, cy - 1, 3, 2); g.fillRect(cx - 1, cy + 3, 2, 2);   // a ?
    }
  }

  /** How far a node that's just come into sight has faded in (1 = fully). */
  revealK(id) {
    const i = this.fresh.indexOf(id); if (i < 0) return 1;
    const at = this.freshT && this.freshT[id] != null ? this.freshT[id] : 20 + i * 10;    // (in-session reveals start when they happen)
    return Math.max(0, Math.min(1, (this.t - at) / REVEAL));
  }

  /** Paths, nodes, the cursor, the trail and the region names (every frame). */
  drawMap() {
    const g = this.dyn, t = this.t; g.clear();
    for (const l of this.labels) {
      if (l.k) l.o.setVisible(this.zoomed && NODES.some((n) => n.region === l.k && nodeState(n.id) !== 'hidden'));
      else l.o.setVisible(nodeState(l.n.id) !== 'hidden').setAlpha(this.revealK(l.n.id));
    }
    for (const n of NODES) {                                               // a found SECRET's own little islet, rimmed with gold
      if (!n.secret || nodeState(n.id) === 'hidden') continue;
      const k = this.revealK(n.id), r = 36 * k, G = REGIONS[n.region]; if (r < 1) continue;
      g.fillStyle(0x020108, 1); g.fillCircle(n.x + 4, n.y + 10, r); g.fillStyle(0x1a1228, 1); g.fillCircle(n.x, n.y + 6, r);
      g.fillStyle(0xffd23f, 0.5 + 0.3 * Math.sin(t * 0.06)); g.fillCircle(n.x, n.y, r + 1); g.fillStyle(G.ground, 1); g.fillCircle(n.x, n.y, r - 2);
      g.fillStyle(0xffffff, 0.04); g.fillCircle(n.x - 5, n.y - 6, r * 0.7);
    }
    for (const n of NODES) {                                               // the paths: lit once both ends are cleared
      if (nodeState(n.id) === 'hidden') continue;
      for (const id of n.links) {
        if (n.warp === id) continue;                                         // (a BONUS portal's link is a jump, not a path)
        const m = nodeById(id), st = nodeState(id); if (st === 'hidden') continue;
        const lit = nodeState(n.id) === 'cleared' && st === 'cleared', len = Math.hypot(m.x - n.x, m.y - n.y), steps = Math.floor(len / 7), fade = this.revealK(id);
        for (let s = 1; s < steps; s++) {
          const k = s / steps; if (k * len < 12 || (1 - k) * len < 12) continue;
          const x = n.x + (m.x - n.x) * k, y = n.y + (m.y - n.y) * k;
          if (k > fade) continue;                                          // (a new path draws itself out)
          if (lit) { const w = (Math.sin(t * 0.08 - s * 0.6) + 1) / 2; g.fillStyle(0x07060e, 0.6); g.fillRect(x - 2, y - 1, 4, 4); g.fillStyle(REGIONS[m.region].glow, 0.5 + 0.4 * w); g.fillRect(x - 1.5, y - 1.5, 3, 3); }
          else if (s % 2) { g.fillStyle(0x07060e, 0.6); g.fillRect(x - 1.5, y - 0.5, 3, 3); g.fillStyle(st === 'locked' ? 0x6a6488 : 0xe8e0ff, 0.85); g.fillRect(x - 1, y - 1, 2, 2); }
        }
      }
    }
    for (const p of this.trail) { p.life--; g.fillStyle(p.c, p.life / 30); g.fillRect(p.x - 1, p.y - 1, 2, 2); p.y -= 0.2; }
    this.trail = this.trail.filter((p) => p.life > 0);
    for (const n of NODES) { const st = nodeState(n.id); if (st !== 'hidden') this.drawNode(g, n, st, t); }
    for (const d of this.discs) {                                          // each spirit's picture in its disc
      const st = nodeState(d.n.id), k = this.revealK(d.n.id), on = d.n.id === this.sel;
      d.img.setVisible(st !== 'hidden').setAlpha(k).setScale(DISC.art * (on ? 1.15 : 1) * (k < 1 ? 0.6 + 0.4 * k : 1));
      d.img.setY(d.n.y - (on ? 2 + Math.sin(t * 0.1) * 2 : 0));
      d.img.setVisible(st === 'cleared').clearTint();                    // (a spirit not freed yet is a flame of shadow - its picture shows only on the battle card)
    }
    for (const r of this.rescues) {                                        // the fighters waiting to be rescued, hollow until they are
      const st = nodeState(r.n.id), d = fighterById(r.n.ref).def;
      r.s.setVisible(st !== 'hidden'); if (st === 'hidden') continue;
      showFighter(r.s, d, Math.floor(t / 7), 0); r.s.setScale((d.menuScale || 2.4) * 0.24).setPosition(r.n.x, r.n.y + 9).setAlpha(this.revealK(r.n.id));
      if (st === 'cleared') r.s.clearTint(); else r.s.setTint(0x4a3a7a);
    }
    const s = nodeById(this.sel), pulse = 3 + Math.sin(t * 0.15) * 2, R = (n) => (n.kind === 'final' ? 26 : n.kind === 'boss' ? 19 : n.kind === 'fighter' ? 18 : 16) + pulse;
    g.lineStyle(2, 0xffffff, 0.95);                                        // the picked node: turning corner brackets
    for (let q = 0; q < 4; q++) { const a = t * 0.04 + q * Math.PI / 2; g.beginPath(); g.arc(s.x, s.y, R(s), a, a + 0.7); g.strokePath(); }
    g.lineStyle(0);
    if (this.walk || this.route.length) {                                  // where the route is heading
      const dest = nodeById(this.route.length ? this.route[this.route.length - 1] : this.walk.b.id);
      g.lineStyle(1, 0xffe08a, 0.6 + 0.3 * Math.sin(t * 0.3)); g.strokeCircle(dest.x, dest.y, 20 + (t % 20) * 0.4); g.lineStyle(0);
    }
    g.fillStyle(0x000000, 0.45); g.fillEllipse(this.pos.x, this.posGround + 3, 16, 5);   // your shadow
  }

  /** A spirit not freed yet: a flaming ball of shadow (nothing of the spirit shows until its battle card). Black-violet
   *  fire licks up round a dark core, its outer tongues in the tier's colour (MYTHIC: gold), embers rise off it, and
   *  two pale eyes open in it now and then; tier pips under it. Locked = the fire burns low and grey. */
  drawShadowFlame(g, n, sp, locked, open, k, pop, t) {
    const T = SHADE, c = locked ? 0x55506a : sp.tier === 5 ? 0xffd23f : TIERS[sp.tier - 1].color, r = T.r * pop * (n.id === this.sel ? 1.12 : 1), x = n.x, y = n.y + Math.sin(t * 0.05 + n.x) * 1.5;
    const tongue = (q, len, w, col, a) => {                                 // one tongue of fire, leaning up off the ball
      const ang = Math.PI * (1.05 + q / (T.tongues - 1) * 0.9), bx = x + Math.cos(ang) * r * 0.85, by = y + Math.sin(ang) * r * 0.85;
      const L = len * (0.65 + 0.35 * Math.sin(t * 0.21 + q * 1.9 + n.x)), sway = Math.sin(t * 0.13 + q) * 2;
      g.fillStyle(col, a * k); g.fillTriangle(bx - Math.sin(ang) * w, by + Math.cos(ang) * w, bx + Math.sin(ang) * w, by - Math.cos(ang) * w, bx + Math.cos(ang) * L * 0.45 + sway, by - L);
    };
    if (open) { g.fillStyle(c, (0.12 + 0.1 * Math.sin(t * 0.1 + n.x)) * k); g.fillCircle(x, y, r + 9); }
    g.fillStyle(0x000000, 0.45 * k); g.fillEllipse(n.x + 1, n.y + r + 3, r * 2, 6);
    g.fillStyle(0x05030a, 0.5 * k); g.fillCircle(x, y - 2, r + 9);                                            // a pool of dark round it
    for (let q = 0; q < T.tongues; q++) tongue(q, r * (locked ? 1.1 : 2.1), 6, 0x4a1a7a, locked ? 0.3 : 0.6);    // the shadow fire, violet-black
    for (let q = 0; q < T.tongues; q += 2) tongue(q, r * (locked ? 0.9 : 1.7), 2.5, c, locked ? 0.3 : 0.85);    // licks of the tier's colour
    g.fillStyle(0x07060e, k); g.fillCircle(x, y, r + 1.5);
    g.fillStyle(0x160c26, k); g.fillCircle(x, y, r);                                                            // the ball of shadow
    for (let q = 0; q < T.tongues; q++) tongue(q, r * (locked ? 0.6 : 1.3), 4, 0x140a24, 1);                   // the inner fire, nearly black
    g.fillStyle(0x07040c, k); g.fillCircle(x, y + 1, r * 0.68);
    g.fillStyle(c, 0.14 * k); g.fillCircle(x - r * 0.3, y - r * 0.3, r * 0.35);                                 // a glint of colour in the dark
    if (!locked) {
      const blink = (t + n.x * 7) % T.eyes;                                  // two pale eyes, now and then
      if (blink < 70) { const h = Math.min(1, blink / 8, (70 - blink) / 8) * 2; g.fillStyle(0xe8e0ff, 0.9 * k); g.fillRect(x - 4, y - h / 2, 2, h); g.fillRect(x + 2, y - h / 2, 2, h); }
      for (let q = 0; q < 3; q++) { const e = (t * 0.6 + q * 13 + n.x) % 30; g.fillStyle(q % 2 ? c : 0x9a5af0, (1 - e / 30) * 0.8 * k); g.fillRect(x - 6 + q * 6 + Math.sin(t * 0.1 + q) * 2, y - r - e, 2, 2); }   // embers
    }
    for (let q = 0; q < sp.tier; q++) { const px = n.x - (sp.tier - 1) * 3 + q * 6; g.fillStyle(0x07060e, k); g.fillRect(px - 2, n.y + r + 1, 5, 5); g.fillStyle(c, k); g.fillRect(px - 1, n.y + r + 2, 3, 3); }   // tier pips
  }

  /** A BONUS portal: a humming tear in the night - spinning rings of strip-light yellow and violet round a black
   *  hole, glitch blocks jumping off it. (Also drawn big on its battle card.) */
  drawPortal(g, x, y, r, t, k, look) {
    if (look === 'dream') {                                                 // THE SOFT HOURS' door: a pink door standing in a ring of pool water, an eye in its window
      g.fillStyle(0x9af0e8, (0.2 + 0.1 * Math.sin(t * 0.06)) * k); g.fillEllipse(x, y + r * 0.6, r * 3, r * 1.1);
      g.lineStyle(1.5, 0xffffff, 0.6 * k); g.strokeEllipse(x, y + r * 0.6, r * 2.2 + Math.sin(t * 0.08) * 3, r * 0.8); g.lineStyle(0);
      const dh = r * 1.6, dw = r * 0.95, bob = Math.sin(t * 0.05 + x) * 1.5;
      g.fillStyle(0x07060e, k); g.fillRect(x - dw / 2 - 1.5, y - dh * 0.65 - 1.5 + bob, dw + 3, dh + 3);
      g.fillStyle(0xff9ad0, k); g.fillRect(x - dw / 2, y - dh * 0.65 + bob, dw, dh); g.fillStyle(0xffc8e6, k); g.fillRect(x - dw / 2, y - dh * 0.65 + bob, 2, dh);
      g.fillStyle(0xffffff, k); g.fillEllipse(x, y - dh * 0.3 + bob, dw * 0.6, dw * 0.35); const look2 = Math.sin(t * 0.03) * 1.5; g.fillStyle(0x3ab8b0, k); g.fillCircle(x + look2, y - dh * 0.3 + bob, 1.8);
      g.fillStyle(0xffe85a, k); g.fillCircle(x + dw * 0.3, y + bob, 1.2);
      return;
    }
    const game = look === 'game', RAIN = [0xff5a5a, 0xffb03a, 0xffe85a, 0x5ae06a, 0x5ab8ff, 0xb48aff];
    g.fillStyle(game ? 0x7ae0ff : 0xe8d870, (0.12 + 0.08 * Math.sin(t * 0.1)) * k); g.fillCircle(x, y, r + 10);
    for (let q = 0; q < 6; q++) {                                           // the rings, turning (VIDEO GAME LAND's in rainbow)
      const a = t * (0.04 + q * 0.01) * (q % 2 ? -1 : 1), rr = r * (1 - q * 0.13);
      g.lineStyle(2, game ? RAIN[(q + Math.floor(t / 8)) % 6] : q % 2 ? 0x9a5af0 : 0xe8d870, 0.9 * k); g.beginPath(); g.arc(x, y, rr, a, a + Math.PI * 1.4); g.strokePath();
    }
    if (game) {                                                             // a sunny middle with a little pixel star, coins circling
      g.lineStyle(0); g.fillStyle(0x5ab8ff, k); g.fillCircle(x, y, r * 0.38); g.fillStyle(0xffe85a, k); g.fillRect(x - 1, y - 4, 2, 8); g.fillRect(x - 4, y - 1, 8, 2); g.fillRect(x - 2, y - 2, 4, 4);
      for (let q = 0; q < 3; q++) { const a = t * 0.05 + q * 2.1, w = Math.abs(Math.cos(t * 0.15 + q)) * 3 + 1; g.fillStyle(0xffd23f, k); g.fillEllipse(x + Math.cos(a) * (r + 5), y + Math.sin(a) * (r + 5), w, 5); }
      return;
    }
    g.lineStyle(0); g.fillStyle(0x000000, k); g.fillCircle(x, y, r * 0.38);
    g.fillStyle(0xfff4b0, 0.8 * k); g.fillRect(x - 1, y - 1, 2, 2);
    if ((t + x) % 23 < 5) for (let q = 0; q < 3; q++) { g.fillStyle([0xff2a6a, 0x2affe8, 0xe8d870][q], 0.8 * k); g.fillRect(x - r + Math.random() * r * 2, y - r + Math.random() * r * 2, 3 + Math.random() * 6, 2); }   // glitch blocks
  }

  /** One node on the map, drawn by its kind and state. */
  drawNode(g, n, st, t) {
    const k = this.revealK(n.id), pop = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.6 : 1, open = st === 'open', locked = st === 'locked', done = st === 'cleared';
    const glow = open ? 0.5 + 0.5 * Math.sin(t * 0.1 + n.x) : 0;
    if (k <= 0) return;
    if (k < 1) { g.fillStyle(0xffffff, (1 - k) * 0.6); g.fillCircle(n.x, n.y, 30 * (1 - k) + 6); }
    if (n.kind === 'portal') { this.drawPortal(g, n.x, n.y, 15 * pop * (n.id === this.sel ? 1.1 : 1), t, k, n.look); return; }
    if (n.kind === 'start') { g.fillStyle(0x07060e, k); g.fillCircle(n.x, n.y, 10); g.fillStyle(0xb48aff, k); g.fillPoints([{ x: n.x, y: n.y - 9 }, { x: n.x + 7, y: n.y }, { x: n.x, y: n.y + 9 }, { x: n.x - 7, y: n.y }], true); g.fillStyle(0xffffff, k); g.fillRect(n.x - 1, n.y - 3, 2, 2); return; }
    if (n.kind === 'spirit' && !done) { this.drawShadowFlame(g, n, spiritById(n.ref), locked, open, k, pop, t); }
    else if (n.kind === 'spirit') {
      const sp = spiritById(n.ref), c = TIERS[sp.tier - 1].color, r = DISC.r * pop;
      if (open) { g.fillStyle(c, 0.3 * glow * k); g.fillCircle(n.x, n.y, r + 7); }
      g.fillStyle(0x000000, 0.4 * k); g.fillEllipse(n.x + 1, n.y + r + 2, r * 2, 6);
      g.fillStyle(0x07060e, k); g.fillCircle(n.x, n.y, r + 2);
      g.fillStyle(locked ? 0x55506a : c, k); g.fillCircle(n.x, n.y, r);
      if (sp.tier === 5) {                                                 // MYTHIC: a turning ring of colours and orbiting sparks
        for (let q = 0; q < 12; q++) { const a0 = t * 0.03 + q * Math.PI / 6; g.fillStyle([0xffd23f, 0xff6ad8, 0x7ad8ff, 0x9aff7a][q % 4], k); g.slice(n.x, n.y, r, a0, a0 + Math.PI / 6, false); g.fillPath(); }
        for (let q = 0; q < 3; q++) { const a = -t * 0.05 + q * 2.1; g.fillStyle(0xffffff, k); g.fillRect(n.x + Math.cos(a) * (r + 6) - 1, n.y + Math.sin(a) * (r + 6) - 1, 2, 2); }
      }
      g.fillStyle(done ? 0x2a2040 : 0x150f26, k); g.fillCircle(n.x, n.y, r - 2);
      for (let s = 0; s < sp.tier; s++) { const x = n.x - (sp.tier - 1) * 3 + s * 6; g.fillStyle(0x07060e, k); g.fillRect(x - 2, n.y + r - 1, 5, 5); g.fillStyle(c, k); g.fillRect(x - 1, n.y + r, 3, 3); }   // tier pips
      if (done) { g.fillStyle(0x07060e, k); g.fillCircle(n.x + r - 2, n.y - r + 3, 5); g.fillStyle(0x7ad88a, k); g.fillCircle(n.x + r - 2, n.y - r + 3, 4); g.fillStyle(0xffffff, k); g.fillRect(n.x + r - 4, n.y - r + 3, 2, 2); g.fillRect(n.x + r - 2, n.y - r + 4, 2, 1); g.fillRect(n.x + r - 1, n.y - r + 1, 2, 2); }
    } else if (n.kind === 'fighter') {
      const r = 14 * pop, c = done ? 0xffe08a : 0xb48aff;
      if (!done) { g.fillStyle(0x9a5af0, (0.2 + 0.2 * Math.sin(t * 0.08)) * k); g.fillCircle(n.x, n.y, r + 8); }
      g.fillStyle(0x07060e, k); g.fillPoints([{ x: n.x, y: n.y - r - 2 }, { x: n.x + r + 2, y: n.y }, { x: n.x, y: n.y + r + 2 }, { x: n.x - r - 2, y: n.y }], true);
      g.fillStyle(locked ? 0x55506a : c, k); g.fillPoints([{ x: n.x, y: n.y - r }, { x: n.x + r, y: n.y }, { x: n.x, y: n.y + r }, { x: n.x - r, y: n.y }], true);
      g.fillStyle(done ? 0x2a2040 : 0x120a22, k); g.fillPoints([{ x: n.x, y: n.y - r + 3 }, { x: n.x + r - 3, y: n.y }, { x: n.x, y: n.y + r - 3 }, { x: n.x - r + 3, y: n.y }], true);
    } else if (n.kind === 'chest') {
      const bob = done ? 0 : Math.sin(t * 0.08 + n.x) * 1.5, y = n.y + bob;
      if (!done) { g.fillStyle(0xffe08a, (0.15 + 0.15 * Math.sin(t * 0.1)) * k); g.fillCircle(n.x, y, 16); for (let q = 0; q < 3; q++) { const a = t * 0.05 + q * 2.1; g.fillStyle(0xfff0c0, k); g.fillRect(n.x + Math.cos(a) * 13, y + Math.sin(a) * 9 - 2, 2, 2); } }
      g.fillStyle(0x000000, 0.4 * k); g.fillEllipse(n.x, n.y + 9, 20, 5);
      g.fillStyle(0x07060e, k); g.fillRect(n.x - 10, y - 5, 20, 14);
      g.fillStyle(locked ? 0x55506a : 0x8a5228, k); g.fillRect(n.x - 9, y - 4, 18, 12);
      g.fillStyle(locked ? 0x8a84a8 : 0xe8b030, k); g.fillRect(n.x - 9, y - 1, 18, 2); g.fillRect(n.x - 2, y - 2, 4, 5);
      if (done) { g.fillStyle(0x07060e, k); g.fillRect(n.x - 10, y - 13, 20, 8); g.fillStyle(0x6a3a1e, k); g.fillRect(n.x - 9, y - 12, 18, 6); }   // lid up, empty
      else { g.fillStyle(0xa8682e, k); g.fillRect(n.x - 9, y - 8, 18, 4); g.fillStyle(0xe8b030, k); g.fillRect(n.x - 9, y - 8, 18, 1); }
    } else {
      const fin = n.kind === 'final', r = (fin ? 18 : 13) * pop, c = fin ? 0xb48aff : 0xff3a4a;
      if (!done) { g.fillStyle(c, (0.18 + 0.15 * Math.sin(t * 0.07)) * k); g.fillCircle(n.x, n.y, r + 11); }
      const pts = (rr, rot) => Array.from({ length: fin ? 10 : 6 }, (_, q) => { const a = rot + q * Math.PI * 2 / (fin ? 10 : 6), rad = fin && q % 2 ? rr * 0.5 : rr; return { x: n.x + Math.cos(a) * rad, y: n.y + Math.sin(a) * rad }; });
      const rot = fin ? -Math.PI / 2 + Math.sin(t * 0.02) * 0.1 : Math.PI / 6;
      g.fillStyle(0x07060e, k); g.fillPoints(pts(r + 3, rot), true);
      g.fillStyle(locked ? 0x55506a : done ? 0xffe08a : c, k); g.fillPoints(pts(r, rot), true);
      g.fillStyle(0x120a14, k); g.fillPoints(pts(r * 0.62, rot), true);
      if (!fin) { g.fillStyle(done ? 0xffe08a : c, k); g.fillTriangle(n.x - 6, n.y - 3, n.x - 3, n.y - 9, n.x - 2, n.y - 3); g.fillTriangle(n.x + 6, n.y - 3, n.x + 3, n.y - 9, n.x + 2, n.y - 3); g.fillRect(n.x - 4, n.y - 2, 2, 2); g.fillRect(n.x + 2, n.y - 2, 2, 2); }   // horns and eyes
      else { g.fillStyle(0xffffff, k); g.fillCircle(n.x, n.y, 2 + Math.sin(t * 0.2)); }
    }
    if (locked && n.kind !== 'spirit') { g.fillStyle(0x07060e, k); g.fillRect(n.x - 4, n.y - 2, 8, 7); g.fillStyle(0xc9c4dc, k); g.fillRect(n.x - 3, n.y - 1, 6, 5); g.lineStyle(1.5, 0xc9c4dc, k); g.strokeCircle(n.x, n.y - 3, 2.5); g.lineStyle(0); }
    if (locked && n.kind === 'spirit') { g.fillStyle(0x07060e, k); g.fillRect(n.x + 6, n.y + 4, 8, 7); g.fillStyle(0xc9c4dc, k); g.fillRect(n.x + 7, n.y + 5, 6, 5); g.lineStyle(1.5, 0xc9c4dc, k); g.strokeCircle(n.x + 10, n.y + 3, 2.5); g.lineStyle(0); }
  }

  /** Makes the picture discs of every spirit node and the rescue sprites (world objects). */
  makeNodeArt() {
    this.discs = NODES.filter((n) => n.kind === 'spirit').map((n) => ({ n, img: this.add.image(n.x, n.y, ART.key, spiritById(n.ref).art).setScale(DISC.art).setDepth(2) }));
    this.rescues = NODES.filter((n) => n.kind === 'fighter').map((n) => ({ n, s: this.add.sprite(n.x, n.y + 9, 'ss_idle', 0).setDepth(2) }));
  }

  /** The little life over the regions in sight near the camera (drawn on the `life` layer, in the world). */
  ambient() {
    const g = this.life, t = this.t, cam = this.cameras.main, v = cam.worldView; g.clear();
    if (t % 4 === 0) for (const [k, L] of Object.entries(LIFE)) {
      if (this.amb.filter((p) => p.k === k).length >= L.n) continue;
      const ns = NODES.filter((n) => n.region === k && nodeState(n.id) !== 'hidden' && n.x > v.x - 60 && n.x < v.right + 60 && n.y > v.y - 60 && n.y < v.bottom + 60);
      if (!ns.length) continue;
      const n = ns[Math.floor(Math.random() * ns.length)], a = Math.random() * Math.PI * 2, d = Math.random() * 48;
      this.amb.push({ k, x: n.x + Math.cos(a) * d, y: n.y + Math.sin(a) * d * 0.7, vx: (Math.random() - 0.5) * 0.3, vy: L.vy * (0.5 + Math.random()), life: 140 + Math.random() * 140, max: 280, c: L.c[Math.floor(Math.random() * L.c.length)], ph: Math.random() * 9 });
    }
    for (const p of this.amb) {
      const L = LIFE[p.k]; p.life--; p.x += p.vx + (L.page ? Math.sin(t * 0.04 + p.ph) * 0.4 : 0); p.y += p.vy;
      let a = Math.min(1, p.life / 40, (p.max - p.life) / 40);
      if (L.blink) a *= (Math.sin(t * 0.15 + p.ph) + 1) / 2;
      g.fillStyle(p.c, a);
      if (L.page) { g.fillRect(p.x - 2, p.y - 1, 4 + Math.sin(t * 0.1 + p.ph) * 1.5, 3); }
      else if (L.code) { g.fillRect(p.x, p.y, 1, 3); g.fillStyle(p.c, a * 0.4); g.fillRect(p.x, p.y - 5, 1, 3); }
      else if (L.star) { const s = (Math.sin(t * 0.12 + p.ph) + 1) * 1.5; g.fillRect(p.x - s, p.y, s * 2 + 1, 1); g.fillRect(p.x, p.y - s, 1, s * 2 + 1); }
      else g.fillRect(p.x, p.y, L.size, L.size);
    }
    this.amb = this.amb.filter((p) => p.life > 0);
    if (t % 260 === 0) this.shooting = { x: v.x + Math.random() * v.width, y: v.y + Math.random() * v.height * 0.3, t: 0 };   // now and then a shooting star
    const S = this.shooting;
    if (S && S.t < 40) { S.t++; for (let q = 0; q < 8; q++) { g.fillStyle(0xffffff, (1 - q / 8) * (1 - S.t / 40)); g.fillRect(S.x + S.t * 5 - q * 4, S.y + S.t * 2 - q * 1.6, 2, 2); } }
  }
}
