// WIPERWARE's TOXIC CHAT (copied onto WiperwareBossStage at the bottom of wiperwareBossStage.js, like the cinema and
// the viruses; a name used twice throws on load). His signature from phase 2: a giant LIVE CHAT window slams open
// beside him and its messages - all insults - drip out of it in toxic green and fly across the arena in LANES (floor /
// middle / high; each wave leaves one lane safe, warned by a dashed line). Hit a message to REPORT it. Then: YOU'VE
// BEEN REPORTED - a giant BAN hammer locks onto you, falls, slams the board (shockwaves both ways) and leaves TOXIC
// WASTE puddles that burn and slow you for a while.
import { sfx } from '../audio/sfx.js';

// timings (frames): the window opening, waves of messages (by phase), gap between waves, a lane's warning, message
// speed / spacing / how many per lane, damage; THE BAN HAMMER (tracks you `track`, holds still `lock`, falls in
// `fall`; its hit, shockwaves), TOXIC WASTE (puddles: how long, how wide, how often they burn)
const TOXIC = {
  open: 40, waves: { 2: 3, 3: 4 }, every: 62, warn: 34, v: 6.2, gap: 74, per: 4, hit: [6, [40, 3.6, 0.4]],
  lanes: { lo: -22, mid: -86, hi: -150 },
  words: ['L', 'GG EZ', 'SKILL ISSUE', 'NOOB', 'UNINSTALL', 'COPE', 'RATIO', 'BOT', 'MAD?', 'LAG?', 'GIT GUD', 'ZZZ', 'TRASH', '0 IQ', 'CRY'],
  hammer: { track: 70, lock: 18, fall: 20, hit: [16, [80, 6.8, 1.0]], wave: [8, [55, 4.8, 0.5]], waveV: 6.5 },
  waste: { life: 320, r: 40, tick: 28, hit: [3, [90, 2, 0]], n: 3, gap: 95 },
  acid: 0x9dff2a, acidS: '#9dff2a', slime: 0x4a8a10,
};

