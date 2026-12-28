// LA PUERTA DEL MICTLAN - THE GATE OF MICTLAN: THE LORD's command grab in act IV (mixed in to ElmuenoBossStage like his
// other topic files; state `this.pg`, drawn by `drawGate`, cleared by `clearGate`). In the spirit of a fighting-game
// devil's winged grab-and-slam, all our own:
//   THE WINGS: his cape tears open into a pair of wings of neon bone - spars like finger bones with a membrane of light -
//   and they beat once, twice. He drops low.
//   THE LUNGE: he shoots forward just off the floor, wings swept back, hand out. It's a grab - shields don't stop it.
//   A MISS: he overshoots, rises, looks round (¿...?) and drifts down DIZZY - a free opening.
//   A CATCH: ¡TE TENGO! - he beats his wings and climbs straight up with you dangling from his fist, a spiral of neon round
//   you both, high over the arena; below, on the floor, THE GATE opens - a ring of skulls round a pit of violet light.
//   At the top he turns over (¡AL MICTLAN!), a flash - and dives head-first, driving you down into the gate:
//   ¡BIENVENIDO! a pillar of light, the gate flares, two shockwaves, and you bounce off the floor high into the air.
import { sfx } from '../audio/sfx.js';
import { P, INK, DM } from './elmuenoBossStage.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
// frames: wings out, the lunge (its speed and how far it reaches), the climb (how high), the turn at the top, the dive's
// speed; the slam's hit (the floor bounce sends you up), the blast and shockwaves around it, the miss's dizzy, the gate's size
// THE DEMON WINGS (lengths at full spread, px): upper arm, forearm, the four fingers; how far each beat swings them
const WING = { arm: 62, fore: 78, fingers: [128, 142, 118, 88], fan: [-0.2, 0.3, 0.8, 1.25], beat: 0.45, membrane: 0x3a0a16, rim: 0x6a1428 };
// (the climb goes far above the top blast zone: that only KOs fighters in hitstun, and you're `seized` until the slam)
const GATE = { spread: 40, lunge: 24, v: 9.5, reach: 34, rise: 90, top: -600, mutter: 130, dive: 19,
  nuke: { r: 96, dmg: 50, kb: [80, 7.5, 0.9] }, wave: { v: 6.5, life: 52, h: 28, hit: [8, [55, 4.8, 0.55]] },
  dizzy: 70, ring: 74 };

/** LA PUERTA DEL MICTLAN: the wings, the lunge, the climb, the dive through the gate. */
export class ElmuenoGate {
  /** The gate's effects (made on first use): the wings, the gate on the floor, the spiral, the pillar. */
  gateFx() { return this.pg || (this.pg = { wing: 0, flap: 0, fold: 0, gate: 0, gx: 0, spiral: [], pillar: 0, px: 0, trail: [] }); }

