// The win cutscenes of VANTA, NULL, GNASH and MELODIE - each fighter's own (mixed into WinScene like lostOutros.js; the
// entries are keyed by fighter id and spread into SKIN_CUTS in winSkins.js, so every costume without its own outro plays
// them too).
//   vanta    NEON NOIR - a rooftop in the rain over a neon city, the beaten waiting at the far edge; close on his hand on
//            the hilt, a glint - IAI - one white line across the whole screen; three comic panels slam in, a cut through
//            each of the beaten; back on the roof he turns his back, sheathes, the beaten fall, and every neon sign in the
//            city goes out at once - one pink moon left (music: outro_vanta)
//   null     THE NULL SECOND - a clock tower's face at 11:59:59, the second hand ticking towards midnight; it stops one
//            tick short and the world goes grey - the rain hangs in the air, the beaten frozen mid-step - and he walks
//            between them; close on him: CLICK, the sword goes home; colour floods back, cut lines open across the
//            frame and the beaten drop, the clock reading 00:00:01 (music: outro_null)
//   gnash    LAST CALL - a sweaty basement club, amps stacked, a LAST CALL sign buzzing, the beaten in the pit; he slams
//            the axe down on the downbeat and the speakers blow the crowd back; he dives off the stage and surfs the
//            pit on their hands; back up, he puts the axe through the amp stack - sparks, a blown fuse, darkness, two
//            neon X's (music: outro_gnash)
//   melodie  ENCORE - a grand concert hall, curtains, chandeliers, a spotlight on her; she conducts and the beaten sit as
//            her orchestra, bows sawing; close on her as the staves sweep round and her halo blooms; she bows, roses
//            land at her feet and the curtain comes down (music: outro_melodie)
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';

const W = VIEW_W, H = VIEW_H;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const clamp = (v) => Math.max(0, Math.min(1, v));
// the city's neon, the frozen grey, the club's lights, the hall's red and gold
const EP = { pink: 0xff3ad8, cyan: 0x3ae8ff, lime: 0xb4ff3a, amber: 0xffb040, night: 0x06040e, roof: 0x14101e,
  grey: 0x8a8a94, greyL: 0xd0d0d8, clock: 0xe8e0c8, clockD: 0x3a3428, club: 0x0c0610, amp: 0x1a1a1e, red: 0xc0121e,
  velvet: 0x6a0a1a, velvetL: 0x9a1a2a, gold: 0xe8b440, goldL: 0xfff0a0, wood: 0x3a2014, woodL: 0x5a3420 };

export const ENCORE_CUTS = {
  vanta: { fn: 'en_vt', len: 600, card: 470, name: 'VANTA', sub: 'THE NEON RONIN', line: 'YOU BLINKED.', music: 'bgm_outro_vanta',
    color: '#ff3ad8', stroke: '#14061e', shots: [[0, 'roof'], [130, 'draw'], [220, 'panels'], [360, 'out']] },
  null: { fn: 'en_nl', len: 600, card: 470, name: 'NULL', sub: 'THE NULL SECOND', line: 'IT WAS OVER BEFORE IT STARTED.', music: 'bgm_outro_null',
    color: '#d8ccff', stroke: '#0a0614', shots: [[0, 'clock'], [140, 'frozen'], [300, 'click'], [380, 'erased']] },
  gnash: { fn: 'en_gn', len: 600, card: 470, name: 'GNASH', sub: 'LAST CALL', line: 'TURN IT UP. NO - LOUDER.', music: 'bgm_outro_gnash',
    color: '#b4ff3a', stroke: '#14061e', shots: [[0, 'club'], [150, 'slam'], [270, 'surf'], [400, 'fuse']] },
  melodie: { fn: 'en_ml', len: 600, card: 470, name: 'MELODIE', sub: 'ENCORE', line: 'THE SONG IS OVER. SO ARE YOU.', music: 'bgm_outro_melodie',
    color: '#e8dcff', stroke: '#2a0a1a', shots: [[0, 'hall'], [150, 'conduct'], [300, 'bloom'], [420, 'curtain']] },
};

