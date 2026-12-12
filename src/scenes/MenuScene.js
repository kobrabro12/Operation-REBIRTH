// Main menu: the hub between the title screen and everything else. Six sectors: FIGHT and CLASSIC on top, STORY in
// the centre between TRINKETS and OTHER, OPTIONS the full width at the bottom (`LAYOUT`):
//   FIGHT        -> battle setup (rules, CPUs), then stage and fighter select
//   CLASSIC      -> CLASSIC MODE: a ladder of custom fights, a boss, an ending and a trophy (ClassicScene)
//   STORY        -> STORY MODE: THE LONG NIGHT - the world map, 50 spirit battles, rescues, cutscenes (StoryScene)
//   OPTIONS      -> sound, display and touch controls
//   OTHER        -> training, how to play, credits
//   TRINKETS     -> extras and experiments (LORE and the rest)
// Move with WASD / arrows / stick, confirm with J / Enter / A, back to the title with K / Esc / B;
// or hover and click a sector with the mouse.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { playMusic } from '../audio/music.js';
import { MenuInput } from './menuInput.js';
import { sfx } from '../audio/sfx.js';
import { makeButton } from '../ui/button.js';
import { addFullscreenButton } from '../ui/fullscreen.js';
import { ArcadeBg, slant, hintBar, ARC, shade, tileDeco, menuStyle } from '../ui/arcade.js';

const SECTORS = [
  { id: 'fight', name: 'FIGHT', sub: 'BATTLE FRIENDS OR CPUS', color: 0xc8283c, dark: 0x3a0a14, lit: 0xff6a72, scene: 'Setup' },
  { id: 'classic', name: 'CLASSIC', sub: 'SIX FIGHTS, A BOSS, AN ENDING', color: 0xd89a20, dark: 0x3a2408, lit: 0xffd060, scene: 'Classic' },
  { id: 'trinkets', name: 'TRINKETS', sub: 'LORE & EXTRAS', color: 0x8a3fd0, dark: 0x22103a, lit: 0xc77dff, scene: 'Trinkets' },
  { id: 'story', name: 'STORY', sub: 'THE LONG NIGHT', color: 0x9a5af0, dark: 0x1a0c34, lit: 0xffe08a, scene: 'Story', big: true },
  { id: 'other', name: 'OTHER', sub: 'TRAINING & HELP', color: 0x2fa070, dark: 0x0c2a1e, lit: 0x6fe3a8, scene: 'Other' },
  { id: 'options', name: 'OPTIONS', sub: 'SOUND, DISPLAY & CONTROLS', color: 0x2f6fd0, dark: 0x0e1e3e, lit: 0x78a0ff, scene: 'Options' },
];
// the tiles' own colours, kept; WIPERWARE's MALWARE paints them all red and black (menuStyle 'malware')
const SECTOR_COL = SECTORS.map(({ color, dark, lit }) => ({ color, dark, lit }));
const MALWARE_COL = [{ color: 0xb01020, dark: 0x200004, lit: 0xff5a4a }, { color: 0x8a0a14, dark: 0x140002, lit: 0xff3a3a }];
const PAD = 22, TOP = 62, GAP = 10, SK = 16;   // tile layout; SK = how far the tiles lean
const ROWS = 3, W = (VIEW_W - PAD * 2 - GAP) / 2, H = (VIEW_H - TOP - 30 - GAP * (ROWS - 1)) / ROWS;
// the centre tile (STORY): its width; the tiles beside it share what's left
const MID_W = 232, SIDE_W = (VIEW_W - PAD * 2 - MID_W - GAP * 2) / 2;
// each sector's row and place in it (the middle row is TRINKETS | STORY | OTHER)
// THE STORY OPENING (choosing STORY): the menu sinks into the night, the STORY tile's book flies to the middle and
// opens, the purple star rises out of it and THE LONG NIGHT writes itself, then the star bursts into the map.
// Frames: when the dark has fallen, the book is open, the star is up, the words start, the burst starts, the end
const STORY_IN = { dark: 22, book: 55, star: 95, words: 70, burst: 128, end: 158, skipTo: 120 };
const LAYOUT = { fight: [0, 0], classic: [0, 1], trinkets: [1, 0], story: [1, 1], other: [1, 2], options: [2, 0] };
/** Where a tile goes (see LAYOUT): two on top, three in the middle with STORY in the centre, OPTIONS the full width. */
const tileBox = (i) => {
  const [r, c] = LAYOUT[SECTORS[i].id], y = TOP + r * (H + GAP);
  if (r === 0) return { x: PAD + c * (W + GAP), y, w: W, h: H };
  if (r === 2) return { x: PAD, y, w: VIEW_W - PAD * 2, h: H };
  if (c === 1) return { x: PAD + SIDE_W + GAP, y: y - 4, w: MID_W, h: H + 8 };
  return { x: PAD + c / 2 * (SIDE_W + MID_W + GAP * 2), y, w: SIDE_W, h: H };
};
/** The tile the menu moves to from tile `i` in a direction (dx, dy): the nearest one that way, -1 if none. */
const neighbour = (i, dx, dy) => {
  const a = tileBox(i), ax = a.x + a.w / 2, ay = a.y + a.h / 2; let best = -1, bd = 1e9;
  SECTORS.forEach((_, j) => {
    if (j === i) return; const b = tileBox(j), bx = b.x + b.w / 2, by = b.y + b.h / 2, along = (bx - ax) * dx + (by - ay) * dy, across = Math.abs((bx - ax) * dy) + Math.abs((by - ay) * dx);
    if (along <= 8) return; const d = along + across * 1.6; if (d < bd) { bd = d; best = j; }
  });
  return best;
};

