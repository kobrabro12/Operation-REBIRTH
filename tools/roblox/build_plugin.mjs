// Builds the Studio plugin that installs Operation REBIRTH (Roblox) into a place and uploads its art:
//   node tools/roblox/build_plugin.mjs        (npm run roblox:plugin)
// -> roblox/build/RebirthBuilder.rbxmx. Copy it into %LOCALAPPDATA%\Roblox\Plugins (Windows) or
//    ~/Documents/Roblox/Plugins (Mac), restart Studio, then use the "Operation REBIRTH" toolbar:
//    Install Game, then Upload Art.
// The plugin carries every script in roblox/src and the art pages in roblox/assets (palette + packed, base64),
// so nothing has to be downloaded and no API key is needed: the plugin uploads the art as your Studio user.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const R = (p) => path.join(ROOT, 'roblox', p);

// every script: where it lives in the repo -> where it goes in the place, and what kind of script it is
const FILES = [
  ['src/shared/Config.luau', 'ReplicatedStorage/Rebirth/Config', 'ModuleScript'],
  ['src/shared/Cosmetics.luau', 'ReplicatedStorage/Rebirth/Cosmetics', 'ModuleScript'],
  ['src/shared/Stages.luau', 'ReplicatedStorage/Rebirth/Stages', 'ModuleScript'],
  ['src/shared/Generated/Fighters.luau', 'ReplicatedStorage/Rebirth/Generated/Fighters', 'ModuleScript'],
  ['src/shared/Generated/Sheets.luau', 'ReplicatedStorage/Rebirth/Generated/Sheets', 'ModuleScript'],
  ['src/shared/Generated/StageArt.luau', 'ReplicatedStorage/Rebirth/Generated/StageArt', 'ModuleScript'],
  ['src/shared/Generated/LobbyMap.luau', 'ReplicatedStorage/Rebirth/Generated/LobbyMap', 'ModuleScript'],
  ['src/shared/Generated/Story.luau', 'ReplicatedStorage/Rebirth/Generated/Story', 'ModuleScript'],
  ['src/shared/StoryLogic.luau', 'ReplicatedStorage/Rebirth/StoryLogic', 'ModuleScript'],
  ['src/shared/Extras.luau', 'ReplicatedStorage/Rebirth/Extras', 'ModuleScript'],
  ...fs.readdirSync(path.join(ROOT, 'roblox/src/shared/Generated')).filter((f) => f.startsWith('Frames_')).sort()
    .map((f) => ['src/shared/Generated/' + f, 'ReplicatedStorage/Rebirth/Generated/' + f.replace('.luau', ''), 'ModuleScript']),
  ['src/shared/Sim/Controller.luau', 'ReplicatedStorage/Rebirth/Sim/Controller', 'ModuleScript'],
  ['src/shared/Sim/Entities.luau', 'ReplicatedStorage/Rebirth/Sim/Entities', 'ModuleScript'],
  ['src/shared/Sim/Specials.luau', 'ReplicatedStorage/Rebirth/Sim/Specials', 'ModuleScript'],
  ['src/shared/Sim/Kit.luau', 'ReplicatedStorage/Rebirth/Sim/Kit', 'ModuleScript'],
  ['src/shared/Sim/Fighter.luau', 'ReplicatedStorage/Rebirth/Sim/Fighter', 'ModuleScript'],
  ['src/shared/Sim/Match.luau', 'ReplicatedStorage/Rebirth/Sim/Match', 'ModuleScript'],
  ['src/shared/Sim/Cpu.luau', 'ReplicatedStorage/Rebirth/Sim/Cpu', 'ModuleScript'],
  ['src/shared/Sim/StoryRules.luau', 'ReplicatedStorage/Rebirth/Sim/StoryRules', 'ModuleScript'],
  ['src/shared/Sim/Boss.luau', 'ReplicatedStorage/Rebirth/Sim/Boss', 'ModuleScript'],
  // every boss module (Sim/Bosses/*.luau)
  ...fs.readdirSync(path.join(ROOT, 'roblox/src/shared/Sim/Bosses')).filter((f) => f.endsWith('.luau')).sort()
    .map((f) => ['src/shared/Sim/Bosses/' + f, 'ReplicatedStorage/Rebirth/Sim/Bosses/' + f.replace('.luau', ''), 'ModuleScript']),
  ['src/shared/Generated/BossArt.luau', 'ReplicatedStorage/Rebirth/Generated/BossArt', 'ModuleScript'],
  ['src/shared/Generated/BossArtVacancy.luau', 'ReplicatedStorage/Rebirth/Generated/BossArtVacancy', 'ModuleScript'],
  ['src/shared/BossArtAll.luau', 'ReplicatedStorage/Rebirth/BossArtAll', 'ModuleScript'],
  ['src/shared/Generated/WiperFrames.luau', 'ReplicatedStorage/Rebirth/Generated/WiperFrames', 'ModuleScript'],
  ['src/shared/Generated/Classic.luau', 'ReplicatedStorage/Rebirth/Generated/Classic', 'ModuleScript'],
  ['src/shared/Sim/Items.luau', 'ReplicatedStorage/Rebirth/Sim/Items', 'ModuleScript'],
  ['src/shared/Sim/StageHz.luau', 'ReplicatedStorage/Rebirth/Sim/StageHz', 'ModuleScript'],
  ...fs.readdirSync(path.join(ROOT, 'roblox/src/shared/Hazards')).filter((f) => f.endsWith('.luau')).sort()
    .map((f) => ['src/shared/Hazards/' + f, 'ReplicatedStorage/Rebirth/Hazards/' + f.replace('.luau', ''), 'ModuleScript']),
  ['src/server/PlayerData.luau', 'ServerScriptService/Rebirth/PlayerData', 'ModuleScript'],
  ['src/server/Features/Progress.luau', 'ServerScriptService/Rebirth/Features/Progress', 'ModuleScript'],
  ['src/server/Features/Social.luau', 'ServerScriptService/Rebirth/Features/Social', 'ModuleScript'],
  ['src/server/Features/Classic.luau', 'ServerScriptService/Rebirth/Features/Classic', 'ModuleScript'],
  ['src/server/Features/Trade.luau', 'ServerScriptService/Rebirth/Features/Trade', 'ModuleScript'],
  ['src/server/Features/Backrooms.luau', 'ServerScriptService/Rebirth/Features/Backrooms', 'ModuleScript'],
  ['src/server/Main.server.luau', 'ServerScriptService/Rebirth/Main', 'Script'],
  ['src/client/Ui.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Ui', 'ModuleScript'],
  ['src/client/Gfx.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Gfx', 'ModuleScript'],
  ['src/client/Sprites.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Sprites', 'ModuleScript'],
  ['src/client/Renderer.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Renderer', 'ModuleScript'],
  ['src/client/Hud.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Hud', 'ModuleScript'],
  ['src/client/Screens.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Screens', 'ModuleScript'],
  ['src/client/StoryScreen.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/StoryScreen', 'ModuleScript'],
  ['src/client/BossView.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/BossView', 'ModuleScript'],
  ['src/client/BossMenu.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/BossMenu', 'ModuleScript'],
  ['src/client/SocialUi.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/SocialUi', 'ModuleScript'],
  ['src/client/ClassicScreen.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/ClassicScreen', 'ModuleScript'],
  ['src/client/TradeUi.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/TradeUi', 'ModuleScript'],
  ['src/client/BackroomsView.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/BackroomsView', 'ModuleScript'],
  ['src/client/Input.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Input', 'ModuleScript'],
  ['src/client/Main.client.luau', 'StarterPlayer/StarterPlayerScripts/Rebirth/Main', 'LocalScript'],
];

