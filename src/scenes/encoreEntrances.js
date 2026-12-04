// The ENCORE costumes' arrivals - REAPER (NULL), CHROME (VANTA), HEAVY METAL (GNASH), MOONLIGHT (MELODIE). Drawn by
// FighterIntros (fighterIntros.js) like lostEntrances.js: SKIN_INTROS names the kind, drawEncoreEntrance(g, e, p, t)
// draws one frame (p = 0..1 through the arrival, t = the countdown's frame) and returns { vis, dy, sc } for the
// fighter's sprite, or null when the kind isn't one of these.
//   grave-rise   REAPER: the light goes cold and green, a gravestone pushes up out of the floor, a bell tolls (the intro's
//                sounds), ghost-green wisps pour out of the earth and he rises from the grave in front of it - then the
//                stone sinks back down
//   liquid-drop  CHROME: a single drop of liquid metal falls from the sky, splashes into a mirror puddle with a rainbow
//                sheen, and the puddle stands up into him, the last ripples running up his body as a glint
//   mech-drop    HEAVY METAL: red hazard light sweeps the spot, a drop pod falls on a column of exhaust, slams down in
//                sparks and steam, and its doors blow off with him standing inside
//   moonrise     MOONLIGHT: night falls over the spot, a crescent moon rises behind it, a keyboard of light lays itself
//                key by key across the floor, and she is drawn out of the moonbeam that falls on it
import { sfx } from '../audio/sfx.js';
const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
const KINDS = ['grave-rise', 'liquid-drop', 'mech-drop', 'moonrise'];
// colours: REAPER's ghost green and stone, CHROME's sheen, HEAVY METAL's hazard, MOONLIGHT's night
const EC = { ghost: 0x7affc8, ghostD: 0x2ad89a, stone: 0x6a6878, stoneL: 0x9a98a8, stoneD: 0x3a3846, earth: 0x2a2018,
  chrome: 0xdce6f4, chromeD: 0x6a7aa0, warn: 0xffc020, red: 0xff2a2a, steel: 0x5a6470, steelL: 0x9aa6b4, steelD: 0x2a3038,
  night: 0x0c1240, moon: 0xfffbe6, moonD: 0xf4e8b8, key: 0xf6f8ff, keyD: 0x0a0a1a, beam: 0xbcd4ff };

/** One frame of an ENCORE costume's arrival (see the top of the file). */
export function drawEncoreEntrance(g, e, p, t) {
  const { x, y, I } = e;
  if (!KINDS.includes(I.kind)) return null;
  if (p <= 0) return { vis: 0, dy: 0, sc: 1 };
  if (p > 1.06) return { vis: 1, dy: 0, sc: 1 };
  if (I.kind === 'grave-rise') return graveRise(g, x, y, p, t, e);
  if (I.kind === 'liquid-drop') return liquidDrop(g, x, y, p, t, e);
  if (I.kind === 'mech-drop') return mechDrop(g, x, y, p, t, e);
  return moonrise(g, x, y, p, t, e);
}

/** A wash over the stage (`a` = how strong) with a soft glow of `col` round the spot. */
function wash(g, x, y, a, base, col, r = 90) {
  if (a <= 0) return;
  g.fillStyle(base, 0.45 * a); g.fillRect(x - 1600, y - 1200, 3200, 1600);
  for (let i = 1; i <= 5; i++) { g.fillStyle(col, 0.06 * a); g.fillEllipse(x, y - 30, r * 2 * (1.2 - i * 0.18), r * 1.4 * (1.2 - i * 0.18)); }
}

/** Plays a sound once per arrival (`key` names the moment). */
function once(e, key, ...s) { e.encore = e.encore || {}; if (!e.encore[key]) { e.encore[key] = true; sfx(...s); } }

