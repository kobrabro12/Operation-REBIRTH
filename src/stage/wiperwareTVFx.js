// THE POP-UP HEART's LOOK, VOICE AND LAST STAND (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js;
// a name used twice throws). In the spirit of the cosmic-horror final battles of 90s console RPGs, all original:
// - THE DREAM BACKGROUND (`tvPaintBg`): a 160x90 canvas repainted every other frame and stretched over the whole view -
//   a swirl and an interlaced checker, every row slid sideways by its own sine wave (odd rows the other way), colours
//   cycling through a red-and-black palette, and A FACE in it (`FACE_MASK`) that drifts in and out of the swirl, warped.
//   It goes faster and wilder with the heart's anger (`anger()`), flashes gold when someone prays.
// - THE BATTLE TEXT (`tvSay`): an RPG battle box at the top, typed out a letter at a time: what it does, how you feel.
// - Two attacks you can barely see: THOUGHT WAVE (`hwave`) and YOU CANNOT SEE IT (`hunseen`).
// - (Beating it: Elias's files - wiperwareTVMem.js; the dream flashes gold (`prayK`) when one is restored.)
import { VIEW_W, FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { duckMusic } from '../audio/music.js';
import { PHASE } from './wiperwareBossStage.js';

// the dream background: canvas size, how often it's repainted (frames)
const BG = { w: 160, h: 90, every: 2 };
// its palettes (dark -> bright), the usual one and the prayer's
const PAL = {
  red: [0x030001, 0x0c0106, 0x1c020a, 0x320410, 0x520614, 0x7a0a18, 0xa8141e, 0xd8402a],
  gold: [0x0a0610, 0x2a1a30, 0x5a3a50, 0x8a5a5a, 0xc08a5a, 0xe8c070, 0xfff0a0, 0xffffff],
};
// THOUGHT WAVE: warning, how long it runs, its thickness, damage
const WAVE = { warn: 56, run: 190, thick: 15, dmg: 9 };
// YOU CANNOT SEE IT: how many unseen strikes, frames each is felt before it lands, its radius, damage
const UNSEEN = { n: 3, feel: 52, r: 38, dmg: 12 };
// the battle text for each attack (lines typed into the box when it starts)
const SAYS = {
  hcascade: ['* THE POP-UP HEART opened something.', '* It will not close.'],
  hpulse: ['* THE POP-UP HEART\'s beat is getting louder.'],
  hcursor: ['* Something is pointing at you.'],
  hdialog: ['* THE POP-UP HEART asks you a question.', '* There is only one answer.'],
  hdrag: ['* You are being selected.'],
  hbsod: ['* The world turned blue.', '* Your feet are not safe.'],
  hwave: ['* THE POP-UP HEART is thinking.', '* The thought is very, very loud.'],
  hunseen: ['* You cannot see what it is doing.', '* ...you can feel it, though.'],
};
// lines it says between attacks, now and then
const IDLE = ['* You feel your saved files being read.', '* It\'s laughing. It\'s crying. It\'s both.', '* The windows are watching you.', '* Somewhere, a fan is spinning far too fast.', '* It remembers every file it ever kept.', '* You hear a dial tone inside your head.'];

/** WIPERWARE's secret phase's dream background, battle text, unseen attacks and THE LAST STAND. */
export class WiperTVFx {
  // ------------------------------------------------------------------ the dream background
  /** Makes the dream background's canvas and its image (world, under the heart) - from draw(). */
  tvMakeBg(s, world) {
    const tex = s.textures.exists('ww_tvbg') ? s.textures.get('ww_tvbg') : s.textures.createCanvas('ww_tvbg', BG.w, BG.h);
    tex.setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.tvTex = tex; this.tvPix = tex.context.createImageData(BG.w, BG.h);
    this.tvBgIm = s.add.image(0, 0, 'ww_tvbg').setVisible(false); world.push(this.tvBgIm);
    // the tables: each pixel's angle and distance from the middle, and THE FACE (0 nothing, 1 its outline, 2 a hole)
    const n = BG.w * BG.h; this.tvAng = new Float32Array(n); this.tvRad = new Float32Array(n);
    for (let y = 0; y < BG.h; y++) for (let x = 0; x < BG.w; x++) { const dx = x - BG.w / 2, dy = (y - BG.h / 2) * 1.4; this.tvAng[y * BG.w + x] = Math.atan2(dy, dx); this.tvRad[y * BG.w + x] = Math.hypot(dx, dy); }
    this.tvFace = faceMask();
  }
  /** Makes the battle box (UI layer) - from makeBoss. */
  tvMakeBox(match) {
    this.tvBoxG = match.add.graphics().setDepth(38).setVisible(false);
    this.tvBoxT = match.add.text(34, 20, '', { fontFamily: FONT, fontSize: '7px', color: '#ffffff', lineSpacing: 6 }).setDepth(39).setVisible(false);
    match.addUI(this.tvBoxG, this.tvBoxT);
  }
  /** The battle text for attack `name` as it starts. */
  tvAtkSay(name) { if (SAYS[name]) this.tvSay(SAYS[name], 110); }
  /** How wild it is now: 0 calm .. 1 frantic (from the heart's health, THE LAST STAND and the attack). */
  anger() {
    const T = this.tv; if (!T) return 0;
    const B = this.boss, seg = B.max * (PHASE.format - PHASE.wipe), k = 1 - Math.max(0, Math.min(1, (B.hp - B.max * PHASE.wipe) / seg));
    return Math.min(1, k * 0.7 + (T.unreach ? 0.3 : 0) + (T.wild || 0));
  }
  /** Repaints the dream background (every BG.every frames) and lays it over the camera's whole view. */
  tvPaintBg(match) {
    const T = this.tv, im = this.tvBgIm; if (!im) return;
    im.setVisible(!!T); if (!T) return;
    const cam = match.worldCam, v = cam.worldView;
    if (v.width > 0) im.setPosition(v.centerX, v.centerY).setDisplaySize(v.width * 1.12, v.height * 1.12);
    if (T.t % BG.every) return;
    const t = T.t, ang = this.anger(), pray = T.prayK || 0, d = this.tvPix.data, W = BG.w, H = BG.h, F = this.tvFace;
    const pal = PAL.red, gp = PAL.gold, N = pal.length, sp = 1 + ang * 1.6, amp = 3 + ang * 9 + (T.wild || 0) * 10;
    const fk = T.hideK ? 1 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.012)) * (0.5 + ang * 0.5);       // (THE FACE fades in and out)
    for (let y = 0; y < H; y++) {
      const ox = Math.sin(y * 0.18 + t * 0.045 * sp) * amp * (y & 1 ? 1 : -1), oy = Math.sin(y * 0.05 + t * 0.02) * 4;   // (each row slides its own way)
      const fx = Math.sin(y * 0.21 + t * 0.07) * (2 + ang * 3);
      for (let x = 0; x < W; x++) {
        const i = y * W + x, a = this.tvAng[i], r = this.tvRad[i];
        const sw = Math.sin(a * 3 + r * 0.22 - t * 0.05 * sp + Math.sin(r * 0.06 + t * 0.017) * 2.2);      // the swirl
        const ck = (((x + ox) >> 3) + ((y + oy + t * 0.3) >> 3)) & 1;                                     // the interlaced checker
        let c = Math.floor((sw * 0.5 + 0.5) * 3.2 + ck * 1.6 + t * 0.05 * sp) % 6;                    // (mostly the dark end; THE FACE and the light take the rest)
        const fxi = Math.round(x + fx), m = fxi >= 0 && fxi < W ? F[y * W + fxi] : 0;
        if (m === 1 && fk > 0.3) c = Math.min(N - 1, c + Math.round(4 * fk)); else if (m === 2 && fk > 0.25) c = 0;
        const col = pray > 0.05 && ((x + y + t) & 3) < pray * 4 ? gp[c] : pal[c];
        d[i * 4] = col >> 16; d[i * 4 + 1] = (col >> 8) & 255; d[i * 4 + 2] = col & 255; d[i * 4 + 3] = 255;
      }
    }
    this.tvTex.context.putImageData(this.tvPix, 0, 0); this.tvTex.refresh();
  }

  // ------------------------------------------------------------------ the battle text
  /** Types `lines` into the battle box at the top (replacing what's there). */
  tvSay(lines, hold = 150) { if (!this.tv) return; this.tv.box = { lines, t: 0, n: lines.join('\n').length, hold }; }
  /** The battle box, a frame: typing (with a blip every other letter), holding, then gone; idle lines now and then. */
  stepTVText() {
    const T = this.tv; if (!T) return;
    const X = T.box;
    if (X) { X.t++; if (X.t < X.n * 2 && X.t % 4 === 0 && X.lines.join('\n')[X.t >> 1] !== ' ') sfx('menu', 0.12, 2.2); if (X.t > X.n * 2 + X.hold) T.box = null; }
    else if (T.ready && !this.boss.atk && !this.cut && T.t % 420 === 200) this.tvSay([IDLE[Math.floor(Math.random() * IDLE.length)]], 120);
  }
  /** Draws the battle box (UI layer): a black box, a white double border with rounded corners, the typed lines. */
  drawTVText() {
    const g = this.tvBoxG, tx = this.tvBoxT; if (!g) return;
    const X = this.tv && this.tv.box; g.clear(); g.setVisible(!!X); tx.setVisible(!!X); if (!X) return;
    const w = VIEW_W - 220, h = 12 + 13 * X.lines.length, x = 110, y = 44;                            // (under the health bar)
    g.fillStyle(0x000000, 0.92); g.fillRoundedRect(x, y, w, h, 6); g.lineStyle(2, 0xffffff, 1); g.strokeRoundedRect(x + 2, y + 2, w - 4, h - 4, 5); g.lineStyle(1, 0x9a9aa8, 1); g.strokeRoundedRect(x + 5, y + 5, w - 10, h - 10, 3);
    tx.setPosition(x + 12, y + 8).setText(X.lines.join('\n').slice(0, Math.floor(X.t / 2)));
  }

  // ------------------------------------------------------------------ attacks you can barely see
  // THOUGHT WAVE: the dream goes wild; a band of its own light snakes across the room, rising and falling - stay off it
  /** THOUGHT WAVE starts: a thin flicker where the band will be, the dream speeding up. */
  start_hwave(match, a) {
    const hard = this.boss.cfg.tier >= 1;
    a.amp = hard ? 70 : 55; a.k = 0.018; a.ph = Math.random() * 6; a.v = hard ? 0.05 : 0.04; a.base = -70; a.warn = this.sp(WAVE.warn); a.hid = this.nid('wave');
    this.tv.wave = a; sfx('dialup', 0.5, 0.5); sfx('rumble', 0.5, 0.4);
  }
  /** The band's height at x. */
  waveY(a, x) { return a.base + Math.sin(x * a.k + a.ph) * a.amp + Math.sin(x * a.k * 2.7 - a.ph * 1.3) * a.amp * 0.25; }
  /** THOUGHT WAVE, a frame. */
  atk_hwave(match, a, out) {
    const T = this.tv; T.wild = Math.min(1, a.t / 40) * 0.6;
    a.on = a.t >= a.warn; a.ph += a.on ? a.v : a.v * 0.2; a.base = -70 + Math.sin(a.t * 0.025) * 30;
    if (a.on) {
      if ((a.t - a.warn) % 36 === 0) a.hid = this.nid('wave');
      if (a.t % 10 === 0) sfx('buzz', 0.25, 0.6 + Math.random() * 0.3);
      for (let x = -312; x <= 312; x += 24) { const y = this.waveY(a, x); out.push(this.bhit(a.hid, x - 12, y - WAVE.thick / 2, x + 12, y + WAVE.thick / 2, WAVE.dmg, [80, 4, 0.5], { dirX: 1 })); }
    }
    if (a.t > a.warn + this.sp(WAVE.run)) { T.wave = null; T.wild = 0; return true; }
    return false;
  }
  // YOU CANNOT SEE IT: the heart fades out of sight; three strikes come out of nowhere - only a ripple in the dream shows where
  /** YOU CANNOT SEE IT starts: the heart fades, the dream darkens. */
  start_hunseen(match, a) { a.n = 0; a.next = 50; this.tv.unseen = []; sfx('glitch', 0.6, 0.4); duckMusic(0.4); }
  /** YOU CANNOT SEE IT, a frame. */
  atk_hunseen(match, a, out) {
    const T = this.tv; T.hideK = Math.min(1, a.t / 40); if (a.done) T.hideK = Math.max(0, 1 - (a.t - a.done) / 30);
    if (!a.done && a.n < UNSEEN.n && a.t >= a.next) {
      const live = match.fighters.filter((f) => f.alive && f.state !== 'respawn'), f = live[a.n % Math.max(1, live.length)];
      if (f) { T.unseen.push({ x: f.x, y: f.y - 24, t: 0, id: this.nid('unseen') }); sfx('rumble', 0.4, 1.4); }
      a.n++; a.next = a.t + this.sp(40);
    }
    for (const u of T.unseen) {
      u.t++;
      if (u.t === UNSEEN.feel) { this.flash(0xff2a2a, 0.35); sfx('bighit', 0.9, 0.5); sfx('glass', 0.4, 0.6); match.shake(6, 8); T.faceFlash = 8; }
      if (u.t >= UNSEEN.feel && u.t < UNSEEN.feel + 6) out.push(this.bhit(u.id, u.x - UNSEEN.r, u.y - UNSEEN.r, u.x + UNSEEN.r, u.y + UNSEEN.r, UNSEEN.dmg, [70, 5.5, 0.55], { radial: true }));
    }
    T.unseen = T.unseen.filter((u) => u.t < UNSEEN.feel + 24);
    if (!a.done && a.n >= UNSEEN.n && !T.unseen.length) { a.done = a.t; duckMusic(T.unreach ? 0.55 : 1); }
    if (a.done && a.t > a.done + 30) { T.hideK = 0; return true; }
    return false;
  }

  /** The extras in front of the fighters (topG): THOUGHT WAVE's band, the unseen strikes' ripples, the prayers' pillars. */
  drawTVFx(g) {
    const T = this.tv, t = T.t;
    const a = T.wave;
    if (a) {
      for (let x = -320; x < 320; x += 4) {
        const y = this.waveY(a, x);
        if (!a.on) { if ((x + t * 4) % 16 < 8) { g.fillStyle(0xffffff, 0.35 + 0.3 * Math.sin(t * 0.5)); g.fillRect(x, y - 1, 4, 2); } continue; }
        const c = [0xff2a2a, 0xffffff, 0xff7a4a, 0x2a0410][((x >> 2) + (t >> 1)) & 3];
        g.fillStyle(c, 0.9); g.fillRect(x, y - WAVE.thick / 2 + Math.sin(x * 0.3 + t) * 2, 4, WAVE.thick);
        g.fillStyle(0xffffff, 0.25); g.fillRect(x, y - WAVE.thick, 4, WAVE.thick * 2);
      }
    }
    for (const u of T.unseen || []) {
      if (u.t < UNSEEN.feel) { const k = u.t / UNSEEN.feel; for (let i = 0; i < 3; i++) { const r = UNSEEN.r * (2.4 - k * 1.4) + i * 9; g.lineStyle(1, 0xff9a9a, 0.12 + 0.25 * k); g.strokeCircle(u.x + Math.sin(t * 0.3 + i) * 2, u.y, r); } }
      else { const k = (u.t - UNSEEN.feel) / 24; g.fillStyle(0xffffff, 0.6 * (1 - k)); g.fillCircle(u.x, u.y, UNSEEN.r * (1 + k)); }
    }
    for (const p of T.prayers || []) {
      p.t++; const k = Math.min(1, p.t / 14), fade = Math.max(0, 1 - (p.t - 20) / 30);
      g.fillStyle(0xfff0a0, 0.35 * fade); g.fillRect(p.x - 10, -600, 20, 600 + p.y);
      g.fillStyle(0xffffff, 0.7 * fade); g.fillRect(p.x - 3, -600, 6, 600 + p.y);
      g.lineStyle(4, 0xfff0a0, 0.8 * fade); g.lineBetween(p.x, p.y, p.x + (T.hx - p.x) * k, p.y + (T.hy - p.y) * k);
      g.lineStyle(2, 0xffffff, fade); g.lineBetween(p.x, p.y, p.x + (T.hx - p.x) * k, p.y + (T.hy - p.y) * k);
    }
    T.prayers = (T.prayers || []).filter((p) => p.t < 50);
  }
}