/** XML-escapes text for a <string> property. */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Luau source that returns `text` as a long string, at a bracket level the text never uses. */
function luaString(text) {
  let eq = 1;
  while (text.includes(']' + '='.repeat(eq) + ']')) eq++;
  const e = '='.repeat(eq);
  return `return [${e}[\n${text}]${e}]\n`;
}

/** An rbxmx <Item> for a script with this name and source (CDATA, split where the text has "]]>"). */
function item(cls, name, source, children = '') {
  const cdata = '<![CDATA[' + source.split(']]>').join(']]]]><![CDATA[>') + ']]>';
  return `<Item class="${cls}" referent="RBX${crypto.randomBytes(8).toString('hex')}"><Properties><string name="Name">${esc(name)}</string><ProtectedString name="Source">${cdata}</ProtectedString></Properties>${children}</Item>\n`;
}
const folder = (name, children) => `<Item class="Folder" referent="RBX${crypto.randomBytes(8).toString('hex')}"><Properties><string name="Name">${esc(name)}</string></Properties>${children}</Item>\n`;

/**
 * The plugin's own little packer: a byte < 128 = a run of (b + 1) literal bytes; >= 128 = copy (b - 125) bytes
 * from `offset` back (2 bytes, little-endian). Greedy, with a hash chain over 3-byte groups.
 */
