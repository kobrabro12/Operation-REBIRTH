import {lowEffects} from '../performance.js';
// THE MENU LOOK ("bold arcade"): one kit every menu screen is built from, so the whole game reads as one thing.
//   ArcadeBg      the moving backdrop: dark base, two big slanted colour slabs drifting, speed stripes, sparks, vignette
//   titleBanner   a big slanted title plate top-left (slides in), with a small breadcrumb over it
//   panel         a slanted panel: hard drop shadow, dark body, a light top edge and the section's colour along the bottom
//   tab           a slanted label sitting on top of a panel
//   rowBar        the highlight behind the picked row in a list: a slanted colour bar with a chevron that slides in
//   hintBar       the bottom strip of controls, as key chips: [J] SELECT  [K] BACK
//   slant         the basic shape - a parallelogram leaning right
// Every screen has a section colour (ARC.sections): FIGHT red, OPTIONS blue, OTHER green, TRINKETS purple, SHOP gold...
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { settings } from '../settings.js';

export const ARC = {
  ink: 0x07060e, deep: 0x0d0b1a, panel: 0x14112a, panel2: 0x1c1838, line: 0x2c2650, edge: 0xe8e4ff, dim: 0x8a87a3,
  gold: 0xffd23f, white: 0xffffff,
  // how far a slanted shape leans (pixels across its height)
  skew: 8,
  sections: {
    fight: 0xff3b4e, options: 0x3b8bff, other: 0x2fe08a, trinkets: 0xb45cff, shop: 0xffb02e, files: 0xff6ad5,
    test: 0x7aff5a, achievements: 0xffd23f, stage: 0xff7a3b, title: 0x5ad0ff,
  },
};
export const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// a colour mixed toward black (k = 0..1 how much of the colour is left)
/** Two colours mixed: k = 0 all a, 1 all b. */
export const mix = (a, b, k) => { const ch = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k); return (ch(16) << 16) | (ch(8) << 8) | ch(0); };
export const shade = (c, k) => ((((c >> 16) & 255) * k) << 16) | ((((c >> 8) & 255) * k) << 8) | ((c & 255) * k);

/** The plain arcade parallelogram, whatever the menu style (the match HUD and match overlays use this). */
export function plainSlant(g, x, y, w, h, color, alpha = 1, sk = ARC.skew) {
  g.fillStyle(color, alpha);
  g.fillPoints([{ x: x + sk, y }, { x: x + w, y }, { x: x + w - sk, y: y + h }, { x, y: y + h }], true);
}

/**
 * The basic menu shape in the chosen MENU STYLE (settings.menuStyle): a parallelogram leaning right (its top edge
 * `sk` pixels right of its bottom) in BOLD ARCADE / RETRO REWIND, a longer lean in SLICK!, a rounded pill in
 * BUBBLE BLAST, a hand-sprayed wobbly one in GRAFFITI, a rectangle with a slipped slice in CORRUPTED CODE.
 */
export function slant(g, x, y, w, h, color, alpha = 1, sk = ARC.skew) {
  if (w <= 0 || h <= 0) return;
  const shape = STYLE.shape;
  if (shape === 'slant') return plainSlant(g, x, y, w, h, color, alpha, sk);
  g.fillStyle(color, alpha);
  if (shape === 'sleek') { const k = Math.min(sk * 1.7, w / 2); g.fillPoints([{ x: x + k, y }, { x: x + w, y }, { x: x + w - k, y: y + h }, { x, y: y + h }], true); return; }
  if (shape === 'round') { const r = Math.max(0, Math.min(9, h / 2 - 0.5, w / 2 - 0.5)); if (r < 1) g.fillRect(x, y, w, h); else g.fillRoundedRect(x, y, w, h, r); return; }
  if (shape === 'spray') {   // each corner nudged by a fixed amount from where it is, so the shape stays put frame to frame
    const j = (n) => ((hash(x * 3 + n, y * 7 - n) % 5) - 2) * Math.min(1, h / 12), k = sk * 1.2;
    g.fillPoints([{ x: x + k + j(1), y: y + j(2) }, { x: x + w + j(3), y: y + j(4) }, { x: x + w - k + j(5), y: y + h + j(6) }, { x: x + j(7), y: y + h + j(8) }], true);
    return;
  }
  // 'glitch': a plain block, and on bigger ones a thin slice pushed sideways
  if (h < 9 || w < 24) { g.fillRect(x, y, w, h); return; }
  const n = hash(x, y), sy = y + 2 + (n % Math.max(1, h - 6)), sh = 1 + (n % 3), off = ((n >> 4) % 9) - 4 || 3;
  g.fillRect(x, y, w, sy - y); g.fillRect(x + off, sy, w, sh); g.fillRect(x, sy + sh, w, y + h - sy - sh);
}

// a small fixed hash of two numbers (the same every frame - for wobble / glitches that don't flicker)
const hash = (a, b) => { let n = (Math.round(a) * 73856093) ^ (Math.round(b) * 19349663); n = (n ^ (n >>> 13)) * 1274126177; return (n ^ (n >>> 16)) >>> 0; };

// THE MENU STYLES (OPTIONS > MENU STYLE, saved as settings.menuStyle): the kit's colours, its basic shape and the
// look of its backdrop, panels, title plate and buttons. The match itself (HUD, banners) always stays BOLD ARCADE.
export const MENU_STYLES = [
  { id: 'arcade', btn: { base: 0x2e246c, lit: 0x5a46d8, stroke: '#07060e' },  name: 'BOLD ARCADE', shape: 'slant',
    pal: { ink: 0x07060e, deep: 0x0d0b1a, panel: 0x14112a, panel2: 0x1c1838, line: 0x2c2650, edge: 0xe8e4ff, dim: 0x8a87a3 } },
  // 80s VHS: a striped synthwave sun over a neon grid, scanlines, a tracking band, chrome plates
  { id: 'retro', btn: { base: 0x4a0c6a, lit: 0xff3bd0, stroke: '#2a0050' },  name: 'RETRO REWIND', shape: 'slant', titleColor: '#fff0ff', titleStroke: '#2a0050', titleShadow: '#3be0ff',
    pal: { ink: 0x0c0420, deep: 0x1a0838, panel: 0x1a0a36, panel2: 0x2a1050, line: 0x4a2080, edge: 0xffe0ff, dim: 0xa080c0 } },
  // candy bubbles rising through a deep blue sea, round glossy pills
  { id: 'bubble', btn: { base: 0x2a6ad8, lit: 0x5ad0ff, stroke: '#0a2a6a' },  name: 'BUBBLE BLAST', shape: 'round', titleColor: '#ffffff', titleStroke: '#0a2a6a', titleShadow: '#ff6ad5',
    pal: { ink: 0x081838, deep: 0x0e2654, panel: 0x14306a, panel2: 0x1c3c80, line: 0x3a5aa8, edge: 0xe8f6ff, dim: 0x9ab8e0 } },
  // a brick wall under a street light: sprayed tags and drips, wobbly hand-sprayed shapes, tape on the panels
  { id: 'graffiti', btn: { base: 0x3a3a3a, lit: 0xff3b4e, stroke: '#000000' },  name: 'GRAFFITI', shape: 'spray', titleColor: '#ffffff', titleStroke: '#000000', titleShadow: '#ff3b4e',
    pal: { ink: 0x140c0a, deep: 0x22160f, panel: 0x1c1616, panel2: 0x2c2222, line: 0x4a3a34, edge: 0xfff4e0, dim: 0xa89a8a } },
  // clean and modern: near-black, long lean, thin lines, no heavy shadows
  { id: 'slick', btn: { base: 0x141c2e, lit: 0x3b8bff, stroke: '#05070c' },  name: 'SLICK!', shape: 'sleek', titleColor: '#ffffff', titleStroke: '#05070c', titleShadow: '#05070c',
    pal: { ink: 0x05070c, deep: 0x0a0e18, panel: 0x0c1220, panel2: 0x141c2e, line: 0x24304a, edge: 0xffffff, dim: 0x7c8aa8 } },
  // a broken terminal: green code rain, torn scan lines, red/cyan ghosts, blocks with slipped slices
  { id: 'corrupt', code: { hi: 0x2aff6a, lit: 0x7aff9a, pale: 0xc8ffd8, dim: 0x003a10, mid: 0x5aff8a, c1: 0xff2a4a, c2: 0x2ae0ff }, btn: { base: 0x021008, lit: 0x0a5a24, stroke: '#000000', color: '#7aff9a' },  name: 'CORRUPTED CODE', shape: 'glitch', titleColor: '#7aff9a', titleStroke: '#000000', titleShadow: '#002a10',
    pal: { ink: 0x000000, deep: 0x020a04, panel: 0x031008, panel2: 0x082014, line: 0x0a3a1a, edge: 0xc8ffd8, dim: 0x5aa070 } },
  // WIPERWARE'S MALWARE (hidden: never picked in OPTIONS) - losing to him and leaving his win screen INFECTS your menus
  // with it until you beat him (infectMenus / cleanMenus): red and black, his red binary rain, error pop-ups, his skull
  { id: 'malware', hidden: true, code: { hi: 0xff2a2a, lit: 0xff7a7a, pale: 0xffd0d0, dim: 0x3a0006, mid: 0xff5a5a, c1: 0xff0000, c2: 0x3a0000 }, btn: { base: 0x1a0003, lit: 0x8a0010, stroke: '#000000', color: '#ff6a6a' },
    name: 'MALWARE', shape: 'glitch', gold: 0xff5a4a,
    sections: { fight: 0xff2020, options: 0xc0101c, other: 0xe02a2a, trinkets: 0x9a0a14, shop: 0xff4a3a, files: 0xd01830, test: 0xff3030, achievements: 0xff5a4a, stage: 0xb01020, title: 0xff2a2a }, titleColor: '#ff3030', titleStroke: '#000000', titleShadow: '#4a0008',
    pal: { ink: 0x000000, deep: 0x0a0002, panel: 0x100003, panel2: 0x200008, line: 0x4a0010, edge: 0xffc8c8, dim: 0xa05a5a } },
];
// the glitchy look's colours (CORRUPTED CODE's greens, MALWARE's reds), and whether a style uses that look
const K = () => STYLE.code || MENU_STYLES.find((m) => m.id === 'corrupt').code;
const isCode = (id) => id === 'corrupt' || id === 'malware';
// where the style you had before WIPERWARE's MALWARE is remembered (its presence = your menus are infected)
const INFECT_KEY = 'rebirth.malware';
/** Whether WIPERWARE's MALWARE has infected the menus (you lost to him and left his win screen; beating him cleans it). */
export function menusInfected() { try { return localStorage.getItem(INFECT_KEY) !== null; } catch (e) { return false; } }
/** WIPERWARE infects the menus: MALWARE until you beat him (your own style is kept to come back to). */
export function infectMenus() {
  try { if (!menusInfected()) localStorage.setItem(INFECT_KEY, settings.menuStyle === 'malware' ? 'arcade' : settings.menuStyle); } catch (e) { /* ignore */ }
  setMenuStyle('malware');
}
/** You beat WIPERWARE: the menus go back to the style you had. Returns true if they were infected. */
export function cleanMenus() {
  if (!menusInfected()) return false;
  let prev = 'arcade'; try { prev = localStorage.getItem(INFECT_KEY) || 'arcade'; localStorage.removeItem(INFECT_KEY); } catch (e) { /* ignore */ }
  setMenuStyle(prev); return true;
}
let STYLE = MENU_STYLES[0];
// every section's own colour and the gold, as they are (a style like MALWARE can override them, the others put them back)
const SECTIONS0 = { ...ARC.sections }, GOLD0 = ARC.gold;
/** The menu style in use (one of MENU_STYLES). */
export const menuStyle = () => STYLE;
/** Switches the menu style: recolours ARC (the kit's colours every menu reads) and remembers the choice in settings. */
export function setMenuStyle(id) {
  STYLE = MENU_STYLES.find((m) => m.id === id) || MENU_STYLES[0];
  settings.menuStyle = STYLE.id;
  Object.assign(ARC, STYLE.pal); ARC.gold = STYLE.gold ?? GOLD0;
  Object.assign(ARC.sections, SECTIONS0, STYLE.sections || {});   // (MALWARE turns every section red)
}

