// Takes the BOSS FIGHTS pictures for the Roblox version from the web game itself (needs Chrome / Edge, like the sim):
//   node tools/roblox/capture_boss.mjs [boss-id ...]      (default: every boss in ROBLOX_BOSSES)
// For each boss it opens a real boss fight, stops it, and has the web game's own drawing code paint, one at a time:
//   - the arena: its sky (as the background camera sees it), the part of the arena behind the boss ("back") and the
//     part in front of it ("front"), cut into tiles no wider than 1024 px;
//   - the boss: every pose / variant the Roblox version shows (the web game draws them live from a skeleton; Roblox
//     shows the nearest captured pose), and the loose parts it moves itself (fists, cogs, the sword, the soul...).
// Everything is drawn through a RenderTexture at 1 px = 1 game pixel on a clear background, trimmed, and packed into
// atlas pages (roblox/assets/boss_<id>_p<n>.png, at most 1024 x 1024). Writes roblox/src/shared/Generated/BossArt.luau:
// per boss, the arena's tiles, platforms, spawns and each picture's place on its page and its anchor offset.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { toLuau } from './export.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
// the bosses in the Roblox version, with their arenas
export const ROBLOX_BOSSES = { colossus: 'brass-foundry', demon: 'burning-keep', knight: 'elder-grove', machine: 'desktop', hopple: 'happy-hills', stareater: 'star-observatory', kagari: 'neon-rooftop', wiperware: 'sector-zero' };
const ONLY = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(ROBLOX_BOSSES);
const CHROME = process.env.SIM_CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const PAGE = 1024;
const OUT = path.join(ROOT, 'roblox/assets');

/**
 * The in-page drawing jobs for one boss: returns a list of { name, box: [x0, y0, x1, y1], draw(g) } where draw paints
 * onto a fresh Graphics in world coordinates (anchor = world 0,0 unless the job sets `anchor`). Runs inside the page.
 */