function pack(src) {
  const out = []; const n = src.length;
  const head = new Int32Array(1 << 16).fill(-1), prev = new Int32Array(n).fill(-1);
  let i = 0, lit = [];
  const flush = () => { let k = 0; while (k < lit.length) { const L = Math.min(128, lit.length - k); out.push(L - 1); for (let j = 0; j < L; j++) out.push(lit[k + j]); k += L; } lit = []; };
  const h = (p) => ((src[p] << 8) ^ (src[p + 1] << 4) ^ src[p + 2]) & 0xffff;
  const insert = (p) => { if (p + 2 < n) { const hh = h(p); prev[p] = head[hh]; head[hh] = p; } };
  while (i < n) {
    let best = 0, bo = 0;
    if (i + 2 < n) {
      let c = head[h(i)], tries = 0;
      while (c >= 0 && i - c <= 65535 && tries < 48) {
        let l = 0; while (l < 130 && i + l < n && src[c + l] === src[i + l]) l++;
        if (l > best) { best = l; bo = i - c; }
        c = prev[c]; tries++;
      }
    }
    if (best >= 3) { flush(); out.push(0x80 | (best - 3), bo & 255, bo >> 8); for (let k = 0; k < best; k++) insert(i++); }
    else { lit.push(src[i]); insert(i++); }
  }
  flush();
  return Buffer.from(out);
}

/** A picture -> its palette and packed palette indices (1 byte each, or 2 for pictures with over 256 colours). */
async function encodeImage(file) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const pal = new Map(); const order = [];
  const count = info.width * info.height;
  const idx32 = new Uint32Array(count);
  for (let p = 0; p < count; p++) {
    let key = data.readUInt32LE(p * 4);
    if ((key >>> 24) === 0) key = 0;               // every fully clear pixel is the same colour
    let v = pal.get(key);
    if (v === undefined) { v = order.length; pal.set(key, v); order.push(key); }
    idx32[p] = v;
  }
  const bpp = order.length > 256 ? 2 : 1;
  const idx = Buffer.alloc(count * bpp);
  for (let p = 0; p < count; p++) { if (bpp === 1) idx[p] = idx32[p]; else idx.writeUInt16LE(idx32[p], p * 2); }
  const palBuf = Buffer.alloc(order.length * 4);
  order.forEach((k, i) => palBuf.writeUInt32LE(k, i * 4));
  const packed = pack(idx);
  return { w: info.width, h: info.height, bpp, pal: palBuf.toString('base64'), data: packed.toString('base64'), hash: crypto.createHash('md5').update(data).digest('hex').slice(0, 10) };
}

