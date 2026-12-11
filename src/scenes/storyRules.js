// STORY MODE's rules inside a match (MatchScene makes one when the match carries `data.story`): the twists of a spirit
// battle, a fighter's rescue (a HOLLOW copy of them) or a boss, applied to the fighters and run every tick.
//   foes   giant / tiny (sizeK), metal (heavy, hard to launch, grey), atk / def / speed / jump multipliers, rage
//          (hits harder as it's hurt), heal (mends its damage), invisible (only a shimmer until it hits or is hit),
//          limitFull (its Limit ready from the start), foeStart (starts damaged), foeStocks, hollow (a rescue: dark
//          and purple-eyed), ignite (a LIMIT foe starts every life as THE CHAINSAW DEMON - `igniteFoes`)
//   world  gravity (everyone), poison (the floor hurts), wind (a gale that turns), fog (only a pool of light round
//          you), survive (seconds: last that long and you win), start (you start damaged)
//   you    your MAIN spirit's perk and your PRIMARY spirits' (a tier lower; they stack) (atk / def / speed / jump / heavy / limit / regen / float / headstart / armor),
//          and the power gap: a foe stronger than your support hits a little harder
// The match also ends the story way: you win when every foe is out (allies may still be standing), you lose when
// you're out. MatchScene calls `apply()` after making the fighters, `tick()` every tick, `post()` after drawing
// them, `draw()` for the overlay, `afterKO()` after a KO.
import { VIEW_W, FONT, LIMIT_MAX } from '../config.js';
import { sfx } from '../audio/sfx.js';

// how strong each perk is per tier of the spirit giving it (NOVICE .. LEGEND, then the secret MYTHIC ones)
const PERK = { atk: [1.05, 1.08, 1.12, 1.16, 1.22], def: [0.95, 0.92, 0.88, 0.84, 0.78], speed: [1.05, 1.08, 1.12, 1.15, 1.2], jump: [1.08, 1.12, 1.16, 1.2, 1.26],
  heavy: [0.94, 0.9, 0.86, 0.82, 0.76], regen: [300, 240, 180, 140, 100], float: [0.92, 0.88, 0.84, 0.8, 0.74], headstart: [10, 15, 20, 30, 40], limit: [25, 40, 55, 70, 100], armor: [0.96, 0.93, 0.9, 0.87, 0.82] };
// THE BELL (rule `pulse`): every `every` ticks the lights go out for `dark` ticks (the fog closes in) with a toll
const PULSE = { every: 540, dark: 200 };
// what each perk is called on the battle panel and the collection page
export const PERK_TEXT = { atk: 'YOUR ATTACKS HIT HARDER', def: 'YOU TAKE LESS DAMAGE', speed: 'YOU MOVE FASTER', jump: 'YOU JUMP HIGHER',
  heavy: 'YOU ARE HARDER TO LAUNCH', regen: 'YOU SLOWLY HEAL', float: 'YOU FALL MORE SLOWLY', headstart: 'FOES START DAMAGED',
  limit: 'YOUR LIMIT STARTS CHARGED', armor: 'TOUGHER ALL ROUND' };
// the look of things: foes that are HOLLOW (a rescue), metal, and the fog's darkness
const LOOK = { hollow: 0x4a3a7a, metal: 0x9aa4b8, fog: 0x05040c };
// sizes for giant / tiny, and how much harder / easier each is to launch
const SIZE = { giant: 1.55, tiny: 0.62, giantKb: 0.72, tinyKb: 1.3, metalKb: 0.62, metalTaken: 0.85, metalGrav: 1.25 };
// the turning gale: strongest push (px a tick) and how long a full turn takes (ticks)
const WIND = { push: 0.9, period: 600 };
// every how many ticks the poison floor bites (1%), a healing foe mends (1%), and how long the rules banner shows
const EVERY = { poison: 80, heal: 100, banner: 200 };

/** A spirit battle's rules, for one match (see the top of the file). */
export class StoryRules {
  constructor(m, story) {
    this.m = m; this.S = story; this.R = story.rules || {}; this.t = 0; this.done = false;
    this.g = m.add.graphics().setDepth(41); m.addUI(this.g);
    const T = (y, size, color) => { const o = m.add.text(VIEW_W / 2, y, '', { fontFamily: FONT, fontSize: size + 'px', color, stroke: '#07060e', strokeThickness: 4, align: 'center' }).setOrigin(0.5).setDepth(42); m.addUI(o); return o; };
    this.title = T(64, 11, '#ffffff'); this.lines = T(92, 7, '#ffe08a').setLineSpacing(5); this.timer = T(40, 12, '#ffffff');
  }

