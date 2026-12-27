// DON ELMUENO's cinema (copied onto ElmuenoBossStage at the bottom of elmuenoBossStage.js; a name used twice throws):
// the intro (THE LAST HARVEST: he's hoeing his milpa at dusk when you arrive), the three changes between acts (with a
// player watching: cutscenes MatchScene plays through `cutStep` / `skipCut`; in the sim the change just happens), his
// death (bittersweet: the crown cracks, the neon goes out, his bones turn white again and he drifts away as marigold
// petals, leaving his sombrero), his gloat (a zapateado), and the screen layer (letterbox, subtitles, sound words, the
// world label). Lines in his voice: Spanish where it's natural, English for the rest.
import { sfx } from '../audio/sfx.js';
import { playMusic, stopMusic, duckMusic } from '../audio/music.js';
import { BossArena } from './bossBase.js';
import { INK, P, ACTS } from './elmuenoBossStage.js';
import { VIEW_W } from '../config.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3);
// the intro's length (frames of entrance) and its beats (fractions of it)
const INTRO = { n: 460, hoe: 0.34, look: 0.38, l1: 0.4, l2: 0.6, draw: 0.76, l3: 0.8 };
// the act changes: their lengths and beats (frames)
const CUTS = {
  ofrenda: { n: 430, walk: 40, kneel: 150, light: 190, night: 250, flash: 320, rise: 340, l: [[4, '...AY. MIS HUESOS. MY OLD BONES.'], [160, 'THEY STILL SET A PLATE FOR ME... THEY STILL REMEMBER.'], [345, '¡AHORA SI! LET\'S DANCE, AMIGO!']] },
  bridge: { n: 380, slam: 40, flash: 110, lasso: 250, l: [[4, 'THE FIESTA\'S OVER, AMIGO.'], [150, 'THE MARIGOLDS SHOW THE DEAD THE WAY HOME...'], [250, '...AND I\'LL SHOW YOU THE WAY DOWN.']] },
  mictlan: { n: 470, crack: 60, fall: 120, black: 170, light: [190, 280], cape: 290, crown: 320, daggers: 350, roar: 400, l: [[6, 'NO... NOT YET. I\'M NOT DONE.'], [300, 'YOU CAME FOR THE HARVEST...'], [370, 'THEN REAP WHAT LIES BELOW. ¡SOY EL SEÑOR DEL MICTLAN!']] },
};
// his death: its length, when his bones turn white, when he starts to drift away, his lines
const DIE = { len: 470, white: 120, rise: 300, gone: 420, lines: [[20, '...AY. THE CROWN... IT\'S SO HEAVY.'], [150, '...HAH. YOU FIGHT LIKE MY GRANDSON.'], [250, 'GRACIAS, AMIGO. I\'D FORGOTTEN HOW GOOD IT FEELS... TO BE REMEMBERED.'], [360, 'TELL THEM... I MADE IT HOME.']] };
// the letterbox's bar height
const BARS = 30;

/** DON ELMUENO's cinema (mixed into ElmuenoBossStage). */
export class ElmuenoCinema {
  /** A line in the letterbox for `life` frames. */
  say(text, who = 'DON ELMUENO', life = 110, col = '#ff9a1a') { this.sub = { text, who, t: 0, life, col }; }
  /** Starts a cutscene of a kind: everything in flight clears, the letterbox closes in, the camera takes over from where it is. */
  startCut(match, kind, n) {
    const B = this.boss; B.atk = null; this.next = null;
    this.clearFx();
    const cam = match.worldCam || match.cameras.main;
    this.cut = { kind, t: 0, n, once: new Set() };
    this.ccam = { x: cam.midPoint.x, y: cam.midPoint.y, zoom: cam.zoom }; this.barsOn = true;
  }
  /** The cutscene is over: the letterbox opens, the fight goes on. */
  endCut() { this.cut = null; this.barsOn = false; this.sub = null; this.hatFly = null; }
  /** One frame of whichever cutscene is playing (MatchScene, while `cut` is set). */
  cutStep(match) { this.t++; this.tickFx(); this.actCut(match); }
  /** A fresh press skips the rest of the cutscene playing - straight to its end state. */
  skipCut(match) { this.finishAct(match); }

