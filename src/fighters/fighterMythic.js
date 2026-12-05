// Fighter methods: the MIRACLE mythical shop costumes' auras (skins.js `vfx.aura.phoenix | kitsune | wyrm`), called from
// drawSkinAura in fighterCostumeFx.js. Mixed into the Fighter class (Fighter.js) - `this` is the fighter.
//   PHOENIX (LUMEN)    wings of fire beating behind her, a heat shimmer, burning feathers shed as she moves, and every
//                      respawn she REBIRTHS: a pillar of fire and a firebird rising out of the ash (`phxRebirth`)
//   KITSUNE (KAMI)     nine folded-paper fox tails fanning behind him, swaying one after another, and three foxfires
//                      circling him, dipping behind and in front
//   JADE WYRM (VITRAIL) a dragon of leaded jade glass coiling round him - passing behind and in front - its horned head
//                      at the top chasing a glowing pearl

// PHOENIX: the wing's colours root to tip, how fast they beat, the rebirth's length (frames) and how often a feather falls
const PHX = { cols: [0x9a1a12, 0xe0401a, 0xff8a2a, 0xffd060, 0xfff4c0], beat: 0.09, reborn: 70, feather: 7 };
// KITSUNE: tails, their length (px), spread (degrees round from straight up-back), sway; the foxfires
const KIT = { n: 9, len: 32, spread: 120, sway: 0.06, fires: 3, fireR: 22, cols: [0x8ad8ff, 0x3a8aff, 0xffffff] };
// JADE WYRM: body segments, their spacing (radians round the coil), the coil's radius, how fast it turns
const WYRM = { segs: 26, step: 0.26, r: 21, turn: 0.035, jade: [0x0c5a3a, 0x1a9a64, 0x3ad890, 0x8affc0], gold: 0xf2c84a };

/** The mythical costumes' auras, mixed into Fighter (see the top of the file). */
export class FighterMythic {
  /** The mythical costumes' auras: whichever of the three this costume has. */
  drawMythicAura(g, back, a) {
    if (a.phoenix) this.phoenixAura(g, back);
    if (a.kitsune) this.kitsuneAura(g, back);
    if (a.wyrm) this.wyrmAura(g, back);
  }

  /** PHOENIX: wings of fire behind her (each a fan of flame feathers that beats), shed feathers, and the rebirth. */
  phoenixAura(g, back) {
    const d = this.def, t = this.anim, f = this.facing, P = this.match.particles, R = Math.random;
    const sx = this.x - f * 3, sy = this.y - d.body.h * 0.72, beat = Math.sin(t * PHX.beat), up = this.state === 'attack' || !this.grounded ? 1.25 : 1;
    for (const side of [-1, 1]) {                                                                                 // two wings: the far one up and forward over her shoulder, the near one up and back
      const far = side < 0, alpha = far ? 0.7 : 0.95, lift = beat * (far ? 0.22 : 0.32);
      for (let k = 0; k < 7; k++) {                                                                               // seven flame feathers fanning out
        const u = k / 6, spread = far ? 0.15 + u * 0.75 : 0.2 + u * 1.35;
        const ang = -Math.PI / 2 + (far ? f : -f) * (spread + lift * (1 - u * 0.5));
        const len = (far ? 20 + u * 14 : 26 + u * 22) * up, flick = Math.sin(t * 0.4 + k * 1.7) * 2;
        const ex = sx + Math.cos(ang) * len, ey = sy + Math.sin(ang) * len + flick, nx = -Math.sin(ang), ny = Math.cos(ang);
        for (let c = 0; c < 4; c++) {                                                                             // layered flame: dark root to white-hot core
          const w = (5 - c) * (1 - u * 0.3) * 0.9, L = 1 - c * 0.18;
          back.fillStyle(PHX.cols[c + 1], alpha);
          back.fillTriangle(sx + nx * w, sy + ny * w, sx - nx * w, sy - ny * w, sx + (ex - sx) * L, sy + (ey - sy) * L);
        }
      }
    }
    back.fillStyle(0xfff4c0, 0.5); back.fillCircle(sx, sy, 3 + Math.sin(t * 0.3));
    if (!this.match.frozen) {
      if (t % PHX.feather === 0) P.push({ shape: 'flame', x: sx - f * (6 + R() * 18), y: sy - 10 + R() * 16, vx: -f * (0.4 + R() * 0.5), vy: -0.6 - R() * 0.6, life: 24 + R() * 16, color: PHX.cols[2 + Math.floor(R() * 3)], size: 2, grav: -0.01, sway: R() * 5 });
      if (Math.abs(this.vx) > 2 && t % 3 === 0) P.push({ x: this.x - f * 8, y: this.y - 4 - R() * 20, vx: -f * 0.6, vy: -0.3, life: 18, color: R() < 0.5 ? 0xffd060 : 0xff7a1a, size: 2, grav: -0.02 });
    }
    if (this.state === 'respawn' && this.phxSeen !== this.falls) { this.phxSeen = this.falls; this.phxRebirth = PHX.reborn; }
    if (this.phxRebirth > 0) this.phoenixRebirth(g, back);
  }