  /** The fighters exist: sort them into your team and theirs and give them the rules. */
  apply() {
    const m = this.m, R = this.R, you = m.fighters[0], foes = this.foes(), allies = m.fighters.filter((f) => f !== you && f.storyAlly);
    for (const f of m.fighters) f.team = f === you || f.storyAlly ? 0 : 1;
    const gap = Math.max(-0.15, Math.min(0.25, ((this.S.power || 0) - (this.S.yourPower || 0)) / 20000));   // (a foe stronger than your support hits harder)
    for (const f of [...m.fighters]) if (R.gravity) f.gravK = R.gravity;
    for (const f of foes) {
      f.storyDmg = (R.atk || 1) * (1 + gap); f.storyTaken = (R.def || 1) * (1 - gap * 0.4); f.storySpeed = R.speed || 1; f.storyJump = R.jump || 1; f.storyKb = 1;
      if (R.giant) { f.sizeK = SIZE.giant; f.storyKb *= SIZE.giantKb; }
      if (R.tiny) { f.sizeK = SIZE.tiny; f.storyKb *= SIZE.tinyKb; }
      if (R.metal) { f.storyKb *= SIZE.metalKb; f.storyTaken *= SIZE.metalTaken; f.gravK = (f.gravK || 1) * SIZE.metalGrav; f.soulTint = LOOK.metal; }
      if (R.hollow) f.soulTint = LOOK.hollow;
      else if (this.S.tint) f.soulTint = this.S.tint;
      if (R.foeStart) f.percent = R.foeStart;
      if (R.limitFull) f.limit = LIMIT_MAX;
      if (R.foeStocks && m.mode === 'stock') f.stocks = R.foeStocks;
      if (this.S.label) { f.label = this.S.label; f.tag.setText(f.label); }
    }
    for (const a of allies) { a.label = 'ALLY'; a.tag.setText('ALLY'); }
    if (R.start) you.percent = R.start;
    this.regenEvery = 0;
    const perks = this.S.perks || (this.S.perk ? [{ perk: this.S.perk, tier: this.S.perkTier || 1 }] : []);
    for (const { perk: P, tier } of perks) {                                // your MAIN spirit's perk, then your PRIMARY spirits' (they stack)
      const k = Math.max(0, Math.min(4, (tier || 1) - 1));
      if (P === 'atk') you.storyDmg = (you.storyDmg || 1) * PERK.atk[k];
      if (P === 'def') you.storyTaken = (you.storyTaken || 1) * PERK.def[k];
      if (P === 'armor') { you.storyTaken = (you.storyTaken || 1) * PERK.armor[k]; you.storyKb = (you.storyKb || 1) * PERK.armor[k]; }
      if (P === 'speed') you.storySpeed = (you.storySpeed || 1) * PERK.speed[k];
      if (P === 'jump') you.storyJump = (you.storyJump || 1) * PERK.jump[k];
      if (P === 'heavy') you.storyKb = (you.storyKb || 1) * PERK.heavy[k];
      if (P === 'float') you.gravK = (you.gravK || 1) * PERK.float[k];
      if (P === 'limit') you.limit = Math.max(you.limit, PERK.limit[k]);
      if (P === 'headstart') for (const f of foes) f.percent = (f.percent || 0) + PERK.headstart[k];
      if (P === 'regen') this.regenEvery = this.regenEvery ? Math.min(this.regenEvery, PERK.regen[k]) : PERK.regen[k];
    }
    this.survive = R.survive ? R.survive * 60 : 0;
    this.base = foes.map((f) => f.storyDmg || 1);
  }

  /** The fighters on the other side. */
  foes() { const you = this.m.fighters[0]; return this.m.fighters.filter((f) => f !== you && !f.storyAlly); }

  /** One tick of the rules (after the countdown). */
  /** Rule `ignite`: every LIMIT foe turns into THE CHAINSAW DEMON once per life, as soon as it's standing in the
   *  fight (fuel full; when the fuel runs out he stalls back to himself as usual until his next life). */
  igniteFoes(foes) {
    for (const f of foes) {
      if (!f.alive || f.ltDemon || !f.ltTransform || !(f.def.demon || (f.def.base && f.def.base.demon)) || f.storyIgnLife === f.stocks) continue;
      if (f.state === 'respawn' || f.state === 'dead' || f.state === 'hit' || f.state === 'limit') continue;
      f.storyIgnLife = f.stocks; f.ltTransform(false);
    }
  }