/** REAPER: cold light, a gravestone rising, wisps out of the earth, him rising from the grave, the stone sinking. */
function graveRise(g, x, y, p, t, e) {
  const fade = 1 - ease((p - 0.88) / 0.14), up = ease(p / 0.25) * (1 - ease((p - 0.8) / 0.2)), RISE = 0.45;
  wash(g, x, y, ease(p / 0.12) * fade, 0x02060a, EC.ghost, 100);
  g.fillStyle(EC.earth, 0.9 * fade); g.fillEllipse(x, y + 1, 70, 8); g.fillStyle(EC.ghostD, 0.35 * fade); g.fillEllipse(x, y + 1, 50, 5);   // the open earth
  const sx = x - 30, h = 44 * up;                                                  // the stone, behind his spot
  if (h > 1) {
    g.fillStyle(EC.stoneD, fade); g.fillRect(sx - 13, y - h, 26, h); g.fillCircle(sx, y - h + 1, 13);
    g.fillStyle(EC.stone, fade); g.fillRect(sx - 11, y - h + 1, 20, h - 1); g.fillCircle(sx - 1, y - h + 2, 11);
    g.fillStyle(EC.stoneL, fade); g.fillRect(sx - 4, y - h + 6, 2, 12); g.fillRect(sx - 8, y - h + 10, 10, 2);   // a cross cut in it
    if (p > 0.08 && p < 0.3) for (let i = 0; i < 3; i++) { g.fillStyle(EC.earth, 0.8); g.fillRect(sx - 14 + ((t * 3 + i * 11) % 28), y - 2 - ((t + i * 5) % 6), 2, 2); }   // dirt thrown up
  }
  if (p > 0.15) once(e, 'toll', 'toll', 0.5, 1);
  const n = p < RISE + 0.2 ? 10 : 4;                                               // wisps pouring up out of the earth
  for (let i = 0; i < n; i++) {
    const k = ((t * 1.6 + i * 9) % 40) / 40, wx = x + Math.sin(i * 2.3 + t * 0.05) * 22 * (1 - k * 0.3), wy = y - k * 70;
    g.fillStyle(i % 3 ? EC.ghost : 0xffffff, 0.7 * Math.sin(k * Math.PI) * fade); g.fillCircle(wx, wy, 3 - k * 2); g.fillCircle(wx + Math.sin(k * 8) * 2, wy + 4, 2 - k);
  }
  if (p < RISE) return { vis: 0, dy: 0, sc: 1 };
  const q = ease((p - RISE) / 0.3);
  if (p < RISE + 0.12) { g.fillStyle(EC.ghost, 0.25 * (1 - (p - RISE) / 0.12)); g.fillRect(x - 14, y - 90, 28, 90); }
  return { vis: Math.min(1, q * 1.6), dy: 34 * (1 - q), sc: 1 };
}

/** CHROME: a falling drop of liquid metal, a mirror splash with a rainbow sheen, the puddle standing up into him. */
function liquidDrop(g, x, y, p, t, e) {
  const HIT = 0.3, STAND = 0.5, fade = 1 - ease((p - 0.85) / 0.15);
  const hue = (i) => { const h = ((t * 2 + i * 40) % 360) / 60, c = (v) => Math.round(255 * (0.75 + 0.25 * v)); const r = Math.abs(h - 3) - 1, gg = 2 - Math.abs(h - 2), b = 2 - Math.abs(h - 4); return (c(clamp(r)) << 16) | (c(clamp(gg)) << 8) | c(clamp(b)); };
  if (p < HIT) {                                                                    // the drop, falling, a streak of light behind it
    const k = p / HIT, dy = -300 * (1 - k * k), r = 5;
    g.fillStyle(EC.chrome, 0.25); g.fillRect(x - 1, y + dy - 60, 2, 60);
    g.fillStyle(EC.chromeD, 1); g.fillCircle(x, y + dy, r); g.fillTriangle(x - r + 1, y + dy - 1, x + r - 1, y + dy - 1, x, y + dy - r * 2.4);
    g.fillStyle(EC.chrome, 1); g.fillCircle(x - 1, y + dy - 1, r - 2); g.fillStyle(0xffffff, 1); g.fillRect(x - 2, y + dy - 3, 2, 2);
    g.fillStyle(0x000000, 0.25 * k); g.fillEllipse(x, y, 20 * k, 4);
    return { vis: 0, dy: 0, sc: 1 };
  }
  once(e, 'splash', 'chrome', 0.7, 0.8); once(e, 'glass', 'glass', 0.5, 1.4);
  const s = clamp((p - HIT) / 0.25), pw = 18 + 46 * ease(s) - 30 * ease((p - STAND) / 0.3);   // the puddle: spreads, then pulls in
  if (pw > 2) {
    g.fillStyle(EC.chromeD, fade); g.fillEllipse(x, y, pw * 2, 7);
    g.fillStyle(EC.chrome, fade); g.fillEllipse(x, y - 1, pw * 1.7, 4);
    for (let i = 0; i < 5; i++) { g.fillStyle(hue(i), 0.8 * fade); g.fillRect(x - pw * 0.8 + i * pw * 0.35, y - 1, pw * 0.2, 1); }
  }
  for (let i = 0; i < 10; i++) {                                                    // the splash's droplets
    const q = clamp((p - HIT) / 0.2); if (q >= 1) break;
    const a = Math.PI * (0.1 + 0.8 * i / 9), d = 40 * q;
    g.fillStyle(i % 2 ? EC.chrome : hue(i), 1 - q); g.fillCircle(x + Math.cos(a) * d * (i % 2 ? 1 : -1), y - Math.sin(a) * d * 0.9 + 60 * q * q, 2);
  }
  for (let i = 0; i < 3; i++) { const r = ((p - HIT) * 300 + i * 24) % 80; g.lineStyle(1, hue(i), 0.6 * (1 - r / 80) * fade); g.strokeEllipse(x, y, r * 2, r * 0.3); }
  g.lineStyle(0);
  if (p < STAND) return { vis: 0, dy: 0, sc: 1 };
  const q = ease((p - STAND) / 0.3), gy = y - 70 * q;                               // he stands up out of it, a glint running up him
  if (q < 1) { g.fillStyle(0xffffff, 0.8 * (1 - q)); g.fillRect(x - 10, gy, 20, 2); g.fillStyle(hue(2), 0.6 * (1 - q)); g.fillRect(x - 8, gy + 2, 16, 1); }
  return { vis: Math.min(1, q * 2), dy: 0, sc: 0.25 + 0.75 * q };
}