/** WIPERWARE's TOXIC CHAT (mixed into WiperwareBossStage). */
export class WiperToxic {
  /** TOXIC CHAT: the chat window opens on the far side from you, then the waves of insults, then THE BAN HAMMER (starts it). */
  start_toxic(match, a) {
    const f = this.victim(match); a.s = f && f.x < 0 ? 1 : -1; a.k = 0; a.ph = 'open'; a.n = TOXIC.waves[this.ph] || 3;
    this.chatWin = { x: a.s * 250, y: -215, t: 0, lines: [], s: a.s };
    this.toxicWords = this.toxicWords || []; this.toxicWaste = this.toxicWaste || [];
    this.setFace('laughing', 600); this.play('roar', { hold: true }); sfx('popup', 1, 0.6); sfx('glitch', 0.8, 0.8); match.shake(6, 8);
    this.quip('toxic', 'CHAT, SAY HI TO THE LOSER.', 40);
  }
  /** One frame of TOXIC CHAT: returns true when it's over. */
  atk_toxic(match, a, out) {
    const C = this.chatWin; if (!C) return true;
    C.t++;
    if (C.t % 7 === 0) { C.lines.push(TOXIC.words[Math.floor(Math.random() * TOXIC.words.length)]); if (C.lines.length > 6) C.lines.shift(); if (C.t % 14 === 0) sfx('menu', 0.15, 1.6 + Math.random() * 0.4); }
    if (a.ph === 'open') { if (a.t >= TOXIC.open) { a.ph = 'spam'; a.t0 = a.t; this.play('roar', { rev: true }); } return false; }
    if (a.ph === 'spam') {
      const t = a.t - a.t0, every = this.sp(TOXIC.every);
      if (a.k < a.n && t >= a.k * every) {                                    // a wave: two lanes of insults, one lane safe
        const all = ['lo', 'mid', 'hi'], safe = all[Math.floor(Math.random() * 3)];
        for (const lane of all) if (lane !== safe) this.toxicLane(lane, a.k % 2 ? -C.s : C.s, C);
        sfx('laser', 0.5, 1.6); a.k++;
      }
      if (a.k >= a.n && t >= a.n * every + 60) { a.ph = 'aim'; a.t0 = a.t; a.f = this.victim(match); a.hx = a.f ? a.f.x : 0; this.setFace('smug', 200); this.say && this.say("YOU'VE BEEN REPORTED.", 30); sfx('warn', 0.8, 0.8); }
      return false;
    }
    if (a.ph === 'aim') {                                                      // THE BAN HAMMER tracks you, then holds still
      const t = a.t - a.t0, H = TOXIC.hammer, track = this.sp(H.track);
      if (t < track && a.f && a.f.alive) a.hx += (Math.max(-this.half + 40, Math.min(this.half - 40, a.f.x)) - a.hx) * 0.12;
      this.marks.push({ kind: 'ban', x: a.hx, k: Math.min(1, t / (track + H.lock)) });
      if (t === track) sfx('clocktick', 0.9, 1.4);
      if (t >= track + H.lock) { a.ph = 'fall'; a.t0 = a.t; a.hy = -460; sfx('whoosh', 1, 0.5); }
      return false;
    }
    if (a.ph === 'fall') {
      const t = a.t - a.t0, H = TOXIC.hammer, k = Math.min(1, t / H.fall);
      a.hy = -460 + 460 * k * k;
      this.marks.push({ kind: 'ban', x: a.hx, k: 1, y: a.hy });
      if (k >= 1 && !a.hit) {                                                  // SLAM: the hit, shockwaves, TOXIC WASTE
        a.hit = true; const id = this.nid('ban');
        if (out) out.push(this.bhit(id, a.hx - 52, -70, a.hx + 52, 4, ...H.hit, { radial: true }));
        for (const dir of [-1, 1]) this.toxicWords.push({ wave: true, x: a.hx, y: -12, dir, id: this.nid('banw'), t: 0 });
        const W = TOXIC.waste; for (let i = 0; i < W.n; i++) { const x = a.hx + (i - (W.n - 1) / 2) * W.gap; if (Math.abs(x) < this.half - 20) this.toxicWaste.push({ x, t: 0, id: this.nid('waste') }); }
        this.impact(match, a.hx, 0); this.flash(TOXIC.acid, 0.3); match.shake(16, 18); sfx('bighit', 1, 0.5); sfx('clang', 1, 0.6);
        match.popText({ x: a.hx, y: -120 }, 'BANNED', TOXIC.acidS);
        a.end = a.t;
      }
      if (a.hit) this.marks.push({ kind: 'ban', x: a.hx, k: 1, y: 0, stuck: a.t - a.end });
      if (a.hit && a.t - a.end > 40) { this.chatWin = null; return true; }
      return false;
    }
    return true;
  }
  /** Sends a lane of insults across from side `dir` (they drip out of the chat window first). */
  toxicLane(lane, dir, C) {
    const y = TOXIC.lanes[lane];
    this.toxicWords.push({ warnLane: true, y, dir, t: 0, warn: this.sp(TOXIC.warn) });
    for (let i = 0; i < TOXIC.per; i++) {
      const w = TOXIC.words[Math.floor(Math.random() * TOXIC.words.length)];
      this.toxicWords.push({ text: w, x: C.x, y: C.y + 30, ty: y, dir, t: -this.sp(TOXIC.warn) - i * Math.round(TOXIC.gap / TOXIC.v), sx: -dir * 380 - dir * 0, id: this.nid('tox'), w: 10 + w.length * 6 });
    }
  }

