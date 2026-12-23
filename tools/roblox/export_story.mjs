// Exports STORY MODE (THE LONG NIGHT) for the Roblox version: the main path of the web game's story
// (src/data/story.js + storyCuts.js) -> roblox/src/shared/Generated/Story.luau, plus its pictures
// (roblox/assets/story_spirits_p*.png = the spirits' portraits, story_map_p1.png = the world map) via
// tools/roblox/story_art.py.
//   node tools/roblox/export_story.mjs
// The Roblox version only has 7 stages and no boss arenas, so: stages are mapped to the nearest Roblox stage, and the
// wardens / VESPERION are fought as giant HOLLOW stand-ins (WARDENS below). The BONUS lands, THE NIGHT PARADE,
// THE BLANK CANVAS and THE BRASS FOUNDRY aren't in it yet (MAIN_REGIONS).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const S = await import(path.join(ROOT, 'src/data/story.js'));
const C = await import(path.join(ROOT, 'src/data/storyCuts.js'));
const B = await import(path.join(ROOT, 'src/data/bosses.js'));

// the regions on the Roblox main path
const MAIN_REGIONS = ['sanctum', 'gravemoon', 'neon', 'archive', 'wilds', 'machines', 'edge'];
// the Roblox stages (tools/roblox/capture_stage.mjs ROBLOX_STAGES), and where each web stage goes
const ROBLOX = ['sky-sanctum', 'verdant-spires', 'gravemoon-bridge', 'neon-arcade', 'elderwood-hollow', 'zen-garden', 'aero-meadow'];
const STAGE_MAP = { 'starlight-fountain': 'sky-sanctum', 'endless-castle': 'gravemoon-bridge', infected: 'neon-arcade', backrooms: 'neon-arcade',
  'the-construct': 'neon-arcade', 'castle-court': 'verdant-spires', 'masked-throne': 'zen-garden', atlantis: 'aero-meadow', 'jungle-falls': 'verdant-spires',
  yggdrasil: 'elderwood-hollow', 'cartridge-kingdom': 'neon-arcade', baseplate: 'neon-arcade', olympus: 'sky-sanctum', fractured: 'sky-sanctum' };
// each region's own stage (rescues in THE TAKE are fought here)
const REGION_STAGE = { sanctum: 'sky-sanctum', gravemoon: 'gravemoon-bridge', neon: 'neon-arcade', archive: 'zen-garden', wilds: 'aero-meadow', machines: 'neon-arcade', edge: 'sky-sanctum' };
// the cutscenes' lands -> a Roblox stage picture
const LAND_STAGE = { bridge: 'gravemoon-bridge', grove: 'elderwood-hollow', city: 'neon-arcade', rooftop: 'neon-arcade', blocks: 'neon-arcade', desktop: 'neon-arcade',
  shelves: 'zen-garden', opera: 'zen-garden', wilds: 'aero-meadow', keep: 'elderwood-hollow', peak: 'verdant-spires', dome: 'sky-sanctum', hills: 'aero-meadow' };
// the wardens and the Star-Eater, fought as giant HOLLOW copies of a fighter until the Roblox version has their arenas
const WARDENS = {
  knight: { fighter: 'hero-knight', stage: 'elderwood-hollow', cpu: 2, rules: { giant: true, atk: 1.2, def: 0.85, foeStocks: 3 } },
  hopple: { fighter: 'aero', stage: 'aero-meadow', cpu: 2, rules: { giant: true, fog: true, foeStocks: 2 } },
  maestro: { fighter: 'melodie', stage: 'zen-garden', cpu: 2, rules: { giant: true, atk: 1.2, limitFull: true, foeStocks: 3 } },
  demon: { fighter: 'gnash', stage: 'elderwood-hollow', cpu: 2, rules: { giant: true, rage: true, atk: 1.2, foeStocks: 3 } },
  polygon: { fighter: 'vanta', stage: 'verdant-spires', cpu: 2, rules: { giant: true, metal: true, foeStocks: 3 } },
  machine: { fighter: 'null', stage: 'neon-arcade', cpu: 2, rules: { giant: true, speed: 1.1, poison: true, foeStocks: 3 } },
  stareater: { fighter: 'lumen', stage: 'sky-sanctum', cpu: 2, rules: { giant: true, atk: 1.3, def: 0.8, limitFull: true, foeStocks: 4 }, stocks: 3 },
};

