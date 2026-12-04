// YGGDRASIL: a fight on one giant limb of the World Tree, the cosmos all round and the nine realms hanging in its
// branches. THE SEASONS turn every 30 s (while hazards are on) and change the stage: SPRING grows two high
// branches, SUMMER has every branch, AUTUMN makes one high branch crack and snap off (it falls on whoever's
// under it), WINTER withers the high branches and ices the limb and the low branches - you slide. Hazards:
// NIDHOGG (the dragon at the roots bites and the whole limb bucks - be in the air), RATATOSKR (the squirrel
// races along the limb and back - jump it) and THE EAGLE (a gale from the crown, then a dive at someone).
import { sfx } from '../audio/sfx.js';
import { HazardCycle } from './hazardCycle.js';
import { bands, setPlatforms, hz, targetX, Notice, screenLayer } from './mythKit.js';

const PAL = {
  sky: [0x0a0820, 0x120c30, 0x1c1242, 0x281852, 0x342064, 0x402a74, 0x4e3484],
  bark: 0x6a4a32, barkLight: 0x8a6a48, barkDark: 0x3e2a1c, outline: 0x140c10, rune: 0x9af0ff,
  aurora: [0x4af0b0, 0x7a9aff, 0xc87aff], gold: 0xf0c24a, ice: 0xcfeeff, iceDark: 0x8ac0e0, snow: 0xf6faff,
};
// each season's leaves (main, light, dark), its haze over the sky, the notice
const SEASONS = [
  { name: 'SPRING', note: 'SPRING - NEW BRANCHES GROW', color: '#ffb0d8', leaf: [0x7ad05a, 0xb8f08a, 0x3e8a3a], bloom: 0xffa8d0, haze: 0xff9ad0 },
  { name: 'SUMMER', note: 'SUMMER', color: '#b8f08a', leaf: [0x3e9a3a, 0x6ac84a, 0x22602a], bloom: 0xfff07a, haze: 0x9af07a },
  { name: 'AUTUMN', note: 'AUTUMN - THE HIGH BRANCHES ARE BRITTLE', color: '#ffb050', leaf: [0xe0782a, 0xf0b03a, 0xa83a22], bloom: 0xf0d03a, haze: 0xff9a40 },
  { name: 'WINTER', note: 'WINTER - THE BARK IS ICY', color: '#cfeeff', leaf: null, bloom: 0xffffff, haze: 0x9ad0ff },
];
// how long a season lasts, how fast branches grow / wither (frames), how slick the ice is (share of your grip)
const SEASON = { len: 1800, grow: 240, wither: 200, slick: 0.16 };
// AUTUMN's snap: when in the season it cracks, how long it creaks first, the hit as it falls
const SNAP = { at: 540, creak: 120, hit: [12, -70, 4, 4.6] };
// NIDHOGG: rumble wind-up, then two bucks `gap` apart; the hit on anyone standing on the limb
const NID = { warn: 100, gap: 60, hit: [6, 88, 6.4, 2.2] };
// RATATOSKR: wind-up, run speed (px a frame), how many crossings, its hitbox and hit
const RAT = { warn: 70, speed: 7.5, runs: 2, box: [34, 26], hit: [8, 55, 4.2, 4.4] };
// THE EAGLE: wind-up (wingbeats), the gale's push (air / ground) and length, the dive's frames, its hitbox and hit
const EAGLE = { warn: 80, gale: 110, push: [0.34, 0.18], dive: 34, box: [78, 44], hit: [13, 62, 5, 6] };

