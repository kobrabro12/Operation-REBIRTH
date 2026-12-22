// Takes CLASSIC MODE's pictures for the Roblox version from the web game itself (needs Chrome / Edge, like the sim):
//   node tools/roblox/capture_classic.mjs          (npm run roblox:classic)
// The ENDINGS (src/data/classic.js) are eight shots per fighter, each a backdrop ClassicEndingScene paints in code
// (`paint<Kind>`: road, camp, town, sky, sea, shrine, castle, gig, dawn; `home` = a stage's picture; `ruin` = the beaten
// boss's arena at dawn). This opens the real scene and has it paint every different backdrop once - with the shot's
// flags (night, rain, cheer, ...), half way through the shot, without the fighter, the captions or the letterbox - and
// every boss arena's ruin, then halves them (320 x 180) and packs them onto pages `classic_p<n>` (roblox/assets).
// Writes roblox/src/shared/Generated/Classic.luau: the tiers, rounds, trophies and endings (data from classic.js, each
// shot pointing at its picture by `pic`) and each picture's place on its page.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { toLuau } from './export.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const CHROME = process.env.SIM_CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const OUT = path.join(ROOT, 'roblox/assets');
const PAGE = 1024;
// the picture size in the Roblox version (half the web game's 640 x 360: they're shown behind the letterbox, softly)
const PIC = { w: 320, h: 180 };
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const C = await import(path.join(ROOT, 'src/data/classic.js'));
const B = await import(path.join(ROOT, 'src/data/bosses.js'));

// the flags a shot can carry that change its backdrop (the rest - text, act - don't)
const FLAGS = ['night', 'rain', 'quiet', 'cheer', 'van', 'kid', 'fire', 'bubbles', 'flicker', 'pond', 'eyes', 'souls', 'banner', 'ruined', 'star'];
/** A backdrop's name: its kind plus its flags (home = its stage) - shots with the same name share one picture. */
function picKey(S) {
  if (S.bg === 'home') return 'home_' + S.stage;
  return [S.bg, ...FLAGS.filter((k) => S[k])].join('_');
}