/** The shots (WinScene methods shot_en_<who>_<name>(t, k, s)) and the sets they happen on. */
export class EncoreShots {
  // ================================================================ VANTA - NEON NOIR
  /** The neon city at night in the rain: a pink moon, two rows of towers with lit windows and signs (`lights` 0..1
   *  dims them all), the rooftop's edge at `roof`. */
  enCity(t, roof, lights = 1) {
    const g = this.bg;
    this.sky(g, 0x02010a, 0x2a0a3a, 10);
    this.glow(g, 500, 70, 80, EP.pink, 0.25); g.fillStyle(0xffc8f0, 1); g.fillCircle(500, 70, 22);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 14; i++) {                  // towers, far row then near
      const sp = this.spots[(i + row * 14) % 40], bw = 34 + sp[0] * 30, bx = i * 50 - 20 + row * 22 + sp[1] * 10, top = roof - 60 - sp[2] * (row ? 120 : 170);
      g.fillStyle(row ? 0x0e0818 : 0x180e28, 1); g.fillRect(bx, top, bw, roof - top);
      for (let y = top + 6; y < roof - 6; y += 9) for (let x = bx + 4; x < bx + bw - 4; x += 7) {
        const on = ((x * 7 + y * 13 + i) % 11) < 4; if (!on) continue;
        g.fillStyle([EP.pink, EP.cyan, EP.amber][(x + y) % 3], (row ? 0.55 : 0.3) * lights * (0.8 + 0.2 * Math.sin(t * 0.1 + x)));
        g.fillRect(x, y, 3, 4);
      }
      if (row && i % 3 === 1 && lights > 0) {                                           // a neon sign on its side, flickering
        const fl = (t + i * 17) % 90 < 3 ? 0.2 : 1, c = [EP.pink, EP.cyan, EP.lime][i % 3];
        g.fillStyle(c, 0.25 * lights * fl); g.fillRect(bx + bw - 10, top + 12, 14, 46); g.fillStyle(c, 0.9 * lights * fl); g.fillRect(bx + bw - 7, top + 15, 8, 40);
        for (let j = 0; j < 4; j++) { g.fillStyle(0x000000, 0.6); g.fillRect(bx + bw - 6, top + 19 + j * 9, 6, 2); }
      }
    }
    g.fillStyle(EP.roof, 1); g.fillRect(0, roof, W, H - roof);                         // the roof, wet, the neon reflected in it
    g.fillStyle(0x2a1a3a, 1); g.fillRect(0, roof, W, 3);
    for (let i = 0; i < 12; i++) { g.fillStyle([EP.pink, EP.cyan][i % 2], 0.12 * lights); g.fillRect(i * 56 + 10, roof + 6 + (i % 3) * 8, 30, 2); }
    this.rain(this.fx, t, 0x9ab0ff, 0.35);
  }
  /** One comic panel: a slanted box with a black border, a halftone in `col`, a beaten fighter's silhouette and the cut
   *  through them; `p` 0..1 slides it in, `cut` 0..1 draws the slash. */
  enPanel(g, x, y, w, h, col, p, cut, l, i) {
    const dx = (1 - ease(p)) * (i % 2 ? 1 : -1) * W;
    g.fillStyle(0x000000, 1); g.fillRect(x + dx - 4, y - 4, w + 8, h + 8);
    g.fillStyle(col, 1); g.fillRect(x + dx, y, w, h);
    for (let yy = 0; yy < h; yy += 6) for (let xx = (yy / 6) % 2 * 3; xx < w; xx += 6) { g.fillStyle(0x000000, 0.18); g.fillCircle(x + dx + xx, y + yy, 1.4); }
    if (l && l.def) { l.s.setPosition(x + dx + w / 2, y + h - 6).setScale(1.8).setRotation(cut > 0.5 ? (i % 2 ? 0.2 : -0.2) : 0).setTint(0x000000).setVisible(true).setAlpha(1); }
    if (cut > 0) {
      const ax = x + dx + 6, ay = y + h * 0.75, bx = x + dx + w - 6, by = y + h * 0.2, q = ease(cut);
      this.front.lineStyle(6, 0xffffff, 1); this.front.lineBetween(ax, ay, ax + (bx - ax) * q, ay + (by - ay) * q);
      this.front.lineStyle(2, col, 1); this.front.lineBetween(ax, ay, ax + (bx - ax) * q, ay + (by - ay) * q); this.front.lineStyle(0);
    }
  }
  /** [0] THE ROOF: rain over the neon city, the beaten waiting at the far edge; he stands at the near edge, still. */
  shot_en_vt_roof(t, k, s) {
    const roof = 300;
    this.enCity(t, roof);
    this.posLosers([[430, roof, 2.0, 0, 1], [500, roof, 2.0, 0, 1], [570, roof, 2.0, 0, 1]], 0x05030a);
    this.idle(140, roof, 2.6, s);
    if (s === 0) sfx('rumble', 0.4, 0.6);
    this.vignette(this.over, 0.5);
  }
  /** [130] IAI: close on his hilt - the rain slows, a glint runs down the scabbard - then the draw: one white line across
   *  the whole screen and a flash. */
  shot_en_vt_draw(t, k, s) {
    const g = this.bg;
    g.fillStyle(0x0a0614, 1); g.fillRect(0, 0, W, H);
    this.glow(g, 320, 180, 260, EP.pink, 0.25);
    for (let i = 0; i < 26; i++) { const sp = this.spots[i]; g.lineStyle(1, 0x9ab0ff, 0.4); const x = sp[0] * W, y = (sp[1] * H + s * 1.2) % H; g.lineBetween(x, y, x - 1, y + 10); }
    g.lineStyle(0);
    const DRAW = 54;
    if (s < DRAW) this.closeUp(300, 150, 6, s);
    else { const A = this.def.moveAnims.neutralB; this.move('neutralB', Math.min(A[1] - 1, 8 + (s - DRAW) / 2), 320, 300, 3.2); }
    if (s > 20 && s < DRAW) { const q = (s - 20) / (DRAW - 20); this.fx.fillStyle(0xffffff, 0.9 * Math.sin(q * Math.PI)); this.fx.fillRect(160 + q * 260, 236 - q * 30, 12, 2); }   // the glint
    if (s === 20) sfx('shing', 0.3, 2.0);
    if (s >= DRAW) {
      const f = s - DRAW, q = ease(f / 6);
      this.front.fillStyle(0xffffff, 1); this.front.fillRect(0, 178, W * q, 4); this.front.fillStyle(EP.pink, 0.6); this.front.fillRect(0, 174, W * q, 12);
      if (f < 8) { this.over.fillStyle(0xffffff, 0.8 * (1 - f / 8)); this.over.fillRect(0, 0, W, H); }
      if (f === 0) { sfx('slash', 0.9, 0.7); sfx('shing', 0.7, 1.2); this.cameras.main.shake(140, 0.01); }
    }
    this.hideLosers();
  }
  /** [220] THE PANELS: three comic panels slam in one after another, each with one of the beaten in it; a white slash
   *  goes through each, SLASH! over them. */
  shot_en_vt_panels(t, k, s) {
    const g = this.bg;
    g.fillStyle(0x101018, 1); g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.fillStyle(EP.pink, 0.06); g.fillTriangle(320, 180, 320 + Math.cos(i * 0.16) * 800, 180 + Math.sin(i * 0.16) * 800, 320 + Math.cos(i * 0.16 + 0.05) * 800, 180 + Math.sin(i * 0.16 + 0.05) * 800); }
    const P = [[30, 40, 180, 280, EP.pink], [230, 40, 180, 280, EP.cyan], [430, 40, 180, 280, EP.lime]];
    this.hideLosers();
    P.forEach(([x, y, w, h, c], i) => {
      const p = clamp((s - i * 26) / 10), cut = clamp((s - i * 26 - 14) / 6);
      if (p <= 0) return;
      if (s === i * 26) sfx('hit', 0.6, 1.2 - i * 0.1);
      if (s === i * 26 + 14) sfx('slash', 0.7, 1.1 + i * 0.15);
      this.enPanel(g, x, y, w, h, c, p, cut, this.losers[i], i);
      if (cut >= 1) this.label(i, 'SLASH!', x + 20, y + 14 + ((s + i) % 4 < 2 ? 0 : 1), 16, '#ffffff').setStroke('#000000', 6);
    });
    if (s < 100) this.hero.setVisible(false);
    else { this.closeUp(560, 250, 4, s); this.hero.setAlpha(clamp((s - 100) / 12)); }
    this.vignette(this.over, 0.3);
  }
  /** [360] LIGHTS OUT: back on the roof, his back to them; he sheathes (CLICK), the beaten drop where they stood, and every
   *  sign in the city goes dark at once - one pink moon left. */
  shot_en_vt_out(t, k, s) {
    const roof = 300, OUT = 60, lights = s < OUT ? 1 : Math.max(0, 1 - (s - OUT) / 4);
    this.enCity(t, roof, lights);
    const fall = (i) => clamp((s - 30 - i * 5) / 18);
    this.posLosers([0, 1, 2].map((i) => [430 + i * 70, roof, 2.0, fall(i) * 1.5 * (i % 2 ? 1 : -1), 1 - fall(i) * 0.4]), 0x05030a);
    const T = this.def.moveAnims.taunt;
    if (s < 40) this.idle(140, roof, 2.6, s, true);
    else this.move('taunt', Math.min(T[1] - 1, (s - 40) / 3), 140, roof, 2.6, this.def, true);
    if (s === 30) sfx('ding', 0.4, 1.8);
    if (s === OUT) { sfx('bighit', 0.7, 0.5); sfx('glitch', 0.4, 0.5); }
    if (s >= OUT) { this.over.fillStyle(0x000000, 0.45 * (1 - lights)); this.over.fillRect(0, 0, W, H); }
    this.vignette(this.over, 0.5);
  }

  // ================================================================ NULL - THE NULL SECOND
  /** The clock tower's face at (x, y), radius r: roman ticks, the hour and minute hands at midnight, the second hand at
   *  `sec` (0..60), grey when `frozen`. */
  enClock(g, x, y, r, sec, frozen = 0) {
    const C = frozen ? EP.greyL : EP.clock, D = frozen ? 0x2a2a30 : EP.clockD;
    g.fillStyle(D, 1); g.fillCircle(x, y, r + 8); g.fillStyle(frozen ? EP.grey : 0xb8a878, 1); g.fillCircle(x, y, r + 4);
    g.fillStyle(C, 1); g.fillCircle(x, y, r);
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, L = i % 5 ? 4 : 12, w = i % 5 ? 1 : 3; g.lineStyle(w, D, 1); g.lineBetween(x + Math.sin(a) * (r - 4), y - Math.cos(a) * (r - 4), x + Math.sin(a) * (r - 4 - L), y - Math.cos(a) * (r - 4 - L)); }
    g.lineStyle(8, D, 1); g.lineBetween(x, y, x + Math.sin(-0.02) * r * 0.5, y - Math.cos(-0.02) * r * 0.5);   // the hour hand
    g.lineStyle(5, D, 1); g.lineBetween(x, y, x + Math.sin(-0.01) * r * 0.82, y - Math.cos(-0.01) * r * 0.82);  // the minute hand
    const a = sec / 60 * Math.PI * 2;
    g.lineStyle(2, frozen ? 0x5a5a64 : EP.red, 1); g.lineBetween(x - Math.sin(a) * r * 0.2, y + Math.cos(a) * r * 0.2, x + Math.sin(a) * r * 0.9, y - Math.cos(a) * r * 0.9); g.lineStyle(0);
    g.fillStyle(D, 1); g.fillCircle(x, y, 6);
  }
  /** Frozen rain: streaks hanging still in the air (grey), or falling when `fall`. */
  enRain(g, t, a, fall) {
    for (let i = 0; i < 60; i++) { const sp = this.spots[i % 40], x = (sp[0] * W + i * 31) % W, y = ((sp[1] * H + i * 17) + (fall ? t * 9 : 0)) % H; g.lineStyle(1, fall ? 0x9ab0ff : 0xe8e8f0, a); g.lineBetween(x, y, x - 1, y + 8); }
    g.lineStyle(0);
  }
  /** [0] 11:59:59: the tower's face fills the sky, the second hand ticking towards midnight; he stands under it. */
  shot_en_nl_clock(t, k, s) {
    const g = this.bg;
    this.sky(g, 0x05030c, 0x1a1030, 8);
    const sec = 50 + Math.min(9, Math.floor(s / 14));
    this.enClock(g, 320, 150, 120, sec);
    g.fillStyle(0x08060e, 1); g.fillRect(0, 300, W, 60);
    this.enRain(this.fx, t, 0.3, true);
    this.posLosers([[460, 302, 2.0, 0, 1], [530, 302, 2.0, 0, 1], [600, 302, 2.0, 0, 1]], 0x04030a);
    this.idle(150, 302, 2.6, s);
    if (s % 14 === 0) sfx('clocktick', 0.5, 0.9);
    this.vignette(this.over, 0.55);
  }
  /** [140] FROZEN: one tick short of midnight it stops - the colour drains, the rain hangs in the air, the beaten freeze
   *  mid-step - and he walks between them. */
  shot_en_nl_frozen(t, k, s) {
    const g = this.bg;
    this.sky(g, 0x2a2a30, 0x6a6a74, 8);
    this.enClock(g, 320, 150, 120, 59.5, 1);
    g.fillStyle(0x3a3a42, 1); g.fillRect(0, 300, W, 60);
    this.enRain(this.fx, t, 0.6, false);
    this.posLosers([[220, 302, 2.0, 0.08, 1], [360, 302, 2.0, -0.08, 1], [500, 302, 2.0, 0.1, 1]], 0x1a1a20);
    const x = 60 + s * 3.2;
    if (s < 150) this.strip('run', s / 8, x, 302, 2.4); else this.idle(x, 302, 2.4, s);
    if (s === 0) { sfx('glitch', 0.6, 0.4); sfx('toll', 0.6, 0.8); this.flash = 4; }
    this.hero.setTint(0xb8b8c4);                                                   // (he's grey too - only the sword's light isn't)
    if (s > 4) this.label(0, 'THE NULL SECOND', 20, 20, 8, '#e8e8f0').setStroke('#000000', 3);
    this.vignette(this.over, 0.6);
  }
  /** [300] CLICK: close on him, the sword going home in its scabbard; CLICK. */
  shot_en_nl_click(t, k, s) {
    const g = this.bg;
    g.fillStyle(0x1e1e24, 1); g.fillRect(0, 0, W, H);
    this.glow(g, 320, 180, 240, 0xd8ccff, 0.15);
    const D = this.def.moveAnims.downB;
    if (s < 30) this.closeUp(300, 160, 6, s); else this.move('downB', Math.min(D[1] - 1, 4 + (s - 30) / 2), 300, 310, 3.4);
    if (s === 46) { sfx('clang', 0.7, 1.8); sfx('ding', 0.5, 2.0); }
    if (s >= 46) this.label(0, 'CLICK.', 420, 120, 26, '#ffffff').setStroke('#000000', 8);
    this.hideLosers();
    this.vignette(this.over, 0.6);
  }
  /** [380] ERASED: colour floods back, the second hand ticks over, cut lines open across the frame and the beaten drop;
   *  the clock reads 00:00:01. */
  shot_en_nl_erased(t, k, s) {
    const g = this.bg;
    this.sky(g, 0x05030c, 0x1a1030, 8);
    this.enClock(g, 320, 150, 120, 1);
    g.fillStyle(0x08060e, 1); g.fillRect(0, 300, W, 60);
    this.enRain(this.fx, t, 0.3, true);
    const cuts = [[0, 120, W, 230], [0, 260, W, 150], [80, 0, 420, H], [W, 40, 160, 320]];
    cuts.forEach(([ax, ay, bx, by], i) => {
      const q = ease((s - 6 - i * 4) / 8); if (q <= 0) return;
      this.front.lineStyle(5, 0xffffff, 0.9 * (1 - clamp((s - 60) / 40))); this.front.lineBetween(ax, ay, ax + (bx - ax) * q, ay + (by - ay) * q);
      this.front.lineStyle(1, 0x9a6aff, 1 - clamp((s - 60) / 40)); this.front.lineBetween(ax, ay, ax + (bx - ax) * q, ay + (by - ay) * q);
      if (s === 6 + i * 4) sfx('slash', 0.6, 0.9 + i * 0.15);
    });
    this.front.lineStyle(0);
    const fall = (i) => clamp((s - 26 - i * 6) / 16);
    this.posLosers([0, 1, 2].map((i) => [220 + i * 140, 302 + fall(i) * 6, 2.0, fall(i) * 1.5 * (i % 2 ? -1 : 1), 1 - fall(i) * 0.5]), 0x04030a);
    this.idle(80, 302, 2.6, s, true);
    if (s === 0) { this.flash = 6; sfx('bighit', 0.8, 0.6); }
    this.label(0, '00:00:01', 270, 290, 14, '#ff4a5a').setStroke('#000000', 4);
    this.vignette(this.over, 0.5);
  }

  // ================================================================ GNASH - LAST CALL
  /** The basement club: brick, a buzzing LAST CALL sign, amp stacks either side of the stage (lip at `stage`), lights
   *  swinging on the beat, a haze. `blown` = the fuse went: only the sign's ghost and emergency red. */
  enClub(t, stage, blown = 0) {
    const g = this.bg, beat = (t % 24) < 3;
    g.fillStyle(EP.club, 1); g.fillRect(0, 0, W, H);
    for (let y = 0; y < stage; y += 10) for (let x = (y / 10) % 2 * 14; x < W; x += 28) { g.fillStyle(0x1a0c14, 1 - blown * 0.7); g.fillRect(x, y, 26, 8); }
    if (!blown) {
      for (let i = 0; i < 4; i++) {                                                     // the lights, swinging
        const a = Math.sin(t * 0.05 + i * 1.7) * 0.5, x = 100 + i * 150, c = [EP.lime, EP.pink, EP.cyan, EP.amber][i];
        g.fillStyle(c, beat ? 0.22 : 0.12); g.fillTriangle(x, 0, x + Math.sin(a) * 300 - 50, H, x + Math.sin(a) * 300 + 50, H);
      }
      const fl = (t % 70) < 3 ? 0.3 : 1;
      g.fillStyle(EP.lime, 0.2 * fl); g.fillRoundedRect(220, 30, 200, 44, 8); g.lineStyle(3, EP.lime, fl); g.strokeRoundedRect(226, 36, 188, 32, 6); g.lineStyle(0);
      this.label(3, 'LAST CALL', 252, 44, 14, '#b4ff3a').setAlpha(fl).setStroke('#2a4a0a', 3);
    } else { g.fillStyle(EP.red, 0.12 + 0.08 * Math.sin(t * 0.3)); g.fillRect(0, 0, W, H); }
    g.fillStyle(EP.wood, 1); g.fillRect(0, stage, W, H - stage); g.fillStyle(EP.woodL, 1); g.fillRect(0, stage, W, 4);
    for (const ax of [20, W - 110]) {                                                   // the amp stacks
      for (let r = 0; r < 3; r++) {
        const y = stage - 60 - r * 58, sh = beat && !blown ? 1 : 0;
        g.fillStyle(EP.amp, 1); g.fillRect(ax - sh, y, 90 + sh * 2, 56); g.fillStyle(0x2a2a30, 1); g.fillRect(ax + 4, y + 4, 82, 48);
        for (const [cx, cy] of [[24, 16], [66, 16], [24, 40], [66, 40]]) { g.fillStyle(0x0a0a0c, 1); g.fillCircle(ax + cx, y + cy, 11 + sh); g.fillStyle(0x3a3a40, 1); g.fillCircle(ax + cx, y + cy, 4); }
      }
    }
  }
  /** The pit: the beaten jumping on the beat in front of the stage (`hands` = arms up holding something over them). */
  enPit(t, y, spread = 1) {
    this.posLosers([0, 1, 2].map((i) => [200 + i * 120 * spread, y - ((t + i * 8) % 24 < 8 ? 10 : 0), 1.9, Math.sin(t * 0.2 + i) * 0.1, 1]), 0x05030a);
  }
  /** [0] THE CLUB: the sign buzzing, the lights swinging, the beaten jumping in the pit; he stands at the lip of the stage. */
  shot_en_gn_club(t, k, s) {
    this.enClub(t, 250);
    this.enPit(t, 340);
    this.idle(320, 250, 2.0, s);
    if (s % 24 === 0) sfx('hit', 0.35, 0.6);
    this.vignette(this.over, 0.5);
  }
  /** [150] THE SLAM: he brings the axe down on the downbeat - the speakers blow the pit back in a ring of sound. */
  shot_en_gn_slam(t, k, s) {
    this.enClub(t, 250);
    const A = this.def.moveAnims.fsmash, HIT = 40, f = s - HIT;
    const push = f > 0 ? ease(f / 20) : 0;
    this.posLosers([0, 1, 2].map((i) => [200 + i * 120 + (i - 1) * 120 * push, 340 - push * 30 * Math.sin(push * 3), 1.9, push * (i - 1) * 0.6, 1]), 0x05030a);
    if (s < HIT - 20) this.idle(320, 250, 2.0, s); else this.move('fsmash', Math.min(A[1] - 1, (s - HIT + 20) / 2), 320, 250, 2.0);
    if (f >= 0) {
      for (let i = 0; i < 3; i++) { const r = f * 9 - i * 40; if (r > 0) { this.fx.lineStyle(6 - i, EP.lime, Math.max(0, 1 - r / 500)); this.fx.strokeEllipse(320, 250, r * 2, r * 0.6); } }
      this.fx.lineStyle(0);
      if (f < 8) { this.over.fillStyle(0xffffff, 0.6 * (1 - f / 8)); this.over.fillRect(0, 0, W, H); }
    }
    if (f === 0) { sfx('bighit', 1, 0.5); sfx('clank', 0.6, 0.6); this.cameras.main.shake(220, 0.015); }
    this.vignette(this.over, 0.5);
  }
  /** [270] STAGE DIVE: he leaps off the stage and surfs the pit on the beaten's hands, axe held high. */
  shot_en_gn_surf(t, k, s) {
    this.enClub(t, 200);
    const x = 60 + s * 3.4, y = s < 30 ? 200 - Math.sin(s / 30 * Math.PI) * 60 + (s / 30) * 70 : 270 - ((t % 24) < 8 ? 6 : 0);
    this.posLosers([0, 1, 2].map((i) => [x - 50 + i * 50 + (s < 30 ? 200 : 0), 360 - ((t + i * 8) % 24 < 8 ? 8 : 0), 2.2, 0, 1]), 0x05030a);
    this.strip(s < 30 ? 'jump' : 'fall', s / 6, x, y, 2.0);
    if (s >= 30) this.hero.setRotation(-0.25);
    if (s === 0) sfx('djump', 0.6, 0.8);
    if (s === 30) sfx('whoosh', 0.5, 0.6);
    this.vignette(this.over, 0.5);
  }
  /** [400] BLOWN FUSE: back on stage he puts the axe through the amp stack - sparks, a bang, the fuse goes; darkness and
   *  two neon X's where his eyes are. */
  shot_en_gn_fuse(t, k, s) {
    const HIT = 36, blown = s > HIT + 10 ? 1 : 0;
    this.enClub(t, 250, blown);
    this.enPit(t, 340, 1);
    const A = this.def.moveAnims.fsmash;
    if (s < HIT - 18) this.idle(440, 250, 2.0, s); else this.move('fsmash', Math.min(A[1] - 1, (s - HIT + 18) / 2), 440, 250, 2.0);
    const f = s - HIT;
    if (f >= 0 && f < 40) for (let i = 0; i < 20; i++) {                               // sparks out of the amp
      const a = -Math.PI / 2 + (i - 10) * 0.16, d = f * (3 + (i % 4));
      this.fx.fillStyle(i % 3 ? 0xffd060 : 0xffffff, 1 - f / 40); this.fx.fillRect(560 + Math.cos(a) * d, 150 + Math.sin(a) * d + f * f * 0.06, 2, 2);
    }
    if (f === 0) { sfx('bighit', 1, 0.6); sfx('clank', 0.8, 0.5); this.cameras.main.shake(200, 0.012); this.flash = 6; }
    if (f === 10) sfx('glitch', 0.6, 0.4);
    if (blown) {
      this.hero.setTint(0x000000); this.over.fillStyle(0x000000, 0.55); this.over.fillRect(0, 0, W, H);
      const ex = 440 + 12, ey = 250 - 116;                                              // his eyes: two neon X's in the dark
      for (const dx of [-7, 7]) { this.front.lineStyle(3, EP.lime, 0.9); this.front.lineBetween(ex + dx - 4, ey - 4, ex + dx + 4, ey + 4); this.front.lineBetween(ex + dx - 4, ey + 4, ex + dx + 4, ey - 4); this.glow(this.front, ex + dx, ey, 12, EP.lime, 0.4); }
      this.front.lineStyle(0);
    }
  }

  // ================================================================ MELODIE - ENCORE
  /** The concert hall: dark boxes, gold chandeliers, the red curtains (`shut` 0..1 drawn closed), the stage's lip at
   *  `stage`, a spotlight on (sx). */
  enHall(t, stage, shut = 0, sx = 320) {
    const g = this.bg;
    g.fillStyle(0x0c0408, 1); g.fillRect(0, 0, W, H);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) { g.fillStyle(0x1a0a10, 1); g.fillRect(i * 74 + 8, 20 + r * 50, 60, 36); g.fillStyle(EP.gold, 0.5); g.fillRect(i * 74 + 8, 54 + r * 50, 60, 2); }
    for (const cx of [140, 500]) {                                                      // the chandeliers
      this.glow(g, cx, 40, 60, EP.goldL, 0.3);
      for (let i = 0; i < 7; i++) { g.fillStyle(EP.goldL, 0.9); g.fillCircle(cx - 30 + i * 10, 44 + Math.abs(i - 3) * -2, 2); }
      g.fillStyle(EP.gold, 1); g.fillRect(cx - 32, 46, 64, 3);
    }
    g.fillStyle(EP.wood, 1); g.fillRect(0, stage, W, H - stage); g.fillStyle(EP.woodL, 1); g.fillRect(0, stage, W, 3);
    g.fillStyle(0xfff6d8, 0.12); g.fillTriangle(sx, -20, sx - 90, stage + 10, sx + 90, stage + 10);   // the spotlight
    g.fillStyle(0xfff6d8, 0.2); g.fillEllipse(sx, stage + 2, 170, 18);
    const cw = 40 + (W / 2 - 40) * ease(shut);                                          // the curtains, either side
    for (const side of [0, 1]) for (let i = 0; i < 8; i++) {
      const x = side ? W - cw + i * cw / 8 : i * cw / 8;
      this.front.fillStyle(i % 2 ? EP.velvet : EP.velvetL, 1); this.front.fillRect(x, 0, cw / 8 + 1, H);
    }
    this.front.fillStyle(EP.velvet, 1); this.front.fillRect(0, 0, W, 18); this.front.fillStyle(EP.gold, 1); this.front.fillRect(0, 18, W, 3);
  }
  /** A note of music at (x, y), `s` px tall, in `col`. */
  enNote(g, x, y, s, col, a) {
    g.fillStyle(col, a); g.fillEllipse(x, y, s * 0.6, s * 0.42); g.fillRect(x + s * 0.24, y - s, 2, s); g.fillTriangle(x + s * 0.24, y - s, x + s * 0.24 + s * 0.4, y - s * 0.6, x + s * 0.24 + 2, y - s * 0.55);
  }
  /** [0] THE HALL: the spotlight on her at center stage; the beaten in the front row, backs to us. */
  shot_en_ml_hall(t, k, s) {
    this.enHall(t, 240);
    this.idle(320, 240, 2.2, s);
    this.posLosers([[220, 372, 2.6, 0, 1], [320, 376, 2.6, 0, 1], [420, 372, 2.6, 0, 1]], 0x05020a);
    if (s === 0) sfx('rumble', 0.3, 1.2);
    if (s === 30) sfx('piano', 0.5, 1);
    this.vignette(this.over, 0.5);
  }
  /** [150] THE CONDUCTOR: the beaten sit as her orchestra behind music stands, bows sawing in time; she conducts
   *  (SYMPHONY NO. 0's baton) and notes rise off them. */
  shot_en_ml_conduct(t, k, s) {
    this.enHall(t, 280);
    const g = this.mid;
    this.posLosers([0, 1, 2].map((i) => [[150, 490, 590][i], 286, 1.8, Math.sin(t * 0.25 + i) * 0.04, 1, true]), 0x1a0a14);
    this.losers.forEach((l, i) => {                                                     // their stands and bows
      if (!l.def) return; const x = [150, 490, 590][i];
      g.fillStyle(0x2a2a30, 1); g.fillRect(x + 22, 230, 2, 56); g.fillRect(x + 10, 226, 26, 14);
      const b = Math.sin(t * 0.25 + i) * 14; g.lineStyle(2, 0xd8c8a0, 1); g.lineBetween(x - 20 + b, 246, x + 10 + b, 256); g.lineStyle(0);
      if ((t + i * 20) % 40 < 20) this.enNote(this.fx, x + 10 + ((t + i * 13) % 40) * 0.6, 220 - ((t + i * 20) % 40) * 2, 10, 0xfff6d8, 1 - ((t + i * 20) % 40) / 40);
    });
    const L = this.def.moveAnims.limit;
    this.move('limit', Math.min(L[1] - 1, 8 + (s / 2) % 40), 320, 280, 2.4);
    if (s % 30 === 0) sfx('piano', 0.25, 2 ** ([0, 4, 7, 12][(s / 30) % 4] / 12));
    this.vignette(this.over, 0.5);
  }
  /** [300] BLOOM: close on her face as five staves sweep round her and notes stream along them; her halo blooms. */
  shot_en_ml_bloom(t, k, s) {
    const g = this.bg;
    g.fillStyle(0x0a0410, 1); g.fillRect(0, 0, W, H);
    this.glow(g, 320, 150, 220 + Math.sin(s * 0.1) * 10, 0xc8b4ff, 0.35);
    for (let j = 0; j < 5; j++) {                                                       // the staves, sweeping in arcs
      const r = 130 + j * 8, a0 = s * 0.02;
      g.lineStyle(1, 0xe8dcff, 0.5); g.beginPath(); g.arc(320, 170, r, a0, a0 + 2.6); g.strokePath();
    }
    g.lineStyle(0);
    for (let i = 0; i < 10; i++) { const a = s * 0.02 + i * 0.26, r = 130 + (i % 5) * 8; this.enNote(this.fx, 320 + Math.cos(a) * r, 170 + Math.sin(a) * r, 12, i % 2 ? 0xffffff : 0xc8b4ff, 0.9); }
    this.closeUp(320, 170, 6, s);
    if (s === 20) { sfx('limitready', 0.5, 1.2); sfx('piano', 0.4, 2); }
    this.hideLosers();
    this.vignette(this.over, 0.5);
  }
  /** [420] CURTAIN CALL: she bows; roses land at her feet; the curtain comes down. */
  shot_en_ml_curtain(t, k, s) {
    this.enHall(t, 240, ease((s - 110) / 50));
    const T = this.def.moveAnims.taunt;
    this.move('taunt', Math.min(T[1] - 1, s / 3), 320, 240, 2.2);
    for (let i = 0; i < 8; i++) {                                                       // roses arcing in from the dark
      const q = clamp((s - 10 - i * 7) / 24); if (q <= 0) continue;
      const x0 = i % 2 ? -20 : W + 20, x = x0 + (300 + i * 6 - x0) * q, y = 380 - Math.sin(q * Math.PI) * 220 + q * (-140 + (i % 3) * 4);
      this.mid.fillStyle(0x3a8a3a, 1); this.mid.fillRect(x - 6, y, 12, 2);
      this.mid.fillStyle(EP.red, 1); this.mid.fillCircle(x + 6, y, 4); this.mid.fillStyle(0xff5a6a, 1); this.mid.fillCircle(x + 5, y - 1, 2);
    }
    this.posLosers([[160, 372, 2.6, 0, 1], [480, 376, 2.6, 0, 1], [600, 372, 2.6, 0, 1]], 0x05020a);
    if (s === 10) sfx('ding', 0.3, 1.6);
    if (s === 110) sfx('whoosh', 0.5, 0.4);
    this.vignette(this.over, 0.5);
  }
}