export class MenuScene extends Phaser.Scene {
  constructor() { super('Menu'); }

  create() {
    this.t = 0; this.menu = new MenuInput(this); this.intro = null;
    this.sel = this.registry.get('menuSel') ?? SECTORS.findIndex((q) => q.id === 'story');
    playMusic(this, 'bgm_title');
    this.infected = menuStyle().id === 'malware';
    SECTORS.forEach((q, i) => Object.assign(q, this.infected ? MALWARE_COL[i % 2] : SECTOR_COL[i]));   // (red and black while WIPERWARE's MALWARE is on)
    this.bgFx = new ArcadeBg(this, SECTORS[this.sel].color);
    this.bg = this.add.graphics();
    // logo
    this.add.text(VIEW_W / 2, 14, 'OPERATION', { fontFamily: FONT, fontSize: '8px', color: '#78a0c6' }).setOrigin(0.5);
    this.letters = 'REBIRTH'.split('').map((ch, i) => this.add.text(VIEW_W / 2 - 63 + i * 18, 34, ch, { fontFamily: FONT, fontSize: '18px', color: '#ffffff', stroke: '#0b0a14', strokeThickness: 5 }).setOrigin(0.5));
    this.panelG = this.add.graphics();
    this.tiles = SECTORS.map((s, i) => {
      const { x, y, w: tw, h: th } = tileBox(i);
      const label = this.add.text(x + tw / 2 + 26, y + th / 2 - 10, s.name, { fontFamily: FONT, fontSize: s.locked ? '13px' : s.big ? '24px' : tw < 200 ? '13px' : '20px', color: '#ffffff', stroke: '#07060e', strokeThickness: 6, shadow: { offsetX: 3, offsetY: 3, color: '#07060e', fill: true, stroke: true } }).setOrigin(0.5);
      const sub = this.add.text(x + tw / 2 + 26, y + th / 2 + 16, s.sub, { fontFamily: FONT, fontSize: '6px', color: '#c9c4dc' }).setOrigin(0.5);
      return { s, x, y, tw, th, label, sub, pop: 0 };
    });
    this.toast = this.add.text(VIEW_W / 2, VIEW_H - 40, '', { fontFamily: FONT, fontSize: '8px', color: '#ffd34f', backgroundColor: '#16132a', padding: { x: 8, y: 5 } }).setOrigin(0.5).setDepth(20).setVisible(false);
    hintBar(this, 'CLICK PICK   ARROWS MOVE   J / ENTER / A OPEN   K / ESC / B  BACK', 0xffd23f);
    makeButton(this, 8, 6, '< BACK', () => this.back());
    addFullscreenButton(this, VIEW_W - 8, 6);
    this.clicked = false;
    const tileAt = (px, py) => this.tiles.findIndex((t) => px >= t.x && px < t.x + t.tw && py >= t.y && py < t.y + t.th);
    this.input.on('pointermove', (p) => { const i = tileAt(p.x, p.y); if (i >= 0 && i !== this.sel) { this.sel = i; sfx('menu', 0.3); } });
    this.input.on('pointerdown', (p, over) => { if (over.length) return; const i = tileAt(p.x, p.y); if (i >= 0) { this.sel = i; this.clicked = true; } });
  }