/** Builds roblox/build/RebirthBuilder.rbxmx. */
async function main() {
  const version = new Date().toISOString().slice(0, 16).replace('T', ' ');
  let src = '', manifestFiles = [];
  const bundle = { version, files: [] };
  FILES.forEach(([file, place, cls], i) => {
    const text = fs.readFileSync(R(file), 'utf8');
    if (text.length >= 199000) throw new Error(file + ' is ' + text.length + ' characters: Roblox scripts hold at most 200,000');
    const name = 'S' + String(i).padStart(2, '0');
    src += item('ModuleScript', name, luaString(text));
    manifestFiles.push(`{ path = "${place}", class = "${cls}", src = "${name}" }`);
    bundle.files.push({ path: place, class: cls, source: text });
  });
  // the art: every page the game uses (fighter atlases, stage), in art packs the plugin's UPLOAD ART reads
  // (build/art/*.json, one per fighter; too much to carry inside the plugin itself)
  const sheets = fs.readFileSync(R('src/shared/Generated/Sheets.luau'), 'utf8');
  const stageArt = fs.readFileSync(R('src/shared/Generated/StageArt.luau'), 'utf8');
  const names = new Set();
  for (const m of sheets.matchAll(/"([a-z0-9_]+_p\d+)"/g)) names.add(m[1]);
  const lobbyMap = fs.readFileSync(R('src/shared/Generated/LobbyMap.luau'), 'utf8');
  for (const m of (stageArt + lobbyMap).matchAll(/"(stage_[\w]+)"/g)) names.add(m[1]);
  const story = fs.readFileSync(R('src/shared/Generated/Story.luau'), 'utf8');
  for (const m of story.matchAll(/"(story_[\w]+)"/g)) names.add(m[1]);
  const bossArt = fs.readFileSync(R('src/shared/Generated/BossArt.luau'), 'utf8') + fs.readFileSync(R('src/shared/Generated/BossArtVacancy.luau'), 'utf8');
  for (const m of bossArt.matchAll(/"(boss_[\w]+)"/g)) names.add(m[1]);
  const classic = fs.readFileSync(R('src/shared/Generated/Classic.luau'), 'utf8');
  for (const m of classic.matchAll(/"(classic_p\d+)"/g)) names.add(m[1]);
  names.add('fx_p1');   // Gfx's white right triangle (tools/roblox: made once, see roblox/assets/fx_p1.png)
  const packs = {};
  let total = 0;
  for (const name of [...names].sort()) {
    const file = R('assets/' + name + '.png');
    if (!fs.existsSync(file)) { console.warn('missing art', name); continue; }
    const e = await encodeImage(file);
    total += e.data.length + e.pal.length;
    const group = name.startsWith('stage_') ? 'stages' : name.split('_')[0];
    (packs[group] = packs[group] || []).push({ name, ...e });
  }
  fs.rmSync(R('build/art'), { recursive: true, force: true });
  fs.mkdirSync(R('build/art'), { recursive: true });
  for (const [group, pages] of Object.entries(packs)) fs.writeFileSync(R('build/art/art_' + group + '.json'), JSON.stringify({ version, pages }));
  const art = '';
  const manifest = `return { version = "${version}", files = {\n  ${manifestFiles.join(',\n  ')}\n} }\n`;
  const main = fs.readFileSync(R('plugin/Builder.server.luau'), 'utf8');
  const xml = `<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" version="4">\n`
    + item('Script', 'RebirthBuilder', main, folder('Src', src) + folder('Art', art) + item('ModuleScript', 'Manifest', manifest)) + '</roblox>\n';
  fs.mkdirSync(R('build'), { recursive: true });
  fs.writeFileSync(R('build/RebirthBuilder.rbxmx'), xml);
  fs.writeFileSync(R('build/scripts.json'), JSON.stringify(bundle));   // for the plugin's Update From File
  console.log(`RebirthBuilder.rbxmx: ${FILES.length} scripts, ${(xml.length / 1e6).toFixed(1)} MB; art packs: ${Object.keys(packs).length} files, ${names.size} pages (${(total / 1e6).toFixed(1)} MB) in build/art/`);
}

main().catch((e) => { console.error(e); process.exit(1); });
