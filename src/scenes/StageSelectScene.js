// Stage select: a big preview of the highlighted stage on the left (name, blurb, hazards, the match's TRACK), and on
// the right the stages as BIG tiles in a 3-wide grid that scrolls, sorted into tabs (`CATS`): ALL / BATTLE / SPECIAL
// (bought in the shop or found through a secret) / BOSS ARENAS. RANDOM is always the first tile.
// Move with WASD / arrows / stick (up from the top row reaches the tabs; left / right there switches tab), 1-4 or Tab /
// pad X / Y switch tabs too, the mouse wheel scrolls, confirm with J / Enter / A, back with K / Esc / B.
// Under the preview: the TRACK for the match (Q / E or a pad's LB / RB, or click the arrows) - AUTO, any stage's music,
// the shop tracks you own, or RANDOM (stages.js trackList). Changing it plays a preview. The tab and the stage are
// remembered for the session (`settings.stage`, `StageSelectScene.cat`).
import { playMusic } from '../audio/music.js';
import { VIEW_W, FONT } from '../config.js';
import { settings, MODE_NAMES } from '../settings.js';
import { STAGES, trackList, stageLocked } from '../stage/stages.js';
import { SHOP } from '../data/shop.js';
import { owns } from '../progress.js';
import { MenuInput } from './menuInput.js';
import { sfx } from '../audio/sfx.js';
import { makeButton } from '../ui/button.js';
import { addFullscreenButton } from '../ui/fullscreen.js';
import { announce } from '../audio/announcer.js';
import { ArcadeBg, titleBanner, hintBar, slant, ARC, shade, hex } from '../ui/arcade.js';

const ACC = ARC.sections.stage;
// the big preview, and under it the name plate / blurb / hazards / track
const PREV = { x: 14, y: 40, w: 296, h: 166 };
const TRACK_Y = 330;                                  // the TRACK row, under the stage's description
const ARROWS = [PREV.x + 40, PREV.x + 268];           // the < and > of the TRACK row
// the grid: where, columns, tile size, gap, how many rows show (the rest scroll)
const GRID = { x: 328, y: 58, cols: 3, w: 96, h: 60, gap: 6, rows: 4 };
// the tabs over the grid: name and which stages each holds
const CATS = [
  { name: 'ALL', has: () => true },
  { name: 'BATTLE', has: (s) => !s.bossArena && !s.shop && !s.secret },
  { name: 'SPECIAL', has: (s) => !s.bossArena && (s.shop || s.secret) },
  { name: 'BOSS', has: (s) => s.bossArena },
];
const TAB = { x: 328, y: 36, w: 74, h: 15 };

export class StageSelectScene extends Phaser.Scene {
  constructor() { super('StageSelect'); }

