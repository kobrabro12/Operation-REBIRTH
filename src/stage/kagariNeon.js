// KAGARI's NEON MASK and his RIVAL fights (THE NEON ROOFTOP, kagariBossStage.js).
//
// The lore: on the night of the Starfall a devil was born in the city's neon - THE NEON DEVIL. It ate VANTA's city
// grid for eleven minutes and lit every dead sign in GNASH's arcade district. KAGARI hunted it and sealed most of it
// into a mask; the rest of it hid in VANTA's shard blades and GNASH's axe. So when one of them climbs his roof:
//   - the city blazes with more neon signs (kanji signs in the skyline, tubes on the roof, the billboard shows them);
//   - a dialogue cutscene (only with a player watching) - the NEON mask tears itself off his belt onto his face;
//   - NEON RESONANCE for 30 s (`RES`): he's forced into the NEON mask, the mask strains toward its missing piece (a
//     flickering tether to you) so he's easier to hurt (x`RES.hurt`), and the roof's neon burns brighter;
//   - THE NEON mask: RAY (neon bolts off his blade), LANCE (a beam from the blade tip that sweeps down the roof) and
//     OVERDRIVE (`ODRV`): he charges a giant beam, speaks in Japanese, waits a second - then fires. Anyone in front of
//     him on the roof is KO'd outright. Dodge it behind him, on a ledge or high in the air.
// After the resonance NEON joins his swap pool (`neonOn`).
// This class's methods are copied onto KagariBossStage (the loop at the bottom of kagariBossStage.js; a name clash throws).

import { sfx } from '../audio/sfx.js';
import { FONT, VIEW_W } from '../config.js';

const lerp = (a, b, k) => a + (b - a) * k;

// the fighters who carry a piece of the NEON DEVIL: their name and their neon (main, second)
export const RIVALS = {
  vanta: { name: 'VANTA', cols: [0x3af0ff, 0xff3ab8] },
  gnash: { name: 'GNASH', cols: [0xc8ff3a, 0xff2a9a] },
  // NULL is no NEON rival: his apprentice, back on the roof - only the talk (`talk`), no resonance, no NEON mask
  null: { name: 'NULL', cols: [0xa060ff, 0xd8b8ff], talk: true },
};
// NEON RESONANCE: how long it lasts (frames), when his OVERDRIVE comes, how much more every hit on him does
const RES = { len: 1800, superAt: 960, hurt: 1.35, at: 1 };
// RAY: wind-up, how many bolts, frames between them, their speed, size and hit
const RAY = { wind: 16, n: 3, every: 10, speed: 9, r: 9, hit: [8, [30, 5, 0.6]] };
// LANCE: aim frames, sweep frames, the beam's half-width, its reach and hit
const LANCE = { aim: 30, sweep: 50, w: 10, reach: 440, hit: [10, [40, 5.4, 0.7]] };
// OVERDRIVE: charge frames, the second of silence, beam frames, the top of the kill zone (just under the ledges), recovery
const ODRV = { charge: 150, wait: 60, fire: 40, top: -110, rest: 80, tired: 1.5 };
// the rival cutscene's beats (frames)
const NCUT = { n: 820, off: 600, cutin: 640, on: 672, last: 700 };
// the Japanese font: the pixel font has no CJK glyphs
const JP_FONT = '"Hiragino Sans","Yu Gothic","Meiryo","Noto Sans CJK JP","Noto Sans JP","MS Gothic",sans-serif';
// what they say: [at, who ('K' = KAGARI, 'R' = the rival), line]
const LINES = {
  vanta: [[20, 'K', '...THAT BLADE. CYAN AND PINK.'], [130, 'R', 'YOU\'RE THE HUNTER. THE ONE WHO TOOK THE LIGHTS.'],
    [250, 'K', 'ELEVEN MINUTES YOUR CITY WENT DARK. THAT WAS NO BLACKOUT - A DEVIL WAS EATING YOUR GRID.'],
    [380, 'K', 'I CAUGHT MOST OF IT. THE REST HID IN YOUR SHARD.'], [480, 'R', 'THEN IT\'S MINE NOW.'],
    [560, 'K', 'IT WANTS TO GO HOME. LET\'S SEE WHO IT CHOOSES.']],
  gnash: [[20, 'K', 'THE ARCADE KID. YOUR SIGNS STILL BUZZ AT NIGHT?'], [130, 'R', 'EVERY ONE OF \'EM LIT UP THE NIGHT THE STAR FELL. DEAD TUBES. NO POWER.'],
    [250, 'K', 'THAT WAS THE NEON DEVIL, WAKING UP. I SEALED MOST OF IT IN A MASK.'],
    [380, 'K', 'THE PIECE IT LEFT IN YOUR AXE... IT\'S BEEN CALLING ALL NIGHT.'], [480, 'R', 'THEN COME TAKE IT, MASK MAN.'],
    [560, 'K', 'THIRTY SECONDS. THAT\'S ALL IT LETS ME HOLD IT.']],
  null: [[20, 'K', '...LATE. YOU WERE ALWAYS LATE.'], [130, 'R', 'YOU\'RE STILL WEARING THE FOURTH ONE.'],
    [240, 'K', 'SOMEBODY HAS TO. THE HOOK\'S STILL EMPTY, KID. I NEVER HUNG ANYTHING ON IT.'],
    [370, 'R', 'IF IT TAKES YOU AGAIN, I CUT YOU FREE AGAIN.'], [470, 'K', 'THAT\'S WHY I TAUGHT YOU THE CLICK.'],
    [560, 'K', 'BOW, THEN. LET\'S SEE IF YOU STILL REMEMBER IT.']],
};
// the kanji signs in the skyline (city layer): text, x, y
const CITY_SIGNS = [['ネ\nオ\nン', -300, -150], ['電\n光', -120, -175], ['悪\n魔', 60, -160], ['狩\n人', 230, -170], ['夜\n街', 380, -140]];