/** YGGDRASIL: the limb, five branch ledges that the seasons grow, snap and ice over, and three hazards. */
export class YggdrasilStage {
  constructor(scene) {
    this.scene = scene;
    this.limb = { x1: -272, x2: 272, y: 0, solid: true, bottom: 46 };
    const B = (x1, x2, y, k) => ({ x1, x2, y, solid: false, key: k });
    this.slots = { A: B(-218, -96, -86, 'A'), B: B(96, 218, -86, 'B'), C: B(-58, 58, -170, 'C'), D: B(-266, -170, -156, 'D'), E: B(170, 266, -156, 'E') };
    this.grow = { A: 1, B: 1, C: 1, D: 1, E: 1 };                     // 0..1: how grown each branch is (a ledge only when fully grown)
    this.platforms = [this.limb, this.slots.A, this.slots.B, this.slots.C, this.slots.D, this.slots.E];
    this.spawns = [{ x: -150, y: 0 }, { x: 150, y: 0 }, { x: -50, y: 0 }, { x: 50, y: 0 }];
    this.hazardsOn = true;
    this.music = 'bgm_yggdrasil';
    this.t = 0; this.st = 0; this.season = 1;                           // (starts in SUMMER: every branch)
    this.snap = null; this.fall = [];
    this.weather = Array.from({ length: 46 }, (_, i) => ({ x: -420 + (i * 97) % 840, y: -420 + (i * 53) % 520, s: 0.6 + (i % 5) * 0.2, ph: i }));
    this.cycle = new HazardCycle(this, ['nidhogg', 'ratatoskr', 'eagle'], { gap: 720, jitter: 360, first: 660, color: '#9af0ff', stroke: '#140c20' });
  }

  // ---------------------------------------------------------------- drawing (once)
  /** Draws what never changes: the cosmos and the far realms, the trunk and the limb; makes the layers redrawn every frame (branches, ice, weather, hazards). */
  draw(world, bg) {
    const s = this.scene;
    const sky = s.add.graphics().setScrollFactor(0);
    bands(sky, -400, -40, 1440, 420, PAL.sky);
    for (let i = 0; i < 90; i++) { sky.fillStyle(i % 7 ? 0xc8c8ff : 0xffffff, 0.5 + (i % 3) * 0.2); sky.fillRect(-300 + (i * 131) % 1240, (i * 71) % 360, i % 9 ? 1 : 2, i % 9 ? 1 : 2); }
    PAL.aurora.forEach((c, k) => {                                                                     // aurora ribbons
      for (let x = -400; x < 1040; x += 6) { const y = 60 + k * 26 + Math.sin(x * 0.012 + k) * 22; sky.fillStyle(c, 0.16); sky.fillRect(x, y, 6, 30 - k * 6); sky.fillStyle(c, 0.3); sky.fillRect(x, y, 6, 3); }
    });
    bg.push(sky);
    this.hazeG = s.add.graphics().setScrollFactor(0); bg.push(this.hazeG);
    const far = screenLayer(s, 0.2); this.realms(far); bg.push(far);
    this.crownG = screenLayer(s, 0.5); bg.push(this.crownG);                                            // the far crown's leaves (season)
    const trunk = s.add.graphics(); this.bigTrunk(trunk); world.push(trunk);                            // the trunk itself, right behind the fight

    this.branchG = s.add.graphics(); world.push(this.branchG);                                          // the branches + their leaves (every frame)
    const g = s.add.graphics(); this.drawLimb(g); world.push(g);
    this.limbIceG = s.add.graphics(); world.push(this.limbIceG);
    this.hzG = s.add.graphics(); world.push(this.hzG);
    this.wxG = s.add.graphics().setDepth(3); world.push(this.wxG);                                      // falling petals / leaves / snow, in front
    this.cycle.makeBanner(s);
    this.notice = new Notice(s);
  }

  /** The other realms hanging in the far branches: a golden hall up high, icy peaks, a fire realm glowing below. */
  realms(g) {
    g.fillStyle(0x2a1a3a, 1); g.fillRect(40, 52, 160, 4); g.fillRect(470, 70, 150, 4);                 // far branches
    g.fillStyle(0x3a2a4a, 1); g.fillRect(-60, 120, 140, 5); g.fillRect(560, 150, 160, 5);
    g.fillStyle(PAL.gold, 1); g.fillRect(90, 30, 46, 22); g.fillTriangle(84, 30, 142, 30, 113, 12);      // the golden hall
    g.fillStyle(0xfff0a0, 1); g.fillRect(108, 40, 10, 12); g.fillStyle(0xffe070, 0.25); g.fillCircle(113, 34, 34);
    g.fillStyle(0xb0d8ff, 1); g.fillTriangle(480, 70, 520, 70, 500, 34); g.fillTriangle(510, 70, 560, 70, 536, 24); g.fillTriangle(550, 70, 600, 70, 576, 44);   // ice peaks
    g.fillStyle(0xffffff, 1); g.fillTriangle(493, 46, 507, 46, 500, 34); g.fillTriangle(528, 36, 544, 36, 536, 24);
    g.fillStyle(0xff6a2a, 0.35); g.fillCircle(80, 330, 90); g.fillStyle(0xffa040, 0.5); g.fillCircle(80, 340, 40);   // the fire realm, far below
    g.fillStyle(0x4a9a5a, 1); g.fillCircle(-10, 112, 12); g.fillCircle(620, 142, 14);                     // little green worlds
    g.fillStyle(0x3a6aa8, 1); g.fillRect(-14, 108, 8, 4); g.fillRect(614, 138, 10, 4);
  }