/**
 * A menu panel: drop shadow, body, light top edge and the section's colour along the bottom, dressed for the
 * menu style (chrome edge + grid for RETRO REWIND, gloss for BUBBLE BLAST, drips + tape for GRAFFITI, a thin
 * frame for SLICK!, ghost outlines for CORRUPTED CODE).
 */
export function panel(g, x, y, w, h, accent, { sk = ARC.skew, fill = ARC.panel, alpha = 0.94, lit = false } = {}) {
  const id = STYLE.id;
  if (id === 'slick') {
    slant(g, x, y, w, h, fill, alpha, sk);
    g.lineStyle(1, lit ? accent : ARC.line, 1); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.fillStyle(accent, 1); g.fillRect(x, y, 3, h); g.fillRect(x, y, Math.min(60, w), 1);
    g.fillStyle(ARC.edge, 0.06); g.fillRect(x + 3, y + 1, w - 4, Math.floor(h / 3));
    return;
  }
  if (isCode(id)) {
    slant(g, x, y, w, h, fill, alpha, sk);
    g.lineStyle(1, K().c1, 0.5); g.strokeRect(x - 1.5, y + 0.5, w, h);
    g.lineStyle(1, K().c2, 0.5); g.strokeRect(x + 2.5, y - 0.5, w, h);
    g.lineStyle(1, lit ? accent : K().hi, 0.9); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.fillStyle(accent, 1); g.fillRect(x + 1, y + h - 3, w - 2, 2);
    for (let i = 0; i < 5; i++) { const n = hash(x + i, y + w); g.fillStyle(i % 2 ? K().hi : accent, 0.5); g.fillRect(x + (n % Math.max(1, w - 30)), y + ((n >> 8) % Math.max(1, h)), 6 + (n % 24), 1); }
    return;
  }
  slant(g, x + 5, y + 5, w, h, 0x000000, 0.55, sk);
  slant(g, x, y, w, h, lit ? accent : shade(accent, 0.35), 1, sk);
  slant(g, x + 2, y + 2, w - 4, h - 5, fill, alpha, sk);
  if (id === 'bubble') {
    g.fillStyle(0xffffff, 0.07); g.fillRoundedRect(x + 6, y + 4, w - 12, Math.min(18, h / 3), 6);
    g.fillStyle(accent, 1); g.fillRoundedRect(x + 8, y + h - 5, w - 16, 3, 1);
    for (let i = 0; i < 3; i++) { g.fillStyle(0xffffff, 0.5 - i * 0.12); g.fillCircle(x + w - 16 - i * 9, y + 8 + (i % 2) * 2, 3 - i * 0.6); }
    return;
  }
  g.fillStyle(ARC.edge, 0.5); g.fillRect(x + sk + 2, y + 2, w - sk - 4, 1);
  g.fillStyle(accent, 1); g.fillRect(x + 2, y + h - 3, w - sk - 2, 3);
  if (id === 'retro') {
    for (let i = 0; i < 4; i++) { g.fillStyle([0x3be0ff, 0xffffff, 0xff6ad5, 0xb45cff][i], 0.7); g.fillRect(x + sk + 2, y + 3 + i, w - sk - 4, 1); }
    g.fillStyle(accent, 0.07);
    for (let gx = x + 14; gx < x + w - 8; gx += 16) g.fillRect(gx, y + 8, 1, h - 12);
    for (let gy = y + 16; gy < y + h - 4; gy += 16) g.fillRect(x + 4, gy, w - 10, 1);
    return;
  }
  if (id === 'graffiti') {
    for (let i = 0; i < 7; i++) {   // paint drips running off the bottom edge
      const n = hash(x + i * 31, y + h), dx = x + 8 + (n % Math.max(1, w - 20)), len = 4 + (n >> 6) % 14;
      g.fillStyle(accent, 1); g.fillRect(dx, y + h - 1, 2, len); g.fillCircle(dx + 1, y + h - 1 + len, 1.6);
    }
    g.fillStyle(0xe8dcb0, 0.75); g.fillRect(x + sk - 4, y - 3, 22, 7); g.fillRect(x + w - 26, y - 3, 22, 7);   // tape
    return;
  }
  for (let i = 0; i < 3; i++) slant(g, x + w - sk - 26 + i * 7, y + h - 9, 5, 5, accent, 0.9 - i * 0.25, 3);   // little go-faster slashes in the corner
  // BOLD ARCADE's personality: a fine diagonal hatch inside, a halftone bloom in the bottom-left, white corner brackets
  // and a lit outline when it's the picked panel
  if (h > 30 && w > 60) {
    g.lineStyle(1, accent, 0.05);
    for (let d = 10; d < w + h; d += 9) { const x1 = x + 4 + Math.max(0, d - h + 8), y1 = y + 4 + Math.min(d, h - 8), x2 = x + 4 + Math.min(d, w - sk - 8), y2 = y + 4 + Math.max(0, d - (w - sk - 8)); if (x2 > x1) g.lineBetween(x1, y1, x2, y2); }
    for (let yy = y + h - 8; yy > y + h - 46 && yy > y + 6; yy -= 6) for (let xx = x + 8; xx < x + 60 && xx < x + w - 10; xx += 6) {
      const k = (1 - (xx - x - 8) / 52) * (1 - (y + h - 8 - yy) / 38); if (k > 0.08) { g.fillStyle(accent, 0.22); g.fillCircle(xx, yy, k * 2.2); }
    }
    g.fillStyle(ARC.edge, 0.85); g.fillRect(x + sk + 4, y + 5, 10, 2); g.fillRect(x + sk + 4, y + 5, 2, 8);
    g.fillRect(x + w - sk - 16, y + h - 8, 10, 2); g.fillRect(x + w - sk - 8, y + h - 14, 2, 8);
    if (lit) { g.lineStyle(2, accent, 1); g.strokePoints([{ x: x + sk, y: y - 1 }, { x: x + w + 1, y: y - 1 }, { x: x + w - sk + 1, y: y + h + 1 }, { x: x - 1, y: y + h + 1 }], true); }
  }
}

// a slanted label on top of a panel (draw the text yourself at x + 10, y + 3)
export function tab(g, x, y, w, accent, on = true) {
  slant(g, x + 3, y + 3, w, 14, 0x000000, 0.5, 6);
  slant(g, x, y, w, 14, on ? accent : shade(accent, 0.45), 1, 6);
}

