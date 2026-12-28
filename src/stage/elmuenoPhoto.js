// LA FOTO - DON ELMUENO's opening (15 s; mixed in to ElmuenoBossStage like his other topic files; the cinema's
// introStart / introPose / introShot hand it over when `opening` is 'photo' - the old grave opening is still there for
// every third fight). It starts inside his family's house on the night of the first of November:
//   1 THE OFRENDA (screen layer `phG`, drawn round his framed photograph and pushed in on): the family's altar - three
//     tiers under white lace, a marigold arch, candles, pan de muerto, sugar skulls, a clay cup of hot chocolate, papel
//     picado, the window shuttered on the night - and in the middle his photograph: a smiling farmer in a straw hat.
//   2 MIDNIGHT: four tolls of the church bell; on each the candles flare and his photo turns a step further into a
//     calavera - bone face, sockets, stitched teeth - and on the last his eyes ignite.
//   3 THE CHOCOLATE: the glass cracks, a bony hand reaches OUT of the picture, takes the cup of chocolate off the altar
//     and pulls it back in. GLUG. It dribbles out of the bottom of the frame. ¡AHHH...! STILL WARM.
//   4 THE PETALS: the marigolds on the altar lift and swirl, the shutters burst open, the petals stream out of the window
//     and the camera rides them out into the night - a flash of gold.
//   5 THE FIELD (the world, his milpa): a river of petals pours across the sky and down into a whirlwind in the middle of
//     the field; it bursts - and he's standing there, hat on, sipping the chocolate (it runs straight out through his
//     ribs). THEY ALWAYS MAKE IT TOO SWEET... He sees you. ¿Y TÚ? A GUEST... ON THE NIGHT THE DEAD COME HOME? He flings
//     the cup over his shoulder, draws the machete - THEN STAY FOR THE LAST HARVEST, AMIGO. - and his eyes ignite.
import { sfx } from '../audio/sfx.js';
import { P, INK } from './elmuenoBossStage.js';
import { VIEW_W } from '../config.js';

const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (q) => { q = clamp(q, 0, 1); return q * q * (3 - 2 * q); };
// the beats (frames into the entrance): caption, the push-in, the four tolls, the hand (out / grab / back / gone), the
// petals lifting, the shutters, the flight to the window, the cut to the field, the whirlwind's burst, his sip, the turn,
// the cup tossed, the machete, his eyes; n = the length
const PH = { n: 900, cap: 10, push: [40, 250], tolls: [250, 290, 330, 370], hand: 404, grab: 436, back: 450, gone: 474, lift: 540, shutters: 556, fly: [575, 625], field: 625,
  burst: 712, sip: 728, turn: 778, toss: 806, draw: 822, ignite: 872, lines: [[480, '¡AHHH...! STILL WARM.'], [736, 'MM... THEY ALWAYS MAKE IT TOO SWEET.'], [782, '¿Y TÚ? A GUEST... ON THE NIGHT THE DEAD COME HOME?'], [830, 'THEN STAY FOR THE LAST HARVEST, AMIGO.']] };
// his spot on the field (where he lands), the whirlwind's height
const GX = 120, TWISTER = 190;
// the house: the wall's colours, the photo's sepia
const HOUSE = { wall: [0x2a1810, 0x3a2216, 0x4a2c1c], cloth: 0xf4ecdc, wood: 0x6a3a1a, sepia: [0xd8c098, 0xb89a70, 0x7a5a3a, 0x3a2414] };