  /** PHOENIX's rebirth on respawn: ash glows, a pillar of fire, a firebird spreads its wings and rises out of it. */
  phoenixRebirth(g, back) {
    const k = 1 - --this.phxRebirth / PHX.reborn, x = this.x, y = this.y, P = this.match.particles;
    const fade = Math.min(1, (1 - k) * 4), h = 120 * Math.min(1, k * 3);
    back.fillStyle(0xff7a1a, 0.25 * fade); back.fillRect(x - 14, y - h, 28, h);
    back.fillStyle(0xffd060, 0.35 * fade); back.fillRect(x - 7, y - h, 14, h);
    back.fillStyle(0xffffff, 0.4 * fade); back.fillRect(x - 2, y - h, 4, h);
    const by = y - 30 - k * 90, span = 30 * Math.min(1, k * 2.5), flap = Math.sin(k * 20) * 0.4;   // the firebird: body, spread wings, a long tail
    g.fillStyle(0xffd060, 0.9 * fade); g.fillEllipse(x, by, 8, 14);
    for (const s of [-1, 1]) {
      g.fillStyle(0xff8a2a, 0.85 * fade); g.fillTriangle(x, by - 2, x + s * span, by - 12 - flap * 12, x + s * span * 0.6, by + 6);
      g.fillStyle(0xfff4c0, 0.8 * fade); g.fillTriangle(x, by - 2, x + s * span * 0.7, by - 9 - flap * 9, x + s * span * 0.35, by + 3);
    }
    g.fillStyle(0xe0401a, 0.8 * fade); g.fillTriangle(x - 4, by + 5, x + 4, by + 5, x + Math.sin(k * 9) * 4, by + 30);
    g.fillStyle(0xffffff, fade); g.fillCircle(x, by - 7, 3);
    if (this.phxRebirth % 3 === 0 && !this.match.frozen) P.push({ shape: 'flame', x: x + (Math.random() - 0.5) * 30, y, vx: 0, vy: -1.5 - Math.random() * 2, life: 30, color: PHX.cols[2 + (this.phxRebirth % 3)], size: 2, grav: -0.02 });
  }

  /** KITSUNE: nine paper tails fanned out behind him (white folds, a crease, a vermilion tip, an ink edge) and foxfires. */
  kitsuneAura(g, back) {
    const d = this.def, t = this.anim, f = this.facing, P = this.match.particles;
    const bx = this.x - f * 7, by = this.y - d.body.h * 0.32;
    for (let i = 0; i < KIT.n; i++) {
      const u = i / (KIT.n - 1), sw = Math.sin(t * KIT.sway - i * 0.45) * 0.14;
      const ang = -Math.PI / 2 - f * ((u - 0.5) * KIT.spread * Math.PI / 180 + 0.9 + sw), L = KIT.len * (0.85 + 0.15 * Math.sin(i * 2.1));
      const pts = [], back2 = [];
      for (let j = 0; j <= 6; j++) {                                                         // a curling tail: wide in the middle, a point at the tip
        const v = j / 6, a2 = ang + f * 0.5 * v * v, r = L * v, w = 5.4 * Math.sin(Math.PI * Math.min(1, v * 1.1 + 0.08)) * (1 - v * 0.35);
        const cx = bx + Math.cos(a2) * r, cy = by + Math.sin(a2) * r, nx = -Math.sin(a2), ny = Math.cos(a2);
        pts.push({ x: cx + nx * w, y: cy + ny * w }); back2.unshift({ x: cx - nx * w, y: cy - ny * w });
      }
      const poly = pts.concat(back2), tipA = ang + f * 0.5;
      back.fillStyle(0x3a2a20, 1); back.fillPoints(poly.map((p) => ({ x: p.x + (p.x - bx) * 0.08, y: p.y + (p.y - by) * 0.08 + 1 })), true);   // (an ink edge, just outside)
      back.fillStyle(i % 2 ? 0xfffaf2 : 0xf4ecdc, 1); back.fillPoints(poly, true);
      back.fillStyle(0xff4a2a, 1);                                                           // the vermilion tip
      const tx = bx + Math.cos(tipA) * L, ty = by + Math.sin(tipA) * L, mx = bx + Math.cos(tipA) * L * 0.72, my = by + Math.sin(tipA) * L * 0.72;
      back.fillTriangle(tx, ty, mx - Math.sin(tipA) * 3, my + Math.cos(tipA) * 3, mx + Math.sin(tipA) * 3, my - Math.cos(tipA) * 3);
      back.lineStyle(1, 0xd8c8b0, 1); back.lineBetween(bx, by, mx, my);                     // the fold's crease
    }
    for (let k = 0; k < KIT.fires; k++) {                                                    // foxfires: blue flames circling him
      const ang = t * 0.05 + k * Math.PI * 2 / KIT.fires, x = this.x + Math.cos(ang) * KIT.fireR, y = this.y - d.body.h * 0.55 + Math.sin(ang) * 7 + Math.sin(t * 0.09 + k) * 3;
      const L2 = Math.sin(ang) < 0 ? back : g, fl = Math.sin(t * 0.5 + k * 2);
      L2.fillStyle(KIT.cols[1], 0.25); L2.fillCircle(x, y, 7);
      L2.fillStyle(KIT.cols[1], 0.9); L2.fillTriangle(x - 4, y + 1, x + 4, y + 1, x + fl, y - 10);
      L2.fillStyle(KIT.cols[0], 1); L2.fillTriangle(x - 2.5, y + 1, x + 2.5, y + 1, x + fl * 0.6, y - 6); L2.fillCircle(x, y + 1, 3);
      L2.fillStyle(0xffffff, 1); L2.fillCircle(x, y + 1, 1.3);
      if (t % 9 === k * 3 && !this.match.frozen) P.push({ shape: 'wisp', x, y: y - 4, vx: 0, vy: -0.5, life: 18, color: KIT.cols[k % 2], grav: -0.01, sway: 2 });
    }
  }

