// STORY MODE: THE LONG NIGHT - the world map (main menu > STORY; data in src/data/story.js, the cutscenes in
// StoryCutScene.js / storyCuts.js, the battles' rules in storyRules.js, the map's drawing in storyMap.js, the
// SPIRITS page in storySpirits.js).
//   MAP      - the seven regions: every node (a spirit battle with the spirit's picture on its disc, a fighter to
//              rescue, a warden, a STAR CACHE, the Star-Eater) on glowing paths; a node shows once a node linked to
//              it is cleared, locked ones say what they wait for. Arrows / WASD walk the paths (hold to keep going),
//              a click or tap on any node you can see walks you there along cleared paths (twice = fight), J fights,
//              Q/E picks who you fight as (the fighters you've freed), R their costume, T the SPIRITS, Z zooms out
//              to the whole map, K back. Walking onto a STAR CACHE opens it (coins).
//              On the right, the battle's CARD: the spirit's picture, name, tier, POWER (theirs against yours),
//              its rules as chips, the stage and a few lines of its story. Bottom left: who you are and what's
//              helping you (your SUPPORT spirit).
//   SPIRITS  - the STORY SPIRITS (J: SUPPORT) - storySpirits.js.
// The first visit plays the opening; MatchScene comes back here with { story: { node, won } } and a win frees what
// the node held (a banner), plays its cutscene, and any region it opens plays that region's.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { playMusic } from '../audio/music.js';
import { MenuInput } from './menuInput.js';
import { sfx } from '../audio/sfx.js';
import { makeButton } from '../ui/button.js';
import { addFullscreenButton } from '../ui/fullscreen.js';
import { titleBanner, hintBar, panel, slant, hex } from '../ui/arcade.js';
import { showFighter, fighterById } from '../fighters/roster.js';
import { skinsFor, skinUnlocked, skinInfo } from '../fighters/skins.js';
import { stageById } from '../stage/stages.js';
import { bossById } from '../data/bosses.js';
import { settings } from '../settings.js';
import { StoryMap } from './storyMap.js';
import { StorySpirits, GRID } from './storySpirits.js';
import { StoryAtmos } from './storyAtmos.js';
import { StoryPrep } from './storyPrep.js';
import { REGIONS, MAP, TIERS, NODES, SPIRITS, RESCUES, ART, nodeById, spiritById, nodeState, lockReason, storySave, storeStory, winNode,
  freedFighters, supportSpirit, yourPower, seeCut, storyProgress, ruleLines, nodeMatch, skinIndex } from '../data/story.js';

const ACC = 0x9a5af0;                                            // the section colour: the purple star
// where the map's camera keeps you (screen px from the screen's middle), how fast it follows, how far it zooms out
// the map camera: where you sit on screen (offset from the middle), how fast it follows; zoomed out (`far`) the whole map
// fits in the `farW` x `farH` px left of the battle card (its middle `farX` px left of the screen's middle)
const CAM = { dx: -120, dy: 16, ease: 0.12, farW: 430, farH: 300, farX: 100 };
CAM.far = Math.min(CAM.farW / (MAP.w + 40), CAM.farH / (MAP.h + 40));
// the battle card on the right (screen px)
const PANEL = { x: 444, y: 44, w: 188, h: 268 };
// the bottom-left dock: who you are and what's helping you
const DOCK = { x: 8, y: 314, w: 430, h: 32 };
// walking speed (px a frame), how long the banner shows, the picture box on the card (px)
// going through a BONUS portal: how long the jump takes and the flash after it (frames)
const WARP = { len: 40, out: 30 };
const TIME = { speed: 4.5, banner: 170 };
const BOX = 88;

/** The world map and the SPIRITS page (see the top of the file). */
export class StoryScene extends Phaser.Scene {
  constructor() { super('Story'); }

