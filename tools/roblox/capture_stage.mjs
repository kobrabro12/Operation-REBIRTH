// Takes the stage pictures for the Roblox version from the web game itself (needs Chrome / Edge, like the sim).
//   node tools/roblox/capture_stage.mjs [stage-id ...]      (default: every stage in ROBLOX_STAGES)
// Writes roblox/assets/stage_<id>_sky.png (the backdrop, as the camera sees it at the stage's centre) and
// roblox/assets/stage_<id>_p<n>.png (the island and its platforms on a clear background, 1 px = 1 game pixel, cut
// into tiles no wider than 1024 px - the most Roblox shows at full detail), and each tile's place in the world, plus
// the stage's platforms, spawn points and blast zones read from the running web game (hazards off, so a still
// snapshot is the whole stage) -> roblox/src/shared/Generated/StageArt.luau.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { toLuau } from './export.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
// the stages in the Roblox version's map vote (ones whose platforms don't move)
export const ROBLOX_STAGES = ['sky-sanctum', 'verdant-spires', 'gravemoon-bridge', 'neon-arcade', 'elderwood-hollow', 'zen-garden', 'aero-meadow',
  'endless-castle', 'scrapyard', 'infected', 'fractured', 'masked-throne', 'stalingrad', 'willow-lane', 'cartridge-kingdom', 'underground'];
// stage parts the Roblox version draws itself (Shared/Hazards: they move, break or come and go), left out of the picture
export const HIDE = {
  'gravemoon-bridge': ['lanternG', 'fireG', 'hzG'],
  'aero-meadow': ['fxG', 'hzG'],
  'masked-throne': ['fxG', 'hzG'],
  'stalingrad': ['fxG', 'hzG', 'snowG'],
  'willow-lane': ['liveG', 'hzG', 'frontRain', 'rainG', 'skyFlash'],
};
const STAGES = process.argv.length > 2 ? process.argv.slice(2) : ROBLOX_STAGES;
const CHROME = process.env.SIM_CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
// the world area photographed for the island (game pixels): x from X0, y from Y0, in 640 x 360 tiles
const X0 = -800, Y0 = -400, TX = 3, TY = 2;
// the island is shot twice, over two key colours; where they differ, the difference says how see-through each pixel
// is (and what colour it really is) - so glows, glass and half-transparent windows come out right
const KEY = [255, 0, 255], KEY2 = [0, 255, 0];