/** Which rival (an id of RIVALS) a list of fighter ids holds, or null. */
export function rivalIn(ids) { return (ids || []).find((id) => RIVALS[id]) || null; }

/** KAGARI's NEON mask, its moves and the rival fights against VANTA / GNASH - copied onto KagariBossStage. */
export class KagariNeon {
  // ---------------------------------------------------------------- setup
  /** draw(): reads the boss fight's picks (fighters aren't made yet) so the stage can blaze with neon from the first frame. */
  neonDraw(world, bg) {
    const s = this.scene, pick = s && s.bossFight && s.bossFight.setup && s.bossFight.setup.picks;
    this.rival = rivalIn(pick);
    this.neonG = s.add.graphics(); world.push(this.neonG);
    this.cityNeon = s.add.graphics().setScrollFactor(0.3).setPosition(320, 270); bg.push(this.cityNeon);
    this.neonK = 0;
  }
  /** makeBoss(): confirms the rival from the fighters really in the match, makes the city's kanji signs, the Japanese text and the resonance meter. */
  neonSetup(match) {
    this.rival = rivalIn(match.fighters.map((f) => f.def.id)) || null;
    this.res = null; this.neonDone = false; this.neonOn = false; this.odFired = false; this.nShots = []; this.lance = null; this.od = null; this.jp = null; this.tired = 0;
    const T = (size, col, stroke) => match.add.text(0, 0, '', { fontFamily: JP_FONT, fontSize: size + 'px', color: col, stroke, strokeThickness: Math.max(3, size / 7) }).setOrigin(0.5).setDepth(29).setVisible(false);
    this.jpGhost = T(46, '#3af0ff', '#07060c'); this.jpT = T(46, '#ffffff', '#ff3ab8');
    this.resT = match.add.text(VIEW_W / 2, 58, 'NEON RESONANCE', { fontFamily: FONT, fontSize: '7px', color: '#ffffff', stroke: '#07060c', strokeThickness: 3 }).setOrigin(0.5).setDepth(29).setVisible(false);
    match.addUI(this.jpGhost, this.jpT, this.resT);
    if (!this.neonRival()) return;
    const R = RIVALS[this.rival];
    this.citySigns = CITY_SIGNS.map(([txt, x, y], i) => {
      const c = '#' + (i % 2 ? R.cols[1] : R.cols[0]).toString(16).padStart(6, '0');
      const t = match.add.text(320 + x, 270 + y, txt, { fontFamily: JP_FONT, fontSize: '15px', color: '#ffffff', stroke: c, strokeThickness: 4, align: 'center', lineSpacing: -2 }).setOrigin(0.5, 0).setScrollFactor(0.3);
      match.addBg(t); return t;
    });
  }
  /** True on a NEON rival's roof (VANTA / GNASH - not NULL, who only talks). */
  neonRival() { return !!this.rival && !RIVALS[this.rival].talk; }
  /** Clears the NEON mask's effects (before a cutscene, the change or his death). */
  neonClear() { this.nShots = []; this.lance = null; this.od = null; this.jp = null; this.tired = 0; }

