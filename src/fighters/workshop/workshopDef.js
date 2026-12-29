// Builds a game fighter def from a fighter made in Mason's character creator ("Marvin's workshop"). The importer
// (tools/workshop/import_workshop.py) turns the workshop's export into a data module (`<id>Data.js`: stats, traits,
// taunts, every move's timeline of blocks and the body's keypoints on every frame) plus the sheets; this file turns
// that into a def the game can play: sheets, stats, and every `hit` block as a native hitbox, its box worked out the
// workshop's way (from the body out to whichever fist, foot or weapon tip sticks out furthest, that frame). Every other
// block (fire, dashes, rises...) is played by fighterWorkshop.js (`show: { kind: 'workshop' }`).
import { DEFAULT_GRAB } from '../common.js';

// Which way each move reaches (the workshop's moves.js `dir`): f forward, b back, u up, d down, a all round
const DIR = { jab: 'f', ftilt: 'f', utilt: 'u', dtilt: 'f', dashAttack: 'f', fsmash: 'f', usmash: 'u', dsmash: 'd', nair: 'a', fair: 'f', bair: 'b', uair: 'u', dair: 'd',
  neutralB: 'f', sideB: 'f', upb: 'u', downB: 'd', limit: 'f' };
// How far each move carries him forward when its hit comes out on the ground (the workshop's `lunge`)
export const LUNGE = { jab: 1.2, ftilt: 3.2, dashAttack: 5, fsmash: 1.6 };
// Aerials (land with landing lag, keep drifting)
const AIR = new Set(['nair', 'fair', 'bair', 'uair', 'dair']);
// Base numbers every workshop fighter starts from (a medium fighter like NU), before its stats scale them
const BASE = { walkSpeed: 3.2, runAccel: 0.6, groundFriction: 0.55, airSpeed: 3.0, airAccel: 0.28, airFriction: 0.04, jumpV: -9.4, shortHopV: -6.4, doubleJumpV: -8.8 };
// Animation packs that move faster than the stats say (the workshop's PACKS[..].zip)
const ZIP = { flame: 1.15 };
// How far past the limb a strike reaches with this pack's kit (the workshop's SKINS[..].reach)
const REACH = { flame: 11 };

/** The keypoints of one frame of a move as { lh: [x, y], rh, ... } (D.keys order; x forward, y up negative, from the feet). */
export function keypoints(D, move, frame) {
  const P = move.points, row = P[Math.max(0, Math.min(P.length - 1, frame))], o = {};
  if (!row) return null;
  D.keys.forEach((k, i) => { o[k] = [row[i * 2], row[i * 2 + 1]]; });
  return o;
}

/** A strike's box [x, y, w, h] the workshop's way (game.js reachBox): out to the furthest fist / foot / tip in `dir`. */
export function reachBox(k, dir, grounded, ex = 0) {
  const v = (z) => (dir === 'u' ? -z[1] : dir === 'b' ? -z[0] : dir === 'd' ? z[1] * 0.5 + Math.abs(z[0]) : z[0]);
  const far = [k.lh, k.rh, k.lf, k.rf, k.tip].reduce((a, q) => (v(q) > v(a) ? q : a));
  const fl = Math.hypot(far[0], far[1] + 30) || 1, x = far[0] + far[0] / fl * ex, y = far[1] + (far[1] + 30) / fl * ex;
  if (dir === 'u') return [x - 20, y - 8, 40, 44];
  if (dir === 'a') return [-30, -54, 60, 54];
  if (dir === 'd') return grounded ? [-Math.abs(x) - 10, -22, Math.abs(x) * 2 + 20, 24] : [x - 16, y - 16, 32, 30];
  return dir === 'b' ? [Math.min(x - 6, -30), y - 15, Math.max(-x, 24), 30] : [4, y - 15, Math.max(x + 4, 26), 30];
}