function jobsInPage(id) {
  const M = window.game.scene.getScene('Match'), S = M.stage, jobs = [];
  const add = (name, box, draw, anchor = [0, 0]) => jobs.push({ name, box, draw, anchor });
  const TAU = Math.PI * 2;
  if (id === 'colossus') {
    const reset = () => { S.lean = 0; S.sink = 0; S.hot = 0; S.chest = 0; S.keyA = 0; S.t = 0; S.broken = false; S.dark = false; S.boss.phase = 1; S.cuckoo = null; };
    const body = (name, set, flash = 0) => add(name, [-250, -420, 250, 70], (g) => { reset(); set(); S.drawBody(g, false, flash); });
    body('body', () => {});
    body('body_rage', () => { S.boss.phase = 2; });
    body('body_chest', () => { S.chest = 1; });
    body('body_chest_rage', () => { S.chest = 1; S.boss.phase = 2; });
    body('body_hot', () => { S.lean = 1; S.hot = 100; });
    body('body_hot_rage', () => { S.lean = 1; S.hot = 100; S.boss.phase = 2; });
    for (const s of [-1, 1]) add(s < 0 ? 'fist_l' : 'fist_r', [s * 80 - 32, -23, s * 80 + 32, 34], (g) => { reset(); S.drawArm(g, { x: s * 80, y: 0, s, resting: false }, 0, false); }, [s * 80, 0]);
    add('elbow', [-19, -19, 19, 19], (g) => { reset(); S.cog(g, 0, 0, 15, 0, [0x6a4210, 0x9a6a20, 0xc8962e, 0xfff0b0]); });
    add('cog', [-19, -19, 19, 19], (g) => { reset(); S.cog(g, 0, 0, 15, 0, [0x6a4210, 0x9a6a20, 0xc8962e, 0xf0c860]); });
    add('bird', [-60, -50, 70, 40], (g) => {
      reset(); const ht = S.hatTop, dl = S.drawLid; S.hatTop = () => ({ x: 0, y: 0 }); S.drawLid = () => {};
      S.cuckoo = { door: 1, x: 0, y: 0, dx: 1, dy: 0, up: 1 }; S.t = 10; S.drawCuckoo(g); S.hatTop = ht; S.drawLid = dl; S.cuckoo = null;
    });
    return { jobs, back: (g) => { S.paintWall(g); }, gears: (g) => { S.drawGears(g, 0); }, front: (g) => S.paintDeck(g) };
  }
  if (id === 'demon') {
    const D = S.dm;
    const reset = () => { D.x = 0; D.y = 0; D.dir = 1; D.alpha = 1; D.sink = 0; D.held = true; D.walk = 0; S.laughing = false; S.unch = null; S.t = 0; S.boss.phase = 1; };
    const box = [-210, -400, 270, 50];
    const POSES = ['idle', 'back', 'slash', 'up', 'over', 'down', 'thrust', 'laugh', 'crouch', 'air', 'throw', 'pose', 'stomp', 'kneel'];
    for (const mad of [false, true]) {
      const pre = mad ? 'km_' : 'k_';
      for (const p of POSES) add(pre + p, box, (g) => { reset(); S.boss.phase = mad ? 2 : 1; S.aim(p, 1); S.laughing = p === 'laugh'; S.drawDemon(g, false); });
      for (const p of ['idle', 'throw', 'laugh', 'up', 'crouch', 'thrust']) add(pre + p + '_ns', box, (g) => { reset(); S.boss.phase = mad ? 2 : 1; S.aim(p, 1); D.held = false; S.laughing = p === 'laugh'; S.drawDemon(g, false); });
      for (let i = 0; i < 8; i++) add(pre + 'walk' + i, box, (g) => {
        reset(); S.boss.phase = mad ? 2 : 1; S.aim('idle', 1); const w = Math.sin(i / 8 * TAU), P = D.p;
        P.t1 = 0.1 + w * 0.5; P.s1 = P.t1 - 0.25 - Math.max(0, -w) * 0.5; P.t2 = 0.1 - w * 0.5; P.s2 = P.t2 - 0.25 - Math.max(0, w) * 0.5; S.drawDemon(g, false);
      });
    }
    add('sword', [-34, -22, 134, 22], (g) => { reset(); S.drawSword(g, 0, 0, 126, 0, false); });
    add('sword_burn', [-34, -28, 134, 22], (g) => { reset(); S.drawSword(g, 0, 0, 126, 0, true); });
    for (let i = 0; i < 4; i++) add('pillar' + i, [-50, -230, 50, 6], (g) => { reset(); S.fire(g, 0, 0, 24, 150, i * 5); });
    for (let i = 0; i < 4; i++) add('flame' + i, [-36, -70, 36, 6], (g) => { reset(); S.fire(g, 0, 0, 16, 34, i * 5); });
    return { jobs, back: (g) => S.paintKeep(g), front: (g) => S.paintWalk(g) };
  }
  if (id === 'knight') {
    const K = S.kn, SIZE = 0.76;
    const reset = () => { K.x = 0; K.y = 0; K.dir = 1; K.alpha = 1; K.walk = 0; S.soul.st = 'home'; S.soul.x = 0; S.soul.y = 0; S.soul.vx = 0; S.soul.side = -1; S.boss.hp = S.boss.max; S.boss.phase = 1; S.elder = false; S.lit = 1; S.t = 0; S.decoys = null; };
    const box = [-170, -320, 210, 40];
    const knight = (g, set) => { reset(); set(); g.setScale(SIZE); S.drawKnight(g, false); };
    const POSES = ['idle', 'over', 'down', 'guard', 'grasp', 'kneel', 'volley', 'pose'];
    for (const bz of [false, true]) {
      const pre = bz ? 'tb_' : 't_';
      const set = () => { if (bz) { S.boss.hp = S.boss.max * 0.2; S.boss.phase = 2; } };
      for (const p of POSES) add(pre + p, box, (g) => knight(g, () => { set(); S.aim(p, 1); }));
      for (let i = 0; i < 8; i++) add(pre + 'walk' + i, box, (g) => knight(g, () => {
        set(); S.aim('idle', 1); const w = Math.sin(i / 8 * TAU), P = K.p;
        P.t1 = 0.1 + w * 0.45; P.s1 = P.t1 - 0.2 - Math.max(0, -w) * 0.45; P.t2 = 0.1 - w * 0.45; P.s2 = P.t2 - 0.2 - Math.max(0, w) * 0.45;
      }));
    }
    for (const p of ['kneel', 'idle']) add('t_' + p + '_out', box, (g) => knight(g, () => { S.aim(p, 1); S.soul.st = 'out'; }));
    add('soul', [-36, -36, 36, 36], (g) => { reset(); S.t = 25; S.drawSoul(g, 0, 0, 1, false, true); });
    add('soul_t', [-36, -36, 36, 36], (g) => { reset(); S.t = 0; S.drawSoul(g, 0, 0, 1, false, true); });
    add('soul_f', [-36, -36, 36, 36], (g) => { reset(); S.t = 25; S.drawSoul(g, 0, 0, 1, true, true); });
    add('soul_fake', [-36, -36, 36, 36], (g) => { reset(); S.t = 25; S.drawSoul(g, 0, 0, 1, false, true, true); });
    add('thorn', [-16, -58, 16, 4], (g) => { reset(); S.thorn(g, 0, 52); });
    add('root', [-16, -126, 16, 6], (g) => { reset(); S.root(g, 0, 0, 110, 0); });
    return { jobs, back: (g) => S.paintGrove(g), front: (g) => S.paintFloor(g) };
  }
  if (id === 'machine') {
    // BEIGE.EXE is drawn live on the Roblox screens (Sim/Bosses/Machine.luau): only its menu picture is captured
    add('pose', [-140, -270, 190, 40], (g) => { S.t = 0; S.boot = 1; S.mood = 'grin'; S.hang = 0; S.blue = 0; S.onlineK = 0; S.low = false; S.boss.phase = 1; S.drawMachine(g, false, false); });
    return { jobs, back: (g) => S.paintShelves(g), front: (g) => S.paintDesk(g) };
  }
  if (id === 'hopple') {
    // HOPPLE is drawn live (Sim/Bosses/Hopple + HoppleDraw); the island is captured twice - the cartoon and the LOST
    // BUILD - without the ? blocks (they bob in the lost build, so the screens draw them). The poster and the jumpscare
    // are pictures of their own (`files`).
    const ground = (g, L) => { const gg = S.groundG, lg = S.ledgeG, st = S.signT; S.groundG = g; S.ledgeG = [M.add.graphics().setVisible(false), M.add.graphics().setVisible(false)]; S.signT = null; S.lost = L; S.paintGround(); S.ledgeG.forEach((q) => q.destroy()); S.groundG = gg; S.ledgeG = lg; S.signT = st; S.lost = 0; };
    // (his menu picture: the cartoon, waving - from his PixelPen's canvas)
    const pose = () => { const E = S.e; Object.assign(E, { x: 0, y: 0, dir: 1, sq: 0, arms: 'wave', hp: [30, -104, -24, -46], eyes: 0, grin: 0, tilt: 0, hide: false, tear: 0, headDown: 0 }); S.lost = 0; S.gore = 0; S.blinkT = 0; S.drawHopple(); return S.pen.tex.getSourceImage().toDataURL('image/png'); };
    return { jobs, canvases: [['pose', pose, -90, -226]], front: (g) => ground(g, 0), lostFront: (g) => ground(g, 1),
      files: [['missing0', 'public/assets/stages/hopple/missing.png', [0, 0, 200, 272]], ['missing1', 'public/assets/stages/hopple/missing.png', [200, 0, 200, 272]], ['scare', 'public/assets/stages/hopple/scare.png', null]] };
  }
  if (id === 'stareater') {
    // VESPERION is drawn live (Sim/Bosses/Vesperion + VesperionDraw): the observatory behind him, its floor and the
    // cavern inside him are captured; the sky's live layer (twinkling stars) is cleared first (preSky)
    add('pose', [-330, -470, 330, 30], (g) => { S.t = 0; S.ecl = 0; Object.assign(S.v, { vis: 1, scale: 1, slump: 0, eye: 1, corona: 1, shell: 1, mouth: 0, shake: 0 }); S.restHands(false); S.hands.forEach((h) => { h.x = h.tx; h.y = h.ty; h.a = h.ta; h.fist = h.tf; }); const j = S.joints(); S.drawBody(g, j, false); g.save(); g.translateCanvas(j.head.x, j.head.y); S.drawHead(g, false); g.restore(); S.hands.forEach((h) => S.drawHand(g, h, j, false)); });
    return { jobs, preSky: () => S.skyG.clear(), back: (g) => S.paintBack(g), front: (g) => S.paintFloor(g), lostFront: (g) => S.paintInner(g) };
  }
  if (id === 'wiperware') {
    // WIPERWARE is drawn live (Sim/Bosses/Wiperware + WiperwareDraw) from files of the web game (wiperFiles in Node);
    // the sky is the void without its live voxels; the board and RAM sticks are drawn live (they crumble / go)
    return { jobs, preSky: () => { S.drawVoid = () => {}; S.voidG.clear(); for (const o of [S.boardIm, ...(S.ramIm || [])]) o?.setVisible(false); } };
  }
  if (id === 'kagari') {
    // KAGARI is drawn live (Sim/Bosses/Kagari + KagariDraw): the roof's back and front are captured, the sky without
    // its live searchlights (preSky); his menu picture is the hunter in the fox mask, in his stance
    add('pose', [-150, -200, 150, 40], (g) => {
      Object.assign(S.k, { x: 0, y: 0, dir: 1, alpha: 1, size: 1, form: 'man', mask: 'fox', hidden: false, sink: 0 });
      S.aim('stance', 1); S.speedLines = 0; S.belt = 1; S.held = null; S.charge = 0; S.t = 0; S.drawHunter(g, false, 0);
    });
    return { jobs, preSky: () => { S.drawSearchlights = () => {}; S.drawCityNeon = () => {}; S.lightG.clear(); if (S.cityNeon) S.cityNeon.clear(); }, back: (g) => S.paintRoofBack(g), front: (g) => S.paintRoofFront(g) };
  }
  return { jobs: [] };
}

