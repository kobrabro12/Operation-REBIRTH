// STORY MODE's SPIRITS page (StorySpirits' methods are copied onto StoryScene at the bottom of StoryScene.js), laid
// out like the SOUL BOARD's TARGET LIST so the two read as one thing: a parchment page of framed cream cards (stars
// and rank on top, the picture on a dark slanted panel with its role tag, the name on a coloured footer, a tick once
// it's yours, a gold frame round the picked one) and a dark strip along the bottom with the picked one's details.
// Two tabs - STORY SPIRITS (every spirit freed on the map, shadows for the rest; J takes one as your SUPPORT) and
// SOUL BOARD (the souls you've won on Trinkets > SOUL BOARD: J makes a MAIN soul your main or an AID soul one of its
// aids - the same soul team the SOUL BOARD sets, which every match you play uses).
import { VIEW_W, FONT } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { slant } from '../ui/arcade.js';
import { drawSoulStars } from '../ui/soulStars.js';
import { PERK_TEXT } from './storyRules.js';
import { SPIRITS, TIERS, REGIONS, ART, storySave, supportSpirit, setSupport, secretHint } from '../data/story.js';
import { ownedSouls } from '../souls/collection.js';
import { getSoulTeam, setMainSoul, setAidSoul, saveSoulTeam, mainSoul } from '../souls/team.js';
import { soulPower, portraitTexture } from '../souls/progression.js';
import { SOUL_ROLES, difficultyName } from '../souls/board.js';

// the grid of cards (screen px): where it starts, how many across and down a page, a card's size and the gap
export const GRID = { x: 14, y: 66, cols: 5, rows: 2, w: 116, h: 112, gap: 8 };
// a card's insides (px from its top): the rank line, the picture panel, the name footer; how big the picture is
const CARD = { head: 17, panelY: 18, panelH: 72, footY: 91, art: 68 };
// the details strip along the bottom
const STRIP = { y: 300, h: 47 };
// the page's colours: parchment, a card's cream face (empty / not yours yet), the picked card's frame, the ink
const PAL = { paper: 0xe7dfc8, fleck: 0x8b7957, card: 0xfffbec, dim: 0xd3ccba, gold: 0xffd63d, ink: 0x453b2c, strip: 0x15101f, head: 0x101916 };
// the two tabs: label, colour
const TABS = [{ id: 'story', name: 'STORY SPIRITS (Q)', color: 0x9a5af0 }, { id: 'souls', name: 'SOUL BOARD (E)', color: 0x40d589 }];

/** The SPIRITS page (see the top of the file). */
export class StorySpirits {
  /** Makes the page's pictures and texts (hidden until it opens; texts are `sp*` in `txt`, so refresh shows them). */
  makeSpiritsPage() {
    const per = GRID.cols * GRID.rows, T = this.txt;
    const t = (k, x, y, size, color, o = {}) => (T[k] = this.add.text(x, y, '', { fontFamily: FONT, fontSize: size + 'px', color, lineSpacing: 2, ...o }).setDepth(24));
    this.tab = 'story'; this.sp = 0;
    this.cardImgs = Array.from({ length: per }, (_, j) => {
      const x = GRID.x + (j % GRID.cols) * (GRID.w + GRID.gap), y = GRID.y + Math.floor(j / GRID.cols) * (GRID.h + GRID.gap);
      t('spRank' + j, x + 44, y + 7, 5, '#29251f');
      t('spTag' + j, x + 11, y + CARD.panelY + 5, 5, '#ffffff');
      t('spBadge' + j, x + GRID.w - 9, y + CARD.footY - 13, 5, '#ffe231').setOrigin(1, 0);
      t('spTitle' + j, x + GRID.w / 2, y + CARD.footY + 3, 5, '#ffffff', { align: 'center', wordWrap: { width: GRID.w - 10 } }).setOrigin(0.5, 0);
      return this.add.image(x + GRID.w / 2, y + CARD.panelY + CARD.panelH / 2, ART.key, 0).setDepth(22).setVisible(false);
    });
    t('spHead', 268, 48, 6, '#68f2a7'); t('spPage', VIEW_W - 14, 48, 5, '#bcd4c3').setOrigin(1, 0);
    t('spName', 14, STRIP.y + 6, 7, '#f8f3df'); t('spStats', 14, STRIP.y + 18, 5, '#ffe296');
    t('spInfo', 14, STRIP.y + 29, 5, '#d9d9cc', { wordWrap: { width: 418 } }); t('spAct', 434, STRIP.y + 6, 5, '#b7e9ca', { align: 'right' }).setOrigin(1, 0);
    this.bigImg = this.add.image(0, 0, ART.key, 0).setVisible(false);       // (the map's refresh hides it; the page has no big card now)
  }