/** HEAVY METAL: hazard light, a drop pod on a column of exhaust, a slam in sparks and steam, its doors blown off. */
function mechDrop(g, x, y, p, t, e) {
  const LAND = 0.42, OPEN = 0.62, fade = 1 - ease((p - 0.86) / 0.14);
  const blink = Math.floor(t / 6) % 2;
  wash(g, x, y, ease(p / 0.1) * fade, 0x100404, blink ? EC.red : EC.warn, 90);
  for (let i = 0; i < 2; i++) {                                                     // two sweeping hazard beams
    const a = t * 0.08 + i * Math.PI, bx = x + Math.cos(a) * 80;
    g.fillStyle(EC.red, 0.18 * fade); g.fillTriangle(x, y - 160, bx - 14, y, bx + 14, y);
  }
  for (let i = -3; i <= 3; i++) { g.fillStyle(i % 2 ? EC.warn : 0x1a1a1a, 0.85 * fade); g.fillRect(x + i * 8 - 4, y - 2, 8, 3); }   // hazard stripes on the floor
  const fall = p < LAND ? ease(p / LAND) : 1, py = y - 340 * (1 - fall * fall * (2 - fall)), W = 34, H = 52;
  const open = clamp((p - OPEN) / 0.08);
  if (p < LAND) {                                                                   // the exhaust column above the pod
    for (let i = 0; i < 4; i++) { g.fillStyle(i % 2 ? 0xffb040 : 0xffffff, 0.35 - i * 0.07); g.fillRect(x - 8 + i * 2, py - H - 60, 16 - i * 4, 60); }
  } else {
    once(e, 'slam', 'bighit', 0.7, 0.6); once(e, 'clank', 'clank', 0.7, 0.7);
    const q = clamp((p - LAND) / 0.25);
    for (let i = 0; i < 10; i++) {                                                  // sparks and steam off the slam
      const a = Math.PI * (0.05 + 0.9 * i / 9), d = 70 * q;
      g.fillStyle(i % 2 ? 0xffd060 : 0xffffff, 1 - q); g.fillRect(x + Math.cos(a) * d * (i % 2 ? 1 : -1), y - Math.sin(a) * d * 0.5 + 40 * q * q, 2, 2);
      g.fillStyle(0xe0e4ea, 0.3 * (1 - q)); g.fillCircle(x + (i - 4.5) * 9 * (0.5 + q), y - 8 - q * 30 - (i % 3) * 6, 6 + q * 10);
    }
  }
  if (open < 1) {                                                                   // the pod: a steel capsule, a window, fins
    const ox = open * 30;
    for (const side of [-1, 1]) {
      const dx = side * ox, dyy = open * open * -20, sx = x + dx + (side < 0 ? -W / 2 : 0);
      g.fillStyle(EC.steelD, 1 - open); g.fillRect(sx, py - H + dyy, W / 2, H);
      g.fillStyle(EC.steel, 1 - open); g.fillRect(sx + 1, py - H + 1 + dyy, W / 2 - 2, H - 2);
      g.fillStyle(EC.steelL, 1 - open); g.fillRect(sx + (side < 0 ? 2 : 1), py - H + 3 + dyy, 2, H - 6);
      g.fillStyle(EC.warn, 1 - open); g.fillRect(sx + 2, py - 10 + dyy, W / 2 - 4, 3);
      g.fillStyle(EC.steelD, 1 - open); g.fillTriangle(sx + (side < 0 ? 0 : W / 2), py - 16 + dyy, sx + (side < 0 ? -8 : W / 2 + 8), py + dyy, sx + (side < 0 ? 0 : W / 2), py + dyy);
    }
    g.fillStyle(blink ? EC.red : 0x7a1010, 1 - open); g.fillCircle(x, py - H + 12, 4);
  }
  if (p >= OPEN) once(e, 'pop', 'steam', 0.6, 1);
  if (p < OPEN) return { vis: 0, dy: 0, sc: 1 };
  return { vis: 1, dy: 0, sc: 1 + 0.1 * Math.max(0, 1 - (p - OPEN) * 12) };
}