  // ---------------------------------------------------------------- the rival cutscene + NEON RESONANCE
  /** Between attacks (cineCheck): a rival fight starts with the NEON cutscene (just the change in the sim). Returns true if it took over. */
  neonCheck(match) {
    const B = this.boss;
    if (!this.rival || this.neonDone || this.res || B.t < RES.at || this.k.form !== 'man') return false;
    this.neonDone = true;
    if (RIVALS[this.rival].talk && !this.watched) return false;                                   // (NULL: only the talk - nothing to do in the sim)
    if (this.watched) { this.startCut(match, 'neon', NCUT.n); this.cut.rf = match.fighters.find((f) => f.def.id === this.rival); return true; }
    this.neonNow(match); return true;
  }
  /** The rival fighter (for the tether and the camera). */
  rivalF(match) { return match.fighters.find((f) => f.def.id === this.rival && f.alive); }
  /**
   * One frame of the rival cutscene (cutStep): the camera cuts between him and you as you talk about the night the
   * star fell; then the NEON mask tears itself off his belt and flies to his face - the cut-in - KOI. (COME.)
   */
  neonStep(match) {
    const C2 = this.cut, t = ++C2.t, K = this.k, j = this.joints(), R = RIVALS[this.rival], rf = C2.rf;
    const once = (key, at) => t >= at && !C2.once.has(key) && !!C2.once.add(key);
    this.t++; this.tickFx(); K.y = 0; if (rf) this.faceTo(rf);
    for (const [at, who, line] of LINES[this.rival]) if (once('l' + at, at)) {
      C2.who = who; this.say(line, who === 'K' ? 'KAGARI' : R.name, 105, who === 'K' ? '#ff4a5a' : '#' + R.cols[0].toString(16).padStart(6, '0'));
    }
    const close = C2.who === 'R' && rf ? { x: rf.x, y: rf.y - 40, zoom: 1.9 } : { x: j.head.x - K.dir * 10, y: j.head.y + 10, zoom: 1.9 };
    if (t < NCUT.off) { C2.shot = close; this.aim(C2.who === 'K' ? 'stance' : 'idle', 0.06); }
    else if (t < NCUT.on) { C2.shot = { x: j.hip.x, y: j.hip.y - 20, zoom: 1.7 }; this.aim('mask', 0.1); }
    else { C2.shot = { x: K.x, y: -90, zoom: 1.3 }; this.aim('stance', 0.08); }
    const talk = RIVALS[this.rival].talk;
    if (talk) { if (t >= NCUT.off) this.endNeonCut(match); return; }                          // (NULL: the talk is all of it)
    if (once('off', NCUT.off)) { K.mask = null; this.belt = 1; sfx('glass', 0.7, 1.4); sfx('buzz', 0.8, 0.8); this.word('BZZZT!', '#' + R.cols[0].toString(16).padStart(6, '0')); }
    if (t > NCUT.off && t < NCUT.on) { this.held = 'neon'; if (t % 3 === 0) match.particles.push({ x: j.h2.x, y: j.h2.y - 6, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, life: 18, color: R.cols[t % 2], size: 2, drag: 0.92 }); }
    if (once('cutin', NCUT.cutin)) { this.cutin = { m: 'neon', t: 0 }; sfx('shing', 1, 0.6); sfx('laser', 0.6, 1.4); }
    if (once('on', NCUT.on)) { this.held = null; this.neonNow(match, true); this.impact(j.head.x, j.head.y); }
    if (once('koi', NCUT.last)) { this.jp = { text: '来い。', t: 0, life: 90 }; this.say('KOI. - COME.', 'KAGARI', 90); }
    if (t >= C2.n) this.endNeonCut(match);
  }
  /** The rival cutscene is over (or skipped): he's in the NEON mask and the resonance runs. */
  endNeonCut(match) { this.held = null; if (!this.res && !RIVALS[this.rival].talk) this.neonNow(match); this.endCut(); if (this.boss) this.boss.wait = 30; }
  /** He's in the NEON mask and NEON RESONANCE begins (30 s). */
  neonNow(match, loud = true) {
    const K = this.k; K.mask = 'neon'; this.since = 0; this.odFired = false;
    this.res = { t: 0 };
    if (loud) { sfx('bighit', 0.8, 0.8); sfx('laser', 0.8, 0.7); match.shake(10, 20); this.word('NEON RESONANCE!', '#3af0ff'); }
    const j = this.joints(), R = RIVALS[this.rival] || RIVALS.vanta;
    for (let i = 0; i < 30; i++) { const q = i / 30 * Math.PI * 2; match.particles.push({ x: j.head.x, y: j.head.y, vx: Math.cos(q) * 5, vy: Math.sin(q) * 5, life: 26, color: R.cols[i % 2], size: 3, drag: 0.9 }); }
  }
  /** Ends the resonance: the mask goes quiet, he'll swap out of it, and NEON joins his swap pool. `quiet` = no line (the kaiju change cut it short). */
  endRes(match, quiet) {
    this.res = null; this.neonOn = true; this.since = 3;
    if (!quiet) { this.say('...IT\'S QUIET AGAIN. FOR NOW.', 'KAGARI', 90); sfx('buzz', 0.6, 0.5); this.word('OVERLOAD!', '#ff3ab8'); match.shake(6, 12); }
  }
  /** One frame of the resonance (from step): the timer, the roof's neon swelling, the tether sparking. */
  stepRes(match) {
    this.neonK = lerp(this.neonK || 0, this.res ? 1 : this.neonRival() ? 0.35 : 0, 0.04);
    if (this.tired > 0) this.tired--;
    const Q = this.res; if (!Q) return;
    if (this.k.form !== 'man' || (this.boss && this.boss.dying)) { this.endRes(match, true); return; }
    Q.t++;
    if (Q.t % 90 === 0) sfx('buzz', 0.25, 1 + Math.random() * 0.3);
    if (Q.t >= RES.len && !(this.boss.atk && this.boss.atk.name === 'overdrive')) this.endRes(match);
  }
  /** His hurt regions with the resonance (x`RES.hurt`) and the OVERDRIVE's spent recovery (x`ODRV.tired`) applied. */
  neonHurt(list) {
    const m = (this.res ? RES.hurt : 1) * (this.tired > 0 ? ODRV.tired : 1);
    return m === 1 ? list : list.map((r) => ({ ...r, mult: r.mult * m }));
  }
  /** His moves while in the NEON mask (or null if he isn't): OVERDRIVE once the resonance reaches `RES.superAt` (once per wear outside it). */
  neonPattern() {
    if (this.k.form !== 'man') return null;
    if (this.res) return !this.odFired && this.res.t >= RES.superAt ? ['overdrive'] : ['ray', 'lance', 'ray', 'iai'];
    if (this.k.mask === 'neon' && this.since < 3) return this.odFired ? ['ray', 'lance', 'iai'] : ['ray', 'lance', 'iai', 'overdrive'];
    return null;
  }

