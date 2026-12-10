// STORY MODE: the opening plays on the first visit, the map builds, every one of the 50 spirit battles, the 11
// rescues and the wardens start a match without errors (with their rules on the fighters), a won battle frees its
// spirit and comes back to the map, a lost one doesn't, and the menu's centre tile opens it.
// Run: node tools/tests/story.mjs   (SHOTS=dir also saves screenshots there)
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' }); await server.listen(); const url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ executablePath: process.env.SIM_CHROME || '/usr/bin/chromium', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage', '--mute-audio', '--no-sandbox'] });
const SHOTS = process.env.SHOTS; if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let fail = 0;
try {
  var errors = []; const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => errors.push(String(e.stack || e)));
  await page.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()));
  await page.addInitScript(() => { if (!localStorage.getItem('rebirth.soulCollection')) localStorage.setItem('rebirth.soulCollection', JSON.stringify(['bendy', 'cloud', 'healing-orb', 'mythic-grimoire', 'gearling', 'neon-kitsune'])); });   // (a few SOUL BOARD souls, for the SPIRITS page)
  await page.goto(url + '?sw=0'); await page.waitForFunction(() => window.game?.scene?.isActive('Title'), null, { timeout: 120000 });
  await page.evaluate(() => localStorage.removeItem('rebirth.story'));
  const shot = async (name) => { if (SHOTS) await page.screenshot({ path: SHOTS + '/' + name + '.png' }); };
  const wait = (ms) => page.waitForTimeout(ms);
  const active = (k) => { console.log('waiting for', k); return page.waitForFunction((k) => window.game.scene.isActive(k), k, { timeout: 60000 }); };
  // the menu's STORY tile, in the centre
  await page.evaluate(() => { window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Menu'); }); await active('Menu'); await wait(600);
  const sel = await page.evaluate(() => { const m = window.game.scene.getScene('Menu'); return m.tiles[m.sel].s.id; });
  if (sel !== 'story') { console.log('FAIL menu does not start on STORY:', sel); fail++; }
  await shot('menu');
  await page.evaluate(() => window.game.scene.getScene('Menu').choose()); await wait(1300); await shot('menu-story-intro');
  if (!(await page.evaluate(() => !!window.game.scene.getScene('Menu').intro))) { console.log('FAIL choosing STORY plays no opening'); fail++; }
  await active('StoryCut');
  await wait(2500); await shot('cut-opening-1');
  for (let i = 0; i < 9; i++) await page.evaluate(() => window.game.scene.getScene('StoryCut').next());
  await wait(1200); await shot('cut-opening-2');
  await page.evaluate(() => window.game.scene.getScene('StoryCut').finish()); await active('Story'); await wait(1200);
  await shot('map-start');
  // every node's match
  const res = await page.evaluate(async () => {
    const S = await import('/src/data/story.js'); const { settings } = await import('/src/settings.js'); const { MatchScene } = await import('/src/scenes/MatchScene.js');
    const out = [], upd = MatchScene.prototype.update;
    const created = (key, action) => new Promise((resolve, reject) => { const sc = window.game.scene.getScene(key), on = () => { clearTimeout(tm); resolve(sc); }, tm = setTimeout(() => { sc.events.off('create', on); reject(Error('no create ' + key)); }, 20000); sc.events.once('create', on); action(); });
    MatchScene.prototype.update = function () {};
    for (const n of S.NODES) {
      if (n.kind === 'start' || n.kind === 'chest' || n.kind === 'portal' || n.kind === 'final' || n.ref === 'hanz') continue;
      const M = S.nodeMatch(n, { fighter: 'lumen', skin: 0 }, settings);
      try {
        for (const s of window.game.scene.getScenes(true)) window.game.scene.stop(s.scene.key);
        const m = await created('Match', () => window.game.scene.start('Match', M));
        for (let i = 0; i < 5; i++) { m.tick ? m.tick() : 0; }
        if (n.kind === 'spirit') {
          const sp = S.spiritById(n.ref), foes = m.fighters.slice(1).filter((f) => !f.storyAlly);
          if (foes.length !== sp.foes.length) out.push(n.id + ': ' + foes.length + ' foes, wanted ' + sp.foes.length);
          if (m.stageId !== sp.stage) out.push(n.id + ': stage ' + m.stageId);
          if (sp.rules.giant && !(foes[0].sizeK > 1)) out.push(n.id + ': not giant');
          if (foes.some((f) => f.team !== 1) || m.fighters[0].team !== 0) out.push(n.id + ': teams');
        }
        if (n.kind === 'fighter' && m.stageId !== 'the-take') out.push(n.id + ': a rescue not in THE TAKE (' + m.stageId + ')');
        if (n.kind === 'boss' && !m.bossFight) out.push(n.id + ': not a boss fight');
      } catch (e) { out.push(n.id + ': ' + (e.stack || e)); }
    }
    MatchScene.prototype.update = upd;
    return out;
  });
  for (const r of res) { console.log('FAIL', r); fail++; }
  // a giant metal battle, running for a moment, for the picture
  await page.evaluate(async () => {
    const S = await import('/src/data/story.js'); const { settings } = await import('/src/settings.js');
    for (const s of window.game.scene.getScenes(true)) window.game.scene.stop(s.scene.key);
    window.game.scene.start('Match', S.nodeMatch(S.nodeById('gentleman-below'), { fighter: 'lumen', skin: 0 }, settings));
  });
  await active('Match'); await wait(5000); await shot('battle-giant');
  const big = await page.evaluate(() => { const m = window.game.scene.getScene('Match'), f = m.fighters.find((q) => q.sizeK > 1); if (!f) return { none: m.fighters.map((q) => q.def.id) }; f.render(m.frame || 0); return { k: f.sizeK, sx: f.sprite.scaleX, sy: f.sprite.scaleY }; });
  if (!(big.k > 1 && Math.abs(big.sy) > 1.2)) { console.log('FAIL the giant is not drawn big', JSON.stringify(big)); fail++; }
  await page.evaluate(async () => {
    const S = await import('/src/data/story.js'); const { settings } = await import('/src/settings.js');
    for (const s of window.game.scene.getScenes(true)) window.game.scene.stop(s.scene.key);
    window.game.scene.start('Match', S.nodeMatch(S.nodeById('s-thirteenth-hour'), { fighter: 'lumen', skin: 0 }, settings));
  });
  await active('Match'); await wait(4500); await shot('battle-secret');
  // a rescue in THE TAKE, its hazards forced to run (THE GRASP, then THE PULL)
  await page.evaluate(async () => {
    const S = await import('/src/data/story.js'); const { settings } = await import('/src/settings.js');
    for (const s of window.game.scene.getScenes(true)) window.game.scene.stop(s.scene.key);
    window.game.scene.start('Match', S.nodeMatch(S.nodeById('f-kami'), { fighter: 'lumen', skin: 0 }, settings));
  });
  await active('Match'); await wait(4000);
  const take = await page.evaluate(async () => {
    const m = window.game.scene.getScene('Match'), st = m.stage, seen = [];
    for (const kind of ['grasp', 'pull']) { st.cycle.hz = null; st.cycle.next = 1; st.cycle.kinds = [kind]; st.cycle.last = null; for (let i = 0; i < 160; i++) { st.step(m); if (st.cycle.hz) seen.push(st.cycle.hz.kind); } }
    return { id: m.stageId, seen: [...new Set(seen)] };
  });
  await wait(300); await shot('battle-take');
  if (take.id !== 'the-take' || take.seen.length !== 2) { console.log('FAIL THE TAKE', JSON.stringify(take)); fail++; }
  // win the first battle -> back to the map, spirit freed, the first-echo cutscene first
  const after = await page.evaluate(async () => {
    const S = await import('/src/data/story.js'); const { settings } = await import('/src/settings.js');
    for (const s of window.game.scene.getScenes(true)) window.game.scene.stop(s.scene.key);
    window.game.scene.start('Match', S.nodeMatch(S.nodeById('sanctum-bell'), { fighter: 'lumen', skin: 0 }, settings));
    await new Promise((r) => setTimeout(r, 3000));
    const m = window.game.scene.getScene('Match');
    const lose = m.storyRules.result();
    m.fighters[1].eliminated = true; m.fighters[1].stocks = 0; m.storyRules.afterKO();
    const won = m.storyRules.result();
    m.toResults();
    await new Promise((r) => setTimeout(r, 800));
    return { lose, won, cut: window.game.scene.isActive('StoryCut'), owned: !!S.storySave().spirits['sanctum-bell'], state: S.nodeState('pew-mouse') };
  });
  if (after.lose || !after.won || !after.cut || !after.owned || after.state !== 'open') { console.log('FAIL win flow', JSON.stringify(after)); fail++; }
  await wait(2000); await shot('cut-first-echo');
  await page.evaluate(() => window.game.scene.getScene('StoryCut').finish()); await active('Story'); await wait(1500); await shot('map-banner');
  await wait(3500); await shot('map-after');
  await page.evaluate(() => window.game.scene.getScene('Story').go('spirits')); await wait(800); await shot('spirits');
  await page.evaluate(() => { const s = window.game.scene.getScene('Story'); s.switchTab(1); s.sp = 0; s.say(s.chooseSpirit()); s.sp = 2; s.say(s.chooseSpirit()); s.refresh(); }); await wait(900); await shot('spirits-souls');
  const team = await page.evaluate(async () => { const T = await import('/src/souls/team.js'); return T.getSoulTeam(); });
  if (!team.main) { console.log('FAIL choosing a SOUL BOARD main soul on the SPIRITS page', JSON.stringify(team)); fail++; }
  await page.evaluate(() => { const s = window.game.scene.getScene('Story'); s.switchTab(1); s.go('map'); s.toggleZoom(); }); await wait(1500); await shot('map-zoom');
  await page.evaluate(() => window.game.scene.getScene('Story').toggleZoom()); await wait(600);
  // BATTLE PREP: FIGHT on an open spirit opens it; pick a MAIN spirit, then PRIMARY spirits, then F starts the match
  const prep = await page.evaluate(async () => {
    const S = await import('/src/data/story.js'), s = window.game.scene.getScene('Story');
    const n = S.NODES.find((q) => q.kind === 'spirit' && !['locked', 'hidden'].includes(S.nodeState(q.id)));
    if (!n) return { err: 'no open spirit node' };
    const sv0 = S.storySave(); S.SPIRITS.slice(0, 4).forEach((q) => { sv0.spirits[q.id] = true; });
    s.sel = n.id; s.walk = null; s.route = []; s.fight();
    if (s.step !== 'prep') return { err: 'FIGHT did not open BATTLE PREP (step ' + s.step + ')' };
    const own = s.prepList().filter(Boolean); if (own.length < 3) return { err: 'need 3 freed spirits, have ' + own.length };
    s.prepI = 1; s.prepPick(); if (s.prepStep !== 1) return { err: 'choosing a main spirit did not move on to the primaries' };
    s.prepI = 2; s.prepPick(); s.prepI = 3; s.prepPick(); s.refresh();
    const sv = S.storySave(); return { main: sv.support, prim: sv.primaries, perks: S.battlePerks().length, want: own[0].id };
  });
  await wait(900); await shot('prep');
  if (prep.err || prep.main !== prep.want || (prep.prim || []).length < 1 || prep.perks < 2) { console.log('FAIL battle prep', JSON.stringify(prep)); fail++; }
  await page.evaluate(() => window.game.scene.getScene('Story').launch()); await wait(400);
  const went = await page.evaluate(() => window.game.scene.isActive('Match') || window.game.scene.isActive('StoryCut'));
  if (!went) { console.log('FAIL BATTLE PREP F did not start the battle'); fail++; }
  await page.evaluate(() => { window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story'); }); await active('Story'); await wait(1200);
  // a rescue's cutscene and a region's, for the pictures
  await page.evaluate(() => { window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('StoryCut', { cuts: ['join:vitrail'] }); }); await active('StoryCut'); await wait(2600); await shot('cut-join');
  await page.evaluate(() => { window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('StoryCut', { cuts: ['finale'] }); }); await active('StoryCut'); await wait(2600); await shot('cut-finale');
  await page.evaluate(() => { window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('StoryCut', { cuts: ['warden:kagari'] }); }); await active('StoryCut'); await wait(2600); await shot('cut-warden');
  // the whole map, every node open (for the picture), then reset
  await page.evaluate(async () => { const S = await import('/src/data/story.js'); const s = S.storySave(); for (const n of S.NODES) if (!['final'].includes(n.id) && n.kind !== 'boss' && !n.secret) s.cleared[n.id] = true; for (const sp of S.SPIRITS.slice(0, 30)) s.spirits[sp.id] = true; s.support = 'paper-tiger'; delete s.cleared['c-archive']; for (const f of Object.keys(S.RESCUES)) s.freed[f] = true; s.at = 'f-kami'; for (const k of ['r_gravemoon', 'r_neon', 'r_archive', 'r_wilds', 'r_machines', 'r_edge']) s.seen[k] = true; S.storeStory(); window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story', {}); });
  const sec = await page.evaluate(async () => {
    const S = await import('/src/data/story.js'); const s = S.storySave(), out = {};
    delete s.cleared['pew-mouse']; delete s.cleared['c-moon'];
    out.hidden = S.nodeState('s-whole-star');                                           // one Sanctum spirit still held: hidden
    for (const n of S.NODES) if (n.region === 'sanctum' && !n.secret && (n.kind === 'spirit' || n.kind === 'fighter')) s.cleared[n.id] = true;
    out.found = S.nodeState('s-whole-star'); out.moon = S.nodeState('s-other-moon');
    return out;
  });
  if (sec.hidden !== 'hidden' || sec.found !== 'open' || sec.moon !== 'hidden') { console.log('FAIL the secret spirits do not hide / show', JSON.stringify(sec)); fail++; }
  await page.evaluate(async () => { const S = await import('/src/data/story.js'); S.storySave().seen.secret = true; S.storySave().at = 'broken-pane'; S.storeStory(); window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story', {}); });
  await active('Story'); await wait(1500);
  await page.evaluate(() => { const s = window.game.scene.getScene('Story'); s.route = s.routeTo('s-whole-star'); });
  await wait(3000); await shot('map-secret');
  await page.evaluate(async () => { const S = await import('/src/data/story.js'); const s = S.storySave(); s.at = 'f-kami'; S.storeStory(); window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story', {}); });
  await active('Story'); await wait(2500); await shot('map-late');
  const walked = await page.evaluate(async () => { const s = window.game.scene.getScene('Story'); s.route = s.routeTo('c-archive'); const len = s.route.length; for (let i = 0; i < 40 && (s.route.length || s.walk); i++) await new Promise((r) => setTimeout(r, 500)); await new Promise((r) => setTimeout(r, 300)); const S = await import('/src/data/story.js'); return { len, at: s.sel, opened: S.nodeState('c-archive') }; });
  if (!walked.len || walked.at !== 'c-archive' || walked.opened !== 'cleared') { console.log('FAIL walking a route to a cache', JSON.stringify(walked)); fail++; }
  await shot('map-cache');
  // the wardens' lands: each changes the atmosphere (wash, weather, music) - and walking out of one changes it back
  for (const [at, name] of [['np-chain', 'parade'], ['bc-statue', 'canvas'], ['bf-engine', 'foundry']]) {
    await page.evaluate(async (at) => { const S = await import('/src/data/story.js'); const s = S.storySave(); for (const k of ['r_parade', 'r_canvas', 'r_foundry']) s.seen[k] = true; s.at = at; S.storeStory(); window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story', {}); }, at);
    await active('Story'); await wait(2500); await shot('map-' + name);
    const mood = await page.evaluate(() => { const s = window.game.scene.getScene('Story'); return { k: s.moodK, key: s.moodKey, bits: s.moodBits.length }; });
    if (!(mood.k > 0.5) || mood.key !== name || !mood.bits) { console.log('FAIL the', name, 'atmosphere', JSON.stringify(mood)); fail++; }
  }
  const left = await page.evaluate(async () => { const s = window.game.scene.getScene('Story'); s.route = s.routeTo('b-beige'); await new Promise((r) => setTimeout(r, 6000)); return { at: s.sel, k: s.moodK, title: !!s.moodTitle }; });
  if (left.at !== 'b-beige' || left.k > 0.25) { console.log('FAIL leaving a land clears its atmosphere', JSON.stringify(left)); fail++; }
  const into = await page.evaluate(async () => { const s = window.game.scene.getScene('Story'); s.route = s.routeTo('bf-cog'); await new Promise((r) => setTimeout(r, 1200)); return { at: s.sel, title: s.moodTitle && s.moodTitle.name }; });
  await wait(300); await shot('map-enter-foundry');
  if (into.at !== 'bf-cog' || into.title !== 'THE BRASS FOUNDRY') { console.log('FAIL walking into a land shows its name', JSON.stringify(into)); fail++; }
  // the BONUS portal by the start drops you into NO MAN'S LAND, which glitches and cracks
  await page.evaluate(async () => { const S = await import('/src/data/story.js'); const s = S.storySave(); s.seen.r_nomans = true; delete s.cleared['p-nomans']; delete s.cleared['nm-gate']; s.at = 'start'; S.storeStory(); window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story', {}); });
  await active('Story'); await wait(1500);
  const warped = await page.evaluate(async () => { const s = window.game.scene.getScene('Story'); s.route = s.routeTo('p-nomans'); for (let i = 0; i < 30 && (s.route.length || s.walk || s.sel !== 'nm-gate'); i++) await new Promise((r) => setTimeout(r, 300)); await new Promise((r) => setTimeout(r, 2500)); s.crackIn = 1; await new Promise((r) => setTimeout(r, 300)); return { at: s.sel, key: s.moodKey, crack: !!s.crack }; });
  await shot('map-nomans');
  if (warped.at !== 'nm-gate' || warped.key !== 'nomans' || !warped.crack) { console.log('FAIL the portal to NO MAN\'S LAND', JSON.stringify(warped)); fail++; }
  // the other BONUS portal drops you into VIDEO GAME LAND (sunny, coins and pixel stars, KING POLYGON at the end)
  await page.evaluate(async () => { const S = await import('/src/data/story.js'); const s = S.storySave(); s.seen.r_gameland = true; delete s.cleared['p-gameland']; delete s.cleared['vg-gate']; s.at = 'start'; S.storeStory(); window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story', {}); });
  await active('Story'); await wait(1500);
  const gamed = await page.evaluate(async () => { const s = window.game.scene.getScene('Story'); s.route = s.routeTo('p-gameland'); for (let i = 0; i < 30 && (s.route.length || s.walk || s.sel !== 'vg-gate'); i++) await new Promise((r) => setTimeout(r, 300)); await new Promise((r) => setTimeout(r, 2500)); return { at: s.sel, key: s.moodKey, bits: s.moodBits.length }; });
  await shot('map-gameland');
  if (gamed.at !== 'vg-gate' || gamed.key !== 'gameland' || !gamed.bits) { console.log('FAIL the portal to VIDEO GAME LAND', JSON.stringify(gamed)); fail++; }
  // the door under THE LAST EXIT SIGN opens into THE SOFT HOURS (its own pastel look: the sky's eye)
  await page.evaluate(async () => { const S = await import('/src/data/story.js'); const s = S.storySave(); s.seen.r_softhours = true; s.cleared['nm-exit'] = true; s.spirits['nm-exit'] = true; delete s.cleared['p-soft']; delete s.cleared['sh-gate']; s.at = 'nm-exit'; S.storeStory(); window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('Story', {}); });
  await active('Story'); await wait(1500);
  const soft = await page.evaluate(async () => { const s = window.game.scene.getScene('Story'); s.route = s.routeTo('p-soft'); for (let i = 0; i < 30 && (s.route.length || s.walk || s.sel !== 'sh-gate'); i++) await new Promise((r) => setTimeout(r, 300)); await new Promise((r) => setTimeout(r, 2500)); s.eyeIn = 1; await new Promise((r) => setTimeout(r, 1500)); return { at: s.sel, key: s.moodKey, eye: !!s.skyEye }; });
  await shot('map-softhours');
  if (soft.at !== 'sh-gate' || soft.key !== 'softhours' || !soft.eye) { console.log('FAIL the door into THE SOFT HOURS', JSON.stringify(soft)); fail++; }
  for (const c of ['r_parade', 'r_canvas', 'r_foundry', 'r_nomans', 'r_gameland', 'r_softhours']) {
    await page.evaluate((c) => { window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('StoryCut', { cuts: [c] }); }, c); await active('StoryCut'); await wait(2600); await shot('cut-' + c.slice(2));
  }
  await page.evaluate(() => { window.game.scene.getScenes(true).forEach((q) => window.game.scene.stop(q.scene.key)); window.game.scene.start('StoryCut', { cuts: ['ending'] }); }); await active('StoryCut'); await wait(800);
  await page.evaluate(() => window.game.scene.getScene('StoryCut').next()); await page.evaluate(() => window.game.scene.getScene('StoryCut').next()); await page.evaluate(() => window.game.scene.getScene('StoryCut').next()); await wait(1500); await shot('cut-ending');
  await page.evaluate(() => localStorage.removeItem('rebirth.story'));
  for (const e of errors) { console.log('PAGE ERROR', e.slice(0, 600)); fail++; }
} catch (e) { console.log('FAIL', e.message); for (const x of errors) console.log('PAGE ERROR', x.slice(0, 800)); fail++; } finally { await browser.close(); await server.close(); }
console.log(fail ? 'story: ' + fail + ' failure(s)' : 'story - ok');
process.exit(fail ? 1 : 0);