/** Starts the game, paints each backdrop and packs them. */
async function main() {
  // the backdrops to paint: one per key, plus one ruin per boss arena
  const jobs = new Map();
  for (const E of Object.values(C.ENDINGS)) for (const S of E.shots) if (S.bg !== 'ruin' && !jobs.has(picKey(S))) jobs.set(picKey(S), { shot: S });
  for (const b of B.BOSSES) jobs.set('ruin_' + b.id, { shot: { bg: 'ruin' }, stage: b.stage });
  const server = await createServer({ root: ROOT, server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-sandbox'] });
  const pics = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(url + '?sw=0');
    await page.waitForFunction(() => window.game?.scene?.isActive('Title'), null, { timeout: 120000 });
    await page.evaluate(() => {
      window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key));
      window.game.scene.start('ClassicEnding', { fighter: 'soul-summoner', skin: 0, tier: 0, boss: 'X', stage: 'sky-sanctum', coins: 0, first: true });
    });
    await page.waitForFunction(() => window.game.scene.isActive('ClassicEnding'), null, { timeout: 30000 });
    await page.waitForTimeout(800);
    await page.evaluate(() => {
      const E = window.game.scene.getScene('ClassicEnding');
      E.update = () => {}; E.sys.sceneUpdate = () => {};
      // paints one backdrop at frame f of its shot into a 640 x 360 RenderTexture, read back as a PNG
      window.__backdrop = (S, stageId, f) => new Promise((res) => {
        E.t = 7 * 450 + f; E.d.stage = stageId; E.shot = -1;
        E.pic.clear(); E.bg.clear(); E.mid.clear(); E.front.clear();
        if (S.bg === 'home' || S.bg === 'ruin') { const st = window.__stageById(S.bg === 'ruin' ? stageId : S.stage); if (st && st.preview) st.preview(E.pic, 0, 0, 640, 360); }
        const paint = E['paint' + S.bg[0].toUpperCase() + S.bg.slice(1)]; if (paint) paint.call(E, E.bg, E.mid, E.front, f, S);
        const rt = E.add.renderTexture(0, 0, 640, 360).setVisible(false);
        rt.fill(0x000000, 1); rt.draw(E.bg); rt.draw(E.pic); rt.draw(E.mid); rt.draw(E.front); if (rt.render) rt.render();
        rt.snapshot((img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); rt.destroy(); res(c.toDataURL('image/png')); });
      });
    });
    // the stage list (for home / ruin pictures), from the game's own module
    await page.addScriptTag({ type: 'module', content: `import { stageById } from '/src/stage/stages.js'; window.__stageById = stageById;` });
    await page.waitForFunction(() => !!window.__stageById, null, { timeout: 30000 });
    for (const [key, J] of jobs) {
      const png = Buffer.from((await page.evaluate(([S, st]) => window.__backdrop(S, st, 225), [J.shot, J.stage || 'sky-sanctum'])).split(',')[1], 'base64');
      const buf = await sharp(png).resize(PIC.w, PIC.h, { kernel: 'lanczos3' }).png().toBuffer();
      pics.push({ key, buf });
      process.stdout.write('.');
    }
    console.log();
  } finally {
    await browser.close();
    await server.close();
  }
  // pack them onto pages (a grid: 3 across, 5 down)
  const across = Math.floor(PAGE / PIC.w), down = Math.floor(PAGE / PIC.h), per = across * down;
  const where = {};
  fs.mkdirSync(OUT, { recursive: true });
  for (let p = 0; p * per < pics.length; p++) {
    const list = pics.slice(p * per, (p + 1) * per), name = `classic_p${p + 1}`;
    const W = Math.min(list.length, across) * PIC.w, H = Math.ceil(list.length / across) * PIC.h;
    await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } })
      .composite(list.map((q, i) => ({ input: q.buf, left: (i % across) * PIC.w, top: Math.floor(i / across) * PIC.h }))).png().toFile(path.join(OUT, name + '.png'));
    list.forEach((q, i) => { where[q.key] = { img: name, x: (i % across) * PIC.w, y: Math.floor(i / across) * PIC.h, w: PIC.w, h: PIC.h }; });
  }
  // the data, each shot pointing at its picture
  const endings = {};
  for (const [id, E] of Object.entries(C.ENDINGS)) {
    endings[id] = { tint: E.tint, shots: E.shots.map((S) => ({ pic: S.bg === 'ruin' ? 'ruin' : picKey(S), act: S.act, night: !!S.night, camp: S.bg === 'camp', text: S.text })) };
  }
  const data = {
    tiers: C.CLASSIC_TIERS.map((T) => ({ name: T.name, color: T.color, cpu: T.cpu, stocks: T.stocks, coins: T.coins })),
    rounds: C.ROUNDS.map((R) => ({ name: R.name, twist: R.twist, foes: R.foes || 0, mode: R.mode || 'stock', hp: R.hp || 0, items: !!R.items, mirror: !!R.mirror, boss: !!R.boss })),
    trophies: C.CLASSIC_TROPHIES,
    endings,
    pics: where,
  };
  const head = '-- GENERATED by tools/roblox/capture_classic.mjs from src/data/classic.js - do not edit by hand.\n'
    + '-- CLASSIC MODE: tiers (CPU level per round 0..2, lives, coins), the 7 rounds, the trophies, the endings (8 shots each:\n'
    + '-- `pic` = a backdrop in `pics` - "ruin" = the beaten boss\'s "ruin_<boss>" - the fighter\'s act, the captions; %B = the boss).\n';
  fs.writeFileSync(path.join(ROOT, 'roblox/src/shared/Generated/Classic.luau'), head + 'return ' + toLuau(data) + '\n');
  console.log(`classic: ${pics.length} backdrops on ${Math.ceil(pics.length / per)} page(s)`);
}

await main();