/**
 * The highlight behind the picked row, in the menu style: a colour bar that grows in (`grow` 0..1) with a pointer
 * at its left - a white chevron (BOLD ARCADE), a cyan chevron over chrome stripes (RETRO REWIND), a bobbing bubble
 * (BUBBLE BLAST), a sprayed bar with drips and a marker arrow (GRAFFITI), a thin underlined strip (SLICK!), a
 * flickering bar with a blinking block cursor (CORRUPTED CODE).
 */
export function rowBar(g, x, y, w, h, accent, t, grow = 1) {
  const ww = Math.max(10, w * Math.min(1, grow)), id = STYLE.id;
  if (id === 'slick') {
    g.fillStyle(accent, 0.22); g.fillRect(x, y, ww, h);
    g.fillStyle(accent, 1); g.fillRect(x, y, 3, h); g.fillRect(x, y + h - 1, ww, 1);
    g.fillStyle(0xffffff, 0.9); g.fillRect(x - 10 + Math.round(Math.sin(t * 0.2) * 2), y + h / 2, 6, 1);
    return;
  }
  if (isCode(id)) {
    const n = hash(Math.floor(t / 3), y), jit = (t % 50) < 4 ? (n % 7) - 3 : 0;
    g.fillStyle(K().c1, 0.5); g.fillRect(x - 2 + jit, y, ww, h); g.fillStyle(K().c2, 0.5); g.fillRect(x + 2 - jit, y, ww, h);
    slant(g, x, y, ww, h, accent, 1, 6);
    g.fillStyle(0x000000, 0.25); for (let yy = y + 1; yy < y + h; yy += 2) g.fillRect(x, yy, ww, 1);
    if ((t >> 4) % 2) { g.fillStyle(K().lit, 1); g.fillRect(x - 10, y + 2, 5, h - 4); }
    return;
  }
  slant(g, x + 3, y + 3, ww, h, id === 'retro' ? 0xff3bd0 : 0x000000, id === 'retro' ? 0.5 : 0.45, 6);
  slant(g, x, y, ww, h, accent, 1, 6);
  if (id === 'bubble') {
    g.fillStyle(0xffffff, 0.3); g.fillRoundedRect(x + 4, y + 2, Math.max(4, ww - 12), Math.max(2, Math.floor(h / 3)), Math.min(4, h / 6));
    const by = y + h / 2 + Math.round(Math.sin(t * 0.18) * 2);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(x - 8, by, 4); g.fillStyle(accent, 1); g.fillCircle(x - 8, by, 2.5); g.fillStyle(0xffffff, 1); g.fillCircle(x - 9, by - 1, 1);
    return;
  }
  slant(g, x, y, ww, Math.floor(h / 2), 0xffffff, 0.14, 3);
  const su = (t % 90) / 30; if (su < 1 && grow >= 1) { const sx = x + su * ww; slant(g, sx, y, Math.min(10, x + ww - sx), h, 0xffffff, 0.35, 6); }   // (a shine sweeping along it)
  if (grow >= 1) { const sp = 0.5 + 0.5 * Math.sin(t * 0.2); g.fillStyle(0xffffff, 0.5 + sp * 0.5); g.fillRect(x + ww - 6, y - 2 - sp * 2, 1, 5 + sp * 3); g.fillRect(x + ww - 8 - sp, y + 0.5, 5 + sp * 2, 1); }   // (a twinkle on its end)
  if (id === 'retro') for (let i = 0; i < 3; i++) slant(g, x + 2, y + h - 6 + i * 2, ww - 4, 1, [0xffd23f, 0xff7a3b, 0xff3b9e][i], 0.8, 1);
  if (id === 'graffiti') {
    for (let i = 0; i < 4; i++) { const n = hash(i * 17 + x, y), dx = x + 6 + (n % Math.max(1, ww - 14)), len = 3 + (n >> 6) % 7; g.fillStyle(accent, 1); g.fillRect(dx, y + h - 1, 2, len); }
    const cx = x - 12 + Math.round(Math.sin(t * 0.25) * 2), cy = y + h / 2;
    g.lineStyle(2, 0xffffff, 1); g.lineBetween(cx, cy, cx + 7, cy); g.lineBetween(cx + 3, cy - 3, cx + 7, cy); g.lineBetween(cx + 3, cy + 3, cx + 7, cy);
    return;
  }
  const cx = x - 9 + Math.round(Math.sin(t * 0.25) * 2);
  g.fillStyle(id === 'retro' ? 0x3be0ff : ARC.white, 1); g.fillTriangle(cx, y + 2, cx, y + h - 2, cx + 5, y + h / 2);
}

/**
 * A button's face in the menu style (makeButton draws every small button with it: BACK, FULL SCREEN, BUY ...).
 * (x, y, w, h) = the button, `base` / `lit` = its colours idle / hovered, `hover`, `press` (pushed in), `t` = a frame
 * count for the moving bits.
 */
export function buttonFace(g, x, y, w, h, base, lit, hover, press, t = 0) {
  const id = STYLE.id, p = press ? 1 : 0, c = hover ? lit : base;
  x += p; y += p;
  if (id === 'retro') {             // chrome: a sunset fade across the bottom, a neon edge, a magenta shadow
    slant(g, x + 3 - p, y + 3 - p, w, h, 0xff3bd0, 0.55, 5);
    slant(g, x, y, w, h, c, 1, 5);
    slant(g, x, y, w, Math.floor(h * 0.45), 0xffffff, hover ? 0.3 : 0.16, 3);
    for (let i = 0; i < 3; i++) slant(g, x + 1, y + h - 4 + i, w - 2, 1, [0xffd23f, 0xff7a3b, 0xff3b9e][i], 0.7, 1);
    g.fillStyle(hover ? 0x3be0ff : 0xffe0ff, hover ? 1 : 0.5); g.fillRect(x + 5, y, w - 5, 1);
    return;
  }
  if (id === 'bubble') {            // a fat glossy pill that swells a little under the pointer
    const s = hover ? 1 : 0, r = Math.min(9, (h + s * 2) / 2 - 0.5);
    g.fillStyle(0x000000, 0.35); g.fillRoundedRect(x - s, y - s + 3, w + s * 2, h + s * 2, r);
    g.fillStyle(shade(c, 0.6), 1); g.fillRoundedRect(x - s, y - s, w + s * 2, h + s * 2, r);
    g.fillStyle(c, 1); g.fillRoundedRect(x - s, y - s, w + s * 2, h + s * 2 - 2, r);
    g.fillStyle(0xffffff, hover ? 0.45 : 0.3); g.fillRoundedRect(x - s + 4, y - s + 2, Math.max(4, w * 0.6), Math.max(2, h * 0.3), Math.min(3, h * 0.15));
    g.fillStyle(0xffffff, 0.8); g.fillCircle(x + w - 6, y + 4, 1.5);
    return;
  }
  if (id === 'graffiti') {          // a sprayed blob with a fat marker outline and a drip or two
    slant(g, x + 3, y + 3, w, h, 0x000000, 0.7, 5);
    slant(g, x - 1, y - 1, w + 2, h + 2, 0x000000, 1, 5);
    slant(g, x, y, w, h, c, 1, 5);
    for (let i = 0; i < 2 + (hover ? 2 : 0); i++) { const n = hash(i * 11 + w, h), dx = x + 4 + (n % Math.max(1, w - 8)), len = 2 + (n >> 5) % 5 + (hover ? (t >> 2) % 3 : 0); g.fillStyle(c, 1); g.fillRect(dx, y + h, 2, len); }
    g.fillStyle(0xffffff, hover ? 0.6 : 0.3); g.fillRect(x + 5, y + 2, Math.min(10, w / 4), 1);
    return;
  }
  if (id === 'slick') {             // flat and thin: a dark plate with a hairline frame; a bar of colour slides in under the pointer
    g.fillStyle(ARC.panel, 0.92); g.fillRect(x, y, w, h);
    g.lineStyle(1, hover ? 0xffffff : ARC.line, 1); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.fillStyle(lit, 1); g.fillRect(x, y + h - 2, hover ? w : 6, 2);
    if (hover) { g.fillStyle(lit, 0.2); g.fillRect(x + 1, y + 1, w - 2, h - 3); }
    return;
  }
  if (isCode(id)) {           // a terminal box: green frame, red / cyan ghosts, it tears while hovered
    const jit = hover && (t % 20) < 3 ? (hash(t, w) % 5) - 2 : 0;
    g.fillStyle(0x000000, 0.9); g.fillRect(x, y, w, h);
    if (hover) { g.fillStyle(K().hi, 0.22); g.fillRect(x, y, w, h); }
    g.lineStyle(1, K().c1, 0.6); g.strokeRect(x - 1.5 + jit, y + 0.5, w, h - 1);
    g.lineStyle(1, K().c2, 0.6); g.strokeRect(x + 1.5 - jit, y + 0.5, w, h - 1);
    g.lineStyle(1, hover ? K().lit : c === base ? K().hi : c, 1); g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (hover && (t >> 3) % 2) { g.fillStyle(K().lit, 1); g.fillRect(x + w - 4, y + 3, 2, h - 6); }
    return;
  }
  const lift = hover && !press ? 1 : 0; y -= lift;   // (BOLD ARCADE: it lifts off its shadow under the pointer)
  slant(g, x + 3 - p, y + 3 - p + lift * 2, w, h, hover ? ARC.gold : 0x000000, hover ? 0.55 : 0.6, 5);
  slant(g, x, y, w, h, c, 1, 5);
  slant(g, x, y, w, Math.floor(h / 2), 0xffffff, hover ? 0.18 : 0.08, 3);
  if (hover) { const u = (t % 50) / 25; if (u < 1) { const sx = x + u * w; slant(g, sx, y, Math.min(6, x + w - sx), h, 0xffffff, 0.4, 5); } }
  g.fillStyle(hover ? ARC.gold : ARC.edge, hover ? 1 : 0.35); g.fillRect(x, y + h - 1, w - 5, 1);
}