  /** The spirits' pictures (loaded the first time the map opens). */
  preload() { if (!this.textures.exists(ART.key)) this.load.spritesheet(ART.key, ART.file, { frameWidth: ART.size, frameHeight: ART.size }); }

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
      if (n.kind === 'spirit') banner = { head: 'SPIRIT FREED!', name: res.spirit.name, sub: res.coins ? '+' + res.coins + ' COINS   (T: TAKE IT AS YOUR SUPPORT)' : 'FREED AGAIN', color: TIERS[res.spirit.tier - 1].color, art: res.spirit.art };
      if (n.kind === 'fighter') { const d = fighterById(n.ref).def; banner = { head: d.name + ' JOINS YOU!', name: RESCUES[n.ref].line, sub: res.coins ? '+' + res.coins + ' COINS   ' + d.name + ' CAN FIGHT NOW (Q / E)' : '', color: 0xb48aff }; if (res.first && !seeCut('join:' + n.ref)) cuts.push('join:' + n.ref); }
      if (n.kind === 'boss') { const B = bossById(n.ref); banner = { head: 'WARDEN DEFEATED!', name: B.short, sub: res.coins ? '+' + res.coins + ' COINS' : '', color: 0xff4a4a }; }
      if (n.kind === 'final') banner = { head: 'THE NIGHT IS OVER', name: 'THE SKY IS YOURS AGAIN', sub: res.coins ? '+' + res.coins + ' COINS' : '', color: 0xffe08a };
      if (n.after && res.first && !seeCut(n.after)) cuts.push(n.after);
      this.fresh = NODES.filter((m) => !before.has(m.id) && nodeState(m.id) !== 'hidden').map((m) => m.id);
      if (this.fresh.some((id) => nodeById(id).secret)) { if (!seeCut('secret')) cuts.push('secret'); banner = { ...banner, sub: 'A SECRET PATH HAS OPENED SOMEWHERE...' }; }
      S.at = R.node; storeStory();
    } else if (R) { banner = { head: 'DEFEATED...', name: 'THE ECHO HOLDS ON', sub: 'TRY AGAIN, OR TAKE A STRONGER SUPPORT (T)', color: 0xff6a6a }; S.at = R.node; }
    for (const [k, G] of Object.entries(REGIONS)) {                  // a region coming into sight plays its own cutscene
      if (G.cut && NODES.some((n) => n.region === k && nodeState(n.id) !== 'hidden') && !seeCut(G.cut)) cuts.push(G.cut);
    }
    if (cuts.length) { this.scene.start('StoryCut', { cuts, banner, fresh: this.fresh }); return; }
    this.fresh = this.fresh || data.fresh || [];
    this.build(banner);
  }

  /** Builds the map, the card, the dock and the SPIRITS page. */
  build(banner) {
    const S = storySave();
    this.t = 0; this.menu = new MenuInput(this); this.step = 'map'; this.walk = null; this.route = []; this.trail = []; this.amb = []; this.shooting = null; this.zoomed = false; this.note = null;
    this.sel = nodeById(S.at) && nodeState(S.at) !== 'hidden' ? S.at : 'start';
    const fl = freedFighters(); this.fi = Math.max(0, fl.indexOf(S.fighter)); this.skin = S.fighter === fl[this.fi] ? S.skin || 0 : 0;
    playMusic(this, 'bgm_story_map');
    const cam = this.cameras.main; cam.setBounds(-70, -64, MAP.w + 140, MAP.h + 140).setZoom(1);   // (a margin so the edge regions clear the top strip and the dock)
    const n0 = nodeById(this.sel); this.pos = { x: n0.x, y: n0.y }; this.posGround = n0.y; cam.centerOn(n0.x - CAM.dx, n0.y - CAM.dy);
    // ---- the world (the main camera)
    this.base = this.add.graphics(); this.drawWorld(this.base);
    this.life = this.add.graphics().setDepth(1);
    this.dyn = this.add.graphics().setDepth(1.5);
    this.makeNodeArt();
    this.labels = [];
    for (const [k, G] of Object.entries(REGIONS)) this.labels.push({ k, o: this.add.text(G.x, G.y + (G.y < 100 ? 30 : G.y > 1200 ? -10 : 0), G.name, { fontFamily: FONT, fontSize: '16px', color: hex(G.glow), stroke: '#07060e', strokeThickness: 6 }).setOrigin(0.5).setDepth(7) });   // (only shown zoomed out)
    for (const n of NODES) if (n.kind === 'boss' || n.kind === 'final') this.labels.push({ n, o: this.add.text(n.x, n.y + 19, n.kind === 'final' ? 'VESPERION' : bossById(n.ref).short, { fontFamily: FONT, fontSize: '5px', color: '#ff9a9a', stroke: '#07060e', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(4) });
    this.me = this.add.sprite(0, 0, 'ss_idle', 0).setDepth(5);
    this.fog = this.add.graphics().setDepth(6); this.drawFog(this.fog);
    const world = new Set(this.children.list);
    // ---- the screen (its own camera)
    this.makeAtmos(() => this.add.text(PANEL.x / 2, 95, '', { fontFamily: FONT, fontSize: '16px', color: '#ffffff', stroke: '#07060e', strokeThickness: 6 }).setOrigin(0.5).setDepth(16).setVisible(false));   // the wardens' lands' wash + name card (storyAtmos.js)
    this.ui = this.add.graphics().setDepth(20); this.pics = this.add.graphics().setDepth(21); this.top = this.add.graphics().setDepth(24);
    titleBanner(this, 'STORY', ACC, { crumb: 'THE LONG NIGHT' });
    this.txt = {};
    const T = (k, x, y, size = 6, color = '#ffffff', o = {}) => (this.txt[k] = this.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#07060e', strokeThickness: 3, lineSpacing: 3, ...o }).setDepth(22));
    const CX = PANEL.x + PANEL.w / 2, PW = PANEL.w - 18;
    T('kind', PANEL.x + 12, PANEL.y + 8, 5, '#c9c4dc');
    T('name', CX, 0, 8, '#ffffff', { align: 'center', wordWrap: { width: PW } }).setOrigin(0.5, 0);
    T('tier', CX, 0, 6, '#ffffff', { align: 'center' }).setOrigin(0.5, 0);
    T('pFoe', PANEL.x + 10, 0, 5, '#ffffff'); T('pYou', PANEL.x + 10, 0, 5, '#d8b4ff');
    T('stage', PANEL.x + 10, 0, 5, '#8ad8ff'); T('lore', PANEL.x + 10, 0, 5, '#c9c4dc', { wordWrap: { width: PW }, lineSpacing: 4 });
    T('state', CX, 0, 5, '#ff8a8a', { align: 'center', wordWrap: { width: PW } }).setOrigin(0.5, 0);
    this.chips = Array.from({ length: 7 }, () => this.add.text(0, 0, '', { fontFamily: FONT, fontSize: '5px', color: '#ffffff' }).setDepth(22));
    T('prog', VIEW_W - 10, 31, 5, '#c9c4dc').setOrigin(1, 0);
    T('place', 22, 45, 7, '#ffffff');   // the region you're in
    T('you', DOCK.x + 34, DOCK.y + 6, 6, '#ffffff'); T('youSkin', DOCK.x + 34, DOCK.y + 18, 5, '#8a87a3');
    T('sup', DOCK.x + 160, DOCK.y + 6, 5, '#ffe08a'); T('supName', DOCK.x + 160, DOCK.y + 17, 5, '#ffffff');
    T('soul', DOCK.x + 272, DOCK.y + 6, 5, '#7ddfff'); T('soulName', DOCK.x + 272, DOCK.y + 17, 5, '#ffffff');
    T('power', DOCK.x + DOCK.w - 8, DOCK.y + 12, 6, '#ffffff').setOrigin(1, 0);
    T('bHead', VIEW_W / 2, 122, 16, '#ffffff', { align: 'center', strokeThickness: 6 }).setOrigin(0.5); T('bName', VIEW_W / 2, 150, 9, '#ffe08a', { align: 'center', strokeThickness: 5 }).setOrigin(0.5);
    T('bSub', VIEW_W / 2, 170, 6, '#ffffff', { align: 'center' }).setOrigin(0.5);
    T('note', VIEW_W / 2 - 100, 292, 6, '#ffe08a', { align: 'center' }).setOrigin(0.5);
    this.tabTexts = ['STORY SPIRITS'].map((s) => this.add.text(0, 0, s, { fontFamily: FONT, fontSize: '5px', color: '#ffffff' }).setOrigin(0.5, 0).setDepth(22).setVisible(false));
    this.cardImg = this.add.image(CX, PANEL.y + 64, ART.key, 0).setDepth(22).setVisible(false);
    this.cardSpr = this.add.sprite(CX, PANEL.y + 100, 'ss_idle', 0).setDepth(22).setVisible(false);
    this.foes = [0, 1, 2].map(() => this.add.sprite(0, 0, 'ss_idle', 0).setDepth(22).setVisible(false));
    this.youSpr = this.add.sprite(DOCK.x + 18, DOCK.y + DOCK.h - 1, 'ss_idle', 0).setDepth(22);
    this.supImg = this.add.image(DOCK.x + 144, DOCK.y + DOCK.h / 2, ART.key, 0).setDepth(22).setVisible(false);
    this.soulImg = this.add.image(DOCK.x + 256, DOCK.y + DOCK.h / 2, ART.key, 0).setDepth(22).setVisible(false);
    this.bannerImg = this.add.image(VIEW_W / 2, 74, ART.key, 0).setDepth(25).setVisible(false);
    this.makeSpiritsPage(); this.makePrep();
    this.goBtn = makeButton(this, CX, PANEL.y + PANEL.h - 20, 'J  FIGHT!', () => this.fight(), { originX: 0.5, size: '8px', bg: '#4a2a8a', hover: '#7a4ad8' }).setDepth(23);
    this.spBtn = makeButton(this, PANEL.x, PANEL.y + PANEL.h + 5, 'SPIRITS (T)', () => this.go(this.step === 'spirits' ? 'map' : 'spirits'), { size: '6px', bg: '#3a2a10', hover: '#8a6a20' }).setDepth(23);
    this.mapBtn = makeButton(this, PANEL.x + PANEL.w, PANEL.y + PANEL.h + 5, 'MAP (Z)', () => this.toggleZoom(), { originX: 1, size: '6px', bg: '#1a2a4a', hover: '#2a4a8a' }).setDepth(23);
    makeButton(this, 8, 6, '< BACK', () => this.back()).setDepth(23);
    addFullscreenButton(this, VIEW_W - 8, 6);
    this.hints = {};
    this.uiCam = this.cameras.add(0, 0, VIEW_W, VIEW_H);
    const ui = this.children.list.filter((o) => !world.has(o));
    cam.ignore(ui); this.uiCam.ignore([...world]);
    this.setHint();
    this.input.keyboard.on('keydown-Q', () => (this.step === 'spirits' ? this.switchTab(-1) : this.cycleFighter(-1)));
    this.input.keyboard.on('keydown-E', () => (this.step === 'spirits' ? this.switchTab(1) : this.cycleFighter(1)));
    this.input.keyboard.on('keydown-R', () => { if (this.step !== 'spirits') this.cycleSkin(1); });
    this.input.keyboard.on('keydown-F', () => { if (this.step === 'prep') this.launch(); });
    this.input.keyboard.on('keydown-Z', () => { if (this.step === 'map') this.toggleZoom(); });
    this.input.keyboard.on('keydown-T', () => { if (this.step !== 'prep') this.go(this.step === 'spirits' ? 'map' : 'spirits'); });
    this.input.on('pointerdown', (p, over) => { if (!over.length) this.click(p.x, p.y); });
    this.banner = banner ? { ...banner, t: TIME.banner } : null;
    if (this.banner) sfx(this.banner.head === 'DEFEATED...' ? 'curse' : 'go', 0.8);
    this.refresh();
  }

  /** The bottom strip of keys for the page you're on (made once per page, then reused). */
  setHint() {
    for (const [k, h] of Object.entries(this.hints)) { const on = k === this.step; h.g.setVisible(on); h.texts.forEach((x) => x.setVisible(on)); }
    if (this.hints[this.step]) return;
    const H = { map: 'ARROWS WALK   CLICK GO THERE   J FIGHT   Q E FIGHTER   R COSTUME   T SPIRITS   Z MAP   K BACK', spirits: 'ARROWS PICK   Q E TAB   J CHOOSE   K / T BACK', prep: 'ARROWS PICK   J CHOOSE   Q E FIGHTER   R COSTUME   F / START FIGHT!   K BACK' };
    const h = hintBar(this, H[this.step], ACC); this.cameras.main.ignore([h.g, ...h.texts]); this.hints[this.step] = h;
  }
  /** Changes page. */
  go(step) { this.step = step; sfx('menu', 0.6); this.setHint(); this.tabTexts.forEach((x) => x.setVisible(step === 'spirits')); this.prepBtn.setVisible(step === 'prep'); this.refresh(); }
  /** A short line over the map / page for a moment (what just happened). */
  say(s) { if (s) this.note = { s, t: 110 }; }

  // ------------------------------------------------------------------ moving
  /** Walks to the linked node that lies most the way you pressed. */
  move(dx, dy) {
    if (this.walk || this.route.length) return;
    const n = nodeById(this.sel), near = this.neighbours(n.id);
    let best = null, bs = -1e9;
    for (const m of near) { const vx = m.x - n.x, vy = m.y - n.y, d = Math.hypot(vx, vy), c = (vx * dx + vy * dy) / d; if (c < 0.35) continue; const sc = c * 2 - d / 400; if (sc > bs) { bs = sc; best = m; } }
    if (best) this.route = [best.id]; else sfx('menu', 0.2, 0.7);
  }
  /** The nodes in sight linked to a node (either way round). */
  neighbours(id) { const n = nodeById(id); return NODES.filter((m) => m.id !== id && nodeState(m.id) !== 'hidden' && (n.links.includes(m.id) || m.links.includes(id))); }
  /**
   * The way from where you are to a node: the shortest chain of linked nodes, passing only through cleared ones
   * (you can't walk past a battle you haven't won). Empty if there's no way.
   */
  routeTo(dest) {
    const prev = { [this.sel]: null }, q = [this.sel];
    while (q.length) {
      const id = q.shift(); if (id === dest) break;
      if (id !== this.sel && nodeState(id) !== 'cleared') continue;
      for (const m of this.neighbours(id)) if (!(m.id in prev)) { prev[m.id] = id; q.push(m.id); }
    }
    if (!(dest in prev)) return [];
    const path = []; for (let id = dest; id !== this.sel; id = prev[id]) path.unshift(id);
    return path;
  }
  /** Starts walking the next step of the route. */
  stepRoute() {
    const id = this.route.shift(), a = nodeById(this.sel), b = nodeById(id), warp = a.warp === id;
    this.walk = { a, b, t: 0, len: warp ? WARP.len : Math.max(10, Math.hypot(b.x - a.x, b.y - a.y) / TIME.speed), warp };
    if (warp) { this.warpT = WARP.len + WARP.out; sfx('buzz', 0.8); sfx('glitch', 0.6); }
    this.sel = id; storySave().at = id; sfx('menu', 0.35, 1.2); this.refresh();
  }
  /** Arrived on a node: a STAR CACHE opens. */
  arrive(id, warped) {
    const n = nodeById(id);
    if (n.kind === 'portal') {                                               // a BONUS portal: both ends open, and it takes you through
      const S = storySave(); S.cleared[id] = true; S.cleared[n.warp] = true; S.at = id; storeStory();
      if (!warped) { this.route = [n.warp]; return; }
      const cut = REGIONS[n.region].cut; if (cut && !seeCut(cut)) { this.scene.start('StoryCut', { cuts: [cut] }); return; }
      this.refresh(); return;
    }
    if (n.kind === 'chest' && nodeState(id) === 'open') {
      const before = new Set(NODES.filter((m) => nodeState(m.id) !== 'hidden').map((m) => m.id));
      const res = winNode(id); sfx('limitready', 0.8);
      const found = NODES.filter((m) => m.secret && !before.has(m.id) && nodeState(m.id) !== 'hidden').map((m) => m.id);   // a cache can hide the way to a SECRET
      if (found.length) {
        if (!seeCut('secret')) { this.scene.start('StoryCut', { cuts: ['secret'], banner: { head: 'STAR CACHE!', name: '+' + res.coins + ' COINS', sub: 'A SECRET PATH HAS OPENED...', color: 0xffd23f }, fresh: found }); return; }
        this.freshT = this.freshT || {}; for (const f of found) { this.fresh.push(f); this.freshT[f] = this.t + 40; }
        sfx('go', 0.8);
      }
      for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; this.trail.push({ x: n.x + Math.cos(a) * 4, y: n.y - 4 + Math.sin(a) * 4, life: 30, c: i % 2 ? 0xffe08a : 0xffffff }); }
      this.banner = { head: 'STAR CACHE!', name: '+' + res.coins + ' COINS', sub: found.length ? 'A SECRET PATH HAS OPENED...' : '', color: found.length ? 0xffd23f : 0xffe08a, t: found.length ? 150 : 100 }; this.refresh();
    }
  }
  /** A click: a node on the map (walks there; on it already = fight), a card on the SPIRITS page. */
  click(x, y) {
    if (this.banner && this.banner.t > 0) { this.banner.t = Math.min(this.banner.t, 12); return; }
    if (this.step === 'prep') { this.prepClick(x, y); return; }
    if (this.step === 'spirits') {
      if (y >= 42 && y < 60 && x >= 14 && x < 256) { const want = x < 135 ? 'story' : 'souls'; if (want !== this.tab) this.switchTab(1); return; }
      const i = this.cardAt(x, y); if (i >= 0) { if (i === this.sp) this.say(this.chooseSpirit()); this.sp = i; sfx('menu', 0.4); this.refresh(); } return;
    }
    if (x > PANEL.x - 4 && y < PANEL.y + PANEL.h + 20) return;
    if (y > DOCK.y - 2) return;
    const w = this.cameras.main.getWorldPoint(x, y);
    const n = NODES.filter((q) => nodeState(q.id) !== 'hidden').sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0];
    if (!n || Math.hypot(n.x - w.x, n.y - w.y) > (this.zoomed ? 30 : 18)) return;
    if (n.id === this.sel && !this.walk) { if (this.zoomed) this.toggleZoom(); else this.fight(); return; }
    const path = this.routeTo(n.id);
    if (!path.length) { this.say('NO WAY THERE YET'); sfx('menu', 0.3, 0.6); return; }
    this.route = path; if (this.zoomed) this.toggleZoom();
  }
  /** Z: the whole map at a glance, or back. */
  /** Z / MAP: zooms out to the whole map (fitted left of the battle card - the camera's bounds come off so it can sit
   *  off-centre) or back in to where you stand. */
  toggleZoom() {
    this.zoomed = !this.zoomed; const cam = this.cameras.main;
    if (this.zoomed) cam.removeBounds(); else cam.setBounds(-70, -64, MAP.w + 140, MAP.h + 140);
    cam.zoomTo(this.zoomed ? CAM.far : 1, 350, 'Sine.easeInOut'); sfx('menu', 0.5, this.zoomed ? 0.8 : 1.2);
  }

  /** Next / previous freed fighter to fight as. */
  cycleFighter(d) { const fl = freedFighters(); this.fi = (this.fi + d + fl.length) % fl.length; this.skin = 0; this.remember(); sfx('menu', 0.5); this.refresh(); }
  /** Next costume (unlocked ones). */
  cycleSkin(d) { const id = freedFighters()[this.fi], list = skinsFor(id).map((_, i) => i).filter((i) => skinUnlocked(id, i)); const i = list.indexOf(this.skin); this.skin = list[(Math.max(0, i) + d + list.length) % list.length]; this.remember(); sfx('menu', 0.4); this.refresh(); }
  /** Saves who you're fighting as. */
  remember() { const S = storySave(); S.fighter = freedFighters()[this.fi]; S.skin = this.skin; storeStory(); }

  /** J: fight the picked node (its cutscene first, the first time); on SPIRITS, choose the picked card. */
  fight() {
    if (this.step === 'spirits') { this.say(this.chooseSpirit()); this.refresh(); return; }
    const n = nodeById(this.sel), st = nodeState(n.id);
    if (n.kind === 'portal' && !this.walk && !this.route.length) { this.arrive(n.id); return; }
    if (this.walk || this.route.length || n.kind === 'start' || n.kind === 'chest' || n.kind === 'portal' || st === 'locked' || st === 'hidden') { sfx('menu', 0.3, 0.6); return; }
    if (this.step === 'prep') { this.prepPick(); return; }
    this.openPrep();                                                        // every fight goes through BATTLE PREP first (storyPrep.js)
  }

  /** Starts the battle for the node BATTLE PREP is open on (F / START / its FIGHT! button), the warden's cutscene first. */
  launch() {
    const n = nodeById(this.prepNode || this.sel); if (!n || this.step !== 'prep') return;
    this.remember();
    const M = nodeMatch(n, { fighter: freedFighters()[this.fi], skin: this.skin }, settings);
    const cut = n.before || (n.kind === 'boss' ? 'warden:' + n.ref : null);
    sfx('go', 1);
    if (cut && !seeCut(cut)) this.scene.start('StoryCut', { cuts: [cut], match: M });
    else this.scene.start('Match', M);
  }
  /** K: back (zoomed out -> in, SPIRITS -> map -> menu). */
  back() {
    if (this.zoomed) { this.toggleZoom(); return; }
    if (this.step === 'prep') { this.prepBack(); return; } sfx('menu', 0.6); if (this.step === 'spirits') { this.go('map'); return; } storeStory(); this.scene.start('Menu');
  }

  // ------------------------------------------------------------------ the card and the dock
  /** Updates the texts for the page you're on. */
  refresh() {
    const pr = this.step === 'prep', sp = this.step === 'spirits' || pr, P = storyProgress(), you = fighterById(freedFighters()[this.fi]).def, T = this.txt;
    for (const [k, o] of Object.entries(T)) o.setVisible(pr ? k.startsWith('pr') || k === 'note' : sp ? k.startsWith('sp') || k === 'prog' || k === 'note' : !k.startsWith('sp') && !k.startsWith('pr'));
    this.cardImgs.forEach((s) => s.setVisible(false)); this.bigImg.setVisible(false);
    if (!pr) { [this.prepFoeImg, this.prepFoeSpr, this.prepYouSpr, ...this.prepSlotImgs, ...this.prepImgs].forEach((o) => o.setVisible(false)); }
    [this.goBtn, this.youSpr, this.cardImg, this.cardSpr].forEach((o) => o.setVisible(!sp));
    this.spBtn.setVisible(!pr);
    this.chips.forEach((c) => c.setVisible(false)); this.foes.forEach((s) => s.setVisible(false));
    this.spBtn.setText(sp ? '< MAP (T)' : 'SPIRITS (T)'); this.mapBtn.setVisible(!sp);
    T.prog.setText('SPIRITS ' + P.spirits + '/' + SPIRITS.length + '   FIGHTERS ' + P.fighters + '/' + Object.keys(RESCUES).length + '   WARDENS ' + P.bosses + '/' + P.bossesAll + '   CACHES ' + P.chests + '/' + P.chestsAll + '   ' + P.pct + '%');
    T.you.setText(you.name); T.youSkin.setText(skinInfo(you.id, this.skin).name + '  (Q E / R)');
    const sup = supportSpirit();
    T.sup.setText('SUPPORT'); T.supName.setText(sup ? sup.name.replace(/^THE /, '').slice(0, 15) : 'NONE (T)');
    T.soul.setText(''); T.soulName.setText('');
    T.power.setText('POWER ' + yourPower());
    this.supImg.setVisible(!sp && !!sup); if (sup) this.supImg.setTexture(ART.key, sup.art).setScale(24 / ART.size);
    this.soulImg.setVisible(false);
    if (pr) return this.refreshPrep();
    if (sp) return this.refreshSpirits();
    this.refreshCard();
  }

  /** The battle card for the picked node: picture, name, tier, power, rules as chips, stage, story, what J does. */
  refreshCard() {
    const n = nodeById(this.sel), st = nodeState(n.id), T = this.txt, you = fighterById(freedFighters()[this.fi]).def;
    this.cardImg.setVisible(false); this.cardSpr.setVisible(false); this.foeList = [];
    let kind = '', name = '', tier = '', tierCol = 0xffffff, power = 0, chips = [], stage = '', lore = '', color = ACC;
    if (n.kind === 'start') { kind = 'THE FALLEN SANCTUM'; name = 'WHERE THE NIGHT BEGAN'; lore = 'THE FLOOR IS STILL WARM WHERE THE STAR BROKE. EVERYONE ELSE WAS TAKEN UP INTO THE DARK. FOLLOW THE PATHS. FREE THE ECHOES. BRING THEM HOME.'; }
    else if (n.kind === 'chest') { kind = 'STAR CACHE'; name = st === 'cleared' ? 'AN EMPTY CACHE' : 'A STAR CACHE'; color = 0xffe08a; lore = st === 'cleared' ? 'YOU ALREADY EMPTIED THIS ONE.' : 'SOMETHING THE STAR LEFT BEHIND. WALK ONTO IT TO OPEN IT.'; chips = [st === 'cleared' ? 'OPENED' : n.coins + ' COINS INSIDE']; }
    else if (n.kind === 'portal') { kind = 'BONUS PORTAL'; color = n.look === 'game' ? 0x7ae0ff : 0xe8d870; name = n.title; tier = n.sub; tierCol = color; lore = n.lore; }
    else if (n.kind === 'spirit') {
      const s = spiritById(n.ref), tr = TIERS[s.tier - 1]; color = tr.color; power = s.power;
      kind = s.secret ? 'SECRET SPIRIT' : 'SPIRIT BATTLE'; name = s.name; tier = '*'.repeat(s.tier) + '  ' + tr.name; tierCol = tr.color;
      this.cardImg.setTexture(ART.key, s.art).setScale(80 / ART.size).setVisible(true);
      if (st === 'locked') this.cardImg.setTint(0x3a3450); else this.cardImg.clearTint();
      this.foeList = s.foes.map(([id, c]) => (id === '$you' ? [you.id, this.skin ? 0 : 1, true] : [id, skinIndex(id, c), false]));
      chips = ruleLines(s.rules, s.foes.length).map(short); stage = stageById(s.stage).name; lore = s.lore.toUpperCase();
    } else if (n.kind === 'fighter') {
      const d = fighterById(n.ref).def; power = 2500 + RESCUES[n.ref].cpu * 1500; color = 0xb48aff;
      kind = 'RESCUE'; name = (st === 'cleared' ? '' : 'HOLLOW ') + d.name; tier = st === 'cleared' ? 'FREED' : 'A FRIEND, TAKEN'; tierCol = 0xd8b4ff;
      this.cardSpr.setVisible(true); this.cardFighter = d;
      chips = ['2 LIVES', 'THEY JOIN YOU']; stage = stageById(RESCUES[n.ref].stage).name;
      lore = st === 'cleared' ? d.name + ' IS FREE, AND FIGHTS BESIDE YOU NOW.' : 'THE STAR-EATER\'S DARK IS WEARING THEM. BEAT IT OUT OF THEM, AND ' + d.name + ' JOINS YOU.';
    } else {
      const B = bossById(n.ref), fin = n.kind === 'final'; color = fin ? 0xb48aff : 0xff4a4a; power = fin ? 20000 : 9000;
      kind = fin ? 'THE END OF THE NIGHT' : 'WARDEN'; name = B.short; tier = B.title; tierCol = color;
      chips = ['BOSS FIGHT', fin ? '3 LIVES' : '2 LIVES']; stage = B.arena;
      lore = fin ? 'HE ATE THE SKY. EVERY STAR, EVERY SHARD, EVERY FRIEND. HE IS STILL HUNGRY.' : 'WHILE THE SKY WAS DARK, ' + B.short + ' TOOK THIS LAND FOR ITSELF. IT WILL NOT GIVE IT BACK.';
    }
    this.panelColor = color; this.cardPower = power;
    T.kind.setText(kind); T.name.setText(name).setY(PANEL.y + 20 + BOX + 6);
    let y = T.name.y + T.name.height + 3;
    T.tier.setText(tier).setColor(hex(tierCol)).setY(y); y += tier ? 12 : 0;
    this.powerY = power ? y + 2 : null;
    T.pFoe.setText(power ? 'FOE  ' + power : '').setY(y + 1); T.pYou.setText(power ? 'YOU  ' + yourPower() : '').setY(y + 10);
    y += power ? 22 : 2;
    this.chipBoxes = [];                                                   // the rules as chips, wrapping
    let cx = PANEL.x + 10;
    chips.slice(0, this.chips.length).forEach((s, i) => {
      const c = this.chips[i].setText(s).setVisible(true), w = c.width + 8;
      if (cx + w > PANEL.x + PANEL.w - 8) { cx = PANEL.x + 10; y += 11; }
      c.setPosition(cx + 4, y + 2); this.chipBoxes.push([cx, y, w]); cx += w + 3;
    });
    y += chips.length ? 14 : 0;
    T.stage.setText(stage ? 'STAGE: ' + stage : '').setY(y); y += stage ? 10 : 0;
    const room = Math.max(1, Math.floor((PANEL.y + PANEL.h - 30 - y) / 9));
    T.lore.setText(lore).setY(y);
    const lines = T.lore.getWrappedText(lore); if (lines.length > room) T.lore.setText(lines.slice(0, room).join('\n').replace(/\s*\S*$/, '...'));
    const can = n.kind !== 'start' && n.kind !== 'chest' && st !== 'locked';
    this.goBtn.setVisible(can).setText(n.kind === 'portal' ? 'J  GO THROUGH' : st === 'cleared' ? 'J  FIGHT AGAIN' : 'J  FIGHT!');
    T.state.setText(st === 'locked' ? 'LOCKED: ' + lockReason(n) : '').setY(PANEL.y + PANEL.h - 26);
    if (st === 'locked') T.lore.setText(T.lore.text.split('\n').slice(0, Math.max(1, room - 2)).join('\n'));
  }

  // ------------------------------------------------------------------ every frame
  /** Input, walking, the camera, the banner, and drawing. */
  update() {
    if (!this.menu) return;
    this.t++;
    const m = this.menu.poll(), A = m.pads.some((q) => q.button === 'a' || q.button === 'start'), Bk = m.pads.some((q) => q.button === 'b');
    if (this.banner && this.banner.t > 0) { this.banner.t--; if (m.ok || A || m.back || Bk) this.banner.t = Math.min(this.banner.t, 12); }
    else {
      const pad = (b) => m.pads.some((q) => q.button === b);
      if (this.step === 'map') {
        if (m.left) this.move(-1, 0); if (m.right) this.move(1, 0); if (m.up) this.move(0, -1); if (m.down) this.move(0, 1);
        if (pad('lb')) this.cycleFighter(-1); if (pad('rb')) this.cycleFighter(1); if (pad('x')) this.cycleSkin(1); if (pad('y')) this.go('spirits');
      } else if (this.step === 'prep') {
        if (m.left) this.prepMove(-1, 0); if (m.right) this.prepMove(1, 0); if (m.up) this.prepMove(0, -1); if (m.down) this.prepMove(0, 1);
        if (pad('lb')) this.cycleFighter(-1); if (pad('rb')) this.cycleFighter(1); if (pad('x')) this.cycleSkin(1);
        if (pad('start')) { this.launch(); return; }
        if (m.ok || pad('a')) this.prepPick(); else if (m.back || Bk) this.back();
        if (!this.scene.isActive()) return;
      } else {
        if (m.left) this.pickMove(-1, 0); if (m.right) this.pickMove(1, 0); if (m.up) this.pickMove(0, -1); if (m.down) this.pickMove(0, 1);
        if (pad('lb')) this.switchTab(-1); if (pad('rb')) this.switchTab(1); if (pad('y')) this.go('map');
      }
      if (this.step !== 'prep') { if (m.ok || A) this.fight(); else if (m.back || Bk) this.back(); }
      if (!this.scene.isActive()) return;
    }
    if (!this.walk && this.route.length) this.stepRoute();
    if (this.walk) {                                                       // walking the path: a little hop, sparkles behind
      const w = this.walk; w.t++; const k = Math.min(1, w.t / w.len), e = w.warp ? (k < 0.5 ? 0 : 1) : k * k * (3 - 2 * k);
      if (w.warp && w.t === Math.ceil(w.len / 2)) this.camC = null;          // (through the portal: the camera cuts across)
      this.pos.x = w.a.x + (w.b.x - w.a.x) * e; this.posGround = w.a.y + (w.b.y - w.a.y) * e; this.pos.y = this.posGround - Math.abs(Math.sin(k * Math.PI * Math.max(1, Math.round(w.len / 14)))) * 5;
      if (this.t % 3 === 0) this.trail.push({ x: this.pos.x + (Math.random() - 0.5) * 6, y: this.posGround - 2, life: 30, c: [0xb48aff, 0xffe08a, 0xffffff][this.t % 3] });
      if (k >= 1) { this.walk = null; if (!this.route.length) this.arrive(this.sel, w.warp); }
    } else { const n = nodeById(this.sel); this.pos.x = n.x; this.pos.y = n.y; this.posGround = n.y; }
    const cam = this.cameras.main, tx = this.zoomed ? MAP.w / 2 + CAM.farX / cam.zoom : this.pos.x - CAM.dx / cam.zoom, ty = this.zoomed ? MAP.h / 2 : this.pos.y - CAM.dy / cam.zoom;
    this.camC = this.camC || { x: tx, y: ty }; this.camC.x += (tx - this.camC.x) * CAM.ease; this.camC.y += (ty - this.camC.y) * CAM.ease; cam.centerOn(this.camC.x, this.camC.y);
    const d = fighterById(freedFighters()[this.fi]).def;
    showFighter(this.me, d, Math.floor(this.t / 6), this.skin);
    this.me.setPosition(this.pos.x, this.pos.y - 8).setScale((d.menuScale || 2.4) * 0.26);
    if (this.walk) this.me.setFlipX((this.walk.b.x < this.walk.a.x) !== !!d.facesLeft);
    this.fog.x = Math.sin(this.t / 120) * 4;
    this.ambient(); this.drawMap(); this.atmosphere(); this.drawUI();
  }

  /** The screen layer: the card, the dock, the progress strip, the SPIRITS page, notes and the banner. */
  drawUI() {
    const g = this.ui, p = this.pics, tg = this.top, t = this.t; g.clear(); p.clear(); tg.clear();
    const you = fighterById(freedFighters()[this.fi]).def;
    if (this.step === 'map') {                                             // the region you're in, as a tag under the title
      const G = REGIONS[nodeById(this.sel).region], w = this.txt.place.width + 22;
      slant(g, 10, 41, w, 15, 0x07060e, 0.85, 6); g.fillStyle(G.glow, 1); g.fillRect(14, 55, w - 10, 1); g.fillRect(14, 46, 3, 5);
      this.txt.place.setText(G.name).setColor(hex(G.glow)).setX(22);
    }
    g.fillStyle(0x07060e, 0.75); g.fillRect(VIEW_W - 404, 28, 404, 11); g.fillStyle(ACC, 0.8); g.fillRect(VIEW_W - 404, 39, 404, 1);   // the progress strip
    if (this.step === 'map') {
      slant(g, DOCK.x, DOCK.y, DOCK.w, DOCK.h, 0x07060e, 0.88, 8); g.fillStyle(ACC, 1); g.fillRect(DOCK.x + 8, DOCK.y, DOCK.w - 16, 1);   // the dock
      for (const x of [134, 246]) { g.fillStyle(ACC, 0.4); g.fillRect(DOCK.x + x - 6, DOCK.y + 5, 1, DOCK.h - 10); }
      for (const [img, on] of [[this.supImg, supportSpirit()]]) { const x = img.x, y = img.y; p.fillStyle(0x07060e, 1); p.fillRect(x - 14, y - 14, 28, 28); p.fillStyle(on ? 0x2a2040 : 0x15101f, 1); p.fillRect(x - 13, y - 13, 26, 26); if (!on) { p.fillStyle(0x55506a, 1); p.fillRect(x - 1, y - 6, 2, 12); p.fillRect(x - 6, y - 1, 12, 2); } }
      showFighter(this.youSpr, you, Math.floor(t / 6), this.skin); this.youSpr.setScale((you.menuScale || 2.4) * 0.27);
      const n = nodeById(this.sel), CX = PANEL.x + PANEL.w / 2, col = this.panelColor || ACC;
      panel(g, PANEL.x, PANEL.y, PANEL.w, PANEL.h, col, { lit: true });     // the card
      const bx = CX - BOX / 2, by = PANEL.y + 18;
      p.fillStyle(0x07060e, 1); p.fillRect(bx - 2, by - 2, BOX + 4, BOX + 4); p.fillStyle(col, 1); p.fillRect(bx - 1, by - 1, BOX + 2, BOX + 2);
      p.fillStyle(0x120e22, 1); p.fillRect(bx + 2, by + 2, BOX - 4, BOX - 4);
      for (let q = 0; q < 6; q++) { p.fillStyle(col, 0.07 + (q % 2) * 0.04); p.fillRect(bx + 2, by + 2 + q * 14, BOX - 4, 7); }
      for (const [cx, cy] of [[bx, by], [bx + BOX, by], [bx, by + BOX], [bx + BOX, by + BOX]]) { p.fillStyle(0xffffff, 1); p.fillRect(cx - 2, cy - 2, 4, 4); }
      if (n.kind === 'boss' || n.kind === 'final') { const s = stageById(bossById(n.ref).stage); if (s && s.preview) s.preview(p, bx + 2, by + 2, BOX - 4, BOX - 4); }
      if (n.kind === 'chest') this.drawCacheArt(p, CX, by + BOX / 2, nodeState(n.id) === 'cleared');
      if (n.kind === 'portal') this.drawPortal(p, CX, by + BOX / 2, 30, t, 1, n.look);
      if (n.kind === 'start') { for (let r = 4; r > 0; r--) { p.fillStyle(ACC, 0.12 * r); p.fillCircle(CX, by + BOX / 2, 8 + r * 7); } p.fillStyle(0xe8d8ff, 1); p.fillPoints(Array.from({ length: 10 }, (_, k) => ({ x: CX + Math.cos(-Math.PI / 2 + k * Math.PI / 5) * (k % 2 ? 7 : 17), y: by + BOX / 2 + Math.sin(-Math.PI / 2 + k * Math.PI / 5) * (k % 2 ? 7 : 17) })), true); }
      this.cardImg.setY(by + BOX / 2 + Math.sin(t * 0.06) * 2);
      if (this.cardSpr.visible) { const d = this.cardFighter; showFighter(this.cardSpr, d, Math.floor(t / 6), 0); this.cardSpr.setPosition(CX, by + BOX - 6).setScale((d.menuScale || 2.4) * 0.62); if (nodeState(n.id) === 'cleared') this.cardSpr.clearTint(); else this.cardSpr.setTint(0x4a3a7a); }
      (this.foeList || []).forEach(([id, sk, hollow], i) => {                // who it wears, small in the box's corner
        const s = this.foes[i], d = fighterById(id).def, N = this.foeList.length;
        showFighter(s, d, Math.floor(t / 6) + i * 4, sk); s.setVisible(true).setPosition(bx + BOX - 12 - (N - 1 - i) * 16, by + BOX - 3).setScale((d.menuScale || 2.4) * 0.17).setFlipX(!d.facesLeft);
        if (hollow) s.setTint(0x4a3a7a); else s.clearTint();
      });
      if (this.powerY) {                                                    // the power bars: theirs, yours
        const max = Math.max(this.cardPower, yourPower()) * 1.08, x0 = PANEL.x + 72, w = PANEL.w - 84;
        for (const [k, v, c] of [[0, this.cardPower, col], [1, yourPower(), 0xb48aff]]) { const y = this.powerY + k * 9; g.fillStyle(0x07060e, 1); g.fillRect(x0, y, w, 5); g.fillStyle(c, 1); g.fillRect(x0 + 1, y + 1, Math.max(2, (w - 2) * v / max), 3); }
      }
      for (const [x, y, w] of this.chipBoxes || []) { g.fillStyle(0x07060e, 1); g.fillRoundedRect(x - 1, y - 1, w + 2, 11, 3); g.fillStyle(col, 0.35); g.fillRoundedRect(x, y, w, 9, 3); }
    } else if (this.step === 'spirits') this.drawSpirits(g, p, t);
    else this.drawPrep(g, p, t);
    if (this.note && this.note.t > 0) {                                     // a line about what just happened
      this.note.t--; const a = Math.min(1, this.note.t / 15), x = this.step === 'map' ? 220 : VIEW_W / 2, y = this.step === 'map' ? 292 : 328;
      this.txt.note.setText(this.note.s).setPosition(x, y).setAlpha(a).setVisible(true);
      tg.fillStyle(0x07060e, 0.85 * a); tg.fillRoundedRect(x - this.txt.note.width / 2 - 8, y - 8, this.txt.note.width + 16, 16, 4);
    } else this.txt.note.setVisible(false);
    const B = this.banner;                                                 // the banner: a win, a rescue, a loss, a cache
    if (B && B.t > 0) {
      const a = Math.min(1, B.t / 14, (TIME.banner - B.t + 1) / 8);
      tg.fillStyle(0x07060e, 0.85 * a); tg.fillRect(0, 100, VIEW_W, 84); tg.fillStyle(B.color, a); tg.fillRect(0, 100, VIEW_W, 2); tg.fillRect(0, 182, VIEW_W, 2);
      for (let i = 0; i < 14; i++) { const x = (i * 61 + t * 3) % VIEW_W; tg.fillStyle(B.color, 0.3 * a); tg.fillRect(x, 104 + (i * 23) % 74, 2, 2); }
      this.txt.bHead.setText(B.head).setColor(hex(B.color)).setAlpha(a).setVisible(true).setScale(1 + Math.max(0, B.t - TIME.banner + 12) * 0.04);
      this.txt.bName.setText(B.name).setAlpha(a).setVisible(true); this.txt.bSub.setText(B.sub || '').setAlpha(a).setVisible(true);
      if (B.art != null) { tg.fillStyle(0x07060e, a); tg.fillCircle(VIEW_W / 2, 74, 30); tg.fillStyle(B.color, a); tg.fillCircle(VIEW_W / 2, 74, 28); tg.fillStyle(0x150f26, a); tg.fillCircle(VIEW_W / 2, 74, 25); this.bannerImg.setFrame(B.art).setScale(0.46 * (1 + Math.max(0, B.t - TIME.banner + 14) * 0.03)).setAlpha(a).setVisible(true); }
      else this.bannerImg.setVisible(false);
    } else { this.txt.bHead.setVisible(false); this.txt.bName.setVisible(false); this.txt.bSub.setVisible(false); this.bannerImg.setVisible(false); }
  }

  /** A STAR CACHE big on the card: a chest with a glow (open and empty once taken). */
  drawCacheArt(p, x, y, open) {
    if (!open) for (let r = 4; r > 0; r--) { p.fillStyle(0xffe08a, 0.08 * r); p.fillCircle(x, y, 10 + r * 8); }
    p.fillStyle(0x07060e, 1); p.fillRect(x - 26, y - 10, 52, 34); p.fillStyle(0x8a5228, 1); p.fillRect(x - 24, y - 8, 48, 30);
    p.fillStyle(0xe8b030, 1); p.fillRect(x - 24, y, 48, 4); p.fillRect(x - 5, y - 3, 10, 12); p.fillStyle(0x07060e, 1); p.fillRect(x - 1, y + 2, 2, 4);
    if (open) { p.fillStyle(0x07060e, 1); p.fillRect(x - 26, y - 30, 52, 20); p.fillStyle(0x6a3a1e, 1); p.fillRect(x - 24, y - 28, 48, 16); }
    else { p.fillStyle(0xa8682e, 1); p.fillRect(x - 24, y - 20, 48, 12); p.fillStyle(0xe8b030, 1); p.fillRect(x - 24, y - 20, 48, 2); p.fillStyle(0x07060e, 1); p.fillRect(x - 26, y - 22, 52, 2); }
  }
}