  back() { sfx('menu', 0.6); this.scene.start('Title'); }

  choose() {
    const t = this.tiles[this.sel];
    if (t.s.locked) {                                  // still locked: a shake and a note
      t.pop = 12; sfx('curse', 0.4, 1.4);
      this.toast.setText('COMING SOON - STAY TUNED!').setVisible(true); this.toastT = 90;
      return;
    }
    this.registry.set('menuSel', this.sel);
    sfx('go', 0.8);
    if (t.s.id === 'story') { this.startStoryIntro(t); return; }
    this.scene.start(t.s.scene);
  }

  /** Starts THE STORY OPENING (see STORY_IN): the overlay and its words; the map's theme starts under it. */
  startStoryIntro(tile) {
    const box = { x: tile.x + 50, y: tile.y + tile.th / 2 };
    this.intro = { t: 0, from: box, g: this.add.graphics().setDepth(30), word: this.add.text(VIEW_W / 2, 286, '', { fontFamily: FONT, fontSize: '18px', color: '#ffe08a', stroke: '#07060e', strokeThickness: 6 }).setOrigin(0.5).setDepth(31),
      sub: this.add.text(VIEW_W / 2, 310, '', { fontFamily: FONT, fontSize: '7px', color: '#c9b4ff' }).setOrigin(0.5).setDepth(31) };
    playMusic(this, 'bgm_story_map');
  }

  /** Every frame of THE STORY OPENING: a press skips ahead to the burst; at the end STORY starts. */
  stepStoryIntro(m) {
    const I = this.intro, T = STORY_IN; I.t++;
    if (I.t > 15 && I.t < T.skipTo && (m.ok || m.back || this.clicked || m.pads.some((p) => p.button === 'a' || p.button === 'b' || p.button === 'start'))) { I.t = T.skipTo; this.clicked = false; }
    if (I.t === T.book - 20) sfx('menu', 0.7, 0.6);
    if (I.t === T.star - 30) sfx('toll', 0.6);
    if (I.t === T.burst) sfx('go', 0.9, 0.7);
    if (I.t >= T.end) { this.scene.start('Story'); return; }
    this.draw(); this.drawStoryIntro();
  }

