// Operation REBIRTH -> Roblox: writes the data and pictures the Roblox version needs.
//   node tools/roblox/export.mjs        (npm run roblox:export)
// 1. Fighter data: every fighter in FIGHTERS below, straight from its def in src/fighters/ (stats, moves, hitboxes,
//    animation tables) -> roblox/src/shared/Generated/Fighters.luau. Balance changes in the web game carry over on the
//    next export.
// 2. Sprite atlases: each fighter's sheets are cut into frames, trimmed to the pixels they use and packed onto
//    1024 x 1024 pages (Roblox shows nothing bigger at full detail) -> roblox/assets/<atlas>_p<n>.png, and where every
//    frame landed -> roblox/src/shared/Generated/Sheets.luau.
// 3. The stage picture (roblox/assets/stage_<id>.png) is made by tools/roblox/capture_stage.mjs (it needs a browser).
// Then `npm run roblox:upload` puts the pictures on Roblox and `npm run roblox:place` builds the place file.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const OUT_ASSETS = path.join(ROOT, 'roblox/assets');
const OUT_GEN = path.join(ROOT, 'roblox/src/shared/Generated');
const FIG = 'public/assets/fighters/';
const PAGE = 1024;   // the biggest picture Roblox draws at full detail on screen

// The fighters in the Roblox version: their sheets (texture key -> file, frame size), the atlas they pack into,
// and the drawn costumes that come along (each its own atlas, sheet keys <prefix>_<costume>_<strip>).
const STRIPS = (dir, prefix, roles, sizes) => Object.fromEntries(roles.map((r) => [prefix + '_' + r, [dir + r + '_sheet.png', ...(sizes[r] || sizes.strip)]]));
const TRIO = { strip: [64, 64], moves: [112, 104] };
const ROLES = ['idle', 'run', 'jump', 'fall', 'moves'];
/** One fighter's export entry: its def module, the atlas / sheet-key prefix, its folder, strips, frame sizes and costumes. */
const F = (module, exp, prefix, dir, costumes, more = {}) => ({ module, export: exp, atlas: prefix, prefix, dir: FIG + dir + '/', roles: ROLES, sizes: TRIO, extra: {}, costumes, ...more });
const FIGHTERS = [
  F('src/fighters/soulSummoner.js', 'SOUL_SUMMONER', 'ss', 'soul-summoner', ['eclipse', 'aurora', 'celestial', 'storm'], {
    sizes: { strip: [64, 64], moves: [112, 104] },
    extra: { ss_taunt: [FIG + 'soul-summoner/taunt_sheet.png', 64, 64], soul_minion: [FIG + 'soul-summoner/soul_minion_sheet.png', 60, 68] } }),
  F('src/fighters/mrWake.js', 'MR_WAKE', 'wake', 'mr-wake', ['vampire', 'roses', 'sakura', 'pharaoh'], { atlas: 'mw', sizes: { strip: [64, 64], moves: [176, 120] } }),
  // LACY: her own strips (150x90, feet at 66,86) plus the tilts / aerials sheet (180x140)
  F('src/fighters/heroKnight.js', 'HERO_KNIGHT', 'hk', 'hero-knight', ['samurai', 'cyber'], {
    roles: ['idle', 'run', 'jump', 'fall', 'attack1', 'attack2', 'guard', 'counter', 'grab', 'hit', 'moves'], sizes: { strip: [150, 90], moves: [180, 140] } }),
  F('src/fighters/nu.js', 'NU', 'nu', 'nu', ['inferno', 'street']),
  F('src/fighters/aero.js', 'AERO', 'aero', 'aero', ['midnight', 'sunset']),
  F('src/fighters/gnash.js', 'GNASH', 'gn', 'gnash', ['arcade', 'gravemoon'], { sizes: { strip: [160, 96], moves: [180, 168] } }),
  F('src/fighters/lumen.js', 'LUMEN', 'lm', 'lumen', ['phoenix', 'nebula']),
  F('src/fighters/vanta.js', 'VANTA', 'vt', 'vanta', ['redline', 'chrome']),
  F('src/fighters/kami.js', 'KAMI', 'km', 'kami', ['gold', 'kitsune']),
  F('src/fighters/vitrail.js', 'VITRAIL', 'vr', 'vitrail', ['ember', 'abyss']),
  F('src/fighters/null.js', 'NULL', 'nl', 'null', ['crystal', 'reaper']),
  F('src/fighters/melodie.js', 'MELODIE', 'ml', 'melodie', ['seraph', 'astral'], { sizes: { strip: [64, 80], moves: [112, 104] } }),
];
// OLD WICK's skins (THE UNDERCITY): new looks made here from a fighter's own frames, pixel by pixel, so every frame
// of every move has them. Each recolour maps a pixel's brightness onto its own colour ramp (the shading survives),
// keeps the dark outline, and adds its own touch: GLOWCAP's green glow and spore spots, DEAD CHANNEL's white static and scanlines,
// SLEEPING STONE's cracks and crystal light. `fighter` = the def id; the look's atlas is <atlas>_<id>.
const RECOLORS = [
  { fighter: 'gnash', id: 'glowcap', name: 'GLOWCAP', kind: 'glowcap' },
  { fighter: 'vanta', id: 'deadchannel', name: 'DEAD CHANNEL', kind: 'static' },
  { fighter: 'melodie', id: 'sleepingstone', name: 'SLEEPING STONE', kind: 'stone' },
];
const RAMPS = {
  glowcap: [[6, 16, 24], [12, 46, 56], [20, 96, 104], [46, 176, 180], [140, 250, 250]],
  static: [[10, 10, 12], [58, 58, 64], [116, 116, 124], [176, 176, 184], [236, 236, 240]],
  stone: [[26, 28, 38], [58, 64, 80], [98, 108, 126], [150, 162, 180], [206, 214, 226]],
};
/** A fixed pseudo-random number 0..1 for (x, y, n): the same pixel of the same frame always gets the same noise. */
const hash = (x, y, n) => { let h = (x * 374761393 + y * 668265263 + n * 1274126177) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Smooth value noise (for SLEEPING STONE's cracks), 0..1. */
function vnoise(x, y, n) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash(xi, yi, n), b = hash(xi + 1, yi, n), c = hash(xi, yi + 1, n), d = hash(xi + 1, yi + 1, n);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
}
/**
 * Repaints one trimmed frame in a recolour's look (in place). `fr` = { buf, w, h, ox, oy } from cutSheet; `n` = the
 * frame's number (so static changes from frame to frame). Outline pixels (very dark) stay dark.
 */
function recolorFrame(fr, kind, n) {
  const ramp = RAMPS[kind], b = fr.buf;
  for (let y = 0; y < fr.h; y++) for (let x = 0; x < fr.w; x++) {
    const i = (y * fr.w + x) * 4;
    if (b[i + 3] === 0) continue;
    const r = b[i], g = b[i + 1], bl = b[i + 2];
    const lum = (0.3 * r + 0.59 * g + 0.11 * bl) / 255;
    const sat = (Math.max(r, g, bl) - Math.min(r, g, bl)) / 255;
    if (lum < 0.09) continue;   // the outline
    const gx = fr.ox + x, gy = fr.oy + y;
    let k = Math.min(ramp.length - 1, Math.floor(lum * (ramp.length - 0.01) + (hash(gx, gy, 3) < 0.5 ? 0.2 : -0.2) * 0.5));
    let c = ramp[Math.max(0, k)];
    if (kind === 'glowcap') {
      if (sat > 0.45 && lum > 0.3) c = hash(gx, gy, 23) < 0.85 ? [150, 255, 110] : [230, 255, 200];   // what glowed glows mushroom-green now
      else if (lum > 0.25 && hash(Math.floor(gx / 3), Math.floor(gy / 3), 11) < 0.05) c = [190, 255, 250];   // spore spots
    } else if (kind === 'static') {
      if (sat > 0.45 && lum > 0.3) { const q = hash(gx, gy, n + 31); c = q < 0.55 ? [250, 250, 255] : q < 0.85 ? [170, 170, 182] : [90, 90, 100]; }   // the neon is snow now: white static, new every frame
      else {
        const noise = hash(gx, gy, n + 17);
        k = Math.max(0, Math.min(ramp.length - 1, k + (noise < 0.18 ? -1 : noise > 0.82 ? 1 : 0)));
        c = ramp[k];
        if ((fr.oy + y) % 2 === 1) c = c.map((v) => Math.max(0, v - 18));   // scanlines
      }
    } else if (kind === 'stone') {
      if (sat > 0.4 && lum > 0.35) c = [200, 138, 255];   // the colour becomes star-shard crystal
      else if (Math.abs(vnoise(gx / 7, gy / 7, 5) - 0.5) < 0.035) c = [18, 18, 26];   // cracks
      else if (vnoise(gx / 4, gy / 4, 9) > 0.78 && k > 0) c = [74, 104, 70];   // moss
    }
    b[i] = c[0]; b[i + 1] = c[1]; b[i + 2] = c[2];
  }
}

// Luau's reserved words can't be bare table keys ({ end = 28 } doesn't parse): they're written as ["end"]
const LUA_WORDS = new Set(['and', 'break', 'continue', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while']);

/** Turns a JS value into Luau source (tables with `key = value`, 1-based lists). */
export function toLuau(v, ind = '') {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : '0';
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  const next = ind + '\t';
  if (Array.isArray(v)) {
    if (v.every((x) => typeof x === 'number')) return '{' + v.map((x) => toLuau(x)).join(', ') + '}';
    return '{\n' + v.map((x) => next + toLuau(x, next) + ',').join('\n') + '\n' + ind + '}';
  }
  const keys = Object.keys(v).filter((k) => v[k] !== undefined && typeof v[k] !== 'function');
  if (!keys.length) return '{}';
  return '{\n' + keys.map((k) => next + (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && !LUA_WORDS.has(k) ? k : '[' + JSON.stringify(k) + ']') + ' = ' + toLuau(v[k], next) + ',').join('\n') + '\n' + ind + '}';
}

/** The parts of a fighter def the Roblox simulation uses (plain data only: no lore, sounds or costume tables). */
function pickDef(d, atlas, sheetSizes) {
  const keep = ['id', 'name', 'originX', 'originY', 'movesOrigin', 'handOffset', 'fxColor', 'body', 'headTop', 'weight', 'walkSpeed', 'runAccel', 'groundFriction',
    'airSpeed', 'airAccel', 'airFriction', 'jumpV', 'shortHopV', 'doubleJumpV', 'runCycle', 'facesLeft', 'tagY', 'frameCounts'];
  const out = { atlas };
  for (const k of keep) if (d[k] !== undefined) out[k] = d[k];
  out.sheets = d.sheets;
  out.sheetSizes = sheetSizes;
  out.moves = JSON.parse(JSON.stringify(d.moves));
  out.moveAnims = d.moveAnims;
  out.pal = d.pal;
  if (d.taunt) out.taunt = { name: d.taunt.name, frames: d.taunt.frames, anim: d.taunt.anim, lines: d.taunt.lines };
  if (d.limit) { const { colors, ...L } = d.limit; out.limit = JSON.parse(JSON.stringify(L)); }
  return out;
}

/** Cuts a sheet into frames and trims each to the box of pixels it uses. Returns { fw, fh, frames: [{ buf, w, h, ox, oy } | null] }. */
async function cutSheet(file, fw, fh) {
  const img = sharp(path.join(ROOT, file)).ensureAlpha();
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  const cols = Math.floor(info.width / fw), rows = Math.floor(info.height / fh), frames = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let x1 = fw, y1 = fh, x2 = -1, y2 = -1;
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      if (data[((r * fh + y) * info.width + c * fw + x) * 4 + 3] > 0) { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
    }
    if (x2 < 0) { frames.push(null); continue; }
    const w = x2 - x1 + 1, h = y2 - y1 + 1, buf = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) data.copy(buf, y * w * 4, ((r * fh + y1 + y) * info.width + c * fw + x1) * 4, ((r * fh + y1 + y) * info.width + c * fw + x1 + w) * 4);
    frames.push({ buf, w, h, ox: x1, oy: y1 });
  }
  return { fw, fh, frames };
}

/**
 * Packs trimmed frames onto 1024 x 1024 pages, tallest first in rows (with a 1 px gap so neighbours never bleed),
 * writes the pages as PNGs and returns each frame's page and place.
 */
async function packAtlas(name, items) {
  const order = items.map((it, i) => ({ it, i })).sort((a, b) => b.it.h - a.it.h || b.it.w - a.it.w);
  const pages = [[]], place = [];
  let x = 0, y = 0, rowH = 0;
  for (const { it, i } of order) {
    if (x + it.w > PAGE) { x = 0; y += rowH + 1; rowH = 0; }
    if (y + it.h > PAGE) { pages.push([]); x = 0; y = 0; rowH = 0; }
    pages[pages.length - 1].push({ it, x, y });
    place[i] = { page: pages.length, x, y };
    x += it.w + 1; rowH = Math.max(rowH, it.h);
  }
  const names = [];
  for (let p = 0; p < pages.length; p++) {
    const file = `${name}_p${p + 1}.png`; names.push(file.replace('.png', ''));
    const used = pages[p].reduce((m, q) => ({ w: Math.max(m.w, q.x + q.it.w), h: Math.max(m.h, q.y + q.it.h) }), { w: 1, h: 1 });
    await sharp({ create: { width: used.w, height: used.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(pages[p].map((q) => ({ input: q.it.buf, raw: { width: q.it.w, height: q.it.h, channels: 4 }, left: q.x, top: q.y })))
      .png({ compressionLevel: 9 }).toFile(path.join(OUT_ASSETS, file));
  }
  return { names, place };
}

/** Exports everything: fighter data, packed sprite pages and where every frame is. */
async function main() {
  fs.mkdirSync(OUT_ASSETS, { recursive: true }); fs.mkdirSync(OUT_GEN, { recursive: true });
  const fighters = {}, sheets = {}, atlases = {};
  const { SKINS } = await import(path.join(ROOT, 'src/fighters/skins.js'));
  for (const F of FIGHTERS) {
    const mod = await import(path.join(ROOT, F.module));
    const def = mod[F.export];
    const looks = [{ id: 'default', atlas: F.atlas, sheets: { ...STRIPS(F.dir, F.prefix, F.roles, F.sizes), ...F.extra } }];
    for (const c of F.costumes) looks.push({ id: c, atlas: F.atlas + '_' + c, sheets: STRIPS(F.dir + c + '/', F.prefix + '_' + c, F.roles, F.sizes) });
    for (const rc of RECOLORS.filter((q) => q.fighter === def.id)) {
      looks.push({ id: rc.id, name: rc.name, recolor: rc.kind, atlas: F.atlas + '_' + rc.id, sheets: STRIPS(F.dir, F.prefix + '_' + rc.id, F.roles, F.sizes) });
    }
    const sizes = {}, lookOut = [];
    for (const look of looks) {
      const items = [], refs = [];
      for (const [key, [file, fw, fh]] of Object.entries(look.sheets)) {
        const cut = await cutSheet(file, fw, fh);
        if (look.recolor) cut.frames.forEach((fr, i) => { if (fr) recolorFrame(fr, look.recolor, i); });
        sizes[key] = [fw, fh];
        sheets[key] = { fw, fh, atlas: look.atlas, count: cut.frames.length, frames: [] };
        cut.frames.forEach((fr, i) => { if (fr) { refs.push([key, i, fr]); items.push(fr); } });
      }
      const { names, place } = await packAtlas(look.atlas, items);
      atlases[look.atlas] = names;
      refs.forEach(([key, i, fr], n) => {
        const p = place[n];
        // flat list per frame: page, x, y, w, h, offset x, offset y (0 0 0 0 0 0 0 = an empty frame)
        const list = sheets[key].frames;
        while (list.length < i * 7) list.push(0);
        list.push(p.page, p.x, p.y, fr.w, fr.h, fr.ox, fr.oy);
      });
      for (const k of Object.keys(look.sheets)) { const L = sheets[k].frames; while (L.length < sheets[k].count * 7) L.push(0); }
      // which sheet key plays each strip in this look
      const roleKeys = Object.fromEntries(F.roles.map((r) => [r, look.id === 'default' ? F.prefix + '_' + r : F.prefix + '_' + look.id + '_' + r]));
      const skin = (SKINS[def.id] || []).find((k) => k.sheetSet === look.id);
      lookOut.push({ id: look.id, name: look.id === 'default' ? 'DEFAULT' : (look.name || (skin ? skin.name : look.id.toUpperCase())), atlas: look.atlas, sheets: roleKeys });
      console.log(`${def.id}/${look.id}: ${items.length} frames on ${names.length} page(s)`);
    }
    const out = pickDef(def, F.atlas, sizes);
    out.looks = lookOut;
    if (F.extra.ss_taunt) out.tauntSheet = 'ss_taunt';
    if (F.extra.soul_minion) out.minionSheet = 'soul_minion';
    fighters[def.id] = out;
  }
  const head = '-- GENERATED by tools/roblox/export.mjs from the web game - do not edit by hand (npm run roblox:export).\n';
  fs.writeFileSync(path.join(OUT_GEN, 'Fighters.luau'), head + 'return ' + toLuau(fighters) + '\n');
  // where every frame is, one module per atlas (a Roblox script can't hold more than 200,000 characters)
  for (const f of fs.readdirSync(OUT_GEN)) if (f.startsWith('Frames_')) fs.unlinkSync(path.join(OUT_GEN, f));
  const index = {};
  for (const [key, sh] of Object.entries(sheets)) {
    index[key] = { fw: sh.fw, fh: sh.fh, atlas: sh.atlas, count: sh.count };
  }
  for (const atlas of Object.keys(atlases)) {
    const part = {};
    for (const [key, sh] of Object.entries(sheets)) if (sh.atlas === atlas) part[key] = sh.frames.join(',');
    fs.writeFileSync(path.join(OUT_GEN, 'Frames_' + atlas + '.luau'), head +
      '-- Each sheet: 7 numbers per frame (0-based frame i -> entries i*7+1 .. i*7+7): page, x, y, w, h on that page,\n' +
      '-- and the offset of the trimmed box inside the original fw x fh frame. Read by client/Sprites.\n' +
      'return ' + toLuau(part) + '\n');
  }
  fs.writeFileSync(path.join(OUT_GEN, 'Sheets.luau'), head +
    '-- Every sheet (frame size, atlas, frame count; the frames themselves are in Frames_<atlas>), the atlas pages.\n' +
    'return ' + toLuau({ sheets: index, atlases }) + '\n');
  console.log('wrote', path.relative(ROOT, OUT_GEN), 'and', path.relative(ROOT, OUT_ASSETS));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main().catch((e) => { console.error(e); process.exit(1); });
