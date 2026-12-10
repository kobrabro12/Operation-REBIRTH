// STORY MODE's BATTLE PREP (StoryPrep's methods are copied onto StoryScene at the bottom of StoryScene.js; a name clash
// throws): every fight on the map (a spirit, a rescue, a warden) opens this screen before it starts. Left, the foe:
// its picture, name, power against yours, its rules and the stage. Right, your team in two steps:
//   1  MAIN SPIRIT     - one freed spirit (or none): its power and its perk at full strength (the old SUPPORT)
//   2  PRIMARY SPIRITS - up to PRIMARY.slots more: part of their power and their perks a tier lower (story.js)
// Q / E and R still pick who you fight as and their costume, F / START (or the FIGHT! button) starts the battle,
// K goes back a step (from step 1, back to the map). The picks are saved (`support` / `primaries`).
import { VIEW_W, FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { slant, hex } from '../ui/arcade.js';
import { makeButton } from '../ui/button.js';
import { PERK_TEXT } from './storyRules.js';
import { SPIRITS, TIERS, RESCUES, ART, PRIMARY, nodeById, spiritById, storySave, supportSpirit, setSupport, primarySpirits, setPrimaries, yourPower, ruleLines } from '../data/story.js';
import { stageById } from '../stage/stages.js';
import { bossById } from '../data/bosses.js';
import { fighterById, showFighter } from '../fighters/roster.js';
import { freedFighters } from '../data/story.js';
import { getSoulTeam, mainSoul } from '../souls/team.js';

// the foe's panel, your three slots, and the grid of your freed spirits (screen px)
const FOE = { x: 12, y: 46, w: 196, h: 254 };
const SLOT = { x: 220, y: 66, main: 70, small: 50, gap: 10 };
const PICK = { x: 220, y: 150, cols: 9, rows: 3, w: 42, h: 46, gap: 4 };
// the step colours: MAIN, PRIMARY
const STEP_COL = [0xffd23f, 0x7ad8ff];

/** The battle-prep screen (see the top of the file). */
export class StoryPrep {
  /** Makes the screen's pictures and texts (hidden until a fight is picked; texts are `pr*` in `txt`). */
  makePrep() {
    const T = this.txt, t = (k, x, y, size, color, o = {}) => (T[k] = this.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#07060e', strokeThickness: 3, lineSpacing: 3, ...o }).setDepth(24));
    this.prepStep = 0; this.prepI = 0;
    t('prHead', 220, 46, 7, '#ffffff'); t('prKind', FOE.x + 10, FOE.y + 7, 5, '#c9c4dc');
    t('prName', FOE.x + FOE.w / 2, FOE.y + 106, 7, '#ffffff', { align: 'center', wordWrap: { width: FOE.w - 16 } }).setOrigin(0.5, 0);
    t('prPow', FOE.x + 10, 0, 5, '#ffffff'); t('prRules', FOE.x + 10, 0, 5, '#ffb0b0', { wordWrap: { width: FOE.w - 20 } }); t('prStage', FOE.x + 10, 0, 5, '#8ad8ff');
    t('prYou', FOE.x + 50, FOE.y + FOE.h - 34, 6, '#ffffff'); t('prYouSkin', FOE.x + 50, FOE.y + FOE.h - 22, 5, '#8a87a3');
    t('prSlot0', SLOT.x + SLOT.main / 2, SLOT.y + SLOT.main + 3, 5, '#ffd23f', { align: 'center' }).setOrigin(0.5, 0);
    for (let q = 0; q < PRIMARY.slots; q++) t('prSlot' + (q + 1), this.slotX(q + 1) + SLOT.small / 2, SLOT.y + SLOT.main + 3, 5, '#7ad8ff', { align: 'center' }).setOrigin(0.5, 0);
    t('prTeam', 420, SLOT.y + 2, 5, '#c9c4dc', { wordWrap: { width: 206 }, lineSpacing: 4 });
    t('prInfo', PICK.x, 302, 5, '#ffffff', { wordWrap: { width: 300 }, lineSpacing: 4 }); t('prPage', VIEW_W - 12, 140, 5, '#8a87a3').setOrigin(1, 0);
    this.prepFoeImg = this.add.image(FOE.x + FOE.w / 2, FOE.y + 56, ART.key, 0).setDepth(23).setVisible(false);
    this.prepFoeSpr = this.add.sprite(FOE.x + FOE.w / 2, FOE.y + 92, 'ss_idle', 0).setDepth(23).setVisible(false);
    this.prepYouSpr = this.add.sprite(FOE.x + 26, FOE.y + FOE.h - 8, 'ss_idle', 0).setDepth(23).setVisible(false);
    this.prepSlotImgs = Array.from({ length: PRIMARY.slots + 1 }, () => this.add.image(0, 0, ART.key, 0).setDepth(23).setVisible(false));
    this.prepImgs = Array.from({ length: PICK.cols * PICK.rows }, () => this.add.image(0, 0, ART.key, 0).setDepth(23).setVisible(false));
    this.prepBtn = makeButton(this, 628, 306, 'F  FIGHT!', () => this.launch(), { originX: 1, size: '9px', bg: '#8a2a2a', hover: '#d84a4a' }).setDepth(25).setVisible(false);
  }

  /** The x of slot i (0 = MAIN, then the PRIMARY ones). */
  slotX(i) { return i === 0 ? SLOT.x : SLOT.x + SLOT.main + SLOT.gap + (i - 1) * (SLOT.small + SLOT.gap); }

  /** What you can pick from: none, then every freed spirit (in SPIRITS order). */
  prepList() { const own = storySave().spirits; return [null, ...SPIRITS.filter((s) => own[s.id])]; }

  /** Opens the screen for the node you're on (from `fight`): step 1, the cursor on your current main spirit. */
  openPrep() {
    const list = this.prepList(), sup = supportSpirit();
    this.prepNode = this.sel; this.prepStep = 0; this.prepI = Math.max(0, list.findIndex((s) => (s ? s.id : null) === (sup ? sup.id : null)));
    this.go('prep'); sfx('select', 0.7);
  }

  /** Moves the cursor round the grid (left / right run on through the pages). */
  prepMove(dx, dy) { const n = this.prepList().length; this.prepI = ((this.prepI + dx + dy * PICK.cols) % n + n) % n; sfx('menu', 0.35); this.refresh(); }

  /** J: step 1 sets your MAIN spirit and goes on to step 2; step 2 puts the picked spirit in / out of your PRIMARY ones. */
  prepPick() {
    const s = this.prepList()[this.prepI];
    if (this.prepStep === 0) {
      setSupport(s ? s.id : null); sfx('go', 0.6); this.prepStep = 1; this.say(s ? s.name + ' IS YOUR MAIN SPIRIT' : 'NO MAIN SPIRIT'); this.refresh(); return;
    }
    if (!s) { setPrimaries([]); sfx('menu', 0.6); this.say('NO PRIMARY SPIRITS'); this.refresh(); return; }
    const sup = supportSpirit(); if (sup && sup.id === s.id) { sfx('menu', 0.3, 0.6); this.say('THAT IS YOUR MAIN SPIRIT'); return; }
    const ids = primarySpirits().map((p) => p.id), at = ids.indexOf(s.id);
    if (at >= 0) { ids.splice(at, 1); sfx('menu', 0.6); this.say(s.name + ' TAKEN OFF'); }
    else if (ids.length >= PRIMARY.slots) { sfx('menu', 0.3, 0.6); this.say('BOTH PRIMARY SLOTS ARE FULL - TAKE ONE OFF FIRST'); return; }
    else { ids.push(s.id); sfx('go', 0.6); this.say(s.name + ' JOINS AS A PRIMARY SPIRIT'); }
    setPrimaries(ids); this.refresh();
  }

  /** K: step 2 back to step 1, step 1 back to the map. */
  prepBack() { sfx('menu', 0.6); if (this.prepStep === 1) { this.prepStep = 0; this.refresh(); return; } this.go('map'); }

  /** A click on the screen: a card picks it, a slot goes to its step. */
  prepClick(x, y) {
    if (y >= SLOT.y && y < SLOT.y + SLOT.main) for (let i = 0; i <= PRIMARY.slots; i++) { const sx = this.slotX(i), w = i ? SLOT.small : SLOT.main; if (x >= sx && x < sx + w) { this.prepStep = i ? 1 : 0; sfx('menu', 0.5); this.refresh(); return; } }
    const c = Math.floor((x - PICK.x) / (PICK.w + PICK.gap)), r = Math.floor((y - PICK.y) / (PICK.h + PICK.gap)), per = PICK.cols * PICK.rows;
    if (c < 0 || c >= PICK.cols || r < 0 || r >= PICK.rows) return;
    const i = Math.floor(this.prepI / per) * per + r * PICK.cols + c; if (i >= this.prepList().length) return;
    if (i === this.prepI) this.prepPick(); else { this.prepI = i; sfx('menu', 0.35); this.refresh(); }
  }

  /** The screen's texts for the foe, your picks and the card under the cursor. */
  refreshPrep() {
    const T = this.txt, n = nodeById(this.prepNode), list = this.prepList(), per = PICK.cols * PICK.rows, page = Math.floor(this.prepI / per);
    const sup = supportSpirit(), prim = primarySpirits(), you = fighterById(freedFighters()[this.fi]).def;
    let kind = 'SPIRIT BATTLE', name = '', power = 0, rules = [], stage = '';
    this.prepFoeImg.setVisible(false); this.prepFoeSpr.setVisible(false);
    if (n.kind === 'spirit') { const s = spiritById(n.ref); kind = s.secret ? 'SECRET SPIRIT' : TIERS[s.tier - 1].name + ' SPIRIT'; name = s.name; power = s.power; rules = ruleLines(s.rules, s.foes.length); stage = stageById(s.stage).name; this.prepFoeImg.setTexture(ART.key, s.art).setScale(80 / ART.size).setVisible(true); }
    else if (n.kind === 'fighter') { const d = fighterById(n.ref).def; kind = 'RESCUE'; name = 'HOLLOW ' + d.name; power = 2500 + RESCUES[n.ref].cpu * 1500; rules = ['THE FOE HAS 2 LIVES', 'WIN AND THEY JOIN YOU']; stage = stageById(RESCUES[n.ref].stage).name; this.prepFoe = d; this.prepFoeSpr.setVisible(true); }
    else { const B = bossById(n.ref), fin = n.kind === 'final'; kind = fin ? 'THE END OF THE NIGHT' : 'WARDEN'; name = B.short; power = fin ? 20000 : 9000; rules = ['BOSS FIGHT', fin ? 'YOU HAVE 3 LIVES' : 'YOU HAVE 2 LIVES']; stage = B.arena; }
    T.prKind.setText(kind); T.prName.setText(name);
    let y = T.prName.y + T.prName.height + 6;
    this.prepFoePow = power;
    T.prPow.setText('FOE  ' + power + '\nYOU  ' + yourPower()).setY(y); this.prepPowY = y; y += 26;
    T.prRules.setText(rules.map((r) => '- ' + r).join('\n')).setY(y); y += T.prRules.height + 6;
    T.prStage.setText('STAGE: ' + stage).setY(y);
    T.prYou.setText(you.name); T.prYouSkin.setText('Q E FIGHTER   R COSTUME');
    T.prHead.setText(this.prepStep === 0 ? 'STEP 1   CHOOSE YOUR MAIN SPIRIT' : 'STEP 2   CHOOSE YOUR PRIMARY SPIRITS').setColor(hex(STEP_COL[this.prepStep]));
    T.prSlot0.setText('MAIN'); for (let q = 0; q < PRIMARY.slots; q++) T['prSlot' + (q + 1)].setText('PRIMARY ' + (q + 1));
    const team = mainSoul(getSoulTeam());
    T.prTeam.setText('MAIN: ' + (sup ? sup.name : 'NONE') + '\n' + prim.map((p, i) => 'PRIMARY ' + (i + 1) + ': ' + p.name).join('\n') + (prim.length ? '\n' : '') + 'SOUL TEAM: ' + (team ? team.name.toUpperCase() : 'NONE') + '\nPOWER  ' + yourPower());
    T.prPage.setText(list.length > per ? 'PAGE ' + (page + 1) + ' / ' + Math.ceil(list.length / per) : '');
    const s = list[this.prepI];
    T.prInfo.setText(!s ? (this.prepStep === 0 ? 'NO MAIN SPIRIT - J TO FIGHT WITH NONE' : 'J TO CLEAR YOUR PRIMARY SPIRITS') : s.name + '   ' + TIERS[s.tier - 1].name + '   POWER ' + s.power + '\n' + (this.prepStep === 0 ? 'MAIN: ' + PERK_TEXT[s.perk] + ', FULL POWER' : 'PRIMARY: ' + PERK_TEXT[s.perk] + ' (A TIER LOWER), ' + Math.round(PRIMARY.power * 100) + '% OF ITS POWER'));
    this.prepSlotImgs.forEach((img, i) => { const sp = i === 0 ? sup : prim[i - 1]; img.setVisible(!!sp); if (sp) img.setTexture(ART.key, sp.art).setScale((i === 0 ? SLOT.main - 8 : SLOT.small - 6) / ART.size).setPosition(this.slotX(i) + (i ? SLOT.small : SLOT.main) / 2, SLOT.y + (i ? SLOT.small : SLOT.main) / 2 + (i ? (SLOT.main - SLOT.small) : 0)); });
    this.prepImgs.forEach((img, j) => { const it = list[page * per + j]; img.setVisible(!!it); if (it) img.setTexture(ART.key, it.art).setScale((PICK.w - 6) / ART.size); });
  }

  /** Draws the screen: the dark backdrop, the foe's panel, your slots, the grid of freed spirits. */
  drawPrep(g, p, t) {
    const n = nodeById(this.prepNode), list = this.prepList(), per = PICK.cols * PICK.rows, page = Math.floor(this.prepI / per), col = STEP_COL[this.prepStep];
    const sup = supportSpirit(), prim = primarySpirits(), primIds = prim.map((q) => q.id);
    g.fillStyle(0x05040e, 0.95); g.fillRect(0, 40, VIEW_W, 307);
    for (let i = 0; i < 40; i++) { g.fillStyle(0xffffff, 0.15 + 0.15 * Math.sin(t * 0.05 + i)); g.fillRect((i * 97) % VIEW_W, 44 + (i * 61) % 300, 1, 1); }
    const fc = n.kind === 'spirit' ? TIERS[spiritById(n.ref).tier - 1].color : n.kind === 'fighter' ? 0xb48aff : 0xff4a4a;
    g.fillStyle(0x07060e, 1); g.fillRect(FOE.x - 2, FOE.y - 2, FOE.w + 4, FOE.h + 4); g.fillStyle(fc, 1); g.fillRect(FOE.x, FOE.y, FOE.w, FOE.h); g.fillStyle(0x120e22, 1); g.fillRect(FOE.x + 2, FOE.y + 2, FOE.w - 4, FOE.h - 4);
    for (let q = 0; q < 8; q++) { g.fillStyle(fc, 0.05 + (q % 2) * 0.04); g.fillRect(FOE.x + 2, FOE.y + 18 + q * 11, FOE.w - 4, 6); }
    p.fillStyle(0x07060e, 1); p.fillRect(FOE.x + FOE.w / 2 - 44, FOE.y + 14, 88, 84); p.fillStyle(fc, 0.35); p.fillRect(FOE.x + FOE.w / 2 - 43, FOE.y + 15, 86, 82);
    if (n.kind === 'boss' || n.kind === 'final') { const st = stageById(bossById(n.ref).stage); if (st && st.preview) st.preview(p, FOE.x + FOE.w / 2 - 42, FOE.y + 16, 84, 80); }
    if (this.prepFoeSpr.visible) { const d = this.prepFoe; showFighter(this.prepFoeSpr, d, Math.floor(t / 6), 0); this.prepFoeSpr.setScale((d.menuScale || 2.4) * 0.6).setTint(0x4a3a7a); }
    this.prepFoeImg.setY(FOE.y + 56 + Math.sin(t * 0.06) * 2);
    if (this.prepPowY) {                                                     // power bars: theirs, yours
      const mx = Math.max(1, this.prepFoePow || 0, yourPower()) * 1.08;
      for (const [k, v, c] of [[0, this.prepFoePow || 0, fc], [1, yourPower(), 0xb48aff]]) { const y = this.prepPowY + 2 + k * 11, x0 = FOE.x + 62, w = FOE.w - 74; g.fillStyle(0x07060e, 1); g.fillRect(x0, y, w, 5); g.fillStyle(c, 1); g.fillRect(x0 + 1, y + 1, Math.max(2, (w - 2) * v / mx), 3); }
    }
    g.fillStyle(0x1a1430, 1); g.fillRect(FOE.x + 4, FOE.y + FOE.h - 42, FOE.w - 8, 38); g.fillStyle(0xb48aff, 1); g.fillRect(FOE.x + 4, FOE.y + FOE.h - 42, FOE.w - 8, 1);
    const you = fighterById(freedFighters()[this.fi]).def; showFighter(this.prepYouSpr, you, Math.floor(t / 6), this.skin); this.prepYouSpr.setScale((you.menuScale || 2.4) * 0.3).setVisible(true);
    slant(g, 214, 42, 200, 16, col, 0.25, 6);                               // the step banner
    for (let i = 0; i <= PRIMARY.slots; i++) {                              // your slots
      const x = this.slotX(i), w = i ? SLOT.small : SLOT.main, y = SLOT.y + (i ? SLOT.main - SLOT.small : 0), on = (i === 0) === (this.prepStep === 0), c = STEP_COL[i ? 1 : 0], has = i === 0 ? sup : prim[i - 1];
      g.fillStyle(0x07060e, 1); g.fillRect(x - 2, y - 2, w + 4, w + 4); g.fillStyle(on ? c : 0x3a3450, 1); g.fillRect(x, y, w, w); g.fillStyle(0x150f26, 1); g.fillRect(x + 2, y + 2, w - 4, w - 4);
      if (!has) { g.fillStyle(0x55506a, 1); g.fillRect(x + w / 2 - 1, y + w / 2 - 6, 2, 12); g.fillRect(x + w / 2 - 6, y + w / 2 - 1, 12, 2); }
      if (on && Math.floor(t / 20) % 2) { g.lineStyle(1, 0xffffff, 0.8); g.strokeRect(x - 4, y - 4, w + 8, w + 8); g.lineStyle(0); }
    }
    g.fillStyle(0x07060e, 0.7); g.fillRect(414, SLOT.y - 4, 216, 76); g.fillStyle(col, 1); g.fillRect(414, SLOT.y - 4, 2, 76);
    this.prepImgs.forEach((img, j) => {                                     // the grid of your freed spirits
      const i = page * per + j, it = list[i]; if (i >= list.length) return;
      const x = PICK.x + (j % PICK.cols) * (PICK.w + PICK.gap), y = PICK.y + Math.floor(j / PICK.cols) * (PICK.h + PICK.gap), on = i === this.prepI;
      const isMain = it && sup && sup.id === it.id, isPrim = it && primIds.includes(it.id), tc = it ? TIERS[it.tier - 1].color : 0x55506a;
      p.fillStyle(0x07060e, 1); p.fillRect(x - 1, y - 1, PICK.w + 2, PICK.h + 2); p.fillStyle(on ? 0xffffff : isMain ? STEP_COL[0] : isPrim ? STEP_COL[1] : tc, 1); p.fillRect(x, y, PICK.w, PICK.h);
      p.fillStyle(0x1a1430, 1); p.fillRect(x + 2, y + 2, PICK.w - 4, PICK.h - 4);
      if (!it) { p.fillStyle(0x8a87a3, 1); p.fillRect(x + 14, y + 21, 14, 3); }   // NONE
      else { img.setPosition(x + PICK.w / 2, y + PICK.h / 2 - 2 + (on ? Math.sin(t * 0.15) : 0)); for (let q = 0; q < it.tier; q++) { p.fillStyle(tc, 1); p.fillRect(x + 4 + q * 4, y + PICK.h - 6, 3, 3); } }
      if (isMain || isPrim) { p.fillStyle(isMain ? STEP_COL[0] : STEP_COL[1], 1); p.fillTriangle(x + PICK.w - 12, y + 2, x + PICK.w - 2, y + 2, x + PICK.w - 2, y + 12); }
    });
    g.fillStyle(0x07060e, 0.8); g.fillRect(PICK.x - 4, 298, 330, 34);
  }
}
