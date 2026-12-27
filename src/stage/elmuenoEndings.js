// DON ELMUENO's two endings - mixed in to ElmuenoBossStage (elmuenoBossStage.js) like his other topic files.
//   HE BEATS YOU - ¡OTRA COSECHA! (onGloat, `GLOAT`, ~10 s; MatchScene waits `gloatLen()` before the results): he laughs
//     (¡JAJAJAJA! - the death card's portrait is taken here), walks out to the middle of the field, kneels and plants a
//     little wooden cross for you with marigolds and a candle (ANOTHER ONE FOR THE FIELD...), stands and bows his head
//     (DESCANSA, AMIGO. I'LL VISIT YOU NEXT NOVEMBER.), then calls the band - two skeleton mariachis claw up out of the
//     ground either side and strum while he dances a zapateado (¡AJÚA!) under falling papel picado and petals; his
//     taunt shows at the end.
//   YOU BEAT HIM - LA ÚLTIMA COSECHA / HOME (stepDeath, `DIE`, 15 s): the LORD's crown cracks and his daggers go out,
//     the neon drains, a white flash and he's the old farmer again, kneeling in marigold light; a path of petals and
//     candles lights across the floor to an arch of marigolds, and out of its light step his wife and his little boy
//     (spirits of gold light with painted calavera faces) and his xolo, who bounds up to him; ¿MARÍA? ¿MIJO?; he
//     stands, thanks you, frisbees his sombrero to you, walks to them, kneels and hugs his boy - THEY WAITED FOR ME -
//     and the family rises away together as marigold petals; the arch closes; the camera rests on his sombrero.
// Camera: `endCam()` (from the cinema's introCam) while either plays with a player watching.
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';
import { P, INK } from './elmuenoBossStage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
// his win, frame by frame: laugh until, walk until, kneel until, bow until, the fiesta until, his taunt shows at, the end
const GLOAT = { laugh: 70, walk: 150, kneel: 250, bow: 330, taunt: 560, len: 620, band: 118 };
// his death, frame by frame (from his first dying frame); `lines` = [frame, text, speaker colour]
const DIE = {
  len: 900, white: 120, path: 200, family: 290, stand: 340, thank: 390, toss: 480, walk: 520, hug: 600, rise: 700, close: 800, hat: 820,
  lines: [[20, '...AY. THE CROWN... IT\'S SO HEAVY.'], [150, '...HAH. YOU FIGHT LIKE MY GRANDSON.'], [300, '...¿MARÍA? ¿MIJO?'],
    [395, 'GRACIAS, AMIGO. I\'D FORGOTTEN HOW GOOD IT FEELS... TO BE REMEMBERED.'], [610, 'THEY WAITED FOR ME. ALL THIS TIME.'], [710, 'TELL THEM... I MADE IT HOME.']],
};

/** His win (¡OTRA COSECHA!) and his death (LA ÚLTIMA COSECHA / HOME). */
export class ElmuenoEndings {
  /** How long MatchScene waits on his gloat before the results (frames). */
  gloatLen() { return GLOAT.len; }
  /** How long MatchScene waits on his death before the results (frames, + its own 70). */
  deathLen() { return DIE.len; }

