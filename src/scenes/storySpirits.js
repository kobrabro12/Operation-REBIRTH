// STORY MODE's SPIRITS page (StorySpirits' methods are copied onto StoryScene at the bottom of StoryScene.js):
// two tabs - STORY SPIRITS (every spirit freed on the map, shadows for the rest; J takes one as your SUPPORT) and
// SOUL BOARD (the souls you've won on Trinkets > SOUL BOARD: J makes a MAIN soul your main or an AID soul one of its
// aids - the same soul team the SOUL BOARD sets, which every match you play uses). Cards show each one's picture
// (`ART` sheet / the soul's own portrait); the right-hand card shows the picked one big with what it gives.
import { VIEW_W, VIEW_H } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { panel, hex } from '../ui/arcade.js';
import { PERK_TEXT } from './storyRules.js';
import { SPIRITS, TIERS, REGIONS, ART, storySave, supportSpirit, setSupport, secretHint } from '../data/story.js';
import { ownedSouls } from '../souls/collection.js';
import { getSoulTeam, setMainSoul, setAidSoul, saveSoulTeam, mainSoul } from '../souls/team.js';
import { soulPower, portraitTexture } from '../souls/progression.js';
import { SOUL_ROLES, difficultyName } from '../souls/board.js';

// the grid of cards (screen px): where it starts, how many across and down a page, a card's size and the gap
export const GRID = { x: 18, y: 74, cols: 10, rows: 5, w: 37, h: 44, gap: 3 };
// the big card on the right
const BIG = { x: 424, y: 66, w: 204, h: 248 };
// the two tabs: label, colour
const TABS = [{ id: 'story', name: 'STORY SPIRITS', color: 0x9a5af0 }, { id: 'souls', name: 'SOUL BOARD', color: 0x7ddfff }];

/** The SPIRITS page (see the top of the file). */
export class StorySpirits {
  /** Makes the page's pictures (hidden until it opens). */
  makeSpiritsPage() {
    const per = GRID.cols * GRID.rows;
    this.tab = 'story'; this.sp = 0;
    this.cardImgs = Array.from({ length: per }, () => this.add.image(0, 0, ART.key, 0).setDepth(23).setVisible(false));
    this.bigImg = this.add.image(BIG.x + BIG.w / 2, BIG.y + 60, ART.key, 0).setDepth(23).setVisible(false);
  }

  /** What's on the tab you're on: { kind, list } (story spirits, or the souls you own). */
  tabList() { return this.tab === 'story' ? SPIRITS : ownedSouls(); }

  /** Switches tab (Q / E, the tab, pad LB / RB). */
  switchTab(d) { const i = TABS.findIndex((q) => q.id === this.tab); this.tab = TABS[(i + d + TABS.length) % TABS.length].id; this.sp = 0; sfx('menu', 0.5); this.refresh(); }

  /** Moves the pick round the grid (wraps; pages of 50 for when there are more). */
  pickMove(dx, dy) {
    const n = this.tabList().length; if (!n) return;
    const c = this.sp % GRID.cols;
    let q = this.sp + dx + dy * GRID.cols;
    if (dx && Math.floor(q / GRID.cols) !== Math.floor(this.sp / GRID.cols)) q = this.sp - c + (c + dx + GRID.cols) % GRID.cols;
    this.sp = ((q % n) + n) % n; sfx('menu', 0.4); this.refresh();
  }

  /** The card under a point on the page (-1 if none). */
  cardAt(x, y) {
    const c = Math.floor((x - GRID.x) / (GRID.w + GRID.gap)), r = Math.floor((y - GRID.y) / (GRID.h + GRID.gap)), page = Math.floor(this.sp / (GRID.cols * GRID.rows));
    const i = page * GRID.cols * GRID.rows + r * GRID.cols + c;
    return c >= 0 && c < GRID.cols && r >= 0 && r < GRID.rows && i < this.tabList().length ? i : -1;
  }

  /** J on the page: take / drop a story spirit as SUPPORT, or put a soul in / out of your soul team. Returns a line to show. */
  chooseSpirit() {
    if (this.tab === 'story') {
      const sp = SPIRITS[this.sp]; if (!storySave().spirits[sp.id]) { sfx('menu', 0.3, 0.6); return 'FREE IT ON THE MAP FIRST'; }
      const off = supportSpirit() && supportSpirit().id === sp.id; setSupport(off ? null : sp.id); sfx(off ? 'menu' : 'go', 0.6);
      return off ? 'NO SUPPORT SPIRIT' : sp.name + ' IS YOUR SUPPORT';
    }
    const s = this.tabList()[this.sp]; if (!s) return '';
    const team = getSoulTeam();
    if (s.kind === 'main') {
      if (team.main === s.id) { saveSoulTeam({ main: null, aids: [null, null, null] }); sfx('menu', 0.6); return 'NO MAIN SOUL'; }
      setMainSoul(s.id); sfx('go', 0.6); return s.name.toUpperCase() + ' IS YOUR MAIN SOUL';
    }
    const at = team.aids.indexOf(s.id);
    if (at >= 0) { team.aids[at] = null; saveSoulTeam(team); sfx('menu', 0.6); return s.name.toUpperCase() + ' TAKEN OFF'; }
    const main = mainSoul(team); if (!main) { sfx('menu', 0.3, 0.6); return 'PICK A MAIN SOUL FIRST'; }
    const slot = team.aids.findIndex((a, i) => !a && i < (main.aidSlots || 0));
    if (slot < 0) { sfx('menu', 0.3, 0.6); return 'NO FREE AID SLOT'; }
    setAidSoul(slot, s.id); sfx('go', 0.6); return s.name.toUpperCase() + ' IS AN AID SOUL';
  }