  // ---------------------------------------------------------------- the acts
  /** Between attacks: is it time for the next act? (with someone watching, a cutscene; else it just happens). */
  actCheck(match) {
    const B = this.boss; if (!B || B.dying || B.atk || this.cut || match.over) return;
    const nx = this.act + 1; if (nx >= ACTS.length || B.hp > B.max * ACTS[nx].at) return;
    if (this.watched) { this.startCut(match, ['', 'ofrenda', 'bridge', 'mictlan'][nx], CUTS[['', 'ofrenda', 'bridge', 'mictlan'][nx]].n); this.cut.to = nx; return; }
    this.goAct(match, nx);
  }
  /** He's in act i now: its world, its ledges, his look; everyone back on their feet at the spawns; his music. */
  goAct(match, i) {
    this.clearFx(); this.fx.minions = []; this.fx.holes = [];
    if (i >= 1) this.world = 'living';
    this.setAct(match, i);
    for (const [n, f] of match.fighters.entries()) { if (!f.alive || f.state === 'respawn') continue; const s = this.spawns[n % this.spawns.length]; f.x = s.x; f.y = s.y - 2; f.vx = 0; f.vy = 0; }
    Object.assign(this.k, { x: 120, y: 0, dir: -1, hidden: false, alpha: 1 });
    this.since = 0; if (this.boss) this.boss.wait = 40;
    if (i === 3 && this.watched) playMusic(match, 'bgm_boss_elmueno_mictlan', 0.6);
    else if (i === 3) this.music = 'bgm_boss_elmueno_mictlan';
  }
  /** The act change is done (or skipped): the new act, his second name card. */
  finishAct(match) {
    const to = this.cut ? this.cut.to : this.act + 1;
    this.endCut(); this.neonK = 1; duckMusic(1);
    if (to !== undefined && to !== this.act) this.goAct(match, to);
    const A = ACTS[this.act];
    this.startCard(match, { name: A.name, title: A.title, tag: A.tag });
  }
  /** One frame of an act change (see `CUTS`). */
  actCut(match) {
    const C2 = this.cut, t = ++C2.t, K = this.k, kind = C2.kind, Q = CUTS[kind];
    const once = (key, at) => t >= at && !C2.once.has(key) && !!C2.once.add(key);
    for (const [at, line] of Q.l) if (t === at) this.say(line, 'DON ELMUENO', 100);
    const j = this.joints();
    if (kind === 'ofrenda') {
      if (t < Q.walk) { this.aim('kneel', 0.1); C2.shot = { x: j.chest.x, y: j.chest.y, zoom: 1.6 }; }
      else if (t < Q.kneel) { this.walkTo(140, 1.2); C2.shot = { x: lerp(K.x, 108, 0.5), y: -50, zoom: 1.5 }; K.dir = -1; }
      else if (t < Q.flash) { this.aim('pray', 0.08); K.dir = -1; C2.shot = { x: 120, y: -40, zoom: 1.85 }; }
      else { this.aim('raise', 0.15); C2.shot = { x: K.x, y: -90, zoom: 1.25 }; }
      if (once('light', Q.light)) { this.candleLit = 1; sfx('flame', 0.8, 1); sfx('ding', 0.6, 0.8); }
      if (t > Q.light && t < Q.flash && t % 3 === 0) match.particles.push({ x: 108 + (Math.random() - 0.5) * 60, y: -20 - Math.random() * 40, vx: (Math.random() - 0.5) * 1.5, vy: -1 - Math.random() * 1.5, life: 50, color: [P.mari, P.mari2, 0xffffff][t % 3], size: 3, drag: 0.98 });
      if (once('night', Q.night)) { this.nightK = 0; sfx('wind', 0.7, 0.8); }
      if (t >= Q.night && t < Q.flash) this.nightK = (t - Q.night) / (Q.flash - Q.night);
      if (once('hat', Q.flash - 20)) { this.hatFly = { x: j.head.x, y: j.head.y - 20, vx: 3, vy: -6, a: 0 }; sfx('whoosh', 0.7, 1); }
      if (once('flash', Q.flash)) { this.flashW = 12; this.nightK = 0; this.candleLit = 0; this.goAct(match, 1); K.x = 140; sfx('bighit', 1, 0.6); sfx('roar', 0.6, 1.4); match.shake(10, 14); this.petalBurst(match, K.x, -60); this.word('¡OLÉ!', '#ff3a9a'); }
      if (t > Q.rise) { this.aim(t % 40 < 20 ? 'raise' : 'stance', 0.15); }
    } else if (kind === 'bridge') {
      if (t < Q.slam) { this.aim('wind', 0.12); C2.shot = { x: j.chest.x, y: j.chest.y - 10, zoom: 1.5 }; }
      else if (t < Q.flash) { this.aim('chop', 0.3); C2.shot = { x: 0, y: -90, zoom: 0.95 }; if (t % 6 === 0) { match.shake(5, 6); sfx('rumble', 0.4, 0.8); } }
      else if (t < Q.lasso) { this.aim('stance', 0.08); C2.shot = { x: K.x, y: -80, zoom: 1.4 }; }
      else { this.aim('spin', 0.15); this.fx.lasso = { kind: 'twirl', x: j.h1.x, y: j.h1.y - 30, r: 26, a: t * 0.5 }; C2.shot = { x: K.x, y: -90, zoom: 1.6 }; }
      if (once('slam', Q.slam)) { sfx('bighit', 1, 0.5); match.shake(14, 20); this.dirt(match, K.x); }
      if (once('flash', Q.flash)) { this.flashW = 12; this.goAct(match, 2); sfx('glass', 1, 0.5); sfx('flame', 1, 0.7); this.petalBurst(match, K.x, -60); this.petalBurst(match, K.x, -100); }
      if (t > Q.flash && t < Q.flash + 60 && t % 2 === 0) match.particles.push({ x: j.chest.x + (Math.random() - 0.5) * 40, y: j.chest.y + (Math.random() - 0.5) * 60, vx: (Math.random() - 0.5) * 2, vy: -2 - Math.random() * 2, life: 30, color: [P.mari, P.mari2, 0xffffff][t % 3], size: 3, drag: 0.96 });
      if (t === Q.lasso) sfx('whip', 0.8, 0.9);
    } else if (kind === 'mictlan') {
      if (t < Q.fall) { this.aim('kneel', 0.08); C2.shot = { x: j.chest.x, y: j.chest.y, zoom: 1.7 }; }
      else if (t < Q.black) { this.aim('kneel', 0.08); C2.shot = { x: 0, y: -60, zoom: 0.9 }; }
      else if (t < Q.roar) { this.aim(t < Q.light[1] ? 'kneel' : 'raise', 0.05); C2.shot = { x: K.x, y: t < Q.light[1] ? -90 : -150, zoom: t < Q.light[1] ? 1.6 : 0.9 }; }
      else { this.aim('roar', 0.15); C2.shot = { x: K.x, y: -150, zoom: 0.85 }; K.p.head = -0.55 + Math.sin(t * 0.9) * 0.05; }
      if (once('crack', Q.crack)) { sfx('glass', 0.8, 0.5); match.shake(8, 10); for (let i = 0; i < 6; i++) this.fx.holes.push({ x1: -280 + i * 100, x2: -240 + i * 100, warn: 999, gone: 0 }); }
      if (once('fall', Q.fall)) { stopMusic(); sfx('rumble', 1, 0.5); match.shake(16, 40); this.fx.holes = []; for (let i = 0; i < 14; i++) this.fx.holes.push({ x1: -280 + i * 40, x2: -240 + i * 40, warn: 0, gone: 999 }); }
      if (t > Q.fall && t < Q.black) { this.blackK = (t - Q.fall) / (Q.black - Q.fall); if (t % 3 === 0) for (let i = 0; i < 3; i++) match.particles.push({ x: K.x + (Math.random() - 0.5) * 80, y: -Math.random() * 20, vx: (Math.random() - 0.5) * 2, vy: -2 - Math.random() * 3, life: 40, color: [0x1a0a20, P.neonP, 0x000000][i], size: 5, drag: 0.97 }); }
      if (once('black', Q.black)) { this.blackK = 1; this.fx.holes = []; this.goAct(match, 3); K.x = 0; this.neonK = 0; this.k.wp = null; this.k.wp2 = null; this.capeK = 0; this.crownK = 0; sfx('bighit', 1, 0.3); }
      if (t > Q.black) this.blackK = Math.max(0, 1 - (t - Q.black) / 30);
      if (t >= Q.light[0] && t <= Q.light[1]) { this.neonK = (t - Q.light[0]) / (Q.light[1] - Q.light[0]); if (t % 12 === 0) sfx('buzz', 0.5, 0.8 + this.neonK); }
      if (once('cape', Q.cape)) { this.capeK = 1; sfx('whoosh', 1, 0.5); }
      if (once('crown', Q.crown)) { this.crownK = 1; sfx('flame', 1, 0.6); sfx('shing', 0.8, 0.5); this.flashW = 6; }
      if (once('dag', Q.daggers)) { this.k.wp = 'dagger'; this.k.wp2 = 'dagger'; sfx('shing', 1, 0.8); sfx('flame', 0.8, 1.2); }
      if (once('roar', Q.roar)) { sfx('roar', 1, 0.5); match.shake(18, 40); playMusic(match, 'bgm_boss_elmueno_mictlan', 0.6); this.word('¡MICTLAN!', '#ff3ab8'); this.petalBurst(match, K.x, -80, true); this.petalBurst(match, K.x, -120, true); }
    }
    if (t >= C2.n) this.finishAct(match);
  }
  /**
   * Keeps him from dying before the last act: a hit can't take him past the next act's line (the act changes instead).
   * Also his little flinches.
   */
  onHurt(match, r, d) {
    const B = this.boss; if (!B) return;
    const nx = this.act + 1;
    if (nx < ACTS.length) B.hp = Math.max(B.hp, B.max * ACTS[nx].at - 1);
    if (r.head && this.dizzy > 0) match.popText({ x: this.core().x, y: this.core().y - 70 }, '¡AY!', '#ffe060');
  }
  /** While dizzy (a missed headbutt / suplex) his head and body take more. */
  hurt() {
    const R = this.baseHurt();
    if (this.dizzy > 0) for (const r of R) r.mult *= 1.5;
    return R;
  }