  // ---------------------------------------------------------------- he beats you
  /** One frame of ¡OTRA COSECHA! (t counts up from 2): laugh, walk out, the little grave, the bow, the fiesta. */
  onGloat(match, t) {
    const K = this.k; Object.assign(K, { hidden: false, alpha: 1 }); K.y = Math.min(0, K.y + 10);
    if (!this.gw) {
      this.clearFx(); this.fx.minions = []; this.endRest(match, true);
      const gx = clamp(K.x * 0.35, -110, 110), s = K.x >= gx ? 1 : -1;
      this.gw = { gx, stand: gx + 34 * s, s, cross: 0, flowers: 0, lit: false, band: [], shot: { x: K.x, y: -120, zoom: 1.55 } };
      if (this.watched) { const cam = match.worldCam || match.cameras.main; this.ccam = { x: cam.midPoint.x, y: cam.midPoint.y, zoom: cam.zoom }; this.barsOn = true; }
    }
    const G = this.gw;
    if (this.rageText) this.rageText.setVisible(t >= GLOAT.taunt);                             // (his taunt waits for the end)
    if (t === 60 && match.bigText) match.bigText.setText('');
    if (t < GLOAT.laugh) {                                                                      // ¡JAJAJAJA!
      this.aim('raise', 0.12); K.p.lean = -0.3 + Math.sin(t * 0.7) * 0.06; K.p.head = -0.5 + Math.sin(t * 0.9) * 0.1; K.jaw = Math.abs(Math.sin(t * 0.6));
      if (t === 8) { this.word('¡JAJAJAJA!', '#ffb84a'); sfx('laugh', 1, 0.6); match.shake(3, 20); }
      G.shot = { x: K.x, y: -120, zoom: 1.55 };
    } else if (t < GLOAT.walk) {                                                                // out to the middle of the field
      K.jaw = 0;
      if (this.walkTo(G.stand, 1.5)) { this.aim('idle', 0.15); K.dir = -G.s; }
      G.shot = { x: K.x - G.s * 20, y: -75, zoom: 1.55 };
    } else if (t < GLOAT.kneel) {                                                               // the little grave
      K.x = lerp(K.x, G.stand, 0.2); K.dir = -G.s; this.aim('kneel', 0.08);
      if (t === GLOAT.walk + 10) this.say('¡AY, AMIGO! ANOTHER ONE FOR THE FIELD...', 'DON ELMUENO', 110);
      if (t > GLOAT.walk + 20) { const was = G.cross; G.cross = Math.min(1, G.cross + 0.05); if (was === 0) { this.dirt(match, G.gx); sfx('clack', 0.7, 0.8); } }
      if (t === GLOAT.walk + 55) { G.flowers = 1; sfx('ding', 0.5, 1.5); this.petalBurst(match, G.gx, -10); }
      if (t === GLOAT.walk + 75) { G.lit = true; sfx('flame', 0.5, 1.2); }
      G.shot = { x: G.gx + G.s * 14, y: -48, zoom: 2.1 };
    } else if (t < GLOAT.bow) {                                                                 // the bow
      this.aim('pray', 0.08); K.p.head = 0.45;
      if (t === GLOAT.kneel + 6) this.say('DESCANSA, AMIGO. I\'LL VISIT YOU NEXT NOVEMBER.', 'DON ELMUENO', 100);
      G.shot = { x: (G.gx + K.x) / 2, y: -70, zoom: 1.75 };
    } else {                                                                                    // the fiesta
      const f = t - GLOAT.bow;
      if (f === 1) {
        this.word('¡ÁNDALE, MUCHACHOS!', '#ff3ab8'); sfx('whoosh', 0.7, 0.8);
        G.band = [-1, 1].map((sd) => ({ kind: 'mariachi', x: clamp(G.gx + sd * GLOAT.band, -250, 250), y: 0, dir: -sd, t: -40, swing: 0, notes: [] }));
        for (const m of G.band) this.dirt(match, m.x);
      }
      for (const m of G.band) {
        m.t++; if (m.t > 0) m.swing = 999;
        if (m.t > 0 && m.t % 14 === 0) m.notes.push({ x: m.x + m.dir * 14, y: -48, y0: -48, vx: m.dir * 0.4, t: 0, ph: m.t, c: [P.neonP, P.neonC, P.mari, P.pink][(m.t / 14) % 4] });
        for (const n of m.notes) { n.t++; n.x += n.vx; n.y = n.y0 - n.t * 0.9 + Math.sin(n.t * 0.15 + n.ph) * 4; }
        m.notes = m.notes.filter((n) => n.t < 90);
      }
      if (f > 20) {                                                                             // the zapateado
        K.x = lerp(K.x, G.gx, 0.05); K.dir = Math.sin(f * 0.05) > 0 ? 1 : -1;
        const s = Math.sin(f * 0.35); this.aim('raise', 0.1); K.p.t1 = 0.3 + s * 0.5; K.p.s1 = K.p.t1 - 0.4; K.p.t2 = -0.2 - s * 0.5; K.p.s2 = K.p.t2 - 0.4;
        K.p.u1 = 2.4 + Math.sin(f * 0.2) * 0.4; K.p.u2 = 2.4 - Math.sin(f * 0.2) * 0.4;
        if (f % 11 === 0) sfx('land', 0.3, 1.4 + (f % 22 ? 0 : 0.2));
        if (f % 18 === 0) sfx('xylo', 0.25, 1 + ((f / 18) % 5) * 0.12);
      } else this.aim('raise', 0.15);
      if (f === 40) this.word('¡AJÚA!', '#ff9a1a');
      if (f % 3 === 0) {                                                                        // papel picado and petals falling
        const pic = f % 6 === 0;
        match.particles.push({ x: G.gx + (Math.random() - 0.5) * 420, y: -300, vx: (Math.random() - 0.5) * 0.8, vy: 0.8 + Math.random() * 0.8, life: 220, color: pic ? [P.pink, P.teal, P.yellow, P.purple, P.mari][f % 5] : P.mari, size: pic ? 4 : 3, drag: 0.995 });
      }
      G.shot = { x: G.gx, y: -95, zoom: 1.2 };
    }
  }
  /** The win's pictures: the little cross with its marigolds and candle, the two mariachis and their notes. */
  drawGloat(g, gl, t) {
    const G = this.gw; if (!G || !this.boss || !this.boss.gloat) return;
    if (G.cross > 0) {
      const x = G.gx, h = 44 * G.cross;
      this.box(g, x - 3, -h, 6, h, 0x7a4a24); if (G.cross > 0.6) this.box(g, x - 14, -h + 10, 28, 6, 0x7a4a24);
      g.fillStyle(0x5a3010, 1); g.fillEllipse(x, 0, 34, 7);                                    // the dirt mound
      if (G.flowers) { for (let i = -2; i <= 2; i++) this.marigold(g, x + i * 7, -3 - (i % 2 ? 2 : 0), 3.5); this.marigold(g, x, -h + 13, 3); }
      if (G.lit) { this.box(g, x + 14, -12, 5, 12, 0xfff0d0); this.flame(g, x + 16.5, -12, 5, 12, t, P.mari); gl.fillStyle(P.mari, 0.25); gl.fillCircle(x + 16, -16, 20); }
    }
    for (const m of G.band) this.drawMariachi(g, gl, m, t);
  }