  /** JADE WYRM: a dragon of jade glass panes coiling up round him, gold lead between them, a horned head with a glowing eye
   *  at the top of the coil chasing a pearl. Segments on the far side of the coil go behind him. */
  wyrmAura(g, back) {
    const d = this.def, t = this.anim, base = this.y - 4, H = d.body.h + 6, W = WYRM;
    let hx = 0, hy = 0, ha = 0;
    for (let i = W.segs - 1; i >= 0; i--) {                                                  // tail first, so the head draws last
      const ang = t * W.turn + i * W.step, k = i / (W.segs - 1), r = W.r * (0.75 + 0.25 * k);
      const x = this.x + Math.cos(ang) * r, y = base - k * H + Math.sin(ang) * 5 + Math.sin(t * 0.06 + i * 0.4) * 1.5;
      const L = Math.sin(ang) < 0 ? back : g, s = 2 + k * 2.2;                                 // thicker toward the head
      L.fillStyle(W.gold, 1); L.fillPoints([{ x, y: y - s - 1 }, { x: x + s + 1, y }, { x, y: y + s + 1 }, { x: x - s - 1, y }], true);
      L.fillStyle(W.jade[1 + (i % 3)], 0.95); L.fillPoints([{ x, y: y - s }, { x: x + s, y }, { x, y: y + s }, { x: x - s, y }], true);
      L.fillStyle(0xffffff, 0.55); L.fillRect(Math.round(x - s * 0.4), Math.round(y - s * 0.6), 1, 1);
      if (i % 4 === 0) { L.fillStyle(W.gold, 1); L.fillTriangle(x - 1, y - s, x + 1, y - s, x, y - s - 3); }   // a gold spine
      if (i === W.segs - 1) { hx = x; hy = y; ha = ang; }
    }
    const dir = -Math.sin(ha) >= 0 ? 1 : -1, L = Math.sin(ha) < 0 ? back : g;                 // the head: a jade wedge, gold horns, a glowing eye
    L.fillStyle(W.gold, 1); L.fillTriangle(hx - dir * 2, hy - 4, hx - dir * 9, hy - 11, hx - dir * 4, hy - 3); L.fillTriangle(hx + dir * 1, hy - 4, hx - dir * 4, hy - 13, hx, hy - 3);
    L.fillStyle(W.jade[2], 1); L.fillTriangle(hx - dir * 5, hy - 5, hx - dir * 5, hy + 5, hx + dir * 10, hy + 1);
    L.fillStyle(W.jade[3], 1); L.fillTriangle(hx - dir * 4, hy - 4, hx + dir * 6, hy, hx - dir * 4, hy);
    L.fillStyle(0xfff07a, 1); L.fillRect(Math.round(hx), Math.round(hy - 2), 2, 2);
    L.lineStyle(1, W.gold, 0.9); L.lineBetween(hx + dir * 8, hy + 1, hx + dir * 14, hy + 4 + Math.sin(t * 0.2) * 2);   // a whisker
    const px = hx + dir * 16, py = hy - 2 + Math.sin(t * 0.08) * 3;                          // the pearl it chases
    g.fillStyle(0xeafff4, 0.25); g.fillCircle(px, py, 6); g.fillStyle(0xffffff, 1); g.fillCircle(px, py, 2.5);
  }
}
