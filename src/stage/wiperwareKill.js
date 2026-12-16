// WIPERWARE's FINAL KILL (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js; a name used twice
// throws): the last player standing, on their last life, is about to fly off - and he doesn't let them. His cursor
// catches them at the edge of the world (a red selection box, TARGET LOCKED on his screen), DRAGS them to the middle
// of SECTOR ZERO and holds them there while he taunts them with Mason's clips (every `kill_<n>.ogg` in
// public/assets/audio/wiperware/, in order, his grinning TAUNT face mouthing them), then spreads both hands wide and
// claps them together on them: they burst into pixels. DELETED. - and only then is it the real KO.
// Only watched (the sim and a skipped cutscene go straight to the KO: `now`).
import { FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';
import { VOICE_MOUTH, VOICE_RATE } from './wiperwareVoice.js';

// Mason's taunts for the final kill, in order: every clip named kill_<n> (wiperware_voice.py lists what's there)
export const KILL_LINES = Object.keys(VOICE_MOUTH).filter((k) => /^kill_\d+$/.test(k)).sort((a, b) => +a.slice(5) - +b.slice(5));
// the cutscene's frames: the cursor reaches you, CLICK, the drag to the middle, the drop; then each taunt (plus `gap`
// frames after it); then from `smash`: hands spread, wind back, the clap, DELETED., he laughs, the KO
const KILL = { reach: 34, drag: [44, 118], drop: 118, taunt: 150, gap: 24, spread: 0, wind: 46, clap: 64, hit: 70, laugh: 116, end: 176, centre: { x: 0, y: -118 } };
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (q) => { q = Math.max(0, Math.min(1, q)); return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; };
/** How many frames a taunt clip lasts (its lip-sync track: one step per 1/VOICE_RATE s). */
const lineLen = (k) => Math.ceil(VOICE_MOUTH[k].length * 60 / VOICE_RATE);

/** THE FINAL KILL: his finisher on the fight-ending KO (methods copied onto WiperwareBossStage). */
export class WiperKill {
  /**
   * MatchScene.onKO asks first: is this KO the one that ends the fight (the last player standing, on their last
   * life)? Then he catches them instead - the FINAL KILL starts and the KO waits for it (returns true).
   */
  catchKO(match, f) {
    const B = this.boss;
    if (!B || B.dying || B.gloat || match.over || this.cut || this.intro || this.wiping || f.wwKill) return false;
    if (!this.watched || !this.introParts || match.mode === 'time' || match.mode === 'stamina' || match.isTraining) return false;
    if (f.stocks !== 1 || match.fighters.some((o) => o !== f && !o.eliminated)) return false;
    this.startKill(match, f);
    return true;
  }
  /** Starts the FINAL KILL on `f`: they freeze where they are (just inside the edge), and the cutscene runs. */
  startKill(match, f) {
    const s = this.killStart = KILL.taunt + KILL_LINES.reduce((n, k) => n + lineLen(k) + KILL.gap, 0) + (KILL_LINES.length ? 0 : 60);
    f.x = Math.max(-560, Math.min(560, f.x)); f.y = Math.max(-330, Math.min(290, f.y)); f.vx = 0; f.vy = 0;
    if (f.grabbed) { f.grabbed.grabbedBy = null; f.grabbed.setState('air'); f.grabbed = null; }
    if (f.grabbedBy) { f.grabbedBy.grabbed = null; f.grabbedBy.setState('idle'); f.grabbedBy = null; }
    if (f.stopChargeSound) f.stopChargeSound();
    this.startCut(match, 'kill', s + KILL.end, () => this.killNow(match, f));
    this.ensureUI(match);
    const sc = this.screenAt();
    this.kill = { f, x0: f.x, y0: f.y, cx: sc.x, cy: sc.y + 30, sel: 0, held: false, line: -1, smash: s };
    if (!this.klLabel) { this.klLabel = match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '8px', color: '#ffffff', stroke: '#14040a', strokeThickness: 3 }).setOrigin(0, 1); match.addWorld(this.klLabel); }
    this.cut.shot = { x: f.x * 0.85, y: f.y - 20, zoom: 1.5 }; this.cut.snap = true;
    duckMusic(0.35); sfx('glitch', 1, 0.5); sfx('buzz', 0.5, 0.6); match.shake(6, 8); this.flash(0xff2020, 0.35); this.glitchK = 1;
    this.face = 'kl_lock'; this.faceT = 0;
  }
  /** The KO after the FINAL KILL (or the moment it's skipped): they're gone; the real KO ends the fight. */
  killNow(match, f) {
    this.kill = null; if (this.klLabel) this.klLabel.setVisible(false);
    duckMusic(1); this.hush();
    f.x = KILL.centre.x; f.y = KILL.centre.y; f.wwKill = true; f.alive = true;   // (the smash hid them as not alive)
    if (!f.eliminated) match.onKO(f);
  }
  /**
   * One frame of THE FINAL KILL (cutStep, `kind` 'kill'). `once` runs a beat once; `t` is the cutscene's frame.
   */
  killCut(match, C, t, once) {
    const K = this.kill; if (!K) return;
    const f = K.f, s = this.screenAt(), c = KILL.centre, S = K.smash;
    const shot = (x, y, zoom, snap = false) => { C.shot = { x, y, zoom }; if (snap) C.snap = true; };
    if (t <= KILL.reach) {                                                              // CAUGHT: his cursor flies out to you
      const q = ease(t / KILL.reach); K.cx = lerp(s.x, f.x + 8, q); K.cy = lerp(s.y + 30, f.y - 20, q); K.sel = 0;
      if (t === 10) this.glitchK = 0;
      shot(f.x * 0.85, f.y - 20, 1.5);
    }
    once('click', KILL.reach, () => { K.held = true; sfx('menu', 1, 1.2); sfx('ding', 0.7, 1.3); match.shake(4, 4); this.say('SELECTED: 1 USER.', 30); });
    if (t > KILL.reach && t < KILL.drag[0]) K.sel = Math.min(1, (t - KILL.reach) / 8);
    if (t >= KILL.drag[0] && t <= KILL.drag[1]) {                                       // THE DRAG: to the middle of SECTOR ZERO
      const q = ease((t - KILL.drag[0]) / (KILL.drag[1] - KILL.drag[0]));
      f.x = lerp(K.x0, c.x, q); f.y = lerp(K.y0, c.y, q) - Math.sin(q * Math.PI) * 40;
      K.cx = f.x + 8; K.cy = f.y - 20; K.sel = 1;
      if (t % 5 === 0) this.pix.push({ x: f.x + (Math.random() - 0.5) * 20, y: f.y - Math.random() * 40, vx: 0, vy: 0, life: 30, s: 3, c: 0xff3a3a });
      if (t % 10 === 0) sfx('servo', 0.4, 1.4);
      shot(lerp(f.x, 0, 0.3), f.y - 30, 1.35);
    }
    once('drag', KILL.drag[0], () => { this.bigBar = { text: 'MOVING USER TO SECTOR_ZERO\\CENTER', t: 0, n: KILL.drag[1] - KILL.drag[0] }; sfx('dialup', 0.4, 1.2); });
    once('drop', KILL.drop, () => { f.x = c.x; f.y = c.y; this.bigBar = null; sfx('clang', 0.9, 0.7); sfx('bighit', 0.6, 0.7); match.shake(8, 10); this.flash(0xffffff, 0.3); shot(0, -140, 1.05, true); this.play('roar', { hold: true }); this.face = 'kl_lock'; });
    if (t > KILL.drop) { f.x = c.x; f.y = c.y + Math.sin(t * 0.08) * 2; K.cx = c.x + 30 + Math.sin(t * 0.05) * 3; K.cy = c.y - 60; }
    // THE TAUNTS: each clip in turn, the camera cutting between his grinning screen and you, stuck in his window
    let at = KILL.taunt;
    KILL_LINES.forEach((k, i) => {
      const n = lineLen(k), from = at; at += n + KILL.gap;
      once('line' + i, from, () => { K.line = i; this.voice(k); this.play(i % 2 ? 'lean' : 'idle', { hold: i % 2 === 1 }); match.shake(4, 4); C.snap = true; sfx('glitch', 0.5, 0.6 + i * 0.2); });
      if (t >= from && t < from + n) {
        const u = t - from, lv = +(VOICE_MOUTH[k][Math.floor(u / (60 / VOICE_RATE))] || 0);
        if (i % 2 === 0) shot(s.x + (lv >= 2 ? (Math.random() - 0.5) * 3 : 0), s.y + 22, 2.0 + u / n * 0.6);   // close on his screen
        else shot(lerp(c.x, s.x, 0.35), c.y - 40, 1.6 + u / n * 0.3);                                         // you, and him over you
        this.vignK = 0.2 + lv * 0.15;
        for (const h of this.hands) this.aimHand(h, c.x + h.s * (120 + Math.sin(t * 0.06 + h.s) * 10), c.y + 30 + Math.cos(t * 0.05) * 8, -Math.PI / 2 + h.s * 0.3, 'claw', 0.06);   // (hovering over you)
      }
    });
    if (!KILL_LINES.length) once('nolines', KILL.taunt, () => { this.face = 'kl_talk1'; this.say('ANY LAST WORDS? NO? GOOD.', 30); shot(s.x, s.y + 22, 2.2, true); });
    const u = t - S;                                                                      // THE CLAP
    once('spread', S + KILL.spread, () => {
      this.hush(); this.vignK = 0.35; this.face = 'kl_grin'; this.play('roar', { hold: true }); sfx('servo', 1, 0.6); sfx('laugh', 0.6, 0.7); shot(c.x, c.y - 30, 1.5, true);
      for (const h of this.hands) this.aimHand(h, c.x + h.s * 150, c.y + 36, -Math.PI / 2 + h.s * 0.12, 'open', 0.12);
    });
    once('wind', S + KILL.wind, () => { for (const h of this.hands) this.aimHand(h, c.x + h.s * 200, c.y + 32, -Math.PI / 2 + h.s * 0.25, 'open', 0.2); sfx('servo', 0.8, 0.9); K.sel = 1; });
    if (u >= KILL.wind && u < KILL.clap) shot(c.x, c.y - 30, 1.5 + (u - KILL.wind) / (KILL.clap - KILL.wind) * 0.5);
    once('clap', S + KILL.clap, () => { for (const h of this.hands) this.aimHand(h, c.x + h.s * 30, c.y + 38, -Math.PI / 2, 'open', 0.55); this.face = 'kl_smash'; });
    once('hit', S + KILL.hit, () => {                                                    // SMASHED INTO PIXELS
      K.held = false; K.gone = true; f.alive = false; f.sprite.setVisible(false); f.tag.setVisible(false); f.fx.clear(); f.fxBack.clear();
      this.flash(0xffffff, 1); match.shake(26, 26); sfx('bighit', 1, 0.4); sfx('glass', 1, 0.7); sfx('glitch', 1, 0.5); sfx('ko', 1);
      const cols = [f.color || 0xffffff, 0xffffff, 0xff3a3a, 0x141416, f.pal && f.pal.shade ? f.pal.shade : 0x8a8a96];
      for (let i = 0; i < 220; i++) { const q = Math.random() * Math.PI * 2, v = 1 + Math.random() * 9; this.pix.push({ x: c.x + (Math.random() - 0.5) * 24, y: c.y - 10 - Math.random() * 40, vx: Math.cos(q) * v, vy: Math.sin(q) * v * 0.7 - 2, g: 0.15, life: 60 + Math.random() * 70, s: 2 + Math.random() * 5, c: cols[i % cols.length] }); }
      this.cdown = { text: 'DELETED.', k: 0, go: true, sc: 0.6 }; shot(c.x, c.y - 30, 1.25, true);
    });
    if (this.cdown && this.cdown.go && u >= KILL.hit) this.cdown.k = (u - KILL.hit) / (KILL.end - KILL.hit);
    if (u > KILL.hit && u < KILL.laugh && u % 4 === 0) this.pix.push({ x: c.x + (Math.random() - 0.5) * 30, y: c.y + 10, vx: (Math.random() - 0.5), vy: 1 + Math.random(), g: 0.1, life: 50, s: 2 + Math.random() * 3, c: [0xff3a3a, 0xffffff, f.color || 0xffffff][u % 3] });   // (dust between his palms)
    once('laugh', S + KILL.laugh, () => { this.face = 'laughing'; sfx('laugh', 1, 0.55); for (const h of this.hands) this.aimHand(h, c.x + h.s * 90, c.y + 20, -Math.PI / 2 + h.s * 0.5, 'open', 0.08); shot(0, -140, 1.0); this.say('USER DELETED.', 40); });
  }
  /** THE FINAL KILL's pieces in the world (topG, over the fighters): the red selection box round you, its label, his cursor. */
  drawKill(g) {
    const K = this.kill; if (!this.klLabel) return;
    if (!K || K.gone || K.sel <= 0) { this.klLabel.setVisible(false); if (K && !K.gone) this.drawKillCursor(g, K); return; }
    const f = K.f, w = 54 * K.sel, h = 76 * K.sel, x = f.x - w / 2, y = f.y - h + 6, on = Math.floor(this.t / 4) % 2;
    g.fillStyle(0xff2020, 0.12); g.fillRect(x, y, w, h);
    g.lineStyle(1, 0xff3a3a, 1);
    for (let i = 0; i < w; i += 6) { if ((i / 6 + on) % 2) continue; g.lineBetween(x + i, y, x + Math.min(w, i + 3), y); g.lineBetween(x + i, y + h, x + Math.min(w, i + 3), y + h); }   // (marching ants)
    for (let i = 0; i < h; i += 6) { if ((i / 6 + on) % 2) continue; g.lineBetween(x, y + i, x, y + Math.min(h, i + 3)); g.lineBetween(x + w, y + i, x + w, y + Math.min(h, i + 3)); }
    for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { g.fillStyle(0xffffff, 1); g.fillRect(cx - 2, cy - 2, 4, 4); }   // (handles)
    if (K.sel >= 1) this.klLabel.setVisible(true).setText('USER_P' + ((f.slot ?? 0) + 1) + '.EXE  [LOCKED]').setPosition(x, y - 3);
    this.drawKillCursor(g, K);
  }
  /** His mouse cursor in the FINAL KILL (white, red while it holds you). */
  drawKillCursor(g, K) {
    const pts = [[0, 0], [0, 15], [4, 11], [7, 18], [9, 17], [6, 10], [11, 10]].map(([px, py]) => ({ x: K.cx + px, y: K.cy + py }));
    g.fillStyle(0x0b0306, 1); g.fillPoints(pts.map((p) => ({ x: p.x + 1, y: p.y + 1 })), true);
    g.fillStyle(K.held ? 0xff2a2a : 0xffffff, 1); g.fillPoints(pts, true); g.lineStyle(1, 0x0b0306, 1); g.strokePoints(pts, true);
  }
}