/**
 * The main menu's big tiles, dressed in the menu style: drawn over a tile's body (MenuScene). `color` = its section
 * colour, `on` = picked, `t` = frame count.
 */
export function tileDeco(g, x, y, w, h, color, on, t) {
  const id = STYLE.id;
  if (id === 'arcade') {
    for (let yy = y + 6; yy < y + h - 4; yy += 6) for (let xx = x + w - 60; xx < x + w - 6; xx += 6) {   // a halftone corner
      const k = ((xx - (x + w - 60)) / 54) * (1 - (yy - y) / h); if (k > 0.1) { g.fillStyle(color, on ? 0.35 : 0.15); g.fillCircle(xx, yy, k * 2.4); }
    }
    if (on) {
      const u = (t % 120) / 36; if (u < 1) { const sx = x + u * (w + 40) - 30; plainSlant(g, Math.max(x + 4, sx), y + 3, Math.max(0, Math.min(16, x + w - 8 - sx)), h - 6, 0xffffff, 0.22, 14); }
      for (let i = 0; i < 3; i++) { const a = (Math.sin(t * 0.08 + i * 2.1) + 1) / 2, n = hash(i * 9, x), sx = x + 20 + (n % Math.max(1, w - 40)), sy = y + 8 + ((n >> 6) % Math.max(1, h - 16)); if (a > 0.6) { g.fillStyle(0xffffff, a); g.fillRect(sx - 3, sy, 7, 1); g.fillRect(sx, sy - 3, 1, 7); } }
    }
    return;
  }
  if (id === 'retro') {
    for (let i = 0; i < 4; i++) slant(g, x + 6, y + h - 14 + i * 3, w - 12, 2, [0xffd23f, 0xff7a3b, 0xff3b9e, 0xb45cff][i], on ? 0.55 : 0.25, 6);
    g.fillStyle(on ? 0x3be0ff : 0xffe0ff, on ? 1 : 0.4); g.fillRect(x + 18, y + 4, w - 22, 1);
    g.fillStyle(color, 0.08); for (let gx = x + 24; gx < x + w - 12; gx += 14) g.fillRect(gx, y + 8, 1, h - 24);
  } else if (id === 'bubble') {
    g.fillStyle(0xffffff, on ? 0.3 : 0.15); g.fillRoundedRect(x + 14, y + 6, w * 0.3, 4, 2); g.fillCircle(x + 14 + w * 0.3 + 6, y + 8, 2);
    for (let i = 0; i < 6; i++) {
      const n = hash(i * 7 + x, y), bx = x + 20 + (n % Math.max(1, w - 40)), by = y + h - 8 - ((n >> 6) % 40 + t * (on ? 0.6 : 0.2)) % (h - 12), r = 2 + (n % 4);
      g.lineStyle(1, 0xffffff, 0.35); g.strokeCircle(bx, by, r); g.fillStyle(0xffffff, 0.5); g.fillCircle(bx - r * 0.4, by - r * 0.4, 0.8);
    }
  } else if (id === 'graffiti') {
    for (let i = 0; i < 8; i++) { const n = hash(i * 23 + x, y + h), dx = x + 12 + (n % Math.max(1, w - 30)), len = 4 + (n >> 6) % (on ? 18 : 10); g.fillStyle(color, 1); g.fillRect(dx, y + h - 2, 3, len); g.fillCircle(dx + 1.5, y + h - 2 + len, 2); }
    g.fillStyle(0xe8dcb0, 0.8); g.fillRect(x + 22, y - 4, 26, 8); g.fillRect(x + w - 44, y + h - 5, 26, 8);   // tape
    g.lineStyle(2, 0xffffff, on ? 0.6 : 0.2); g.strokeEllipse(x + 50, y + h / 2, 52, 40);   // a sprayed ring round the icon
  } else if (id === 'slick') {
    g.fillStyle(ARC.ink, 0.55); g.fillRect(x + 4, y + 4, w - 8, h - 8);
    g.fillStyle(color, 1); g.fillRect(x + 4, y + 4, 3, h - 8); g.fillRect(x + 4, y + h - 5, on ? w - 8 : 30, 1);
  } else if (isCode(id)) {
    const n = hash(Math.floor(t / 4), x), tear = on && (t % 60) < 5;
    g.lineStyle(1, K().c1, 0.6); g.strokeRect(x - 1.5 + (tear ? n % 5 : 0), y + 0.5, w, h);
    g.lineStyle(1, K().c2, 0.6); g.strokeRect(x + 2.5, y - 0.5, w, h);
    g.fillStyle(0x000000, 0.3); for (let yy = y + 2; yy < y + h; yy += 2) g.fillRect(x + 2, yy, w - 4, 1);
    if (tear) { g.fillStyle(color, 0.6); g.fillRect(x + (n % 20) - 10, y + (n >> 5) % (h - 6), w, 3); }
    g.fillStyle(K().hi, on && (t >> 4) % 2 ? 1 : 0.3); g.fillRect(x + w - 16, y + h - 12, 6, 8);
  }
}

/**
 * A menu screen's entrance (ArcadeBg calls it for every menu): slanted bands in the screen's colours slam across,
 * then slide off one after another revealing the screen, with a little camera punch. Set `scene.skipWipe` to skip.
 */