/** LA FOTO: the opening at his family's ofrenda, then the field. */
export class ElmuenoPhoto {
  /** The opening's starting state: he's not on the field yet; the house is on screen. */
  photoStart() {
    Object.assign(this.k, { x: GX, y: 0, dir: -1, hidden: true, noHead: false, noHat: false, wp: null, wp2: null, jaw: 0 });
    this.props = null;
    this.photo = { t: 0, tolls: 0, skull: 0, eyes: 0, crack: 0, hand: null, cup: true, drips: [], petals: [], shut: 0, flare: 0, scale: 1, px: 0, py: 0, white: 0, gone: false, river: [], twist: 0, toss: null };
    if (!this.phG && this.scene && this.scene.add) { this.phG = this.scene.add.graphics().setDepth(28.5); this.scene.addUI(this.phG); }
    if (this.phG) this.phG.setVisible(true);
  }
  /** One frame of LA FOTO (k = 0..1 of `PH.n`, t = frames). */
  photoPose(match, k, t) {
    this.t++; this.tickFx();
    if (k <= 0) { this.introStart(); return; }
    if (k >= 1) { this.introEnd(); return; }
    const F = this.photo, K = this.k, at = (x) => t === x; if (!F) return;
    F.t = t;
    if (at(PH.cap)) { this.caption = { a: '1 DE NOVIEMBRE', b: '11:59 P.M.  -  THE FAMILY HAS SET THE OFRENDA', t: 0, life: 150 }; }
    if (t < PH.tolls[0] && t % 30 === 0) sfx('clocktick', 0.35, 0.9);
    F.scale = t < PH.push[0] ? 1 : lerp(1, 1.9, ease((t - PH.push[0]) / (PH.push[1] - PH.push[0])));
    PH.tolls.forEach((tt, i) => { if (at(tt)) { F.tolls = i + 1; F.flare = 1; sfx('ding', 0.9, 0.42); sfx('rumble', 0.3, 1.4); match.shake(2, 8); if (i === 3) { F.eyes = 1; sfx('bighit', 0.6, 0.5); this.word('¡...!', '#ff9a1a'); } } });
    F.skull = lerp(F.skull, F.tolls / 4, 0.08); F.flare *= 0.94;
    if (at(PH.hand)) { F.crack = 1; F.hand = { q: 0 }; sfx('glass', 0.9, 0.9); sfx('clack', 0.8, 0.7); match.shake(4, 10); }
    if (F.hand) {
      if (t < PH.grab) F.hand.q = ease((t - PH.hand) / (PH.grab - PH.hand));
      else if (t < PH.back) { F.hand.q = 1; if (at(PH.grab)) { F.cup = false; sfx('clack', 0.5, 1.4); } }
      else if (t < PH.gone) F.hand.q = 1 - ease((t - PH.back) / (PH.gone - PH.back));
      else { F.hand = null; sfx('pop', 0.6, 0.7); this.word('GLUG... GLUG...', '#c87a3a'); }
    }
    if (t > PH.gone + 6 && t < PH.lift && t % 5 === 0) F.drips.push({ x: -6 + Math.random() * 12, y: 48, vy: 0.5 });
    for (const d of F.drips) { d.vy += 0.15; d.y += d.vy; }
    F.drips = F.drips.filter((d) => d.y < 54);
    for (const [lt, line] of PH.lines) if (at(lt)) this.say(line, 'DON ELMUENO', 60);
    if (at(PH.lift)) { sfx('wind', 0.7, 0.8); for (let i = 0; i < 70; i++) F.petals.push({ x: -200 + Math.random() * 400, y: 50 + Math.random() * 90, vx: 0, vy: -0.5 - Math.random(), a: Math.random() * 6, c: [P.mari, P.mari2, 0xff5a2a][i % 3] }); }
    if (at(PH.shutters)) { sfx('clack', 0.8, 0.6); sfx('whoosh', 0.8, 0.7); }
    if (t >= PH.shutters) F.shut = Math.min(1, F.shut + 0.08);
    for (const p of F.petals) {                                                                          // swirling up, then streaming out of the window
      p.a += 0.15;
      const pull = t > PH.shutters ? 0.05 : 0, tx = 200, ty = -90;
      p.vx += (tx - p.x) * pull * 0.02 + Math.cos(p.a) * 0.15; p.vy += (ty - p.y) * pull * 0.02 + Math.sin(p.a) * 0.1 - 0.02;
      p.vx *= 0.95; p.vy *= 0.95; p.x += p.vx; p.y += p.vy;
    }
    if (t >= PH.fly[0] && t < PH.field) { const q = ease((t - PH.fly[0]) / (PH.fly[1] - PH.fly[0])); F.scale = lerp(1.9, 5, q); F.px = lerp(0, 200, q); F.py = lerp(0, -90, q); F.white = Math.max(0, (q - 0.6) / 0.4); }
    if (at(PH.field)) { F.gone = true; F.white = 1; if (this.phG) this.phG.setVisible(false); sfx('wind', 0.9, 0.6); this.caption = null; }
    if (t >= PH.field) {                                                                                 // THE FIELD: the river of petals, the whirlwind
      F.white = Math.max(0, F.white - 0.05);
      if (t < PH.burst) { F.twist = Math.min(1, (t - PH.field) / (PH.burst - PH.field - 20)); for (let i = 0; i < 3; i++) F.river.push({ u: 0, s: Math.random() * 6, c: [P.mari, P.mari2, 0xff5a2a][(t + i) % 3] }); if (t % 12 === 0) sfx('petal', 0.5, 0.8 + F.twist * 0.6); }
      for (const r of F.river) r.u += 0.012;
      F.river = F.river.filter((r) => r.u < 1);
    }
    if (at(PH.burst)) { F.twist = 0; F.river = []; K.hidden = false; K.wp = 'cup'; K.dir = 1; this.aim('idle', 1); this.flashW = 10; sfx('bighit', 1, 0.6); sfx('petal', 1, 0.6); match.shake(9, 14); this.petalBurst(match, GX, -60); this.petalBurst(match, GX, -110); this.word('¡BUENAS NOCHES!', '#ffc23a'); }
    if (t > PH.burst && t < PH.turn) { K.dir = 1; this.aim(t >= PH.sip && t < PH.sip + 40 ? 'stsip' : 'idle', 0.15); if (t >= PH.sip + 10 && t < PH.sip + 46) this.drip(match); if (at(PH.sip + 8)) sfx('pop', 0.4, 1.2); }
    if (t >= PH.turn && t < PH.toss) { K.dir = -1; this.aim('idle', 0.12); K.p.head = 0.15; }
    if (at(PH.toss)) { K.wp = null; F.toss = { x: K.x + 10, y: -80, vx: 3.5, vy: -6, r: 0 }; sfx('whoosh', 0.6, 1.2); this.aim('throw', 1); }
    if (F.toss) { const T = F.toss; T.vy += 0.4; T.x += T.vx; T.y += T.vy; T.r += 0.4; if (T.y > -6) { F.toss = null; sfx('glass', 0.6, 1.3); this.dirt(match, T.x); } }
    if (at(PH.draw)) { K.wp = 'machete'; sfx('shing', 0.9, 0.8); this.aim('stance', 0.5); }
    if (t > PH.draw) this.aim('stance', 0.1);
    if (at(PH.ignite)) { this.flashW = 8; sfx('bighit', 0.9, 0.6); sfx('roar', 0.5, 1.5); match.shake(8, 12); this.petalBurst(match, K.x, -90); this.eyeFlare = 30; }
    if (this.eyeFlare > 0) this.eyeFlare--;
  }
  /** The opening's camera on the field (the house is on the screen layer, so the world camera just waits over the field). */
  photoShot(k) {
    const t = k * PH.n, j = this.joints();
    if (t < PH.field) return { x: GX - 60, y: -170, zoom: 1.0 };
    if (t < PH.burst) { const q = (t - PH.field) / (PH.burst - PH.field); return { x: lerp(GX + 60, GX, q), y: lerp(-150, -100, q), zoom: lerp(1.5, 1.85, q) }; }
    if (t < PH.turn) return { x: GX, y: -78, zoom: 1.85 };
    if (t < PH.draw) return { x: GX - 70, y: -82, zoom: 1.4 };
    if (t < PH.ignite) return { x: j.chest.x - 30, y: -95, zoom: 1.55 };
    return { x: j.chest.x - 10, y: j.head.y + 30, zoom: 1.7 };
  }
  /** The opening is over (ended or skipped): the house layer goes. */
  photoEnd() { this.photo = null; if (this.phG) { this.phG.clear(); this.phG.setVisible(false); } }