/** A rule line as a short chip ('THE ENEMY IS GIANT' -> 'GIANT'). */
function short(s) {
  return s.replace(/^THE ENEMY'S LIMIT IS CHARGED$/, 'LIMIT READY').replace(/^THE ENEMY IS /, '').replace(/^THE ENEMY /, '').replace(/^A THICK DARKNESS$/, 'DARKNESS').replace(/^A GALE BLOWS ACROSS THE STAGE$/, 'GALE').replace(/^ITEMS FALL FROM THE SKY$/, 'ITEMS')
    .replace(/^THE FLOOR IS POISON$/, 'POISON FLOOR').replace(/GROWS STRONGER AS IT IS HURT/, 'RAGES').replace(/'S LIMIT IS CHARGED/, ' LIMIT READY').replace(/^YOU START AT /, 'YOU START ').replace(/ - (\d+) HP/, ' $1HP')
    .replace(/^SURVIVE FOR (\d+) SECONDS$/, 'SURVIVE $1S').replace(/^AN ALLY FIGHTS BESIDE YOU$/, '+ AN ALLY').replace(/^NO TRICKS. JUST A FIGHT.$/, 'A FAIR FIGHT').replace(/HAS (\d) LIVES/, '$1 LIVES').replace(/^LIMIT READY/, 'LIMIT READY');
}

// the map's drawing, the SPIRITS page and the lands' atmosphere live in their own files; their methods join this class (a clash throws)
for (const Mix of [StoryMap, StorySpirits, StoryAtmos, StoryPrep]) {
  for (const k of Object.getOwnPropertyNames(Mix.prototype)) {
    if (k === 'constructor') continue;
    if (k in StoryScene.prototype) throw new Error('StoryScene: ' + k + ' is defined twice');
    StoryScene.prototype[k] = Mix.prototype[k];
  }
}
// (GRID is the SPIRITS page's grid, re-exported for tests)
export { GRID };