/** A workshop hit's knockback in game units: { dmg, angle, base, growth } (dmg already x the fighter's power). */
export function hitOf(dmg, knock, ang) {
  return { dmg: +dmg.toFixed(1), angle: ang, base: +(3 * knock * (dmg < 5 ? 0.7 : 1)).toFixed(2), growth: +(Math.max(1, Math.min(8, dmg * 0.55)) * knock).toFixed(2) };
}

/** One move's native data: its hit blocks as hitboxes (multi when there's more than one), timed in game frames. */
function buildMove(D, key, m, power) {
  const A = D.moveAnims[key], step = A ? A[2] : 3, ex = REACH[D.pack] || 0, dir = DIR[key] || 'f';
  const hits = m.blocks.filter((b) => b.kind === 'hit').map((b) => {
    const k = keypoints(D, m, Math.floor(b.t / step)), box = k ? reachBox(k, dir, !AIR.has(key) && key !== 'upb', ex).map((n) => Math.round(n)) : [4, -44, 40, 30];
    return { from: b.t, to: b.t + Math.max(1, b.len || 2) - 1, box, ...hitOf((b.dmg || 8) * power, b.knock || 1, b.ang ?? 40) };
  });
  return { fx: 'none', frames: m.frames, show: true, ws: key, hits, multi: hits.length > 1, status: m.status };
}

/** The game def for a workshop fighter. `o`: { prefix (texture keys), pal, fxColor, taunt (lines / sounds) }. */
export function workshopDef(D, o) {
  const S = D.stats, P = o.prefix, zip = ZIP[D.pack] || 1, [cw, ch] = D.cell, [fx, fy] = D.feet;
  const moves = { ...DEFAULT_GRAB };
  for (const [key, m] of Object.entries(D.moves)) if (key !== 'limit') moves[key] = buildMove(D, key, m, S.power);
  const lim = D.moves.limit;
  const A = { ...D.moveAnims }, dodge = A.dodge;
  if (dodge) { A.roll = dodge; A.spotdodge = dodge; A.airdodge = dodge; }
  if (A.grab) A.holding = [A.grab[0] + A.grab[1] - 1, 1, 1, 1];
  if (A.hitstun) A.grabbed = A.hitstun;
  return {
    id: D.id, name: D.name,
    sheets: { idle: P + '_idle', run: P + '_run', jump: P + '_jump', fall: P + '_fall', moves: P + '_moves' },
    frameCounts: { idle: A.idle[1], run: A.run[1], jump: 4, fall: 4 },
    runCycle: [0, A.run[1]],
    moveAnims: A, movesOrigin: [fx / cw, fy / ch],
    originY: fy / ch,
    handOffset: { x: 18, y: -38 },
    portrait: [fx - 18, fy - 76, 36, 32],
    fxColor: o.fxColor, swingSfx: 'swing', pal: o.pal,
    body: { w: 22, h: 56 }, headTop: 72, tagY: 82,
    weight: S.weight,
    walkSpeed: +(BASE.walkSpeed * S.speed * zip).toFixed(2), runAccel: +(BASE.runAccel * S.speed).toFixed(2), groundFriction: BASE.groundFriction,
    airSpeed: +(BASE.airSpeed * S.speed).toFixed(2), airAccel: BASE.airAccel, airFriction: BASE.airFriction,
    jumpV: +(BASE.jumpV * S.jump).toFixed(2), shortHopV: +(BASE.shortHopV * S.jump).toFixed(2), doubleJumpV: +(BASE.doubleJumpV * S.jump).toFixed(2),
    // the longest of its taunts (fighterWorkshop.js ends the shorter ones itself)
    taunt: { name: 'TAUNT', frames: Math.max(A.taunt[1] * A.taunt[2], ...Object.values(D.taunts).map((t) => t.frames)), lines: o.taunt.lines, sounds: [] },
    moves,
    limit: { name: lim.name.toUpperCase(), type: 'workshop', frames: lim.frames, status: lim.status },
    show: { kind: 'workshop' },
    workshop: D,
  };
}