/** THE FACE hidden in the dream: a 160x90 mask - 1 = its outline (bright), 2 = a hole (eyes, mouth: black). */
function faceMask() {
  const W = BG.w, H = BG.h, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), out = new Uint8Array(W * H);
  if (!x) return out;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  const ell = (cx, cy, rx, ry, rot, col, lw) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); if (lw) { x.strokeStyle = col; x.lineWidth = lw; x.stroke(); } else { x.fillStyle = col; x.fill(); } };
  ell(80, 46, 46, 40, 0, '#f00', 3);                              // (the face's edge)
  for (const s of [-1, 1]) { ell(80 + s * 18, 36, 11, 15, s * 0.35, '#0f0'); ell(80 + s * 18, 36, 13, 17, s * 0.35, '#f00', 2); ell(80 + s * 20, 52, 3, 9, 0, '#f00', 1.5); }   // (eyes, and tears under them)
  ell(80, 66, 18, 11, 0, '#0f0'); ell(80, 66, 20, 13, 0, '#f00', 2);   // (the mouth, open)
  x.strokeStyle = '#f00'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(58, 20); x.quadraticCurveTo(80, 12, 102, 20); x.stroke();   // (a furrowed brow)
  const d = x.getImageData(0, 0, W, H).data;
  for (let i = 0; i < W * H; i++) out[i] = d[i * 4 + 1] > 120 ? 2 : d[i * 4] > 120 ? 1 : 0;
  return out;
}