  create() {
    this.menu = new MenuInput(this);
    this.t = 0; this.focus = 'grid';
    playMusic(this, 'bgm_title');
    const cur = STAGES.find((s) => s.id === settings.stage);
    this.cat = StageSelectScene.cat ?? 0;
    if (cur && !CATS[this.cat].has(cur)) this.cat = 0;

    this.bgFx = new ArcadeBg(this, ACC, { second: ARC.gold });
    const g = this.add.graphics();
    titleBanner(this, 'STAGE SELECT', ACC, { x: 6, y: 2, size: 9 });
    const mode = this.add.text(VIEW_W - 12, 9, MODE_NAMES[settings.mode], { fontFamily: FONT, fontSize: '7px', color: '#ffffff', stroke: '#07060e', strokeThickness: 3 }).setOrigin(1, 0);
    slant(g, mode.x - mode.width - 14, 4, mode.width + 22, 17, ACC, 1, 6);
    g.fillStyle(0x000000, 0.6); g.fillRect(PREV.x + 5, PREV.y + 5, PREV.w, PREV.h);            // the preview's shadow
    slant(g, PREV.x - 6, PREV.y + PREV.h + 4, PREV.w + 8, 24, 0x000000, 0.5, 10);              // the name plate
    slant(g, PREV.x - 10, PREV.y + PREV.h + 1, PREV.w + 8, 24, ACC, 1, 10);
    slant(g, PREV.x - 6, PREV.y + PREV.h + 4, PREV.w, 18, shade(ACC, 0.25), 1, 8);
    g.fillStyle(0x000000, 0.45); g.fillRect(GRID.x - 6, GRID.y - 4, GRID.cols * (GRID.w + GRID.gap) + 8, GRID.rows * (GRID.h + GRID.gap) + 4);   // the grid's well

    this.tabG = this.add.graphics(); this.tabT = CATS.map((c, i) => this.add.text(TAB.x + i * (TAB.w + 2) + TAB.w / 2, TAB.y + 7, '', { fontFamily: FONT, fontSize: '6px', color: '#ffffff', stroke: '#07060e', strokeThickness: 2 }).setOrigin(0.5));
    this.tileG = this.add.graphics(); this.tileT = [];
    for (let i = 0; i < GRID.cols * GRID.rows; i++) this.tileT.push(this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '6px', color: '#ffffff', stroke: '#07060e', strokeThickness: 2 }).setOrigin(0.5));
    this.selG = this.add.graphics();
    this.prevG = this.add.graphics();
    this.name = this.add.text(PREV.x + 8, PREV.y + PREV.h + 6, '', { fontFamily: FONT, fontSize: '12px', color: '#ffffff', stroke: '#07060e', strokeThickness: 5 });
    this.tag = this.add.text(PREV.x + PREV.w - 8, PREV.y + PREV.h + 9, '', { fontFamily: FONT, fontSize: '5px', color: '#07060e' }).setOrigin(1, 0);
    this.blurb = this.add.text(PREV.x, PREV.y + PREV.h + 32, '', { fontFamily: FONT, fontSize: '7px', color: '#e8e4f4', lineSpacing: 6, wordWrap: { width: PREV.w } });
    this.hazard = this.add.text(PREV.x + 14, PREV.y + PREV.h + 66, '', { fontFamily: FONT, fontSize: '6px', color: '#ffd23f', lineSpacing: 5, wordWrap: { width: PREV.w - 16 } });
    this.hazMark = this.add.graphics(); slant(this.hazMark, PREV.x, PREV.y + PREV.h + 62, 8, 24, ARC.gold, 1, 4);   // a caution mark beside the hazards
    this.scrollG = this.add.graphics();
    hintBar(this, 'CLICK PICK   ARROWS MOVE   1-4 / TAB TABS   J / ENTER / A CHOOSE   Q / E TRACK   K / ESC / B  BACK', ACC);
    // the match's track
    this.tracks = trackList(SHOP.find((t) => t.name === 'MUSIC').items.filter((it) => owns(it.id)));
    this.ti = Math.max(0, this.tracks.findIndex((x) => x.id === settings.track));
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys2 = this.input.keyboard.addKeys({ q: K.Q, e: K.E, tab: K.TAB, one: K.ONE, two: K.TWO, three: K.THREE, four: K.FOUR }, true);
    this.trackG = this.add.graphics();
    this.add.text(PREV.x, TRACK_Y, 'TRACK', { fontFamily: FONT, fontSize: '6px', color: '#ffb07a', stroke: '#07060e', strokeThickness: 3 }).setOrigin(0, 0.5);
    this.trackT = this.add.text((ARROWS[0] + ARROWS[1]) / 2, TRACK_Y, '', { fontFamily: FONT, fontSize: '7px', color: '#ffffff' }).setOrigin(0.5);
    this.setCat(this.cat, cur && cur.id);

    // mouse: hover a tile to preview it, click a tile (or the big preview) to choose it; click a tab; wheel scrolls
    this.input.mouse.disableContextMenu();
    addFullscreenButton(this, 532, 3);
    this.backBtn = makeButton(this, 198, 3, '< BACK', () => { sfx('menu', 0.6); this.scene.start('Setup'); });
    this.clicked = false;
    this.input.on('pointermove', (p) => {
      const i = this.tileAt(p.x, p.y);
      if (i >= 0 && i !== this.sel) { this.sel = i; this.focus = 'grid'; sfx('menu', 0.3); }
    });
    this.input.on('pointerdown', (p) => {
      if (!p.leftButtonDown()) return;
      if (Math.abs(p.y - TRACK_Y) < 9) { for (const [k, ax] of ARROWS.entries()) if (Math.abs(p.x - ax) < 10) { this.stepTrack(k ? 1 : -1); return; } }
      if (p.y >= TAB.y && p.y < TAB.y + TAB.h) { const c = Math.floor((p.x - TAB.x) / (TAB.w + 2)); if (c >= 0 && c < CATS.length) { this.setCat(c); sfx('menu', 0.5, 1.1); return; } }
      const i = this.tileAt(p.x, p.y);
      const inPreview = p.x >= PREV.x && p.x < PREV.x + PREV.w && p.y >= PREV.y && p.y < PREV.y + PREV.h;
      if (i >= 0) { this.sel = i; this.clicked = true; } else if (inPreview) this.clicked = true;
    });
    this.input.on('wheel', (p, o, dx, dy) => { this.scroll(Math.sign(dy)); });
  }

  /** Which tile (index into this.list) is under the screen point, or -1. */
  tileAt(x, y) {
    const c = Math.floor((x - GRID.x) / (GRID.w + GRID.gap)), r = Math.floor((y - GRID.y) / (GRID.h + GRID.gap));
    if (c < 0 || c >= GRID.cols || r < 0 || r >= GRID.rows) return -1;
    if ((x - GRID.x) % (GRID.w + GRID.gap) > GRID.w || (y - GRID.y) % (GRID.h + GRID.gap) > GRID.h) return -1;
    const i = (this.row0 + r) * GRID.cols + c;
    return i < this.list.length ? i : -1;
  }

  /** Switch to tab `c`: the list becomes RANDOM + that tab's stages, the pick goes to `keep` if it's in it. */
  setCat(c, keep) {
    this.cat = StageSelectScene.cat = c;
    const was = keep || (this.list && this.list[this.sel] && this.list[this.sel].id);
    this.list = [{ id: 'random', name: 'RANDOM', available: true }, ...STAGES.filter(CATS[c].has)];
    this.sel = Math.max(0, this.list.findIndex((s) => s.id === was));
    this.row0 = 0; this.follow(); this.drawTabs(); this.drawTiles(); this.lastSel = -1;
  }

  /** Scroll the grid by `d` rows (the wheel). */
  scroll(d) {
    const rows = Math.ceil(this.list.length / GRID.cols), max = Math.max(0, rows - GRID.rows);
    const r = Math.max(0, Math.min(max, this.row0 + d)); if (r === this.row0) return;
    this.row0 = r; this.drawTiles();
    const row = Math.floor(this.sel / GRID.cols);
    if (row < r) this.sel = Math.min(this.list.length - 1, r * GRID.cols + this.sel % GRID.cols);
    if (row >= r + GRID.rows) this.sel = Math.min(this.list.length - 1, (r + GRID.rows - 1) * GRID.cols + this.sel % GRID.cols);
  }

  /** Scroll so the picked tile is on screen (redraws the tiles if it moved). */
  follow() {
    const row = Math.floor(this.sel / GRID.cols); let r = this.row0;
    if (row < r) r = row; if (row >= r + GRID.rows) r = row - GRID.rows + 1;
    if (r !== this.row0) { this.row0 = r; this.drawTiles(); }
  }

  /** The tab strip: each tab with its count, the picked one lit. */
  drawTabs() {
    const g = this.tabG; g.clear();
    CATS.forEach((c, i) => {
      const on = i === this.cat, x = TAB.x + i * (TAB.w + 2), n = STAGES.filter(c.has).length;
      slant(g, x + 2, TAB.y + 2, TAB.w, TAB.h, 0x000000, 0.5, 6);
      slant(g, x, TAB.y, TAB.w, TAB.h, on ? ACC : shade(ACC, 0.32), 1, 6);
      if (on && this.focus === 'tabs') { g.fillStyle(0xffffff, 1); g.fillRect(x + 6, TAB.y + TAB.h - 2, TAB.w - 12, 2); }
      this.tabT[i].setText(`${c.name} ${n}`).setColor(on ? '#ffffff' : '#b8b4cc');
    });
  }

  /** The visible tiles: thumbnail, name strip, padlock / ???, and the scrollbar. */
  drawTiles() {
    const g = this.tileG; g.clear();
    for (const tx of this.tileT) tx.setVisible(false);
    for (let k = 0; k < GRID.cols * GRID.rows; k++) {
      const i = this.row0 * GRID.cols + k; if (i >= this.list.length) break;
      const st = this.list[i], x = GRID.x + (k % GRID.cols) * (GRID.w + GRID.gap), y = GRID.y + Math.floor(k / GRID.cols) * (GRID.h + GRID.gap);
      const th = GRID.h - 13;
      g.fillStyle(0x000000, 0.6); g.fillRect(x + 3, y + 3, GRID.w, GRID.h);
      g.fillStyle(0x15122a, 1); g.fillRect(x, y, GRID.w, GRID.h);
      if (st.preview) st.preview(g, x + 2, y + 2, GRID.w - 4, th);
      else if (st.id === 'random') this.drawRandom(g, x + 2, y + 2, GRID.w - 4, th);
      else this.drawLocked(g, x + 2, y + 2, GRID.w - 4, th);
      if (stageLocked(st)) this.drawShopLock(g, x + 2, y + 2, GRID.w - 4, th);
      slant(g, x, y + GRID.h - 12, GRID.w, 12, 0x07060e, 1, 5); g.fillStyle(st.available ? (st.bossArena ? 0xff3b4e : ACC) : 0x2a2440, 1); g.fillRect(x, y + GRID.h - 13, GRID.w, 1);
      if (st.id === settings.stage) { g.fillStyle(ARC.gold, 1); g.fillTriangle(x + GRID.w - 10, y, x + GRID.w, y, x + GRID.w, y + 10); }   // (last played)
      const tx = this.tileT[k].setVisible(true).setPosition(x + GRID.w / 2, y + GRID.h - 6).setText(st.name).setColor(st.available && !stageLocked(st) ? '#ffffff' : '#6a6580');
      tx.setFontSize('6px'); if (tx.width > GRID.w - 6) tx.setFontSize('5px');
      while (tx.width > GRID.w - 6 && tx.text.length > 4) tx.setText(tx.text.slice(0, -3) + '..');   // (still too long: cut)
    }
    const rows = Math.ceil(this.list.length / GRID.cols), sg = this.scrollG; sg.clear();
    if (rows > GRID.rows) {                                                   // the scrollbar
      const X = GRID.x + GRID.cols * (GRID.w + GRID.gap) - 1, H = GRID.rows * (GRID.h + GRID.gap) - GRID.gap;
      sg.fillStyle(0x07060e, 0.8); sg.fillRect(X, GRID.y, 4, H);
      sg.fillStyle(ACC, 1); sg.fillRect(X, GRID.y + H * this.row0 / rows, 4, Math.max(8, H * GRID.rows / rows));
    }
  }

  // pick the next / previous track, and play it as a preview
  stepTrack(d) {
    this.ti = (this.ti + d + this.tracks.length) % this.tracks.length;
    const tr = this.tracks[this.ti]; settings.track = tr.id; sfx('menu', 0.5, 1.2);
    const st = this.list[this.sel];
    const key = tr.id === 'auto' ? (st.music || (st.musicList && st.musicList[0])) : tr.id === 'random' ? null : tr.music || tr.musicList[0];
    playMusic(this, key || 'bgm_title', 0.55);
  }
  drawLocked(g, x, y, w, h) {
    g.fillStyle(0x1e1a38, 1); g.fillRect(x, y, w, h);
    g.fillStyle(0x2a2450, 1); g.fillRect(x + w * 0.2, y + h * 0.62, w * 0.6, h * 0.12);
    g.fillStyle(0x4a4560, 1);
    const cx = x + w / 2, cy = y + h * 0.35;
    g.fillRect(cx - 4, cy - 8, 8, 2); g.fillRect(cx + 2, cy - 6, 2, 5); g.fillRect(cx - 1, cy - 1, 3, 3); g.fillRect(cx - 1, cy + 4, 3, 2);
  }
  drawShopLock(g, x, y, w, h) {
    g.fillStyle(0x0b0a14, 0.6); g.fillRect(x, y, w, h);
    const cx = x + w / 2, cy = y + h / 2;
    g.fillStyle(0xf3c358, 1); g.fillRect(cx - 6, cy - 2, 12, 9); g.lineStyle(2, 0xf3c358, 1); g.strokeRect(cx - 4, cy - 7, 8, 6);
    g.fillStyle(0x0b0a14, 1); g.fillRect(cx - 1, cy + 1, 2, 3);
  }
  drawRandom(g, x, y, w, h) {
    g.fillStyle(0x241d57, 1); g.fillRect(x, y, w, h);
    const cx = x + w / 2, cy = y + h / 2, s = Math.min(24, h * 0.6);
    g.fillStyle(0xf0f2f3, 1); g.fillRect(cx - s / 2, cy - s / 2, s, s);
    g.fillStyle(0x1a1020, 1);
    for (const [dx, dy] of [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]) g.fillRect(cx + dx * s / 4 - 2, cy + dy * s / 4 - 2, 4, 4);
  }

  update() {
    this.t++;
    const m = this.menu.poll(), n = this.list.length, C = GRID.cols, JD = Phaser.Input.Keyboard.JustDown, K = this.keys2;
    let moved = false;
    if (this.focus === 'tabs') {
      if (m.left || m.right) { this.setCat((this.cat + (m.left ? -1 : 1) + CATS.length) % CATS.length); sfx('menu', 0.5, 1.1); }
      if (m.down || m.ok) { this.focus = 'grid'; this.drawTabs(); sfx('menu', 0.5); }
    } else {
      if (m.left && this.sel % C > 0) { this.sel--; moved = true; }
      if (m.right && this.sel % C < C - 1 && this.sel + 1 < n) { this.sel++; moved = true; }
      if (m.up) { if (this.sel - C >= 0) { this.sel -= C; moved = true; } else { this.focus = 'tabs'; this.drawTabs(); sfx('menu', 0.5, 1.2); } }
      if (m.down) { if (this.sel + C < n) { this.sel += C; moved = true; } else if (Math.floor(this.sel / C) < Math.floor((n - 1) / C)) { this.sel = n - 1; moved = true; } }
    }
    if (moved) { sfx('menu', 0.5); this.follow(); }
    const tabTo = [K.one, K.two, K.three, K.four].findIndex((k) => JD(k));
    if (tabTo >= 0) { this.setCat(tabTo); sfx('menu', 0.5, 1.1); }
    if (JD(K.tab) || m.pads.some((p) => p.button === 'y')) { this.setCat((this.cat + 1) % CATS.length); sfx('menu', 0.5, 1.1); }
    if (m.pads.some((p) => p.button === 'x')) { this.setCat((this.cat + CATS.length - 1) % CATS.length); sfx('menu', 0.5, 1.1); }
    if (JD(K.q) || m.pads.some((p) => p.button === 'lb')) this.stepTrack(-1);
    if (JD(K.e) || m.pads.some((p) => p.button === 'rb')) this.stepTrack(1);
    this.drawTrack();
    const st = this.list[this.sel];
    const confirm = (this.focus === 'grid' && m.ok) || this.clicked || m.pads.some((p) => p.button === 'a' || p.button === 'start');
    const back = m.back || m.pads.some((p) => p.button === 'b');
    this.clicked = false;
    if (confirm) {
      if (stageLocked(st)) { sfx('curse', 0.4, 1.4); }
      else if (st.available) { settings.stage = st.id; sfx('select', 0.8); announce(this, st.id); this.scene.start('Select'); return; }
      else sfx('curse', 0.4, 1.4);
    }
    if (back) { sfx('menu', 0.6); this.scene.start('Setup'); return; }
    this.draw(st);
  }

  /** The TRACK row: its name between two arrows. */
  drawTrack() {
    const tr = this.tracks[this.ti], tg = this.trackG; tg.clear();
    this.trackT.setText(tr.id === 'auto' ? "AUTO (THE STAGE'S OWN)" : tr.name + (tr.shop ? '  (SHOP)' : '')).setColor(tr.shop ? '#f3c358' : '#ffffff');
    for (const fs of [7, 6, 5]) { this.trackT.setFontSize(fs + 'px'); if (this.trackT.width <= ARROWS[1] - ARROWS[0] - 24) break; }   // long names shrink to fit between the arrows
    slant(tg, ARROWS[0] - 10, TRACK_Y - 8, ARROWS[1] - ARROWS[0] + 20, 16, 0x1c1838, 1, 6); tg.fillStyle(ACC, 1); tg.fillRect(ARROWS[0] - 10, TRACK_Y + 7, ARROWS[1] - ARROWS[0] + 14, 1);
    tg.fillStyle(ARC.gold, 1);
    for (const [k, ax] of ARROWS.entries()) { const s = k ? 1 : -1; tg.fillTriangle(ax - 3 * s, TRACK_Y - 4, ax - 3 * s, TRACK_Y + 4, ax + 3 * s, TRACK_Y); }
    tg.fillStyle(0x78a0c6, 1); tg.fillRect(PREV.x + 30, TRACK_Y - 4, 2, 7); tg.fillRect(PREV.x + 30, TRACK_Y - 4, 4, 2); tg.fillCircle(PREV.x + 29, TRACK_Y + 3, 2);   // a little note
  }

  /** Every frame: the picked tile's pulsing frame (or the focused tab's), the glint over the preview, and - when the pick
   *  changed - the big preview, its name, kind tag, blurb and hazards. */
  draw(st) {
    const sg = this.selG; sg.clear(); this.bgFx.update(this.t);
    const k = this.sel - this.row0 * GRID.cols;
    if (k >= 0 && k < GRID.cols * GRID.rows) {
      const x = GRID.x + (k % GRID.cols) * (GRID.w + GRID.gap), y = GRID.y + Math.floor(k / GRID.cols) * (GRID.h + GRID.gap), W = GRID.w, H = GRID.h;
      const pulse = this.focus === 'tabs' ? 0x8a87a3 : this.t % 30 < 15 ? ARC.gold : 0xffffff, o = 2 + Math.round(Math.sin(this.t * 0.2) * 1.5);
      sg.lineStyle(3, pulse, 1); sg.strokeRect(x - 1, y - 1, W + 2, H + 2);
      sg.fillStyle(pulse, 1);
      for (const [cx, cy, dx, dy] of [[x - o, y - o, 1, 1], [x + W + o, y - o, -1, 1], [x - o, y + H + o, 1, -1], [x + W + o, y + H + o, -1, -1]]) { sg.fillRect(Math.min(cx, cx + dx * 10), cy - (dy < 0 ? 2 : 0), 10, 2); sg.fillRect(cx - (dx < 0 ? 2 : 0), Math.min(cy, cy + dy * 10), 2, 10); }
    }
    if (this.focus === 'tabs') { const x = TAB.x + this.cat * (TAB.w + 2); sg.lineStyle(2, this.t % 30 < 15 ? ARC.gold : 0xffffff, 1); sg.strokeRect(x - 2, TAB.y - 2, TAB.w + 4, TAB.h + 4); }
    const ff = this.t % 120; if (ff < 30) slant(sg, PREV.x + (ff / 30) * (PREV.w + 60) - 40, PREV.y, 26, PREV.h, 0xffffff, 0.1, 40);   // a glint sweeping the preview
    if (this.sel === this.lastSel && this.t % 10) return;   // preview only changes with the selection
    this.lastSel = this.sel;
    const g = this.prevG; g.clear();
    g.fillStyle(ACC, 1); g.fillRect(PREV.x - 3, PREV.y - 3, PREV.w + 6, PREV.h + 6); g.fillStyle(0x07060e, 1); g.fillRect(PREV.x - 1, PREV.y - 1, PREV.w + 2, PREV.h + 2);
    if (st.preview) { st.preview(g, PREV.x, PREV.y, PREV.w, PREV.h); if (stageLocked(st)) this.drawShopLock(g, PREV.x, PREV.y, PREV.w, PREV.h); }
    else if (st.id === 'random') this.drawRandom(g, PREV.x, PREV.y, PREV.w, PREV.h);
    else this.drawLocked(g, PREV.x, PREV.y, PREV.w, PREV.h);
    this.name.setText(st.id === 'random' ? 'RANDOM' : st.available ? st.name : '???  COMING SOON');
    for (const fs of [12, 10, 8]) { this.name.setFontSize(fs + 'px'); if (this.name.width < PREV.w - 70) break; }
    const kind = st.bossArena ? ['BOSS ARENA', 0xff3b4e] : st.shop ? ['SHOP', ARC.gold] : st.secret ? ['SECRET', 0xb45cff] : st.id === 'random' ? ['ANY', 0x8a87a3] : ['BATTLE', 0x5ad0ff];
    this.tag.setText(kind[0]).setBackgroundColor(hex(kind[1])).setPadding(3, 2, 3, 1);
    this.blurb.setText(st.blurb ? st.blurb.join(' ') : st.id === 'random' ? 'Picks one of the unlocked stages for you when the match starts.' : 'This stage is still being built.');
    const key = st.shop && SHOP.flatMap((t) => t.items).find((it) => it.id === st.shop);
    this.hazard.setText(stageLocked(st) && st.bossArena ? 'LOCKED: BEAT ITS BOSS ON HARD OR NIGHTMARE (TRINKETS > BOSS FIGHTS)' : stageLocked(st) && st.secret ? (st.id === 'willow-lane' ? 'LOCKED: THE SHOPKEEPER KNOWS THE HOUSE NUMBER.' : 'LOCKED: THE SHOPKEEPER KNOWS A NAME.') + ' (RING HIS BELL THREE TIMES)' : stageLocked(st) ? 'LOCKED: BUY THE ' + (key ? key.name : 'KEY') + ' IN THE SHOP (TRINKETS > SHOP > EXTRAS)' : st.hazard ? (settings.hazards ? st.hazard.replace(/\n/g, ' ') : 'STAGE HAZARDS ARE OFF') : '');
    const hy = this.blurb.y + this.blurb.height + 8; this.hazard.setY(hy); this.hazMark.setY(hy - (PREV.y + PREV.h + 66)).setVisible(!!this.hazard.text);   // (under the blurb, however long it is)
  }
}