  /** What's on the tab you're on: { kind, list } (story spirits, or the souls you own). */
  tabList() { return this.tab === 'story' ? SPIRITS : ownedSouls(); }

  /** Switches tab (Q / E, the tab, pad LB / RB). */
  switchTab(d) { const i = TABS.findIndex((q) => q.id === this.tab); this.tab = TABS[(i + d + TABS.length) % TABS.length].id; this.sp = 0; sfx('menu', 0.5); this.refresh(); }

  /** Moves the pick round the grid (left / right run on through the pages; up / down swap rows). */
  pickMove(dx, dy) {
    const n = this.tabList().length; if (!n) return;
    this.sp = ((this.sp + dx + dy * GRID.cols) % n + n) % n; sfx('menu', 0.4); this.refresh();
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

  /** One card's look: { has (yours / freed), shown (picture visible), stars, rank, tag, badge, title, edge colour, panel colour }. */
  cardInfo(s) {
    const team = getSoulTeam(), sup = supportSpirit();
    if (this.tab === 'story') {
      const has = !!storySave().spirits[s.id], tr = TIERS[s.tier - 1], hidden = s.secret && !has;
      return { has, shown: !hidden, stars: s.tier, rank: tr.name, tag: hidden ? 'SECRET' : s.perk.toUpperCase(), badge: sup && sup.id === s.id ? 'SUPPORT' : has ? 'FREED' : hidden ? '?' : 'LOCKED',
        title: has ? s.name : hidden ? 'A SECRET SPIRIT' : '???', edge: has ? tr.color : 0x96917e, panel: hidden ? 0x3a2a10 : 0x282238, glow: tr.color };
    }
    const R = SOUL_ROLES[s.kind], on = team.main === s.id || team.aids.includes(s.id);
    return { has: true, shown: true, stars: s.stars, rank: difficultyName(s.difficultyStars || s.stars), tag: R.label, badge: on ? (team.main === s.id ? 'MAIN' : 'IN TEAM') : 'EARNED',
      title: s.name.toUpperCase(), edge: s.kind === 'aid' ? 0x55613b : 0x523a29, panel: s.kind === 'aid' ? 0x273b40 : 0x282238, glow: s.kind === 'aid' ? 0x65b9ab : 0x9375bc };
  }

  /** The page's texts for the tab, the cards on the page and the one picked. */
  refreshSpirits() {
    const T = this.txt, list = this.tabList(), story = this.tab === 'story', own = storySave().spirits, sup = supportSpirit(), team = getSoulTeam();
    const per = GRID.cols * GRID.rows, page = Math.floor(this.sp / per), pages = Math.max(1, Math.ceil(list.length / per));
    T.spHead.setText(story ? 'SPIRITS > STORY SPIRITS' : 'SPIRITS > SOUL BOARD');
    T.spPage.setText((story ? Object.keys(own).length + ' / ' + SPIRITS.length + ' FREED' : list.length + ' WON') + '   PAGE ' + (page + 1) + ' / ' + pages);
    for (let j = 0; j < per; j++) {
      const s = list[page * per + j], c = s && this.cardInfo(s);
      T['spRank' + j].setText(c ? c.rank : ''); T['spTag' + j].setText(c ? c.tag : ''); T['spTitle' + j].setText(c ? c.title : '');
      T['spBadge' + j].setText(c ? c.badge : '').setColor(c && (c.badge === 'SUPPORT' || c.badge === 'MAIN' || c.badge === 'IN TEAM') ? '#ffe231' : c && c.has ? '#9bffb8' : '#c8c0b0');
    }
    const s = list[this.sp]; T.spAct.setText('');
    if (!s) { T.spName.setText('NO SOULS YET'); T.spStats.setText('TRINKETS > SOUL BOARD'); T.spInfo.setText('WIN SOULS ON THE SOUL BOARD: A MAIN SOUL ADDS ITS POWER TO YOURS, AND ITS AIDS GO WITH IT INTO EVERY STORY BATTLE.'); return; }
    if (story) {
      const has = own[s.id], tr = TIERS[s.tier - 1];
      T.spName.setText(has ? s.name : s.secret ? 'A SECRET SPIRIT' : '???').setColor(has ? '#f8f3df' : s.secret ? '#ffd23f' : '#a8a3bb');
      T.spStats.setText(tr.name + ' / ' + s.tier + ' STARS' + (has ? ' / POWER ' + s.power + ' / SUPPORT: ' + PERK_TEXT[s.perk] : ''));
      T.spInfo.setText(has ? s.lore.toUpperCase() : s.secret ? 'HIDDEN OFF THE PATHS. ' + secretHint(s) : 'NOT FREED YET. IT WAITS IN ' + REGIONS[s.region].name + '.');
      if (T.spInfo.height > 20) T.spInfo.setText(T.spInfo.text.slice(0, 150).replace(/\s+\S*$/, '') + '...');
      T.spAct.setText(has ? (sup && sup.id === s.id ? 'YOUR SUPPORT\nJ TO PUT IT BACK' : 'J  TAKE AS SUPPORT') : 'FREE IT TO USE IT').setColor(sup && sup.id === s.id ? '#ffe296' : '#b7e9ca');
    } else {
      const R = SOUL_ROLES[s.kind], p = s.kind === 'main' ? soulPower(s.id) : null, on = team.main === s.id || team.aids.includes(s.id);
      T.spName.setText(s.name.toUpperCase()).setColor('#f8f3df');
      T.spStats.setText(R.label + ' / ' + difficultyName(s.difficultyStars || s.stars) + ' / ' + s.stars + ' STARS' + (p ? ' / POWER ' + p.power + ' / LV. ' + p.level : ''));
      T.spInfo.setText(s.description + (s.kind === 'main' ? ' / ' + (s.aidSlots || 0) + ' AID SLOTS' : ''));
      T.spAct.setText(on ? (s.kind === 'main' ? 'YOUR MAIN SOUL\nJ TO TAKE OFF' : 'IN YOUR TEAM\nJ TO TAKE OFF') : (s.kind === 'main' ? 'J  MAKE MAIN SOUL' : 'J  ADD AS AN AID')).setColor(on ? '#ffe296' : '#b7e9ca');
    }
  }

  /** Draws the page: the parchment, the header with its tabs, the cards and the details strip. */
  drawSpirits(g, p, t) {
    const list = this.tabList(), per = GRID.cols * GRID.rows, page = Math.floor(this.sp / per);
    g.fillStyle(PAL.paper, 1); g.fillRect(0, 40, VIEW_W, 320);                // the parchment
    for (let i = 0; i < 300; i++) { g.fillStyle(i % 2 ? 0xffffff : PAL.fleck, 0.055); g.fillRect((i * 97) % VIEW_W, 64 + (i * 53) % 232, 2 + i % 5, 1 + i % 3); }
    slant(g, -12, 40, VIEW_W + 24, 22, PAL.head, 1, 10);                       // the header: tabs, where you are, the page
    TABS.forEach((tb, i) => {
      const x = 14 + i * 124, on = tb.id === this.tab;
      slant(g, x, 43, 118, 16, on ? tb.color : 0x233d31, 1, 6); if (on) { g.fillStyle(0xffffff, 0.3); g.fillRect(x + 6, 43, 106, 2); }
      this.tabTexts[i].setText(tb.name).setPosition(x + 59, 48).setColor(on ? '#ffffff' : '#9ab8a8').setVisible(true);
    });
    this.cardImgs.forEach((img, j) => {
      const i = page * per + j, s = list[i], x = GRID.x + (j % GRID.cols) * (GRID.w + GRID.gap), y = GRID.y + Math.floor(j / GRID.cols) * (GRID.h + GRID.gap), on = i === this.sp;
      g.fillStyle(0x473b2a, 0.18); g.fillRect(x + 3, y + 3, GRID.w, GRID.h);   // its shadow on the paper
      if (!s) { img.setVisible(false); g.fillStyle(PAL.dim, 1); g.fillRect(x, y, GRID.w, GRID.h); g.lineStyle(2, 0xa39a85); g.strokeRect(x, y, GRID.w, GRID.h); g.lineStyle(0); return; }
      const c = this.cardInfo(s);
      g.fillStyle(c.has ? PAL.card : PAL.dim, 1); g.fillRect(x, y, GRID.w, GRID.h);
      g.lineStyle(1, c.has ? PAL.ink : 0xa39a85); g.lineBetween(x + 5, y + 4, x + GRID.w - 5, y + 4); g.lineBetween(x + 5, y + CARD.head, x + GRID.w - 5, y + CARD.head);
      drawSoulStars(g, x + 5, y + 6, c.stars, { scale: 0.45, spacing: 7, color: c.has ? 0xd79d28 : 0x9a917c, shadow: 0x493627 });
      g.fillStyle(c.has ? c.panel : 0x5a5468, 1); g.fillRect(x + 6, y + CARD.panelY, GRID.w - 12, CARD.panelH);   // the picture's panel
      slant(g, x + 6, y + CARD.panelY, GRID.w - 12, CARD.panelH, c.has ? c.glow : 0x8a849a, 0.2, 26);
      g.fillStyle(0x070a0a, 0.9); g.fillRoundedRect(x + 8, y + CARD.panelY + 3, T5(c.tag), 10, 3); g.fillRect(x + GRID.w - 13 - T5(c.badge), y + CARD.footY - 15, T5(c.badge) + 6, 12);
      g.fillStyle(c.edge, 1); g.fillRect(x + 1, y + CARD.footY, GRID.w - 2, GRID.h - CARD.footY - 1);   // the name's footer
      g.lineStyle(on ? 4 : 2, on ? PAL.gold : c.has ? c.edge : 0xa39a85); g.strokeRect(x, y, GRID.w, GRID.h); g.lineStyle(0);
      if (c.has && (this.tab !== 'story' || c.badge !== 'LOCKED')) { g.lineStyle(2, 0x159538); g.beginPath(); g.moveTo(x + GRID.w - 16, y + 9); g.lineTo(x + GRID.w - 12, y + 13); g.lineTo(x + GRID.w - 5, y + 5); g.strokePath(); g.lineStyle(0); }
      this.setArt(img, s, CARD.art); img.setPosition(x + GRID.w / 2, y + CARD.panelY + CARD.panelH / 2 + (on ? Math.sin(t * 0.08) * 1.5 : 0)).setVisible(c.shown);
      if (c.has) img.clearTint(); else img.setTint(0x1a1428);
      if (!c.shown) { const cx = x + GRID.w / 2, cy = y + CARD.panelY + CARD.panelH / 2; g.fillStyle(0xffd23f, 0.6 + 0.3 * Math.sin(t * 0.08 + i)); g.fillRect(cx - 6, cy - 14, 12, 5); g.fillRect(cx + 4, cy - 11, 5, 11); g.fillRect(cx - 3, cy - 2, 7, 5); g.fillRect(cx - 3, cy + 7, 7, 6); }   // a gold ?
    });
    g.fillStyle(PAL.strip, 1); g.fillRect(0, STRIP.y, VIEW_W, STRIP.h); g.fillStyle(this.tab === 'story' ? 0x9a5af0 : 0x40d589, 1); g.fillRect(0, STRIP.y, VIEW_W, 1);
  }
}

/** Roughly how wide a 5px label is (px), for the dark tags under the card texts. */
function T5(s) { return s.length * 5 + 4; }