// The Roblox version is made for ages 9+: a few words in the web story's text are softened on the way out.
const KID_SAFE = [['THE KILL SCREEN', 'THE GLITCH SCREEN'], ['BLOOD MOON', 'CRIMSON MOON'], ['rowed the dead across', 'rowed lost souls across']];
/** A story text with KID_SAFE's swaps made (ids, which are lower case with dashes, are left alone). */
const kidSafe = (t) => KID_SAFE.reduce((s, [a, b]) => s.split(a).join(b), t);

const LUA_WORDS = new Set(['and', 'break', 'continue', 'do', 'else', 'elseif', 'end', 'false', 'for', 'function', 'if', 'in', 'local', 'nil', 'not', 'or', 'repeat', 'return', 'then', 'true', 'until', 'while']);
/** Turns a JS value into Luau source (tables with `key = value`, 1-based lists). */
function toLuau(v, ind = '') {
  if (v === null || v === undefined) return 'nil';
  if (typeof v === 'number') return Number.isFinite(v) ? String(Math.round(v * 1e6) / 1e6) : '0';
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return JSON.stringify(kidSafe(v));
  const next = ind + '\t';
  if (Array.isArray(v)) {
    if (!v.length) return '{}';
    if (v.every((x) => typeof x !== 'object' || x === null)) return '{' + v.map((x) => toLuau(x)).join(', ') + '}';
    return '{\n' + v.map((x) => next + toLuau(x, next) + ',').join('\n') + '\n' + ind + '}';
  }
  const keys = Object.keys(v).filter((k) => v[k] !== undefined && typeof v[k] !== 'function');
  if (!keys.length) return '{}';
  return '{\n' + keys.map((k) => next + (/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) && !LUA_WORDS.has(k) ? k : '[' + JSON.stringify(k) + ']') + ' = ' + toLuau(v[k], next) + ',').join('\n') + '\n' + ind + '}';
}

const mainNode = (n) => MAIN_REGIONS.includes(n.region) && n.kind !== 'portal';
const nodes = S.NODES.filter(mainNode).map((n) => ({ ...n }));
const keep = new Set(nodes.map((n) => n.id));
for (const n of nodes) {
  n.links = n.links.filter((id) => keep.has(id));
  if (n.id === 'f-gnash') n.links.push('meadow-bees'); // (the web game reaches the Wilds through THE NIGHT PARADE)
  if (n.need) n.need = n.need.filter((id) => keep.has(id));
  delete n.look; delete n.warp; delete n.lore; delete n.title; delete n.sub;
}
const spiritIds = new Set(nodes.filter((n) => n.kind === 'spirit').map((n) => n.ref));
const stageFor = (id, region) => (ROBLOX.includes(id) ? id : STAGE_MAP[id] || REGION_STAGE[region]);
const spirits = {};
for (const sp of S.SPIRITS) {
  if (!spiritIds.has(sp.id)) continue;
  spirits[sp.id] = { id: sp.id, name: sp.name, tier: sp.tier, power: sp.power, region: sp.region, foes: sp.foes, stage: stageFor(sp.stage, sp.region),
    rules: Object.fromEntries(Object.entries(sp.rules).filter(([k]) => !['items', 'ignite', 'hazards'].includes(k))), perk: sp.perk, secret: sp.secret || undefined,
    lore: sp.lore || sp.text || undefined, art: sp.art };
}
const rescues = {};
for (const n of nodes) if (n.kind === 'fighter') rescues[n.ref] = { ...S.RESCUES[n.ref], stage: REGION_STAGE[n.region] };
const wardens = {};
for (const n of nodes) {
  if (n.kind !== 'boss' && n.kind !== 'final') continue;
  const b = B.bossById(n.ref), W = WARDENS[n.ref];
  wardens[n.ref] = { ...W, name: b.name, short: b.short };
}
const regions = {};
for (const id of MAIN_REGIONS) { const r = S.REGIONS[id]; regions[id] = { name: r.name, x: r.x, y: r.y, ground: r.ground, glow: r.glow, cut: r.cut }; }

