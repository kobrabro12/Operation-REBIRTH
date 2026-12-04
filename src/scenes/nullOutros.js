// NULL's SLUGGER win cutscene (mixed into WinScene like gnashOutros.js; the entry is spread into SKIN_CUTS there).
//   SLUGGER   WALK-OFF - a ballpark at night under the lights: the scoreboard says bottom of the ninth, two outs, down
//             three, the bases loaded; he walks up to the plate and digs in while the beaten wait on the mound and in the
//             field. The pitch - the swing - CRACK. The ball climbs over the outfield wall into the night and the sky
//             fills with fireworks while the scoreboard flips to 4 - 3. Then he trots round the bases, tips his cap at
//             home, and the beaten sit slumped in the dugout. (music: outro_slugger, an organ and the crowd)
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';

const W = VIEW_W, H = VIEW_H;
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const FIRE = [0xe8323a, 0xffffff, 0x5a7aff, 0xffd23f, 0xff8ad0, 0x7affc8];

export const NULL_CUTS = {
  'null:SLUGGER': { fn: 'nl_slug', len: 720, card: 600, name: 'NULL', sub: 'SLUGGER', line: "THAT ONE'S GONE.", music: 'bgm_outro_slugger',
    color: '#ffd23f', stroke: '#8a0a14', shots: [[0, 'ninth'], [200, 'swing'], [330, 'gone'], [470, 'trot']] },
};

/** The shots (WinScene methods shot_nl_slug_<name>(t, k, s)) and the ballpark they're set in. */
export class NullShots {
  /** The ballpark at night: the sky, light towers, the stands full of flashing cameras, the outfield wall (`hz` = its
   *  top), the grass and the infield dirt. `zoom` > 1 = closer. */
  nlPark(t, hz = 190) {
    const g = this.bg;
    this.sky(g, 0x02040e, 0x16204a, 10);
    for (let i = 0; i < 30; i++) { const sp = this.spots[i]; g.fillStyle(0xffffff, 0.4 + 0.4 * ((t + i * 11) % 50 < 25)); g.fillRect(sp[0] * W, sp[1] * hz * 0.5, 1, 1); }
    for (const tx of [70, W - 70]) {                                                    // the light towers
      g.fillStyle(0x1a1e30, 1); g.fillRect(tx - 3, 30, 6, hz - 30);
      g.fillStyle(0x2a2e40, 1); g.fillRect(tx - 26, 22, 52, 16);
      for (let i = 0; i < 6; i++) { g.fillStyle(0xfff6d8, 1); g.fillRect(tx - 24 + i * 8, 24, 6, 12); }
      this.glow(g, tx, 30, 60, 0xfff6d8, 0.35);
    }
    g.fillStyle(0x10162e, 1); g.fillRect(0, hz - 70, W, 70);                            // the stands
    for (let r = 0; r < 6; r++) for (let i = 0; i < 64; i++) {
      const x = i * 10 + (r % 2) * 5, y = hz - 66 + r * 11, c = [0xe8323a, 0xffffff, 0x5a7aff, 0xd8b890, 0x34428a][(i * 7 + r * 3) % 5];
      g.fillStyle(c, 0.55); g.fillRect(x, y + ((t / 6 + i + r) % 9 < 1 ? -2 : 0), 6, 7);
      if ((t + i * 13 + r * 29) % 97 === 0) { this.fx.fillStyle(0xffffff, 0.9); this.fx.fillCircle(x + 3, y + 3, 3); }   // a camera flash
    }
    g.fillStyle(0x1e5a32, 1); g.fillRect(0, hz - 6, W, 14);                              // the wall, its yellow line and 400
    g.fillStyle(0xffd23f, 1); g.fillRect(0, hz - 6, W, 2);
    g.fillStyle(0x2f8a4a, 1); g.fillRect(0, hz + 8, W, H - hz);                          // the grass, mown in stripes
    for (let i = 0; i < 8; i++) { g.fillStyle(0x3a9a56, 1); g.fillRect(i * 80 + 40, hz + 8, 40, H - hz); }
  }
  /** The infield dirt round home plate at (x, y), with the batter's box chalked in and the plate. */
  nlHome(g, x, y) {
    g.fillStyle(0xb07a4a, 1); g.fillEllipse(x, y + 4, 300, 70);
    g.fillStyle(0xc8925a, 1); g.fillEllipse(x, y + 2, 240, 52);
    g.lineStyle(2, 0xffffff, 0.9); g.strokeRect(x - 60, y - 14, 34, 30); g.strokeRect(x + 26, y - 14, 34, 30); g.lineStyle(0);
    g.fillStyle(0xffffff, 1); g.fillTriangle(x - 10, y - 4, x + 10, y - 4, x, y + 8); g.fillRect(x - 10, y - 8, 20, 4);
  }
  /** The scoreboard at (x, y): the inning, HOME / AWAY, the outs, and the bases (lit when someone's on). */
  nlBoard(x, y, home, away, flash = 0) {
    const g = this.mid;
    g.fillStyle(0x0a0c14, 1); g.fillRect(x - 74, y - 34, 148, 68); g.fillStyle(0x1e5a32, 1); g.fillRect(x - 70, y - 30, 140, 60);
    if (flash) { g.fillStyle(0xffd23f, 0.3 * flash); g.fillRect(x - 70, y - 30, 140, 60); }
    this.nlTxt(0, 'INNING 9', x - 64, y - 26, 7, '#ffd23f');
    this.nlTxt(1, 'HOME  ' + home, x - 64, y - 12, 9, '#ffffff');
    this.nlTxt(2, 'AWAY  ' + away, x - 64, y + 4, 9, '#ffffff');
    this.nlTxt(3, 'OUTS 2', x + 6, y - 26, 7, '#ff8a8a');
    for (const [dx, dy] of [[34, 6], [46, -6], [58, 6]]) { g.fillStyle(0xffd23f, 1); g.fillRect(x + dx - 4, y + dy - 4, 8, 8); }   // bases loaded
  }
  /** One of WinScene's text lines (tvLines[i]) set as a scoreboard / caption line. */
  nlTxt(i, txt, x, y, size, color) {
    this.tvLines[i].setText(txt).setPosition(x, y).setFontSize(size).setColor(color).setStroke('#000000', 2).setVisible(true);
  }
  /** Fireworks over the park: `n` bursts that climb and break into rings of colour, on their own clocks. */
  nlFireworks(g, t, n) {
    for (let i = 0; i < n; i++) {
      const per = 70 + (i * 13) % 30, e = (t + i * 23) % per, cx = 60 + ((i * 131) % (W - 120)), cy = 40 + ((i * 47) % 90), col = FIRE[i % FIRE.length];
      if (e < 14) { g.fillStyle(0xfff0c0, 1); g.fillRect(cx - 1, H - (H - cy) * (e / 14), 2, 6); continue; }
      const f = e - 14, r = 4 + 50 * (1 - Math.pow(1 - Math.min(1, f / 28), 2)), a = Math.max(0, 1 - f / (per - 14));
      if (f === 0 && t % 2 === 0) sfx('bighit', 0.2, 1.6 + (i % 4) * 0.15);
      for (let j = 0; j < 26; j++) { const an = j / 26 * Math.PI * 2, d = f * f * 0.012; g.fillStyle(col, a * 0.5); g.fillRect(cx + Math.cos(an) * r * 0.8 - 1, cy + Math.sin(an) * r * 0.8 + d - 1, 2, 2); g.fillStyle(j % 2 ? col : 0xffffff, a); g.fillRect(cx + Math.cos(an) * r - 2, cy + Math.sin(an) * r + d - 2, 4, 4); }
    }
  }

