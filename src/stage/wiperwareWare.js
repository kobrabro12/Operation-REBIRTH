// WIPERWARE.EXE - WIPERWARE's microgames (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js, like
// the cinema and the viruses; a name used twice throws on load). An attack in phases 2 and 3 (`ware` in PATTERN):
// LET'S PLAY A GAME. - his screen opens into a vortex and drinks everyone in (the same pull as ABSORB, wiperwareTV.js);
// inside his screen is a tiny desktop arena (a taskbar floor, two title-bar ledges, his laughing face huge and faint
// behind it), and he plays THREE WarioWare-style MICROGAMES on you, one after another, in a random order - each one
// a single shouted word, a burning fuse and a few seconds:
//   CLOSE!     - pop-up windows with HIS LAUGHING FACE burst open all over the arena: hit every one shut before the fuse
//                burns down (one team goal). Fail = everyone's zapped.
//   CLICK NO!  - DELETE USER? [YES] [NO]: two giant buttons on the floor. Be standing on NO when the fuse runs out -
//                he swaps them (JUST KIDDING.) - once on NORMAL, more on HARD / NIGHTMARE. Wrong button = zapped.
//   DODGE!     - his giant cursors hunt you, lock red and CLICK. Get clicked once and you've failed it.
// Between games a card: his face, the word, 1/3 2/3 3/3; after each, CLEAR! or FAIL! Each microgame you clear takes
// `WARE.win` of his health; clear all three - PERFECT! - and he comes out DAZED (his hurt x1.5, this.dazed). Then he
// spits you back out onto the board. A cutscene starting mid-game (his rage at half health) ends it cleanly.
// The CPU plays too: core() points it at the nearest pop-up / the NO button.
import { VIEW_W, VIEW_H, FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';

// timings (frames, before the difficulty's speed) and numbers: the pull into his screen, the card before each game,
// how long each game plays by difficulty (NORMAL / HARD / NIGHTMARE), the result, the way out; his health taken per
// cleared game (a share of his max), how long PERFECT! leaves him dazed; the zap for failing
export const WARE = {
  pull: 80, inside: 92, card: 70, result: 56, out: 44,
  play: [330, 290, 250],
  win: 0.035, perfect: 240,
  zap: [10, [80, 5, 0.6]],
  // the arena inside his screen: its floor and ledges
  floor: [-240, 240], ledges: [[-205, -85, -92], [85, 205, -92]],
  // CLOSE!: how many pop-ups (by difficulty), their size, where they may open
  close: { n: [5, 6, 8], w: 70, h: 46, area: [-215, 215, -185, -38] },
  // CLICK NO!: how many swaps (by difficulty), the buttons' half-width and where they sit, the last share of the fuse when it stops swapping
  no: { swaps: [1, 2, 3], half: 92, x: 128, lock: 0.22 },
  // DODGE!: cursors (by difficulty), how fast they follow, how long they hunt / lock before a click, the click's reach
  dodge: { n: [1, 2, 3], follow: 0.07, hunt: 62, lock: 26, r: 30, hit: [8, [70, 5.4, 0.7]] },
};
const GAMES = ['close', 'no', 'dodge'];
const WORD = { close: 'CLOSE!', no: 'CLICK NO!', dodge: 'DODGE!' };
const HINT = { close: 'HIT EVERY POP-UP', no: 'STAND ON  NO', dodge: "DON'T GET CLICKED" };
const FACE_LAUGH = 4, FACE_FURY = 3, FACE_SMUG = 2;

/** WIPERWARE.EXE, his microgames (mixed into WiperwareBossStage). */
export class WiperWare {
  /** Makes the layers inside his screen (from draw(), after the heart's - over all of him, under the fighters). */
  wareMakeWorld(s, world) {
    this.wareBgG = s.add.graphics().setVisible(false); world.push(this.wareBgG);
    this.wareFace = s.add.image(0, -150, 'ww_faces', FACE_LAUGH).setScale(5.2).setAlpha(0.13).setVisible(false); world.push(this.wareFace);
    this.wareG = s.add.graphics().setVisible(false); world.push(this.wareG);
  }
  /** Makes the layers in front of the fighters and on the screen (once, the first time he plays). */
  wareMakeTop(match) {
    if (this.wareTopG) return;
    this.wareTopG = match.add.graphics(); match.addWorld(this.wareTopG);
    this.warePops = Array.from({ length: 10 }, () => { const im = match.add.image(0, 0, 'ww_faces', FACE_LAUGH).setScale(0.52).setVisible(false); match.addWorld(im); return im; });
    this.wareUiG = match.add.graphics().setDepth(34);
    this.wareUiFace = match.add.image(0, 0, 'ww_faces', FACE_LAUGH).setScale(2.1).setDepth(35).setVisible(false);
    const T = (size, color, o = {}) => match.add.text(0, 0, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#14040a', strokeThickness: 5, ...o }).setOrigin(0.5).setDepth(36).setVisible(false);
    this.wareTx = { word: T(26, '#ffffff'), hint: T(8, '#ffd0d0', { strokeThickness: 3 }), num: T(9, '#ff5a5a', { strokeThickness: 3 }), big: T(30, '#7dff3a'), q: T(10, '#141418', { strokeThickness: 0 }), yes: T(14, '#ffffff', { strokeThickness: 3 }), no: T(14, '#ffffff', { strokeThickness: 3 }) };
    match.addUI(this.wareUiG, this.wareUiFace, this.wareTx.word, this.wareTx.hint, this.wareTx.num, this.wareTx.big);
    match.addWorld(this.wareTx.q, this.wareTx.yes, this.wareTx.no);
  }

  // ------------------------------------------------------------------ the attack
  /** WIPERWARE.EXE starts: LET'S PLAY A GAME., the vortex opens on his screen. */
  start_ware(match, a) {
    this.clearFx(match);                                                     // (nothing of his last attack left lying on the board)
    this.wareMakeTop(match);
    const T = this.boss ? this.boss.cfg.tier : 0;
    const order = GAMES.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    this.ware = { t: 0, ph: 'pull', tier: Math.max(0, Math.min(2, T)), order, i: -1, game: null, wins: 0, inside: false };
    a.t0 = 0;
    this.setFace('laughing', 400); this.play('lean', { hold: true });
    this.say("LET'S PLAY A GAME.", 36);
    sfx('laugh', 0.7, 0.8); sfx('dialup', 0.4, 1.4); match.shake(6, 20);
  }
  /** One frame of WIPERWARE.EXE: the pull, the three games, the way out. Returns true when it's over. */
  atk_ware(match, a, out) {
    const W = this.ware; if (!W) return true;
    W.t++;
    const live = match.fighters.filter((f) => f.alive && f.state !== 'respawn');
    if (W.ph === 'pull') {                                                   // the vortex drinks everyone into his screen
      const s = this.screenAt(), k = Math.min(1, W.t / WARE.pull), e = k * k;
      this.absorbK = Math.min(1, W.t / 24);
      for (const f of live) {
        if (f.wareFrom === undefined) f.wareFrom = { x: f.x, y: f.y };
        f.x = f.wareFrom.x + (s.x - f.wareFrom.x) * e; f.y = f.wareFrom.y + (s.y + 20 - f.wareFrom.y) * e - Math.sin(k * Math.PI) * 30; f.vx = 0; f.vy = 0;
        if (W.t % 2 === 0) this.pix.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - Math.random() * 40, vx: (s.x - f.x) * 0.04, vy: (s.y - f.y) * 0.04, life: 22, s: 2 + Math.random() * 3, c: [0xffffff, 0xff3a3a, 0x6ad8ff][W.t % 3] });
      }
      if (W.t % 10 === 0) sfx('rumble', 0.4, 0.6 + k);
      if (W.t === WARE.pull) { this.showFighters(match, false); this.flash(0xffffff, 1); sfx('glass', 1, 0.6); match.shake(12, 12); }
      if (W.t >= WARE.inside) this.wareEnter(match, live);
      return false;
    }
    if (W.ph === 'card') {                                                   // the card: his face, the word, n / 3
      if (W.t === 1) { sfx('select', 0.9, 1.2); sfx('laugh', 0.4, 1.3); }
      if (W.t >= this.sp(WARE.card)) { W.ph = 'play'; W.t = 0; this.wareStart(match); }
      return false;
    }
    if (W.ph === 'play') {
      const n = this.wareLen(), G = W.game;
      this['ware_' + G.kind](match, G, W.t, n, out, live);
      const left = n - W.t;
      if (left > 0 && left <= 180 && left % 60 === 0) sfx('clocktick', 0.9, 1.6 - left / 300);
      if (W.t >= n || G.done) { W.ph = 'result'; W.t = 0; this.wareJudge(match, out, live); }
      return false;
    }
    if (W.ph === 'result') {
      if (W.t >= WARE.result) { if (W.i < W.order.length - 1) this.wareNext(match); else { W.ph = 'out'; W.t = 0; this.flash(0xffffff, 1); sfx('glass', 1, 0.5); } }
      return false;
    }
    if (W.ph === 'out') {                                                    // spat back out onto his board
      if (W.t === 8) this.wareLeave(match);
      return W.t >= WARE.out;
    }
    return true;
  }
  /** How long a game plays (the difficulty and the phase make it faster). */
  wareLen() { return this.sp(WARE.play[this.ware.tier]); }
  /** Inside: the desktop arena, everyone on it, the first game's card. */
  wareEnter(match, live) {
    const W = this.ware;
    W.inside = true; this.absorbK = 0;
    this.warePlats = [{ x1: WARE.floor[0], x2: WARE.floor[1], y: 0, solid: true, bottom: 40 }, ...WARE.ledges.map(([x1, x2, y]) => ({ x1, x2, y, solid: false }))];
    this.temps = []; this.layout(match);
    for (const [i, f] of match.fighters.entries()) { delete f.wareFrom; if (!f.alive) continue; const x = [-110, 110, -40, 40][i % 4]; f.x = x; f.y = -4; f.vx = 0; f.vy = 0; }
    this.showFighters(match, true);
    this.play('idle');
    this.wareShow(true);
    this.flash(0xff2a4a, 0.5); sfx('glitch', 0.8, 0.6);
    this.wareNext(match);
  }
  /** The next game's card. */
  wareNext(match) {
    const W = this.ware;
    W.i++; W.ph = 'card'; W.t = 0;
    W.game = { kind: W.order[W.i], done: false, fail: new Set() };
    this.wareClearGame();
  }
  /** A game starts: its pieces. */
  wareStart(match) {
    const W = this.ware, G = W.game, n = this.wareLen();
    if (G.kind === 'close') {
      const C = WARE.close, N = C.n[W.tier], [x1, x2, y1, y2] = C.area;
      G.pops = [];
      for (let i = 0; i < N; i++) {
        let x = 0, y = 0;
        for (let tries = 0; tries < 20; tries++) { x = x1 + Math.random() * (x2 - x1); y = y1 + Math.random() * (y2 - y1); if (G.pops.every((p) => Math.abs(p.x - x) > C.w * 0.8 || Math.abs(p.y - y) > C.h * 0.9)) break; }
        G.pops.push({ x, y, at: i * 5, pop: 0, shut: 0, ph: Math.random() * 6 });
      }
      this.setFace('laughing', n);
    } else if (G.kind === 'no') {
      const N = WARE.no.swaps[W.tier], free = n * (1 - WARE.no.lock);
      G.noSide = Math.random() < 0.5 ? -1 : 1;
      G.swaps = Array.from({ length: N }, (_, i) => Math.round(free * (0.3 + 0.6 * (i + Math.random() * 0.6) / N))).sort((p, q) => p - q);
      G.cur = { x: 0, y: -200 };
      this.setFace('smug', n);
      sfx('popup', 0.9, 0.8);
    } else {
      const D = WARE.dodge;
      G.cursors = Array.from({ length: D.n[W.tier] }, (_, i) => ({ x: (i - (D.n[W.tier] - 1) / 2) * 140, y: -220, t: -i * 18, ph: 'hunt', target: null, clicks: 0, id: null }));
      this.setFace('scanning', n);
    }
  }

  // ------------------------------------------------------------------ the three games
  /** CLOSE!: the pop-ups burst open one after another; the game's won when every one is shut. */
  ware_close(match, G, t) {
    for (const p of G.pops) {
      if (t >= p.at && p.pop < 1 && !p.shut) { p.pop = Math.min(1, p.pop + 0.2); if (p.pop === 0.2) sfx('popup', 0.5, 1.1 + Math.random() * 0.4); }
      if (p.shut) p.shut++;
      if (!p.shut && p.pop >= 1 && (t + Math.floor(p.ph * 10)) % 70 === 0) match.popText({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - 34 }, 'HA', '#ff5a5a');
    }
    if (G.pops.every((p) => p.shut)) G.done = true;
  }
  /** CLICK NO!: the buttons (swapping at their times), his cursor crawling to YES. Judged when the fuse runs out. */
  ware_no(match, G, t, n) {
    if (G.swaps.length && t >= G.swaps[0]) {
      G.swaps.shift(); G.noSide = -G.noSide;
      this.say('JUST KIDDING.', 16); this.setFace('laughing', 60);
      sfx('glitch', 0.8, 1.2); sfx('laugh', 0.5, 1.1); match.shake(5, 8); this.flash(0xff3a3a, 0.25);
    }
    const yesX = -G.noSide * WARE.no.x, k = Math.min(1, t / n);
    G.cur.x += (yesX - G.cur.x) * 0.04; G.cur.y = -200 + 170 * k * k;
  }
  /** DODGE!: each cursor hunts a fighter, locks, CLICKS; anyone under a click has failed. */
  ware_dodge(match, G, t, n, out, live) {
    const D = WARE.dodge, hunt = this.sp(D.hunt), lock = this.sp(D.lock);
    for (const c of G.cursors) {
      c.t++;
      if (c.t < 0) continue;
      if (c.ph === 'hunt') {
        if (!c.target || !c.target.alive) c.target = live.length ? live[Math.floor(Math.random() * live.length)] : null;
        if (c.target) { c.x += (c.target.x - c.x) * D.follow * 1.6; c.y += (c.target.y - 26 - c.y) * D.follow * 1.6; }
        if (c.t >= hunt) { c.ph = 'lock'; c.t = 0; sfx('clocktick', 0.7, 1.8); }
      } else if (c.ph === 'lock') {
        if (c.t >= lock) {
          c.ph = 'click'; c.t = 0; c.clicks++; c.id = this.nid('wclick');
          sfx('menu', 1, 0.6); sfx('bighit', 0.5, 1.4); match.shake(4, 6);
          for (const f of live) if (Math.hypot(f.x - c.x, f.y - 26 - c.y) < D.r + 14) { G.fail.add(f); match.popText({ x: f.x, y: f.y - 70 }, 'CLICKED!', '#ff5a5a'); }
          if (out) out.push(this.bhit(c.id, c.x - D.r, c.y - D.r, c.x + D.r, c.y + D.r, ...D.hit, { radial: true }));
          this.pix.push(...Array.from({ length: 10 }, (_, i) => ({ x: c.x, y: c.y, vx: Math.cos(i * 0.63) * 3, vy: Math.sin(i * 0.63) * 3, life: 18, s: 3, c: 0xff3a3a })));
        }
      } else if (c.t >= 14) { c.ph = 'hunt'; c.t = 0; c.target = null; }
    }
  }
  /** The fuse is out (or the game's won): CLEAR! or FAIL!, the zaps, his health. */
  wareJudge(match, out, live) {
    const W = this.ware, G = W.game;
    let clear;
    if (G.kind === 'close') { clear = G.pops.every((p) => p.shut); if (!clear) for (const f of live) G.fail.add(f); }
    else if (G.kind === 'no') {
      const noX = G.noSide * WARE.no.x;
      for (const f of live) if (Math.abs(f.x - noX) > WARE.no.half) G.fail.add(f);
      clear = G.fail.size === 0;
      this.say(clear ? 'NO?! FINE.' : 'YES! DELETING...', 20);
    } else clear = G.fail.size === 0;
    for (const f of G.fail) if (out && f.alive) out.push(this.bhit(this.nid('wzap'), f.x - 14, f.y - 50, f.x + 14, f.y + 4, ...WARE.zap));
    W.last = clear;
    if (clear) {
      W.wins++;
      const B = this.boss; if (B) { B.hp = Math.max(1, B.hp - B.max * WARE.win); B.flash = 10; }
      this.setFace('furious', 80); sfx('limitready', 0.8, 1); sfx('glitch', 0.6, 0.8);
    } else {
      this.setFace('laughing', 80); sfx('laugh', 0.8, 0.9); sfx('buzz', 0.8, 0.6);
      for (const f of G.fail) if (f.alive) for (let i = 0; i < 10; i++) this.pix.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - Math.random() * 50, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 3, life: 26, s: 3, c: [0xff3a3a, 0xffffff][i % 2] });
    }
    match.shake(clear ? 6 : 10, 10);
  }
  /** Out of his screen: back on the board; PERFECT! leaves him dazed. */
  wareLeave(match) {
    const W = this.ware;
    W.inside = false; this.warePlats = null; this.wareShow(false); this.wareClearGame();
    this.layout(match);
    for (const [i, f] of match.fighters.entries()) { if (!f.alive) continue; const sp = this.spawns[i % this.spawns.length]; f.x = sp.x; f.y = sp.y - 2; f.vx = 0; f.vy = 0; }
    this.play('slump', { hold: W.wins === 3 });
    if (W.wins === 3) { this.dazed = WARE.perfect; this.setFace('corrupted', WARE.perfect); this.say('HOW?! YOU CHEATED.', 30); match.popText({ x: 0, y: -200 }, 'PERFECT!', '#7dff3a'); sfx('ko', 0.6, 1.2); }
    else if (W.wins === 0) { this.setFace('laughing', 120); this.say('GAME OVER. HAHAHA.', 30); }
    else { this.setFace('smug', 90); this.say(W.wins === 2 ? 'LUCKY.' : 'TOO SLOW.', 24); }
    this.ware = null;
  }
  /** Ends WIPERWARE.EXE at once (a cutscene starts, his death): everyone back out on the board. */
  clearWare(match) {
    if (!this.ware) return;
    const inside = this.ware.inside;
    this.ware = null; this.absorbK = 0; this.warePlats = null; this.wareShow(false); this.wareClearGame();
    const M = match || this.match;
    if (M) {
      this.layout(M);
      for (const [i, f] of M.fighters.entries()) { delete f.wareFrom; if (!f.alive) continue; if (inside) { const sp = this.spawns[i % this.spawns.length]; f.x = sp.x; f.y = sp.y - 2; f.vx = 0; f.vy = 0; } }
      this.showFighters(M, true);
    }
  }
  /** The CPU's target inside his screen: the nearest open pop-up, the NO button, or the middle. */
  wareCore() {
    const W = this.ware; if (!W || !W.inside) return null;
    const G = W.game;
    if (W.ph === 'play' && G.kind === 'close') { const p = G.pops.find((q) => !q.shut && q.pop >= 1); if (p) return { x: p.x, y: p.y - 30 }; }
    if (W.ph === 'play' && G.kind === 'no') return { x: G.noSide * WARE.no.x, y: -30 };
    return { x: 0, y: -60 };
  }
  /** A player's hit on a pop-up shuts it (CLOSE!). */
  strikeWare(match, hbs) {
    const W = this.ware; if (!W || W.ph !== 'play' || W.game.kind !== 'close') return;
    const C = WARE.close;
    for (const hb of hbs) {
      if (!hb.owner) continue;
      for (const p of W.game.pops) if (!p.shut && p.pop >= 1 && hb.x1 < p.x + C.w / 2 && hb.x2 > p.x - C.w / 2 && hb.y1 < p.y && hb.y2 > p.y - C.h) {
        p.shut = 1; sfx('menu', 0.7, 1.4 + Math.random() * 0.4);
        match.popText({ x: p.x, y: p.y - C.h - 6 }, 'CLOSED', '#ffffff');
        for (let i = 0; i < 10; i++) match.particles.push({ x: p.x + (Math.random() - 0.5) * C.w, y: p.y - Math.random() * C.h, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2.5, life: 24, color: [0xd4d2ce, 0xd6161e, 0xffffff][i % 3], size: 3, grav: 0.1 });
      }
    }
  }
  /** Clears the last game's pieces. */
  wareClearGame() { if (this.warePops) this.warePops.forEach((im) => im.setVisible(false)); }
  /** Shows / hides the inside-his-screen world layers and the screen layer. */
  wareShow(on) {
    for (const o of [this.wareBgG, this.wareFace, this.wareG]) if (o) o.setVisible(on);
    if (!on) {
      if (this.wareTopG) this.wareTopG.clear(); if (this.wareUiG) this.wareUiG.clear();
      if (this.wareTx) for (const k in this.wareTx) this.wareTx[k].setVisible(false);
      if (this.wareUiFace) this.wareUiFace.setVisible(false);
    }
  }

  // ------------------------------------------------------------------ drawing (from render)
  /** Everything of WIPERWARE.EXE: the vortex is drawn by drawAbsorb; here the arena inside, the game, the cards. */
  drawWare() {
    const W = this.ware; if (!W || !W.inside || !this.wareG) { if (this.wareUiG && !this.ware) this.wareUiG.clear(); return; }
    const t = this.t, bg = this.wareBgG, g = this.wareG, top = this.wareTopG, ui = this.wareUiG, X = this.wareTx;
    bg.clear(); g.clear(); top.clear(); ui.clear();
    for (const k in X) X[k].setVisible(false); this.wareUiFace.setVisible(false);
    // the inside of his screen: a dark CRT, a green grid scrolling, scanlines, his face huge and faint
    bg.fillStyle(0x0a0410, 1); bg.fillRect(-900, -700, 1800, 1100);
    for (let x = -900; x < 900; x += 40) { bg.fillStyle(0x1a3a24, 0.35); bg.fillRect(x + ((t * 0.5) % 40), -700, 1, 1100); }
    for (let y = -700; y < 400; y += 40) { bg.fillStyle(0x1a3a24, 0.35); bg.fillRect(-900, y + ((t * 0.3) % 40), 1800, 1); }
    for (let y = -700; y < 400; y += 3) { bg.fillStyle(0x000000, 0.18); bg.fillRect(-900, y, 1800, 1); }
    this.wareFace.setFrame(W.last === true && W.ph === 'result' ? FACE_FURY : FACE_LAUGH).setAlpha(0.1 + 0.05 * Math.sin(t * 0.1)).setPosition(Math.sin(t * 0.02) * 10, -160);
    // the taskbar floor and the title-bar ledges
    const [f1, f2] = WARE.floor;
    g.fillStyle(0xc8c6c0, 1); g.fillRect(f1, 0, f2 - f1, 22); g.fillStyle(0xffffff, 1); g.fillRect(f1, 0, f2 - f1, 2);
    g.fillStyle(0x8a8882, 1); g.fillRect(f1, 20, f2 - f1, 2);
    g.fillStyle(0x2a8a3a, 1); g.fillRect(f1 + 4, 4, 54, 14); g.fillStyle(0xffffff, 1); g.fillRect(f1 + 8, 8, 6, 6);
    g.fillStyle(0xa8a6a0, 1); g.fillRect(f2 - 52, 4, 48, 14);
    for (const [x1, x2, y] of WARE.ledges) {
      g.fillStyle(0x9e1018, 1); g.fillRect(x1, y, x2 - x1, 12); g.fillStyle(0xff5a5a, 1); g.fillRect(x1, y, x2 - x1, 2);
      g.fillStyle(0xd4d2ce, 1); g.fillRect(x2 - 12, y + 2, 9, 8); g.fillStyle(0x9e1018, 1); g.fillRect(x2 - 10, y + 5, 5, 2);
    }
    const G = W.game, n = this.wareLen();
    if (W.ph === 'play' || W.ph === 'result') this['wareDraw_' + G.kind](g, top, G, W.t, n);
    // the screen layer: the card, the fuse, the result
    if (W.ph === 'card') {
      const k = Math.min(1, W.t / 14), sh = Math.sin(t * 0.8) * (1 - k) * 6;
      ui.fillStyle(0x000000, 0.55); ui.fillRect(0, 0, VIEW_W, VIEW_H);
      for (let i = -2; i < 14; i++) { ui.fillStyle(i % 2 ? 0x9e1018 : 0x14040a, 0.95); ui.fillPoints([{ x: i * 60 - ((t * 4) % 120), y: VIEW_H / 2 - 58 }, { x: i * 60 + 60 - ((t * 4) % 120), y: VIEW_H / 2 - 58 }, { x: i * 60 + 30 - ((t * 4) % 120), y: VIEW_H / 2 + 58 }, { x: i * 60 - 30 - ((t * 4) % 120), y: VIEW_H / 2 + 58 }], true); }
      this.wareUiFace.setVisible(true).setFrame(Math.floor(t / 6) % 2 ? FACE_LAUGH : FACE_SMUG).setPosition(VIEW_W * 0.22, VIEW_H / 2 + Math.sin(t * 0.4) * 3).setScale(1.6 + 0.5 * k);
      X.word.setVisible(true).setText(WORD[G.kind]).setPosition(VIEW_W * 0.6 + sh, VIEW_H / 2 - 6).setScale(0.4 + 0.6 * k + (k >= 1 ? 0.04 * Math.sin(t * 0.5) : 0));
      X.hint.setVisible(true).setText(HINT[G.kind]).setPosition(VIEW_W * 0.6, VIEW_H / 2 + 28);
      X.num.setVisible(true).setText('WIPERWARE.EXE   ' + (W.i + 1) + ' / 3').setPosition(VIEW_W / 2, VIEW_H / 2 - 74);
    }
    if (W.ph === 'play') {                                                    // the fuse: a bomb, a burning cord shortening, a spark
      const k = 1 - W.t / n, x0 = 46, x1 = x0 + (VIEW_W - 92) * k, y = VIEW_H - 22;
      ui.fillStyle(0x14040a, 0.85); ui.fillRect(24, y - 12, VIEW_W - 48, 24);
      ui.fillStyle(0x1d1c22, 1); ui.fillCircle(32, y, 11); ui.fillStyle(0x4a4a52, 1); ui.fillCircle(29, y - 3, 3);
      ui.fillStyle(0xd0a03c, 1); ui.fillRect(x0, y - 2, Math.max(0, x1 - x0), 4);
      for (let i = 0; i < 5; i++) { ui.fillStyle([0xffffff, 0xffd040, 0xff5a2a][i % 3], 1); ui.fillRect(x1 + (Math.random() - 0.5) * 10, y + (Math.random() - 0.5) * 10, 3, 3); }
      X.num.setVisible(true).setText(WORD[G.kind]).setPosition(VIEW_W / 2, 22).setScale(1);
    }
    if (W.ph === 'result') {
      const k = Math.min(1, W.t / 10);
      X.big.setVisible(true).setText(W.last ? 'CLEAR!' : 'FAIL!').setColor(W.last ? '#7dff3a' : '#ff3a3a').setPosition(VIEW_W / 2, VIEW_H / 2 - 20).setScale(0.5 + 0.5 * k + 0.05 * Math.sin(t * 0.6));
      X.num.setVisible(true).setText(W.last ? '-' + Math.round(WARE.win * 100) + '% WIPERWARE' : 'HAHAHAHA').setPosition(VIEW_W / 2, VIEW_H / 2 + 14).setScale(1);
    }
  }
  /** CLOSE!'s pop-ups: grey windows with his laughing face in them, bobbing; shut ones shrink away. */
  wareDraw_close(g, top, G, t) {
    const C = WARE.close;
    G.pops.forEach((p, i) => {
      const im = this.warePops[i]; if (!im) return;
      const s = p.shut ? Math.max(0, 1 - p.shut / 8) : p.pop, bob = Math.sin(t * 0.15 + p.ph) * 2;
      if (s <= 0) { im.setVisible(false); return; }
      const w = C.w * s, h = C.h * s, x = p.x - w / 2, y = p.y - h + bob;
      top.fillStyle(0x14040a, 0.5); top.fillRect(x + 3, y + 3, w, h);
      top.fillStyle(0xd4d2ce, 1); top.fillRect(x, y, w, h);
      top.fillStyle(0x9e1018, 1); top.fillRect(x + 2, y + 2, w - 4, 9 * s);
      top.fillStyle(0xd4d2ce, 1); top.fillRect(x + w - 11 * s, y + 3, 7 * s, 7 * s); top.fillStyle(0x14040a, 1); top.fillRect(x + w - 9 * s, y + 6, 3 * s, 1);
      top.fillStyle(0x0a0410, 1); top.fillRect(x + 4, y + 13 * s, w - 8, h - 17 * s);
      im.setVisible(true).setFrame(Math.floor((t + i * 7) / 8) % 2 ? FACE_LAUGH : FACE_SMUG).setPosition(p.x, y + 13 * s + (h - 17 * s) / 2).setScale(0.42 * s);
    });
  }
  /** CLICK NO!'s dialog: DELETE USER?, the two buttons on the floor (NO green, YES red), his cursor. */
  wareDraw_no(g, top, G, t, n) {
    const X = this.wareTx, noX = G.noSide * WARE.no.x, yesX = -noX, hw = WARE.no.half;
    top.fillStyle(0xd4d2ce, 1); top.fillRect(-120, -230, 240, 44); top.fillStyle(0x9e1018, 1); top.fillRect(-118, -228, 236, 10);
    X.q.setVisible(true).setText('DELETE USER?').setPosition(0, -203);
    for (const [x, col, txt, key] of [[noX, 0x2a9a3a, 'NO', 'no'], [yesX, 0xc4141c, 'YES', 'yes']]) {
      const pulse = 0.85 + 0.15 * Math.sin(t * 0.3);
      top.fillStyle(col, 0.35 * pulse); top.fillRect(x - hw, -60, hw * 2, 60);
      top.fillStyle(col, 1); top.fillRect(x - hw, -6, hw * 2, 6);
      top.lineStyle(2, col, 1); top.strokeRect(x - hw, -60, hw * 2, 60);
      X[key].setVisible(true).setText(txt).setPosition(x, -76);
    }
    this.drawCursor(top, G.cur.x, G.cur.y, 1.3);
  }
  /** DODGE!'s cursors: white arrows hunting, red and shaking when locked, a ring when they click. */
  wareDraw_dodge(g, top, G) {
    const D = WARE.dodge;
    for (const c of G.cursors) {
      if (c.t < 0 && c.ph === 'hunt') continue;
      const locked = c.ph === 'lock', sh = locked ? (Math.random() - 0.5) * 3 : 0;
      if (locked) { top.lineStyle(2, 0xff3a3a, 0.5 + 0.5 * (c.t / this.sp(D.lock))); top.strokeCircle(c.x, c.y, D.r * (1.6 - 0.6 * c.t / this.sp(D.lock))); }
      if (c.ph === 'click') { top.lineStyle(3, 0xffffff, 1 - c.t / 14); top.strokeCircle(c.x, c.y, D.r + c.t * 3); }
      this.drawCursor(top, c.x + sh, c.y + sh, locked || c.ph === 'click' ? 1.5 : 1.25);
    }
  }
}