  // ---------------------------------------------------------------- you beat him
  /** One frame of LA ÚLTIMA COSECHA / HOME (see the top of this file). */
  stepDeath(match) {
    const B = this.boss, t = B.dying, K = this.k; K.y = 0; K.hidden = false;
    if (t === 1) { this.endRest(match, true); K.noHat = false; this.home = null; this.leftHat = null; }
    if (t < DIE.white) {                                                                        // the crown cracks, the neon drains
      this.aim('kneel', 0.05); K.x += Math.sin(t * 0.8) * 0.6;
      if (t % 14 === 0) { sfx('glass', 0.4, 0.6 + t / 300); match.shake(3, 5); }
      if (t === 40) { K.wp = null; K.wp2 = null; sfx('flame', 0.6, 0.5); }
      this.neonK = Math.max(0, 1 - t / DIE.white);
    }
    if (t === DIE.white) { this.flashW = 10; K.form = 'farmer'; K.wp = null; K.wp2 = null; this.neonK = 1; this.goldK = 0; sfx('ding', 0.8, 0.7); this.petalBurst(match, K.x, -70); }
    if (t > DIE.white) this.goldK = Math.min(1, (t - DIE.white) / 80);
    if (t > DIE.white && t < DIE.stand) this.aim('pray', 0.05);
    if (t === DIE.path) {                                                                       // the way home opens
      const ax = clamp(K.x + (K.x > 0 ? -190 : 190), -232, 232), s = Math.sign(ax - K.x) || 1;
      this.home = { ax, s, x0: K.x, path: 0, arch: 0, wife: { x: ax, a: 0 }, boy: { x: ax + s * 8, a: 0, run: 0 }, dog: { x: ax, y: 0, a: 0, vy: 0 }, hug: 0, fade: 1, hat: null };
      sfx('ding', 0.6, 1.1);
    }
    const H = this.home;
    if (H) {
      H.path = Math.min(1, H.path + 1 / 80); H.arch = t < DIE.close ? Math.min(1, H.arch + 1 / 60) : Math.max(0, H.arch - 1 / 20);
      if (t > DIE.path && t < DIE.path + 80 && (t - DIE.path) % 16 === 0) sfx('ding', 0.35, 1.2 + (t - DIE.path) / 120);
      if (t >= DIE.family) {                                                                    // they step out of the light
        H.wife.a = Math.min(1, H.wife.a + 0.03); H.boy.a = Math.min(1, H.boy.a + 0.03);
        if (t < DIE.walk) { H.wife.x = lerp(H.wife.x, H.ax - H.s * 58, 0.03); H.boy.x = lerp(H.boy.x, H.ax - H.s * 76, 0.03); }
        const D = H.dog;                                                                        // the xolo bounds up to him, round him, and hops
        if (t === DIE.family + 10) { sfx('ding', 0.5, 1.9); this.word('¡XOLO!', '#16d0c0'); }
        if (t > DIE.family + 10) {
          D.a = Math.min(1, D.a + 0.05);
          const tx = t < DIE.walk ? K.x + Math.sin(t * 0.06) * 34 : H.ax - H.s * 12;
          D.dir = Math.sign(tx - D.x) || D.dir || 1; D.x = lerp(D.x, tx, 0.06);
          D.vy += 0.5; D.y = Math.min(0, D.y + D.vy); if (D.y >= 0 && t % 40 === 0 && t < DIE.rise) D.vy = -5;
        }
      }
      if (t >= DIE.stand && t < DIE.thank) { this.aim('idle', 0.06); K.dir = H.s; }
      if (t >= DIE.thank && t < DIE.toss) {                                                     // he turns to you and waves
        const tg = this.nearest(match, K.x); K.dir = tg ? (Math.sign(tg.x - K.x) || -H.s) : -H.s;
        this.aim('idle', 0.1); K.p.u1 = lerp(K.p.u1, 2.7, 0.15); K.p.f1 = 2.9 + Math.sin(t * 0.25) * 0.35;
      }
      if (t >= DIE.toss && t < DIE.walk) {                                                      // the sombrero, flung to you
        this.aim('throw', 0.2);
        if (t === DIE.toss + 12) { K.noHat = true; const j = this.joints(); H.hat = { x: j.head.x, y: j.head.y - 10, vx: -H.s * 2.4, vy: -6, a: 0, land: clamp(K.x - H.s * 95, -240, 240) }; sfx('whoosh', 0.6, 1.3); }
      }
      if (H.hat) {
        const h = H.hat; h.vy += 0.25; h.x = lerp(h.x, h.land, 0.03) + h.vx * 0.3; h.y += h.vy; h.a += 0.25;
        if (h.y >= -4) { this.leftHat = { x: h.x, y: -4 }; H.hat = null; sfx('land', 0.4, 1.2); this.petalBurst(match, h.x, -6); }
      }
      if (t >= DIE.walk && t < DIE.hug) {                                                       // home: he walks to them, his boy runs to him
        if (this.walkTo(H.ax - H.s * 96, 1.4)) this.aim('idle', 0.1);
        H.boy.x = lerp(H.boy.x, K.x + H.s * 22, 0.04); H.boy.run += 0.3;
      }
      if (t >= DIE.hug && t < DIE.rise + 60) {                                                  // the hug
        K.dir = H.s; this.aim('kneel', 0.08); K.p.u1 = lerp(K.p.u1, 1.6, 0.1); K.p.f1 = lerp(K.p.f1, 1.9, 0.1); K.p.u2 = lerp(K.p.u2, 1.4, 0.1); K.p.f2 = lerp(K.p.f2, 1.8, 0.1);
        H.boy.x = lerp(H.boy.x, K.x + H.s * 20, 0.1); H.hug = Math.min(1, H.hug + 0.05);
        H.wife.x = lerp(H.wife.x, K.x + H.s * 48, 0.03);
      }
      if (t >= DIE.rise) {                                                                      // and they go home together, as petals
        H.fade = Math.max(0, 1 - (t - DIE.rise) / (DIE.close - DIE.rise)); K.alpha = H.fade;
        if (t % 2 === 0 && H.fade > 0) for (const x of [K.x, H.boy.x, H.wife.x]) match.particles.push({ x: x + (Math.random() - 0.5) * 30, y: -10 - Math.random() * 60, vx: (Math.random() - 0.5) * 1, vy: -1.2 - Math.random() * 1.6, life: 80, color: [P.mari, P.mari2, 0xffffff][t % 3], size: 3, drag: 0.99 });
      }
      if (t === DIE.close) { K.hidden = true; sfx('ding', 0.6, 1.4); this.flashW = 6; }
      if (t > DIE.close) K.hidden = true;
    }
    if (t > DIE.hat && t % 6 === 0 && this.leftHat) match.particles.push({ x: this.leftHat.x + (Math.random() - 0.5) * 160, y: -200, vx: (Math.random() - 0.5) * 0.5, vy: 0.7, life: 200, color: P.mari, size: 3, drag: 0.995 });
    if (this.watched) { for (const [at, line] of DIE.lines) if (t === at) this.say(line, 'DON ELMUENO', at === 395 ? 140 : 100); }
    else if (t === DIE.thank) match.popText({ x: K.x, y: -160 }, 'GRACIAS, AMIGO.', '#ffc23a');
    if (t === DIE.hat) duckMusic(0.25);
  }
  /** The death's pictures: the path of petals and candles, the marigold arch and its light, his wife, his boy, the xolo, the flung sombrero. */
  drawHome(g, gl, t) {
    const H = this.home; if (!H || !this.boss || !this.boss.dying) return;
    const a = H.arch, n = 9;
    for (let i = 0; i <= n; i++) {                                                              // the petal path, lighting toward the arch
      const k = i / n; if (k > H.path) break;
      const x = lerp(H.x0, H.ax, k); this.marigold(g, x, -2, 3.5); this.marigold(g, x + 8, -1, 2.5);
      if (i % 3 === 1) { this.box(g, x - 2, -10, 4, 9, 0xfff0d0); this.flame(g, x, -10, 4, 9, t + i * 7, P.mari); gl.fillStyle(P.mari, 0.2); gl.fillCircle(x, -12, 14); }
    }
    if (a > 0) {                                                                                // the arch of marigolds and the light in it
      const x = H.ax, r = 46 * a;
      gl.fillStyle(P.mari2, 0.16 * a); gl.fillEllipse(x, -50, 120 * a, 140 * a); gl.fillStyle(0xfff0c0, 0.14 * a); gl.fillRect(x - r * 0.8, -r * 1.9, r * 1.6, r * 1.9);
      for (let k = 0; k <= 14; k++) { const q = Math.PI + k / 14 * Math.PI; this.marigold(g, x + Math.cos(q) * r, -r * 0.9 + Math.sin(q) * r, 5 * a); }
      for (let k = 0; k < 4; k++) { this.marigold(g, x - r, -k * r * 0.22, 5 * a); this.marigold(g, x + r, -k * r * 0.22, 5 * a); }
    }
    const f = H.fade;
    if (H.wife.a > 0) this.drawSpirit(g, gl, H.wife.x, 'wife', H.wife.a * f, -H.s, t, 0);
    if (H.boy.a > 0) this.drawSpirit(g, gl, H.boy.x, 'boy', H.boy.a * f, -H.s, t, H.hug, H.boy.run);
    if (H.dog.a > 0) this.drawAlebrije(g, gl, 'xolo', H.dog.x, H.dog.y, H.dog.dir || 1, t, H.dog.a * f, 0.6, 0);
    if (H.hat) this.hatAt(g, H.hat.x, H.hat.y, H.hat.a);
  }
  /**
   * One of his family as a spirit of gold light with a painted calavera face: `wife` (a long skirt, a rebozo, a braid
   * with a marigold) or `boy` (a little straw hat; `hug` lifts his arms round his father, `run` swings his legs).
   */
  drawSpirit(g, gl, x, kind, a, d, t, hug = 0, run = 0) {
    const bob = Math.sin(t * 0.08 + x) * 1.2, gold = 0xffd27a, pale = 0xfff4d8, face = 0x8a4a14;
    if (kind === 'wife') {
      gl.fillStyle(P.mari2, 0.12 * a); gl.fillEllipse(x, -36, 50, 84);
      this.poly(g, [{ x: x - 9, y: -30 + bob }, { x: x + 9, y: -30 + bob }, { x: x + 15, y: 0 }, { x: x - 15, y: 0 }], 0xe0863a, a);   // skirt
      g.fillStyle(gold, a); for (let i = -1; i <= 1; i++) g.fillRect(x + i * 8 - 1, -12, 2, 10);
      this.poly(g, [{ x: x - 11, y: -50 + bob }, { x: x + 11, y: -50 + bob }, { x: x + 13, y: -27 + bob }, { x: x - 13, y: -27 + bob }], 0xc8442a, a);   // the rebozo
      this.limb(g, { x: x - d * 2, y: -58 + bob }, { x: x - d * 9, y: -36 + bob }, 3, 0x2a1a14, a);   // her braid
      this.dot(g, x, -59 + bob, 8, pale, a);
      g.fillStyle(face, a); g.fillEllipse(x + d * 3, -60 + bob, 4, 4); g.fillEllipse(x - d * 3, -60 + bob, 4, 4); g.fillRect(x - 0.5, -57 + bob, 1, 2);
      g.fillStyle(P.pink, a); g.fillCircle(x + d * 3, -64 + bob, 1.2); g.fillCircle(x - d * 3, -64 + bob, 1.2);
      this.marigold(g, x - d * 6, -65 + bob, 3.5, a);
    } else {
      gl.fillStyle(P.mari2, 0.12 * a); gl.fillEllipse(x, -22, 36, 54);
      const sw = Math.sin(run) * 5, hip = { x, y: -14 + bob * 0.5 };
      this.limb(g, hip, { x: x - 3 + sw, y: 0 }, 2.5, pale, a); this.limb(g, hip, { x: x + 3 - sw, y: 0 }, 2.5, pale, a);
      this.poly(g, [{ x: x - 7, y: -28 + bob }, { x: x + 7, y: -28 + bob }, { x: x + 6, y: -13 + bob }, { x: x - 6, y: -13 + bob }], 0xf4e0b0, a);   // his shirt
      const sh = { x, y: -26 + bob }, up = hug ? lerp(0, 1, hug) : 0;
      this.limb(g, sh, { x: x - d * (8 + up * 4), y: -18 + bob - up * 12 }, 2.2, pale, a); this.limb(g, sh, { x: x + d * (2 + up * 10), y: -18 + bob - up * 12 }, 2.2, pale, a);
      this.dot(g, x, -34 + bob, 6.5, pale, a);
      g.fillStyle(face, a); g.fillEllipse(x + d * 2.5, -34 + bob, 3.2, 3.2); g.fillEllipse(x - d * 2.5, -34 + bob, 3.2, 3.2);
      g.fillStyle(INK, a); g.fillEllipse(x, -40 + bob, 26, 6); g.fillStyle(P.straw, a); g.fillEllipse(x, -40 + bob, 23, 4); g.fillRoundedRect(x - 5, -47 + bob, 10, 7, 3);   // his little straw hat
      g.fillStyle(P.red, a); g.fillRect(x - 5, -42 + bob, 10, 1.5);
    }
  }

