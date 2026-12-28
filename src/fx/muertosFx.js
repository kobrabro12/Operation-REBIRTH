// Lacy's DE LOS MUERTOS costume's hit effects (skins.js: vfx.hit shape 'muertos', vfx.slam 'muertos'), built from
// three particle shapes of their own that MatchScene.drawParticle hands to drawMuertosParticle:
//   marigold  a little cempasúchil flower - a ring of orange and gold petals round a dark heart - tumbling
//   calavera  a sugar skull stamped in the air - bone white, flower-ringed sockets, a marigold on the brow, stitched
//             teeth - that swells, rises and fades (`r` = its size, `maxLife`)
//   picado    a square of papel picado with a cut-out, fluttering (its width follows the spin)
// Every hit: a few petals, a marigold or two and a scrap of picado (muertosHit). Her GRAND SLAM (neutral special):
// ¡FLOR DE MUERTO! (muertosSlam) - a flash, two rings (marigold and magenta), a giant calavera stamped where it lands,
// a golden spiral of marigolds whirling out, a burst of papel picado, and on a full charge ¡VIVA! in big letters, a
// ring of little calaveras flying out and a pillar of light.
import { sfx } from '../audio/sfx.js';

// her colours: marigold, gold, magenta, teal, violet, bone, ink
const C = { mari: 0xff9a1a, gold: 0xffc23a, pink: 0xff3ab8, teal: 0x16d0c0, violet: 0x9a4aff, bone: 0xfff4e8, ink: 0x140a18 };
// the GRAND SLAM's effect: marigolds in the spiral (normal / full), confetti, the calavera's size (normal / full) and life
const SLAM = { flowers: [14, 26], picado: [8, 16], skull: [15, 22], skullLife: 46, minis: 8 };

/** A plain hit in DE LOS MUERTOS: marigold petals, a flower or two and a scrap of papel picado (from MatchScene.skinHitFx). */
export function muertosHit(m, v, x, y, dir, kb, dmg) {
  const R = Math.random, P = m.particles, cols = v.colors, n = v.n + Math.floor(kb / 2);
  for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, sp = 1.2 + R() * 2.6; P.push({ shape: 'leaf', x, y, vx: Math.cos(a) * sp + dir * 0.6, vy: Math.sin(a) * sp - 1, life: 26 + R() * 16, color: cols[i % 2], size: 2, grav: 0.04, drag: 0.94, sway: R() * 6 }); }
  for (let i = 0; i < 1 + (dmg >= 8 ? 1 : 0); i++) P.push({ shape: 'marigold', x, y: y - 4, vx: dir * (0.8 + R()) + (R() - 0.5), vy: -1.4 - R(), life: 40, color: C.mari, r: 3, ang: R() * 6, spin: 0.15, grav: 0.05, drag: 0.96 });
  P.push({ shape: 'picado', x, y, vx: dir * (1 + R() * 1.5), vy: -1 - R() * 1.5, life: 44, color: [C.pink, C.teal, C.gold, C.violet][Math.floor(R() * 4)], ang: R() * 6, spin: 0.25, grav: 0.04, drag: 0.95, sway: R() * 6 });
}

/**
 * Her GRAND SLAM lands in DE LOS MUERTOS: ¡FLOR DE MUERTO! - flash, rings, the big calavera, the marigold spiral and the
 * papel picado; `full` (a fully charged swing) adds ¡VIVA!, little calaveras flying out and a pillar of light.
 */