  /** The wings tear out of his cape. */
  start_gate(match, a) {
    this.countUp('gate');
    this.holder = this.holder || { holdsSeized: (f) => this.held === f };
    this.faceTo(this.victim(match) || { x: 0 });
    a.st = 'spread'; const G = this.gateFx(); G.wing = 0; G.gate = 0; G.pillar = 0;
    sfx('whoosh', 0.8, 0.5); sfx('bats', 0.6, 0.9); this.word('¡ALAS DEL MICTLAN!', '#b05aff');
  }
  /** One frame of LA PUERTA DEL MICTLAN. */
  atk_gate(match, a, out) {
    const K = this.k, G = this.gateFx(), j = this.joints();
    G.flap += a.st === 'rise' ? 0.45 : a.st === 'lunge' ? 0.1 : 0.22;
    G.fold = lerp(G.fold || 0, a.st === 'lunge' || a.st === 'dive' ? 1 : a.st === 'turn' ? 0.2 : 0, 0.2);   // swept back for the lunge and the dive
    if (G.wing > 0.5 && Math.sin(G.flap) > 0.9 && Math.sin(G.flap - 0.45) <= 0.9) { sfx('wind', 0.5, 0.7); for (let i = 0; i < 10; i++) match.particles.push({ x: j.chest.x - K.dir * (30 + Math.random() * 120), y: j.chest.y + 20 + Math.random() * 30, vx: (Math.random() - 0.5) * 3, vy: 1 + Math.random() * 3, life: 26, color: [P.neonP, 0xff5a2a, P.neonC][i % 3], size: 2, grav: 0.04 }); }   // each downstroke sheds embers
    if (a.st === 'spread') {
      G.wing = Math.min(1, a.t / (this.sp(GATE.spread) * 0.6));
      this.aim(a.t < this.sp(GATE.spread) * 0.6 ? 'raise' : 'crouch', 0.15); this.faceTo(this.victim(match) || { x: 0 });
      if (a.t % 14 === 6) { sfx('wind', 0.5, 1.2); for (let i = 0; i < 8; i++) match.particles.push({ x: j.chest.x - K.dir * 10, y: j.chest.y, vx: (Math.random() - 0.5) * 5, vy: Math.random() * 2, life: 24, color: [P.neonP, P.neonC][i % 2], size: 2, grav: 0.05 }); }
      if (a.t >= this.sp(GATE.spread)) { a.st = 'lunge'; a.t0 = a.t; sfx('critwhoosh', 0.9, 1.1); this.flashW = 3; }
      return false;
    }
    const f = a.t - a.t0;
    if (a.st === 'lunge') {
      this.aim('fly', 0.35); K.x = clamp(K.x + K.dir * GATE.v, -DM.range, DM.range); K.y = Math.max(K.y - 1, -8); if (f % 2 === 0) this.ghost(P.neonP);
      for (const v of match.fighters) {
        if (!this.fair(v)) continue;
        if (Math.abs(v.x - (j.h1.x + K.dir * 6)) < GATE.reach && v.y - 56 < j.h1.y + 34 && v.y > j.h1.y - 34) {   // (his hand anywhere from your feet to your head)
          this.seize(v); a.st = 'rise'; a.t0 = a.t; G.gx = clamp(v.x, -DM.range + 20, DM.range - 20);
          sfx('grab', 1, 0.9); sfx('bighit', 0.6, 1.2); match.shake(6, 8); this.word('¡TE TENGO!', '#ff3a9a'); this.flashW = 4;
          return false;
        }
      }
      if (f >= GATE.lunge || Math.abs(K.x) >= DM.range) { a.st = 'miss'; a.t0 = a.t; sfx('whoosh', 0.5, 0.7); }
      return false;
    }
    if (a.st === 'miss') {                                                                               // overshoots, rises, looks round, drifts down dizzy
      if (f < 24) { K.y -= 2.2; this.aim('air', 0.2); }
      else { K.y = Math.min(0, K.y + 1.5); this.aim('kneel', 0.1); if (f === 24) this.word('¿...?', '#b05aff'); this.dizzy = Math.max(this.dizzy || 0, 2); }
      G.wing = Math.max(0, G.wing - 0.02);
      if (f >= 24 + GATE.dizzy && K.y >= 0) { G.wing = 0; return true; }
      return false;
    }
    const v = this.held;
    if (!v && a.st !== 'slam') { G.wing = 0; return true; }
    if (a.st === 'rise') {                                                                               // climbing with you dangling from his fist
      const k = Math.min(1, f / GATE.rise);
      K.y = lerp(K.y, GATE.top, 0.06); K.x = lerp(K.x, G.gx, 0.05); this.aim('raise', 0.15);
      G.gate = k;
      if (f % 8 === 0) { sfx('wind', 0.7, 0.8 + k * 0.4); }
      for (let i = 0; i < 2; i++) G.spiral.push({ a: Math.random() * 6, r: 40, y: j.hip.y + 30, life: 30 });
      if (v) { v.x = j.h1.x; v.y = j.h1.y + 40; v.vx = v.vy = 0; }
      if (f === 6) this.say('¡AL MICTLAN, AMIGO!', 'EL SEÑOR', 50);
      if (f >= GATE.rise) { a.st = 'turn'; a.t0 = a.t; sfx('limitready', 0.8, 0.5); this.flashW = 5; }
      return false;
    }
    if (a.st === 'turn') {                                                                               // high above Mictlan: he hangs there, holding you out over the drop, and mutters
      const m = GATE.mutter;
      K.y = lerp(K.y, GATE.top - 10, 0.1) + Math.sin(f * 0.08) * 0.6;
      this.aim(f < m - 24 ? 'raise' : 'drive', f < m - 24 ? 0.12 : 0.3);
      if (v) { v.x = j.h1.x; v.y = j.h1.y + (f < m - 24 ? 40 : 26); v.vx = v.vy = 0; }
      if (f === 4) { this.say('...MIRA ABAJO, AMIGO. TODO MICTLAN TE ESTÁ ESPERANDO.', 'EL SEÑOR', 64, '#b05aff'); sfx('wind', 0.4, 0.5); }
      if (f === 70) { this.say('Y YO... SOY LA PUERTA.', 'EL SEÑOR', 56, '#ff3a5a'); this.eyeFlare = 30; sfx('roar', 0.5, 0.6); }
      if (f > 70) G.charge = Math.min(1, (f - 70) / (m - 70));                                         // the crown and the gate below burn brighter
      if (f === m - 24) { this.flashW = 6; sfx('critwhoosh', 0.8, 0.5); }
      if (f >= m) { a.st = 'dive'; a.t0 = a.t; sfx('critwhoosh', 1, 0.6); sfx('roar', 0.8, 1.1); this.word('¡AL MICTLAN!', '#ff3a5a'); }
      return false;
    }
    if (a.st === 'dive') {                                                                               // driving you head-first into the gate
      this.aim('drive', 0.4); K.y = Math.min(0, K.y + GATE.dive); K.x = lerp(K.x, G.gx, 0.2);
      if (f % 2 === 0) this.ghost(P.neonC);
      for (let i = 0; i < 3; i++) G.trail.push({ x: j.h1.x + (Math.random() - 0.5) * 20, y: j.h1.y - 10, life: 14, c: [P.neonP, P.neonC, 0xffffff][i] });
      if (v) { v.x = j.h1.x; v.y = Math.min(0, j.h1.y + 26); v.vx = v.vy = 0; }
      if ((v && v.y >= 0) || K.y >= 0) {
        const x = v ? v.x : K.x, N = GATE.nuke; this.release();
        out.push({ ...this.bhit('pgn' + a.id, x - N.r, -N.r * 1.2, x + N.r, 4, N.dmg, N.kb, { radial: true }), dmg: N.dmg });   // THE NUKE: a flat 50% on every difficulty
        this.slamWaves(match, x, GATE.wave, null); this.slamWaves(match, x, { ...GATE.wave, v: 9, life: 70 }, null); this.dirt(match, x); this.petalBurst(match, x, -30, true);
        G.pillar = 1; G.px = x; G.nuke = { x, t: 0 }; G.charge = 0; this.flashW = 22; match.shake(34, 46);
        for (let i = 0; i < 60; i++) { const q = Math.random() * Math.PI, sp = 3 + Math.random() * 9; match.particles.push({ x, y: -4, vx: Math.cos(q) * sp, vy: -Math.sin(q) * sp, life: 40 + Math.random() * 30, color: [0xffffff, 0xffc23a, 0xff5a2a, P.neonP][i % 4], size: 2 + (i % 3), grav: 0.18 }); }
        sfx('bighit', 1, 0.3); sfx('bighit', 1, 0.5); sfx('geyser', 1, 0.4); sfx('crit', 1, 0.6); sfx('roar', 0.6, 0.5); this.word('¡BIENVENIDO AL MICTLAN!', '#ff5a2a');
        a.st = 'slam'; a.t0 = a.t;
      }
      return false;
    }
    if (a.st === 'slam') { this.aim('kneel', 0.15); G.wing = Math.max(0, G.wing - 0.02); G.gate = Math.max(0, G.gate - 0.015); if (f % 6 === 0 && f < 60) match.shake(6, 6); return f > 90; }
    return true;
  }
  /** The camera for the grab (through the cinema's introCam, so it can go far above the arena): it rides up with you
   *  both, holds close on him at the top while he mutters, follows the dive down and eases back to the arena after the
   *  slam. Returns an exact camera, or null when the grab isn't in the air. */
  gateShot() {
    const B = this.boss, a = B && B.atk, G = this.pg;
    if (!G || !a || a.name !== 'gate' || !this.watched) { if (G) G.cam = null; return null; }
    const K = this.k, j = this.joints(), f = a.t - (a.t0 || 0);
    let w = null;
    if (a.st === 'rise') w = { x: K.x, y: lerp(-140, j.chest.y + 10, Math.min(1, f / 24)), zoom: 1.15 };
    else if (a.st === 'turn') w = { x: K.x, y: j.chest.y + 10, zoom: lerp(1.2, 1.5, Math.min(1, f / 60)) };
    else if (a.st === 'dive') w = { x: K.x, y: Math.min(j.chest.y + 50, -150), zoom: 0.95 };
    else if (a.st === 'slam' && f < 70) w = { x: K.x * 0.6, y: -150, zoom: 0.85 };
    if (!w) { G.cam = null; return null; }
    const c = G.cam || (G.cam = { ...w });
    const e = a.st === 'dive' ? 0.6 : 0.12;
    c.x = lerp(c.x, w.x, e); c.y = lerp(c.y, w.y, e); c.zoom = lerp(c.zoom, w.zoom, 0.08);
    return { ...c, exact: true };
  }
  /** Clears the grab's effects and lets go of anyone held (a cutscene, an act change). */
  clearGate() { this.pg = null; }