  /** The World Tree's trunk behind the fight, glowing runes carved up it, roots spreading out below. */
  bigTrunk(g) {
    const w = 104, top = -760, bot = 220, D = 0x2e2018, M = 0x3e2c20, L = 0x4e3828;      // (darker than the limb, so fighters read in front of it)
    g.fillStyle(PAL.outline, 1); g.fillRect(-w / 2 - 3, top, w + 6, bot - top);
    g.fillStyle(D, 1); g.fillRect(-w / 2, top, w, bot - top);
    for (let k = 0; k < 7; k++) { g.fillStyle(k % 2 ? M : 0x352619, 1); g.fillRect(-w / 2 + 8 + k * 14, top, 6, bot - top); }
    g.fillStyle(L, 1); g.fillRect(-w / 2, top, 5, bot - top);
    for (let i = 0; i < 10; i++) { g.fillStyle(PAL.rune, 0.45); const ry = top + 40 + i * 70; g.fillRect(-4, ry, 2, 14); g.fillRect(-4, ry, 8, 2); g.fillRect(4, ry + 6, 2, 8); }   // runes glowing up it
    for (const [d, a] of [[-1, 1], [1, 1], [-1, 1.8], [1, 1.8]]) {                                       // roots fanning out under the limb
      for (let k = 0; k < 16; k++) { g.fillStyle(k % 2 ? D : M, 1); g.fillRect(d * (w / 2 + k * 11 * a) - 7, 40 + k * 7 * a, 16, 12); }
    }
    for (const [bx, by, bw] of [[-w / 2 - 210, -420, 210], [w / 2, -500, 240], [-w / 2 - 160, -620, 160], [w / 2, -660, 200]]) {   // boughs high above, out of reach
      g.fillStyle(PAL.outline, 1); g.fillRect(bx - 2, by - 2, bw + 4, 18); g.fillStyle(M, 1); g.fillRect(bx, by, bw, 14); g.fillStyle(L, 1); g.fillRect(bx, by, bw, 3);
    }
  }

  /** The limb you fight on: a massive bough, bark ridges, moss, runes glowing on its face. */
  drawLimb(g) {
    const P = this.limb, w = P.x2 - P.x1;
    for (let r = 0; r < 8; r++) {                                                                         // its round underside
      const inset = r * r * 2.2 + r * 4, y = 8 + r * 6;
      g.fillStyle(r < 3 ? PAL.bark : r < 6 ? 0x553a28 : PAL.barkDark, 1); g.fillRect(P.x1 + inset, y, w - inset * 2, 6);
      g.fillStyle(PAL.outline, 1); g.fillRect(P.x1 + inset - 2, y, 2, 6); g.fillRect(P.x2 - inset, y, 2, 6);
    }
    g.fillStyle(PAL.outline, 1); g.fillRect(P.x1 - 2, -3, w + 4, 13);
    g.fillStyle(PAL.bark, 1); g.fillRect(P.x1, -1, w, 10);
    g.fillStyle(PAL.barkLight, 1); g.fillRect(P.x1, -1, w, 2);
    for (let k = P.x1 + 6; k < P.x2 - 6; k += 9) { g.fillStyle(PAL.barkDark, 1); g.fillRect(k, 3 + (k % 3), 6, 2); }
    for (let k = P.x1 + 20; k < P.x2 - 20; k += 37) { g.fillStyle(0x4a8a3a, 1); g.fillRect(k, -3, 10, 3); g.fillRect(k + 3, -5, 5, 2); }   // moss
    for (const rx of [-180, -60, 60, 180]) { g.fillStyle(PAL.rune, 0.9); g.fillRect(rx, 14, 2, 10); g.fillRect(rx, 14, 7, 2); g.fillRect(rx + 5, 19, 2, 6); }
    for (const [x, d] of [[P.x1, -1], [P.x2, 1]]) {                                                       // broken, splintered ends
      g.fillStyle(PAL.barkDark, 1); for (let k = 0; k < 5; k++) g.fillRect(x + d * (k * 3) - (d < 0 ? 4 : 0), 8 + k * 5, 4, 6);
    }
  }