export function muertosSlam(m, owner, x, y, dir, kb, full) {
  const R = Math.random, P = m.particles, F = full ? 1 : 0;
  P.push({ shape: 'flash', x, y, vx: 0, vy: 0, life: 8, maxLife: 8, r: 16 + kb * 1.5, color: 0xffffff, grav: 0 });
  P.push({ shape: 'ring', x, y, vx: 0, vy: 0, life: 20, maxLife: 20, r: 6, dr: 2.6 + kb * 0.12, color: C.mari, grav: 0 });
  P.push({ shape: 'ring', x, y, vx: 0, vy: 0, life: 15, maxLife: 15, r: 3, dr: 4.4 + kb * 0.16, color: C.pink, grav: 0 });
  P.push({ shape: 'calavera', x, y: y - 6, vx: dir * 0.3, vy: -0.5, life: SLAM.skullLife, maxLife: SLAM.skullLife, r: SLAM.skull[F], color: C.bone, grav: -0.004, drag: 0.98 });
  const N = SLAM.flowers[F], spin = dir;                                            // the golden spiral of marigolds whirling out
  for (let i = 0; i < N; i++) {
    const a = i * 2.39996 * spin, sp = 1.2 + i / N * (full ? 4.6 : 3.4);
    P.push({ shape: 'marigold', x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 4, vx: Math.cos(a) * sp + dir * 0.4, vy: Math.sin(a) * sp - 0.8, life: 40 + R() * 24, color: i % 3 ? C.mari : C.gold, r: 2 + (i % 4 === 0 ? 1.5 : 0) + R(), ang: a, spin: 0.2 * spin, grav: 0.05, drag: 0.95 });
  }
  for (let i = 0; i < SLAM.picado[F]; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.8, sp = 1.6 + R() * 3; P.push({ shape: 'picado', x, y, vx: Math.cos(a) * sp + dir * 0.6, vy: Math.sin(a) * sp, life: 50 + R() * 20, color: [C.pink, C.teal, C.gold, C.violet, C.mari][i % 5], ang: R() * 6, spin: 0.2 + R() * 0.2, grav: 0.04, drag: 0.95, sway: R() * 6 }); }
  sfx('petal', 0.7, 1.1); sfx('ding', 0.45, 1.5); sfx('xylo', 0.4, 1.2);
  if (!full) return;
  for (let i = 0; i < SLAM.minis; i++) { const a = i / SLAM.minis * Math.PI * 2; P.push({ shape: 'calavera', x, y, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2 - 0.6, life: 34, maxLife: 34, r: 5, color: C.bone, grav: 0, drag: 0.93 }); }
  P.push({ shape: 'pillar', x, y, vx: 0, vy: 0, life: 22, maxLife: 22, color: C.mari, grav: 0 });
  sfx('bighit', 0.6, 0.8); sfx('xylo', 0.4, 1.6); m.shake(6, 8);
  if (m.demo) return;
  const w = m.add.text(x, y - 46, '¡VIVA!', { fontFamily: 'sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffc23a', stroke: '#5a0a3a', strokeThickness: 6 }).setOrigin(0.5).setDepth(6).setRotation((R() - 0.5) * 0.3);
  m.addWorld(w); m.pops.push({ t: w, life: 50 });
}