  /** Draws THE STORY OPENING over the menu (see STORY_IN). */
  drawStoryIntro() {
    const I = this.intro, T = STORY_IN, t = I.t, g = I.g, cx = VIEW_W / 2, cy = 168; g.clear();
    const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
    const dk = ease(t / T.dark);
    g.fillStyle(0x05040e, 0.92 * dk); g.fillRect(0, 0, VIEW_W, VIEW_H);                       // the night falls over the menu
    for (let i = 0; i < 90; i++) { const tw = (Math.sin(t * 0.08 + i * 1.7) + 1) / 2; g.fillStyle(i % 9 ? 0xffffff : 0xb48aff, dk * (0.2 + 0.6 * tw)); g.fillRect((i * 151) % VIEW_W, (i * 67) % VIEW_H, 1, 1); }
    const fly = ease((t - 6) / (T.book - 26)), open = ease((t - T.book + 24) / 24);        // the book flies to the middle, then opens
    const bx = I.from.x + (cx - I.from.x) * fly, by = I.from.y + (cy + 40 - I.from.y) * fly, s = 1 + fly * 1.6, pw = 52 * s * (0.12 + 0.88 * open), ph = 38 * s;
    g.fillStyle(0x9a5af0, 0.12 * open); g.fillEllipse(bx, by, pw * 3, ph * 1.6);
    g.fillStyle(0x2a1648, 1); g.fillRect(bx - pw - 4, by - ph / 2 + 4, pw * 2 + 8, ph + 6);  // the cover
    for (const d of [-1, 1]) {                                                              // the pages, with lines of writing
      g.fillStyle(0xf0ead8, 1); g.fillRect(d < 0 ? bx - pw : bx, by - ph / 2, pw, ph);
      g.fillStyle(0xd8d0b8, 1); g.fillRect(d < 0 ? bx - 4 : bx, by - ph / 2, 4, ph);
      if (open > 0.6) for (let l = 0; l < 6; l++) { g.fillStyle(0x8a87a3, (open - 0.6) * 2); g.fillRect((d < 0 ? bx - pw : bx) + 8, by - ph / 2 + 8 + l * (ph - 14) / 6, pw - 16 - (l % 3) * 6, 2); }
    }
    g.fillStyle(0x9a5af0, 1); g.fillRect(bx - 2, by - ph / 2 - 2, 4, ph + 6);
    const rise = ease((t - T.book) / (T.star - T.book)), burst = ease((t - T.burst) / (T.end - T.burst - 6));
    if (t > T.book) {                                                                       // the purple star rises out of it
      const sx = cx, sy = by - 10 - rise * 92, r = 6 + rise * 20 + Math.sin(t * 0.1) * 1.5;
      for (let q = 0; q < 12; q++) { const a = q * Math.PI / 6 + t * 0.01; g.fillStyle(q % 2 ? 0xb48aff : 0xffe08a, 0.16 * rise); g.fillTriangle(sx, sy, sx + Math.cos(a - 0.05) * 180, sy + Math.sin(a - 0.05) * 180, sx + Math.cos(a + 0.05) * 180, sy + Math.sin(a + 0.05) * 180); }
      for (let k = 4; k > 0; k--) { g.fillStyle(0xb48aff, 0.08 * k); g.fillCircle(sx, sy, r * (1 + k * 0.45)); }
      g.fillStyle(0xd8b4ff, 1); g.fillPoints(Array.from({ length: 10 }, (_, k) => ({ x: sx + Math.cos(-Math.PI / 2 + k * Math.PI / 5 + t * 0.01) * (k % 2 ? r * 0.42 : r), y: sy + Math.sin(-Math.PI / 2 + k * Math.PI / 5 + t * 0.01) * (k % 2 ? r * 0.42 : r) })), true);
      g.fillStyle(0xffffff, 1); g.fillCircle(sx, sy, r * 0.28);
      for (let q = 0; q < 14; q++) { const a = q * 2.4 + t * 0.03, d = 20 + ((t * 1.2 + q * 23) % 90); g.fillStyle(q % 3 ? 0xffe08a : 0xffffff, Math.max(0, 1 - d / 110) * rise); g.fillRect(sx + Math.cos(a) * d, by - 8 - ((t * 0.9 + q * 17) % 120), 2, 2); }
      if (burst > 0) { g.fillStyle(0xe8d8ff, burst); g.fillCircle(sx, sy, burst * 520); g.fillStyle(0xffffff, burst * burst); g.fillRect(0, 0, VIEW_W, VIEW_H); }
    }
    const n = Math.max(0, Math.floor((t - T.words) / 3)), W = 'THE LONG NIGHT';             // the words write themselves
    I.word.setText(W.slice(0, n)).setAlpha(1 - burst); I.sub.setText(n > W.length + 4 ? 'STORY MODE' : '').setAlpha(1 - burst);
  }

  update() {
    this.t++;
    const m = this.menu.poll();
    if (this.intro) { this.stepStoryIntro(m); return; }
    for (const [k, dx, dy] of [['left', -1, 0], ['right', 1, 0], ['up', 0, -1], ['down', 0, 1]]) if (m[k]) { const j = neighbour(this.sel, dx, dy); if (j >= 0) { this.sel = j; sfx('menu', 0.5); } }
    if (m.ok || this.clicked || m.pads.some((p) => p.button === 'a' || p.button === 'start')) { this.clicked = false; this.choose(); return; }
    if (m.back || m.pads.some((p) => p.button === 'b')) { this.back(); return; }
    if (this.toastT && --this.toastT <= 0) this.toast.setVisible(false);
    this.letters.forEach((l, i) => {                   // the logo keeps its rainbow
      const c = this.infected ? Phaser.Display.Color.HSVToRGB(0, 0.9, (this.t + i * 5) % 40 < 3 ? 0.3 : 1) : Phaser.Display.Color.HSVToRGB(((this.t * 6 + i * 38) % 360) / 360, 0.8, 1);   // (red and flickering when infected)
      l.setColor(Phaser.Display.Color.RGBToString(c.r, c.g, c.b));
    });
    this.draw();
  }