  // ---------------------------------------------------------------- the NEON mask's moves
  start_ray() { this.countUp('ray'); }
  /** RAY: he points the blade and fires neon bolts off its tip at you, three in a row. */
  atk_ray(match, a) {
    const K = this.k, t = a.t, w = this.sp(RAY.wind), R = RIVALS[this.rival] || RIVALS.vanta;
    if (t === 1) { this.faceTo(this.nearest(match, K.x)); sfx('buzz', 0.5, 1.6); a.n = 0; }
    this.aim('throw', 0.2); K.p.sw = lerp(K.p.sw, Math.PI / 2 - 0.2, 0.3);
    if (t < w) { const j = this.joints(); if (t % 3 === 0) match.particles.push({ x: j.tip.x, y: j.tip.y, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, life: 10, color: R.cols[t % 2], size: 2 }); return false; }
    if ((t - w) % this.sp(RAY.every) === 0 && a.n < RAY.n) {
      const tg = this.nearest(match, K.x), j = this.joints(); this.faceTo(tg);
      const dx = (tg ? tg.x : j.tip.x + K.dir * 200) - j.tip.x, dy = (tg ? tg.y - 26 : j.tip.y) - j.tip.y, L = Math.hypot(dx, dy) || 1;
      this.nShots.push({ x: j.tip.x, y: j.tip.y, vx: dx / L * RAY.speed, vy: dy / L * RAY.speed, life: 90, id: this.sid('ray'), c: R.cols[a.n % 2] });
      a.n++; sfx('laser', 0.6, 1.8); this.nudge(-2);
    }
    return t > w + RAY.n * this.sp(RAY.every) + 18;
  }
  start_lance() { this.countUp('lance'); }
  /** LANCE: he raises the blade high, a thin aim line runs off its tip - then a neon beam pours from it and he sweeps it down along the roof in front of him. */
  atk_lance(match, a, out) {
    const K = this.k, t = a.t, w = this.sp(LANCE.aim);
    if (t === 1) { this.faceTo(this.nearest(match, K.x)); sfx('buzz', 0.6, 0.9); }
    const a0 = Math.PI / 2 - 0.9, a1 = Math.PI / 2 + 0.55;                                   // blade angle: up-forward -> down-forward
    this.aim('throw', 0.2);
    if (t < w) { K.p.sw = lerp(K.p.sw, a0, 0.25); this.lance = { on: false, k: t / w }; return false; }
    if (t === w) { sfx('laser', 1, 0.6); match.shake(5, 10); }
    const k = (t - w) / LANCE.sweep;
    if (k <= 1) {
      K.p.sw = lerp(a0, a1, k * k * (3 - 2 * k)); this.lance = { on: true, k: 1 };
      for (const p of this.lancePts()) out.push(this.bhit('lance' + a.id, p.x - LANCE.w, p.y - LANCE.w, p.x + LANCE.w, p.y + LANCE.w, ...LANCE.hit, { dirX: K.dir }));
      return false;
    }
    this.lance = null; this.aim('stance', 0.1);
    return t > w + LANCE.sweep + 24;
  }
  /** Points along the LANCE beam from his blade tip (stopping at the roof). */
  lancePts() {
    const j = this.joints(), pts = [];
    for (let i = 0; i * 26 < LANCE.reach; i++) { const p = { x: j.tip.x + j.sv.x * i * 26, y: j.tip.y + j.sv.y * i * 26 }; if (p.y > 0) { pts.push({ x: p.x, y: 0 }); break; } pts.push(p); }
    return pts;
  }
  start_overdrive() { this.countUp('overdrive'); this.odFired = true; }
  /**
   * OVERDRIVE (his super): the letterbox closes, he holds the blade back and neon pours into it while a band of light
   * marks the roof in front of him; he speaks (ネオンの悪魔よ… / 光になれ。); a full second of silence - then a giant beam
   * the length of the roof. Anyone in it is KO'd outright. Not a cutscene: you can move - behind him, onto a ledge, up.
   * Afterwards he's spent (x`ODRV.tired` for a moment).
   */
  atk_overdrive(match, a, out) {
    const K = this.k, t = a.t, c = this.sp(ODRV.charge), R = RIVALS[this.rival] || RIVALS.vanta;
    if (t === 1) {
      this.faceTo(this.nearest(match, K.x)); this.barsOn = true; sfx('roar', 0.5, 1.6); sfx('laser', 0.5, 0.3);
      this.od = { st: 'charge', k: 0, x0: K.x, dir: K.dir };
      this.jp = { text: 'ネオンの悪魔よ…', t: 0, life: c - 10 }; this.say('NEON NO AKUMA YO... - DEVIL OF THE NEON...', 'KAGARI', c - 10);
    }
    const O = this.od; if (!O) return true;
    if (t < c) {
      O.k = t / c; this.aim('draw', 0.08); K.p.sw = lerp(K.p.sw, 4.6, 0.08);
      const j = this.joints();
      for (let i = 0; i < 2; i++) { const q = Math.random() * Math.PI * 2, r = 40 + Math.random() * 30; match.particles.push({ x: j.tip.x + Math.cos(q) * r, y: j.tip.y + Math.sin(q) * r, vx: -Math.cos(q) * 3, vy: -Math.sin(q) * 3, life: 13, color: R.cols[(t + i) % 2], size: 2 }); }
      if (t % 20 === 0) sfx('buzz', 0.3 + O.k * 0.5, 0.6 + O.k);
      if (t % 4 === 0) match.shake(1 + O.k * 3, 4);
      return false;
    }
    if (t === c) { O.st = 'wait'; this.jp = { text: '光になれ。', t: 0, life: ODRV.wait + ODRV.fire }; this.say('HIKARI NI NARE. - BECOME LIGHT.', 'KAGARI', ODRV.wait + ODRV.fire); }
    if (t < c + ODRV.wait) { this.aim('draw', 0.2); K.p.sw = 4.6; return false; }                           // one second of silence
    if (t < c + ODRV.wait + ODRV.fire) {
      if (t === c + ODRV.wait) {
        O.st = 'fire'; this.aim('cut', 1); K.p.sw = Math.PI / 2; sfx('bighit', 1, 0.3); sfx('laser', 1, 0.3); sfx('thunder', 0.8, 0.6);
        match.shake(18, 40); this.flashW = 12; this.impact(K.x + K.dir * 120, -50); this.word('HIKARI!!', '#ffffff');
        const j = this.joints();
        this.sf(match, 'energy', { kind: 'beam', x: j.tip.x, y: -52, to: [O.dir * 640, -52], charge: 0.02, hold: ODRV.fire / 60, width: 16, colors: 'pink', maxLife: 2 }, { x: -340, y: -150, w: 680, h: 170 });
      }
      for (const f of match.fighters) if (this.inBeam(f)) this.beamKO(match, f);
      return false;
    }
    if (t === c + ODRV.wait + ODRV.fire) { this.od = null; this.jp = null; this.barsOn = false; this.tired = ODRV.rest; this.word('...HAH.', '#c8c8d8'); }
    this.aim('crouch', 0.1); K.p.sw = lerp(K.p.sw, 3.4, 0.1);
    return t > c + ODRV.wait + ODRV.fire + this.sp(ODRV.rest);
  }
  /** True if fighter f is inside the OVERDRIVE beam: in front of him, on the roof (feet below `ODRV.top`), alive and hittable. */
  inBeam(f) {
    const O = this.od; if (!O || !f.alive || f.state === 'respawn' || f.invincible > 0) return false;
    return (f.x - O.x0) * O.dir > -6 && f.y > ODRV.top && Math.abs(f.x) < 700;
  }
  /** The beam takes a fighter: a burst of neon, then an instant KO (match.onKO, the same as a blast zone). */
  beamKO(match, f) {
    const R = RIVALS[this.rival] || RIVALS.vanta;
    for (let i = 0; i < 30; i++) { const q = Math.random() * Math.PI * 2, s = 2 + Math.random() * 6; match.particles.push({ x: f.x, y: f.y - 24, vx: Math.cos(q) * s, vy: Math.sin(q) * s, life: 30, color: [R.cols[0], R.cols[1], 0xffffff][i % 3], size: 3 }); }
    match.popText({ x: f.x, y: f.y - 70 }, 'BECOME LIGHT.', '#ffffff');
    match.onKO(f);
  }
  /** Moves the RAY bolts (from step); returns their hitboxes. */
  stepNeon(match, out) {
    for (const s of this.nShots) {
      s.x += s.vx; s.y += s.vy; s.life--;
      if (s.y > 0 || s.life <= 0 || Math.abs(s.x) > 620) { s.dead = true; match.puff(s.x, Math.min(s.y, 0), s.c, 4); continue; }
      out.push(this.bhit(s.id, s.x - RAY.r, s.y - RAY.r, s.x + RAY.r, s.y + RAY.r, ...RAY.hit, { dirX: Math.sign(s.vx) || 1 }));
    }
    this.nShots = this.nShots.filter((s) => !s.dead);
  }