  // ---------------------------------------------------------------- the seasons
  /** Which branches are ledges right now (fully grown, not snapped), with ice on them in winter. */
  layout(match) {
    const list = [this.limb];
    for (const k of ['A', 'B', 'C', 'D', 'E']) if (this.grow[k] >= 1 && !(this.snap && this.snap.key === k && this.snap.gone)) list.push(this.slots[k]);
    const icy = this.season === 3 && this.hazardsOn ? SEASON.slick : 0;
    this.limb.slick = icy || undefined; this.slots.A.slick = this.slots.B.slick = icy || undefined;
    if (list.length !== this.platforms.length || list.some((p, i) => p !== this.platforms[i])) setPlatforms(this, match, list);
  }

  /** The season's clock: grows / withers branches, autumn's snap, the next season. */
  stepSeason(match) {
    if (!this.hazardsOn) { this.season = 1; for (const k in this.grow) this.grow[k] = 1; this.snap = null; return; }
    if (++this.st >= SEASON.len) {
      this.st = 0; this.season = (this.season + 1) % 4;
      const S = SEASONS[this.season]; this.notice.show(S.note, S.color, 170);
      sfx(this.season === 3 ? 'glass' : 'petal', 0.6, this.season === 3 ? 0.6 : 1);
      if (this.season === 0) { this.grow.D = this.grow.E = 0; this.snap = null; }
      if (this.season === 2) this.snap = { key: Math.random() < 0.5 ? 'D' : 'E', t: 0 };
    }
    const g = 1 / SEASON.grow, w = 1 / SEASON.wither;
    if (this.season === 0 || this.season === 1) { for (const k of ['D', 'E']) this.grow[k] = Math.min(1, this.grow[k] + g); }
    if (this.season === 3) { for (const k of ['D', 'E']) this.grow[k] = Math.max(0, this.grow[k] - w); }
    const S = this.snap;
    if (S && !S.gone && this.season === 2) {
      S.t = this.st - SNAP.at;
      if (S.t === 0) { sfx('rumble', 0.5, 1.6); this.notice.show('A BRANCH IS CRACKING!', '#ffb050', 110); }
      if (S.t >= SNAP.creak) {
        const p = this.slots[S.key];
        S.gone = true; this.grow[S.key] = 0; sfx('clang', 0.7, 0.5); sfx('rumble', 0.8, 1.2); match.shake(5, 8);
        this.fall.push({ x1: p.x1, x2: p.x2, y: p.y, vy: 0, rot: 0, id: 'snap' + this.t });
      }
    }
  }

  /** Falling branches (autumn's snap): fall, spin, hit whoever they land on, break on the limb. */
  stepFall(match, out) {
    for (const F of this.fall) {
      F.vy = Math.min(F.vy + 0.45, 10); F.y += F.vy; F.rot += 0.02;
      if (F.y < 10) out.push(hz(F.x1, F.x2, F.y - 14, F.y + 10, SNAP.hit[0], SNAP.hit[1], SNAP.hit[2], SNAP.hit[3], F.id, { radial: false }));
      if (F.y >= 0 && !F.broke) { F.broke = true; match.puff((F.x1 + F.x2) / 2, 0, PAL.bark, 14); sfx('bighit', 0.5, 0.7); }
    }
    this.fall = this.fall.filter((F) => F.y < 30);
  }

  // ---------------------------------------------------------------- every frame
  /** Seasons, layout, hazards, drawing. */
  step(match) {
    this.t++;
    this.stepSeason(match);
    this.layout(match);
    const out = this.cycle.run(match, []);
    this.stepFall(match, out);
    this.notice.step();
    this.drawAll(match);
    return out;
  }