/** Starts the game, then for each boss: a boss fight, its arena pictures and its parts. */
/** WIPERWARE's frame data (src/stage/wiperwareFrames.js), for the Roblox sim and drawing. */
function wiperFrames() {
  const src = fs.readFileSync(path.join(ROOT, 'src/stage/wiperwareFrames.js'), 'utf8');
  return JSON.parse(src.slice(src.indexOf('{'), src.lastIndexOf('}') + 1));
}
/**
 * WIPERWARE's pictures are files of the web game (PS1 renders - tools/sprites/wiperware_boss.py): every body frame
 * (trimmed, anchored at his hips), his faces, hands, orb, heart, the board and RAM sticks, the voids he changes, the
 * lost files and the dragons. [name, file, [x, y, w, h], anchor x, anchor y] (anchor in the rect; none = its centre).
 */
function wiperFiles() {
  const WF = wiperFrames(), D = 'public/assets/stages/wiperware/', out = [];
  for (const set of ['ribs', 'open', 'wipe', 'decay', 'topple']) {
    const B = WF['body_' + set], [cw, ch] = B.cell, cols = B.cols || Math.floor(3960 / cw);
    for (let i = 0; i < B.frames.length; i++) out.push([`b_${set}_${i}`, D + `body_${set}.png`, [(i % cols) * cw, Math.floor(i / cols) * ch, cw, ch], B.origin[0] - B.off[0], B.origin[1] - B.off[1]]);
  }
  WF.faces.forEach((_, i) => out.push([`face_${i}`, D + 'faces.png', [i * 64, 0, 64, 64]]));
  for (const k of ['open', 'fist', 'claw']) out.push([`hand_${k}`, D + `hand_${k}.png`, [0, 0, 84, 84], 42, 84 * 0.9]);
  for (let i = 0; i < WF.orb.n; i++) out.push([`orb_${i}`, D + 'orb.png', [i * 52, 0, 52, 52]]);
  out.push(['heart', D + 'heart.png', null]);
  out.push(['board', D + 'board.png', [0, 0, WF.stage.board.w, WF.stage.board.h], WF.stage.board.ax, WF.stage.board.ay]);
  out.push(['ram', D + 'ram.png', [0, 0, WF.stage.ram.w, WF.stage.ram.h], WF.stage.ram.ax, WF.stage.ram.ay]);
  for (const k of ['bg_format', 'bg_wipe', 'bg_decay']) out.push([k, D + k + '.png', null]);
  for (let i = 0; i < 16; i++) out.push([`spirit_${i}`, D + 'spirits.png', [(i % 4) * 48, Math.floor(i / 4) * 48, 48, 48]]);
  for (let i = 0; i < 4; i++) out.push([`dragon_${i}`, D + 'dragon.png', [i * 48, 0, 48, 32]]);
  out.push(['eye', D + 'eye.png', null]);
  return out;
}