  // ---------------------------------------------------------------- drawing
  /**
   * The NEON mask's effects (on the fx layer): his blade glowing in the rival's neon while he wears it, the tether
   * from the mask to its missing piece during the resonance, the RAY bolts, the LANCE's aim line and beam, the
   * OVERDRIVE's warning band and the beam itself.
   */
  drawNeonFx(x, t) {
    const K = this.k, R = RIVALS[this.rival] || RIVALS.vanta, [c1, c2] = R.cols;
    if (this.boss && K.mask === 'neon' && !K.hidden && K.form === 'man') {
      const j = this.joints();
      x.lineStyle(7, c2, 0.25); x.lineBetween(j.h1.x, j.h1.y, j.tip.x, j.tip.y);
      x.lineStyle(3, c1, 0.85); x.lineBetween(j.h1.x + j.sv.x * 6, j.h1.y + j.sv.y * 6, j.tip.x, j.tip.y);
      x.lineStyle(1, 0xffffff, 0.9); x.lineBetween(j.h1.x + j.sv.x * 6, j.h1.y + j.sv.y * 6, j.tip.x, j.tip.y); x.lineStyle(0);
      const rf = this.res && this.match && this.rivalF(this.match);
      if (rf && t % 7 < 5) {                                                               // the tether: the mask straining toward its missing piece
        const ax = j.head.x, ay = j.head.y, bx = rf.x, by = rf.y - 34, n = 8;
        let px = ax, py = ay;
        for (let i = 1; i <= n; i++) { const k = i / n, qx = lerp(ax, bx, k) + (i < n ? Math.sin(t * 0.7 + i * 2) * 7 : 0), qy = lerp(ay, by, k) + (i < n ? Math.cos(t * 0.9 + i) * 7 : 0); x.lineStyle(2, i % 2 ? c1 : c2, 0.55); x.lineBetween(px, py, qx, qy); px = qx; py = qy; }
        x.lineStyle(0);
      }
    }
    for (const s of this.nShots) { x.lineStyle(6, s.c, 0.3); x.lineBetween(s.x, s.y, s.x - s.vx * 3, s.y - s.vy * 3); x.lineStyle(2, 0xffffff, 1); x.lineBetween(s.x, s.y, s.x - s.vx * 2, s.y - s.vy * 2); x.lineStyle(0); x.fillStyle(s.c, 0.9); x.fillCircle(s.x, s.y, 4); }
    if (this.lance) {
      const j = this.joints(), L = this.lance;
      if (!L.on) { x.lineStyle(1, c2, 0.4 + 0.5 * L.k * (t % 4 < 2 ? 1 : 0.4)); x.lineBetween(j.tip.x, j.tip.y, j.tip.x + j.sv.x * LANCE.reach, j.tip.y + j.sv.y * LANCE.reach); x.lineStyle(0); }
      else { const P = this.lancePts(), e = P[P.length - 1]; for (const [w, c, al] of [[LANCE.w * 2.4, c2, 0.3], [LANCE.w * 1.3, c1, 0.8], [3, 0xffffff, 1]]) { x.lineStyle(w, c, al); x.lineBetween(j.tip.x, j.tip.y, e.x, e.y); } x.lineStyle(0); x.fillStyle(0xffffff, 0.8); x.fillCircle(e.x, e.y, 8 + Math.sin(t) * 3); }
    }
    const O = this.od;
    if (O) {
      const x0 = O.x0, x1 = O.dir * 640, xa = Math.min(x0, x1), xb = Math.max(x0, x1), top = ODRV.top;
      if (O.st !== 'fire') {                                                               // the warning band: stripes in front of him, flashing faster
        const f = O.st === 'wait' ? (t % 4 < 2 ? 1 : 0.3) : 0.35 + 0.4 * O.k * (t % 10 < 5 ? 1 : 0.6);
        x.fillStyle(c2, 0.08 + 0.12 * f); x.fillRect(xa, top, xb - xa, -top);
        for (let i = 0; i < 24; i++) { const sx = xa + ((i * 40 + t * 2 * O.dir) % (xb - xa + 40) + (xb - xa + 40)) % (xb - xa + 40); x.fillStyle(c1, 0.15 * f); x.fillTriangle(sx, top, sx + 14, top, sx - 6, 0); }
        x.lineStyle(2, c1, 0.6 * f); x.lineBetween(xa, top, xb, top); x.lineStyle(0);
        const j = this.joints(), r = 6 + 22 * (O.st === 'wait' ? 1 : O.k);
        x.fillStyle(c2, 0.35); x.fillCircle(j.tip.x, j.tip.y, r * 1.6); x.fillStyle(c1, 0.6); x.fillCircle(j.tip.x, j.tip.y, r); x.fillStyle(0xffffff, 0.9); x.fillCircle(j.tip.x, j.tip.y, r * 0.45);
      } else {                                                                             // THE BEAM
        const wob = Math.sin(t * 1.3) * 4;
        x.fillStyle(c2, 0.4); x.fillRect(xa, top - 14 + wob, xb - xa, -top + 14);
        x.fillStyle(c1, 0.75); x.fillRect(xa, top + 6 - wob, xb - xa, -top - 10);
        x.fillStyle(0xffffff, 0.95); x.fillRect(xa, top + 26, xb - xa, -top - 46);
        for (let i = 0; i < 16; i++) { const yy = top + ((i * 23 + t * 5) % -top); x.fillStyle(i % 2 ? c1 : 0xffffff, 0.5); x.fillRect(xa + ((i * 151 + t * 40) % (xb - xa)), yy, 60, 2); }
        x.fillStyle(0xffffff, 1); x.fillCircle(x0, -52, 40 + wob * 2);
      }
    }
  }
  /**
   * The rival fight's extra neon on the roof (sign layer, behind him): tubes along the parapet and the antenna, a
   * vertical sign hung on the water tower, the rival's own sign on the billboard (VANTA: the moon cut in two between
   * two blades; GNASH: an X-eyed grin with horns), arrows on the AC units - brighter in the resonance (`neonK`).
   */
  drawRivalNeon(g, t) {
    if (!this.neonRival()) return;
    const R = RIVALS[this.rival], [c1, c2] = R.cols, k = 0.45 + 0.55 * (this.neonK || 0), fl = (i) => ((t + i * 37) % 173 > 5 ? 1 : 0.2);
    g.lineStyle(2, c1, 0.8 * k * fl(1)); g.lineBetween(-280, -6, 280, -6);                    // the parapet tube
    g.lineStyle(2, c2, 0.7 * k * fl(2)); g.lineBetween(-7, -150, -7, -10);                    // the antenna
    for (let i = 0; i < 5; i++) { g.lineStyle(2, i % 2 ? c1 : c2, 0.8 * k * fl(3)); g.lineBetween(-20 + (i % 2) * 26, -140 + i * 24, 6 - (i % 2) * 26, -128 + i * 24); }
    g.lineStyle(0);
    const tx = -266, ty = -206;                                                              // the hanging sign on the water tower's side
    g.fillStyle(0x07060c, 1); g.fillRect(tx, ty + 2, 12, 3); g.fillRect(tx - 9, ty, 18, 84); g.lineStyle(2, c2, k * fl(4)); g.strokeRect(tx - 9, ty, 18, 84); g.lineStyle(0);
    for (let i = 0; i < 4; i++) { g.fillStyle(i % 2 ? c1 : c2, k * fl(5 + i)); g.fillRect(tx - 5, ty + 6 + i * 19, 10, 3); g.fillRect(tx - 1, ty + 4 + i * 19, 2, 12); }
    for (const [ax, w] of [[-74, 58], [36, 46]]) { g.lineStyle(2, c1, 0.8 * k * fl(ax)); g.lineBetween(ax + 6, -44, ax + w - 12, -44); g.lineBetween(ax + w - 18, -50, ax + w - 12, -44); g.lineBetween(ax + w - 18, -38, ax + w - 12, -44); g.lineStyle(0); }
    const bx = 215, by = -250 + 46;                                                          // the billboard shows them
    if (t % 211 > 6 || t % 3 === 0) {
      g.fillStyle(0x07060c, 0.85); g.fillRect(bx - 66, by - 42, 132, 90);
      if (this.rival === 'vanta') {
        g.lineStyle(3, c1, k); g.beginPath(); g.arc(bx - 4, by, 26, Math.PI / 2, Math.PI * 1.5); g.strokePath();
        g.lineStyle(3, c2, k); g.beginPath(); g.arc(bx + 4, by - 4, 26, -Math.PI / 2, Math.PI / 2); g.strokePath();
        g.lineStyle(2, c1, k); g.lineBetween(bx - 50, by + 34, bx - 14, by - 36); g.lineStyle(2, c2, k); g.lineBetween(bx + 50, by + 34, bx + 14, by - 36);
      } else {
        g.lineStyle(3, c1, k); g.strokeCircle(bx, by + 4, 28);
        for (const s of [-1, 1]) { g.lineBetween(bx + s * 14 - 5, by - 6, bx + s * 14 + 5, by + 4); g.lineBetween(bx + s * 14 + 5, by - 6, bx + s * 14 - 5, by + 4); }
        g.lineStyle(2, c2, k); g.beginPath(); g.moveTo(bx - 14, by + 16); for (let i = 1; i <= 6; i++) g.lineTo(bx - 14 + i * 28 / 6, by + 16 + (i % 2 ? 4 : 0)); g.strokePath();
        g.lineStyle(3, c2, k); g.lineBetween(bx - 20, by - 18, bx - 34, by - 44); g.lineBetween(bx + 20, by - 18, bx + 34, by - 44);
      }
      g.lineStyle(0);
    }
    if (this.neonK > 0.5) { g.fillStyle(c2, 0.05 * this.neonK); g.fillRect(-300, -260, 600, 260); }
  }
  /** The skyline's rival neon (city layer, behind): glow behind the kanji signs, flickering their alpha; brighter in the resonance. */
  drawCityNeon(t) {
    const g = this.cityNeon; if (!g) return; g.clear();
    if (!this.neonRival() || !this.citySigns) return;
    const R = RIVALS[this.rival], k = 0.5 + 0.5 * (this.neonK || 0);
    this.citySigns.forEach((s, i) => {
      const on = (t + i * 53) % 197 > 4; s.setAlpha(on ? k : 0.25);
      const [, x, y] = CITY_SIGNS[i]; g.fillStyle(i % 2 ? R.cols[1] : R.cols[0], (on ? 0.12 : 0.03) * k); g.fillRect(x - 14, y - 4, 28, 64);
    });
  }
  /** The screen layer's additions: the Japanese line (big, with a chromatic ghost) and the NEON RESONANCE meter. */
  drawNeonScreen(g, t) {
    this.jpT.setVisible(false); this.jpGhost.setVisible(false); this.resT.setVisible(false);
    if (this.jp) {
      const J = this.jp; J.t++;
      const a = Math.min(1, J.t / 8, (J.life - J.t) / 10), sh = J.t < 6 ? (6 - J.t) * 2 : (t % 30 < 2 ? 3 : 0);
      this.jpGhost.setText(J.text).setPosition(VIEW_W / 2 + 3 + sh, 150).setAlpha(a * 0.7).setVisible(a > 0);
      this.jpT.setText(J.text).setPosition(VIEW_W / 2 - sh * 0.5, 148).setAlpha(a).setVisible(a > 0);
      if (J.t > J.life) this.jp = null;
    }
    if (this.res) {
      const R = RIVALS[this.rival] || RIVALS.vanta, k = 1 - this.res.t / RES.len, w = 200, x0 = VIEW_W / 2 - w / 2, y = 66;
      g.fillStyle(0x07060c, 0.8); g.fillRect(x0 - 2, y - 2, w + 4, 8);
      g.fillStyle(R.cols[1], 0.9); g.fillRect(x0, y, w * k, 4); g.fillStyle(R.cols[0], t % 8 < 4 ? 1 : 0.7); g.fillRect(x0, y, w * k, 2);
      this.resT.setText('NEON RESONANCE  ' + Math.ceil((RES.len - this.res.t) / 60)).setVisible(true);
    }
  }
}