  // ---------------------------------------------------------------- hazards
  /** NIDHOGG: the dragon at the roots. */
  start_nidhogg(match, h) { h.title = 'NIDHOGG GNAWS THE ROOTS!'; }
  /** Rumble, then two bucks of the whole limb. */
  step_nidhogg(match, h, out) {
    const N = NID;
    if (h.t < N.warn && h.t % 20 === 0) { sfx('rumble', 0.5, 0.8); match.shake(2, 8); }
    for (const at of [N.warn, N.warn + N.gap]) {
      if (h.t === at) { sfx('roar', 0.8, 0.6); sfx('bighit', 0.7, 0.5); match.shake(12, 12); for (let i = 0; i < 16; i++) match.particles.push({ x: -260 + i * 34, y: 4, vx: 0, vy: -2 - Math.random() * 3, life: 24, color: PAL.bark, size: 2, grav: 0.3 }); }
      if (h.t >= at && h.t < at + 6) out.push(hz(this.limb.x1, this.limb.x2, -30, 4, N.hit[0], N.hit[1], N.hit[2], N.hit[3], 'nid' + h.id + '_' + at));
    }
    return h.t > N.warn + N.gap + 50;
  }
  /** RATATOSKR: from one end of the limb. */
  start_ratatoskr(match, h) { h.title = 'RATATOSKR!'; h.dir = Math.random() < 0.5 ? 1 : -1; h.x = -h.dir * 320; h.runs = 0; }
  /** Chatters at the end, then races along the limb and back (`runs` crossings). */
  step_ratatoskr(match, h, out) {
    const R = RAT;
    if (h.t < R.warn) { if (h.t % 12 === 0) sfx('ding', 0.25, 2.4); return false; }
    h.x += h.dir * R.speed;
    if (Math.abs(h.x) > 320) { h.runs++; h.dir = -h.dir; if (h.runs >= R.runs) return true; sfx('ding', 0.3, 2.2); }
    if (h.t % 6 === 0) sfx('land', 0.15, 1.8);
    out.push(hz(h.x - R.box[0] / 2, h.x + R.box[0] / 2, -R.box[1], 2, R.hit[0], R.hit[1], R.hit[2], R.hit[3], 'rat' + h.id + '_' + h.runs, { dirX: h.dir }));
    return false;
  }
  /** THE EAGLE: perched in the crown, picks someone. */
  start_eagle(match, h) { h.title = 'THE EAGLE STIRS!'; h.dir = Math.random() < 0.5 ? 1 : -1; h.tx = targetX(match, -240, 240); }
  /** Wingbeats, a gale that shoves everyone, then the dive. */
  step_eagle(match, h, out) {
    const E = EAGLE, galeEnd = E.warn + E.gale;
    if (h.t < E.warn && h.t % 24 === 0) sfx('whoosh', 0.5, 0.6);
    if (h.t >= E.warn && h.t < galeEnd) {
      for (const f of match.fighters) if (f.alive && f.state !== 'respawn') f.vx += h.dir * (f.grounded ? E.push[1] : E.push[0]);
      if (h.t % 10 === 0) sfx('whoosh', 0.3, 0.9);
    }
    if (h.t === galeEnd - 20) { const tg = targetX(match, -240, 240, h.tx); h.tx = tg; }
    if (h.t >= galeEnd && h.t < galeEnd + E.dive) {
      const u = (h.t - galeEnd) / E.dive; h.ex = h.tx - h.dir * 340 * (1 - u) + h.dir * 340 * Math.max(0, u - 0.6) * 2; h.ey = -250 + 230 * Math.sin(Math.min(1, u * 1.5) * Math.PI / 2) - Math.max(0, u - 0.7) * 600;
      if (h.t === galeEnd) sfx('roar', 0.6, 1.6);
      out.push(hz(h.ex - E.box[0] / 2, h.ex + E.box[0] / 2, h.ey - E.box[1] / 2, h.ey + E.box[1] / 2, E.hit[0], E.hit[1], E.hit[2], E.hit[3], 'eagle' + h.id, { dirX: h.dir }));
    }
    return h.t >= galeEnd + E.dive + 10;
  }

