// STORY MODE: THE LONG NIGHT - the world map (main menu > STORY; data in src/data/story.js, the cutscenes in
// StoryCutScene.js / storyCuts.js, the battles' rules in storyRules.js).
//   MAP      - the seven regions, drawn in code: every node (a spirit battle, a fighter to rescue, a warden, the
//              Star-Eater) on paths; a node shows once a node linked to it is cleared, locked ones say what they
//              wait for. Arrows / WASD walk the paths (or click a node), J fights it, Q/E picks who you fight as
//              (the fighters you've freed), R their costume, T the SPIRITS, K back to the menu. The panel on the
//              right: the battle - its spirit, tier, POWER against yours, who it wears, the rules, the stage, its story.
//   SPIRITS  - the 50 spirits (freed ones in colour): J takes one as your SUPPORT (its power and its perk), K back.
// The first visit plays the opening; MatchScene comes back here with { story: { node, won } } and a win frees what
// the node held (a banner), plays its cutscene, and any region it opens plays that region's.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { playMusic } from '../audio/music.js';
import { MenuInput } from './menuInput.js';
import { sfx } from '../audio/sfx.js';
import { makeButton } from '../ui/button.js';
import { addFullscreenButton } from '../ui/fullscreen.js';
import { titleBanner, hintBar, panel, hex } from '../ui/arcade.js';
import { showFighter, fighterById } from '../fighters/roster.js';
import { skinsFor, skinUnlocked, skinInfo } from '../fighters/skins.js';
import { stageById } from '../stage/stages.js';
import { bossById } from '../data/bosses.js';
import { settings } from '../settings.js';
import { PERK_TEXT } from './storyRules.js';
import { REGIONS, MAP, TIERS, NODES, SPIRITS, RESCUES, nodeById, spiritById, nodeState, lockReason, storySave, storeStory, winNode,
  freedFighters, supportSpirit, setSupport, yourPower, seeCut, storyProgress, ruleLines, nodeMatch, skinIndex } from '../data/story.js';

const ACC = 0x9a5af0;                                            // the section colour: the purple star
// where the map's camera keeps you (screen px), and how fast it follows
const CAM = { x: 200, y: 196, ease: 0.12 };
// the battle panel on the right (screen px)
const PANEL = { x: 414, y: 44, w: 218, h: 284 };
// how long walking from node to node takes, the banner shows, a new node takes to appear (frames)
const TIME = { walk: 16, banner: 170, reveal: 50 };
// the SPIRITS page: grid of cards
const GRID = { x: 18, y: 66, cols: 10, w: 37, h: 46, gap: 3 };

/** A tiny repeatable random number (the map's decorations are the same every visit). */
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** The world map and the SPIRITS page (see the top of the file). */
export class StoryScene extends Phaser.Scene {
  constructor() { super('Story'); }

  /** Plays the opening (first visit), takes a fight's result, plays what it unlocked, then builds the map. */
  create(data = {}) {
    this.menu = null; this.fresh = null;
    const S = storySave();
    if (!S.started) { S.started = true; storeStory(); seeCut('opening'); this.scene.start('StoryCut', { cuts: ['opening'] }); return; }
    let banner = data.banner || null; const cuts = [];
    const before = new Set(NODES.filter((n) => nodeState(n.id) !== 'hidden').map((n) => n.id));
    const R = data.story;
    if (R && R.won) {
      const n = nodeById(R.node), res = winNode(R.node);
      if (n.kind === 'spirit') banner = { head: 'SPIRIT FREED!', name: res.spirit.name, sub: res.coins ? '+' + res.coins + ' COINS' : 'FREED AGAIN', color: TIERS[res.spirit.tier - 1].color };
      if (n.kind === 'fighter') { const d = fighterById(n.ref).def; banner = { head: d.name + ' JOINS YOU!', name: RESCUES[n.ref].line, sub: res.coins ? '+' + res.coins + ' COINS   ' + d.name + ' CAN FIGHT NOW (Q / E)' : '', color: 0xb48aff }; if (res.first && !seeCut('join:' + n.ref)) cuts.push('join:' + n.ref); }
      if (n.kind === 'boss') { const B = bossById(n.ref); banner = { head: 'WARDEN DEFEATED!', name: B.short, sub: res.coins ? '+' + res.coins + ' COINS' : '', color: 0xff4a4a }; }
      if (n.kind === 'final') banner = { head: 'THE NIGHT IS OVER', name: 'THE SKY IS YOURS AGAIN', sub: res.coins ? '+' + res.coins + ' COINS' : '', color: 0xffe08a };
      if (n.after && res.first && !seeCut(n.after)) cuts.push(n.after);
      this.fresh = NODES.filter((m) => !before.has(m.id) && nodeState(m.id) !== 'hidden').map((m) => m.id);
      S.at = R.node; storeStory();
    } else if (R) { banner = { head: 'DEFEATED...', name: 'THE ECHO HOLDS ON', sub: 'TRY AGAIN, OR TAKE A STRONGER SUPPORT SPIRIT (T)', color: 0xff6a6a }; S.at = R.node; }
    for (const [k, G] of Object.entries(REGIONS)) {                  // a region coming into sight plays its own cutscene
      if (G.cut && NODES.some((n) => n.region === k && nodeState(n.id) !== 'hidden') && !seeCut(G.cut)) cuts.push(G.cut);
    }
    if (cuts.length) { this.scene.start('StoryCut', { cuts, banner, fresh: this.fresh }); return; }
    this.fresh = this.fresh || data.fresh || [];
    this.build(banner);
  }