  /** Moves the insults, the hammer's shockwaves and the TOXIC WASTE a frame (out = hitboxes, null = harmless now). */
  stepToxic(match, out) {
    if (!this.toxicWords) return;
    const push = (h) => { if (out) out.push(h); };
    for (const w of this.toxicWords) {
      w.t++;
      if (w.warnLane) { if (w.t > w.warn) w.dead = true; continue; }
      if (w.wave) { w.x += w.dir * TOXIC.hammer.waveV; push(this.bhit(w.id, w.x - 14, -30, w.x + 14, 2, ...TOXIC.hammer.wave, { dirX: w.dir })); if (Math.abs(w.x) > this.half + 10) w.dead = true; continue; }
      if (w.t < 0) continue;
      if (w.t < 12) { const k = w.t / 12; w.y += (w.ty - w.y) * 0.3; w.x += (-w.dir * 360 - w.x) * k * 0.35; continue; }   // (dripping out of the window down to its lane)
      if (w.t === 12) { w.x = -w.dir * 360; w.y = w.ty; }
      w.x += w.dir * TOXIC.v;
      push(this.bhit(w.id, w.x - w.w / 2, w.y - 9, w.x + w.w / 2, w.y + 9, ...TOXIC.hit, { dirX: w.dir }));
      if (Math.abs(w.x) > 420 && Math.sign(w.x) === w.dir) w.dead = true;
    }
    this.toxicWords = this.toxicWords.filter((w) => !w.dead);
    const W = TOXIC.waste;
    for (const p of this.toxicWaste) {
      p.t++;
      if (!this.floorObj.some((P) => p.x > P.x1 && p.x < P.x2)) p.t = W.life;   // (its sector was deleted)
      for (const f of match.fighters) if (f.alive && Math.abs(f.x - p.x) < W.r && f.y > -30 && f.y < 6) { f.slow = Math.max(f.slow, 4); if (p.t % W.tick === 0) push(this.bhit(p.id + '-' + p.t, f.x - 6, f.y - 30, f.x + 6, f.y, ...W.hit, { dirX: 1 })); }
      if (p.t % 9 === 0 && this.pix) this.pix.push({ x: p.x + (Math.random() - 0.5) * W.r * 1.6, y: -4, vx: 0, vy: -0.6 - Math.random() * 0.8, life: 40, s: 3 + Math.random() * 3, c: [TOXIC.acid, TOXIC.slime][p.t % 2] });
    }
    this.toxicWaste = this.toxicWaste.filter((p) => p.t < W.life);
  }
  /** A player's hit on an insult REPORTS it (it pops). */
  strikeToxic(match, hb) {
    for (const w of this.toxicWords || []) if (w.text && !w.dead && w.t >= 12 && hb.x1 < w.x + w.w / 2 && hb.x2 > w.x - w.w / 2 && hb.y1 < w.y + 9 && hb.y2 > w.y - 9) {
      w.dead = true; match.popText({ x: w.x, y: w.y - 16 }, 'REPORTED', '#ffffff'); sfx('menu', 0.6, 1.4);
      for (let i = 0; i < 8; i++) match.particles.push({ x: w.x, y: w.y, vx: (Math.random() - 0.5) * 4, vy: -Math.random() * 3, life: 26, color: [TOXIC.acid, 0xffffff][i % 2], size: 3, grav: 0.12 });
    }
  }
  /** Everything of TOXIC CHAT gone (a cutscene, his death). */
  clearToxic() { this.toxicWords = []; this.toxicWaste = []; this.chatWin = null; }

