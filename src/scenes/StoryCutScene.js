// STORY MODE's cutscene player: plays one or more cutscenes from src/data/storyCuts.js (their shots - backdrop,
// fighters, effects, typed lines or a title card - in letterbox), then goes on: to the match it was started for
// (`data.match`, a fight's cutscene) or back to the map (`data.banner` / `data.fresh` passed through).
// J / Enter / A / a tap: finish the line typing, or the next line; K / Esc / B or SKIP: the whole thing.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { playMusic } from '../audio/music.js';
import { MenuInput } from './menuInput.js';
import { sfx } from '../audio/sfx.js';
import { makeButton } from '../ui/button.js';
import { showFighter, fighterById } from '../fighters/roster.js';
import { stageById } from '../stage/stages.js';
import { cutById, SPEAKERS } from '../data/storyCuts.js';

// the black bars (px) and the dialogue under them
const BARS = { top: 30, bottom: 74 };
// typing speed (letters a frame), how long a typed line waits before going on by itself (frames + per letter)
const TYPE = { speed: 1.3, wait: 110, perChar: 1.1 };
// the fade between shots (frames)
const FADE = 14;
// the lands the regions' and wardens' cutscenes are set in: sky bands (top down), a moon (bitten = half gone),
// the silhouettes' colour and the glow colour
const LANDS = {
  bridge: { sky: [0x05080e, 0x0a1420, 0x10202e, 0x16303a], moon: 0xe8f0e0, bitten: true, dark: 0x05080c, accent: 0x7ad8e0 },
  grove: { sky: [0x050a06, 0x0a160c, 0x102414, 0x16301a], moon: 0xd8f0c0, dark: 0x040804, accent: 0x6ae060 },
  city: { sky: [0x0a0414, 0x160828, 0x240c3a, 0x341048], dark: 0x08040e, accent: 0xff4ad8 },
  rooftop: { sky: [0x04040e, 0x08081c, 0x0e0e2a, 0x14143a], moon: 0xffd0e0, dark: 0x050510, accent: 0xff3a6a },
  hills: { sky: [0x8ab8e8, 0xa8c8e8, 0xc8d8e8, 0xd8e0e0], moon: 0xffffff, dark: 0x2a5a32, accent: 0xff8ad8 },
  shrine: { sky: [0x0e0206, 0x1e040c, 0x320814, 0x4a0c1a], moon: 0xff3a4a, dark: 0x0a0204, accent: 0xffb0c8 },
  dream: { sky: [0xffc8e6, 0xffd8ec, 0xe8e0ff, 0xc8f4f0], dark: 0xd8d0e8, accent: 0x9af0e8 },
  pixel: { sky: [0x5ab8ff, 0x6ac4ff, 0x8ad4ff, 0xaae0ff], dark: 0x2a8a2a, accent: 0xffe85a },
  yellow: { sky: [0xb8a850, 0xc8b860, 0xc8b860, 0xb8a850], dark: 0x6a5a26, accent: 0xfff4b0 },
  shelves: { sky: [0x1a1208, 0x24180c, 0x2e2010, 0x382814], dark: 0x140c04, accent: 0xffe0a0 },
  opera: { sky: [0x0e0408, 0x18060c, 0x220810, 0x2c0a14], dark: 0x0a0204, accent: 0xffd060 },
  canvas: { sky: [0xd8d0c0, 0xc8c0b0, 0xb8b0a0, 0xa8a090], dark: 0x3a3428, accent: 0xff4a4a },
  wilds: { sky: [0x140604, 0x240a06, 0x3a1208, 0x5a1e0a], dark: 0x0a0604, accent: 0xff6a1a },
  keep: { sky: [0x120202, 0x220404, 0x340806, 0x4a0e08], dark: 0x080202, accent: 0xff4a1a },
  blocks: { sky: [0x080a06, 0x10140c, 0x181e12, 0x202818], dark: 0x0a0c08, accent: 0x7aff9a },
  peak: { sky: [0x1a0a2a, 0x2a1a4a, 0x4a2a6a, 0x6a3a7a], dark: 0x120a1a, accent: 0xff8ad8 },
  desktop: { sky: [0x0a2a2a, 0x0e3434, 0x123e3e, 0x164848], dark: 0x081818, accent: 0x7aff9a },
  foundry: { sky: [0x120c06, 0x1e140a, 0x2a1c0e, 0x362412], dark: 0x0a0604, accent: 0xff9a3a },
  dome: { sky: [0x020208, 0x040410, 0x060618, 0x080820], dark: 0x04040a, accent: 0xb48aff },
  mictlan: { sky: [0x1a0a2a, 0x3a1430, 0x7a2a20, 0xd86a1a], dark: 0x1a0c08, accent: 0xffa020 },
  sector: { sky: [0x020402, 0x040a04, 0x0a0606, 0x140404], dark: 0x0a0c0a, accent: 0x3aff6a },
};
// what a hollow looks like (the Star-Eater's dark)
const HOLLOW = 0x4a3a7a;

/** A tiny repeatable random number (stars that stay put). */
const rnd = (n) => { const x = Math.sin(n * 91.7 + 47.3) * 43758.5453; return x - Math.floor(x); };

/** Plays STORY cutscenes (see the top of the file). */
export class StoryCutScene extends Phaser.Scene {
  constructor() { super('StoryCut'); }

  /** Sets up the layers and starts the first cutscene in `data.cuts`. */
  create(data = {}) {
    this.done = false; this.shot = null; this.flashT = 0; this.data0 = data; this.cuts = (data.cuts || []).map(cutById).filter(Boolean); this.ci = -1;
    this.menu = new MenuInput(this);
    this.bg = this.add.graphics(); this.stageG = this.add.graphics(); this.under = this.add.graphics();
    this.actors = [];
    this.fx = this.add.graphics().setDepth(10); this.top = this.add.graphics().setDepth(20);
    const T = (x, y, size, color, o = {}) => this.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#07060e', strokeThickness: 3, lineSpacing: 5, ...o }).setDepth(21);
    this.who = T(46, VIEW_H - BARS.bottom + 10, 7, '#ffe08a'); this.line = T(46, VIEW_H - BARS.bottom + 26, 7, '#ffffff', { wordWrap: { width: VIEW_W - 92 } });
    this.big = T(VIEW_W / 2, VIEW_H / 2 - 14, 24, '#ffffff', { align: 'center', strokeThickness: 6 }).setOrigin(0.5); this.small = T(VIEW_W / 2, VIEW_H / 2 + 18, 7, '#d8b4ff', { align: 'center' }).setOrigin(0.5);
    makeButton(this, VIEW_W - 8, 6, 'SKIP >', () => this.finish(), { originX: 1, size: '6px' }).setDepth(22);
    this.input.on('pointerdown', (p, over) => { if (!over.length) this.next(); });
    if (!this.cuts.length) { this.finish(); return; }
    this.nextCut();
  }