  draw() {
    const g = this.bg, t = this.t;
    g.clear();
    const S = SECTORS[this.sel]; this.bgFx.accent = S.color; this.bgFx.second = S.lit; this.bgFx.update(t);   // the backdrop takes the picked sector's colour
    g.fillStyle(0x000000, 0.5); g.fillRect(VIEW_W / 2 - 92, 44, 184, 2); g.fillStyle(S.color, 1); g.fillRect(VIEW_W / 2 - 92 + ((t * 3) % 160), 44, 24, 2);   // a light running under the logo
    const p = this.panelG; p.clear();
    this.tiles.forEach((tile, i) => {
      const { s } = tile, on = i === this.sel;
      if (tile.pop > 0) tile.pop--;
      tile.k = (tile.k || 0) + ((on ? 1 : 0) - (tile.k || 0)) * 0.25;                      // eases in and out of being picked
      const k = tile.k, shake = tile.pop ? Math.round(Math.sin(tile.pop * 2) * 3) : 0, grow = Math.round(k * 4);
      const x = tile.x - grow + shake - Math.round(k * 4), y = tile.y - grow - Math.round(k * 3), w = tile.tw + grow * 2, h = tile.th + grow * 2;
      if (s.big) {                                                                            // STORY: a soft violet glow and stars round it
        for (let r = 3; r > 0; r--) slant(p, x - r * 4, y - r * 4, w + r * 8, h + r * 8, s.color, (on ? 0.1 : 0.05) * (1 + Math.sin(t * 0.06)) * 0.6, SK);
        for (let q = 0; q < 6; q++) { const a = t * 0.01 + q * 1.05, sx = x + w / 2 + Math.cos(a) * (w / 2 + 10), sy = y + h / 2 + Math.sin(a) * (h / 2 + 6), tw2 = (Math.sin(t * 0.12 + q * 2) + 1) / 2; p.fillStyle(q % 2 ? s.lit : 0xffffff, 0.4 + 0.6 * tw2); p.fillRect(sx - 1, sy - 3, 2, 6); p.fillRect(sx - 3, sy - 1, 6, 2); }
      }
      slant(p, x + 7, y + 7, w, h, 0x000000, 0.6, SK);                                       // hard shadow
      slant(p, x, y, w, h, on ? s.color : shade(s.color, 0.55), 1, SK);                      // the frame
      slant(p, x + 4, y + 4, w - 8, h - 8, s.dark, on ? 0.82 : 0.96, SK - 1);                // the body
      for (let b = 0; b < 7; b++) {                                                           // slanted stripes sliding through
        const bx = x + 4 + ((b * 46 + (on ? t * 1.6 : t * 0.4)) % (w + 40)) - 40;
        if (bx > x - 30 && bx < x + w - 10) slant(p, Math.max(x + 6, bx), y + 4, Math.min(16, x + w - 12 - bx), h - 8, s.color, on ? 0.2 : 0.07, SK - 1);
      }
      slant(p, x + 4, y + 4, w - 8, (h - 8) * 0.42, 0xffffff, on ? 0.07 : 0.03, (SK - 1) * 0.42);   // a sheen on the top half
      tileDeco(p, x, y, w, h, s.color, on, t);                                                // the menu style's own dressing
      if (on) {                                                                               // picked: a white flash edge and corner slashes
        const fl = t % 30 < 15 ? ARC.white : ARC.gold;
        p.fillStyle(fl, 1); p.fillRect(x + SK + 2, y, w - SK - 4, 2); p.fillRect(x + 2, y + h - 2, w - SK - 4, 2);
        for (let q = 0; q < 3; q++) slant(p, x + w - SK - 34 + q * 9, y + h - 14, 6, 8, ARC.white, 0.9 - q * 0.25, 4);
      }
      const narrow = tile.tw < 200, ix = narrow ? 32 : 50, lx = narrow ? 24 : 30;
      this.icon(p, s.id, x + ix, y + h / 2 + (on ? Math.round(Math.sin(t * 0.15) * 2) : 0), on ? s.lit : s.color, s);
      tile.label.setPosition(x + w / 2 + lx, y + h / 2 - 10).setColor(s.locked ? (on ? '#c9c4dc' : '#6a6680') : on ? '#ffffff' : '#c9c4dc').setScale(1 + k * 0.08);
      tile.sub.setPosition(x + w / 2 + lx, y + h / 2 + 17).setColor(on ? '#ffffff' : '#8a87a3');
    });
  }