  // ---------------------------------------------------------------- camera
  /** Where the camera wants to be during his win or his death (null when neither is playing or nobody's watching). */
  endCam() {
    const B = this.boss; if (!B || !this.watched || !this.ccam) return null;
    let w = null;
    if (B.gloat && this.gw) w = this.gw.shot;
    else if (B.dying) {
      const t = B.dying, j = this.joints(), H = this.home, K = this.k;
      if (t < DIE.white) w = { x: j.chest.x, y: j.chest.y - 10, zoom: 1.5 };
      else if (t < DIE.path) w = { x: K.x, y: -70, zoom: 1.6 };
      else if (!H) w = { x: K.x, y: -70, zoom: 1.5 };
      else if (t < DIE.thank) w = { x: (H.x0 + H.ax) / 2, y: -80, zoom: 1.3 };
      else if (t < DIE.walk) w = { x: K.x - H.s * 30, y: -78, zoom: 1.75 };
      else if (t < DIE.hat) w = { x: (K.x + H.ax) / 2, y: -62, zoom: 1.8 };
      else w = this.leftHat ? { x: this.leftHat.x, y: -40, zoom: 1.7 } : { x: H.ax, y: -70, zoom: 1.5 };
    }
    if (!w) return null;
    const k = B.dying ? 0.05 : 0.07;
    this.ccam = { x: lerp(this.ccam.x, w.x, k), y: lerp(this.ccam.y, w.y, k), zoom: lerp(this.ccam.zoom, w.zoom, k) };
    return { ...this.ccam, exact: true };
  }
}