export function sceneWipe(scene, accent, second = accent) {
  if (lowEffects() || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const g = scene.add.graphics().setDepth(2000).setScrollFactor(0), cols = [ARC.ink, accent, ARC.edge, second, ARC.ink], o = { k: 0 };
  const draw = () => {
    g.clear();
    cols.forEach((c, i) => {
      const u = Math.min(1, Math.max(0, o.k * 1.6 - i * 0.12)), e = u * u * (3 - 2 * u), x = -80 + e * (VIEW_W + 260);
      plainSlant(g, x + i * 14, -10, VIEW_W + 120, VIEW_H + 20, c, 1, 140);
    });
  };
  draw();
  scene.tweens.add({ targets: o, k: 1, duration: 520, ease: 'Linear', onUpdate: draw, onComplete: () => g.destroy() });
  const cam = scene.cameras && scene.cameras.main;
  if (cam && cam.zoom === 1) { cam.setZoom(1.04); scene.tweens.add({ targets: cam, zoom: 1, duration: 420, delay: 120, ease: 'Back.Out' }); }
}

/** Every click in a menu pops a little burst of stars and a ring in the screen's colours (`cols()` gives them). */
export function clickSparks(scene, cols) {
  if (!scene.input || lowEffects()) return;
  scene.input.on('pointerdown', (p) => {
    const g = scene.add.graphics().setDepth(1500).setScrollFactor(0), C = cols(), bits = Array.from({ length: 9 }, (_, i) => ({ a: i / 9 * Math.PI * 2 + Math.random() * 0.4, v: 2 + Math.random() * 2.5, c: C[i % C.length] })), o = { k: 0 };
    const x = p.x / (scene.cameras.main.zoom || 1), y = p.y / (scene.cameras.main.zoom || 1);
    scene.tweens.add({ targets: o, k: 1, duration: 420, ease: 'Cubic.Out', onUpdate: () => {
      g.clear(); const k = o.k;
      g.lineStyle(2, C[0], 1 - k); g.strokeCircle(x, y, 4 + k * 22);
      for (const b of bits) { const r = b.v * 12 * k, bx = x + Math.cos(b.a) * r, by = y + Math.sin(b.a) * r, s = 3 * (1 - k) + 1; g.fillStyle(b.c, 1 - k); g.fillRect(bx - s, by - 0.5, s * 2, 1.5); g.fillRect(bx - 0.5, by - s, 1.5, s * 2); }
    }, onComplete: () => g.destroy() });
  });
}

/** The moving menu backdrop in the screen's colour, drawn in the menu style. Call `.update(t)` every frame. */
export class ArcadeBg {
  constructor(scene, accent, { second = null, depth = -20 } = {}) {
    this.scene = scene; this.depth = depth;
    this.g = scene.add.graphics().setDepth(depth);
    this.accent = accent; this.second = second ?? accent;
    this.sparks = Array.from({ length: 26 }, (_, i) => [((i * 7919) % 997) / 997, ((i * 104729) % 991) / 991, 0.3 + ((i * 31) % 97) / 140]);
    // BOLD ARCADE's floating confetti: [x 0..1, y 0..1, kind, size, drift speed, spin, colour slot]
    this.bits = Array.from({ length: 20 }, (_, i) => { const n = hash(i * 31, 77); return [(n % 1000) / 1000, ((n >> 10) % 1000) / 1000, i % 6, 4 + (n % 9), 0.15 + ((n >> 4) % 10) / 25, ((n >> 7) % 2 ? 1 : -1) * (0.01 + (n % 7) / 300), i % 3]; });
    if (!scene.skipWipe) sceneWipe(scene, accent, this.second);
    clickSparks(scene, () => [this.accent, this.second, ARC.edge, ARC.gold]);
  }
  /** Redraws the backdrop for frame t (every other frame on low effects). */
  update(t) {
    if(lowEffects()&&this.lastFrame!==undefined&&t-this.lastFrame<2&&t>=this.lastFrame)return;this.lastFrame=t;
    const g = this.g; g.clear();
    const id = STYLE.id;
    if (this.osd && id !== 'retro') { this.osd.destroy(); this.osd = null; }
    if (this.marquee && id !== 'arcade') { this.marquee.destroy(); this.marquee = null; }
    if (this.halftone && id !== 'arcade') this.halftone.setVisible(false);
    if (id === 'retro') this.retro(g, t);
    else if (id === 'bubble') this.bubble(g, t);
    else if (id === 'graffiti') this.graffiti(g, t);
    else if (id === 'slick') this.slick(g, t);
    else if (id === 'malware') this.malware(g, t);
    else if (id === 'corrupt') this.corrupt(g, t);
    else this.arcade(g, t);
  }
  /** BOLD ARCADE: a deep wash of the screen's colour, a comic sunburst turning from the corner, a halftone field, two
   *  big slanted slabs drifting, confetti shapes tumbling, speed stripes, sparks, a scrolling marquee band, a dark frame. */
  arcade(g, t) {
    const W = VIEW_W, H = VIEW_H, A = this.accent, B = this.second;
    const wash = [ARC.ink, shade(A, 0.08), shade(A, 0.13), shade(A, 0.18)];
    wash.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, i * H / 4, W, H / 4 + 1); });
    // the sunburst: wedges of colour turning slowly round the bottom-right corner
    const cx = W * 0.82, cy = H * 1.05, R = 760, n = 18, rot = t * 0.0025;
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n;
      g.fillStyle(i % 2 ? A : B, i % 2 ? 0.13 : 0.08); g.fillTriangle(cx, cy, cx + Math.cos(a0) * R, cy + Math.sin(a0) * R, cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
    }
    // the halftone field: dots that grow toward the top-left corner (baked once into a texture - ~900 live circles a
    // frame would be slow on weak devices - and tinted the screen's colour)
    if (!this.halftone) {
      const T = this.scene.textures;
      if (!T.exists('arc_halftone')) {
        const hg = this.scene.make.graphics({ x: 0, y: 0 }, false);
        for (let y = 6; y < H; y += 12) for (let x = 6 + ((y / 12) % 2) * 6; x < W; x += 12) {
          const k = 1 - Math.min(1, Math.hypot(x / W, y / H) * 1.05); if (k <= 0.05) continue;
          hg.fillStyle(0xffffff, 0.5 + k * 0.5); hg.fillCircle(x, y, k * 3.8);
        }
        hg.generateTexture('arc_halftone', W, H); hg.destroy();
      }
      this.halftone = this.scene.add.image(0, 0, 'arc_halftone').setOrigin(0).setDepth(this.depth + 0.2).setAlpha(0.22);
    }
    this.halftone.setTint(A).setVisible(true);
    for (let i = 0; i < 6; i++) { g.fillStyle(ARC.deep, 0.9 - i * 0.12); g.fillRect(0, H - 60 + i * 10, W, 10); }
    // two huge slanted slabs of colour, drifting
    const d = (t * 0.25) % 80;
    plainSlant(g, 380 + d * 0.5, -10, 340, H + 20, A, 0.09, 160);
    plainSlant(g, 460 + d * 0.5, -10, 120, H + 20, B, 0.08, 160);
    plainSlant(g, -200 - d * 0.3, -10, 260, H + 20, A, 0.05, 160);
    // a bright sheen gliding across now and then
    const sw = (t * 6) % (W * 3) - W * 0.5; if (sw < W + 200) plainSlant(g, sw, -10, 50, H + 20, 0xffffff, 0.035, 120);
    // confetti: triangles, squares, rings, crosses, zigzags and stars tumbling slowly up
    const cols = [A, B, ARC.edge];
    for (const [bx, by, kind, sz, sp, spin, ci] of this.bits) {
      const x = ((bx * (W + 60) + Math.sin(t * 0.01 + by * 9) * 20) % (W + 60)) - 30, y = H + 30 - ((by * (H + 60) + t * sp) % (H + 60)), q = t * spin + bx * 6;
      const c = cols[ci], a = 0.4 + 0.25 * Math.sin(t * 0.03 + bx * 20);
      g.fillStyle(c, a); g.lineStyle(2, c, a);
      const P = (k, r) => ({ x: x + Math.cos(q + k) * r, y: y + Math.sin(q + k) * r });
      if (kind === 0) { const p = [0, 2.094, 4.189].map((k) => P(k, sz)); g.fillTriangle(p[0].x, p[0].y, p[1].x, p[1].y, p[2].x, p[2].y); }
      else if (kind === 1) g.fillPoints([0, 1.571, 3.142, 4.712].map((k) => P(k + 0.785, sz)), true);
      else if (kind === 2) g.strokeCircle(x, y, sz * 0.9);
      else if (kind === 3) { const a1 = P(0, sz), a2 = P(Math.PI, sz), b1 = P(1.571, sz), b2 = P(4.712, sz); g.lineBetween(a1.x, a1.y, a2.x, a2.y); g.lineBetween(b1.x, b1.y, b2.x, b2.y); }
      else if (kind === 4) { const pts = [-2, -1, 0, 1, 2].map((k) => ({ x: x + Math.cos(q) * k * sz * 0.6 - Math.sin(q) * (k % 2 ? sz * 0.5 : -sz * 0.5), y: y + Math.sin(q) * k * sz * 0.6 + Math.cos(q) * (k % 2 ? sz * 0.5 : -sz * 0.5) })); g.strokePoints(pts, false); }
      else g.fillPoints(Array.from({ length: 8 }, (_, k) => P(k * Math.PI / 4, k % 2 ? sz * 0.45 : sz * 1.1)), true);
    }
    // speed stripes racing across
    for (let i = 0; i < 12; i++) {
      const s = this.sparks[i], y = 20 + s[1] * (H - 40), len = 30 + s[2] * 90, x = ((s[0] * W * 2 + t * (3 + s[2] * 6)) % (W + len * 2)) - len;
      g.fillStyle(i % 3 ? A : ARC.edge, 0.08 + s[2] * 0.1); g.fillRect(x, y, len, 1);
    }
    // sparks twinkling (the bright ones flash into little four-point stars)
    for (let i = 12; i < this.sparks.length; i++) {
      const s = this.sparks[i], a = (Math.sin(t * 0.05 + i * 1.7) + 1) / 2, x = s[0] * W, y = s[1] * H;
      g.fillStyle(i % 2 ? A : ARC.edge, 0.2 + a * 0.5); g.fillRect(x, y, 1 + (a > 0.8), 1 + (a > 0.8));
      if (a > 0.9) { g.fillRect(x - 3, y, 7, 1); g.fillRect(x, y - 3, 1, 7); }
    }
    // the marquee band: a slanted strip low on the screen with the game's name scrolling along it
    plainSlant(g, -20, H - 44, W + 40, 13, 0x000000, 0.35, 6); g.fillStyle(A, 0.5); g.fillRect(0, H - 44, W, 1); g.fillRect(0, H - 32, W, 1);
    if (!this.marquee) this.marquee = this.scene.add.text(0, H - 42, ('OPERATION REBIRTH  ///  FIGHT FOR A SECOND LIFE  ///  ').repeat(6), { fontFamily: FONT, fontSize: '7px', color: '#ffffff' }).setDepth(this.depth + 0.5).setAlpha(0.4);
    this.marquee.setX(-((t * 0.6) % (this.marquee.width / 6))).setColor(hex(A === ARC.ink ? 0xffffff : mix(A, 0xffffff, 0.5)));
    // a dark frame at the edges
    for (let i = 0; i < 4; i++) { g.fillStyle(0x000000, 0.14); g.fillRect(0, i * 4, W, 4); g.fillRect(0, H - (i + 1) * 4, W, 4); g.fillRect(i * 4, 0, 4, H); g.fillRect(W - (i + 1) * 4, 0, 4, H); }
  }
  /** RETRO REWIND: a dusk sky, a striped synthwave sun, a neon grid rolling toward you, scanlines, a VHS tracking band and REW / PLAY on screen. */
  retro(g, t) {
    const W = VIEW_W, H = VIEW_H, hz = 214;
    const sky = [0x0c0420, 0x14062e, 0x1e083c, 0x2c0a48, 0x3e0c50, 0x561050];
    sky.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, i * hz / sky.length, W, hz / sky.length + 1); });
    for (let i = 0; i < 18; i++) { const s = this.sparks[i]; g.fillStyle(0xffffff, 0.2 + 0.4 * ((Math.sin(t * 0.04 + i) + 1) / 2)); g.fillRect(s[0] * W, s[1] * 120, 1, 1); }
    const cx = 470, cy = hz - 6, r = 70, sun = [0xffe14a, 0xffb83a, 0xff7a3b, 0xff4a6a, 0xff3b9e, 0xd83ad0];
    for (let y = -r; y < 0; y += 2) {            // the sun, cut into stripes that thicken toward the horizon
      const k = (y + r) / r, gap = Math.floor(k * 4);
      if (k > 0.45 && ((y + r + Math.floor(t * 0.2)) % 9) < gap) continue;
      const hw = Math.sqrt(r * r - y * y);
      g.fillStyle(sun[Math.min(sun.length - 1, Math.floor(k * sun.length))], 1); g.fillRect(cx - hw, cy + y, hw * 2, 2);
    }
    g.fillStyle(this.accent, 0.08); g.fillCircle(cx, cy - 30, r + 30);
    for (let i = 0; i < 3; i++) { g.fillStyle([0x1a0630, 0x22083a, 0x2a0a44][i], 1); g.fillTriangle(40 + i * 160, hz, 120 + i * 160, hz - 40 - (i % 2) * 22, 220 + i * 160, hz); }   // mountains
    g.fillStyle(0x0a0218, 1); g.fillRect(0, hz, W, H - hz);
    const grid = 0xff3bd0;
    g.fillStyle(grid, 0.9); g.fillRect(0, hz, W, 1);
    for (let i = 0; i < 9; i++) {                // horizontal lines rushing toward you
      const k = ((i + (t * 0.02) % 1) / 9), y = hz + (H - hz) * k * k;
      g.fillStyle(grid, 0.25 + k * 0.6); g.fillRect(0, y, W, 1);
    }
    g.lineStyle(1, grid, 0.55);
    for (let i = -12; i <= 12; i++) g.lineBetween(W / 2 + i * 14, hz, W / 2 + i * 70, H);
    for (let y = 0; y < H; y += 3) { g.fillStyle(0x000000, 0.18); g.fillRect(0, y, W, 1); }   // scanlines
    const band = (t * 1.3) % (H + 120) - 60;   // the tracking band
    g.fillStyle(0xffffff, 0.05); g.fillRect(0, band, W, 10);
    for (let i = 0; i < 20; i++) { const n = hash(i, Math.floor(t / 3)); g.fillStyle(0xffffff, 0.25); g.fillRect(n % W, band + (n >> 9) % 10, 3 + (n % 12), 1); }
    if (!this.osd) this.osd = this.scene.add.text(VIEW_W - 60, VIEW_H - 34, '', { fontFamily: FONT, fontSize: '6px', color: '#ffffff', stroke: '#000000', strokeThickness: 2 }).setDepth(30).setAlpha(0.5);   // the VCR's on-screen display, over everything like a real one
    const sec = Math.floor(t / 60), rew = (t % 600) < 90;
    this.osd.setText((rew ? '<< REW' : 'PLAY  >') + '\n' + '0:' + String(Math.floor(sec / 60) % 60).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'));
  }
  /** BUBBLE BLAST: a deep sea gradient, polka dots, glossy bubbles rising and wobbling, a few popping. */
  bubble(g, t) {
    const W = VIEW_W, H = VIEW_H, bands = [0x081838, 0x0a2048, 0x0e2858, 0x123068, 0x163878, 0x1a4088];
    bands.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, i * H / bands.length, W, H / bands.length + 1); });
    for (let y = 10; y < H; y += 24) for (let x = (y / 24 % 2) * 12 + 6; x < W; x += 24) { g.fillStyle(0xffffff, 0.035); g.fillCircle(x, y, 3); }
    const cols = [this.accent, 0x5ad0ff, 0xff6ad5, 0xffd23f, K().lit];
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i], r = 4 + s[2] * 18, speed = 0.3 + s[2] * 0.5, span = H + r * 2 + 40;
      const y = H + r - ((s[1] * span + t * speed) % span), x = s[0] * W + Math.sin(t * 0.03 + i) * 8;
      const c = cols[i % cols.length];
      g.fillStyle(c, 0.12); g.fillCircle(x, y, r);
      g.lineStyle(1, c, 0.45); g.strokeCircle(x, y, r);
      g.fillStyle(0xffffff, 0.55); g.fillCircle(x - r * 0.4, y - r * 0.4, Math.max(1, r * 0.22));
    }
    g.fillStyle(0xffffff, 0.06); g.fillRoundedRect(-20, H - 40, W + 40, 60, 30);
  }
  /** GRAFFITI: a brick wall under a street light, old tags and drips in the screen's colours, a sprayed glow. */
  graffiti(g, t) {
    const W = VIEW_W, H = VIEW_H;
    g.fillStyle(0x1a100c, 1); g.fillRect(0, 0, W, H);
    for (let row = 0; row * 12 < H; row++) for (let x = -((row % 2) * 14); x < W; x += 28) {
      const n = hash(x, row); g.fillStyle([0x2e1a14, 0x341e16, 0x2a1812, 0x3a2219][n % 4], 1); g.fillRect(x + 1, row * 12 + 1, 26, 10);
    }
    const tags = [this.accent, this.second, 0xffd23f, 0x5ad0ff, 0xff6ad5, 0x7aff5a];
    for (let i = 0; i < 9; i++) {                // old tags: sprayed blobs with drips
      const n = hash(i * 97, 13), x = 30 + (n % (W - 60)), y = 40 + ((n >> 8) % (H - 100)), c = tags[i % tags.length];
      for (let k = 0; k < 7; k++) { const m = hash(i, k); g.fillStyle(c, 0.1); g.fillCircle(x + (m % 50) - 25, y + ((m >> 7) % 16) - 8, 6 + (m % 8)); }
      for (let k = 0; k < 3; k++) { const m = hash(k, i); g.fillStyle(c, 0.16); g.fillRect(x - 20 + (m % 40), y + 6, 1, 6 + (m % 18)); }
    }
    g.fillStyle(0xffd890, 0.05); g.fillCircle(120, -20, 180); g.fillStyle(0xffd890, 0.04); g.fillCircle(120, -20, 240);   // the street light
    const sx = (t * 2) % (W + 200) - 100;           // a fresh line being sprayed across
    for (let k = 0; k < 6; k++) { g.fillStyle(this.accent, 0.08 + k * 0.02); g.fillCircle(sx - k * 6, 300 + Math.sin((sx - k * 6) * 0.03) * 10, 5 - k * 0.5); }
    for (let i = 0; i < 4; i++) { g.fillStyle(0x000000, 0.14); g.fillRect(0, i * 4, W, 4); g.fillRect(0, H - (i + 1) * 4, W, 4); }
  }
  /** SLICK!: near-black, one wide soft band of the screen's colour sweeping slowly, a fine dot grid, thin lines gliding. */
  slick(g, t) {
    const W = VIEW_W, H = VIEW_H;
    g.fillStyle(ARC.ink, 1); g.fillRect(0, 0, W, H);
    const d = Math.sin(t * 0.006) * 60;
    for (let i = 0; i < 8; i++) plainSlant(g, 300 + d + i * 14, -10, 60, H + 20, this.accent, 0.018, 220);
    for (let y = 12; y < H; y += 16) for (let x = 12; x < W; x += 16) { g.fillStyle(0xffffff, 0.05); g.fillRect(x, y, 1, 1); }
    for (let i = 0; i < 5; i++) {
      const s = this.sparks[i], y = 30 + s[1] * (H - 60), len = 80 + s[2] * 160, x = ((s[0] * W + t * (0.6 + s[2])) % (W + len)) - len;
      g.fillStyle(i % 2 ? this.accent : 0xffffff, 0.12); g.fillRect(x, y, len, 1);
    }
    g.fillStyle(this.accent, 0.8); g.fillRect(0, H - 2, W * (0.5 + 0.5 * Math.sin(t * 0.01)), 1);
  }
  /** WIPERWARE'S MALWARE: black with a red wash, his red binary raining down, a giant faint skull and crossbones,
   *  error pop-ups drifting and blinking shut, an INSTALLING bar that never finishes, scan lines, and the screen
   *  tearing red now and then. */
  malware(g, t) {
    const W = VIEW_W, H = VIEW_H;
    g.fillStyle(0x000000, 1); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 6; i++) { g.fillStyle(0x3a0006, 0.12); g.fillCircle(W / 2, H * 0.45, 260 - i * 38); }
    const sx = W / 2, sy = H * 0.42, a = 0.1 + 0.04 * Math.sin(t * 0.03);           // his skull, faint, breathing
    g.fillStyle(0xff1a1a, a); g.fillCircle(sx, sy, 62); g.fillRect(sx - 34, sy + 30, 68, 34);
    g.fillStyle(0x000000, 1); g.fillCircle(sx - 22, sy + 2, 15); g.fillCircle(sx + 22, sy + 2, 15); g.fillTriangle(sx, sy + 16, sx - 7, sy + 30, sx + 7, sy + 30);
    for (let k = 0; k < 5; k++) g.fillRect(sx - 26 + k * 13, sy + 46, 5, 18);
    g.lineStyle(10, 0xff1a1a, a); g.lineBetween(sx - 100, sy + 50, sx + 100, sy + 110); g.lineBetween(sx + 100, sy + 50, sx - 100, sy + 110);
    for (let c = 0; c < 46; c++) {                                                    // red binary rain: 1s and 0s
      const x = c * 14 + 3, sp = 1 + (hash(c, 3) % 3), head = (hash(c, 4) % H + t * sp) % (H + 140);
      for (let k = 0; k < 12; k++) {
        const y = Math.floor((head - k * 10) / 10) * 10; if (y < 0 || y > H) continue;
        const one = hash(c * 17 + k, Math.floor((t + c * 5) / 10)) % 2;
        g.fillStyle(k === 0 ? 0xffb0b0 : 0xff2020, k === 0 ? 0.8 : 0.42 - k * 0.032);
        if (one) g.fillRect(x + 2, y, 1, 6); else { g.fillRect(x, y, 4, 1); g.fillRect(x, y + 5, 4, 1); g.fillRect(x, y, 1, 6); g.fillRect(x + 3, y, 1, 6); }
      }
    }
    for (let i = 0; i < 7; i++) {                                                     // error pop-ups drifting, blinking shut
      const n = hash(i * 41, 9), cyc = 260 + (n % 200), k = ((t + n) % cyc) / cyc; if (k > 0.85) continue;
      const pw = 70 + (n % 50), ph = 34 + ((n >> 6) % 16), x = ((n >> 3) % (W - pw)) + Math.sin(t * 0.01 + i) * 12, y = ((n >> 11) % (H - ph - 30)) + 10 - k * 14, al = Math.min(1, k * 8, (0.85 - k) * 8) * 0.6;
      g.fillStyle(0x000000, al); g.fillRect(x - 1, y - 1, pw + 2, ph + 2); g.fillStyle(0x1a1a1e, al); g.fillRect(x, y, pw, ph);
      g.fillStyle(0xd6161e, al); g.fillRect(x + 2, y + 2, pw - 4, 7); g.fillStyle(0x1a1a1e, al); g.fillRect(x + pw - 9, y + 3, 5, 5);
      g.fillStyle(0xff2020, al); g.fillCircle(x + 10, y + 19, 4); g.fillRect(x + 7, y + 22, 6, 3);
      for (let r = 0; r < 2; r++) g.fillRect(x + 20, y + 15 + r * 7, pw - 30 - r * 14, 2);
    }
    const bk = (t % 600) / 600, bw = 220;                                             // INSTALLING... it never finishes
    g.fillStyle(0x000000, 0.8); g.fillRect(W / 2 - bw / 2 - 2, H - 22, bw + 4, 8); g.fillStyle(0xff2020, 0.8); g.fillRect(W / 2 - bw / 2, H - 20, bw * Math.min(0.99, bk * 1.4), 4);
    for (let y = 0; y < H; y += 2) { g.fillStyle(0x000000, 0.25); g.fillRect(0, y, W, 1); }
    const burst = (t % 150) < 10;
    for (let i = 0; i < (burst ? 10 : 2); i++) { const n = hash(i, Math.floor(t / 4)); g.fillStyle(i % 2 ? 0xff0000 : 0x000000, burst ? 0.4 : 0.15); g.fillRect(((n >> 9) % W) - 40, n % H, 40 + ((n >> 3) % 260), 1 + (n >> 5) % (burst ? 12 : 3)); }
    for (let i = 0; i < 5; i++) { g.fillStyle(0x3a0000, 0.22); g.fillRect(0, i * 4, W, 4); g.fillRect(0, H - (i + 1) * 4, W, 4); g.fillRect(i * 4, 0, 4, H); g.fillRect(W - (i + 1) * 4, 0, 4, H); }
  }
  /** CORRUPTED CODE: black, falling columns of green code, torn scan lines, red/cyan glitch blocks now and then. */
  corrupt(g, t) {
    const W = VIEW_W, H = VIEW_H;
    g.fillStyle(0x000000, 1); g.fillRect(0, 0, W, H);
    for (let c = 0; c < 40; c++) {               // code rain: little pixel glyphs in columns
      const x = c * 16 + 4, speed = 1 + (hash(c, 1) % 3), head = (hash(c, 2) % H + t * speed) % (H + 120);
      for (let k = 0; k < 14; k++) {
        const y = Math.floor((head - k * 9) / 9) * 9; if (y < 0 || y > H) continue;
        const n = hash(c * 31 + k, Math.floor((t + c * 7) / 8));
        g.fillStyle(k === 0 ? K().pale : K().hi, k === 0 ? 0.8 : 0.4 - k * 0.025);
        for (let b = 0; b < 6; b++) if ((n >> b) & 1) g.fillRect(x + (b % 3) * 2, y + Math.floor(b / 3) * 3, 2, 2);
      }
    }
    for (let y = 0; y < H; y += 2) { g.fillStyle(0x000000, 0.25); g.fillRect(0, y, W, 1); }
    const burst = (t % 140) < 12;                  // every couple of seconds the screen tears
    const nb = burst ? 9 : 3;
    for (let i = 0; i < nb; i++) {
      const n = hash(i, Math.floor(t / 4)), y = n % H, h = 1 + (n >> 5) % (burst ? 14 : 4);
      g.fillStyle([K().c1, K().c2, K().hi, this.accent][i % 4], burst ? 0.35 : 0.15); g.fillRect(((n >> 9) % W) - 40, y, 40 + ((n >> 3) % 220), h);
    }
    for (let i = 0; i < 4; i++) { g.fillStyle(K().dim, 0.2); g.fillRect(0, i * 4, W, 4); g.fillRect(0, H - (i + 1) * 4, W, 4); }
  }
}

