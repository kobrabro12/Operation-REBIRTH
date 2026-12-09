// STORY MODE's atmosphere (StoryAtmos's methods are copied onto StoryScene at the bottom of StoryScene.js; a name clash
// throws): stepping into one of the wardens' lands changes the whole screen - a colour wash over the map, a vignette,
// its own weather drifting across the screen, its own music and its name across the middle the first moment you
// arrive. THE NIGHT PARADE: a blood-red night, cherry petals and embers, taiko. THE BLANK CANVAS: warm paper, paint
// flecks dripping, a waltz. THE BRASS FOUNDRY: amber smoke, steam rising and sparks, clockwork. Everywhere else the
// map's own theme plays and the wash fades away. Drawn on the screen camera under the card and the dock (depth 15).
import { REGIONS, nodeById } from '../data/story.js';
import { playMusic } from '../audio/music.js';
import { VIEW_W, VIEW_H } from '../config.js';

// each land's look: the wash (colour, strength), the vignette's colour, its music, and what drifts across the screen
// (colours, how many at once, fall speed px/frame - negative rises, sideways drift, kind: petal / steam / drip / ember)
export const ATMOS = {
  parade: { wash: 0x5a0014, a: 0.2, edge: 0x1a0008, music: 'bgm_story_demon', bits: [{ c: [0xffb0c8, 0xff8aa8, 0xffd8e4], n: 26, vy: 0.55, vx: 0.45, kind: 'petal' }, { c: [0xff5a3a, 0xffb03a], n: 10, vy: -0.5, vx: 0.1, kind: 'ember' }] },
  canvas: { wash: 0xf0d8a8, a: 0.12, edge: 0x2a2010, music: 'bgm_story_paint', bits: [{ c: [0xff6a8a, 0x5ab8ff, 0xffd060, 0x5ad86a, 0x9a5af0], n: 18, vy: 0.4, vx: 0, kind: 'drip' }] },
  foundry: { wash: 0x6a3a08, a: 0.2, edge: 0x140a02, music: 'bgm_story_steam', bits: [{ c: [0xd8d8e0, 0xb8b8c4], n: 14, vy: -0.45, vx: 0.15, kind: 'steam' }, { c: [0xffd060, 0xff8a1a], n: 12, vy: -1.1, vx: 0.4, kind: 'ember' }] },
};
// how fast the wash fades in and out (share of the way per frame), how long a land's name stays on screen (frames)
const EASE = 0.035, TITLE = 150;

/** The wardens' lands' atmosphere (see the top of the file). */
export class StoryAtmos {
  /** Makes the wash layer and its name card (once, in build: they belong to the screen camera). */
  makeAtmos(addText) {
    this.mood = this.add.graphics().setDepth(15);
    this.moodName = addText();
    this.moodK = 0; this.moodKey = null; this.moodBits = []; this.moodTitle = null; this.moodRegion = undefined;
  }