/** Starts the game, opens a match on the stage, freezes it and photographs the sky and the island. */
async function main() {
  const server = await createServer({ root: ROOT, server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(url + '?sw=0');
    await page.waitForFunction(() => window.game?.scene?.isActive('Title'), null, { timeout: 120000 });
    for (const STAGE of STAGES) {
    // start the match on the stage (the title's demo match can still be running: retry until it's ours)
      for (let k = 0; k < 5; k++) {
        await page.evaluate(async (stage) => {
          const { settings } = await import('/src/settings.js');
          Object.assign(settings, { mode: 'stock', stocks: 3, picks: ['soul-summoner', 'mr-wake'], skins: [0, 0], cpuCount: 1, cpuLevels: [0], cpuIdle: true, stage, hazards: false, items: false, from: 'Setup' });
          window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key));
          window.game.scene.start('Match');
        }, STAGE);
        try { await page.waitForFunction((s) => window.game.scene.isActive('Match') && window.game.scene.getScene('Match').fighters && window.game.scene.getScene('Match').stageId === s, STAGE, { timeout: 30000 }); break; } catch { /* try again */ }
      }
      await page.waitForTimeout(6000);   // past the arrivals and the countdown
      await page.evaluate(() => { const M = window.game.scene.getScene('Match'); M.particles.length = 0; M.draw(); for (const q of [...M.projectiles, ...M.pools, ...M.souls]) { q.g?.setVisible?.(false); q.sprite?.setVisible?.(false); } M.fxG?.clear(); });
      // the stage's collision: platforms, spawns and blast zones as the web game has them right now
      const layout = await page.evaluate(async () => {
        const M = window.game.scene.getScene('Match'), S = M.stage;
        const { stageById } = await import('/src/stage/stages.js');
        const r = (v) => Math.round(v * 10) / 10;
        return {
          name: (stageById(M.stageId)?.name || '').toUpperCase(),
          platforms: S.platforms.map((p) => ({ x1: r(p.x1), x2: r(p.x2), y: r(p.y), solid: !!p.solid, ...(p.solid ? { bottom: r(p.bottom ?? 60) } : {}) })),
          spawns: (S.spawns || []).map((q) => ({ x: r(q.x), y: r(q.y) })),
          blast: S.blast || null,
        };
      });
      // freeze: no more updates; hide the fighters, their effects and the HUD
      await page.evaluate((hide) => { window.__hide = hide; }, HIDE[STAGE] || []);
      await page.evaluate(() => {
        const M = window.game.scene.getScene('Match');
        M.update = () => {}; M.sys.sceneUpdate = () => {};   // (Phaser keeps its own reference to update)
        for (const f of M.fighters) for (const o of [f.sprite, f.tag, f.fx, f.fxBack, ...(f.ghosts || [])]) o?.setVisible?.(false);
        M.uiCam.setVisible(false);
        for (const k of window.__hide || []) M.stage[k]?.setVisible?.(false);
        window.__snap = () => new Promise((res) => { window.game.renderer.snapshot((img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); res(c.toDataURL('image/png')); }); });
        window.__shoot = async (mode, cx, cy) => {
          const M = window.game.scene.getScene('Match');
          M.bgCam.setVisible(mode === 'sky'); M.worldCam.setVisible(mode !== 'sky');
          M.worldCam.setBackgroundColor(mode === 'world' ? 'rgba(255,0,255,1)' : mode === 'world2' ? 'rgba(0,255,0,1)' : 'rgba(0,0,0,0)');
          M.worldCam.setZoom(1); M.worldCam.centerOn(cx, cy); M.bgCam.scrollX = cx; M.bgCam.scrollY = cy + 80;
          for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r));   // let it draw the new view
          return window.__snap();
        };
      });
      const png = async (mode, cx, cy) => Buffer.from((await page.evaluate(([m, x, y]) => window.__shoot(m, x, y), [mode, cx, cy])).split(',')[1], 'base64');
      const out = path.join(ROOT, 'roblox/assets');
      fs.mkdirSync(out, { recursive: true });
      const id = STAGE.replace(/-/g, '_');
      await sharp(await png('sky', 0, -100)).resize(640, 360, { kernel: 'nearest' }).png().toFile(path.join(out, `stage_${id}_sky.png`));
      // the island: tiles stitched together, the key colour made clear, trimmed to what's there
      const W = 640 * TX, H = 360 * TY, all = Buffer.alloc(W * H * 4), all2 = Buffer.alloc(W * H * 4);
      for (const [mode, buf] of [['world', all], ['world2', all2]]) for (let ty = 0; ty < TY; ty++) for (let tx = 0; tx < TX; tx++) {
        const shot = await sharp(await png(mode, X0 + tx * 640 + 320, Y0 + ty * 360 + 180)).resize(640, 360, { kernel: 'nearest' }).ensureAlpha().raw().toBuffer();
        for (let y = 0; y < 360; y++) shot.copy(buf, ((ty * 360 + y) * W + tx * 640) * 4, y * 640 * 4, (y + 1) * 640 * 4);
      }
      let x1 = W, y1 = H, x2 = -1, y2 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        // see-through-ness from how much the two shots differ: 0 = the key showed through fully
        const tr = (Math.abs(all[i] - all2[i]) + Math.abs(all[i + 1] - all2[i + 1]) + Math.abs(all[i + 2] - all2[i + 2])) / (3 * 255);
        const a = Math.max(0, Math.min(1, 1 - tr));
        if (a < 0.03) { all[i + 3] = 0; continue; }
        for (let c = 0; c < 3; c++) all[i + c] = Math.max(0, Math.min(255, Math.round((all[i + c] - (1 - a) * KEY[c]) / a)));
        all[i + 3] = Math.round(a * 255); if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y;
      }
      if (x2 < 0) throw new Error('the island picture came out empty');
      const w = x2 - x1 + 1, h = y2 - y1 + 1;
      if (h > 1024) console.warn(`stage picture is ${h} px tall: Roblox will show it at less than full detail`);
      const tiles = [];
      for (let tx = 0, n = 1; tx < w; tx += 1024, n++) {
        const tw = Math.min(1024, w - tx);
        await sharp(all, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x1 + tx, top: y1, width: tw, height: h }).png().toFile(path.join(out, `stage_${id}_p${n}.png`));
        tiles.push({ img: `stage_${id}_p${n}`, x: X0 + x1 + tx, y: Y0 + y1, w: tw, h });
      }
      const genFile = path.join(ROOT, 'roblox/src/shared/Generated/StageArt.luau');
      let art = {};
      if (fs.existsSync(genFile)) { const m = fs.readFileSync(genFile, 'utf8').match(/^-- JSON (.*)$/m); if (m) art = JSON.parse(m[1]); }
      const names = { 'sky-sanctum': 'SKY SANCTUM' };
      art[STAGE] = { name: layout.name || names[STAGE] || STAGE.toUpperCase(), sky: `stage_${id}_sky`, tiles, platforms: layout.platforms, spawns: layout.spawns, ...(layout.blast ? { blast: layout.blast } : {}) };
      fs.writeFileSync(genFile, '-- GENERATED by tools/roblox/capture_stage.mjs - do not edit by hand.\n-- Each stage: its name, backdrop picture, its art tiles (world position of each top-left corner), and its platforms,\n-- spawn points and blast zones (read from the web game).\n-- JSON ' + JSON.stringify(art) + '\nreturn ' + toLuau(art) + '\n');
      console.log(`${STAGE}: island ${w}x${h} at (${X0 + x1}, ${Y0 + y1})`);
    }
  } finally {
    await browser.close(); await server.close();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