/**
 * The title plate, top-left: big outlined text on a colour plate in the menu style, a breadcrumb beside it. Slides in.
 * CORRUPTED CODE adds red / cyan ghosts of the title that twitch. Returns { g, text, crumb, w, h }.
 */
export function titleBanner(scene, text, accent, { crumb = '', x = 70, y = 5, size = 15 } = {}) {
  const st = STYLE, id = st.id;
  const g = scene.add.graphics().setDepth(25);
  const look = { fontFamily: FONT, fontSize: size + 'px', color: st.titleColor || '#ffffff', stroke: st.titleStroke || '#07060e', strokeThickness: 5,
    shadow: st.titleShadow && !['#07060e', '#000000', '#05070c'].includes(st.titleShadow)   // a coloured shadow: just under the letters, or it smears them
      ? { offsetX: 2, offsetY: 2, color: st.titleShadow, fill: true, stroke: false }
      : { offsetX: 3, offsetY: 3, color: st.titleShadow || '#07060e', fill: true, stroke: true } };
  const ghosts = isCode(id) ? [hex(K().c1), hex(K().c2)].map((c) => scene.add.text(0, 0, text, { ...look, color: c, stroke: c, strokeThickness: 1, shadow: undefined }).setDepth(25.5).setAlpha(0.6)) : [];
  const t = scene.add.text(0, 0, text, look).setDepth(26);
  const c = crumb ? scene.add.text(0, 0, crumb, { fontFamily: FONT, fontSize: '5px', color: hex(isCode(id) ? K().mid : shade(accent, 0.9)) }).setDepth(26) : null;
  const w = t.width + 50, h = size + 16;   // (room for the two stripes after the text)
  let ox0 = 0;
  const draw = (ox) => {
    ox0 = ox; g.clear();
    const X = x + ox;
    if (id === 'slick') {
      slant(g, X, y, w, h, ARC.panel, 0.85, 12);
      g.fillStyle(accent, 1); g.fillRect(X, y + h - 2, w + 30, 2); g.fillRect(X - 8, y, 4, h);
      g.fillStyle(0xffffff, 0.7); g.fillRect(X + w + 34, y + h - 2, 8, 2);
    } else if (isCode(id)) {
      slant(g, X, y, w, h, 0x000000, 0.9, 12);
      g.lineStyle(1, K().hi, 1); g.strokeRect(X + 0.5, y + 0.5, w - 1, h - 1);
      g.fillStyle(accent, 1); g.fillRect(X + w - 22, y + 3, 6, h - 6); g.fillStyle(K().hi, 1); g.fillRect(X + w - 13, y + 3, 3, h - 6);
    } else {
      slant(g, X + 6, y + 6, w, h, 0x000000, 0.6, 12);
      slant(g, X, y, w, h, accent, 1, 12);
      slant(g, X + 4, y + 3, w - 10, h - 6, shade(accent, 0.28), 1, 10);
      if (id === 'retro') for (let i = 0; i < 4; i++) slant(g, X + 4, y + 3 + (h - 6) * (0.5 + i * 0.12), w - 10, 2, [0xff6ad5, 0xffb83a, 0x3be0ff, 0xffffff][i], 0.35, 4);
      if (id === 'bubble') { g.fillStyle(0xffffff, 0.25); g.fillRoundedRect(X + 8, y + 3, w - 22, Math.floor(h / 3), 4); }
      slant(g, X + w - 30, y, 8, h, ARC.white, 0.85, 12); slant(g, X + w - 19, y, 4, h, ARC.white, 0.5, 12);
      if (id === 'graffiti') for (let i = 0; i < 5; i++) { const n = hash(i * 13, w), dx = X + 10 + (n % (w - 30)), len = 4 + (n >> 5) % 10; g.fillStyle(accent, 1); g.fillRect(dx, y + h - 1, 2, len); g.fillCircle(dx + 1, y + h - 1 + len, 1.5); }
    }
    t.setPosition(X + 14, y + (h - t.height) / 2 + 1);
    if (c) c.setPosition(X + w + (id === 'slick' ? 48 : 8), y + h / 2 - 2);
  };
  const o = { k: -1 };
  draw(-w - 40);
  scene.tweens.add({ targets: o, k: 0, duration: 260, ease: 'Back.Out', onUpdate: () => draw(o.k * (w + 40)) });
  // PERSONALITY: the title lands with a squash, a shine sweeps across the plate every few seconds, and a little
  // spinning star sticker sits on its corner (not SLICK! / CORRUPTED CODE, which keep their own cool)
  if (id !== 'slick' && !isCode(id)) {
    t.setScale(1.25, 0.8); scene.tweens.add({ targets: t, scaleX: 1, scaleY: 1, duration: 380, delay: 200, ease: 'Elastic.Out', easeParams: [1.2, 0.5] });
    const fx = scene.add.graphics().setDepth(26.5); let f = 0;
    const shine = () => {
      f++; fx.clear(); const X = x + ox0;
      const u = (f % 200) / 40; if (u < 1) { const sx = X + u * (w + 30) - 20; plainSlant(fx, Math.max(X, sx), y, Math.max(0, Math.min(14, X + w - sx)), h, 0xffffff, 0.45, 12); plainSlant(fx, Math.max(X, sx + 18), y, Math.max(0, Math.min(5, X + w - sx - 18)), h, 0xffffff, 0.3, 12); }
      const sx = X + 4, sy = y - 2, q = f * 0.05, r = 6 + Math.sin(f * 0.12);
      fx.fillStyle(ARC.ink, 1); fx.fillPoints(Array.from({ length: 10 }, (_, k) => ({ x: sx + Math.cos(q + k * Math.PI / 5) * (k % 2 ? r * 0.45 : r) + 1, y: sy + Math.sin(q + k * Math.PI / 5) * (k % 2 ? r * 0.45 : r) + 1 })), true);
      fx.fillStyle(ARC.gold, 1); fx.fillPoints(Array.from({ length: 10 }, (_, k) => ({ x: sx + Math.cos(q + k * Math.PI / 5) * (k % 2 ? r * 0.45 : r), y: sy + Math.sin(q + k * Math.PI / 5) * (k % 2 ? r * 0.45 : r) })), true);
    };
    scene.events.on('update', shine);
    t.once('destroy', () => { scene.events.off('update', shine); fx.destroy(); });
  }
  if (id === 'bubble') scene.tweens.add({ targets: t, scaleY: 1.06, scaleX: 0.97, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  if (ghosts.length) {
    let f = 0;
    const twitch = () => {
      f++; const n = hash(f >> 2, 7), big = (f % 90) < 6;
      ghosts.forEach((gt, i) => gt.setPosition(t.x + (i ? 2 : -2) + (big ? ((n >> (i * 3)) % 7) - 3 : 0), t.y + (big && i ? 1 : 0)));
      t.setX(x + ox0 + 14 + (big && (n & 1) ? 2 : 0));
    };
    scene.events.on('update', twitch);
    t.once('destroy', () => { scene.events.off('update', twitch); ghosts.forEach((gt) => gt.destroy()); });
  }
  return { g, text: t, crumb: c, w, h };
}

// the bottom strip of controls. `str` is the old plain hint ('W/S SELECT   J / ENTER / A OPEN   K / ESC / B  BACK'):
// split on 3+ spaces into entries, and each entry into keys (the leading key-like words) and what they do
const KEYLIKE = /^([A-Z0-9]|[A-Z0-9]\/[A-Z0-9]|ENTER|ESC|SPACE|TAB|SHIFT|ARROWS|WASD|CLICK|RIGHT|START|SELECT|[<>+]|\/|Q E|X Y)$/;
export function hintBar(scene, str, accent, { y = VIEW_H - 13, depth = 24 } = {}) {
  const g = scene.add.graphics().setDepth(depth), texts = [];
  plainSlant(g, -20, y, VIEW_W + 40, 13, 0x000000, 0.72, 6);
  g.fillStyle(accent, 0.9); g.fillRect(0, y, VIEW_W, 1);
  const entries = str.split(/\s{3,}/).map((s) => s.trim()).filter(Boolean).filter((s) => s !== 'OR');
  const parts = entries.map((e) => {
    const words = e.split(/\s+/); const keys = []; let i = 0;
    while (i < words.length - 1 && KEYLIKE.test(words[i])) { if (words[i] !== '/' && words[i] !== '+') keys.push(words[i]); i++; }
    return { keys, label: words.slice(i).join(' ') };
  });
  // lay out left to right; measure first so the whole strip is centred
  const items = []; let wsum = 0;
  for (const p of parts) {
    const ks = p.keys.map((k) => scene.add.text(0, 0, k, { fontFamily: FONT, fontSize: '5px', color: '#07060e' }).setDepth(depth + 1));
    const lb = scene.add.text(0, 0, p.label, { fontFamily: FONT, fontSize: '5px', color: '#c9c4dc' }).setDepth(depth + 1);
    const w = ks.reduce((n, k) => n + k.width + 7, 0) + lb.width + 14;
    items.push({ ks, lb, w }); wsum += w; texts.push(...ks, lb);
  }
  const scale = wsum > VIEW_W - 16 ? (VIEW_W - 16) / wsum : 1;
  let x = Math.max(8, (VIEW_W - wsum * scale) / 2);
  for (const it of items) {
    for (const k of it.ks) {
      const kw = k.width * scale + 4;
      slant(g, x + 1, y + 4, kw, 8, accent, 1, 0); slant(g, x, y + 3, kw, 8, ARC.edge, 1, 0); g.fillStyle(accent, 1); g.fillRect(x + 1, y + 10, kw - 2, 1);
      k.setScale(scale).setPosition(x + 2, y + 4); x += kw + 3;
    }
    it.lb.setScale(scale).setPosition(x + 1, y + 4); x += it.lb.width * scale + 12 * scale;
  }
  return { g, texts };
}

// a small outlined heading for inside a panel
export function heading(scene, x, y, text, accent, size = 7) {
  return scene.add.text(x, y, text, { fontFamily: FONT, fontSize: size + 'px', color: hex(accent), stroke: '#07060e', strokeThickness: 3 });
}

// chunky pixel icons for menus, drawn around (cx, cy) with pixels `s` big. ids: files, flask, shop, trophy, dummy, pad,
// bulb, star, back, music, speaker, crt, touch, screen, hall (a columned gallery)
const ICONS = {
  boss: ['..######..', '.########.', '##..##..##', '##..##..##', '##########', '.###..###.', '..######..', '..#.##.#..', '..######..'],
  files: ['..######....', '.#......#...', '############', '#..........#', '#..######..#', '#..........#', '#..####....#', '#..........#', '############'],
  flask: ['...####...', '....##....', '....##....', '...#..#...', '..#....#..', '.#.*..*.#.', '#..****..#', '#.******.#', '##########'],
  shop: ['...####...', '..#....#..', '##########', '#........#', '#..****..#', '#..*..*..#', '#..****..#', '#........#', '##########'],
  hall: ['##########', '.########.', '.#.#..#.#.', '.#.#..#.#.', '.#.#..#.#.', '.#.#..#.#.', '.#.#..#.#.', '##########', '##########'],
  trophy: ['##########', '#.######.#', '#.######.#', '.#.####.#.', '...####...', '....##....', '....##....', '..######..', '..######..'],
  dummy: ['...####...', '...####...', '....##....', '.########.', '#...##...#', '....##....', '...####...', '...#..#...', '..##..##..'],
  pad: ['.########.', '#........#', '#.#....*.#', '###..*.*.#', '#.#....*.#', '#........#', '.###..###.', '.#......#.'],
  bulb: ['...####...', '..#....#..', '.#..**..#.', '.#.*..*.#.', '.#..**..#.', '..#....#..', '...####...', '...####...', '....##....'],
  star: ['....##....', '....##....', '...####...', '##########', '.########.', '..######..', '..##..##..', '.##....##.'],
  back: ['...#......', '..##......', '.#######..', '########..', '.#######..', '..##...#..', '...#...#..', '.......#..', '..#####...'],
  speaker: ['.....#....', '....##..#.', '#####.#..#', '#####.#.#.', '#####.#.#.', '#####.#..#', '....##..#.', '.....#....'],
  crt: ['##########', '#........#', '#.******.#', '#.******.#', '#.******.#', '#........#', '##########', '...####...'],
  touch: ['...##.....', '..#..#....', '..#..###..', '..#..#..#.', '#.#.....#.', '##.......#', '.#.......#', '..#.....#.', '...#####..'],
  screen: ['###....###', '#........#', '#........#', '..........', '..........', '#........#', '#........#', '###....###'],
};
export function pixIcon(g, id, cx, cy, s, color, alpha = 1, accent = 0xffffff) {
  const rows = ICONS[id]; if (!rows) return;
  const w = rows[0].length, h = rows.length, x0 = cx - (w * s) / 2, y0 = cy - (h * s) / 2;
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; g.fillStyle(ch === '*' ? accent : color, alpha); g.fillRect(Math.round(x0 + x * s), Math.round(y0 + y * s), s, s); }));
}

setMenuStyle(settings.menuStyle);