  /** Starts the next cutscene (or finishes). */
  nextCut() {
    this.ci++; if (this.ci >= this.cuts.length) { this.finish(); return; }
    const C = this.cuts[this.ci]; if (C.music) playMusic(this, C.music);
    this.si = -1; this.nextShot();
  }

  /** Starts the next shot of the cutscene: its backdrop, fighters and lines. */
  nextShot() {
    const C = this.cuts[this.ci]; this.si++;
    if (this.si >= C.shots.length) { this.nextCut(); return; }
    const S = this.shot = C.shots[this.si]; this.t = 0; this.li = 0; this.chars = 0; this.hold = 0;
    for (const a of this.actors) a.spr.destroy();
    this.actors = (S.actors || []).map((A) => ({ A, d: fighterById(A.f).def, spr: this.add.sprite(A.x, A.y, 'ss_idle', 0).setDepth(5) }));
    this.stageG.clear();
    if (S.bg && S.bg.startsWith('stage:')) { const st = stageById(S.bg.slice(6)); if (st && st.preview) st.preview(this.stageG, 0, 0, VIEW_W, VIEW_H); }
    this.parts = [];
    this.showLine();
  }

  /** Puts the current line's speaker up and starts typing it. */
  showLine() {
    const L = (this.shot.lines || [])[this.li];
    this.chars = 0; this.hold = 0;
    this.who.setText(L ? L[0] : '').setColor(L ? SPEAKERS[L[0]] || '#ff9a9a' : '#ffffff');
    this.line.setText('');
  }

  /** J / a tap: finish typing, or go on (next line, next shot). */
  next() {
    const L = (this.shot && this.shot.lines || [])[this.li];
    if (!this.shot) return;
    if (L && this.chars < L[1].length) { this.chars = L[1].length; return; }
    sfx('menu', 0.3);
    if (L && this.li + 1 < this.shot.lines.length) { this.li++; this.showLine(); return; }
    this.nextShot();
  }

  /** Done (or skipped): on to the match, or back to the map. */
  finish() {
    if (this.done) return; this.done = true;
    const D = this.data0 || {};
    if (D.match) this.scene.start('Match', D.match);
    else this.scene.start('Story', { banner: D.banner || null, fresh: D.fresh || [] });
  }

  /** Every frame: input, typing, and drawing the shot. */
  update() {
    if (this.done || !this.shot) return;
    this.t++;
    const m = this.menu.poll();
    if (m.ok || m.pads.some((q) => q.button === 'a' || q.button === 'start')) this.next();
    else if (m.back || m.pads.some((q) => q.button === 'b')) { this.finish(); return; }
    if (this.done) return;
    const S = this.shot, L = (S.lines || [])[this.li];
    if (L) {
      if (this.chars < L[1].length) { const before = Math.floor(this.chars); this.chars += TYPE.speed; if (Math.floor(this.chars) > before && before % 3 === 0 && L[1][before] !== ' ') sfx('menu', 0.06, 1.8); }
      else if (++this.hold > TYPE.wait + L[1].length * TYPE.perChar) { this.next(); if (this.done) return; }
      this.line.setText(L[1].slice(0, Math.floor(this.chars)));
    } else if (this.t > (S.len || 120)) { this.nextShot(); if (this.done) return; }
    for (const f of S.fx || []) { const [k, at] = f.split('@'); if (at && this.t === +at) { if (k === 'shake') this.cameras.main.shake(500, 0.012); if (k === 'flash') this.flashT = 30; } }
    this.drawBg(); this.drawActors(); this.drawFx(); this.drawTop();
  }