  /** Builds the map, the panel and the SPIRITS page. */
  build(banner) {
    const S = storySave();
    this.t = 0; this.menu = new MenuInput(this); this.step = 'map'; this.walk = null; this.sp = 0;
    this.sel = nodeById(S.at) && nodeState(S.at) !== 'hidden' ? S.at : 'start';
    const fl = freedFighters(); this.fi = Math.max(0, fl.indexOf(S.fighter)); this.skin = S.fighter === fl[this.fi] ? S.skin || 0 : 0;
    playMusic(this, 'bgm_story_map');
    const cam = this.cameras.main; cam.setBounds(0, 0, MAP.w, MAP.h);
    const n0 = nodeById(this.sel); this.pos = { x: n0.x, y: n0.y }; cam.setScroll(n0.x - CAM.x, n0.y - CAM.y);
    // ---- the world (the main camera)
    this.base = this.add.graphics(); this.drawWorld(this.base);
    this.dyn = this.add.graphics();
    this.rescues = NODES.filter((n) => n.kind === 'fighter').map((n) => ({ n, s: this.add.sprite(n.x, n.y + 9, 'ss_idle', 0) }));
    this.labels = [];
    for (const [k, G] of Object.entries(REGIONS)) this.labels.push({ k, o: this.add.text(G.x, G.y, G.name, { fontFamily: FONT, fontSize: '7px', color: hex(G.glow), stroke: '#07060e', strokeThickness: 4 }).setOrigin(0.5) });
    for (const n of NODES) if (n.kind === 'boss' || n.kind === 'final') this.labels.push({ n, o: this.add.text(n.x, n.y + 18, n.kind === 'final' ? 'VESPERION' : bossById(n.ref).short, { fontFamily: FONT, fontSize: '5px', color: '#ff9a9a', stroke: '#07060e', strokeThickness: 3 }).setOrigin(0.5, 0) });
    this.me = this.add.sprite(0, 0, 'ss_idle', 0);
    this.fog = this.add.graphics(); this.drawFog(this.fog);
    const world = new Set(this.children.list);
    // ---- the screen (its own camera)
    this.ui = this.add.graphics().setDepth(20); this.pics = this.add.graphics().setDepth(21);
    titleBanner(this, 'STORY', ACC, { crumb: 'MAIN MENU  >  STORY  >  THE LONG NIGHT' });
    this.txt = {};
    const T = (k, x, y, size = 6, color = '#ffffff', o = {}) => (this.txt[k] = this.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#07060e', strokeThickness: 3, lineSpacing: 3, ...o }).setDepth(22));
    const PX = PANEL.x + 12, PW = PANEL.w - 22;
    T('kind', PX, PANEL.y + 10, 5, '#c9c4dc'); T('name', PX, PANEL.y + 20, 8, '#ffffff', { wordWrap: { width: PW } });
    T('tier', PX, PANEL.y + 46, 6); T('power', PX, PANEL.y + 58, 5, '#c9c4dc');
    T('rules', PX, PANEL.y + 128, 5, '#ffe08a', { wordWrap: { width: PW } }); T('stage', PX, PANEL.y + 128, 5, '#8ad8ff');
    T('lore', PX, PANEL.y + 128, 5, '#c9c4dc', { wordWrap: { width: PW }, lineSpacing: 4 }); T('state', PANEL.x + PANEL.w / 2, PANEL.y + PANEL.h - 16, 6, '#ffffff', { align: 'center' }).setOrigin(0.5, 0);
    T('prog', VIEW_W - 10, 30, 5, '#c9c4dc').setOrigin(1, 0);
    T('you', 14, VIEW_H - 48, 6, '#ffffff'); T('support', 14, VIEW_H - 34, 5, '#ffe08a');
    T('bHead', VIEW_W / 2, 120, 16, '#ffffff', { align: 'center', strokeThickness: 6 }).setOrigin(0.5); T('bName', VIEW_W / 2, 148, 9, '#ffe08a', { align: 'center', strokeThickness: 5 }).setOrigin(0.5);
    T('bSub', VIEW_W / 2, 168, 6, '#ffffff', { align: 'center' }).setOrigin(0.5);
    T('spHead', 18, 48, 8, '#ffffff'); T('spName', 430, 70, 8, '#ffffff', { wordWrap: { width: 190 } }); T('spInfo', 430, 110, 5, '#c9c4dc', { wordWrap: { width: 190 }, lineSpacing: 4 });
    this.foes = [0, 1, 2].map(() => this.add.sprite(0, 0, 'ss_idle', 0).setDepth(22).setVisible(false));
    this.youSpr = this.add.sprite(VIEW_W - 34, VIEW_H - 24, 'ss_idle', 0).setDepth(22).setVisible(false);
    this.spCards = SPIRITS.map(() => this.add.sprite(0, 0, 'ss_idle', 0).setDepth(23).setVisible(false));
    this.spBig = this.add.sprite(520, 290, 'ss_idle', 0).setDepth(23).setVisible(false);
    this.goBtn = makeButton(this, PANEL.x + PANEL.w - 8, PANEL.y + PANEL.h + 6, 'FIGHT!', () => this.fight(), { originX: 1, size: '8px', bg: '#4a2a8a', hover: '#7a4ad8' }).setDepth(23);
    this.spBtn = makeButton(this, PANEL.x + 4, PANEL.y + PANEL.h + 6, 'SPIRITS (T)', () => this.go(this.step === 'spirits' ? 'map' : 'spirits'), { size: '6px', bg: '#3a2a10', hover: '#8a6a20' }).setDepth(23);
    makeButton(this, 8, 6, '< BACK', () => this.back()).setDepth(23);
    addFullscreenButton(this, VIEW_W - 8, 6);
    this.hints = {};
    this.uiCam = this.cameras.add(0, 0, VIEW_W, VIEW_H);
    const ui = this.children.list.filter((o) => !world.has(o));
    cam.ignore(ui); this.uiCam.ignore([...world]);
    this.setHint();
    this.keyOn('Q', () => this.cycleFighter(-1)); this.keyOn('E', () => this.cycleFighter(1)); this.keyOn('R', () => this.cycleSkin(1));
    this.input.keyboard.on('keydown-T', () => this.go(this.step === 'spirits' ? 'map' : 'spirits'));
    this.input.on('pointerdown', (p, over) => { if (!over.length) this.click(p.x, p.y); });
    this.banner = banner ? { ...banner, t: TIME.banner } : null;
    if (this.banner) sfx(this.banner.head === 'DEFEATED...' ? 'curse' : 'go', 0.8);
    this.refresh();
  }

  /** A key that only works on the map. */
  keyOn(k, fn) { this.input.keyboard.on('keydown-' + k, () => { if (this.step === 'map') fn(); }); }
  /** A new object made after the cameras were split, shown only on the screen camera. */
  uiOnly(o) { this.cameras.main.ignore(o); return o; }

  /** The bottom strip of keys for the page you're on (made once per page, then reused). */
  setHint() {
    for (const [k, h] of Object.entries(this.hints)) { const on = k === this.step; h.g.setVisible(on); h.texts.forEach((x) => x.setVisible(on)); }
    if (this.hints[this.step]) return;
    const H = { map: 'ARROWS MOVE   J FIGHT   Q E FIGHTER   R COSTUME   T SPIRITS   K BACK', spirits: 'ARROWS PICK   J SUPPORT ON / OFF   K / T BACK' };
    const h = hintBar(this, H[this.step], ACC); this.cameras.main.ignore([h.g, ...h.texts]); this.hints[this.step] = h;
  }
  /** Changes page. */
  go(step) { this.step = step; sfx('menu', 0.6); this.setHint(); this.refresh(); }

  // ------------------------------------------------------------------ the world map (drawn once)
  /** The night sky, the stars, and each region's land shaped by its nodes, with its own things on it. */
  drawWorld(g) {
    const bands = [0x05040e, 0x07061a, 0x0a0824, 0x0d0a2c, 0x100c34];
    bands.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(0, i * MAP.h / bands.length, MAP.w, MAP.h / bands.length + 1); });
    for (let i = 0; i < 420; i++) { const x = rnd(i) * MAP.w, y = rnd(i + 999) * MAP.h, b = rnd(i + 77); g.fillStyle(b > 0.9 ? 0xffe08a : b > 0.75 ? 0xb48aff : 0xffffff, 0.25 + b * 0.6); g.fillRect(x, y, b > 0.93 ? 2 : 1, b > 0.93 ? 2 : 1); }
    for (let i = 0; i < 6; i++) { const x = rnd(i * 5 + 1) * MAP.w, y = rnd(i * 5 + 2) * MAP.h; g.fillStyle(0x3a1a6a, 0.08); g.fillCircle(x, y, 120 + rnd(i) * 120); }   // nebulae
    for (const [k, G] of Object.entries(REGIONS)) {
      const ns = NODES.filter((n) => n.region === k);
      g.fillStyle(0x020108, 1); for (const n of ns) g.fillCircle(n.x + 4, n.y + 8, 62);          // shadow under the land
      g.fillStyle(0x07060e, 1); for (const n of ns) g.fillCircle(n.x, n.y, 60);
      g.fillStyle(G.ground, 1); for (const n of ns) g.fillCircle(n.x, n.y, 55);
      g.fillStyle(0xffffff, 0.035); for (const n of ns) g.fillCircle(n.x - 6, n.y - 8, 40);
      const cx = ns.reduce((a, n) => a + n.x, 0) / ns.length, cy = ns.reduce((a, n) => a + n.y, 0) / ns.length;
      g.fillStyle(G.glow, 0.05); g.fillCircle(cx, cy, 150);
      this.decorate(g, k, G, ns);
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
      } else if (k === 'edge') {
        g.fillStyle(0xffffff, 0.3 + v * 0.6); g.fillRect(x - 1, y - 4, 2, 8); g.fillRect(x - 4, y - 1, 8, 2);                                             // fallen stars
      }
    }
    if (k === 'sanctum') { const [wx, wy] = [290, 535]; g.lineStyle(3, 0xd8d0e8, 0.6); g.strokeCircle(wx, wy, 26); g.lineStyle(1, 0xd8d0e8, 0.4); for (let s = 0; s < 8; s++) if (s !== 2 && s !== 5) g.lineBetween(wx, wy, wx + Math.cos(s * 0.785) * 26, wy + Math.sin(s * 0.785) * 26); }   // the empty rose window
    if (k === 'gravemoon') { g.fillStyle(0xe8f0e0, 0.9); g.fillCircle(620, 200, 26); g.fillStyle(0x08061c, 1); g.fillCircle(632, 194, 24); }   // a moon bitten away
    if (k === 'edge') { const f = nodeById('final'); g.fillStyle(0x1a1040, 1); g.fillCircle(f.x, f.y + 4, 34); g.fillStyle(0x07060e, 1); g.fillRect(f.x - 34, f.y + 4, 68, 34); }   // the observatory's dome
    g.lineStyle(0);
  }

  /** Darkness over the regions not in sight yet. */
  drawFog(g) {
    g.clear();
    for (const k of Object.keys(REGIONS)) {
      const ns = NODES.filter((n) => n.region === k); if (ns.some((n) => nodeState(n.id) !== 'hidden')) continue;
      g.fillStyle(0x020108, 0.86); for (const n of ns) g.fillCircle(n.x, n.y, 64);
    }
  }

  // ------------------------------------------------------------------ the parts that move
  /** Paths, nodes, the cursor and the region names (every frame). */
  drawMap() {
    const g = this.dyn, t = this.t; g.clear();
    for (const l of this.labels) {
      if (l.k) l.o.setVisible(NODES.some((n) => n.region === l.k && nodeState(n.id) !== 'hidden'));
      else l.o.setVisible(nodeState(l.n.id) !== 'hidden');
    }
    for (const n of NODES) {                                               // the paths
      if (nodeState(n.id) === 'hidden') continue;
      for (const id of n.links) {
        const m = nodeById(id), st = nodeState(id); if (st === 'hidden') continue;
        const lit = nodeState(n.id) === 'cleared' && st === 'cleared', len = Math.hypot(m.x - n.x, m.y - n.y), steps = Math.floor(len / 6), fade = this.revealK(id);
        for (let s = 1; s < steps; s++) {
          const x = n.x + (m.x - n.x) * s / steps, y = n.y + (m.y - n.y) * s / steps;
          if (lit) { g.fillStyle(REGIONS[m.region].glow, 0.7 * fade); g.fillRect(x - 1.5, y - 1.5, 3, 3); }
          else if (s % 2) { g.fillStyle(0xc9c4dc, (st === 'locked' ? 0.25 : 0.55) * fade); g.fillRect(x - 1, y - 1, 2, 2); }
        }
      }
    }
    for (const n of NODES) { const st = nodeState(n.id); if (st !== 'hidden') this.drawNode(g, n, st, t); }
    const s = nodeById(this.sel), pulse = 3 + Math.sin(t * 0.15) * 2, R = (n) => (n.kind === 'final' ? 26 : n.kind === 'boss' ? 18 : n.kind === 'fighter' ? 17 : 13) + pulse;
    g.lineStyle(2, 0xffffff, 0.9);                                         // the picked node: turning corner brackets
    for (let q = 0; q < 4; q++) { const a = t * 0.04 + q * Math.PI / 2; g.beginPath(); g.arc(s.x, s.y, R(s), a, a + 0.7); g.strokePath(); }
    g.lineStyle(0);
    for (const r of this.rescues) {                                        // the fighters waiting to be rescued, hollow until they are
      const st = nodeState(r.n.id), d = fighterById(r.n.ref).def;
      r.s.setVisible(st !== 'hidden'); if (st === 'hidden') continue;
      showFighter(r.s, d, Math.floor(t / 7), 0); r.s.setScale((d.menuScale || 2.4) * 0.26).setPosition(r.n.x, r.n.y + 9).setAlpha(this.revealK(r.n.id));
      if (st === 'cleared') r.s.clearTint(); else r.s.setTint(0x4a3a7a);
    }
  }

  /** How far a node that's just come into sight has faded in (1 = fully). */
  revealK(id) { const i = this.fresh.indexOf(id); return i < 0 ? 1 : Math.max(0, Math.min(1, (this.t - i * 8) / TIME.reveal)); }

  /** One node on the map, drawn by its kind and state. */
  drawNode(g, n, st, t) {
    const k = this.revealK(n.id), pop = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.6 : 1, open = st === 'open', locked = st === 'locked', done = st === 'cleared';
    const glow = open ? 0.5 + 0.5 * Math.sin(t * 0.1 + n.x) : 0;
    if (k < 1 && k > 0) { g.fillStyle(0xffffff, (1 - k) * 0.6); g.fillCircle(n.x, n.y, 26 * (1 - k) + 6); }
    if (n.kind === 'start') { g.fillStyle(0x07060e, k); g.fillCircle(n.x, n.y, 9); g.fillStyle(0xb48aff, k); g.fillPoints([{ x: n.x, y: n.y - 8 }, { x: n.x + 6, y: n.y }, { x: n.x, y: n.y + 8 }, { x: n.x - 6, y: n.y }], true); return; }
    if (n.kind === 'spirit') {
      const sp = spiritById(n.ref), c = TIERS[sp.tier - 1].color, r = 8 * pop;
      if (open) { g.fillStyle(c, 0.25 * glow * k); g.fillCircle(n.x, n.y, r + 6); }
      g.fillStyle(0x07060e, k); g.fillCircle(n.x, n.y, r + 2);
      g.fillStyle(locked ? 0x55506a : c, k); g.fillCircle(n.x, n.y, r);
      g.fillStyle(done ? c : 0x150f26, k); g.fillCircle(n.x, n.y, r - 2.5);
      if (done) { g.fillStyle(0xffffff, k); g.fillRect(n.x - 3, n.y, 2, 2); g.fillRect(n.x - 1, n.y + 1, 2, 2); g.fillRect(n.x + 1, n.y - 1, 2, 2); g.fillRect(n.x + 3, n.y - 3, 2, 2); }
      else if (!locked) { g.fillStyle(0xe8e0ff, k); g.fillTriangle(n.x, n.y - 4, n.x - 2.5, n.y + 2, n.x + 2.5, n.y + 2); g.fillCircle(n.x, n.y + 2, 2.5); }   // a little soul flame
      for (let s = 0; s < sp.tier - 1; s++) { g.fillStyle(c, k); g.fillRect(n.x - 5 + s * 4, n.y + r + 3, 2, 2); }                                                     // tier pips
    } else if (n.kind === 'fighter') {
      const r = 13 * pop, c = done ? 0xffe08a : 0xb48aff;
      if (!done) { g.fillStyle(0x9a5af0, (0.2 + 0.2 * Math.sin(t * 0.08)) * k); g.fillCircle(n.x, n.y, r + 7); }
      g.fillStyle(0x07060e, k); g.fillPoints([{ x: n.x, y: n.y - r - 2 }, { x: n.x + r + 2, y: n.y }, { x: n.x, y: n.y + r + 2 }, { x: n.x - r - 2, y: n.y }], true);
      g.fillStyle(locked ? 0x55506a : c, k); g.fillPoints([{ x: n.x, y: n.y - r }, { x: n.x + r, y: n.y }, { x: n.x, y: n.y + r }, { x: n.x - r, y: n.y }], true);
      g.fillStyle(done ? 0x2a2040 : 0x120a22, k); g.fillPoints([{ x: n.x, y: n.y - r + 3 }, { x: n.x + r - 3, y: n.y }, { x: n.x, y: n.y + r - 3 }, { x: n.x - r + 3, y: n.y }], true);
    } else {
      const fin = n.kind === 'final', r = (fin ? 18 : 12) * pop, c = fin ? 0xb48aff : 0xff3a4a;
      if (!done) { g.fillStyle(c, (0.18 + 0.15 * Math.sin(t * 0.07)) * k); g.fillCircle(n.x, n.y, r + 10); }
      const pts = (rr, rot) => Array.from({ length: fin ? 10 : 6 }, (_, q) => { const a = rot + q * Math.PI * 2 / (fin ? 10 : 6), rad = fin && q % 2 ? rr * 0.5 : rr; return { x: n.x + Math.cos(a) * rad, y: n.y + Math.sin(a) * rad }; });
      const rot = fin ? -Math.PI / 2 + Math.sin(t * 0.02) * 0.1 : Math.PI / 6;
      g.fillStyle(0x07060e, k); g.fillPoints(pts(r + 3, rot), true);
      g.fillStyle(locked ? 0x55506a : done ? 0xffe08a : c, k); g.fillPoints(pts(r, rot), true);
      g.fillStyle(0x120a14, k); g.fillPoints(pts(r * 0.62, rot), true);
      if (!fin) { g.fillStyle(done ? 0xffe08a : c, k); g.fillTriangle(n.x - 6, n.y - 3, n.x - 3, n.y - 9, n.x - 2, n.y - 3); g.fillTriangle(n.x + 6, n.y - 3, n.x + 3, n.y - 9, n.x + 2, n.y - 3); g.fillRect(n.x - 4, n.y - 2, 2, 2); g.fillRect(n.x + 2, n.y - 2, 2, 2); }   // horns and eyes
      else { g.fillStyle(0xffffff, k); g.fillCircle(n.x, n.y, 2 + Math.sin(t * 0.2)); }
    }
    if (locked) { g.fillStyle(0x07060e, k); g.fillRect(n.x - 4, n.y - 3, 8, 7); g.fillStyle(0xc9c4dc, k); g.fillRect(n.x - 3, n.y - 2, 6, 5); g.lineStyle(1.5, 0xc9c4dc, k); g.strokeCircle(n.x, n.y - 4, 2.5); g.lineStyle(0); }
  }

  // ------------------------------------------------------------------ choosing
  /** Walks to the linked node that lies most the way you pressed. */
  move(dx, dy) {
    if (this.walk) return;
    const n = nodeById(this.sel), near = NODES.filter((m) => m.id !== n.id && nodeState(m.id) !== 'hidden' && (n.links.includes(m.id) || m.links.includes(n.id)));
    let best = null, bs = -1e9;
    for (const m of near) { const vx = m.x - n.x, vy = m.y - n.y, d = Math.hypot(vx, vy), c = (vx * dx + vy * dy) / d; if (c < 0.35) continue; const sc = c * 2 - d / 400; if (sc > bs) { bs = sc; best = m; } }
    if (best) this.walkTo(best.id); else sfx('menu', 0.2, 0.7);
  }
  /** Starts the walk to a node. */
  walkTo(id) { const a = nodeById(this.sel), b = nodeById(id); this.walk = { a, b, t: 0 }; this.sel = id; storySave().at = id; sfx('menu', 0.5); this.refresh(); }
  /** A click: a node on the map (screen -> map), a spirit card (SPIRITS). */
  click(x, y) {
    if (this.step === 'spirits') { const i = this.cardAt(x, y); if (i >= 0) { this.sp = i; sfx('menu', 0.4); this.refresh(); } return; }
    if (x > PANEL.x - 4) return;
    const cam = this.cameras.main, mx = x + cam.scrollX, my = y + cam.scrollY;
    const n = NODES.find((q) => nodeState(q.id) !== 'hidden' && Math.hypot(q.x - mx, q.y - my) < 16);
    if (n) { if (n.id === this.sel) this.fight(); else { this.walk = null; this.walkTo(n.id); } }
  }
  /** The SPIRITS card under a point (-1 if none). */
  cardAt(x, y) { const c = Math.floor((x - GRID.x) / (GRID.w + GRID.gap)), r = Math.floor((y - GRID.y) / (GRID.h + GRID.gap)); return c >= 0 && c < GRID.cols && r >= 0 && r < 5 ? r * GRID.cols + c : -1; }

  /** Next / previous freed fighter to fight as. */
  cycleFighter(d) { const fl = freedFighters(); this.fi = (this.fi + d + fl.length) % fl.length; this.skin = 0; this.remember(); sfx('menu', 0.5); this.refresh(); }
  /** Next costume (unlocked ones). */
  cycleSkin(d) { const id = freedFighters()[this.fi], list = skinsFor(id).map((_, i) => i).filter((i) => skinUnlocked(id, i)); const i = list.indexOf(this.skin); this.skin = list[(Math.max(0, i) + d + list.length) % list.length]; this.remember(); sfx('menu', 0.4); this.refresh(); }
  /** Saves who you're fighting as. */
  remember() { const S = storySave(); S.fighter = freedFighters()[this.fi]; S.skin = this.skin; storeStory(); }

  /** J: fight the picked node (its cutscene first, the first time); on SPIRITS, take / drop the support. */
  fight() {
    if (this.step === 'spirits') {
      const sp = SPIRITS[this.sp]; if (!storySave().spirits[sp.id]) { sfx('menu', 0.3, 0.6); return; }
      setSupport(supportSpirit() && supportSpirit().id === sp.id ? null : sp.id); sfx('go', 0.6); this.refresh(); return;
    }
    const n = nodeById(this.sel), st = nodeState(n.id);
    if (this.walk || n.kind === 'start' || st === 'locked' || st === 'hidden') { sfx('menu', 0.3, 0.6); return; }
    this.remember();
    const M = nodeMatch(n, { fighter: freedFighters()[this.fi], skin: this.skin }, settings);
    const cut = n.before || (n.kind === 'boss' ? 'warden:' + n.ref : null);
    sfx('go', 1);
    if (cut && !seeCut(cut)) this.scene.start('StoryCut', { cuts: [cut], match: M });
    else this.scene.start('Match', M);
  }
  /** K: back (SPIRITS -> map -> menu). */
  back() { sfx('menu', 0.6); if (this.step === 'spirits') { this.go('map'); return; } storeStory(); this.scene.start('Menu'); }

  // ------------------------------------------------------------------ the panel
  /** Updates the texts for the page you're on. */
  refresh() {
    const sp = this.step === 'spirits', P = storyProgress(), sup = supportSpirit(), you = fighterById(freedFighters()[this.fi]).def;
    for (const [k, o] of Object.entries(this.txt)) o.setVisible(sp ? k.startsWith('sp') || k === 'prog' : !k.startsWith('sp'));
    this.spCards.forEach((s) => s.setVisible(sp)); this.spBig.setVisible(sp); this.goBtn.setVisible(!sp); this.youSpr.setVisible(!sp);
    this.spBtn.setText(sp ? '< MAP (T)' : 'SPIRITS (T)');
    this.txt.prog.setText('SPIRITS ' + P.spirits + '/' + SPIRITS.length + '   FIGHTERS ' + P.fighters + '/' + Object.keys(RESCUES).length + '   WARDENS ' + P.bosses + '/11   ' + P.pct + '%');
    this.txt.you.setText('YOU: ' + you.name + '  -  ' + skinInfo(you.id, this.skin).name);
    this.txt.support.setText('SUPPORT: ' + (sup ? sup.name + '  (' + PERK_TEXT[sup.perk] + ')' : 'NONE') + '   POWER ' + yourPower());
    this.foes.forEach((s) => s.setVisible(false));
    if (sp) return this.refreshSpirits();
    const n = nodeById(this.sel), st = nodeState(n.id), T = this.txt;
    this.foes.forEach((s) => s.setVisible(false));
    T.rules.setText(''); T.stage.setText(''); T.lore.setText(''); T.power.setText('');
    if (n.kind === 'start') {
      T.kind.setText('THE FALLEN SANCTUM'); T.name.setText('WHERE THE NIGHT BEGAN'); T.tier.setText('').setColor('#ffffff');
      T.lore.setText('THE SANCTUM\'S FLOOR IS STILL WARM WHERE THE STAR BROKE. EVERYONE ELSE IS GONE - TAKEN UP INTO THE DARK. ONLY YOU ARE LEFT.\n\nFOLLOW THE PATHS. FREE THE ECHOES. BRING THEM HOME.').setY(PANEL.y + 60);
      T.state.setText(''); this.goBtn.setVisible(false); return;
    }
    let foes = [], color = 0xb48aff, power = 0;
    if (n.kind === 'spirit') {
      const s = spiritById(n.ref), tr = TIERS[s.tier - 1]; color = tr.color; power = s.power;
      T.kind.setText('SPIRIT BATTLE'); T.name.setText(s.name); T.tier.setText(tr.name).setColor(hex(tr.color));
      foes = s.foes.map(([id, c]) => (id === '$you' ? [you.id, this.skin ? 0 : 1, true] : [id, skinIndex(id, c), false]));
      T.rules.setText(ruleLines(s.rules, s.foes.length).join('\n'));
      T.stage.setText('STAGE: ' + stageById(s.stage).name);
      T.lore.setText(s.lore.toUpperCase());
    } else if (n.kind === 'fighter') {
      const d = fighterById(n.ref).def; power = 2500 + RESCUES[n.ref].cpu * 1500;
      T.kind.setText('RESCUE'); T.name.setText('HOLLOW ' + d.name); T.tier.setText('A FRIEND, TAKEN').setColor('#b48aff');
      foes = [[n.ref, 0, true]]; T.rules.setText('THE STAR-EATER\'S DARK IS WEARING THEM.\nBEAT IT OUT OF THEM (2 LIVES).');
      T.stage.setText('STAGE: ' + stageById(RESCUES[n.ref].stage).name);
      T.lore.setText(st === 'cleared' ? d.name + ' IS FREE, AND FIGHTS BESIDE YOU NOW.' : 'FREE ' + d.name + ' AND THEY JOIN YOU: YOU CAN FIGHT AS THEM.');
    } else {
      const B = bossById(n.ref); color = n.kind === 'final' ? 0xb48aff : 0xff4a4a; power = n.kind === 'final' ? 20000 : 9000;
      T.kind.setText(n.kind === 'final' ? 'THE END OF THE NIGHT' : 'WARDEN'); T.name.setText(B.name); T.tier.setText(B.title).setColor(hex(color));
      T.rules.setText(n.kind === 'final' ? 'A BOSS FIGHT. 3 LIVES.' : 'A BOSS FIGHT. 2 LIVES.'); T.stage.setText('ARENA: ' + B.arena);
      T.lore.setText(n.kind === 'final' ? 'HE ATE THE SKY. EVERY STAR, EVERY SHARD, EVERY FRIEND. HE IS STILL HUNGRY.' : 'WHILE THE SKY WAS DARK, ' + B.short + ' TOOK THIS LAND FOR ITSELF. IT WILL NOT GIVE IT BACK.');
    }
    const yp = yourPower();
    T.power.setText('POWER ' + power + '   YOURS ' + yp + (power > yp * 1.6 ? '  (TOUGH!)' : '')).setColor(power > yp * 1.6 ? '#ff8a8a' : '#c9c4dc');
    this.foeList = foes;
    let y = PANEL.y + 132; for (const k of ['rules', 'stage', 'lore']) { T[k].setY(y); y += T[k].height + 8; }
    this.panelColor = color;
    T.state.setText(st === 'locked' ? 'LOCKED: ' + lockReason(n) : st === 'cleared' ? 'FREED - J FIGHT AGAIN' : 'J  FIGHT!').setColor(st === 'locked' ? '#ff8a8a' : st === 'cleared' ? '#7ad88a' : '#ffffff').setWordWrapWidth(PANEL.w - 16);
    this.goBtn.setVisible(st !== 'locked');
  }

  /** The SPIRITS page's texts for the card picked. */
  refreshSpirits() {
    const s = SPIRITS[this.sp], own = storySave().spirits[s.id], tr = TIERS[s.tier - 1], sup = supportSpirit();
    this.txt.spHead.setText('SPIRITS  ' + storyProgress().spirits + ' / ' + SPIRITS.length);
    this.txt.spName.setText(own ? s.name : '???').setColor(own ? hex(tr.color) : '#8a87a3');
    this.txt.spInfo.setText(own ? tr.name + '   POWER ' + s.power + '\nSUPPORT: ' + PERK_TEXT[s.perk] + '\n\n' + s.lore.toUpperCase() + '\n\n' + (sup && sup.id === s.id ? 'YOUR SUPPORT NOW  -  J TO PUT IT BACK' : 'J  TAKE AS YOUR SUPPORT') : 'FREE THIS SPIRIT ON THE MAP TO SEE IT.\n\n' + tr.name + ' - ' + REGIONS[s.region].name);
  }

  // ------------------------------------------------------------------ every frame
  /** Input, the walk, the camera, the banner, and drawing. */
  update() {
    if (!this.menu) return;
    this.t++;
    const m = this.menu.poll(), A = m.pads.some((q) => q.button === 'a' || q.button === 'start'), Bk = m.pads.some((q) => q.button === 'b');
    if (this.banner && this.banner.t > 0) { this.banner.t--; if (m.ok || A || m.back || Bk) this.banner.t = Math.min(this.banner.t, 12); }
    else {
      if (this.step === 'map') {
        if (m.left) this.move(-1, 0); if (m.right) this.move(1, 0); if (m.up) this.move(0, -1); if (m.down) this.move(0, 1);
        if (m.pads.some((q) => q.button === 'lb')) this.cycleFighter(-1); if (m.pads.some((q) => q.button === 'rb')) this.cycleFighter(1);
        if (m.pads.some((q) => q.button === 'x')) this.cycleSkin(1); if (m.pads.some((q) => q.button === 'y')) this.go('spirits');
      } else {
        const c = this.sp % GRID.cols, r = Math.floor(this.sp / GRID.cols), go = (q) => { this.sp = q; sfx('menu', 0.4); this.refresh(); };
        if (m.left) go(r * GRID.cols + (c + GRID.cols - 1) % GRID.cols); if (m.right) go(r * GRID.cols + (c + 1) % GRID.cols);
        if (m.up) go(((r + 4) % 5) * GRID.cols + c); if (m.down) go(((r + 1) % 5) * GRID.cols + c);
        if (m.pads.some((q) => q.button === 'y')) this.go('map');
      }
      if (m.ok || A) this.fight(); else if (m.back || Bk) this.back();
      if (!this.scene.isActive()) return;
    }
    if (this.walk) {                                                       // walking the path
      const w = this.walk; w.t++; const k = Math.min(1, w.t / TIME.walk), e = k * k * (3 - 2 * k);
      this.pos.x = w.a.x + (w.b.x - w.a.x) * e; this.pos.y = w.a.y + (w.b.y - w.a.y) * e - Math.sin(k * Math.PI) * 10;
      if (k >= 1) this.walk = null;
    } else { const n = nodeById(this.sel); this.pos.x = n.x; this.pos.y = n.y; }
    const cam = this.cameras.main;
    cam.setScroll(cam.scrollX + (this.pos.x - CAM.x - cam.scrollX) * CAM.ease, cam.scrollY + (this.pos.y - CAM.y - cam.scrollY) * CAM.ease);
    const d = fighterById(freedFighters()[this.fi]).def;
    showFighter(this.me, d, Math.floor(this.t / 6), this.skin);
    this.me.setPosition(this.pos.x, this.pos.y - 6).setScale((d.menuScale || 2.4) * 0.26).setDepth(5);
    if (this.walk) this.me.setFlipX((this.walk.b.x < this.walk.a.x) !== !!d.facesLeft);
    this.drawMap();
    this.drawUI();
  }

  /** The screen layer: the panel and its sprites, your fighter, the SPIRITS page, the banner. */
  drawUI() {
    const g = this.ui, p = this.pics, t = this.t; g.clear(); p.clear();
    const you = fighterById(freedFighters()[this.fi]).def;
    if (this.step === 'map') {
      g.fillStyle(0x07060e, 0.7); g.fillRect(0, VIEW_H - 56, 300, 40);
      g.fillStyle(ACC, 1); g.fillRect(0, VIEW_H - 56, 300, 1);
      showFighter(this.youSpr, you, Math.floor(t / 6), this.skin); this.youSpr.setPosition(270, VIEW_H - 18).setScale((you.menuScale || 2.4) * 0.34).setVisible(true);
      const n = nodeById(this.sel);
      panel(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h, n.kind === 'start' ? ACC : this.panelColor || ACC, { lit: true });
      if (n.kind !== 'start') {                                            // who it wears
        const y0 = PANEL.y + 74; p.fillStyle(0x000000, 0.4); p.fillRect(PANEL.x + 10, y0, PANEL.w - 20, 50);
        const sp = n.kind === 'spirit' ? spiritById(n.ref) : null, R = sp ? sp.rules : {};
        if (n.kind === 'boss' || n.kind === 'final') { const s = stageById(bossById(n.ref).stage); if (s && s.preview) s.preview(p, PANEL.x + 10, y0, PANEL.w - 20, 50); }
        (this.foeList || []).forEach(([id, sk, hollow], i) => {
          const s = this.foes[i], d = fighterById(id).def, N = this.foeList.length, sc = (d.menuScale || 2.4) * 0.42 * (R.giant ? 1.3 : R.tiny ? 0.7 : 1);
          showFighter(s, d, Math.floor(t / 6) + i * 4, sk); s.setVisible(true).setPosition(PANEL.x + PANEL.w / 2 + (i - (N - 1) / 2) * 52, y0 + 48).setScale(sc).setFlipX(!d.facesLeft);
          if (hollow) s.setTint(0x4a3a7a); else if (R.metal) s.setTint(0x9aa4b8); else s.clearTint();
          s.setAlpha(R.invisible ? 0.35 + 0.2 * Math.sin(t * 0.1) : 1);
        });
      }
    } else {
      g.fillStyle(0x05040e, 0.9); g.fillRect(0, 40, VIEW_W, VIEW_H - 54);
      panel(g, 12, 60, 404, 252, ACC); panel(g, 422, 60, 206, 252, ACC, { lit: true });
      const sup = supportSpirit(), own = storySave().spirits;
      SPIRITS.forEach((s, i) => {
        const c = i % GRID.cols, r = Math.floor(i / GRID.cols), x = GRID.x + c * (GRID.w + GRID.gap), y = GRID.y + r * (GRID.h + GRID.gap), tr = TIERS[s.tier - 1], on = i === this.sp, has = own[s.id];
        p.fillStyle(on ? 0xffffff : has ? tr.color : 0x2c2650, 1); p.fillRect(x, y, GRID.w, GRID.h);
        p.fillStyle(has ? 0x150f26 : 0x0a0814, 1); p.fillRect(x + 2, y + 2, GRID.w - 4, GRID.h - 4);
        if (has) { p.fillStyle(tr.color, 0.25); p.fillRect(x + 2, y + GRID.h - 14, GRID.w - 4, 12); }
        if (sup && sup.id === s.id) { p.fillStyle(0xffe08a, 1); p.fillTriangle(x + GRID.w - 10, y + 2, x + GRID.w - 2, y + 2, x + GRID.w - 2, y + 10); }
        const spr = this.spCards[i], [fid, cn] = s.foes[0], d = fighterById(fid === '$you' ? you.id : fid).def;
        showFighter(spr, d, has && on ? Math.floor(t / 6) : 0, fid === '$you' ? 0 : skinIndex(fid, cn)); spr.setPosition(x + GRID.w / 2, y + GRID.h - 6).setScale((d.menuScale || 2.4) * 0.2);
        if (has) { if (s.rules.metal) spr.setTint(0x9aa4b8); else spr.clearTint(); } else spr.setTint(0x141018);
      });
      const s = SPIRITS[this.sp], has = own[s.id], [fid, cn] = s.foes[0], d = fighterById(fid === '$you' ? you.id : fid).def;
      showFighter(this.spBig, d, Math.floor(t / 6), fid === '$you' ? 0 : skinIndex(fid, cn)); this.spBig.setPosition(525, 300).setScale((d.menuScale || 2.4) * 0.5);
      if (has) this.spBig.clearTint(); else this.spBig.setTint(0x141018);
    }
    const B = this.banner;                                                 // the banner: a win, a rescue, a loss
    if (B && B.t > 0) {
      const a = Math.min(1, B.t / 14, (TIME.banner - B.t + 1) / 8);
      g.fillStyle(0x07060e, 0.82 * a); g.fillRect(0, 100, VIEW_W, 82); g.fillStyle(B.color, a); g.fillRect(0, 100, VIEW_W, 2); g.fillRect(0, 180, VIEW_W, 2);
      for (let i = 0; i < 12; i++) { const x = (i * 61 + t * 3) % VIEW_W; g.fillStyle(B.color, 0.25 * a); g.fillRect(x, 104 + (i * 23) % 72, 2, 2); }
      this.txt.bHead.setText(B.head).setColor(hex(B.color)).setAlpha(a).setVisible(true).setScale(1 + Math.max(0, B.t - TIME.banner + 12) * 0.04);
      this.txt.bName.setText(B.name).setAlpha(a).setVisible(true); this.txt.bSub.setText(B.sub || '').setAlpha(a).setVisible(true);
    } else { this.txt.bHead.setVisible(false); this.txt.bName.setVisible(false); this.txt.bSub.setVisible(false); }
  }
}