  // chunky pixel icons, drawn around (cx, cy)
  icon(g, id, cx, cy, col, s) {
    const px = (x, y, w = 1, h = 1, c = col) => { g.fillStyle(c, 1); g.fillRect(Math.round(cx + x * 3), Math.round(cy + y * 3), w * 3, h * 3); };
    const O = 0x0b0a14;
    if (id === 'fight') {                              // two crossed swords
      for (let k = -6; k <= 6; k++) { px(k, k, 1, 1, 0xe8e8f0); px(k, -k, 1, 1, 0xe8e8f0); }
      for (const sgn of [-1, 1]) { px(5 * sgn - 1, 5, 3, 1, 0xf3c358); px(5 * sgn, 6, 1, 2, 0x6a3a1a); }
      px(-1, -1, 3, 3, col);
    } else if (id === 'options') {                     // a gear
      for (let a = 0; a < 8; a++) { const ang = a * Math.PI / 4; px(Math.round(Math.cos(ang) * 5) - 1, Math.round(Math.sin(ang) * 5) - 1, 2, 2); }
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) px(x, y);
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 4) px(x, y, 1, 1, s.dark);
    } else if (id === 'other') {                       // an open book
      for (let y = -4; y <= 4; y++) { px(-7, y, 6, 1, 0xf0ead8); px(1, y, 6, 1, 0xf0ead8); }
      px(-1, -5, 2, 11, col); for (let y = -3; y <= 3; y += 2) { px(-6, y, 4, 1, 0x8a87a3); px(2, y, 4, 1, 0x8a87a3); }
      px(-7, 5, 14, 1, col);
    } else if (id === 'classic') {                     // a gold trophy cup with a star
      px(-5, -6, 11, 1, 0xffe08a); px(-5, -5, 11, 5, col); px(-4, 0, 9, 2, col); px(-2, 2, 5, 1, col); px(-1, 3, 3, 2, col); px(-4, 5, 9, 2, 0x8a5a2c);
      px(-7, -5, 2, 1); px(-8, -4, 1, 3); px(-7, -1, 2, 1); px(6, -5, 2, 1); px(8, -4, 1, 3); px(6, -1, 2, 1);
      px(0, -4, 1, 3, 0xffffff); px(-1, -3, 3, 1, 0xffffff);
    } else if (id === 'trinkets') {                    // a treasure chest, a gem glinting on the lid
      px(-6, -1, 13, 7, 0x8a5a2c); px(-6, -4, 13, 3, 0xb47a3c); px(-6, -1, 13, 1, O);
      px(-6, -4, 1, 10, 0xf3c358); px(6, -4, 1, 10, 0xf3c358); px(-1, -2, 3, 3, 0xf3c358); px(0, -1, 1, 1, O);
      px(-1, -7, 3, 3, col); px(0, -8, 1, 1, 0xffffff);
    } else if (id === 'story') {                       // an open storybook with the purple star rising out of it
      px(-8, 2, 7, 5, 0xf0ead8); px(1, 2, 7, 5, 0xf0ead8); px(-1, 1, 2, 7, col); px(-8, 7, 16, 1, col);
      for (let y = 3; y <= 6; y += 2) { px(-7, y, 5, 1, 0x8a87a3); px(2, y, 5, 1, 0x8a87a3); }
      const st = 0xb48aff; px(-1, -8, 2, 6, st); px(-4, -6, 8, 2, st); px(-3, -7, 6, 4, st); px(0, -7, 1, 1, 0xffffff);
      px(-6, -4, 1, 1, 0xffffff); px(5, -9, 1, 1, 0xffe08a); px(6, -2, 1, 1, 0xffffff);
    } else {                                           // a padlock
      for (let y = -6; y <= -2; y++) { px(-3, y); px(3, y); } px(-2, -7, 5, 1);
      px(-5, -2, 11, 8); px(-1, 0, 3, 2, O); px(0, 2, 1, 2, O);
    }
  }
}