  /** [0] BOTTOM OF THE NINTH: the park under the lights, the scoreboard (down three, bases loaded, two outs); he walks
   *  up to the plate and digs in, the beaten waiting out on the field. */
  shot_nl_slug_ninth(t, k, s) {
    this.nlPark(t, 170);
    this.nlBoard(W - 120, 110, 0, 3);
    this.nlHome(this.mid, 260, 300);
    this.posLosers([[460, 236, 1.1, 0, 1], [560, 214, 0.8, 0, 0.9], [380, 210, 0.75, 0, 0.9]], 0x0a1230);   // the mound and the field
    const walk = ease(s / 110), x = 60 + walk * 170;
    if (s < 110) this.bchStrip('run', s / 6, x, 300, 2.0);
    else this.idle(232, 300, 2.0, s);
    if (s === 0) sfx('airhorn', 0.4, 0.8);
    if (s === 120) sfx('clang', 0.3, 1.4);
    this.vignette(this.over, 0.45);
  }
  /** [200] THE SWING: close on him in his stance; the pitch comes in, the HOME RUN swing - CRACK - a white flash. */
  shot_nl_slug_swing(t, k, s) {
    const g = this.bg;
    this.sky(g, 0x060a1c, 0x1a2450, 8); this.glow(g, 120, 40, 200, 0xfff6d8, 0.25);
    g.fillStyle(0xc8925a, 1); g.fillRect(0, 300, W, 60);
    const CRACK = 60, A = this.def.moveAnims.fsmash;
    if (s < CRACK - 18) this.idle(300, 330, 3.2, s);
    else this.move('fsmash', Math.min(A[1] - 1, Math.floor((s - (CRACK - 18)) / 3) + (s >= CRACK ? 6 : 0)), 300, 330, 3.2);
    if (s < CRACK) {                                                                    // the pitch, in from the right
      const q = Math.max(0, (s - 20) / (CRACK - 20)), bx = W + 30 - (W - 330) * q, by = 210 + 20 * q;
      if (s > 20) { for (let i = 1; i < 6; i++) { this.fx.fillStyle(0xffffff, 0.3); this.fx.fillRect(bx + i * 12, by - 1, 9, 2); } this.fx.fillStyle(0xffffff, 1); this.fx.fillCircle(bx, by, 5); this.fx.fillStyle(0xe8323a, 1); this.fx.fillRect(bx - 3, by - 1, 2, 2); }
    } else {
      const f = s - CRACK;
      if (f < 10) { this.over.fillStyle(0xffffff, 0.85 * (1 - f / 10)); this.over.fillRect(0, 0, W, H); }
      if (f === 0) { sfx('bighit', 1, 0.6); sfx('airhorn', 0.6, 1); this.cameras.main.shake(180, 0.01); }
      const bx = 380 + f * 14, by = 200 - f * 9;                                        // the ball, rocketing off
      this.fx.fillStyle(0xffffff, 1); this.fx.fillCircle(bx, by, 4); for (let i = 1; i < 7; i++) { this.fx.fillStyle(0xffffff, 0.35); this.fx.fillCircle(bx - i * 10, by + i * 6, 2); }
      this.nlTxt(4, 'CRACK!', 380, 120 - f, 22, '#ffd23f'); this.tvLines[4].setStroke('#8a0a14', 6);
    }
    this.hideLosers();
    this.vignette(this.over, 0.5);
  }
  /** [330] GONE: the ball climbs over the outfield wall into the night, the sky fills with fireworks and the scoreboard
   *  flips to 4 - 3. */
  shot_nl_slug_gone(t, k, s) {
    this.nlPark(t, 250);
    this.nlFireworks(this.fx, s, Math.min(8, 1 + Math.floor(s / 14)));
    const u = Math.min(1, s / 70), bx = 120 + 420 * u, by = 300 - 260 * Math.sin(u * Math.PI * 0.6);   // the ball's arc out of the park
    if (u < 1) { this.front.fillStyle(0xffffff, 1); this.front.fillCircle(bx, by, 3 + 2 * (1 - u)); }
    const flipped = s > 80;
    this.nlBoard(W / 2, 120, flipped ? 4 : 0, 3, flipped ? Math.max(0, 1 - (s - 80) / 30) * (s % 8 < 4 ? 1 : 0.3) : 0);
    if (s === 80) sfx('limitready', 0.8, 1);
    if (flipped) { this.nlTxt(5, 'WALK-OFF GRAND SLAM!', W / 2, 170, 12, '#ffd23f'); this.tvLines[5].setOrigin(0.5, 0).setStroke('#8a0a14', 5); }
    this.hideLosers(); this.hero.setVisible(false);
  }
  /** [470] THE TROT: he rounds the bases at an easy jog under the fireworks and tips his cap at home; the beaten sit
   *  slumped in the dugout. */
  shot_nl_slug_trot(t, k, s) {
    this.nlPark(t, 160);
    this.nlFireworks(this.fx, s + 200, 5);
    this.nlHome(this.mid, 420, 300);
    const g = this.bg;                                                                   // the dugout (behind them), the beaten slumped on the bench
    g.fillStyle(0x0a0c14, 1); g.fillRect(20, 250, 200, 70); g.fillStyle(0x34428a, 1); g.fillRect(20, 246, 200, 6);
    this.posLosers([[60, 312, 1.0, 0.2, 1, true], [110, 312, 1.0, -0.15, 1, true], [160, 312, 1.0, 0.25, 1, true]], 0x0a1230);
    if (s < 90) this.bchStrip('run', s / 8, 200 + s * 2.45, 300, 2.0);   // (rounding third, home)
    else if (s < 110) this.move('downB', Math.min(this.def.moveAnims.downB[1] - 1, Math.floor((s - 90) / 2) + 4), 420, 300, 2.0);
    else this.idle(420, 300, 2.0, s);
    if (s === 90) sfx('ding', 0.6, 1.2);
    this.vignette(this.over, 0.45);
  }
}