  /** TOXIC CHAT's pictures (from drawVirus, on its world layer `g`; words through `tag`): the window, lane warnings,
   *  the insults, the shockwaves, the puddles; THE BAN HAMMER is a mark (`drawBan`). */
  drawToxic(g) {
    const C = this.chatWin;
    if (C) {                                                                     // THE LIVE CHAT window, slime dripping off it
      const k = Math.min(1, C.t / 10), w = 150 * k, h = 104 * k, x = C.x - w / 2, y = C.y - h / 2;
      g.fillStyle(0x000000, 0.4); g.fillRect(x + 5, y + 5, w, h);
      g.fillStyle(0x1e1e24, 1); g.fillRect(x - 1, y - 1, w + 2, h + 2); g.fillStyle(0x14101a, 1); g.fillRect(x, y, w, h);
      g.fillStyle(0xd6161e, 1); g.fillRect(x + 2, y + 2, w - 4, 10);
      g.fillStyle(TOXIC.acid, 0.85); for (let i = 0; i < 6; i++) { const dx = x + 10 + i * 24, len = 6 + ((C.t * 0.6 + i * 13) % 26); g.fillRect(dx, y + h, 4, len); g.fillCircle(dx + 2, y + h + len, 3); }
      if (k >= 1) {
        this.tag('LIVE CHAT - 9,999 WATCHING', C.x, y + 7, '#ffffff', 5);
        C.lines.forEach((ln, i) => this.tag((i % 3 === 1 ? 'chat: ' : 'WIPERWARE: ') + ln, C.x, y + 22 + i * 13, i % 3 === 1 ? TOXIC.acidS : '#ff5a5a', 6));
      }
    }
    for (const w of this.toxicWords || []) {
      if (w.warnLane) { const a = 0.35 + 0.4 * (Math.floor(this.t / 4) % 2); g.lineStyle(2, TOXIC.acid, a); for (let x = -360; x < 360; x += 26) g.lineBetween(x, w.y, x + 13, w.y); g.fillStyle(TOXIC.acid, a); const ex = w.dir > 0 ? -340 : 340; g.fillTriangle(ex, w.y - 8, ex, w.y + 8, ex + w.dir * 14, w.y); continue; }
      if (w.wave) { g.fillStyle(TOXIC.acid, 0.8); g.fillTriangle(w.x - 14, 0, w.x + 14, 0, w.x, -30); continue; }
      if (w.t < 0) continue;
      g.fillStyle(TOXIC.slime, 0.55); g.fillRect(w.x - w.w / 2 - 3, w.y - 10, w.w + 6, 20);
      g.lineStyle(2, TOXIC.acid, 0.9); g.strokeRect(w.x - w.w / 2 - 3, w.y - 10, w.w + 6, 20);
      g.fillStyle(TOXIC.acid, 0.4); g.fillRect(w.x - w.dir * (w.w / 2 + 14), w.y - 3, 12, 6);
      this.tag(w.text, w.x, w.y, TOXIC.acidS, 8);
    }
    const W = TOXIC.waste;
    for (const p of this.toxicWaste || []) {                                     // TOXIC WASTE: a bubbling puddle
      const a = Math.min(1, p.t / 10, (W.life - p.t) / 30);
      g.fillStyle(TOXIC.slime, 0.7 * a); g.fillEllipse(p.x, -1, W.r * 2, 12);
      g.fillStyle(TOXIC.acid, 0.6 * a); g.fillEllipse(p.x, -3, W.r * 1.5, 6);
      for (let i = 0; i < 3; i++) { const bx = p.x + Math.sin(p.t * 0.07 + i * 2) * W.r * 0.6, r = 2 + ((p.t + i * 11) % 20) / 6; g.lineStyle(1, TOXIC.acid, a); g.strokeCircle(bx, -6 - ((p.t + i * 9) % 20) * 0.4, r); }
    }
  }
  /** THE BAN HAMMER: its target on the board (tightening), then the hammer itself - a huge gavel with BAN on it. */
  drawBan(g, m) {
    const r = 54 - m.k * 30, a = 0.5 + 0.4 * (Math.floor(this.t / 3) % 2);
    if (m.y === undefined || m.y < -10) { g.lineStyle(3, TOXIC.acid, a); g.strokeEllipse(m.x, -2, r * 2, r * 0.5); g.lineBetween(m.x, -2, m.x, -2 - 400); }
    if (m.y === undefined) return;
    const hy = m.y - 6 + (m.stuck !== undefined ? Math.min(0, -m.stuck * 0.3) : 0);
    g.fillStyle(0x3a2a1a, 1); g.fillRect(m.x - 7, hy - 190, 14, 150);                                   // the handle
    g.fillStyle(0x5a4028, 1); g.fillRect(m.x - 7, hy - 190, 4, 150);
    g.fillStyle(0x1d1c22, 1); g.fillRect(m.x - 56, hy - 54, 112, 54);                                    // the head
    g.fillStyle(0xd6161e, 1); g.fillRect(m.x - 52, hy - 50, 104, 46);
    g.fillStyle(0xd0a03c, 1); g.fillRect(m.x - 56, hy - 54, 112, 6); g.fillRect(m.x - 56, hy - 6, 112, 6);
    g.fillStyle(TOXIC.acid, 0.25); g.fillRect(m.x - 60, hy - 58, 120, 62);
    this.tag('BAN', m.x, hy - 28, '#ffffff', 16);
  }
}