  /** Draws one giant demon wing from his back: a bone arm, a forearm, four long finger bones with hooked claws, a torn
   *  scalloped membrane of dark leather between them veined with neon. `sc` = size, `off` = how much higher it's raised
   *  (the far wing is smaller and higher, so both show). Beats with `G.flap`, sweeps back flat with `G.fold`. */
  drawDemonWing(b, gl, G, sc, off, t) {
    const j = this.joints(), d = this.k.dir, w = G.wing * sc, beat = Math.sin(G.flap) * WING.beat * (1 - G.fold * 0.7), fold = G.fold;
    const at = (o, ang, len) => ({ x: o.x - d * Math.sin(ang) * len, y: o.y - Math.cos(ang) * len });   // angle from straight up, + = backwards
    const root = { x: j.chest.x - d * 8, y: j.chest.y + 2 };
    const a1 = 0.85 - off + beat + fold * 0.6, el = at(root, a1, WING.arm * w);
    const a2 = a1 - 0.55 + beat * 0.6 + fold * 0.6, wr = at(el, a2, WING.fore * w);
    const tips = WING.fingers.map((L, i) => at(wr, a2 + 0.45 + WING.fan[i] * (1 - fold * 0.55) + beat * 0.4, L * w * (1 - fold * 0.15)));
    const back = at(root, 2.4, 80 * w);                                                                  // where the membrane meets his back
    const sag = (p, q, k) => ({ x: lerp(p.x, q.x, 0.5) + (wr.x - lerp(p.x, q.x, 0.5)) * k, y: lerp(p.y, q.y, 0.5) + (wr.y - lerp(p.y, q.y, 0.5)) * k });
    const edge = [el, ...tips.flatMap((p, i) => i ? [sag(tips[i - 1], p, 0.24 + (i % 2) * 0.06), p] : [p]), sag(tips[3], back, 0.12), back];
    const dim = sc < 1 ? 0.75 : 1;
    gl.fillStyle(P.neonP, 0.07 * G.wing); gl.fillPoints([root, ...edge].map((p) => ({ x: p.x + (p.x - root.x) * 0.08, y: p.y + (p.y - root.y) * 0.08 })), true);   // an aura round it
    b.fillStyle(INK, 0.95 * G.wing); b.fillPoints([root, ...edge].map((p) => ({ x: p.x + Math.sign(p.x - root.x), y: p.y + Math.sign(p.y - root.y) })), true);
    b.fillStyle(dim < 1 ? 0x1c050c : WING.membrane, G.wing); b.fillPoints([root, ...edge], true);
    b.fillStyle(WING.rim, 0.7 * G.wing);                                                                // a lighter band near each finger, like leather stretched over bone
    for (let i = 0; i < 4; i++) b.fillTriangle(wr.x, wr.y, tips[i].x, tips[i].y, lerp(wr.x, sag(tips[Math.max(0, i - 1)], tips[i], 0.3).x, 0.85), lerp(wr.y, sag(tips[Math.max(0, i - 1)], tips[i], 0.3).y, 0.85));
    for (let i = 0; i < 3; i++) { const q = (t * 0.013 + i * 0.37) % 1, p = tips[i + 1], m = sag(tips[i], p, 0.3); b.fillStyle(0x000000, 0.5 * G.wing); b.fillCircle(lerp(wr.x, m.x, 0.6 + q * 0.2), lerp(wr.y, m.y, 0.6 + q * 0.2), 2 + i); }   // tears in the leather
    gl.lineStyle(2, 0xff4a2a, 0.55 * G.wing * dim); for (let i = 1; i < edge.length - 1; i++) gl.lineBetween(edge[i - 1].x, edge[i - 1].y, edge[i].x, edge[i].y); gl.lineStyle(0);   // a burning rim along the torn edge
    gl.lineStyle(1, 0xff3a5a, 0.4 * G.wing * dim);                                                       // neon veins branching through the membrane
    for (let i = 0; i < 3; i++) { const m = sag(tips[i], tips[i + 1], 0.3), v = { x: lerp(wr.x, m.x, 0.55), y: lerp(wr.y, m.y, 0.55) }; gl.lineBetween(wr.x, wr.y, v.x, v.y); gl.lineBetween(v.x, v.y, lerp(v.x, tips[i].x, 0.5), lerp(v.y, tips[i].y, 0.5)); gl.lineBetween(v.x, v.y, lerp(v.x, tips[i + 1].x, 0.5), lerp(v.y, tips[i + 1].y, 0.5)); }
    gl.lineStyle(0);
    const bone = dim < 1 ? 0x241a22 : 0x3a2a34;
    this.limb(b, root, el, 10 * sc, bone, G.wing); this.limb(b, el, wr, 8 * sc, bone, G.wing);
    for (const p of tips) this.limb(b, wr, p, 5 * sc, bone, G.wing);
    gl.lineStyle(2, P.neonC, 0.35 * G.wing * dim); gl.lineBetween(root.x, root.y, el.x, el.y); gl.lineBetween(el.x, el.y, wr.x, wr.y); gl.lineStyle(1, P.neonP, 0.35 * G.wing * dim); for (const p of tips) gl.lineBetween(wr.x, wr.y, p.x, p.y); gl.lineStyle(0);
    for (const p of [el, wr]) { b.fillStyle(INK, G.wing); b.fillCircle(p.x, p.y, 6 * sc); b.fillStyle(bone, G.wing); b.fillCircle(p.x, p.y, 4.5 * sc); gl.fillStyle(P.neonC, 0.7 * G.wing); gl.fillCircle(p.x, p.y, 2.5 * sc); }
    const claw = (p, dir, L) => { const ang = Math.atan2(p.y - wr.y, p.x - wr.x) + dir; b.fillStyle(0xf0e6d0, G.wing); b.fillTriangle(p.x + Math.cos(ang + 1.6) * 3, p.y + Math.sin(ang + 1.6) * 3, p.x + Math.cos(ang - 1.6) * 3, p.y + Math.sin(ang - 1.6) * 3, p.x + Math.cos(ang) * L, p.y + Math.sin(ang) * L); gl.fillStyle(0xff5a2a, 0.6 * G.wing); gl.fillCircle(p.x + Math.cos(ang) * L * 0.6, p.y + Math.sin(ang) * L * 0.6, 2); };
    for (const p of tips) claw(p, d * 0.5, 9 * sc);
    claw(wr, -d * 1.2 + Math.PI, 13 * sc);                                                               // the thumb's big hook at the wrist
    if (sc === 1 && G.wing > 0.6) for (let i = 0; i < 2; i++) if (Math.random() < 0.4) { const p = tips[(Math.random() * 4) | 0]; gl.fillStyle(0xff5a2a, 0.7); gl.fillCircle(p.x + (Math.random() - 0.5) * 6, p.y + (Math.random() - 0.5) * 6, 1.5); }   // embers off the claws
  }