  // ------------------------------------------------------------------ backdrops
  /** The shot's backdrop. */
  drawBg() {
    const g = this.bg, S = this.shot, t = this.t, bg = S.bg || 'void'; g.clear(); this.under.clear();
    if (bg.startsWith('stage:')) { g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, VIEW_H); this.stageG.setAlpha(0.75); return; }
    this.stageG.setAlpha(0);
    if (bg === 'void') { g.fillStyle(0x030208, 1); g.fillRect(0, 0, VIEW_W, VIEW_H); for (let i = 0; i < 40; i++) { const y = (rnd(i) * VIEW_H - t * (0.2 + rnd(i + 9) * 0.4) + VIEW_H * 4) % VIEW_H; g.fillStyle(0x6a4ab8, 0.2 + rnd(i + 3) * 0.4); g.fillRect(rnd(i + 1) * VIEW_W, y, 2, 2); } return; }
    if (bg === 'dawn') {
      const c = [0x1a2a5a, 0x3a3a7a, 0x7a4a8a, 0xc86a7a, 0xf0a06a, 0xffd08a];
      c.forEach((col, i) => { g.fillStyle(col, 1); g.fillRect(0, i * 52, VIEW_W, 53); });
      g.fillStyle(0xfff0c0, 0.5); g.fillCircle(320, 300, 70 + Math.sin(t * 0.03) * 3); g.fillStyle(0xffffff, 0.8); g.fillCircle(320, 300, 40);
      this.island(g, false, 0x2a1a3a); return;
    }
    if (bg.startsWith('land:')) { this.land(g, t, bg.slice(5)); return; }
    this.sky(g, t, bg === 'eater' ? 0.25 : bg === 'star' ? 0.6 : 1);
    if (bg === 'sanctum' || bg === 'star') { if (bg === 'star') this.star(g, t); this.window(g, t, S.ruined); this.island(g, S.ruined, 0x1a1430); }
    if (bg === 'eater') this.eater(g, t, (S.open || 0) + Math.min(0.15, t / 1200));
    if (S.orb) { const [x, y] = S.orb, b = Math.sin(t * 0.08) * 4; g.fillStyle(0xffe08a, 0.15); g.fillCircle(x, y + b, 22); g.fillStyle(0xffe08a, 0.35); g.fillCircle(x, y + b, 12); g.fillStyle(0xffffff, 1); g.fillCircle(x, y + b, 5); }
  }
  /** A region or a warden's land (`LANDS`): its sky, a moon, its skyline and the ground the fighters stand on. */
  land(g, t, kind) {
    const L = LANDS[kind] || LANDS.bridge;
    L.sky.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, i * 300 / L.sky.length, VIEW_W, 300 / L.sky.length + 1); });
    for (let i = 0; i < 70; i++) { g.fillStyle(0xffffff, 0.2 + rnd(i) * 0.5); g.fillRect(rnd(i + 7) * VIEW_W, rnd(i + 11) * 170, 1, 1); }
    if (L.moon) { g.fillStyle(L.moon, 0.9); g.fillCircle(470, 90, 36); if (L.bitten) { g.fillStyle(L.sky[0], 1); g.fillCircle(490, 78, 34); } g.fillStyle(L.moon, 0.08); g.fillCircle(470, 90, 60); }
    const D = L.dark, A = L.accent, G = 292;
    if (kind === 'bridge') {
      g.fillStyle(D, 1); g.fillRect(0, G - 6, VIEW_W, 10); for (let x = 20; x < VIEW_W; x += 120) { g.fillRect(x, G - 4, 18, 70); g.fillRect(x + 6, G - 60, 4, 56); g.fillStyle(A, 0.9); g.fillRect(x + 4, G - 68, 8, 8); g.fillStyle(A, 0.12); g.fillCircle(x + 8, G - 64, 18); g.fillStyle(D, 1); }
      g.fillStyle(0x08141c, 1); g.fillRect(0, G + 4, VIEW_W, 70); for (let i = 0; i < 14; i++) { g.fillStyle(A, 0.25); g.fillRect((i * 53 + t * 0.4) % VIEW_W, G + 14 + (i * 7) % 50, 16, 1); }
    } else if (kind === 'city' || kind === 'rooftop') {
      for (let i = 0; i < 18; i++) { const w = 26 + rnd(i) * 30, h = 60 + rnd(i + 3) * (kind === 'rooftop' ? 90 : 150), x = i * 38 - 10; g.fillStyle(D, 1); g.fillRect(x, G - h, w, h); for (let y = G - h + 6; y < G - 6; y += 9) for (let wx = x + 4; wx < x + w - 4; wx += 7) if (rnd(wx * y) > 0.55) { g.fillStyle(rnd(wx + y) > 0.5 ? A : 0x3ae0ff, 0.8); g.fillRect(wx, y, 3, 4); } }
      g.fillStyle(A, 0.2 + 0.1 * Math.sin(t * 0.2)); g.fillRect(90, 120, 120, 24); g.fillStyle(A, 1); g.fillRect(96, 128, 108, 2);
      g.fillStyle(0x0a0614, 1); g.fillRect(0, G, VIEW_W, 70);
      if (kind === 'rooftop') { g.fillStyle(0x1a1024, 1); g.fillRect(0, G - 6, VIEW_W, 8); for (let i = 0; i < 40; i++) { g.fillStyle(0x6a8aff, 0.4); g.fillRect((i * 37 + t * 2) % VIEW_W, (i * 53 + t * 9) % 290, 1, 8); } }
    } else if (kind === 'shelves' || kind === 'opera') {
      for (let i = 0; i < 9; i++) { const x = i * 74 - 6; g.fillStyle(D, 1); g.fillRect(x, 40, 60, G - 40); for (let y = 50; y < G - 10; y += 22) { for (let b = 0; b < 9; b++) { g.fillStyle([0x8a2a2a, 0x2a4a8a, 0xa8882a, 0x3a6a3a][(i + b + y) % 4], 1); g.fillRect(x + 4 + b * 6, y, 5, 18); } g.fillStyle(0x2a1a0a, 1); g.fillRect(x, y + 18, 60, 3); } }
      if (kind === 'opera') { g.fillStyle(0x6a0a14, 1); g.fillRect(0, 30, 120, G - 30); g.fillRect(520, 30, 120, G - 30); g.fillStyle(0x8a1a24, 1); for (let x = 0; x < VIEW_W; x += 20) g.fillTriangle(x, 30, x + 20, 30, x + 10, 60); g.fillStyle(0xffe08a, 0.5); g.fillCircle(320, 60, 14); }
      for (let i = 0; i < 12; i++) { const y = (i * 41 + t * 0.6) % 300, x = (i * 97 + Math.sin(t * 0.02 + i) * 20) % VIEW_W; g.fillStyle(0xf0e6c8, 0.85); g.fillRect(x, y, 8, 10); }
      g.fillStyle(0x2a1a0a, 1); g.fillRect(0, G, VIEW_W, 70); g.fillStyle(0x4a2a14, 1); for (let x = 0; x < VIEW_W; x += 32) g.fillRect(x, G, 30, 3);
    } else if (kind === 'wilds' || kind === 'keep' || kind === 'grove') {
      g.fillStyle(A, 0.25); g.fillRect(0, G - 80, VIEW_W, 80);
      if (kind === 'keep') { g.fillStyle(D, 1); g.fillRect(250, 80, 140, G - 80); g.fillRect(220, 120, 30, G - 120); g.fillRect(390, 120, 30, G - 120); for (let x = 250; x < 390; x += 20) g.fillRect(x, 70, 12, 10); g.fillStyle(A, 0.9); g.fillRect(304, 150, 32, 40); }
      for (let i = 0; i < 26; i++) { const x = i * 26 - 10 + rnd(i) * 10, h = (kind === 'grove' ? 150 : 60) + rnd(i + 1) * 70; g.fillStyle(D, 1); if (kind === 'grove' && i % 4 === 0) { g.fillRect(x, G - h - 40, 22, h + 40); g.fillTriangle(x - 20, G, x + 11, G - 40, x + 42, G); } else g.fillTriangle(x, G - h, x - 16, G, x + 16, G); }
      g.fillStyle(D, 1); g.fillRect(0, G, VIEW_W, 70);
      for (let i = 0; i < 20; i++) { g.fillStyle(kind === 'grove' ? 0x9aff7a : A, 0.7); g.fillRect((i * 61 + Math.sin(t * 0.05 + i) * 6) % VIEW_W, G - ((i * 29 + t) % 200), 2, 2); }
    } else if (kind === 'blocks' || kind === 'peak' || kind === 'desktop' || kind === 'foundry') {
      g.lineStyle(1, A, 0.35); for (let i = -10; i < 20; i++) g.lineBetween(320 + i * 24, G, 320 + i * 120, 360); for (let y = G; y < 360; y += 10 + (y - G) / 3) g.lineBetween(0, y, VIEW_W, y); g.lineStyle(0);
      if (kind === 'peak' || kind === 'blocks') for (let i = 0; i < 7; i++) { const x = i * 100 + 20, h = 80 + rnd(i) * 120; g.fillStyle(D, 1); g.fillTriangle(x, G, x + 50, G - h, x + 100, G); g.fillStyle(A, 0.35); g.fillTriangle(x + 50, G - h, x + 100, G, x + 60, G); }
      if (kind === 'desktop') { g.fillStyle(0xc8c0a8, 1); g.fillRect(170, 60, 300, 210); g.fillStyle(0x0a4a4a, 1); g.fillRect(186, 74, 268, 170); for (let k = 0; k < 3; k++) { g.fillStyle(0xd8d8d8, 1); g.fillRect(210 + k * 50, 96 + k * 30, 120, 70); g.fillStyle(0x1a2a8a, 1); g.fillRect(210 + k * 50, 96 + k * 30, 120, 9); } }
      if (kind === 'foundry') for (let i = 0; i < 6; i++) { const x = 40 + i * 110; g.fillStyle(D, 1); g.fillRect(x, 120 + (i % 2) * 40, 26, G); g.fillStyle(0x5a5a5a, 0.3); g.fillCircle(x + 13 + Math.sin(t * 0.02 + i) * 8, 100 + (i % 2) * 40 - (t % 60) * 0.3, 14); g.fillStyle(A, 0.8); g.fillRect(x + 4, G - 30, 18, 8); }
    } else if (kind === 'dream') {                                       // THE SOFT HOURS: pastel sky, clouds with an eye, doors in a pool, stairs to nowhere
      for (let i = 0; i < 5; i++) { const x = (i * 160 + t * 0.15) % 800 - 80, y = 40 + (i % 3) * 34; g.fillStyle(0xffffff, 0.95); g.fillEllipse(x, y, 90, 30); g.fillEllipse(x + 24, y - 10, 50, 28); if (i % 2 === 0) { g.fillStyle(0xffffff, 1); g.fillEllipse(x + 8, y - 2, 22, 12); g.fillStyle(0x3ab8b0, 1); g.fillCircle(x + 8 + Math.sin(t * 0.02 + i) * 4, y - 2, 4); } }
      g.fillStyle(0xd8d0e8, 1); for (let st = 0; st < 7; st++) g.fillRect(430 + st * 22, 210 - st * 18, 24, 10);                                         // stairs going up into nothing
      g.fillStyle(0xf8f8ff, 1); g.fillRect(0, G - 20, VIEW_W, 90); for (let x = 0; x < VIEW_W; x += 20) { g.fillStyle(0xd8e0f0, 1); g.fillRect(x, G - 20, 1, 90); } for (let y = G - 20; y < VIEW_H; y += 20) g.fillRect(0, y, VIEW_W, 1);
      g.fillStyle(0x9af0e8, 0.85); g.fillRect(60, G - 12, 520, 30); for (let i = 0; i < 12; i++) { g.fillStyle(0xffffff, 0.5); g.fillRect((i * 53 + t * 0.4) % 520 + 60, G - 8 + (i % 3) * 8, 14, 1); }
      for (const [x, h] of [[120, 70], [540, 60]]) { g.fillStyle(0xff9ad0, 1); g.fillRect(x, G - 12 - h, 34, h); g.fillStyle(0xffc8e6, 1); g.fillRect(x, G - 12 - h, 3, h); g.fillStyle(0xffe85a, 1); g.fillCircle(x + 27, G - 12 - h / 2, 2); }
    } else if (kind === 'pixel') {                                       // VIDEO GAME LAND: a sunny 16-bit level - clouds, hills, ? blocks, pipes, coins
      g.fillStyle(0xffe85a, 1); g.fillCircle(540, 70, 26); g.fillStyle(0x07060e, 1); g.fillRect(530, 62, 5, 5); g.fillRect(545, 62, 5, 5); g.fillRect(532, 78, 16, 3); g.fillRect(528, 75, 4, 3); g.fillRect(548, 75, 4, 3);   // the sun, smiling
      for (let i = 0; i < 5; i++) { const x = (i * 150 + t * 0.3) % 760 - 60, y = 40 + (i % 3) * 30; g.fillStyle(0xffffff, 1); g.fillRect(x, y, 56, 12); g.fillRect(x + 10, y - 8, 30, 10); g.fillStyle(0x07060e, 1); g.fillRect(x + 18, y - 2, 2, 3); g.fillRect(x + 30, y - 2, 2, 3); }
      for (let i = 0; i < 6; i++) { g.fillStyle(i % 2 ? 0x3aa84a : 0x4ac85a, 1); g.fillEllipse(i * 130, G + 10, 220, 150); }
      for (const x of [120, 152, 184, 420]) { g.fillStyle(0x07060e, 1); g.fillRect(x - 1, 159, 26, 26); g.fillStyle(x === 152 ? 0xf8b030 : 0xc86a2a, 1); g.fillRect(x, 160, 24, 24); if (x === 152) { g.fillStyle(0xffffff, 1); g.fillRect(x + 9, 164, 6, 3); g.fillRect(x + 13, 166, 3, 5); g.fillRect(x + 10, 171, 4, 3); g.fillRect(x + 10, 177, 4, 3); } }
      g.fillStyle(0x07060e, 1); g.fillRect(498, 214, 52, G - 214); g.fillStyle(0x3ac84a, 1); g.fillRect(504, 226, 40, G - 226); g.fillRect(500, 216, 48, 14); g.fillStyle(0x9af09a, 1); g.fillRect(508, 218, 6, G - 218);
      for (let i = 0; i < 6; i++) { const w = Math.abs(Math.cos(t * 0.12 + i)) * 7 + 2; g.fillStyle(0xffd23f, 1); g.fillEllipse(230 + i * 30, 120 + Math.sin(t * 0.08 + i) * 4, w, 14); }
      g.fillStyle(0xc86a2a, 1); g.fillRect(0, G, VIEW_W, 70); for (let x = 0; x < VIEW_W; x += 32) { g.fillStyle(0x8a4a1a, 1); g.fillRect(x, G, 1, 70); g.fillRect(x, G + 16, 32, 1); } g.fillStyle(0x4ac85a, 1); g.fillRect(0, G - 4, VIEW_W, 6);
    } else if (kind === 'yellow') {                                     // NO MAN'S LAND: wallpaper, strip lights, doorways into more of it, something in one
      for (let x = 0; x < VIEW_W; x += 14) { g.fillStyle(0xa89848, 0.5); g.fillRect(x, 0, 2, G); }
      for (let x = 20; x < VIEW_W; x += 120) { const on = (Math.sin(t * 0.7 + x) > -0.85); g.fillStyle(on ? 0xfff8d8 : 0x8a7a40, 1); g.fillRect(x, 6, 70, 8); if (on) { g.fillStyle(0xfff8d8, 0.12); g.fillTriangle(x - 20, 14, x + 90, 14, x + 35, 120); } }
      for (const [x, w] of [[60, 70], [270, 90], [500, 70]]) { g.fillStyle(0x3a3014, 1); g.fillRect(x - 4, 110, w + 8, G - 110); g.fillStyle(0x07060e, 1); g.fillRect(x, 114, w, G - 114); }
      const peek = Math.sin(t * 0.02) > 0.3; if (peek) { g.fillStyle(0xffffff, 0.9); g.fillCircle(305, 170, 3); g.fillCircle(325, 170, 3); g.fillStyle(0xffffff, 0.8); g.fillRect(296, 186, 38, 3); for (let q = 0; q < 8; q++) g.fillRect(297 + q * 5, 183, 2, 3); }
      g.fillStyle(0x8a7a30, 1); g.fillRect(0, G, VIEW_W, 70); for (let i = 0; i < 40; i++) { g.fillStyle(0x6a5a20, 0.6); g.fillRect((i * 67) % VIEW_W, G + 6 + (i * 13) % 60, 10, 2); }
      if (t % 97 < 4) { g.fillStyle(0xff2a6a, 0.25); g.fillRect(0, (t * 7) % 300, VIEW_W, 10); g.fillStyle(0x2affe8, 0.25); g.fillRect(6, (t * 7) % 300 + 3, VIEW_W, 10); }   // the picture tears
    } else if (kind === 'mictlan') {                                     // THE ROAD OF MARIGOLDS: a marigold sunset, a temple, papel picado, candles, a petal road
      g.fillStyle(0xffc040, 0.9); g.fillCircle(470, 250, 50); g.fillStyle(0xffa020, 0.12); g.fillCircle(470, 250, 110);
      g.fillStyle(D, 1); for (let st = 0; st < 6; st++) g.fillRect(70 + st * 14, G - (st + 1) * 22, 180 - st * 28, 22); g.fillStyle(A, 0.8); g.fillRect(150, G - 146, 20, 10);
      g.fillTriangle(500, G, 590, G - 150, 680, G); g.fillStyle(0xff5a1a, 0.8); g.fillRect(580, G - 150, 20, 5);
      const C = [0xff4a8a, 0xffd040, 0x3ad8c8, 0xff7a1a, 0xb05aff];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) { const x = i * 42 - 6, y = 26 + r * 40 + Math.sin(i / 15 * Math.PI) * 18, sw = Math.sin(t * 0.05 + i) * 2; g.fillStyle(0x2a1a10, 1); g.fillRect(x, y, 42, 1); g.fillStyle(C[(i + r) % 5], 0.9); g.fillRect(x + 8 + sw, y + 1, 26, 18); g.fillStyle(0x07060e, 0.5); g.fillRect(x + 13 + sw, y + 6, 5, 5); g.fillRect(x + 24 + sw, y + 6, 5, 5); }
      g.fillStyle(D, 1); g.fillRect(0, G, VIEW_W, 70);
      for (let i = 0; i < 60; i++) { g.fillStyle(i % 2 ? 0xff9a1a : 0xffc040, 0.9); g.fillCircle((i * 23) % VIEW_W + Math.sin(i) * 4, G + 6 + (i * 7) % 40, 3); }
      for (let i = 0; i < 10; i++) { const x = 30 + i * 64; g.fillStyle(0xf0e8d8, 1); g.fillRect(x, G - 14, 6, 14); const fl = Math.sin(t * 0.3 + i) * 1.5; g.fillStyle(0xffd060, 1); g.fillTriangle(x, G - 14, x + 3 + fl, G - 24, x + 6, G - 14); g.fillStyle(0xffd060, 0.12); g.fillCircle(x + 3, G - 18, 14); }
      for (let i = 0; i < 26; i++) { const x = (i * 47 + t * (0.4 + rnd(i) * 0.5)) % VIEW_W, y = (i * 31 + t * (0.5 + rnd(i + 3) * 0.4)) % G; g.fillStyle(0xffa020, 0.85); g.fillEllipse(x, y, 4 + Math.sin(t * 0.1 + i) * 2, 3); }
    } else if (kind === 'sector') {                                      // SECTOR ZERO: a dead machine - racks, cables, falling code, his giant red face on a screen
      for (let i = 0; i < 40; i++) { const x = (i * 17) % VIEW_W, y = ((i * 53) + t * (1 + rnd(i) * 2)) % 320; for (let q = 0; q < 6; q++) { g.fillStyle(A, (q ? 0.35 - q * 0.05 : 0.9)); g.fillRect(x, y - q * 7, 2, 4); } }
      g.fillStyle(0x0c0e0c, 1); g.fillRect(200, 40, 240, 170); g.fillStyle(0x200404, 1); g.fillRect(212, 52, 216, 140);
      const blink = (t % 120) < 6; g.fillStyle(0xff2a2a, 0.9); if (!blink) { g.fillRect(262, 92, 30, 10); g.fillRect(348, 92, 30, 10); } for (let q = 0; q < 11; q++) g.fillRect(262 + q * 11, 150 + (q % 2) * 6, 8, 7);
      for (let y = 52; y < 192; y += 3) { g.fillStyle(0x000000, 0.3); g.fillRect(212, y, 216, 1); }
      for (const x of [30, 110, 500, 580]) { g.fillStyle(D, 1); g.fillRect(x, 80, 50, G - 80); for (let y = 90; y < G - 10; y += 12) { g.fillStyle(rnd(x + y) > 0.5 ? A : 0xff2a2a, 0.6 + 0.4 * Math.sin(t * 0.2 + x + y)); g.fillRect(x + 6, y, 4, 2); g.fillStyle(0x1a1e1a, 1); g.fillRect(x + 14, y, 30, 6); } }
      g.lineStyle(3, 0x050605, 1); for (let c = 0; c < 4; c++) { g.beginPath(); g.moveTo(0, 240 + c * 12); for (let k = 1; k <= 8; k++) g.lineTo(k * 80, 240 + c * 12 + Math.sin(k + c) * 10); g.strokePath(); } g.lineStyle(0);
      g.fillStyle(D, 1); g.fillRect(0, G, VIEW_W, 70); g.lineStyle(1, A, 0.3); for (let x = 0; x < VIEW_W; x += 40) g.lineBetween(x, G, x + 10, G + 60); g.lineStyle(0);
      if (t % 83 < 4) { g.fillStyle(0xff2a2a, 0.3); g.fillRect(0, (t * 7) % 300, VIEW_W, 8); }
    } else if (kind === 'shrine') {                                     // THE NIGHT PARADE: a torii gate, a pagoda, lanterns, falling petals
      g.fillStyle(D, 1); for (let i = 0; i < 3; i++) { const x = 70 + i * 34, w = 110 - i * 24; g.fillRect(x - w / 2 + 40, 140 + i * 34 - 26, w, 8); g.fillRect(x + 30, 140 + i * 34 - 18, 20, 34); }
      g.fillRect(96, 228, 28, G - 228); g.fillTriangle(110, 70, 100, 114, 120, 114);
      g.fillStyle(0xa8141e, 1); g.fillRect(330, 150, 12, G - 150); g.fillRect(470, 150, 12, G - 150); g.fillRect(300, 136, 212, 14); g.fillRect(316, 168, 180, 8); g.fillStyle(D, 1); g.fillRect(296, 130, 220, 6);
      for (let i = 0; i < 12; i++) { const x = 20 + i * 54, y = 200 + Math.sin(i * 0.9) * 10, sw = Math.sin(t * 0.04 + i) * 2; g.fillStyle(D, 1); g.fillRect(x + sw, y - 14, 1, 14); g.fillStyle(i % 3 ? 0xff6a3a : 0xffd060, 0.95); g.fillRoundedRect(x - 5 + sw, y, 11, 15, 4); g.fillStyle(0xffd060, 0.15); g.fillCircle(x + sw, y + 7, 14); }
      for (let i = 0; i < 30; i++) { const x = (i * 47 + t * (0.5 + rnd(i) * 0.6)) % VIEW_W, y = (i * 29 + t * (0.6 + rnd(i + 3) * 0.5)) % G; g.fillStyle(0xffb0c8, 0.8); g.fillEllipse(x, y, 4 + Math.sin(t * 0.1 + i) * 2, 3); }
      g.fillStyle(D, 1); g.fillRect(0, G, VIEW_W, 70); g.fillStyle(0x3a0a12, 1); g.fillRect(0, G, VIEW_W, 3);
    } else if (kind === 'dome' || kind === 'hills' || kind === 'canvas') {
      if (kind === 'canvas') { g.fillStyle(0xf0ece0, 1); g.fillRect(60, 40, 520, 240); for (let i = 0; i < 9; i++) { g.fillStyle([0xff4a4a, 0x4a8aff, 0xffd04a, 0x4ad88a][i % 4], 0.85); g.fillCircle(100 + rnd(i) * 440, 70 + rnd(i + 2) * 180, 10 + rnd(i + 5) * 24); } }
      if (kind === 'hills') for (let i = 0; i < 4; i++) { g.fillStyle([0x3a8a4a, 0x4a9a5a, 0x5aaa6a, 0x6aba7a][i], 1); g.fillEllipse(80 + i * 170, G + 20, 340, 160 - i * 10); }
      if (kind === 'dome') { g.fillStyle(D, 1); g.fillCircle(320, G - 40, 110); g.fillRect(210, G - 40, 220, 40); g.fillStyle(A, 0.7); g.fillRect(316, G - 150, 8, 100); g.fillStyle(D, 1); g.fillRect(300, G - 190, 90, 18); for (let i = 0; i < 5; i++) { g.fillStyle(0xffffff, 0.5 + 0.5 * Math.sin(t * 0.05 + i)); g.fillCircle(80 + i * 120, 40 + (i % 2) * 30, 2); } }
      g.fillStyle(D, 1); g.fillRect(0, G, VIEW_W, 70);
    }
  }
  /** The night sky (`lit` = how many stars are left). */
  sky(g, t, lit) {
    [0x05040e, 0x08061c, 0x0c0a28, 0x100c32, 0x140f3c].forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, i * 72, VIEW_W, 73); });
    for (let i = 0; i < 160; i++) { if (rnd(i + 50) > lit) continue; const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.03 + i)); g.fillStyle(rnd(i) > 0.85 ? 0xd8b4ff : 0xffffff, tw * (0.3 + rnd(i + 2) * 0.7)); g.fillRect(rnd(i + 7) * VIEW_W, rnd(i + 11) * 260, 1 + (rnd(i) > 0.95 ? 1 : 0), 1 + (rnd(i) > 0.95 ? 1 : 0)); }
  }
  /** The purple star, big over the Sanctum, rays turning. */
  star(g, t) {
    const x = 320, y = 70, p = 1 + Math.sin(t * 0.06) * 0.08;
    for (let r = 4; r > 0; r--) { g.fillStyle(0x9a5af0, 0.07 * r); g.fillCircle(x, y, (20 + r * 14) * p); }
    g.fillStyle(0xe8d8ff, 1); g.fillPoints(Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + k * Math.PI / 5 + t * 0.004, rr = (k % 2 ? 9 : 24) * p; return { x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr }; }), true);
    g.fillStyle(0xffffff, 1); g.fillCircle(x, y, 6);
  }
  /** The Sanctum's rose window behind the platform (empty and broken once the night fell). */
  window(g, t, ruined) {
    const x = 320, y = 150, R = 62; g.fillStyle(0x0a0818, 1); g.fillCircle(x, y, R + 6);
    const C = [0xff5a7a, 0x5ab8ff, 0xffd060, 0x9a5af0];
    for (let q = 0; q < 16; q++) {
      if (ruined && rnd(q + 3) > 0.25) continue;
      const a0 = q * Math.PI / 8, a1 = a0 + Math.PI / 8, c = C[q % 4];
      g.fillStyle(c, ruined ? 0.35 : 0.55 + 0.2 * Math.sin(t * 0.05 + q));
      g.fillPoints([{ x, y }, { x: x + Math.cos(a0) * R, y: y + Math.sin(a0) * R }, { x: x + Math.cos(a1) * R, y: y + Math.sin(a1) * R }], true);
    }
    g.lineStyle(3, 0xd8d0e8, ruined ? 0.4 : 0.8); g.strokeCircle(x, y, R); g.strokeCircle(x, y, R * 0.4);
    for (let q = 0; q < 8; q++) if (!ruined || q % 3) g.lineBetween(x + Math.cos(q * 0.785) * R * 0.4, y + Math.sin(q * 0.785) * R * 0.4, x + Math.cos(q * 0.785) * R, y + Math.sin(q * 0.785) * R);
    g.lineStyle(0);
  }
  /** The Sanctum's floating platform, its columns (broken if ruined) and the rock under it. */
  island(g, ruined, rock) {
    g.fillStyle(rock, 1); g.fillTriangle(40, 272, 600, 272, 320, 360); g.fillStyle(0x07060e, 0.5); g.fillTriangle(320, 272, 600, 272, 320, 360);
    g.fillStyle(0xb8b0d0, 1); g.fillRect(30, 268, 580, 8); g.fillStyle(0x6a6488, 1); g.fillRect(30, 274, 580, 3);
    for (let i = 0; i < 7; i++) {
      const x = 52 + i * 89, h = ruined ? 30 + rnd(i) * 70 : 140;
      g.fillStyle(0xd8d0e8, 1); g.fillRect(x - 7, 268 - h, 14, h); g.fillStyle(0x8a84a8, 1); g.fillRect(x + 3, 268 - h, 4, h);
      if (!ruined) { g.fillStyle(0xe8e0f8, 1); g.fillRect(x - 10, 268 - h - 6, 20, 6); }
      else { g.fillStyle(0xd8d0e8, 1); g.fillTriangle(x - 7, 268 - h, x + 7, 268 - h, x + (rnd(i + 4) > 0.5 ? 7 : -7), 268 - h - 8); }
    }
  }
  /** VESPERION filling the sky: a crowned head of dark, a ring of eyes, and his mouth opening (`open` 0..1). */
  eater(g, t, open) {
    const x = 320, y = 70, bob = Math.sin(t * 0.02) * 4;
    g.fillStyle(0x2a1440, 1); g.fillEllipse(x, y + bob, 560, 380); g.fillStyle(0x07040e, 1); g.fillEllipse(x, y + bob, 540, 362);
    for (let k = 0; k < 9; k++) { const cx = x - 200 + k * 50, h = 40 + (k % 2) * 30 + (k === 4 ? 40 : 0); g.fillStyle(0x3a2a14, 1); g.fillTriangle(cx - 16, y - 150 + bob, cx + 16, y - 150 + bob, cx, y - 150 - h + bob); g.fillStyle(0xb48aff, 0.8); g.fillCircle(cx, y - 150 - h * 0.45 + bob, 3); }   // the gem crown
    for (let k = 0; k < 7; k++) { const a = Math.PI * (0.15 + k * 0.7 / 6), ex = x - Math.cos(a) * 190, ey = y - 40 + Math.sin(a) * 40 - 30 + bob, bl = (t + k * 40) % 220 < 8 ? 0.2 : 1; g.fillStyle(0xff4a6a, 0.25); g.fillEllipse(ex, ey, 26, 14 * bl); g.fillStyle(0xffd0e0, 1); g.fillEllipse(ex, ey, 12, 7 * bl); g.fillStyle(0x07040e, 1); g.fillRect(ex - 1, ey - 3 * bl, 2, 6 * bl); }
    const mw = 280, mh = 20 + 170 * open, my = y + 90 + bob;
    g.fillStyle(0x000000, 1); g.fillEllipse(x, my, mw, mh);
    g.fillStyle(0xe8e0f0, 1); for (let k = 0; k < 14; k++) { const tx = x - mw / 2 + 14 + k * 19; g.fillTriangle(tx - 8, my - mh / 2 + 4, tx + 8, my - mh / 2 + 4, tx, my - mh / 2 + 4 + 14 * Math.min(1, open * 3)); g.fillTriangle(tx - 8, my + mh / 2 - 4, tx + 8, my + mh / 2 - 4, tx, my + mh / 2 - 4 - 12 * Math.min(1, open * 3)); }
    for (let k = 0; k < 30; k++) { const a = k * 2.4 + t * 0.04, r = ((k * 37 + t * 2) % 140) / 140; g.fillStyle(0xd8b4ff, (1 - r) * 0.8); g.fillRect(x + Math.cos(a) * (1 - r) * mw * 0.45, my + Math.sin(a) * (1 - r) * mh * 0.45, 2, 2); }   // stars sucked in
  }

  // ------------------------------------------------------------------ fighters and effects
  /** Each fighter in the shot: idling, walking, hollow, freed, taken by the PULL. */
  drawActors() {
    const t = this.t, u = this.under;
    for (const a of this.actors) {
      const { A, d, spr } = a, len = (this.shot.lines ? 400 : this.shot.len || 120);
      let x = A.x, y = A.y, sc = (d.menuScale || 2.4) * (A.s || 0.5), alpha = 1;
      if (A.to) { const k = Math.min(1, t / len); x += (A.to[0] - A.x) * k; y += (A.to[1] - A.y) * k; }
      if (A.rise != null && t > A.rise) { const k = t - A.rise; y -= k * k * 0.06; sc *= Math.max(0.2, 1 - k / 120); alpha = Math.max(0, 1 - k / 90); if (k % 3 === 0) this.parts.push({ x, y: y - 10, vx: 0, vy: -3, life: 16, c: 0xb48aff }); }
      if (A.fade === 'in') alpha *= Math.min(1, t / 40);
      if (A.glow) { u.fillStyle(0x9a5af0, 0.18 + 0.06 * Math.sin(t * 0.1)); u.fillCircle(x, y - sc * 14, sc * 20); u.fillStyle(0xd8b4ff, 0.12); u.fillCircle(x, y - sc * 14, sc * 12); }
      showFighter(spr, d, Math.floor(t / 6) + x, A.skin || 0);
      spr.setPosition(x, y).setScale(sc).setAlpha(alpha).setFlipX(A.flip ? !d.facesLeft : !!d.facesLeft);
      const hollow = A.hollow && !(A.unhollow != null && t >= A.unhollow);
      if (hollow) spr.setTint(HOLLOW); else spr.clearTint();
      if (A.unhollow != null && t >= A.unhollow && t < A.unhollow + 30) { const k = (t - A.unhollow) / 30; u.lineStyle(4 * (1 - k), 0xffffff, 1 - k); u.strokeCircle(x, y - sc * 14, 20 + k * 120); u.lineStyle(0); }
      if (hollow && t % 4 === 0) this.parts.push({ x: x + (Math.random() - 0.5) * sc * 16, y: y - Math.random() * sc * 30, vx: 0, vy: -0.6, life: 30, c: 0x2a1a4a });
    }
  }

  /** The shot's effects and the particles. */
  drawFx() {
    const g = this.fx, t = this.t, F = this.shot.fx || []; g.clear();
    if (F.includes('stars') && t % 40 === 0) this.parts.push({ x: Math.random() * VIEW_W, y: 30 + Math.random() * 80, vx: -5, vy: 2.5, life: 26, c: 0xffffff, streak: true });
    if (F.includes('shards') && t % 5 === 0) this.parts.push({ x: Math.random() * VIEW_W, y: -10, vx: (Math.random() - 0.5) * 0.6, vy: 1 + Math.random() * 1.5, life: 260, c: [0xb48aff, 0xd8b4ff, 0xffe08a][t % 3], shard: true });
    if (F.includes('pull') && t > 20) for (let k = 0; k < 3; k++) this.parts.push({ x: Math.random() * VIEW_W, y: VIEW_H, vx: (320 - Math.random() * VIEW_W) * 0.004, vy: -5 - Math.random() * 4, life: 70, c: 0x9a5af0 });
    if (F.includes('echo') && t % 6 === 0) this.parts.push({ x: Math.random() * VIEW_W, y: VIEW_H - 80 + Math.random() * 40, vx: 0.3, vy: -0.4, life: 120, c: 0x2a1a4a, wisp: true });
    if (F.includes('embers') && t % 3 === 0) this.parts.push({ x: Math.random() * VIEW_W, y: VIEW_H - 60, vx: (Math.random() - 0.5) * 0.8, vy: -1 - Math.random(), life: 140, c: [0xff6a1a, 0xffb03a][t % 2] });
    for (const p of this.parts) {
      p.x += p.vx; p.y += p.vy; p.life--;
      if (p.streak) { g.lineStyle(2, p.c, p.life / 26); g.lineBetween(p.x, p.y, p.x + 30, p.y - 15); g.lineStyle(0); }
      else if (p.shard) { g.fillStyle(p.c, 0.8); g.fillTriangle(p.x, p.y - 4, p.x + 3, p.y + 2, p.x - 2, p.y + 3); }
      else if (p.wisp) { g.fillStyle(p.c, Math.min(1, p.life / 60) * 0.6); g.fillCircle(p.x + Math.sin(p.life * 0.1) * 6, p.y, 6); }
      else { g.fillStyle(p.c, Math.min(1, p.life / 20)); g.fillRect(p.x, p.y, 2, 3); }
    }
    this.parts = this.parts.filter((p) => p.life > 0);
  }

  /** The letterbox, the fade in, the flash, the title card and the line's arrow. */
  drawTop() {
    const g = this.top, t = this.t, S = this.shot; g.clear();
    if (this.flashT > 0) { g.fillStyle(0xffffff, this.flashT / 30); g.fillRect(0, 0, VIEW_W, VIEW_H); this.flashT--; }
    if (t < FADE) { g.fillStyle(0x000000, 1 - t / FADE); g.fillRect(0, 0, VIEW_W, VIEW_H); }
    g.fillStyle(0x000000, 1); g.fillRect(0, 0, VIEW_W, BARS.top); g.fillRect(0, VIEW_H - BARS.bottom, VIEW_W, BARS.bottom);
    g.fillStyle(0x9a5af0, 0.6); g.fillRect(0, VIEW_H - BARS.bottom, VIEW_W, 1);
    if (S.title) {
      const len = S.len || 200, a = Math.min(1, t / 30, (len - t) / 30);
      this.big.setText(S.title[0]).setAlpha(a).setScale(1 + Math.max(0, 30 - t) * 0.01); this.small.setText(S.title[1]).setAlpha(a);
    } else { this.big.setText(''); this.small.setText(''); }
    const L = (S.lines || [])[this.li];
    if (L && this.chars >= L[1].length && (t >> 4) % 2) { g.fillStyle(0xffffff, 1); g.fillTriangle(VIEW_W - 44, VIEW_H - 20, VIEW_W - 34, VIEW_H - 20, VIEW_W - 39, VIEW_H - 14); }
  }
}