/** Draws one of the costume's own particles (marigold / calavera / picado); returns false for any other shape. */
export function drawMuertosParticle(g, p, X, Y, a) {
  if (p.shape === 'marigold') {
    p.ang = (p.ang || 0) + (p.spin || 0.15);
    const r = p.r || 3;
    for (let i = 0; i < 8; i++) { const q = p.ang + i / 8 * Math.PI * 2; g.fillStyle(i % 2 ? C.gold : p.color, a); g.fillCircle(X + Math.cos(q) * r * 0.7, Y + Math.sin(q) * r * 0.7, r * 0.55); }
    g.fillStyle(0x8a3a08, a); g.fillCircle(X, Y, r * 0.35);
    return true;
  }
  if (p.shape === 'picado') {
    p.ang = (p.ang || 0) + (p.spin || 0.25);
    const w = Math.max(1, Math.round(Math.abs(Math.cos(p.ang)) * 6));
    g.fillStyle(p.color, a); g.fillRect(X - w / 2, Y - 3, w, 6);
    if (w > 3) { g.fillStyle(C.ink, a * 0.7); g.fillRect(X - 1, Y - 1, 2, 2); g.fillRect(X - w / 2, Y + 3, w, 1); }
    return true;
  }
  if (p.shape === 'calavera') {
    const k = 1 - p.life / p.maxLife, al = Math.min(1, p.life / 14) * (k < 0.08 ? k / 0.08 : 1), r = p.r * (0.7 + 0.45 * Math.min(1, k * 3));
    if (r > 8) { g.fillStyle(C.mari, 0.22 * al); g.fillCircle(X, Y, r * 1.7); g.fillStyle(C.pink, 0.14 * al); g.fillCircle(X, Y, r * 2.2); }
    g.fillStyle(C.ink, al); g.fillCircle(X, Y, r + 1.5); g.fillRect(X - r * 0.55 - 1.5, Y + r * 0.3, r * 1.1 + 3, r * 0.75 + 1.5);   // the outline
    g.fillStyle(p.color, al); g.fillCircle(X, Y, r); g.fillRect(X - r * 0.55, Y + r * 0.3, r * 1.1, r * 0.75);   // cranium and jaw
    if (r > 7) {                                                                     // sockets ringed with petals
      for (const [sx, c] of [[-0.42, C.pink], [0.42, C.teal]]) {
        for (let i = 0; i < 6; i++) { const q = i / 6 * Math.PI * 2; g.fillStyle(c, al); g.fillCircle(X + sx * r + Math.cos(q) * r * 0.32, Y + 0.05 * r + Math.sin(q) * r * 0.32, r * 0.12); }
      }
    }
    g.fillStyle(C.ink, al); g.fillCircle(X - 0.42 * r, Y + 0.05 * r, r * 0.24); g.fillCircle(X + 0.42 * r, Y + 0.05 * r, r * 0.24);
    if (r > 7) { g.fillStyle(0xffffff, al); g.fillCircle(X - 0.36 * r, Y - 0.02 * r, r * 0.07); g.fillCircle(X + 0.48 * r, Y - 0.02 * r, r * 0.07); }
    g.fillTriangle(X, Y + 0.32 * r, X - 0.12 * r, Y + 0.52 * r, X + 0.12 * r, Y + 0.52 * r);   // the nose
    g.fillStyle(C.ink, al); for (let i = -2; i <= 2; i++) g.fillRect(X + i * r * 0.2 - 0.5, Y + r * 0.72, 1, r * 0.3);   // stitched teeth
    g.fillRect(X - r * 0.5, Y + r * 0.86, r, 1);
    if (r > 7) { for (let i = 0; i < 8; i++) { const q = i / 8 * Math.PI * 2; g.fillStyle(i % 2 ? C.gold : C.mari, al); g.fillCircle(X + Math.cos(q) * r * 0.16, Y - r * 0.52 + Math.sin(q) * r * 0.16, r * 0.1); } }   // the marigold on her brow
    return true;
  }
  return false;
}

// HER LIFE IN A MATCH (skins.js vfx.aura.muertos, from Fighter.drawSkinAura): how often she kicks up petals running,
// sheds marigold sparks while attacking, and how many petals burst off her when she lands or leaves the ground
const LIFE = { run: 4, swing: 3, land: 7, jump: 5 };

/** DE LOS MUERTOS in motion: marigold petals kicked up as she runs, sparks of marigold fire off her blade while she
 * attacks, a puff of petals when she jumps and when she lands. `f` = the fighter (her own idle / flourish / taunt
 * are drawn into her sheets - tools/sprites/muertos_flourishes.py). */
export function muertosAura(f) {
  const P = f.match.particles, R = Math.random, t = f.anim, d = f.facing, st = f.state;
  const petal = (x, y, vx, vy, life, col) => P.push({ x, y, vx, vy, life, color: col, size: 2, grav: 0.06 });
  const cols = [C.mari, C.gold, C.pink, C.mari];
  if (st === 'run' && f.grounded && t % LIFE.run === 0) petal(f.x - d * 6, f.y - 2, -d * (0.6 + R()), -1 - R() * 1.2, 26, cols[(t >> 2) % 4]);
  if ((st === 'attack' || st === 'counterstrike' || st === 'ledgeattack') && t % LIFE.swing === 0) {
    const x = f.x + d * (14 + R() * 26), y = f.y - 12 - R() * 30;
    P.push({ x, y, vx: d * 0.4, vy: -0.6 - R() * 0.5, life: 20, color: R() < 0.5 ? C.mari : C.gold, shape: 'marigold', r: 1.6 + R(), spin: 0.2, grav: 0 });
  }
  if (f.muWasGround !== undefined && f.muWasGround !== f.grounded && f.state !== 'respawn') {   // left the ground / landed
    const n = f.grounded ? LIFE.land : LIFE.jump;
    for (let i = 0; i < n; i++) petal(f.x + (R() - 0.5) * 16, f.y - 1, (R() - 0.5) * 2.4, -0.6 - R() * (f.grounded ? 1.6 : 0.8), 30, cols[i % 4]);
  }
  f.muWasGround = f.grounded;
}