  /** Every frame: which land you're standing in, its music, the wash fading toward it, its weather, its name card. */
  atmosphere() {
    if (!this.mood) return;
    const g = this.mood, t = this.t; g.clear();
    const r = this.step === 'map' ? nodeById(this.sel).region : this.moodKey, A = ATMOS[r];
    if (this.step === 'map' && r !== this.moodRegion) {                      // walked over a border: change the music
      const was = this.moodRegion; this.moodRegion = r;
      playMusic(this, A ? A.music : 'bgm_story_map');
      if (A && was !== undefined) this.moodTitle = { name: REGIONS[r].name, col: REGIONS[r].glow, t: TITLE };
    }
    if (A) this.moodKey = r;
    const want = A && !this.zoomed ? 1 : 0; this.moodK += (want - this.moodK) * EASE;
    const k = this.moodK, M = ATMOS[this.moodKey]; if (!M || k < 0.01) { this.moodBits.length = 0; this.moodName.setVisible(false); return; }
    g.fillStyle(M.wash, M.a * k); g.fillRect(0, 0, VIEW_W, VIEW_H);
    for (let i = 0; i < 6; i++) {                                           // the vignette: bands darkening the edges
      const w = 6 + i * 6, a = 0.11 * k;
      g.fillStyle(M.edge, a); g.fillRect(0, 0, VIEW_W, w); g.fillRect(0, VIEW_H - w, VIEW_W, w); g.fillRect(0, 0, w * 1.6, VIEW_H); g.fillRect(VIEW_W - w * 1.6, 0, w * 1.6, VIEW_H);
    }
    for (const B of M.bits) {                                               // new bits drift in from the edge they come from
      if (this.moodBits.filter((p) => p.B === B).length < B.n && Math.random() < 0.25) {
        const up = B.vy < 0, x = Math.random() * VIEW_W, y = up ? VIEW_H + 4 : -4;
        this.moodBits.push({ B, x: B.kind === 'drip' ? Math.random() * VIEW_W : x, y: B.kind === 'drip' ? Math.random() * VIEW_H * 0.6 : y, life: 0, max: 260 + Math.random() * 200, c: B.c[Math.floor(Math.random() * B.c.length)], ph: Math.random() * 9, s: 0.6 + Math.random() * 0.8 });
      }
    }
    for (const p of this.moodBits) {
      const B = p.B; p.life++;
      const a = Math.min(1, p.life / 30, (p.max - p.life) / 30) * k;
      if (B.kind === 'petal') {                                             // a cherry petal, tumbling
        p.x += B.vx * p.s + Math.sin(t * 0.05 + p.ph) * 0.5; p.y += B.vy * p.s;
        const f = Math.sin(t * 0.12 + p.ph); g.fillStyle(p.c, 0.85 * a); g.fillEllipse(p.x, p.y, 4 + f * 2, 3); g.fillStyle(0xffffff, 0.5 * a); g.fillRect(p.x - 1, p.y - 1, 1, 1);
      } else if (B.kind === 'ember') {                                      // a spark rising, flickering
        p.x += B.vx * p.s + Math.sin(t * 0.09 + p.ph) * 0.3; p.y += B.vy * p.s;
        g.fillStyle(p.c, a * (0.5 + 0.5 * Math.sin(t * 0.3 + p.ph))); g.fillRect(p.x, p.y, 2, 2);
      } else if (B.kind === 'steam') {                                      // a puff of steam, swelling as it rises
        p.x += B.vx * p.s; p.y += B.vy * p.s; const r = 6 + p.life * 0.06;
        g.fillStyle(p.c, 0.1 * a); g.fillCircle(p.x, p.y, r); g.fillCircle(p.x + r * 0.6, p.y + 2, r * 0.7);
      } else {                                                              // a fleck of paint running down, leaving a streak
        p.y += B.vy * p.s * (p.life < 40 ? 0.2 : 1);
        g.fillStyle(p.c, 0.35 * a); g.fillRect(p.x, p.y - 8 * p.s, 2, 8 * p.s); g.fillStyle(p.c, 0.8 * a); g.fillCircle(p.x + 1, p.y, 2);
      }
    }
    this.moodBits = this.moodBits.filter((p) => p.life < p.max && p.y > -20 && p.y < VIEW_H + 20);
    const T = this.moodTitle;                                               // the land's name across the middle
    if (T && T.t > 0 && this.step === 'map') {
      T.t--; const a = Math.min(1, T.t / 25, (TITLE - T.t) / 15) * k;
      g.fillStyle(0x07060e, 0.6 * a); g.fillRect(0, 78, VIEW_W, 34); g.fillStyle(T.col, a); g.fillRect(0, 78, VIEW_W, 1); g.fillRect(0, 111, VIEW_W, 1);
      this.moodName.setText(T.name).setColor('#' + T.col.toString(16).padStart(6, '0')).setAlpha(a).setScale(1 + Math.max(0, T.t - TITLE + 15) * 0.02).setVisible(true);
    } else this.moodName.setVisible(false);
  }
}