  /** Puts a picture on an image at a size: a spirit's frame, or a soul's portrait (whatever its texture's size). */
  setArt(img, item, px) {
    if (this.tab === 'story') { img.setTexture(ART.key, item.art).setScale(px / ART.size); return; }
    const key = portraitTexture(item);
    if (!this.textures.exists(key)) { img.setVisible(false); return; }
    img.setTexture(key, Number.isInteger(item.portrait) && this.textures.get(key).has(item.portrait) ? item.portrait : 0);
    img.setScale(px / Math.max(img.frame.realWidth, img.frame.realHeight));
  }

  /** The page's texts for the tab and the card picked. */
  refreshSpirits() {
    const T = this.txt, list = this.tabList(), story = this.tab === 'story', own = storySave().spirits, sup = supportSpirit(), team = getSoulTeam();
    T.spHead.setText(story ? 'STORY SPIRITS  ' + Object.keys(own).length + ' / ' + SPIRITS.length : 'SOUL BOARD  ' + list.length + ' WON');
    TABS.forEach((tb, i) => this.tabTexts[i].setColor(tb.id === this.tab ? '#ffffff' : '#8a87a3'));
    const s = list[this.sp]; T.spAct.setText('');
    if (!s) { T.spName.setText('NO SOULS YET'); T.spInfo.setText('WIN SOULS ON TRINKETS > SOUL BOARD.\n\nTHEY JOIN YOU HERE TOO: A MAIN SOUL ADDS ITS POWER TO YOURS, AND ITS AIDS GO WITH IT INTO EVERY STORY BATTLE.'); T.spRole.setText(''); return; }
    if (story) {
      const has = own[s.id], tr = TIERS[s.tier - 1];
      T.spRole.setText(tr.name + '   ' + '*'.repeat(s.tier)).setColor(hex(tr.color));
      T.spName.setText(has ? s.name : s.secret ? 'A SECRET SPIRIT' : '???').setColor(has ? '#ffffff' : s.secret ? '#ffd23f' : '#8a87a3');
      T.spInfo.setText(has ? 'POWER ' + s.power + '\nSUPPORT GIFT: ' + PERK_TEXT[s.perk] + '\n\n' + s.lore.toUpperCase() : s.secret ? 'HIDDEN OFF THE PATHS.\n\n' + secretHint(s) : 'NOT FREED YET.\nIT WAITS IN ' + REGIONS[s.region].name + '.');
      T.spAct.setText(has ? (sup && sup.id === s.id ? 'YOUR SUPPORT  -  J TO PUT IT BACK' : 'J  TAKE AS SUPPORT') : '').setColor(sup && sup.id === s.id ? '#ffe08a' : '#ffffff');
    } else {
      const R = SOUL_ROLES[s.kind], p = s.kind === 'main' ? soulPower(s.id) : null, on = team.main === s.id || team.aids.includes(s.id);
      T.spRole.setText(R.label + ' SOUL   ' + difficultyName(s.difficultyStars || s.stars) + '   ' + '*'.repeat(s.stars)).setColor(hex(R.color));
      T.spName.setText(s.name.toUpperCase()).setColor('#ffffff');
      T.spInfo.setText((p ? 'POWER ' + p.power + '   LEVEL ' + p.level + '\n\n' : '') + s.description.toUpperCase() + (s.kind === 'main' ? '\n' + (s.aidSlots || 0) + ' AID SLOTS' : ''));
      T.spAct.setText(on ? (s.kind === 'main' ? 'YOUR MAIN SOUL  -  J TO TAKE OFF' : 'IN YOUR TEAM  -  J TO TAKE OFF') : (s.kind === 'main' ? 'J  MAKE MAIN SOUL' : 'J  ADD AS AN AID')).setColor(on ? '#7ddfff' : '#ffffff');
    }
  }