  // ---------------------------------------------------------------- the intro
  /** A real player's intro: from now on cutscenes play (`watched`); the entrance runs long (`INTRO.n`). */
  startIntro(match) { this.introEnter = INTRO.n; BossArena.prototype.startIntro.call(this, match); this.watched = true; }
  /**
   * THE ENTRANCE (k = 0..1): he's hoeing his milpa at dusk, humming; he stops, leans on the hoe and looks at you
   * - ¿EH? A VISITOR... -, tells you this field is all he has left, then swaps the hoe for his machete: harvest me first.
   */
  introPose(match, k, t, n) {
    this.t++; this.tickFx();
    const K = this.k; K.x = 120; K.y = 0;
    if (k < INTRO.hoe) {
      K.wp = 'hoe'; K.dir = 1; this.aim(Math.floor(t / 34) % 2 ? 'chop' : 'wind', 0.12);
      if (t % 34 === 17) { sfx('land', 0.4, 0.9); this.dirt(match, K.x + 40); }
      if (t % 50 === 10) match.particles.push({ x: K.x - 4, y: -150, vx: 0.5, vy: -0.6, life: 50, color: P.mari2, size: 3, drag: 0.99 });   // humming: a little note of light
    } else if (k < INTRO.draw) { K.wp = 'hoe'; K.dir = -1; this.aim('idle', 0.1); K.p.sw = lerp(K.p.sw, 0.3, 0.1); }
    else { K.wp = 'machete'; K.dir = -1; this.aim('stance', 0.12); }
    if (t === Math.round(INTRO.look * n)) { sfx('ding', 0.5, 1.4); }
    if (t === Math.round(INTRO.l1 * n)) this.say('¿EH? A VISITOR... ON THE NIGHT THE DEAD COME HOME?', 'DON ELMUENO', 110);
    if (t === Math.round(INTRO.l2 * n)) this.say('THIS LITTLE FIELD IS ALL I HAVE LEFT, AMIGO.', 'DON ELMUENO', 100);
    if (t === Math.round(INTRO.draw * n)) { sfx('shing', 1, 0.8); const j = this.joints(); this.arc(j.chest.x, j.chest.y, 50, -1.2, 1.0, P.mari2); }
    if (t === Math.round(INTRO.l3 * n)) this.say('IF YOU WANT IT... YOU\'LL HAVE TO HARVEST ME FIRST.', 'DON ELMUENO', 110);
  }
  /** The freeze frame: on his skull and machete. */
  introAt() { const j = this.joints(); return { x: j.chest.x, y: j.head.y + 30, zoom: 1.45 }; }
  /** The entrance's camera: the field at dusk, then on him working, then close as he turns. */
  introShot(k) { const j = this.joints(); return k < INTRO.hoe ? { x: 60, y: -90, zoom: 1.15 } : k < INTRO.draw ? { x: j.chest.x, y: j.chest.y - 20, zoom: 1.6 } : { x: j.chest.x, y: j.chest.y - 10, zoom: 1.45 }; }
  /** After the intro he stands ready. */
  endIntro() { BossArena.prototype.endIntro.call(this); this.k.wp = 'machete'; this.sub = null; }
  /** The camera for cutscenes and his death (when someone's watching), or the intro's. */
  introCam() {
    const B = this.boss;
    if (!this.cut && B && B.dying && this.watched && this.ccam) {
      const j = this.joints(), w = B.dying < DIE.white ? { x: j.chest.x, y: j.chest.y - 10, zoom: 1.4 } : { x: this.k.x, y: -70, zoom: 1.45 };   // (later: low enough that the sombrero he leaves stays above the HUD)
      this.ccam = { x: lerp(this.ccam.x, w.x, 0.05), y: lerp(this.ccam.y, w.y, 0.05), zoom: lerp(this.ccam.zoom, w.zoom, 0.05) };
      return { ...this.ccam, exact: true };
    }
    if (!this.cut) return BossArena.prototype.introCam.call(this);
    const w = this.cut.shot || { x: 0, y: -120, zoom: 1 };
    this.ccam = { x: lerp(this.ccam.x, w.x, 0.08), y: lerp(this.ccam.y, w.y, 0.08), zoom: lerp(this.ccam.zoom, w.zoom, 0.08) };
    return { ...this.ccam, exact: true };
  }