  /** THE NUKE where he drives you in: a white-hot fireball, a ring racing along the floor, then a mushroom cloud of
   *  black smoke with a burning violet / orange underside rising off the gate, fading after a few seconds. */
  drawNuke(b, gl, N) {
    const t = ++N.t, x = N.x; if (t > 220) return;
    const fade = t < 120 ? 1 : 1 - (t - 120) / 100;
    if (t < 70) { const r = 30 + 110 * (1 - Math.exp(-t / 7)), k = 1 - t / 70;                        // the fireball
      gl.fillStyle(0xff5a2a, 0.7 * k); gl.fillCircle(x, -r * 0.45, r); gl.fillStyle(0xffc23a, 0.8 * k); gl.fillCircle(x, -r * 0.45, r * 0.7); gl.fillStyle(0xffffff, k); gl.fillCircle(x, -r * 0.45, r * 0.4); }
    if (t < 60) { const k = 1 - t / 60; gl.lineStyle(5, 0xffffff, k); gl.strokeEllipse(x, 0, t * 16, t * 3); gl.lineStyle(3, P.neonP, k); gl.strokeEllipse(x, 0, t * 11, t * 2.2); gl.lineStyle(0); }   // the ground ring
    if (t > 8) {                                                                                         // the mushroom cloud
      const up = Math.min(1, (t - 8) / 70), capY = -50 - up * 230, sw = 26 + up * 18, cw = 80 + up * 80, ch = 40 + up * 30, roll = t * 0.05, SM = [0x6a3a4e, 0x82485a, 0x5a3044];
      b.fillStyle(INK, 0.9 * fade); b.fillRect(x - sw / 2 - 2, capY, sw + 4, -capY); b.fillStyle(SM[2], 0.95 * fade); b.fillRect(x - sw / 2, capY, sw, -capY);                      // the stem
      gl.fillStyle(0xff5a2a, 0.45 * fade); gl.fillRect(x - sw * 0.25, capY, sw * 0.5, -capY); gl.fillStyle(0xffc23a, 0.4 * fade); gl.fillRect(x - sw * 0.1, capY, sw * 0.2, -capY);
      for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2 + roll, px = x + Math.cos(q) * cw * 0.55, py = capY + Math.sin(q) * ch * 0.35;   // the rolling cap
        b.fillStyle(INK, 0.9 * fade); b.fillCircle(px, py, ch * 0.55 + 2); b.fillStyle(SM[i % 3], fade); b.fillCircle(px, py, ch * 0.55); }
      b.fillStyle(SM[1], fade); b.fillEllipse(x, capY, cw * 1.4, ch * 1.1); b.fillStyle(0xa86a70, 0.8 * fade); b.fillEllipse(x - cw * 0.15, capY - ch * 0.25, cw * 0.8, ch * 0.4);   // lit top
      gl.fillStyle(0xff5a2a, 0.5 * fade); gl.fillEllipse(x, capY + ch * 0.3, cw * 1.1, ch * 0.4); gl.fillStyle(P.neonP, 0.4 * fade); gl.fillEllipse(x, capY + ch * 0.45, cw * 0.8, ch * 0.25);
      gl.lineStyle(3, 0xffc23a, 0.6 * fade * Math.max(0, 1 - t / 90)); gl.strokeEllipse(x, capY - 10, cw * (1.6 + t * 0.02), ch * 0.6); gl.lineStyle(0);   // the shock ring round the cap
      b.fillStyle(SM[0], 0.85 * fade); b.fillEllipse(x, -6, 160 + up * 120, 26);                     // the dust skirt at its base
    }
  }

  /** Draws the wings (behind him, on `b`), the gate on the floor, the spiral and the pillar of light (`g`, glows on `gl`). */
  drawGate(g, b, gl, t) {
    const G = this.pg; if (!G) return;
    const K = this.k;
    if (G.gate > 0) {                                                                                    // THE GATE: a ring of skulls round a pit of violet light
      const r = GATE.ring * G.gate, x = G.gx, sp = t * 0.02;
      gl.fillStyle(0x6a2aff, 0.35 * G.gate); gl.fillEllipse(x, 0, r * 2.4, r * 0.5);
      b.fillStyle(0x0a0614, 0.9 * G.gate); b.fillEllipse(x, 1, r * 2, r * 0.4); b.fillStyle(0x3a1a6a, 0.8 * G.gate); b.fillEllipse(x, 1, r * 1.5, r * 0.28);
      gl.lineStyle(3, P.neonP, 0.8 * G.gate); gl.strokeEllipse(x, 0, r * 2, r * 0.4); gl.lineStyle(0);
      for (let i = 0; i < 12; i++) { const q = sp + i / 12 * Math.PI * 2, sx = x + Math.cos(q) * r, sy = Math.sin(q) * r * 0.2; if (Math.sin(q) < 0) this.drawSugarSkull(b, sx, sy - 3, 0.5 * G.gate, 0); }
      for (let i = 0; i < 6; i++) { const q = (t * 0.05 + i / 6) % 1; gl.fillStyle(P.neonC, 0.5 * (1 - q) * G.gate); gl.fillRect(x + (i - 2.5) * r * 0.3, -q * 60, 2, 8); }
      for (let i = 0; i < 12; i++) { const q = sp + i / 12 * Math.PI * 2, sx = x + Math.cos(q) * r, sy = Math.sin(q) * r * 0.2; if (Math.sin(q) >= 0) this.drawSugarSkull(g, sx, sy - 3, 0.55 * G.gate, 0); }
    }
    if (G.wing > 0 && this.boss && !this.boss.dying) { this.drawDemonWing(b, gl, G, 0.82, 0.32, t); this.drawDemonWing(b, gl, G, 1, 0, t); }   // THE WINGS: far one first
    for (const s of G.spiral) {                                                                          // the climb's spiral of neon
      s.life--; s.a += 0.3; s.y -= 4;
      const j = this.joints(), x = j.chest.x + Math.cos(s.a) * s.r, y = s.y;
      gl.fillStyle(Math.sin(s.a) > 0 ? P.neonP : P.neonC, 0.8 * s.life / 30); gl.fillCircle(x, y, 3);
    }
    G.spiral = G.spiral.filter((s) => s.life > 0);
    for (const p of G.trail) { p.life--; p.y -= 3; gl.fillStyle(p.c, 0.8 * p.life / 14); gl.fillCircle(p.x, p.y, 5 * p.life / 14 + 1); }
    G.trail = G.trail.filter((p) => p.life > 0);
    if (G.charge > 0 && G.gate > 0) { gl.fillStyle(0xff3a5a, 0.25 * G.charge); gl.fillEllipse(G.gx, 0, GATE.ring * 3 * G.charge, 30 * G.charge); }   // the gate below starts to burn
    if (G.nuke) this.drawNuke(b, gl, G.nuke);
    if (G.pillar > 0) {                                                                                  // the pillar of light from the gate
      const k = G.pillar, x = G.px;
      gl.fillStyle(P.neonP, 0.5 * k); gl.fillRect(x - 40 * k, -420, 80 * k, 420); gl.fillStyle(0xffffff, 0.7 * k); gl.fillRect(x - 12 * k, -420, 24 * k, 420);
      gl.lineStyle(6, P.neonC, k); gl.strokeEllipse(x, 0, 200 * (1.6 - k), 50 * (1.6 - k)); gl.lineStyle(0);
      G.pillar = Math.max(0, G.pillar - 0.03);
    }
  }
}
