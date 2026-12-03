// A fighter's Japanese call-outs: the Japanese pops up big beside them, the English small in its bottom-right corner;
// it hangs a moment, drifts up and fades (the way NULL talks - fighterNull.js has his own copy, this is the shared one).
// `new JpVoice(fighter)` once, `say(jp, en)` for a line, `pop(jp, en, x, y)` for a small one somewhere in the world (a
// hit's flash), `step()` every frame. Phaser texts in the world layer, pooled; off in the title demo.
import { FONT } from '../config.js';

// the Japanese font (the pixel font has no CJK)
export const JP_FONT = '"Hiragino Sans","Yu Gothic","Meiryo","Noto Sans CJK JP","Noto Sans JP","MS Gothic",sans-serif';
// how long a call-out stays (frames), how long it pops in and fades, how many at once
const SAY = { life: 62, pop: 7, fade: 14, max: 4 };

/** One fighter's voice: their lines and their little pops. */
export class JpVoice {
  /** `f` = the fighter (its `pal.mid` strokes the Japanese, `pal.accent` colours the English). */
  constructor(f) { this.f = f; this.lines = []; this.pops = []; }

  /** Says a line beside their head (older lines step up out of the way). `quiet` = smaller. */
  say(jp, en, quiet = false) {
    const f = this.f, M = f.match; if (!M || M.demo || !M.add) return;
    for (const o of this.lines) o.y -= 20;
    this.make(jp, en, f.x + f.facing * 26, f.y - (f.def.headTop || 60) - 14, quiet ? 13 : 17, this.lines);
  }
  /** A small one at world (x, y) - a hit's flash. */
  pop(jp, en, x, y) {
    const M = this.f.match; if (!M || M.demo || !M.add) return;
    this.make(jp, en, x, y, 10, this.pops);
  }
  /** Makes (or reuses the oldest) call-out in list `L`, the Japanese `size` px tall. */
  make(jp, en, x, y, size, L) {
    const M = this.f.match, P = this.f.pal, hx = (v) => '#' + (v >>> 0).toString(16).padStart(6, '0');
    let o = L.length >= SAY.max ? L.shift() : null;
    if (!o || !o.jp.scene) {
      const j = M.add.text(0, 0, '', { fontFamily: JP_FONT, fontSize: '32px', fontStyle: 'bold', color: '#ffffff', stroke: hx(P.mid), strokeThickness: 6 }).setOrigin(0.5).setDepth(9);
      const e = M.add.text(0, 0, '', { fontFamily: FONT, fontSize: '8px', color: hx(P.accent ?? P.light), stroke: '#06040c', strokeThickness: 3 }).setOrigin(1, 0).setDepth(9);
      M.addWorld(j, e); o = { jp: j, en: e };
    }
    o.jp.setText(jp).setStroke(hx(P.mid), 6); o.en.setText(en).setColor(hx(P.accent ?? P.light));
    Object.assign(o, { x, y, size, t: 0, tilt: ((this.f.age * 7) % 9 - 4) * 0.012 });
    L.push(o); this.place(o);
  }
  /** Places one for its age: pops in big, settles, drifts up, fades; the English at the Japanese's bottom-right corner. */
  place(o) {
    const k = o.t < SAY.pop ? 1.5 - 0.5 * o.t / SAY.pop : 1, s = (o.size / 32) * k;
    const a = o.t > SAY.life - SAY.fade ? (SAY.life - o.t) / SAY.fade : Math.min(1, o.t / 3 + 0.4);
    const y = o.y - o.t * 0.25, shake = o.t < 5 ? (o.t % 2 ? 1 : -1) : 0;
    o.jp.setPosition(o.x + shake, y).setScale(s).setRotation(o.tilt).setAlpha(a).setVisible(true);
    o.en.setPosition(o.x + o.jp.width * s / 2 + 2, y + o.jp.height * s / 2 - 3).setScale(o.size >= 13 ? 1 : 0.75).setAlpha(a).setVisible(true);
  }
  /** Every frame: ages them, hides the finished ones. */
  step() {
    for (const L of [this.lines, this.pops]) {
      for (const o of L) { if (!o.jp.scene) continue; o.t++; if (o.t >= SAY.life) { o.jp.setVisible(false); o.en.setVisible(false); } else this.place(o); }
      for (let i = L.length - 1; i >= 0; i--) if (L[i].t >= SAY.life && L.length > SAY.max - 1) L.splice(i, 1);
    }
  }
}