async function main() {
  // (WIPERWARE's frame data for the sim: no Chrome needed)
  fs.writeFileSync(path.join(ROOT, 'roblox/src/shared/Generated/WiperFrames.luau'), '-- GENERATED by tools/roblox/capture_boss.mjs from src/stage/wiperwareFrames.js - do not edit by hand.\n-- WIPERWARE\'s renders: per body sheet its cell, anims and per frame (render px from his hips) his screen corners,\n-- wrists (wl / wr), a point along each forearm (dl / dr), heart, head, chest.\nreturn ' + toLuau(wiperFrames()) + '\n');
  const server = await createServer({ root: ROOT, server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio', '--no-sandbox'] });
  const genFile = path.join(ROOT, 'roblox/src/shared/Generated/BossArt.luau');
  let art = {};
  if (fs.existsSync(genFile)) { const m = fs.readFileSync(genFile, 'utf8').match(/^-- JSON (.*)$/m); if (m) art = JSON.parse(m[1]); }
  fs.mkdirSync(OUT, { recursive: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    await page.goto(url + '?sw=0');
    await page.waitForFunction(() => window.game?.scene?.isActive('Title'), null, { timeout: 120000 });
    await page.addScriptTag({ content: 'window.__jobsInPage = ' + jobsInPage.toString() });
    for (const id of ONLY) {
      const stage = ROBLOX_BOSSES[id];
      for (let k = 0; k < 5; k++) {
        await page.evaluate(([bid, st]) => {
          const setup = { mode: 'stock', stocks: 3, hp: 150, minutes: 3, items: false, hazards: true, stage: st, track: 'auto', picks: ['soul-summoner'], skins: [0], cpuCount: 0, difficulty: 1, cpuLevels: [], extraPads: [], from: 'BossFights' };
          window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key));
          window.__bid = bid; window.game.scene.start('Match', { boss: { id: bid, tier: 0, setup } });
        }, [id, stage]);
        try { await page.waitForFunction((st) => window.game.scene.isActive('Match') && window.game.scene.getScene('Match').stage?.boss && window.game.scene.getScene('Match').stageId === st, stage, { timeout: 30000 }); break; } catch { /* again */ }
      }
      await page.waitForTimeout(1500);
      // stop the fight, and set up the painter: a Graphics drawn into a RenderTexture over a box, read back as a PNG
      const layout = await page.evaluate(() => {
        const M = window.game.scene.getScene('Match'), S = M.stage;
        if (S.intro) S.skipIntro(M);
        M.update = () => {}; M.sys.sceneUpdate = () => {};
        const r = (v) => Math.round(v * 10) / 10;
        window.__paint = (draw, box) => new Promise((res) => {
          const [x0, y0, x1, y1] = box, w = Math.ceil(x1 - x0), h = Math.ceil(y1 - y0);
          const g = M.add.graphics().setVisible(false); draw(g);
          const rt = M.add.renderTexture(0, 0, w, h).setVisible(false);
          rt.draw(g, -x0 + g.x, -y0 + g.y); if (rt.render) rt.render();
          rt.snapshot((img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); g.destroy(); rt.destroy(); res(c.toDataURL('image/png')); });
        });
        window.__sky = () => new Promise((res) => {
          for (const f of M.fighters) for (const o of [f.sprite, f.tag, f.fx, f.fxBack, ...(f.ghosts || [])]) o?.setVisible?.(false);
          const J0 = window.__jobsInPage(window.__bid); if (J0.preSky) J0.preSky();
          M.uiCam.setVisible(false); M.worldCam.setVisible(false); M.bgCam.setVisible(true); M.bgCam.scrollX = 0; M.bgCam.scrollY = -20;
          let n = 0; const tick = () => { if (++n < 4) return requestAnimationFrame(tick); window.game.renderer.snapshot((img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0); res(c.toDataURL('image/png')); }); };
          requestAnimationFrame(tick);
        });
        return { name: (S.boss.cfg.boss.arena || '').toUpperCase(), platforms: S.platforms.map((p) => ({ x1: r(p.x1), x2: r(p.x2), y: r(p.y), solid: !!p.solid, ...(p.solid ? { bottom: r(p.bottom ?? 60) } : {}) })), spawns: (S.spawns || []).map((q) => ({ x: r(q.x), y: r(q.y) })) };
      });
      const tag = 'boss_' + id;
      const shot = async (fnSrc, box) => Buffer.from((await page.evaluate(async ([src, b, bid]) => {
        const J = window.__jobsInPage(bid); const fn = src.startsWith('job:') ? J.jobs.find((q) => q.name === src.slice(4)).draw : J[src];
        return window.__paint(fn, b);
      }, [fnSrc, box, id])).split(',')[1], 'base64');
      /** A clear-background picture trimmed to what's drawn: { buf, w, h, dx, dy } (dx, dy = the trim from the box's corner). */
      const trimmed = async (png) => {
        const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        let x1 = info.width, y1 = info.height, x2 = -1, y2 = -1;
        for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 8) { if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
        if (x2 < 0) return null;
        const w = x2 - x1 + 1, h = y2 - y1 + 1;
        return { buf: await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).extract({ left: x1, top: y1, width: w, height: h }).png().toBuffer(), w, h, dx: x1, dy: y1 };
      };
      // the arena: sky, back, front (back + front are big: tiles <= 1024 wide)
      const entry = { name: layout.name, platforms: layout.platforms, spawns: layout.spawns };
      const sky = Buffer.from((await page.evaluate(() => window.__sky())).split(',')[1], 'base64');
      await sharp(sky).resize(640, 360, { kernel: 'nearest' }).png().toFile(path.join(OUT, `${tag}_sky.png`));
      entry.sky = `${tag}_sky`;
      const AB = [-820, -470, 820, 240];
      const layersHere = await page.evaluate((bid) => Object.keys(window.__jobsInPage(bid)).filter((k) => ['back', 'front', 'lostFront'].includes(k)), id);
      for (const layer of ['back', 'front', 'lostFront']) {
        if (!layersHere.includes(layer)) { if (layer !== 'lostFront') entry[layer] = []; continue; }
        let img = await trimmed(await shot(layer, AB));
        if (!img) { entry[layer] = []; continue; }
        const extra = layer === 'back' && id === 'colossus' ? await trimmed(await shot('gears', AB)) : null;
        if (extra) {
          const W = AB[2] - AB[0], H = AB[3] - AB[1];
          const full = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: img.buf, left: img.dx, top: img.dy }, { input: extra.buf, left: extra.dx, top: extra.dy }]).png().toBuffer();
          img = await trimmed(full);
        }
        entry[layer] = [];
        for (let tx = 0, n = 1; tx < img.w; tx += 1024, n++) {
          const tw = Math.min(1024, img.w - tx), name = `${tag}_${layer}${n}`;
          await sharp(img.buf).extract({ left: tx, top: 0, width: tw, height: Math.min(1024, img.h) }).png().toFile(path.join(OUT, name + '.png'));
          entry[layer].push({ img: name, x: AB[0] + img.dx + tx, y: AB[1] + img.dy, w: tw, h: Math.min(1024, img.h) });
        }
      }
      // the boss's pictures, packed onto pages (shelves, tallest first)
      const names = await page.evaluate((bid) => window.__jobsInPage(bid).jobs.map((j) => ({ name: j.name, box: j.box, anchor: j.anchor })), id);
      const pics = [];
      for (const j of names) {
        const t = await trimmed(await shot('job:' + j.name, j.box));
        if (!t) { console.warn(`${id}: ${j.name} came out empty`); continue; }
        pics.push({ ...t, name: j.name, ox: j.box[0] + t.dx - j.anchor[0], oy: j.box[1] + t.dy - j.anchor[1] });
      }
      // pictures that are files of the web game (a poster, a jumpscare): [name, path, [x, y, w, h] or null = all of it]
      const files = [...await page.evaluate((bid) => window.__jobsInPage(bid).files || [], id), ...(id === 'wiperware' ? wiperFiles() : [])];
      for (const [name, file, rect, ax, ay] of files) {
        let im = sharp(path.join(ROOT, file)).ensureAlpha();
        if (rect) im = im.extract({ left: rect[0], top: rect[1], width: rect[2], height: rect[3] });
        const buf = await im.png().toBuffer(), meta = await sharp(buf).metadata();
        if (ax === undefined) { pics.push({ buf, w: meta.width, h: meta.height, name, ox: -meta.width / 2, oy: -meta.height / 2 }); continue; }
        const t = await trimmed(buf);   // (anchored: trimmed, ox / oy from the anchor)
        if (t) pics.push({ ...t, name, ox: t.dx - ax, oy: t.dy - ay });
      }
      // pictures a job paints on a canvas of its own (HOPPLE's PixelPen): [name, make, anchor ox, oy]
      const canv = await page.evaluate((bid) => (window.__jobsInPage(bid).canvases || []).map(([n, make, ox, oy]) => [n, make(), ox, oy]), id);
      for (const [name, url, ox, oy] of canv) {
        const t = await trimmed(Buffer.from(url.split(',')[1], 'base64'));
        if (t) pics.push({ ...t, name, ox: ox + t.dx, oy: oy + t.dy });
      }
      pics.sort((a, b) => b.h - a.h);
      const pages = []; let pg = null;
      for (const p of pics) {
        if (!pg || pg.x + p.w > PAGE) { if (pg && pg.y + pg.row + p.h <= PAGE) { pg.y += pg.row; pg.x = 0; pg.row = 0; } else { pg = { x: 0, y: 0, row: 0, items: [] }; pages.push(pg); } }
        p.page = pages.length; p.px = pg.x; p.py = pg.y; pg.items.push(p); pg.x += p.w + 1; pg.row = Math.max(pg.row, p.h + 1);
      }
      entry.parts = {};
      for (let i = 0; i < pages.length; i++) {
        const P = pages[i], W = Math.max(...P.items.map((q) => q.px + q.w)), H = Math.max(...P.items.map((q) => q.py + q.h)), name = `${tag}_p${i + 1}`;
        await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(P.items.map((q) => ({ input: q.buf, left: q.px, top: q.py }))).png().toFile(path.join(OUT, name + '.png'));
        for (const q of P.items) entry.parts[q.name] = { img: name, x: q.px, y: q.py, w: q.w, h: q.h, ox: q.ox, oy: q.oy };
      }
      art[id] = entry;
      console.log(`${id}: arena ${entry.back.length}+${entry.front.length} tiles, ${pics.length} pictures on ${pages.length} pages`);
    }
  } finally {
    await browser.close(); await server.close();
  }
  fs.writeFileSync(genFile, '-- GENERATED by tools/roblox/capture_boss.mjs - do not edit by hand.\n-- Each boss: its arena (sky, the tiles behind it and in front of it, platforms, spawns) and its pictures (page, place on\n-- the page, and ox / oy = where the picture\'s top-left sits from its anchor: the boss\'s feet, a fist\'s centre...).\n-- JSON ' + JSON.stringify(art) + '\nreturn ' + toLuau(art) + '\n');
}

main().catch((e) => { console.error(e); process.exit(1); });