  // ---------------------------------------------------------------- his death, his gloat
  deathLen() { return DIE.len; }
  /** The death begins: everything stops, the letterbox closes, the camera moves in. */
  onDeath(match) {
    this.clearFx(); this.fx.minions = []; this.cut = null; this.next = null;
    if (this.watched && match) { const cam = match.worldCam || match.cameras.main; this.ccam = { x: cam.midPoint.x, y: cam.midPoint.y, zoom: cam.zoom }; this.barsOn = true; duckMusic(0.4); }
  }
  /**
   * THE LAST HARVEST, again: the LORD staggers, his crown cracks and his daggers gutter out; the neon drains from his
   * bones until they're white again and he's the old farmer in his sombrero, kneeling; marigold light breaks through
   * Mictlan; he thanks you, and drifts up and away as marigold petals - his sombrero left behind on the ground.
   */
  stepDeath(match) {
    const B = this.boss, t = B.dying, K = this.k; K.y = 0; K.hidden = false;
    if (t < DIE.white) { this.aim('kneel', 0.05); K.x += Math.sin(t * 0.8) * 0.6; if (t % 14 === 0) { sfx('glass', 0.4, 0.6 + t / 300); match.shake(3, 5); } if (t === 40) { K.wp = null; K.wp2 = null; sfx('flame', 0.6, 0.5); } this.neonK = Math.max(0, 1 - t / DIE.white); }
    if (t === DIE.white) { this.flashW = 10; K.form = 'farmer'; this.neonK = 1; this.goldK = 0; sfx('ding', 0.8, 0.7); this.petalBurst(match, K.x, -70); }
    if (t > DIE.white) { this.aim('pray', 0.05); this.goldK = Math.min(1, (t - DIE.white) / 80); }
    if (t > DIE.rise) { K.alpha = Math.max(0, 1 - (t - DIE.rise) / (DIE.gone - DIE.rise)); if (t % 2 === 0) { const j = this.joints(); match.particles.push({ x: j.chest.x + (Math.random() - 0.5) * 50, y: j.chest.y + (Math.random() - 0.5) * 80, vx: (Math.random() - 0.5) * 1.2, vy: -1.2 - Math.random() * 1.5, life: 70, color: [P.mari, P.mari2, 0xffffff][t % 3], size: 3, drag: 0.99 }); } }
    if (t === DIE.gone) { this.leftHat = { x: K.x + 14, y: -4 }; K.hidden = true; sfx('ding', 0.6, 1.2); }
    if (this.watched) { for (const [at, line] of DIE.lines) if (t === at) this.say(line, 'DON ELMUENO', 100); }
    else if (t === 150) match.popText({ x: K.x, y: -160 }, 'GRACIAS, AMIGO.', '#ffc23a');
  }
  /** You lost: he dances a zapateado and whoops (¡AJUA!). */
  onGloat(match, t) {
    const K = this.k; Object.assign(K, { hidden: false, alpha: 1 }); K.y = Math.min(0, K.y + 10);
    const s = Math.sin(t * 0.35); this.aim('raise', 0.1); K.p.t1 = 0.3 + s * 0.5; K.p.s1 = K.p.t1 - 0.4; K.p.t2 = -0.2 - s * 0.5; K.p.s2 = K.p.t2 - 0.4;
    K.p.u1 = 2.4 + Math.sin(t * 0.2) * 0.4; K.p.u2 = 2.4 - Math.sin(t * 0.2) * 0.4;
    if (t % 11 === 0) sfx('land', 0.3, 1.4 + (t % 22 ? 0 : 0.2));
    if (t === 12) this.word('¡AJÚA!', '#ff9a1a');
  }