  // ---------------------------------------------------------------- drawing
  /** The field part in the world: the river of petals across the sky, the whirlwind, the tossed cup. */
  drawPhotoWorld(g, gl, t) {
    const F = this.photo; if (!F || !F.gone) return;
    for (const r of F.river) {                                                                           // a river of petals: from the top right of the sky, curving down into the field
      const u = r.u, x = lerp(420, GX, u) + Math.sin(u * 6 + r.s) * 30 * (1 - u), y = lerp(-380, -TWISTER * 0.9, u) + Math.sin(u * Math.PI) * -60;
      g.fillStyle(r.c, 0.95); g.fillEllipse(x, y, 7, 4); gl.fillStyle(P.mari, 0.12); gl.fillCircle(x, y, 8);
    }
    if (F.twist > 0) {                                                                                   // the whirlwind of marigolds, growing
      const h = TWISTER * F.twist;
      gl.fillStyle(P.mari, 0.25 * F.twist); gl.fillEllipse(GX, -h / 2, 70, h + 20);
      for (let i = 0; i < 90; i++) {
        const v = i / 90, y = -v * h, r = 12 + v * 50, q = t * 0.25 + i * 0.7, front = Math.sin(q) > 0;
        g.fillStyle([P.mari, P.mari2, 0xff5a2a][i % 3], front ? 1 : 0.55); g.fillEllipse(GX + Math.cos(q) * r, y + Math.sin(q) * 5, front ? 9 : 6, 5);
      }
    }
    if (F.toss) { const T = F.toss; g.fillStyle(INK, 1); g.fillRoundedRect(T.x - 6, T.y - 7, 12, 14, 3); g.fillStyle(0xa0502a, 1); g.fillRoundedRect(T.x - 5, T.y - 6, 10, 12, 3); g.fillStyle(0xf4ecdc, 1); g.fillRect(T.x - 5, T.y - 2, 10, 2); }
  }
  /** The house on the screen layer: the ofrenda round his photograph, pushed in on; the hand, the petals, the window. */
  drawPhoto(t) {
    const F = this.photo, g = this.phG; if (!F || !g || F.gone) return;
    g.clear();
    const s = F.scale; g.setScale(s); g.setPosition(VIEW_W / 2 - F.px * s, 190 - F.py * s);
    const fl = (i) => 0.75 + 0.25 * Math.sin(t * 0.3 + i * 1.7) + F.flare * 0.6;
    // the wall (adobe, in bands) and the floor
    for (let i = 0; i < 9; i++) { g.fillStyle(HOUSE.wall[i % 3], 1); g.fillRect(-420, -300 + i * 50, 840, 50); }
    g.fillStyle(0x1a0c08, 1); g.fillRect(-420, 140, 840, 200);
    // the window on the right: night, a moon, the field far off; two wooden shutters swinging open
    g.fillStyle(0x0a0c2a, 1); g.fillRect(150, -150, 100, 120); g.fillStyle(0xfff0c8, 1); g.fillCircle(225, -125, 9); g.fillStyle(0x10203a, 1); g.fillRect(150, -50, 100, 20);
    for (let i = 0; i < 8; i++) { g.fillStyle(0x2a4a2a, 1); g.fillRect(152 + i * 12, -54 - (i % 3) * 3, 3, 8); }
    const sw = 50 * (1 - F.shut);                                                                        // the shutters: closed (meeting in the middle) to flung open
    g.fillStyle(0x5a3418, 1); g.fillRect(150, -150, sw, 120); g.fillRect(250 - sw, -150, sw, 120); g.fillStyle(0x3a2010, 1); for (let i = 0; i < 4; i++) { g.fillRect(152, -140 + i * 28, Math.max(0, sw - 4), 3); g.fillRect(252 - sw, -140 + i * 28, Math.max(0, sw - 4), 3); }
    g.lineStyle(4, 0x3a2010, 1); g.strokeRect(148, -152, 104, 124); g.lineStyle(0);
    // papel picado across the top
    for (let i = 0; i < 18; i++) { const x = -340 + i * 40, y = -190 + Math.sin(i * 0.5) * 6, sw2 = Math.sin(t * 0.05 + i) * 2; g.fillStyle([P.pink, P.mari, P.teal, P.yellow, P.purple][i % 5], 1); g.fillRect(x - 14 + sw2, y, 28, 22); g.fillStyle(HOUSE.wall[0], 1); g.fillCircle(x + sw2, y + 9, 3); g.fillRect(x - 8 + sw2, y + 4, 3, 3); g.fillRect(x + 5 + sw2, y + 4, 3, 3); }
    g.lineStyle(1, 0x1a0c08, 1); g.lineBetween(-360, -190, 360, -190); g.lineStyle(0);
    // the three tiers under white lace
    for (const [y0, y1, w] of [[52, 72, 130], [72, 102, 180], [102, 142, 230]]) { g.fillStyle(HOUSE.cloth, 1); g.fillRect(-w, y0, w * 2, y1 - y0); for (let x = -w; x < w; x += 10) { g.fillStyle(HOUSE.cloth, 1); g.fillCircle(x + 5, y1, 5); g.fillStyle(0xd8cebc, 1); g.fillCircle(x + 5, y1, 2); } }
    // the arch of marigolds over it all
    for (let i = 0; i <= 26; i++) { const q = Math.PI * i / 26; this.marigold(g, Math.cos(q) * -140, 56 - Math.sin(q) * 170, 6); }
    // candles (flaring on each toll)
    for (const [cx, cy, h] of [[-100, 52, 30], [100, 52, 30], [-160, 72, 22], [160, 72, 22], [-210, 102, 26], [210, 102, 26]]) {
      g.fillStyle(0xfff4dc, 1); g.fillRect(cx - 4, cy - h, 8, h); const f = fl(cx);
      g.fillStyle(P.mari, 0.25 * f); g.fillCircle(cx, cy - h - 8, 18 * f); this.flame(g, cx, cy - h, 4 * f, 12 * f + Math.sin(t * 0.4 + cx) * 2, t + cx, P.mari);
    }
    // pan de muerto, sugar skulls, marigold heaps
    g.fillStyle(INK, 1); g.fillEllipse(-58, 46, 40, 20); g.fillStyle(0xc87a3a, 1); g.fillEllipse(-58, 46, 36, 16); g.lineStyle(3, 0xe8a85a, 1); g.lineBetween(-72, 44, -44, 44); g.lineBetween(-58, 38, -58, 52); g.lineStyle(0); g.fillStyle(0xe8a85a, 1); g.fillCircle(-58, 40, 4);
    this.drawSugarSkull(g, -120, 92, 1.2, 0); this.drawSugarSkull(g, 120, 92, 1.2, 0); this.drawSugarSkull(g, -60, 126, 1, 0); this.drawSugarSkull(g, 60, 126, 1, 0);
    for (let i = 0; i < 12; i++) { this.marigold(g, -220 + i * 40, 140, 6); }
    if (F.cup) this.photoCup(g, 58, 40, t);
    // his photograph, in its frame
    this.drawPortrait(g, t);
    // the hand reaching out of it
    if (F.hand) {
      const q = F.hand.q, hx = lerp(4, 58, q), hy = lerp(10, 30, q), b0 = { x: 6, y: 12 }, el = { x: lerp(8, 34, q), y: lerp(8, 4, q) };
      this.limb(g, b0, el, 4, P.bone); this.limb(g, el, { x: hx, y: hy }, 3, P.bone); this.limb(g, { x: el.x, y: el.y + 3 }, { x: hx - 1, y: hy + 3 }, 2, P.bone2 || 0xd8ccb8);
      g.fillStyle(INK, 1); g.fillCircle(el.x, el.y, 3); g.fillStyle(P.bone, 1); g.fillCircle(el.x, el.y, 2);
      for (let i = 0; i < 4; i++) this.limb(g, { x: hx, y: hy }, { x: hx + 5 + i * 0.5, y: hy - 4 + i * 3 }, 1.5, P.bone);
      if (t >= PH.grab) this.photoCup(g, hx + 4, hy + 6, t);
    }
    for (const d of F.drips) { g.fillStyle(0x6a3418, 1); g.fillCircle(d.x, d.y, 1.6); }
    if (t > PH.gone + 10) { g.fillStyle(0x6a3418, 0.9); g.fillEllipse(0, 53, Math.min(30, (t - PH.gone) * 0.4), 3); }
    for (const p of F.petals) { g.fillStyle(p.c, 1); g.fillEllipse(p.x, p.y, 5, 3); }
    // the room's light: dark corners, the candle glow breathing; the flight's gold flash
    g.fillStyle(0x000000, 0.35); g.fillRect(-420, -300, 120, 640); g.fillRect(300, -300, 120, 640);
    if (F.white > 0) { g.fillStyle(0xfff0c8, F.white); g.fillRect(-1000, -1000, 2000, 2000); }
  }
  /** His framed photograph: a smiling farmer in a straw hat (sepia), turning into a calavera as the bell tolls; then cracked glass. */
  drawPortrait(g, t) {
    const F = this.photo, S = HOUSE.sepia, k = F.skull;
    g.fillStyle(INK, 1); g.fillRect(-42, -52, 84, 104); g.fillStyle(HOUSE.wood, 1); g.fillRect(-40, -50, 80, 100); g.lineStyle(2, 0xc8963a, 1); g.strokeRect(-35, -45, 70, 90); g.lineStyle(0);
    g.fillStyle(S[0], 1); g.fillRect(-32, -42, 64, 84);                                                  // the print
    g.fillStyle(S[1], 0.6); g.fillRect(-32, 24, 64, 18);
    g.fillStyle(0xe8dcc0, 1); g.fillEllipse(0, 40, 54, 28);                                              // white shirt
    g.fillStyle(S[2], 1); g.fillRect(-5, 14, 10, 12);                                                    // neck
    const face = k > 0.05 ? lerp(0, 1, k) : 0;
    g.fillStyle(S[2], 1); g.fillEllipse(0, 6, 30, 36);                                                   // face, turning to bone
    if (face > 0) { g.fillStyle(0xf4ecd8, face); g.fillEllipse(0, 6, 30, 36); }
    if (face < 0.6) { g.fillStyle(S[3], 1 - face * 1.6); g.fillRect(-9, 12, 18, 4); g.fillEllipse(-6, 14, 9, 4); g.fillEllipse(6, 14, 9, 4); }   // his moustache
    const eyeA = 1 - face; g.fillStyle(S[3], Math.max(0, eyeA)); g.fillCircle(-6, 2, 1.6); g.fillCircle(6, 2, 1.6);
    if (face > 0.2) { g.fillStyle(0x140a18, face); g.fillEllipse(-6, 3, 9, 8); g.fillEllipse(6, 3, 9, 8); g.fillTriangle(0, 8, -2, 12, 2, 12); for (let i = -6; i <= 6; i += 3) g.fillRect(i - 0.5, 16, 1, 4); g.fillRect(-7, 18, 14, 1); }
    if (face > 0.5) { for (const [x, c] of [[-6, P.pink], [6, P.teal]]) for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI * 2; g.fillStyle(c, face); g.fillCircle(x + Math.cos(q) * 6, 3 + Math.sin(q) * 5.5, 1.5); } this.marigold(g, 0, -6, 3, face); }
    if (F.eyes) { const p = 0.7 + 0.3 * Math.sin(t * 0.4); g.fillStyle(P.mari, p); g.fillCircle(-6, 3, 2.5); g.fillCircle(6, 3, 2.5); g.fillStyle(0xffffff, p); g.fillCircle(-6, 3, 1); g.fillCircle(6, 3, 1); }
    g.fillStyle(0xd8b870, 1); g.fillEllipse(0, -14, 62, 10); g.fillRect(-13, -32, 26, 18); g.fillStyle(0xb89a50, 1); g.fillRect(-13, -20, 26, 4);   // his straw hat
    g.fillStyle(0xffffff, 0.08); g.fillTriangle(-32, -42, 0, -42, -32, -10);                             // a glint on the glass
    if (F.crack) { g.lineStyle(1, 0xffffff, 0.8); for (let i = 0; i < 7; i++) { const q = i / 7 * Math.PI * 2 + 0.3; g.lineBetween(6, 12, 6 + Math.cos(q) * 26, 12 + Math.sin(q) * 30); } g.strokeCircle(6, 12, 8); g.lineStyle(0); }
  }
  /** The clay jarrito of hot chocolate, steaming. */
  photoCup(g, x, y, t) {
    g.fillStyle(INK, 1); g.fillRoundedRect(x - 8, y - 12, 16, 16, 4); g.fillStyle(0xa0502a, 1); g.fillRoundedRect(x - 7, y - 11, 14, 14, 4); g.fillStyle(0xf4ecdc, 1); g.fillRect(x - 7, y - 6, 14, 2);
    g.lineStyle(2, INK, 1); g.strokeCircle(x + 9, y - 5, 4); g.lineStyle(0);
    for (let i = 0; i < 3; i++) { const q = (t * 0.02 + i / 3) % 1; g.fillStyle(0xfff0e0, 0.35 * (1 - q)); g.fillCircle(x + Math.sin(t * 0.08 + i * 2) * 3, y - 14 - q * 20, 2 + q * 3); }
  }
}