/** MOONLIGHT: night falls, a crescent moon rises, a keyboard of light lays itself key by key, she's drawn out of a moonbeam. */
function moonrise(g, x, y, p, t, e) {
  const KEYS = 0.25, BEAM = 0.5, fade = 1 - ease((p - 0.86) / 0.14);
  wash(g, x, y, ease(p / 0.15) * fade, EC.night, EC.beam, 110);
  const my = y - 60 - 70 * ease(p / 0.4), mx = x + 44, R = 18;                       // the crescent moon, rising behind
  for (let r = 3; r >= 1; r--) { g.fillStyle(EC.beam, 0.07 * r * fade); g.fillCircle(mx, my, R + r * 8); }
  const pts = [];
  for (let i = 0; i <= 20; i++) { const a = (60 + 240 * i / 20) * Math.PI / 180; pts.push({ x: mx + Math.cos(a) * R, y: my + Math.sin(a) * R }); }
  for (let i = 20; i >= 0; i--) { const a = (78 + 204 * i / 20) * Math.PI / 180; pts.push({ x: mx + 7 + Math.cos(a) * R * 0.82, y: my - 4 + Math.sin(a) * R * 0.82 }); }
  g.fillStyle(EC.moon, fade); g.fillPoints(pts, true);
  for (let i = 0; i < 10; i++) { const tw = 0.5 + 0.5 * Math.sin(t * 0.25 + i); g.fillStyle(0xffffff, tw * fade * ease(p / 0.3)); g.fillRect(x - 90 + ((i * 47) % 180), y - 140 + ((i * 31) % 90), 1, 1); }
  const n = 13;                                                                     // the keyboard, laid key by key out from the spot
  for (let i = 0; i < n; i++) {
    const kk = i - (n >> 1), on = clamp((p - KEYS * 0.4 - Math.abs(kk) * 0.012) / 0.05) * fade; if (on <= 0) continue;
    const kx = x + kk * 8 - 4;
    g.fillStyle(EC.night, 0.8 * on); g.fillRect(kx, y - 1, 8, 6);
    g.fillStyle(EC.key, on); g.fillRect(kx + 1, y - 1, 7, 5);
    if ([0, 1, 3, 4, 5].includes(((kk % 7) + 7) % 7)) { g.fillStyle(EC.keyD, on); g.fillRect(kx + 6, y - 1, 3, 3); }
    if (on > 0.5) once(e, 'k' + i, 'piano', 0.18, 2 ** ([0, 2, 4, 7, 9, 12, 14][(i * 2) % 7] / 12));
  }
  if (p > BEAM - 0.08) {                                                             // the moonbeam
    const b = ease((p - BEAM + 0.08) / 0.1) * (1 - ease((p - 0.75) / 0.2));
    for (let i = 0; i < 4; i++) { g.fillStyle(i % 2 ? 0xffffff : EC.beam, (0.12 + i * 0.06) * b); g.fillRect(x - 16 + i * 4, y - 300, 32 - i * 8, 300); }
  }
  if (p < BEAM) return { vis: 0, dy: 0, sc: 1 };
  once(e, 'chord', 'piano', 0.4, 1); once(e, 'chord2', 'piano', 0.3, 2 ** (7 / 12));
  const q = ease((p - BEAM) / 0.25);
  return { vis: q, dy: -10 * (1 - q), sc: 1 };
}