  // ---------------------------------------------------------------- drawing (every frame)
  /** The branches with this season's leaves, ice and snow, the far crown, weather, the hazards. */
  drawAll() {
    const S = SEASONS[this.season], t = this.t, b = this.branchG; b.clear();
    this.hazeG.clear(); this.hazeG.fillStyle(S.haze, 0.07); this.hazeG.fillRect(-400, -60, 1440, 480);
    // the far crown over the trunk
    const c = this.crownG; c.clear();
    for (let i = 0; i < 26; i++) {
      const x = 320 + Math.cos(i * 2.4) * (40 + (i * 13) % 180), y = -10 + Math.sin(i * 1.7) * 40 + (i % 4) * 12;
      if (S.leaf) { c.fillStyle(S.leaf[i % 3], 0.85); c.fillCircle(x, y, 18 + (i % 3) * 6); }
      else { c.fillStyle(PAL.snow, 0.8); c.fillRect(x - 14, y, 28, 3); }
    }
    // the branches (D and E grow up out of A and B's tips; all from the trunk)
    for (const k of ['A', 'B', 'C', 'D', 'E']) {
      const g = this.grow[k]; if (g <= 0 && !(this.snap && this.snap.key === k && !this.snap.gone)) continue;
      const p = this.slots[k], snapping = this.snap && this.snap.key === k && !this.snap.gone && this.snap.t >= 0;
      const shake = snapping ? Math.round(Math.sin(t * 1.3) * (1 + this.snap.t / 40)) : 0;
      const root = k === 'D' ? { x: -150, y: -86 } : k === 'E' ? { x: 150, y: -86 } : { x: 0, y: k === 'C' ? -86 : 0 };
      const far = p.x1 + p.x2 > 0 ? p.x2 : p.x1, near = p.x1 + p.x2 > 0 ? p.x1 : p.x2;
      const reach = near + (far - near) * Math.max(0.05, g);
      this.bough(b, root.x, root.y - 4, near, p.y + 6 + shake, 7);                                       // the bough up to it
      const x1 = Math.min(near, reach), x2 = Math.max(near, reach);
      b.fillStyle(PAL.outline, 1); b.fillRect(x1 - 2, p.y - 2 + shake, x2 - x1 + 4, 12);
      b.fillStyle(PAL.bark, 1); b.fillRect(x1, p.y + shake, x2 - x1, 8);
      b.fillStyle(PAL.barkLight, 1); b.fillRect(x1, p.y + shake, x2 - x1, 2);
      if (this.season === 3 && (k === 'A' || k === 'B')) { b.fillStyle(PAL.ice, 0.9); b.fillRect(x1, p.y - 2 + shake, x2 - x1, 4); for (let ix = x1 + 6; ix < x2; ix += 14) { b.fillStyle(PAL.iceDark, 1); b.fillRect(ix, p.y + 8 + shake, 2, 6 + (ix % 3) * 2); } }
      if (snapping) { b.fillStyle(0xffe0a0, 1); b.fillRect(near - 4, p.y - 2, 3, 12); b.fillRect(near - 8, p.y + 2, 4, 2); }   // the crack, glowing
      if (S.leaf && g > 0.2) for (let i = 0; i < Math.floor((x2 - x1) / 14); i++) {                       // leaves (and spring blossoms) above the ledge
        const lx = x1 + 7 + i * 14, ly = p.y - 18 - (i % 2) * 6 + shake;
        b.fillStyle(S.leaf[2], 1); b.fillCircle(lx, ly + 2, 9); b.fillStyle(S.leaf[0], 1); b.fillCircle(lx, ly, 8); b.fillStyle(S.leaf[1], 1); b.fillRect(lx - 3, ly - 5, 4, 3);
        if (this.season === 0 && i % 2 === 0) { b.fillStyle(S.bloom, 1); b.fillRect(lx + 2, ly - 2, 3, 3); }
      } else if (this.season === 3) { b.fillStyle(PAL.snow, 1); b.fillRect(x1, p.y - 3 + shake, x2 - x1, 3); }
    }
    // ice on the limb in winter
    const ice = this.limbIceG; ice.clear();
    if (this.season === 3 && this.hazardsOn) {
      ice.fillStyle(PAL.ice, 0.85); ice.fillRect(this.limb.x1, -3, this.limb.x2 - this.limb.x1, 4);
      ice.fillStyle(0xffffff, 0.9); for (let k = this.limb.x1 + 10; k < this.limb.x2; k += 23) ice.fillRect(k, -3, 6, 1);
      ice.fillStyle(PAL.iceDark, 1); for (let k = this.limb.x1 + 14; k < this.limb.x2 - 10; k += 31) ice.fillRect(k, 30 + (k % 5), 3, 8 + (k % 7));
    }
    // falling branches
    for (const F of this.fall) { b.fillStyle(PAL.outline, 1); b.fillRect(F.x1 - 2, F.y - 2, F.x2 - F.x1 + 4, 12); b.fillStyle(PAL.bark, 1); b.fillRect(F.x1, F.y, F.x2 - F.x1, 8); }
    this.drawWeather(); this.drawHazard();
  }