  // ---------------------------------------------------------------- the screen layer
  /** The letterbox, the dusk-to-night / into-the-dark washes, flashes, the world label and indicator, sound words, the subtitle. */
  drawScreen(t) {
    const g = this.uiG; if (!g) return;
    g.clear(); this.whoT.setVisible(false); this.subT.setVisible(false); this.sfxT.setVisible(false); this.worldT.setVisible(false);
    const W = VIEW_W, H = 360;
    if (this.nightK > 0) { g.fillStyle(0x0a0624, 0.6 * this.nightK); g.fillRect(0, 0, W, H); }
    if (this.blackK > 0) { g.fillStyle(0x000000, this.blackK); g.fillRect(0, 0, W, H); }
    if (this.goldK > 0 && this.boss && this.boss.dying) { g.fillStyle(P.mari, 0.15 * this.goldK); g.fillRect(0, 0, W, H); for (let i = 0; i < 6; i++) { g.fillStyle(P.mari2, 0.06 * this.goldK); g.fillTriangle(W / 2 + (i - 2.5) * 90, 0, W / 2 + (i - 2.5) * 90 + 40, 0, W / 2 + (i - 2.5) * 40, H); } }
    if (this.barK > 0.01) { const bh = BARS * this.barK; g.fillStyle(0x000000, 1); g.fillRect(0, 0, W, bh); g.fillRect(0, H - bh, W, bh); for (let x = 0; x < W; x += 24) { g.fillStyle([P.pink, P.mari, P.teal, P.yellow, P.purple][(x / 24) % 5], this.barK); g.fillTriangle(x, bh, x + 24, bh, x + 12, bh + 8 * this.barK); } }   // (papel picado points on the letterbox)
    if (this.flashW > 0) { g.fillStyle(this.world === 'dead' ? 0xc8fff4 : 0xfff0c8, this.flashW / 12 * 0.7); g.fillRect(0, 0, W, H); }
    if (this.worldLabel) {
      const L = this.worldLabel, a = Math.min(1, L.t / 6, (80 - L.t) / 12), col = this.world === 'dead' ? P.teal : P.mari;
      g.fillStyle(0x000000, 0.6 * a); g.fillRect(W / 2 - 150, 52, 300, 30); g.fillStyle(col, a); g.fillRect(W / 2 - 150, 52, 300, 2); g.fillRect(W / 2 - 150, 80, 300, 2);
      this.worldT.setText(L.text + '\n' + L.sub).setColor('#' + col.toString(16).padStart(6, '0')).setPosition(W / 2, 67).setAlpha(a).setAlign('center').setVisible(true);
    } else if (this.boss && this.act > 0 && !this.cut && !this.boss.dying && !this.intro) {
      const col = this.world === 'dead' ? P.teal : P.mari;                                     // which world is showing: a little tab under the bar
      g.fillStyle(0x000000, 0.6); g.fillRect(W / 2 - 46, 43, 92, 12); g.fillStyle(col, 1); g.fillRect(W / 2 - 46, 43, 3, 12);
      this.worldT.setText(this.world === 'dead' ? 'MUERTOS' : 'VIVOS').setColor('#' + col.toString(16).padStart(6, '0')).setPosition(W / 2, 49).setAlpha(1).setVisible(true);
    }
    if (this.wordT) { const Wd = this.wordT, s = 1 + Math.max(0, 6 - Wd.t) * 0.12; this.sfxT.setText(Wd.text).setColor(Wd.col).setScale(s).setPosition(W / 2 + Math.sin(Wd.t * 0.9) * (Wd.t < 10 ? 3 : 0), 104).setAlpha(Wd.t > 30 ? (40 - Wd.t) / 10 : 1).setVisible(true); }
    if (this.sub) {
      const S = this.sub, a = Math.min(1, S.t / 6, (S.life - S.t) / 8), shown = S.text.slice(0, Math.ceil(S.t * 1.6)), y = H - 62;
      g.fillStyle(0x000000, 0.85 * a); g.fillRect(W / 2 - 290, y - 4, 580, 38);
      g.fillStyle(P.mari, a); g.fillRect(W / 2 - 290, y - 4, 3, 38); g.fillStyle(P.pink, a); g.fillRect(W / 2 + 287, y - 4, 3, 38);
      this.whoT.setText(S.who).setColor(S.col).setPosition(W / 2, y).setAlpha(a).setVisible(!!S.who);
      this.subT.setText(shown).setPosition(W / 2, y + 12).setAlpha(a).setVisible(true);
    }
    // the night falling in the ofrenda cut, the candle he lights, his hat flying off, the sombrero left behind
    const fx = this.fxG;
    if (this.candleLit && fx) this.flame(fx, 108, -34, 6, 22, t, P.mari);
    if (this.hatFly && fx) { const Hf = this.hatFly; Hf.vy += 0.3; Hf.x += Hf.vx; Hf.y += Hf.vy; Hf.a += 0.2; if (Hf.y < 40) { fx.fillStyle(INK, 1); fx.fillEllipse(Hf.x, Hf.y, 64, 14); fx.fillStyle(P.straw, 1); fx.fillEllipse(Hf.x, Hf.y, 60, 10); fx.fillRect(Hf.x - 12, Hf.y - 16, 24, 14); } }
    if (this.leftHat && fx) { const L = this.leftHat; fx.fillStyle(INK, 1); fx.fillEllipse(L.x, L.y, 66, 14); fx.fillStyle(P.straw, 1); fx.fillEllipse(L.x, L.y, 62, 10); fx.fillStyle(INK, 1); fx.fillRoundedRect(L.x - 14, L.y - 20, 28, 18, 6); fx.fillStyle(P.straw, 1); fx.fillRoundedRect(L.x - 12, L.y - 18, 24, 15, 5); fx.fillStyle(P.red, 1); fx.fillRect(L.x - 12, L.y - 8, 24, 4); this.marigold(fx, L.x + 10, L.y - 8, 4); }
  }
}