// the cutscenes the main path plays
const cutIds = ['opening', 'first_echo', 'secret', 'finale', 'ending', ...MAIN_REGIONS.map((r) => S.REGIONS[r].cut).filter(Boolean)];
for (const n of nodes) {
  if (n.kind === 'fighter') cutIds.push('join:' + n.ref);
  if (n.kind === 'boss') cutIds.push('warden:' + n.ref);
}
const cuts = {};
for (const id of cutIds) {
  const c = C.cutById(id); if (!c) continue;
  cuts[id] = { shots: c.shots.map((s) => {
    let bg = s.bg;
    if (bg.startsWith('land:')) bg = 'stage:' + (LAND_STAGE[bg.slice(5)] || 'sky-sanctum');
    if (bg === 'sanctum') bg = 'stage:sky-sanctum';
    return { bg, ruined: s.ruined, open: s.open, fx: s.fx, title: s.title, len: s.len, lines: s.lines,
      actors: (s.actors || []).map((a) => ({ f: a.f, x: a.x, y: a.y, s: a.s, flip: a.flip, to: a.to, hollow: a.hollow, unhollow: a.unhollow, glow: a.glow, rise: a.rise, fade: a.fade })) };
  }) };
}
const speakers = Object.fromEntries(Object.entries(C.SPEAKERS).map(([k, v]) => [k, parseInt(v.slice(1), 16)]));
const ruleText = {};
{ // the rule lines, for every spirit and warden (the same words as the web game's battle panel)
  for (const sp of Object.values(spirits)) ruleText[sp.id] = S.ruleLines(sp.rules, sp.foes.length);
  for (const [id, w] of Object.entries(wardens)) ruleText['boss:' + id] = S.ruleLines(w.rules, 1);
}
const perkText = (await import(path.join(ROOT, 'src/scenes/storyRules.js')).catch(() => null))?.PERK_TEXT;

// the part of the map the main path uses (the map picture is cropped to it)
const PAD = 90;
const box = { x0: Math.max(0, Math.min(...nodes.map((n) => n.x)) - PAD), y0: Math.max(0, Math.min(...nodes.map((n) => n.y)) - PAD),
  x1: Math.min(S.MAP.w, Math.max(...nodes.map((n) => n.x)) + PAD), y1: Math.min(S.MAP.h, Math.max(...nodes.map((n) => n.y)) + PAD) };
const data = { STORY: S.STORY, TIERS: S.TIERS, PRIMARY: S.PRIMARY, MAP: S.MAP, REGIONS: regions, SPIRITS: spirits, RESCUES: rescues, WARDENS: wardens, NODES: nodes,
  CUTS: cuts, SPEAKERS: speakers, RULE_TEXT: ruleText, PERK_TEXT: perkText || {}, ART: { size: 96, perRow: 10, rowsPerPage: 10, pages: ['story_spirits_p1', 'story_spirits_p2'], map: 'story_map_p1', mapScale: 0.6, box } };
const out = '-- GENERATED by tools/roblox/export_story.mjs from src/data/story.js + storyCuts.js - do not edit by hand.\n'
  + '-- STORY MODE: THE LONG NIGHT, main path (see the header of export_story.mjs for what differs from the web game).\nreturn ' + toLuau(data) + '\n';
fs.writeFileSync(path.join(ROOT, 'roblox/src/shared/Generated/Story.luau'), out);
if (out.length > 199000) throw new Error('Story.luau is too big for one Roblox script: ' + out.length);

// the pictures: spirits' portraits (split into <=1024 px pages) and the world map
const tmp = path.join(ROOT, 'roblox/build/story_map.json');
fs.mkdirSync(path.dirname(tmp), { recursive: true });
fs.writeFileSync(tmp, JSON.stringify({ map: S.MAP, box, regions, nodes: nodes.map((n) => ({ id: n.id, region: n.region, x: n.x, y: n.y, secret: !!n.secret })), scale: data.ART.mapScale }));
execFileSync('python3', [path.join(ROOT, 'tools/roblox/story_art.py'), tmp], { stdio: 'inherit' });
console.log(`Story.luau: ${nodes.length} nodes, ${Object.keys(spirits).length} spirits, ${Object.keys(rescues).length} rescues, ${Object.keys(wardens).length} wardens, ${Object.keys(cuts).length} cutscenes (${(out.length / 1000).toFixed(0)} k chars)`);