  /** The bough from (x0, y0) to (x1, y1), w thick, in stepped segments. */
  bough(g, x0, y0, x1, y1, w) {
    const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / 8));
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * Math.PI) * 14, ww = w * (1.4 - u * 0.5);
      g.fillStyle(PAL.outline, 1); g.fillRect(x - ww / 2 - 1, y - ww / 2 - 1, ww + 2, ww + 2);
      g.fillStyle(i % 2 ? PAL.bark : 0x5a3e2a, 1); g.fillRect(x - ww / 2, y - ww / 2, ww, ww);
    }
  }

  /** This season's weather drifting across, in front: petals, motes, leaves, snow. */
  drawWeather() {
    const w = this.wxG, t = this.t, k = this.season; w.clear();
    for (const p of this.weather) {
      const fall = k === 3 ? 1.1 : k === 2 ? 0.9 : k === 0 ? 0.6 : -0.25;
      p.y += fall * p.s; p.x += Math.sin(t * 0.03 + p.ph) * 0.6 + (k === 2 ? 0.4 : 0);
      if (p.y > 140) p.y -= 580; if (p.y < -440) p.y += 580; if (p.x > 440) p.x -= 880;
      if (k === 1 && p.ph % 3) continue;
      const c = k === 0 ? (p.ph % 2 ? 0xffb0d8 : 0xffffff) : k === 1 ? 0xfff07a : k === 2 ? [0xe0782a, 0xf0b03a, 0xa83a22][p.ph % 3] : PAL.snow;
      w.fillStyle(c, k === 1 ? 0.5 + 0.5 * Math.sin(t * 0.1 + p.ph) : 0.9);
      if (k === 2) w.fillRect(p.x, p.y, 4, 2 + (Math.floor(t / 8 + p.ph) % 2) * 2); else w.fillRect(p.x, p.y, 2, 2);
    }
  }

  /** NIDHOGG below the limb, RATATOSKR on it, THE EAGLE in the sky. */
  drawHazard() {
    const z = this.hzG, h = this.cycle.hz, t = this.t; z.clear();
    if (!h) return;
    if (h.kind === 'nidhogg') {
      const buck = [NID.warn, NID.warn + NID.gap].some((a) => h.t >= a && h.t < a + 14), y = 100 - (buck ? 40 : Math.min(26, h.t / 3));
      for (let i = 0; i < 12; i++) { const x = -200 + i * 32, yy = y + 30 + Math.sin(i * 0.8 + t * 0.1) * 10; z.fillStyle(PAL.outline, 1); z.fillCircle(x, yy, 18); z.fillStyle(i % 2 ? 0x3a1a3a : 0x4a2448, 1); z.fillCircle(x, yy, 16); }   // its coils
      z.fillStyle(PAL.outline, 1); z.fillRect(150, y - 22, 70, 40); z.fillStyle(0x4a2448, 1); z.fillRect(152, y - 20, 66, 36);        // the head, biting the limb's root
      z.fillStyle(0xff3a3a, 1); z.fillRect(160, y - 12, 8, 4); z.fillRect(186, y - 12, 8, 4);
      z.fillStyle(0xffffff, 1); for (let k2 = 0; k2 < 6; k2++) z.fillRect(156 + k2 * 10, y + (buck ? 4 : 10), 4, 6);
      if (h.t < NID.warn && h.t % 16 < 10) { z.fillStyle(0xff6a6a, 1); z.fillRect(-12, -46, 24, 4); z.fillRect(-2, -64, 4, 12); z.fillRect(-2, -48, 4, 2); }   // a warning: jump!
    } else if (h.kind === 'ratatoskr') {
      const x = h.t < RAT.warn ? -h.dir * 290 : h.x, d = h.dir, hop = Math.abs(Math.sin(t * 0.6)) * 4;
      z.fillStyle(PAL.outline, 1); z.fillRect(x - 15, -22 - hop, 30, 18);
      z.fillStyle(0xc8642a, 1); z.fillRect(x - 13, -20 - hop, 26, 14);                                  // body
      z.fillStyle(0xf0a050, 1); z.fillRect(x + d * 6 - 4, -18 - hop, 8, 8);
      z.fillStyle(0xc8642a, 1); z.fillRect(x + d * 12 - 5, -28 - hop, 12, 12);                          // head
      z.fillStyle(PAL.outline, 1); z.fillRect(x + d * 16 - 1, -24 - hop, 2, 2);
      z.fillStyle(0xe07a3a, 1); z.fillCircle(x - d * 18, -32 - hop, 12); z.fillStyle(0xf0a050, 1); z.fillCircle(x - d * 18, -34 - hop, 6);   // the tail
      if (h.t < RAT.warn && h.t % 16 < 10) { z.fillStyle(0xffe14a, 1); z.fillRect(x - 2, -60, 4, 12); z.fillRect(x - 2, -44, 4, 3); }
    } else if (h.kind === 'eagle') {
      const E = EAGLE, galeEnd = E.warn + E.gale, diving = h.t >= galeEnd;
      const x = diving ? h.ex : h.dir * -60, y = diving ? h.ey : -250, flap = Math.sin(t * (diving ? 0.2 : 0.45)) * 18;
      z.fillStyle(PAL.outline, 1); z.fillTriangle(x - 70, y - flap, x, y - 6, x - 10, y + 10); z.fillTriangle(x + 70, y - flap, x, y - 6, x + 10, y + 10);
      z.fillStyle(0x8a6a3a, 1); z.fillTriangle(x - 66, y - flap + 2, x - 2, y - 4, x - 10, y + 7); z.fillTriangle(x + 66, y - flap + 2, x + 2, y - 4, x + 10, y + 7);
      z.fillStyle(0x5a3e22, 1); z.fillRect(x - 10, y - 10, 20, 26);
      z.fillStyle(0xf6f0e0, 1); z.fillRect(x - 8, y - 22, 16, 14);                                          // white head, golden beak, eye
      z.fillStyle(PAL.gold, 1); z.fillRect(x + h.dir * 8 - 3, y - 18, 7, 5);
      z.fillStyle(PAL.outline, 1); z.fillRect(x + h.dir * 3, y - 18, 2, 2);
      z.fillStyle(PAL.gold, 1); z.fillRect(x - 6, y + 16, 3, 6); z.fillRect(x + 3, y + 16, 3, 6);           // talons
      if (h.t >= E.warn && h.t < galeEnd) for (let i = 0; i < 14; i++) { const gx = ((t * 9 * h.dir + i * 97) % 900 + 900) % 900 - 450, gy = -300 + i * 24; z.fillStyle(0xffffff, 0.35); z.fillRect(gx, gy, 40, 2); }   // the gale
      if (!diving && h.t > galeEnd - 40 && h.t % 12 < 8) { z.fillStyle(0xff6a6a, 1); z.fillRect(h.tx - 12, -6, 24, 4); }
    }
  }
}