  tick() {
    const m = this.m, R = this.R, you = m.fighters[0]; if (m.countdown > 0 || m.over) return;
    this.t++;
    const foes = this.foes();
    if (R.ignite) this.igniteFoes(foes);
    if (R.rage) foes.forEach((f, i) => { f.storyDmg = this.base[i] * (1 + Math.min(0.6, (m.mode === 'stamina' ? (1 - f.hp / f.maxHp) * 100 : f.percent) / 200)); });
    if (R.heal && this.t % EVERY.heal === 0) for (const f of foes) if (f.alive && f.percent > 0 && m.mode !== 'stamina') { f.percent = Math.max(0, f.percent - 1); if (this.t % (EVERY.heal * 4) === 0) m.popText(f, '+HEAL', '#7dffc4'); }
    if (R.heal && m.mode === 'stamina' && this.t % EVERY.heal === 0) for (const f of foes) if (f.alive) f.hp = Math.min(f.maxHp, f.hp + 1);
    if (this.regenEvery && this.t % this.regenEvery === 0 && you.alive && you.percent > 0) you.percent = Math.max(0, you.percent - 1);
    if (R.poison && this.t % EVERY.poison === 0) for (const f of m.fighters) if (f.alive && f.grounded && !(R.metal && foes.includes(f))) {
      if (m.mode === 'stamina') f.hp = Math.max(1, f.hp - 1); else f.percent = Math.min(999, f.percent + 1);
      m.particles.push({ x: f.x, y: f.y - 4, vx: 0, vy: -0.6, life: 20, color: 0x9ad84a, size: 3, grav: 0 });
    }
    if (R.pulse) { const ph = this.t % PULSE.every; this.dark = ph >= PULSE.every - PULSE.dark; if (ph === PULSE.every - PULSE.dark) sfx('toll', 0.8); }
    if (R.wind) { const w = Math.sin(this.t / WIND.period * Math.PI * 2) * WIND.push; for (const f of m.fighters) if (f.alive && !['grabbed', 'seized', 'ledge', 'ledgeclimb', 'respawn'].includes(f.state)) f.x += w * (f.grounded ? 0.5 : 1); }
    if (this.survive) {
      const left = Math.max(0, this.survive - this.t);
      this.timer.setText('SURVIVE ' + Math.ceil(left / 60)).setColor(left < 600 && (left >> 3) % 2 ? '#ff6a6a' : '#ffffff');
      if (left === 0 && you.alive && !you.eliminated) { this.won = true; for (const f of foes) { f.eliminated = true; f.stocks = 0; } m.endMatch('SURVIVED!'); sfx('limitready', 0.9); }
    }
  }

  /** After the fighters are drawn: an invisible foe is only a shimmer (it shows for a moment when it hits or is hit). */
  post() {
    if (!this.R.invisible) return;
    for (const f of this.foes()) {
      if (!f.alive) continue;
      const seen = f.flash > 0 || f.hitstun > 0 || (f.state === 'attack' && f.t < 6) || f.state === 'respawn';
      f.sprite.setAlpha(seen ? 0.9 : 0.06 + 0.05 * Math.sin(this.m.frame * 0.2));
      if (f.tag) f.tag.setAlpha(seen ? 1 : 0.15);
    }
  }

  /** The overlay: fog (a pool of light round you), the opening banner with the rules. */
  draw() {
    const m = this.m, g = this.g, R = this.R; g.clear();
    if ((R.fog || this.dark) && !m.over) {
      const you = m.fighters[0], v = m.worldCam.worldView, z = m.worldCam.zoom, c = you.center();
      const sx = (c.x - v.x) * z, sy = (c.y - v.y) * z, r0 = 70 * z, far = 900, N = 36;
      g.fillStyle(LOOK.fog, 0.9);
      for (let i = 0; i < N; i++) {
        const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
        g.fillPoints([{ x: sx + Math.cos(a0) * r0, y: sy + Math.sin(a0) * r0 }, { x: sx + Math.cos(a0) * far, y: sy + Math.sin(a0) * far },
          { x: sx + Math.cos(a1) * far, y: sy + Math.sin(a1) * far }, { x: sx + Math.cos(a1) * r0, y: sy + Math.sin(a1) * r0 }], true);
      }
    }
    const b = m.countdown > 0 ? 1 : Math.max(0, 1 - this.t / 40);                 // the banner: through the countdown, then fades
    if (b > 0 && (this.S.title || (this.S.ruleText || []).length)) {
      const h = 40 + (this.S.ruleText || []).length * 13;
      g.fillStyle(0x07060e, 0.78 * b); g.fillRect(0, 50, VIEW_W, h); g.fillStyle(this.S.color || 0xffe08a, b); g.fillRect(0, 50, VIEW_W, 2); g.fillRect(0, 50 + h, VIEW_W, 2);
      this.title.setText(this.S.title || '').setAlpha(b); this.lines.setText((this.S.ruleText || []).join('\n')).setAlpha(b).setY(80 + (this.S.ruleText || []).length * 6);
    } else { this.title.setText(''); this.lines.setText(''); }
    if (!this.survive) this.timer.setText('');
  }

  /** After a KO: the story way to end it - you're out (lose), or every foe is out (win). True if it ended. */
  afterKO() {
    const m = this.m; if (m.over || m.mode === 'time') return false;
    const you = m.fighters[0];
    if (you.eliminated) { m.endMatch('DEFEATED...'); return true; }
    if (this.foes().every((f) => f.eliminated)) { this.won = true; m.endMatch(this.S.rescue ? 'FREED!' : 'SPIRIT FREED!'); return true; }
    return false;
  }

  /** Did you win? (asked once the match is over) */
  result() { const you = this.m.fighters[0]; return !!(this.won || (!you.eliminated && this.foes().every((f) => f.eliminated))); }

  /** The match is going away: clear the overlay. */
  cleanup() { this.g.destroy(); this.title.destroy(); this.lines.destroy(); this.timer.destroy(); }
}