  /** Draws the page: backdrop, tabs, the grid of cards, the big card and your soul team. */
  drawSpirits(g, p, t) {
    const list = this.tabList(), story = this.tab === 'story', own = storySave().spirits, sup = supportSpirit(), team = getSoulTeam(), per = GRID.cols * GRID.rows, page = Math.floor(this.sp / per);
    g.fillStyle(0x05040e, 0.94); g.fillRect(0, 40, VIEW_W, VIEW_H - 54);
    TABS.forEach((tb, i) => {                                                // the tabs
      const x = 18 + i * 120, on = tb.id === this.tab;
      g.fillStyle(on ? tb.color : 0x1a1430, 1); g.fillRect(x, 44, 114, 14); g.fillStyle(on ? 0xffffff : tb.color, on ? 0.25 : 0.4); g.fillRect(x, 44, 114, 2);
      this.tabTexts[i].setPosition(x + 57, 48).setVisible(true);
    });
    panel(g, 12, 66, 404, 236, story ? 0x9a5af0 : 0x7ddfff);
    this.cardImgs.forEach((img, j) => {
      const i = page * per + j, s = list[i]; img.setVisible(!!s); if (!s) return;
      const c = j % GRID.cols, r = Math.floor(j / GRID.cols), x = GRID.x + c * (GRID.w + GRID.gap), y = GRID.y + r * (GRID.h + GRID.gap), on = i === this.sp;
      const has = story ? own[s.id] : true, col = story ? TIERS[s.tier - 1].color : SOUL_ROLES[s.kind].color;
      const picked = story ? sup && sup.id === s.id : team.main === s.id || team.aids.includes(s.id);
      p.fillStyle(0x07060e, 1); p.fillRect(x - 1, y - 1, GRID.w + 2, GRID.h + 2);
      p.fillStyle(on ? 0xffffff : has ? col : 0x2c2650, 1); p.fillRect(x, y, GRID.w, GRID.h);
      p.fillStyle(has ? 0x1a1430 : 0x0a0814, 1); p.fillRect(x + 2, y + 2, GRID.w - 4, GRID.h - 4);
      if (has) { p.fillStyle(col, 0.18); p.fillRect(x + 2, y + 2, GRID.w - 4, (GRID.h - 4) / 2); }
      const stars = story ? s.tier : s.stars;
      for (let q = 0; q < stars; q++) { p.fillStyle(col, 1); p.fillRect(x + 4 + q * 4, y + GRID.h - 6, 3, 3); }
      if (picked) { p.fillStyle(0xffe08a, 1); p.fillTriangle(x + GRID.w - 11, y + 2, x + GRID.w - 2, y + 2, x + GRID.w - 2, y + 11); }
      this.setArt(img, s, 32); img.setPosition(x + GRID.w / 2, y + GRID.h / 2 - 3).setVisible(!(story && s.secret && !has));
      if (has) img.clearTint(); else img.setTint(0x120e1c);
      if (story && s.secret && !has) { p.fillStyle(0xffd23f, 0.6 + 0.3 * Math.sin(t * 0.08 + i)); p.fillRect(x + 16, y + 10, 6, 3); p.fillRect(x + 21, y + 12, 3, 6); p.fillRect(x + 17, y + 18, 4, 3); p.fillRect(x + 17, y + 24, 4, 4); }   // a gold ?
    });
    if (list.length > per) { const pages = Math.ceil(list.length / per); for (let q = 0; q < pages; q++) { p.fillStyle(q === page ? 0xffffff : 0x55506a, 1); p.fillRect(214 - pages * 4 + q * 8, 296, 5, 3); } }
    const s = list[this.sp], col = !s ? 0x55506a : story ? TIERS[s.tier - 1].color : SOUL_ROLES[s.kind].color;
    panel(g, BIG.x, BIG.y, BIG.w, BIG.h, col, { lit: true });                  // the big card
    const cx = BIG.x + BIG.w / 2;
    p.fillStyle(0x07060e, 1); p.fillRect(cx - 46, BIG.y + 12, 92, 92); p.fillStyle(col, 1); p.fillRect(cx - 45, BIG.y + 13, 90, 90); p.fillStyle(0x120e22, 1); p.fillRect(cx - 42, BIG.y + 16, 84, 84);
    for (let q = 0; q < 6; q++) { p.fillStyle(col, 0.08); p.fillRect(cx - 42, BIG.y + 16 + q * 14, 84, 7); }
    this.bigImg.setVisible(!!s);
    if (s) { this.setArt(this.bigImg, s, 80); this.bigImg.setPosition(cx, BIG.y + 58 + Math.sin(t * 0.06) * 2).setVisible(!(story && s.secret && !own[s.id])); if (story && !own[s.id]) this.bigImg.setTint(0x120e1c); else this.bigImg.clearTint(); }
    if (!story) {                                                            // your soul team, under the grid
      const main = mainSoul(team); p.fillStyle(0x07060e, 0.8); p.fillRect(12, 304, 404, 10);
      this.txt.spTeam.setText('SOUL TEAM:  ' + (main ? main.name.toUpperCase() + ' (MAIN)' : 'NO MAIN SOUL') + team.aids.filter(Boolean).map((a) => '  +  ' + (list.find((q) => q.id === a)?.name || a).toUpperCase()).join('')).setVisible(true);
    } else this.txt.spTeam.setVisible(false);
  }
}