/** The stage-select miniature: the cosmos, the trunk, the limb, branches with summer leaves. */
export function drawYggdrasilPreview(g, x, y, w, h) {
  const bh = h / PAL.sky.length;
  PAL.sky.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(x, y + i * bh, w, bh + 1); });
  const u = w / 100;
  for (let i = 0; i < 20; i++) { g.fillStyle(0xffffff, 0.7); g.fillRect(x + ((i * 37) % 100) * u, y + ((i * 23) % 60) * h / 100, 1, 1); }
  g.fillStyle(0x4af0b0, 0.3); g.fillRect(x, y + h * 0.2, w, h * 0.06);
  g.fillStyle(PAL.barkDark, 1); g.fillRect(x + 44 * u, y, 12 * u, h);
  for (const [cx, cy, r] of [[50, 12, 14], [36, 18, 10], [64, 18, 10], [24, 40, 7], [76, 40, 7], [50, 30, 7]]) { g.fillStyle(0x3e9a3a, 1); g.fillCircle(x + cx * u, y + cy * h / 100, r * u); }
  const top = y + h * 0.66;
  g.fillStyle(PAL.bark, 1); g.fillRect(x + 12 * u, top, 76 * u, 4 * u); g.fillStyle(PAL.barkDark, 1); g.fillRect(x + 18 * u, top + 4 * u, 64 * u, 3 * u);
  g.fillStyle(PAL.bark, 1); g.fillRect(x + 20 * u, top - h * 0.18, 20 * u, 2 * u); g.fillRect(x + 60 * u, top - h * 0.18, 20 * u, 2 * u); g.fillRect(x + 42 * u, top - h * 0.35, 16 * u, 2 * u);
}
