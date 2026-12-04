// Fighter methods: MELODIE (def melodie.js) - the song at the end. THE MELODY: every special plays a note (neutral ド,
// side ミ, up ソ, down ラ) on the stave on her player plate; three notes in a row that spell one of her SONGS sing it
// (LULLABY, CRESCENDO, REQUIEM, HYMN, DISSONANCE), then she has to REST. RESONANCE (neutral: a tuning-fork ring that
// throws projectiles back and leaves foes RESONATING), REFLECTION (side: her reflection steps out of a mirror behind the
// nearest foe and does every attack she does, mirrored; side again = they change places), VEIL (up: charged and aimed -
// down through one door, up out of another), FERMATA (down: a crescent guard - whoever strikes it is stunned) and her
// Limit SYMPHONY NO. 0. Her voice: Japanese call-outs, the English small in their corner (JpVoice); every hit she lands
// sings a note of the scale (ド レ ミ ...). Reached through the `def.show` hooks (fighterShow.js): melodieSpecial /
// melodieStep / melodieTick / melodieBonus / melodieLanded / melodieCounter / melodieKO / drawMelodie / drawMelodieHud /
// symphonyLimit. Mixed into the Fighter class - `this` is she.
import { sfx } from '../audio/sfx.js';
import { FONT } from '../config.js';
import { playMusic, nowPlaying, musicExists } from '../audio/music.js';
import { burstHit, skyLayer, foesOf, spawnShot, nearestFoe } from './showShot.js';
import { hex } from '../fx/sfMovement.js';
import { neonSlash, neonImpact, neonRamp } from '../fx/sfSlash.js';
import { sfSpawn } from '../fx/sfRunner.js';
import { JpVoice, JP_FONT } from './jpVoice.js';
import { skinSheets } from './skins.js';

const RAD = Math.PI / 180;
// what she says (Japanese, then the English shown small in the corner)
const ML_LINES = {
  res: ['響いて。', 'RING.'], resBig: ['共鳴せよ。', 'RESONATE.'], ring: ['共鳴！', 'RESONANCE!'],
  mirror: ['鏡よ。', 'MIRROR.'], swap: ['入れ替わり。', 'SWITCH.'], reflect: ['映して。', 'REFLECT.'],
  veil: ['また後で。', 'SEE YOU LATER.'], fermata: ['止まれ。', 'HOLD.'], stunned: ['静かに。', 'QUIET.'],
  combo: { 3: ['きれいな音。', 'WHAT A PRETTY SOUND.'], 5: ['もっと聞かせて。', 'LET ME HEAR MORE.'], 8: ['アンコール！', 'ENCORE!'], 12: ['フィナーレ。', 'FINALE.'] },
  big: ['響け！', 'RING OUT!'], ko: ['おやすみ。', 'GOOD NIGHT.'],
  spear: ['槍よ。', 'SPEAR.'], blade: ['剣に戻れ。', 'BACK TO THE BLADE.'], lance: ['貫け！', 'PIERCE!'], impale: ['捕らえた。', 'CAUGHT.'], dacapo: ['ダ・カーポ。', 'DA CAPO.'], forte: ['フォルティッシモ！', 'FORTISSIMO!'], coda: ['コーダ。', 'CODA.'], accel: ['アッチェレランド！', 'ACCELERANDO!'], spiral: ['螺旋。', 'SPIRAL.'],
  curtain: ['指揮を執ります。', 'I WILL CONDUCT.'], end: ['交響曲 第零番。', 'SYMPHONY NO. 0.'],
};
// what each special plays (its note on the stave: the solfege, the English, and how high it sits - 0 low .. 3 high)
const NOTE = { N: ['ド', 'DO', 0], S: ['ミ', 'MI', 1], U: ['ソ', 'SOL', 2], D: ['ラ', 'LA', 3] };
// the tune of SYMPHONY NO. 0's twelve beats (steps of SCALE)
const SYMPH_TUNE = [0, 2, 4, 2, 5, 4, 2, 0, 4, 5, 6, 4];
// the scale her hits sing, one note a hit in a combo (solfege in katakana; the English is the note)
const SCALE = [['ド', 'DO'], ['レ', 'RE'], ['ミ', 'MI'], ['ファ', 'FA'], ['ソ', 'SOL'], ['ラ', 'LA'], ['シ', 'TI']];
// how long two hits can be apart and still be one combo (frames)
const COMBO_GAP = 48;
// what FERMATA throws a caught projectile back as: one of her eyes
const FERMATA_EYE = { r: 7, dmg: 7, angle: 42, base: 3.0, growth: 3.4 };
// the runes in her glyph aura (5x5, a row of bits each)
// MOONLIGHT: the keyboard of light under her - key width (px), how long a key she passed stays lit (frames), how far
// either side of her the keys show (px), and how often a passed key sounds (every nth key)
const MOON_KEYS = { w: 8, life: 44, span: 60, every: 3 };
// MOONLIGHT: the scale her hits climb on the piano (semitones above C - a major scale up to the octave)
const MOON_SCALE = [0, 2, 4, 5, 7, 9, 11, 12];
// MOONLIGHT's KO (NOCTURNE): how long it plays, when the moon is up, and the chord it ends on (semitones)
const MOON_KO = { len: 150, rise: 30, chord: [12, 7, 4, 0, -12] };
const GLYPHS = [[4, 14, 21, 4, 4], [17, 10, 4, 10, 17], [14, 17, 21, 17, 14], [4, 10, 31, 10, 4], [31, 4, 14, 4, 31], [8, 12, 14, 12, 8]];

/** MELODIE's own methods (attached to Fighter.prototype). */
export class FighterMelodie {
  // ------------------------------------------------------------------ basics
  /** Her blade's light and her pale light as effect ramps (matched to her costume). */
  mlRamps() {
    const P = this.pal, key = P.mid + ':' + (P.accent ?? 0);
    if (!this._mlR || this._mlRK !== key) { this._mlRK = key; this._mlR = { main: neonRamp(P.mid, hex), pale: neonRamp(P.accent ?? 0xc8b4ff, hex) }; }
    return this._mlR;
  }
  /** Her voice (made the first time she speaks). */
  mlVoice() { return this.mlV || (this.mlV = new JpVoice(this)); }
  /** Says a line. */
  mlSay(line, quiet) { if (line) this.mlVoice().say(line[0], line[1], quiet); }
  /** Something to happen `wait` frames from now (her own little queue, stepped by melodieTick). */
  mlLater(wait, fn) { (this.mlQ = this.mlQ || []).push({ at: this.age + wait, fn }); }
  /** A pixel effect in the world round a box. */
  mlFx(fx, x0, y0, x1, y1, pad = 40) {
    return sfSpawn(this.match, fx, { x: Math.min(x0, x1) - pad, y: Math.min(y0, y1) - pad, w: Math.abs(x1 - x0) + pad * 2, h: Math.abs(y1 - y0) + pad * 2 });
  }
  /** A flash of light at (x, y). */
  mlFlash(x, y, ramp, size = 1) { this.mlFx(neonImpact({ x, y, colors: ramp, size, seed: (this.age * 13 + x) | 0 }), x, y, x, y, 34 * size); }
  /** Her blade form's moves (RESONANCE, REFLECTION, VEIL's numbers - what's still out keeps working in the spear form). */
  mlB() { return (this.def.blade || this.def).moves; }
  /** THE SWITCH (FERMATA's twirl, at `switchAt`): her blade becomes the spear - its own def, sheets and moveset
   *  (melodie.js MELODIE_SPEAR) - or back; the move carries on in the new form's sheet, under a flash of light. */
  mlSwitchWeapon() {
    const B = this.def.blade || this.def, toSpear = !this.mlSpear, M = this.match;
    this.def = toSpear ? B.spear : B; this.mlSpear = toSpear;
    this.sheets = skinSheets(this.scene, this.def, this.skin);
    if (this.state === 'attack' && this.def.moves[this.moveName]) this.move = this.def.moves[this.moveName];
    const R = this.mlRamps(); this.mlFlash(this.x, this.y - 50, R.pale, 1.4); this.mlSlashAt(this.x, this.y - 50, 26, 0, 360, R.main, 3, 0.4);
    sfx('shing', 0.6, toSpear ? 0.8 : 1.3); sfx('glass', 0.35, 1.8);
    if (!M.demo) this.mlSay(toSpear ? ML_LINES.spear : ML_LINES.blade);
  }
  /** Is CRESCENDO playing (her song of power)? */
  mlCresc() { return (this.mlCrescUntil || 0) > this.age; }
  /** A song's numbers by its id. */
  mlSongDef(id) { return this.def.show.songs.find((s) => s.id === id); }
  /** A special was played: its note goes on her stave (unless she's resting after a song). Three notes in a row - each
   *  within the melody's `gap` of the last - that spell a song sing it. */
  mlNote(k) {
    const S = this.def.show, M = this.match;
    if ((this.mlRest || 0) > this.age) return;
    let ph = (this.mlPhrase || []).filter((n) => this.age - n.at <= S.melody.gap);
    ph.push({ k, at: this.age }); if (ph.length > 3) ph = ph.slice(-3);
    this.mlPhrase = ph;
    const note = NOTE[k];
    if (!M.demo) { this.mlVoice().pop(note[0], note[1], this.x - this.facing * 16, this.y - (this.def.headTop || 66) - 6); sfx('ding', 0.22, 1 + note[2] * 0.19); }
    const tune = ph.map((n) => n.k).join(''), song = S.songs.find((x) => x.notes === tune);
    if (song) { this.mlPhrase = []; this.mlRest = this.age + S.melody.rest; this.mlLater(6, () => this.mlSing(song)); }
  }
  /** The songs the notes played so far could still become, with the note each needs next (for the HUD and the CPU). */
  mlCanBe() {
    const ph = (this.mlPhrase || []).filter((n) => this.age - n.at <= this.def.show.melody.gap).map((n) => n.k).join('');
    const out = [];
    for (let i = Math.max(0, ph.length - 2); i < ph.length; i++) {
      const tail = ph.slice(i);
      for (const s of this.def.show.songs) if (s.notes.startsWith(tail) && !out.some((o) => o.song === s)) out.push({ song: s, next: s.notes[tail.length] });
    }
    return out;
  }

  // ------------------------------------------------------------------ specials
  /** Her specials: RESONANCE / REFLECTION (or SWITCH) / VEIL / FERMATA - each one plays its note (THE MELODY). */
  melodieSpecial(c) {
    if (this.mlSpear) return this.mlSpearSpecial(c);
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); this.mlSay(ML_LINES.veil, true); this.mlNote('U'); return true;
    }
    if (c.down) { this.startAttack('downB'); sfx('shield', 0.4, 1.6); this.mlSay(ML_LINES.fermata, true); this.mlNote('D'); return true; }
    if (Math.abs(c.x) > 0.5) {
      if (this.mlMir && !this.mlMir.swapped) { this.startAttack('swap'); this.mlNote('S'); return true; }          // her reflection is out: change places with it
      if (!this.grounded && this.mlDoorUsed) return false;
      if (!this.grounded) this.mlDoorUsed = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); this.mlNote('S'); return true;
    }
    this.startAttack('neutralB'); this.mlNote('N'); return true;
  }

  /** The SPEAR FORM's specials: LANCE OF LIGHT / IMPALE (a command grab) / SPIRAL / THE SWITCH back - each plays its note too. */
  mlSpearSpecial(c) {
    if (c.up) {
      if (this.usedUpB) return false;
      this.usedUpB = true; this.startAttack('upb'); this.mlSay(ML_LINES.spiral, true); this.mlNote('U'); return true;
    }
    if (c.down) { this.startAttack('downB'); sfx('shield', 0.4, 1.6); this.mlNote('D'); return true; }
    if (Math.abs(c.x) > 0.5) {
      if (!this.grounded && this.mlDoorUsed) return false;
      if (!this.grounded) this.mlDoorUsed = true;
      this.facing = Math.sign(c.x); this.startAttack('sideB'); this.mlNote('S'); return true;
    }
    this.startAttack('neutralB'); this.mlNote('N'); return true;
  }

  /** Every frame of one of her specials (false = st_attack goes on with the usual hits and the end). */
  melodieStep(m, c) {
    const t = this.t, n = this.moveName, F = this.facing, R = this.mlRamps();
    if (n === 'downB' && t === m.switchAt) this.mlSwitchWeapon();                            // THE SWITCH
    if (m.lance) {                                                                           // LANCE OF LIGHT
      if (!this.grounded) this.vy = Math.min(this.vy, 1.0);
      if (t === m.throwAt) this.mlLance(m.lance);
      return false;
    }
    if (m.impale) return this.mlImpaleStep(m);                                              // IMPALE: the grab
    if (m.clutch) return this.mlClutchStep(m, c);                                           // ... held on the point
    if (m.finish) return this.mlFinishStep(m);                                              // ... and the finish
    if (m.riseFrom) {                                                                        // SPIRAL: rising on the spinning spear
      if (t >= m.riseFrom && t <= m.riseTo) { this.vy = -m.rise * (1 - (t - m.riseFrom) / (m.riseTo - m.riseFrom + 6)); this.vx *= 0.9; }
      if (t === m.riseFrom) sfx('whoosh', 0.5, 1.4);
      if (t % 5 === 0 && t < m.riseTo) this.mlSlashAt(this.x, this.y - 70, 24, t * 40, t * 40 + 200, R.pale, 3, 0.2);
      if (t >= m.frames) { this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
      return false;
    }
    if (n === 'neutralB') {                                                                  // RESONANCE: hold to charge, then strike
      if (!this.grounded) this.vy = Math.min(this.vy, 1.2);
      if (t === 1) { this.mlResCh = 0; this.mlCpuCh = this.isCpu ? Math.floor(Math.random() * (m.maxCharge + 1)) : 0; }
      if (t === m.chargeAt) {
        const held = this.isCpu ? this.mlResCh < this.mlCpuCh : !!(c && c.held('special'));
        if (held && this.mlResCh < m.maxCharge) {
          this.mlResCh++; this.t--; if (!this.grounded) this.vy = Math.min(this.vy, 0.4);
          if (this.mlResCh % 8 === 0) sfx('ding', 0.16, 1.6 + this.mlResCh / m.maxCharge);
          return false;
        }
      }
      if (t === m.strikeAt) this.mlResonate(m);
      return false;
    }
    if (n === 'sideB') {
      if (!this.grounded) this.vy = Math.min(this.vy, 1.0);
      if (t === 6) this.mlSlashAt(this.x + F * 14, this.y - 40, 20, F > 0 ? -60 : 240, F > 0 ? 60 : 120, R.pale, 3);
      if (t === m.openAt) this.mlReflect(m);
      return false;
    }
    if (n === 'swap') {
      if (!this.grounded) this.vy = Math.min(this.vy, 0.6);
      if (t === m.at) this.mlSwap(m);
      return false;
    }
    if (n === 'upb') {
      if (t < m.outAt && t > 2) { this.vy = Math.min(this.vy, 0.3); this.vx *= 0.8; }
      if (t === 1) { this.mlCh = 0; this.mlAim = { x: 0, y: -1 }; this.mlCpuCh = this.isCpu ? Math.floor(Math.random() * (m.maxCharge + 1)) : 0; }
      if (t === m.chargeAt) {                                                                // VEIL's charge: held as long as special is (up to maxCharge)
        this.mlVeilAim(c);
        const held = this.isCpu ? this.mlCh < this.mlCpuCh : !!(c && c.held('special'));
        if (held && this.mlCh < m.maxCharge) {
          this.mlCh++; this.t--; this.vy = Math.min(this.vy, 0.2);
          if (this.mlCh % 10 === 0) sfx('ding', 0.2, 1.2 + this.mlCh / m.maxCharge);
          if (this.mlCh === m.maxCharge) { this.mlFlash(this.x, this.y - 30, R.pale, 0.8); sfx('limitready', 0.3, 1.8); }
          return false;
        }
      }
      if (t === m.sinkAt) {                                                                  // the door under her feet; she's gone
        this.mlDoor(this.x, this.y, 'floor', 26); sfx('glitch', 0.4, 0.8); sfx('whoosh', 0.4, 0.6);
        this.mlVeil = { x0: this.x, y0: this.y };
      }
      if (t >= m.sinkAt && t < m.outAt) { this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = 0; }
      if (t === m.outAt) {                                                                   // out of another, the charged distance the way she aimed
        const k = this.mlVeilK(m), A = this.mlAim || { x: 0, y: -1 }, dist = m.dist[0] + (m.dist[1] - m.dist[0]) * k;
        this.x += A.x * dist; this.y += A.y * dist; this.grounded = false; this.platform = null;
        if (Math.abs(A.x) > 0.3) this.facing = Math.sign(A.x);
        this.vy = -3.2; this.vx = A.x * 2;
        this.mlDoor(this.x, this.y - 30, 'stand', 24);
        const B = m.burst, lerp = (v) => v[0] + (v[1] - v[0]) * k;
        burstHit(this, this.x, this.y - 30, lerp(B.r), { dmg: Math.round(lerp(B.dmg)), angle: B.angle, base: B.base + k, growth: B.growth }, 'mlveil' + this.attackId, 'VEIL');
        this.mlFlash(this.x, this.y - 30, R.pale, 1.1 + k); sfx('slash', 0.5, 1.1); sfx('ding', 0.3, 1.8 - k * 0.6);
        if (k >= 1) this.match.shake(4, 6);
      }
      if (t >= m.frames) { this.setState(this.grounded ? 'idle' : 'helpless'); return true; }
      return false;
    }
    if (n === 'downB') {                                                                     // FERMATA: the guard
      if (!this.grounded) this.vy = Math.min(this.vy, 0.6);
      return false;
    }
    return false;
  }

  /** A blade arc round (x, y), angles in degrees. */
  mlSlashAt(x, y, r, a0, a1, ramp, thick = 5, dur = 0.3) {
    this.mlFx(neonSlash({ x, y, r, a0: a0 * RAD, a1: a1 * RAD, colors: ramp, thick, dur, seed: (this.age * 31 + r) | 0 }), x - r, y - r, x + r, y + r, 30);
  }

  /** IMPALE's lunge: the first foe the point reaches (shield or not) is run through and held - move spearHold. */
  mlImpaleStep(m) {
    const I = m.impale;
    if (!this.grounded) this.vy = Math.min(this.vy, 1.2);
    if (this.t === I.from - 2) { sfx('whoosh', 0.5, 1.3); this.mlJet(this.facing, 0.8); }
    if (this.t < I.from || this.t > I.to || this.skewered) return false;
    const o = this.grabTarget(I.box);
    if (!o) return false;
    const M = this.match, R = this.mlRamps();
    if (o.grabbed) { o.grabbed.grabbedBy = null; o.grabbed.setState('air'); o.grabbed = null; }
    o.stopChargeSound(); o.setState('seized'); o.seizedBy = this; o.vx = o.vy = o.lx = o.ly = 0; o.possessed = 0;
    this.skewered = o; this.vx = 0;
    if (M.mode === 'stamina') o.hp -= I.dmg; else o.percent = Math.min(999, o.percent + I.dmg);
    o.flash = 4; o.hitstop = this.hitstop = 6; M.shake(4, 6);
    this.mlFlash(o.x, o.y - 30, R.pale, 1.1); sfx('hit', 0.9, 0.7); sfx('slash', 0.6, 0.6);
    this.startAttack('spearHold'); this.mlSay(ML_LINES.impale, true);
    return true;
  }
  /** Where her victim hangs off the spear's point (`at` = [ahead, up] from her feet). */
  mlPin(at) { const o = this.skewered; if (!o) return; o.x = this.x + this.facing * at[0]; o.y = this.y + at[1]; o.vx = o.vy = 0; o.grounded = false; o.platform = null; }
  /** Lets her victim off the point (before a finish hits them). */
  mlUnpin() { const o = this.skewered; this.skewered = null; if (o) { o.seizedBy = null; if (o.state === 'seized') o.setState('air'); } return o; }
  /** Is her victim still on the point? (drops them if they were KO'd or broke away somehow) */
  mlPinned() {
    const o = this.skewered;
    if (o && (!o.alive || o.state !== 'seized' || o.seizedBy !== this)) { this.skewered = null; if (o.seizedBy === this) o.seizedBy = null; }
    return this.skewered;
  }
  /** The hold: she keeps them up on the point and waits for a direction (stick back / up / down / forward, or
   *  attack / special = forward; the CPU pushes the stick too); the hold running out = forward. */
  mlClutchStep(m, c) {
    const C = m.clutch, F = this.facing;
    if (!this.mlPinned()) { this.setState(this.grounded ? 'idle' : 'air'); return true; }
    this.vx *= 0.7; if (!this.grounded) { this.vy = 0; this.fastFalling = false; }
    this.mlPin(C.at);
    if (this.t % 20 === 0) this.match.particles.push({ x: this.skewered.x, y: this.skewered.y - 20, vx: 0, vy: -0.6, life: 16, color: this.pal.accent ?? 0xc8b4ff, size: 2, grav: 0 });
    let dir = null;
    if (this.t > C.wait) {
      if (c.up) dir = 'up'; else if (c.down) dir = 'down';
      else if (Math.abs(c.x) > 0.5) dir = Math.sign(c.x) === F ? 'forward' : 'back';
      else if (this.buffer.attack || this.buffer.special) { this.buffer.attack = this.buffer.special = 0; dir = 'forward'; }
    }
    if (!dir && this.t >= m.frames - 1) dir = 'forward';
    if (!dir) return true;
    const name = { back: 'spearBack', up: 'spearUp', down: 'spearDown', forward: 'spearFwd' }[dir];
    this.startAttack(name);
    this.mlSay({ back: ML_LINES.dacapo, up: ML_LINES.forte, down: ML_LINES.coda, forward: ML_LINES.accel }[dir], true);
    return true;
  }
  /** One of IMPALE's four finishes, every frame (DA CAPO / FORTISSIMO / CODA / ACCELERANDO - see melodie.js). */
  mlFinishStep(m) {
    const t = this.t, F = this.facing, M = this.match, R = this.mlRamps(), o = this.mlPinned();
    const A = (a) => (F > 0 ? a : 180 - a);                                       // an arc's angle, mirrored when she faces left
    const strike = (h, dirF, label) => {
      const v = this.mlUnpin(); if (!v) return;
      M.applyHit(v, { x1: v.x - 12, x2: v.x + 12, y1: v.y - 40, y2: v.y, h, label, owner: this, id: 'mlfin' + this.attackId, facing: dirF }, this.x);
      M.shake(6, 8); this.hitstop = 6; sfx('bighit', 0.9, 0.7);
      this.mlFlash(v.x, v.y - 28, R.pale, 1.5);
    };
    const done = () => { if (t >= m.frames) { this.mlUnpin(); this.setState(this.grounded ? 'idle' : 'air'); return true; } return false; };
    if (m.finish === 'back') {                                                    // DA CAPO
      if (!this.grounded) this.vy = Math.min(this.vy, 0.8);
      if (o && t < m.blinkAt) this.mlPin([52, -26]);
      if (o && t === m.blinkAt) {
        this.mlFlash(o.x, o.y - 28, R.main, 1); this.mlSlashAt(o.x, o.y - 28, 18, 0, 360, R.pale, 2, 0.25);
        this.mlPin([-m.behind, -8]); this.mlFlash(o.x, o.y - 28, R.pale, 1.2); sfx('glass', 0.5, 1.6); sfx('whoosh', 0.4, 1.8);
      } else if (o && t > m.blinkAt && t < m.turnAt) this.mlPin([-m.behind, -8]);
      if (o && t === m.turnAt) { this.facing = -F; this.mlPin([m.behind, -8]); }
      else if (o && t > m.turnAt && t < m.hitAt) this.mlPin([m.behind, -8]);
      if (t === m.hitAt) { this.mlSlashAt(this.x + F * 30, this.y - 40, 40, A(-60), A(120), R.main, 5, 0.3); strike(m.hit, F, 'DA CAPO'); }
      return done();
    }
    if (m.finish === 'up') {                                                      // FORTISSIMO
      this.vx *= 0.8; if (!this.grounded) this.vy = Math.min(this.vy, 0.6);
      if (o && t < m.hitAt) this.mlPin([Math.max(24, 52 - 2 * t), -26 + 2 * Math.min(t, 10)]);   // lowered off the point as she winds up
      if (t === m.hitAt - 4) sfx('whoosh', 0.6, 0.7);
      if (t === m.hitAt) { this.mlSlashAt(this.x + F * 10, this.y - 50, 48, A(120), A(-40), R.main, 6, 0.35); strike(m.hit, F, 'FORTISSIMO'); sfx('shing', 0.6, 0.6); M.popText(this, 'HOME RUN!', '#ffffff'); }
      return done();
    }
    if (m.finish === 'down') {                                                    // CODA
      if (t === m.jumpAt) { this.vy = m.jump; this.grounded = false; this.platform = null; sfx('djump', 0.6, 0.9); this.mlJet(F, 1.4); }
      if (o && t < m.flipAt) this.mlPin([Math.max(4, 52 - 6 * t), -26 - Math.min(80, 8 * t)]);   // swung up over her head
      if (o && t >= m.flipAt) {
        if (t === m.flipAt) { this.vy = m.slam; sfx('whoosh', 0.6, 0.6); }
        this.vy = Math.max(this.vy, m.slam); this.mlPin([6, 22]);                  // driven down under her
        if (t % 2 === 0) M.particles.push({ x: o.x, y: o.y - 20, vx: 0, vy: -2, life: 12, color: this.pal.accent ?? 0xffffff, size: 2, grav: 0 });
        if (this.grounded || t >= m.latest) {
          const gx = o.x, gy = this.y; o.y = this.y;                                // slammed onto the floor, not into it
          const wid = 'mlcoda' + this.attackId; M.hits.add(wid + ':' + o.slot);              // (the shockwave spares whoever's slammed)
          strike(m.hit, F, 'CODA'); burstHit(this, gx, gy - 10, m.wave.r, { ...m.wave }, wid, 'CODA');
          this.mlSlashAt(gx, gy - 6, m.wave.r * 0.7, 180, 360, R.main, 4, 0.35); M.shake(10, 12);
          for (let i = 0; i < 14; i++) M.particles.push({ x: gx, y: gy - 4, vx: (i - 7) * 0.8, vy: -1 - Math.random() * 2, life: 18, color: i % 2 ? 0xffffff : (this.pal.accent ?? 0xc8b4ff), size: 2, grav: 0.1 });
          this.t = Math.max(this.t, m.frames - 14);                                // a short landing
        }
      }
      return done();
    }
    // ACCELERANDO
    if (o && t < m.blinkAt) this.mlPin([52, -26]);
    if (t === m.blinkAt) {
      if (o) { o.hitstop = Math.max(o.hitstop || 0, 2); }
      this.mlFlash(this.x, this.y - 40, R.pale, 1);
      let nx = this.x - F * m.back; const P = this.platform;
      if (P && this.grounded) nx = Math.max(P.x1 + 12, Math.min(P.x2 - 12, nx));
      this.x = nx; this.vx = 0; this.mlFlash(this.x, this.y - 40, R.main, 1.2); sfx('glass', 0.5, 1.4); sfx('whoosh', 0.4, 1.9);
    }
    if (!this.grounded) this.vy = Math.min(this.vy, 0.4);
    if (t >= m.chargeFrom && t <= m.chargeTo && o) {
      if (t === m.chargeFrom) { sfx('dash', 0.6, 1.1); sfx('whoosh', 0.5, 0.8); }
      this.facing = Math.sign(o.x - this.x) || F; this.vx = this.facing * m.speed; this.vy = 0;
      if (t % 2 === 0) this.mlJet(this.facing, 1.4);
      if (Math.abs(o.x - (this.x + this.facing * 36)) < 18 || t === m.chargeTo) { this.mlSlashAt(o.x, o.y - 28, 30, 60, 120, R.main, 5, 0.3); strike(m.hit, this.facing, 'ACCELERANDO'); this.vx = this.facing * 2; this.t = Math.max(this.t, m.chargeTo); }
    }
    if (t > m.chargeTo) this.vx *= 0.8;
    return done();
  }
  /** LANCE OF LIGHT: a spear of light flies straight ahead from her hand, through everyone in its way. */
  mlLance(L) {
    const F = this.facing, R = this.mlRamps(), P = this.pal, acc = P.accent ?? 0xc8b4ff;
    const s = spawnShot(this.match, this, { x: this.x + F * 30, y: this.y - 44, vx: F * L.speed, vy: 0, life: L.life, solid: false, persist: true, name: 'LANCE OF LIGHT',
      w: L.w, h: L.h, hit: { dmg: L.dmg, angle: L.angle, base: L.base, growth: L.growth },
      step: (q) => { if (q.t % 2 === 0) this.match.particles.push({ x: q.x - F * 22, y: q.y + (Math.random() - 0.5) * 6, vx: -F * 0.6, vy: 0, life: 12, color: q.t % 4 ? acc : 0xffffff, size: 2, grav: 0 }); },
      draw: (g, q) => {
        const a = Math.min(1, q.life / 6), d = Math.sign(q.vx) || F, x = q.x, y = q.y;
        g.fillStyle(P.mid, 0.3 * a); g.fillEllipse(x - d * 4, y, 56, 12);
        g.lineStyle(2, acc, a); g.lineBetween(x - d * 26, y, x + d * 10, y); g.lineStyle(1, 0xffffff, a); g.lineBetween(x - d * 26, y, x + d * 12, y); g.lineStyle(0);
        g.fillStyle(0xffffff, a); g.fillTriangle(x + d * 10, y - 4, x + d * 10, y + 4, x + d * 22, y);   // the head
        g.fillStyle(acc, a); g.fillTriangle(x + d * 8, y - 5, x + d * 8, y + 5, x + d * 3, y);
      } });
    s.hitId = 'mllance' + this.age;
    this.mlFlash(this.x + F * 28, this.y - 44, R.pale, 0.8); sfx('whoosh', 0.5, 1.6); sfx('slash', 0.4, 1.4);
    this.mlSay(ML_LINES.lance, true);
  }
  /** IRON FLIGHT's thrusters: light and sparks off her soles and palms, streaming back (`k` = how strong). */
  mlJet(F, k = 1) {
    const M = this.match, P = this.pal, acc = P.accent ?? 0xc8b4ff;
    if (M.demo && this.age % 2) return;
    for (const [dx, dy] of [[-24, -10], [-26, -6], [-6, -22]]) M.particles.push({ x: this.x + F * dx, y: this.y + dy, vx: -F * (1.5 + Math.random() * 1.5) * k, vy: (Math.random() - 0.5) * 0.6, life: 10 + Math.floor(Math.random() * 6), color: Math.random() < 0.4 ? 0xffffff : (Math.random() < 0.5 ? acc : P.mid), size: 2, grav: 0 });
  }
  /** RESONANCE: the blade struck - a ring of sound spreads from her (and from her reflection, weaker), its size and
   *  damage by the charge. */
  mlResonate(m) {
    const k = Math.min(1, (this.mlResCh || 0) / m.maxCharge), L = (v) => v[0] + (v[1] - v[0]) * k;
    const h = { dmg: Math.round(L(m.hit.dmg)), angle: m.hit.angle, base: m.hit.base + k, growth: m.hit.growth };
    (this.mlRings = this.mlRings || []).push({ x: this.x + this.facing * 6, y: this.y - 34, r: L(m.r), t: 0, h, id: 'mlres' + this.attackId, hit: new Set(), k });
    const W = this.mlMir;
    if (W) this.mlRings.push({ x: W.x - this.facing * 6, y: W.y - 34, r: L(m.r) * 0.8, t: 0, h: { ...h, dmg: Math.max(1, Math.round(h.dmg * this.mlB().sideB.mirror)) }, id: 'mlresm' + this.attackId, hit: new Set(), k, mir: true });
    this.mlFlash(this.x + this.facing * 10, this.y - 40, this.mlRamps().pale, 0.7 + k * 0.6);
    sfx('ding', 0.5, 0.8 + k * 0.4); sfx('glass', 0.3, 1.6); if (k >= 1) this.match.shake(3, 5);
    this.mlSay(k >= 1 ? ML_LINES.resBig : ML_LINES.res, k < 1);
  }
  /** Every frame: her rings of sound spread; each catches a foe once (and leaves them RESONATING) and throws back any
   *  enemy projectile it touches. */
  mlRingStep() {
    if (!this.mlRings || !this.mlRings.length) return;
    const M = this.match, m = this.mlB().neutralB;
    for (const R of this.mlRings) {
      R.t++;
      const rad = R.r * Math.min(1, R.t / m.grow), inner = Math.max(0, rad - 18);
      for (const o of foesOf(this)) {
        if (!o.alive || o.state === 'respawn' || R.hit.has(o.slot)) continue;
        const c = o.center(), d = Math.hypot(c.x - R.x, (c.y - R.y) * 1.2);
        if (d > rad + 8 || d < inner - 8) continue;
        R.hit.add(o.slot);
        M.limitHits.push({ t: 0, hb: { x1: c.x - 4, x2: c.x + 4, y1: c.y - 4, y2: c.y + 4, h: R.h, owner: this, facing: Math.sign(c.x - R.x) || this.facing, id: R.id + ':' + o.slot, label: 'RESONANCE' } });
        o.mlRes = { by: this.slot, until: this.age + m.mark };
      }
      for (const q of M.projectiles) {                                                          // thrown back
        if (!q.alive || !q.owner || q.owner === this || q.owner.team === this.team || q.mlRung === R.id) continue;
        const d = Math.hypot(q.x - R.x, q.y - R.y); if (d > rad + 6 || d < inner - 10) continue;
        q.mlRung = R.id; q.owner = this; q.group = null;
        if (typeof q.vx === 'number') q.vx = -q.vx || (Math.sign(q.x - R.x) || 1) * 4;
        if (typeof q.vy === 'number') q.vy = -q.vy * 0.5;
        if (typeof q.dir === 'number') q.dir = -q.dir || this.facing;
        if (typeof q.life === 'number') q.life = Math.max(q.life, 50);
        M.puff(q.x, q.y, 0xffffff, 8); sfx('clang', 0.5, 1.6);
      }
    }
    this.mlRings = this.mlRings.filter((R) => R.t < m.grow + 10);
  }
  /** An eye: a white almond with a violet iris and a dark slit, its lashes of light; it blinks now and then. */
  mlDrawEye(g, x, y, r, a, t, al = 1) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, blink = t % 46 > 42, ca = Math.cos(a), sa = Math.sin(a);
    const pt = (u, v) => ({ x: x + u * ca - v * sa, y: y + u * sa + v * ca });
    g.fillStyle(P.mid, 0.25 * al); g.fillCircle(x, y, r + 4);
    const top = [], bot = [];
    for (let i = 0; i <= 8; i++) { const u = -r + (2 * r * i) / 8, h = Math.sqrt(Math.max(0, 1 - (u / r) ** 2)) * r * (blink ? 0.12 : 0.62); top.push(pt(u, -h)); bot.push(pt(u, h)); }
    g.fillStyle(0xffffff, al); g.fillPoints(top.concat(bot.reverse()), true);
    if (!blink) {
      const c = pt(r * 0.15, 0);
      g.fillStyle(P.mid, al); g.fillCircle(c.x, c.y, r * 0.45); g.fillStyle(0x0c0820, al); g.fillRect(c.x - 0.75, c.y - r * 0.35, 1.5, r * 0.7);
      g.fillStyle(0xffffff, al); g.fillRect(c.x - r * 0.25, c.y - r * 0.25, 1.2, 1.2);
    }
    g.lineStyle(1, acc, 0.9 * al); g.strokePoints(top, false); g.lineStyle(0);
    for (const s of [-1, 1]) { const p = pt(-r * 0.2, s * r * 0.7), q2 = pt(-r * 0.5, s * r * 1.15); g.lineStyle(1, acc, 0.7 * al); g.lineBetween(p.x, p.y, q2.x, q2.y); }
    g.lineStyle(0);
  }

  // ------------------------------------------------------------------ REFLECTION / VEIL
  /** REFLECTION: a mirror opens in the air and her reflection steps out of it on the far side of the nearest foe (or a
   *  little ahead of her), arriving with a cut. While it lasts it does every attack she does, mirrored. */
  mlReflect(m) {
    const o = nearestFoe(this), F = this.facing, R = this.mlRamps();
    let x = this.x + F * m.ahead, y = this.y;
    if (o && Math.abs(o.x - this.x) < m.range && Math.abs(o.y - this.y) < m.range * 0.7) {
      const side = Math.sign(o.x - this.x) || F;
      x = o.x + side * m.behind; y = o.y;
    }
    if (this.mlMir) this.mlShatter(false);
    this.mlMir = { x, y, at: this.age, life: m.life, swapped: false };
    this.mlDoor(this.x + F * 16, this.y - 30, 'mirror', 22);
    this.mlDoor(x, y - 30, 'mirror', 26);
    burstHit(this, x, y - 30, m.arrive.r, m.arrive, 'mlmirin' + this.attackId, 'REFLECTION');
    this.mlSlashAt(x, y - 30, 24, 210, 330, R.pale, 4);
    this.mlFlash(x, y - 30, R.pale, 1); sfx('glitch', 0.4, 1.6); sfx('ding', 0.45, 2.0); sfx('slash', 0.4, 1.3);
    this.mlSay(ML_LINES.mirror);
  }
  /** Side special again with her reflection out: she and it change places (once per reflection), a cut where each lands. */
  mlSwap(m) {
    const W = this.mlMir; if (!W) return;
    const R = this.mlRamps(), ox = this.x, oy = this.y;
    this.mlDoor(ox, oy - 30, 'mirror', 18); this.mlDoor(W.x, W.y - 30, 'mirror', 18);
    this.x = W.x; this.y = W.y - 2; this.grounded = false; this.platform = null; this.vx = 0; this.vy = Math.min(this.vy, -1);
    W.x = ox; W.y = oy; W.swapped = true; this.facing = -this.facing;
    this.invincible = Math.max(this.invincible, 6);
    burstHit(this, this.x, this.y - 30, m.slash.r, m.slash, 'mlswap' + this.attackId, 'REFLECTION: SWITCH');
    this.mlFlash(this.x, this.y - 30, R.pale, 0.9); this.mlFlash(ox, oy - 30, R.pale, 0.7);
    sfx('glitch', 0.45, 2.0); sfx('whoosh', 0.4, 1.4);
    this.mlSay(ML_LINES.swap, true);
  }
  /** Every frame with her reflection out: its time runs down, and her live hitboxes land again from it, mirrored round
   *  it (`mirror` of the damage). */
  mlMirrorStep() {
    const W = this.mlMir, m = this.mlB().sideB;
    if (!W) return;
    if (!this.alive || this.state === 'respawn' || this.age - W.at >= W.life) { this.mlShatter(true); return; }
    if (this.state !== 'attack' || !this.move || this.moveName === 'sideB' || this.moveName === 'swap') return;
    const hbs = this.activeHitboxes(); if (!hbs.length) return;
    this.mlMirH = this.mlMirH || new WeakMap();
    for (const hb of hbs) {
      let h = this.mlMirH.get(hb.h);
      if (!h) { h = { ...hb.h, dmg: Math.max(1, Math.round(hb.h.dmg * m.mirror)), base: (hb.h.base || 0) * 0.85 }; this.mlMirH.set(hb.h, h); }
      const dx = W.x - this.x, dy = W.y - this.y;
      this.match.limitHits.push({ t: 0, hb: { x1: 2 * W.x - (hb.x2 + dx), x2: 2 * W.x - (hb.x1 + dx), y1: hb.y1 + dy, y2: hb.y2 + dy, h, owner: this, facing: -this.facing, id: 'mlmir' + this.attackId, label: 'REFLECTION' } });
    }
  }
  /** Her reflection breaks (its time ran out, or a new one replaced it): glass shards. */
  mlShatter(loud) {
    const W = this.mlMir; if (!W) return;
    this.mlMir = null;
    this.mlGlass = { x: W.x, y: W.y, at: this.age };
    if (loud && !this.match.demo) sfx('glitch', 0.25, 2.4);
    for (let i = 0; i < 10; i++) this.match.particles.push({ x: W.x + (Math.random() - 0.5) * 16, y: W.y - 10 - Math.random() * 44, vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 22, color: i % 2 ? 0xffffff : (this.pal.accent ?? 0xc8b4ff), size: 2, grav: 0.15 });
  }
  /** VEIL's aim while she charges: the stick's way (kept while it's let go; never more than a little downward); the CPU
   *  aims up and back toward the middle of the stage. */
  mlVeilAim(c) {
    let dx, dy;
    if (this.isCpu) { dx = Math.abs(this.x) > 60 ? -Math.sign(this.x) * 0.6 : 0; dy = -1; }
    else { dx = c ? c.x : 0; dy = c ? c.y : 0; if (Math.hypot(dx, dy) < 0.3) return; }
    if (dy > 0.25) dy = 0.25;
    const len = Math.hypot(dx, dy) || 1;
    this.mlAim = { x: dx / len, y: dy / len };
  }
  /** How charged VEIL is (0..1). */
  mlVeilK(m) { return Math.min(1, (this.mlCh || 0) / m.maxCharge); }

  /** Opens one of her doors at (x, y): 'stand' = a tall door standing up, 'floor' = one lying under her feet, 'mirror' =
   *  an oval hand mirror of light. */
  mlDoor(x, y, kind, life) { (this.mlDoors = this.mlDoors || []).push({ x, y, kind, life, t: 0, F: this.facing }); }

  /** Her theme follows CRESCENDO: its third-movement layer while CRESCENDO plays (only if her theme is what's playing). */
  mlMusic() {
    const d = this.def, now = nowPlaying(), want = this.mlCresc() ? d.musicIII : d.music;
    if (this.match.demo || !want || !musicExists(want) || (now !== d.music && now !== d.musicIII) || now === want) return;
    playMusic(this.match, want);
  }

  // ------------------------------------------------------------------ THE MELODY: her songs
  /** Sings `song` (its phrase was just played): the song's name in Japanese and English, its notes ringing, and what
   *  it does. */
  mlSing(song) {
    const M = this.match, R = this.mlRamps();
    if (!this.alive || this.state === 'respawn') return;
    this.mlSongFx = { song, at: this.age, x: this.x, y: this.y - 40 };
    this.mlVoice().say(song.jp + '。', song.name + '!');
    song.notes.split('').forEach((k, i) => this.mlLater(i * 5, () => sfx('ding', 0.4, 1 + NOTE[k][2] * 0.19)));
    sfx('limitready', 0.45, 1.3); this.mlFlash(this.x, this.y - 40, R.pale, 1.4); M.shake(3, 6);
    const near = (r) => foesOf(this).filter((o) => o.alive && o.state !== 'respawn' && Math.hypot(o.x - this.x, (o.y - this.y) * 1.3) < r);
    if (song.id === 'lullaby') {                                                              // everyone near falls asleep
      for (const o of near(song.r)) { if (o.state === 'limit' || o.state === 'grabbed' || o.state === 'seized') continue; o.setState('dizzy'); o.t = Math.max(0, 150 - song.sleep); o.lx = o.ly = o.vx = 0; o.mlSleep = { by: this.slot, until: this.age + song.sleep }; }
    } else if (song.id === 'crescendo') {
      this.mlCrescUntil = this.age + song.time; this.mlMusic();
    } else if (song.id === 'requiem') {                                                       // pillars of sound walk along the floor ahead
      const F = this.facing, x0 = this.x, y0 = this.grounded ? this.y : this.y + 30;
      for (let i = 0; i < song.n; i++) this.mlLater(i * song.every, () => this.mlPillar(x0 + F * (song.first + i * song.step), y0, song, i));
    } else if (song.id === 'hymn') {
      if (M.mode === 'stamina') this.hp = Math.min(this.maxHp, this.hp + song.heal); else this.percent = Math.max(0, this.percent - song.heal);
      this.mlHymn = this.age + song.time; M.popText(this, '-' + song.heal + '%', '#ffe8a0');
    } else if (song.id === 'dissonance') {
      for (const o of near(song.r)) o.mlOut = { by: this.slot, until: this.age + song.time };
    }
  }
  /** REQUIEM: one pillar of sound up out of the floor at x. */
  mlPillar(x, y, song, i) {
    const M = this.match;
    M.limitHits.push({ t: 0, hb: { x1: x - song.w / 2, x2: x + song.w / 2, y1: y - song.h, y2: y, h: song.hit, owner: this, facing: this.facing, id: 'mlreq' + this.age + ':' + i, label: 'REQUIEM' } });
    (this.mlPillars = this.mlPillars || []).push({ x, y, at: this.age, h: song.h });
    this.mlFlash(x, y - 30, this.mlRamps().main, 1); sfx('bighit', 0.35, 1.2 + i * 0.1); M.shake(3, 4);
  }
  /** HYMN: hits land but don't make her flinch (asked by fighterLastSeen's armoured() with the hit). */
  mlArmoured(hb) { return !!hb && (this.mlHymn || 0) > this.age; }

  // ------------------------------------------------------------------ hooks
  /** Every frame: CRESCENDO's speed (and its music ending), her rings, her queue, her doors, her reflection, her voice. */
  melodieTick() {
    if (this.grounded || this.state === 'ledge' || this.state === 'respawn') this.mlDoorUsed = false;
    if (this.state === 'respawn') { this.mlCrescUntil = 0; this.mlHymn = 0; }
    const cr = this.mlCresc(); this.demonSpeed = cr ? this.mlSongDef('crescendo').speed : 1;
    if (this.mlWasCresc && !cr) this.mlMusic();
    this.mlWasCresc = cr;
    if (this.mlQ && this.mlQ.length) { for (const q of this.mlQ) if (this.age >= q.at) { q.done = true; q.fn(); } this.mlQ = this.mlQ.filter((q) => !q.done); }
    if (this.mlDoors) { for (const d of this.mlDoors) d.t++; this.mlDoors = this.mlDoors.filter((d) => d.t < d.life); }
    if (this.mlPillars) this.mlPillars = this.mlPillars.filter((p) => this.age - p.at < 26);
    if (this.mlBursts) this.mlBursts = this.mlBursts.filter((b) => this.age - b.at < 24);
    if (this.state === 'run' && this.mlFlies() && this.age % 2 === 0) this.mlJet(this.facing, 0.8);   // IRON FLIGHT's thrusters
    if (this.skewered && this.state !== 'attack') this.mlUnpin();                       // knocked out of IMPALE: they drop
    this.mlRingStep();
    this.mlMirrorStep();
    if (this.mlMoon()) this.mlKeysStep();
    this.mlNocturneStep();
    if (this.state !== 'limit' && this.mlSym) this.mlSymphonyEnd();
    this.mlVoice().step();
  }
  /** Is she wearing MOONLIGHT (skins.js `vfx.mlAura: 'moon'`)? */
  mlMoon() { return !!(this.vfx && this.vfx.mlAura === 'moon'); }
  /** MOONLIGHT: the key of light under her lights as she moves over it (and every few keys one sounds, softly, a
   *  pentatonic step picked by where the key is). */
  mlKeysStep() {
    if (!this.grounded || Math.abs(this.vx) < 0.6 || this.state === 'respawn') return;
    const key = Math.floor(this.x / MOON_KEYS.w);
    if (key === this.mlLastKey) return;
    this.mlLastKey = key; (this.mlLit = this.mlLit || new Map()).set(key, this.age);
    for (const [k2, at] of this.mlLit) if (this.age - at > MOON_KEYS.life) this.mlLit.delete(k2);
    if (!this.match.demo && ((key % MOON_KEYS.every) + MOON_KEYS.every) % MOON_KEYS.every === 0) sfx('piano', 0.07, 2 ** ([0, 2, 4, 7, 9, 12, 14][((key % 7) + 7) % 7] / 12));
  }
  /** MOONLIGHT's KO, NOCTURNE: the screen sinks into midnight blue, a great crescent moon rises, stars come out, a
   *  falling piano chord, and FIN. with a good night to whoever fell (drawn on the HUD layer by mlNocturneStep). */
  mlNocturne(victim) {
    const M = this.match;
    if (!this.mlNoc || !this.mlNoc.g.scene) {
      const g = M.add.graphics().setDepth(43); M.addUI(g);
      const fin = M.add.text(320, 168, 'FIN.', { fontFamily: FONT, fontSize: '30px', color: '#ffffff', stroke: '#0c1030', strokeThickness: 8 }).setOrigin(0.5).setDepth(44).setVisible(false);
      const sub = M.add.text(320, 198, '', { fontFamily: FONT, fontSize: '10px', color: '#bcd4ff', stroke: '#0c1030', strokeThickness: 4 }).setOrigin(0.5).setDepth(44).setVisible(false);
      M.addUI(fin); M.addUI(sub); this.mlNoc = { g, fin, sub };
    }
    const N = this.mlNoc; N.t = 0; N.sub.setText('GOOD NIGHT, ' + String((victim.def && victim.def.name) || '').toUpperCase());
    MOON_KO.chord.forEach((n, i) => this.mlLater(i * 6, () => sfx('piano', 0.5 - i * 0.05, 2 ** (n / 12))));
    M.shake(5, 8);
  }
  /** One frame of NOCTURNE: the blue wash, the moon rising into place with its glow, stars, the text, then it fades. */
  mlNocturneStep() {
    const N = this.mlNoc; if (!N || N.t === undefined || N.t > MOON_KO.len) return;
    const g = N.g, t = ++N.t; g.clear();
    if (t > MOON_KO.len) { N.fin.setVisible(false); N.sub.setVisible(false); return; }
    const fade = Math.min(1, t / 10) * Math.max(0, 1 - Math.max(0, t - (MOON_KO.len - 35)) / 35), q = Math.min(1, t / MOON_KO.rise), e = 1 - (1 - q) ** 3;
    g.fillStyle(0x0c1240, 0.42 * fade); g.fillRect(0, 0, 640, 360);
    const mx = 470, my = 230 - 140 * e, R = 34;
    for (let r = 3; r >= 1; r--) { g.fillStyle(0xbcd4ff, 0.06 * r * fade); g.fillCircle(mx, my, R + r * 12); }
    const cres = (r, ox, oy) => {                                                               // the crescent: the outer arc, back along a smaller offset arc
      const pts = [];
      for (let i = 0; i <= 24; i++) { const a = (60 + 240 * i / 24) * RAD; pts.push({ x: mx + Math.cos(a) * r, y: my + Math.sin(a) * r }); }
      for (let i = 24; i >= 0; i--) { const a = (78 + 204 * i / 24) * RAD; pts.push({ x: mx + ox + Math.cos(a) * r * 0.82, y: my + oy + Math.sin(a) * r * 0.82 }); }
      return pts;
    };
    g.fillStyle(0xfffbe6, 0.95 * fade); g.fillPoints(cres(R, 12, -6), true);
    g.fillStyle(0xf4e8b8, 0.9 * fade); g.fillPoints(cres(R - 3, 15, -7).map((p) => ({ x: p.x - 4, y: p.y + 2 })), true);
    g.fillStyle(0xffffff, 0.9 * fade); g.fillPoints(cres(R, 12, -6).slice(4, 16).map((p) => ({ x: p.x + (mx - p.x) * 0.08, y: p.y + (my - p.y) * 0.08 })).concat(cres(R, 12, -6).slice(4, 16).reverse()), true);
    for (let i = 0; i < 26; i++) {                                                             // stars coming out one by one
      if (t < 6 + i * 2) continue;
      const x = (i * 97) % 620 + 10, y = (i * 53) % 170 + 8, tw = 0.5 + 0.5 * Math.sin(t * 0.2 + i), s = i % 4 === 0 ? 2 : 1;
      g.fillStyle(i % 3 ? 0xffffff : 0xbcd4ff, fade * tw); g.fillRect(x, y - s, 1, 2 * s + 1); g.fillRect(x - s, y, 2 * s + 1, 1);
    }
    for (let i = 0; i < 4; i++) {                                                              // notes drifting up off the moon
      const k = ((t + i * 18) % 70) / 70, x = mx - 40 - i * 22 + Math.sin(k * 6 + i) * 6, y = my + 30 - k * 90;
      g.fillStyle(0xffffff, fade * Math.sin(k * Math.PI)); g.fillRect(x, y, 3, 2); g.fillRect(x + 2, y - 6, 1, 6); g.fillRect(x + 3, y - 6, 2, 1);
    }
    N.fin.setVisible(t > 18).setAlpha(fade).setScale(t < 26 ? 1.5 - (t - 18) * 0.0625 : 1);
    N.sub.setVisible(t > 30).setAlpha(fade);
  }
  /** Does her run fly (IRON FLIGHT)? Every look but SERAPH's glide and ASTRAL's seated drift, which keep their own. */
  mlFlies() { const a = this.vfx && this.vfx.mlAura; return a !== 'feather' && a !== 'star'; }
  /** Her hits land harder in CRESCENDO, and on anyone she's put out of tune (DISSONANCE). */
  melodieBonus(t) {
    let d = this.mlCresc() ? this.mlSongDef('crescendo').dmg : 1;
    if (t && t.mlOut && t.mlOut.by === this.slot && t.mlOut.until > this.age) d *= this.mlSongDef('dissonance').dmg;
    return d !== 1 ? { dmg: d, kb: 1 } : null;
  }
  /** A hit landed: a note of the scale sung, her combo counted, and a RESONATING foe rings out (RESONANCE). */
  melodieLanded(t, hb) {
    const M = this.match;
    const C = t.mlCombo && t.mlCombo.by === this.slot && this.age - t.mlCombo.at <= COMBO_GAP ? t.mlCombo : (t.mlCombo = { by: this.slot, n: 0, at: 0 });
    C.n++; C.at = this.age;
    const c = t.center(), note = SCALE[(C.n - 1) % SCALE.length];
    const id = String(hb.id || ''), res = t.mlRes && t.mlRes.by === this.slot && t.mlRes.until > this.age && !id.startsWith('mlres') && !id.startsWith('mlring');
    if (res) {                                                                                  // it rings out: a second hit, a burst of sound
      t.mlRes = null; const m = this.mlB().neutralB;
      this.mlLater(3, () => { if (t.alive && t.state !== 'respawn') M.applyHit(t, { h: m.ring, owner: this, facing: Math.sign(t.x - this.x) || this.facing, id: 'mlring' + this.age + ':' + t.slot, label: 'RESONANCE' }, this.x); });
      (this.mlBursts = this.mlBursts || []).push({ x: c.x, y: c.y, at: this.age });
      this.mlFlash(c.x, c.y, this.mlRamps().pale, 1.3); sfx('glass', 0.5, 1.2); sfx('ding', 0.4, 2.0);
      if (this.state !== 'limit') this.mlSay(ML_LINES.ring, true);
    }
    if (this.state === 'limit') return;                                                         // (SYMPHONY says its own lines)
    this.mlVoice().pop(note[0], note[1], c.x + 14, c.y - 18);
    if (!M.demo && this.mlMoon()) sfx('piano', 0.34, 2 ** (MOON_SCALE[(C.n - 1) % MOON_SCALE.length] / 12));   // (MOONLIGHT: the piano, up the scale)
    else if (!M.demo) sfx('ding', 0.18, 1 + ((C.n - 1) % 7) * 0.12);                           // (the note, climbing the scale)
    if (res) return;
    if (ML_LINES.combo[C.n]) this.mlSay(ML_LINES.combo[C.n]);
    else if (hb.h && hb.h.dmg >= 12) this.mlSay(ML_LINES.big);
  }
  /** FERMATA caught a hit (from counterHit): no damage. A projectile comes back at whoever threw it as one of her eyes;
   *  whoever struck her is STUNNED and pushed back. */
  melodieCounter(hb) {
    const M = this.match, m = this.def.moves.downB, src = hb.owner, R = this.mlRamps();
    this.invincible = Math.max(this.invincible, 12);
    if (hb.projectile) {
      const p = hb.projectile; p.kill();
      const a = src ? Math.atan2(src.y - 30 - p.y, src.x - p.x) : (this.facing > 0 ? 0 : Math.PI), E = FERMATA_EYE;
      const s = spawnShot(M, this, { x: p.x, y: p.y, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, life: 60, solid: false, name: 'FERMATA', w: E.r * 2, h: E.r * 2,
        hit: { dmg: E.dmg, angle: E.angle, base: E.base, growth: E.growth }, draw: (g, q) => this.mlDrawEye(g, q.x, q.y, E.r, Math.atan2(q.vy, q.vx), q.t, 1) });
      s.hitId = 'mlback' + this.age;
    } else if (src && src !== this && src.alive) {
      src.setState('dizzy'); src.t = Math.max(0, 150 - m.stun); src.vx = Math.sign(src.x - this.x || 1) * m.push; src.silhouette = 10;
      this.mlStunned = { o: src, until: this.age + m.stun };
    }
    this.mlFlash(this.x + this.facing * 14, this.y - 32, R.pale, 1.2); M.shake(4, 4);
    sfx('shield', 0.9, 2.0); sfx('ding', 0.5, 1.5);
    this.mlSay(ML_LINES.stunned);
  }
  /** She KO'd someone: GOOD NIGHT. */
  melodieKO(victim) { if (victim !== this) { this.mlSay(ML_LINES.ko); if (this.mlMoon()) this.mlNocturne(victim); } }

  // ------------------------------------------------------------------ drawing
  /** A world layer over the fighters (her doors' light, the FINALE's pillars). */
  mlTopLayer() {
    const M = this.match;
    if (!this.mlTopG || !this.mlTopG.scene) { this.mlTopG = M.add.graphics().setDepth(5.6); M.addWorld(this.mlTopG); }
    return this.mlTopG;
  }
  /** What's drawn round her: her songs (CRESCENDO's notes, HYMN's shell, the song being sung, REQUIEM's pillars), her
   *  rings of sound and the marks on foes (RESONATING, asleep, out of tune), her reflection, her glyph aura, her doors,
   *  the FERMATA crescent, stars over whoever she stunned, her vanishing in VEIL; and SYMPHONY NO. 0. */
  drawMelodie(g, spr) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, f = this.anim || 0;
    const T = this.mlTopLayer(); T.clear();
    this.mlDrawSongs(g, T, f);
    for (const d of this.mlDoors || []) this.mlDrawDoor(T, d);
    this.mlDrawMirror(g, spr);
    this.mlDrawAura(g);
    if (this.state === 'run' && this.mlFlies()) {                                               // IRON FLIGHT: thruster flames off her soles and palms, a glow on the floor
      const F = this.facing, fl = 0.7 + 0.3 * Math.sin(this.age * 1.3), B = this.fxBack || g;
      B.fillStyle(P.mid, 0.18); B.fillEllipse(this.x - F * 10, this.y, 44, 7); B.fillStyle(0xffffff, 0.1); B.fillEllipse(this.x - F * 10, this.y, 22, 4);
      for (const [dx, dy, len] of [[-22, -9, 14], [-24, -5, 12], [-6, -21, 8]]) {
        const x = this.x + F * dx, y = this.y + dy;
        g.fillStyle(acc, 0.45 * fl); g.fillTriangle(x, y - 2.5, x, y + 2.5, x - F * len * fl, y);
        g.fillStyle(0xffffff, 0.85); g.fillTriangle(x, y - 1.2, x, y + 1.2, x - F * len * 0.5 * fl, y);
      }
    }
    const st = this.state === 'attack' && this.def.moves[this.moveName];
    if (st && this.moveName === 'downB' && this.t <= st.counterWin[1] + 4) {                    // FERMATA: the crescent of light round her
      const k = Math.min(1, this.t / 4), a0 = this.facing > 0 ? -70 : 110, a1 = this.facing > 0 ? 70 : 250, cx = this.x + this.facing * 4, cy = this.y - 30;
      g.lineStyle(6, P.mid, 0.3 * k); g.beginPath(); g.arc(cx, cy, 30, a0 * RAD, a1 * RAD); g.strokePath();
      g.lineStyle(2, 0xffffff, 0.9 * k); g.beginPath(); g.arc(cx, cy, 30, a0 * RAD, a1 * RAD); g.strokePath(); g.lineStyle(0);
    }
    if (this.mlStunned && this.age < this.mlStunned.until && this.mlStunned.o.state === 'dizzy') {   // stars round whoever FERMATA stunned
      const o = this.mlStunned.o, hy = o.y - (o.def.headTop || 56) - 4;
      for (let i = 0; i < 3; i++) { const a = f * 0.15 + i * 2.1; const sx = o.x + Math.cos(a) * 12, sy = hy + Math.sin(a) * 4; g.fillStyle(i % 2 ? 0xffffff : acc, 1); g.fillRect(sx - 1, sy - 3, 2, 6); g.fillRect(sx - 3, sy - 1, 6, 2); }
    }
    const hid = st && this.moveName === 'upb' && this.t >= st.sinkAt && this.t < st.outAt;   // VEIL: gone through the door
    if (hid || this.mlHid) { spr.setAlpha(hid ? 0 : 1); this.mlHid = hid; }
    if (st && this.moveName === 'upb' && this.t <= st.chargeAt && this.mlAim) this.mlDrawVeilAim(T, st);
    if (st && this.moveName === 'neutralB' && this.t <= st.chargeAt && this.mlResCh) {          // RESONANCE charging: the blade humming
      const k = Math.min(1, this.mlResCh / st.maxCharge), r = 8 + 6 * k + Math.sin(this.age * 0.8) * 1.5;
      g.lineStyle(1, acc, 0.6 + 0.3 * k); g.strokeCircle(this.x + this.facing * 12, this.y - 44, r); g.strokeCircle(this.x + this.facing * 12, this.y - 44, r * 0.6); g.lineStyle(0);
    }
    if (this.state === 'limit' && this.mlSym) this.drawSymphony(g, T, this.def.limit, this.mlSym);
    else if (this.showSky) this.showSky.clear();
  }
  /** The melody's effects: CRESCENDO (notes circling her), HYMN (a gold shell round her), the song just sung (a
   *  stave wheeling round her with its three notes), REQUIEM's pillars, her rings of sound and the bursts where a
   *  RESONATING foe rang out, and the marks on foes - RESONATING (sound waves either side), asleep (Z's), out of tune (a
   *  cracked flat sign). */
  mlDrawSongs(g, T, f) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, live = this.state !== 'respawn' && this.alive;
    const note = (G, x, y, a, c = 0xffffff) => { G.fillStyle(c, a); G.fillEllipse(x, y, 5, 4); G.fillRect(x + 1.5, y - 9, 1, 9); G.fillRect(x + 2, y - 9, 3, 1); G.fillRect(x + 4, y - 8, 1, 2); };
    if (live && this.mlCresc()) {
      const left = (this.mlCrescUntil - this.age) / this.mlSongDef('crescendo').time;
      g.fillStyle(P.mid, 0.1 + 0.04 * Math.sin(f * 0.25)); g.fillCircle(this.x, this.y - 32, 30);
      for (let i = 0; i < 3; i++) { const a = this.age * 0.06 + i * 2.09; note(g, this.x + Math.cos(a) * 26, this.y - 34 + Math.sin(a) * 12, left < 0.2 && this.age % 8 < 4 ? 0.4 : 0.9, i % 2 ? acc : 0xffffff); }
    }
    if (live && (this.mlHymn || 0) > this.age) {
      const pulse = 0.25 + 0.12 * Math.sin(this.age * 0.2);
      g.lineStyle(2, 0xffe8a0, pulse + 0.3); g.strokeEllipse(this.x, this.y - 30, 44, 66); g.lineStyle(1, 0xffffff, pulse); g.strokeEllipse(this.x, this.y - 30, 38, 58); g.lineStyle(0);
      g.fillStyle(0xffe8a0, 0.06); g.fillEllipse(this.x, this.y - 30, 44, 66);
    }
    const SF = this.mlSongFx;
    if (SF && this.age - SF.at < 46) {                                                         // the song just sung: a stave wheeling round her
      const k = (this.age - SF.at) / 46, a0 = k * 2.4, r = 34 + 30 * k, al = 1 - k;
      for (let j = 0; j < 5; j++) { T.lineStyle(1, j === 2 ? 0xffffff : acc, al * 0.8); T.beginPath(); T.arc(this.x, this.y - 36, r + j * 3, a0, a0 + 2.6); T.strokePath(); }
      T.lineStyle(0);
      SF.song.notes.split('').forEach((nk, i) => { const a = a0 + 0.5 + i * 0.8, rr = r + NOTE[nk][2] * 3; note(T, this.x + Math.cos(a) * rr, this.y - 36 + Math.sin(a) * rr, al); });
    }
    for (const p of this.mlPillars || []) {                                                     // REQUIEM: pillars of sound
      const k = (this.age - p.at) / 26, a = 1 - k, hh = p.h * Math.min(1, k * 5);
      T.fillStyle(P.mid, 0.35 * a); T.fillRect(p.x - 15, p.y - hh, 30, hh);
      T.fillStyle(0xffffff, 0.85 * a); T.fillRect(p.x - 3, p.y - hh, 6, hh);
      for (let j = 0; j < 5; j++) { T.fillStyle(acc, 0.7 * a); T.fillRect(p.x - 15, p.y - hh * 0.4 - j * 5, 30, 1); }
      for (let j = 0; j < 3; j++) note(T, p.x - 8 + j * 7, p.y - ((this.age * 3 + j * 25) % Math.max(1, hh)), a);
      T.lineStyle(2, acc, a); T.strokeEllipse(p.x, p.y, 50 * (0.6 + k), 10 * (0.6 + k)); T.lineStyle(0);
    }
    const m = this.mlB().neutralB;
    for (const R of this.mlRings || []) {                                                       // RESONANCE: the ring of sound
      const rad = R.r * Math.min(1, R.t / m.grow), a = R.t < m.grow ? 1 : 1 - (R.t - m.grow) / 10, ry = rad / 1.2;
      T.lineStyle(4, P.mid, 0.3 * a); T.strokeEllipse(R.x, R.y, rad * 2, ry * 2);
      T.lineStyle(1, 0xffffff, 0.9 * a); T.strokeEllipse(R.x, R.y, rad * 2, ry * 2); T.strokeEllipse(R.x, R.y, rad * 1.7, ry * 1.7);
      T.lineStyle(0);
      for (let i = 0; i < 6; i++) { const q = i * 1.047 + R.t * 0.05; note(T, R.x + Math.cos(q) * rad, R.y + Math.sin(q) * ry, a * (R.mir ? 0.6 : 1), i % 2 ? acc : 0xffffff); }
    }
    for (const b of this.mlBursts || []) {                                                      // a RESONATING foe rang out
      const k = (this.age - b.at) / 24;
      for (let j = 0; j < 3; j++) { T.lineStyle(2 - j * 0.5, j ? acc : 0xffffff, 1 - k); T.strokeCircle(b.x, b.y, 8 + (40 + j * 10) * k); }
      T.lineStyle(0);
    }
    for (const o of foesOf(this)) {                                                             // marks on foes
      if (!o.alive || o.state === 'respawn') continue;
      const c = o.center(), hy = o.y - (o.def.headTop || 56) - 6;
      if (o.mlRes && o.mlRes.by === this.slot && o.mlRes.until > this.age) {
        const w = 3 + (this.age % 12) / 3;
        for (const sd of [-1, 1]) for (let j = 0; j < 2; j++) { g.lineStyle(1, j ? acc : 0xffffff, 0.8 - j * 0.3); g.beginPath(); g.arc(c.x + sd * (14 + j * 4 + w), c.y, 6 + j * 2, sd > 0 ? -0.8 : Math.PI - 0.8, sd > 0 ? 0.8 : Math.PI + 0.8); g.strokePath(); }
        g.lineStyle(0);
      }
      if (o.mlSleep && o.mlSleep.by === this.slot && o.mlSleep.until > this.age && o.state === 'dizzy') {
        for (let j = 0; j < 3; j++) {
          const ph = ((this.age + j * 14) % 42) / 42, zx = o.x + 8 + j * 5 + ph * 6, zy = hy - ph * 18, s2 = 2 + j, al = Math.sin(ph * Math.PI);
          g.lineStyle(1, 0xffffff, al); g.lineBetween(zx, zy, zx + s2, zy); g.lineBetween(zx + s2, zy, zx, zy + s2); g.lineBetween(zx, zy + s2, zx + s2, zy + s2);
        }
        g.lineStyle(0);
      }
      if (o.mlOut && o.mlOut.by === this.slot && o.mlOut.until > this.age) {                     // out of tune: a cracked flat over them
        const x = o.x + Math.sin(this.age * 0.9) * 1.5, y = hy - 6;
        g.lineStyle(2, 0xff4a7a, 0.9); g.lineBetween(x - 2, y - 8, x - 2, y + 3); g.beginPath(); g.arc(x, y + 1, 2.5, -Math.PI / 2, Math.PI / 2); g.strokePath();
        g.lineStyle(1, 0xffffff, 0.8); g.lineBetween(x - 4, y - 4, x + 3, y - 1); g.lineStyle(0);
      }
    }
  }
  /** One of her doors: it opens (grows from a line), glows, and closes. 'stand' = an arched door standing up with an eye
   *  over it; 'floor' = an oval lying flat. */
  mlDrawDoor(g, d) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, k = Math.min(1, d.t / 6) * Math.min(1, (d.life - d.t) / 6);
    if (d.kind === 'mirror') {                                                                  // an oval mirror of light, its glass shining
      const w = 22 * k, h = 34 * k;
      g.fillStyle(P.mid, 0.2 * k); g.fillEllipse(d.x, d.y, w + 10, h + 10);
      g.fillStyle(0xdcd6f0, 0.55 * k); g.fillEllipse(d.x, d.y, w, h);
      g.lineStyle(2, acc, k); g.strokeEllipse(d.x, d.y, w, h); g.lineStyle(1, 0xffffff, k); g.strokeEllipse(d.x, d.y, w - 4, h - 4);
      const sh = ((d.t * 3) % 40) - 20;                                                         // a glint sweeping across the glass
      g.lineStyle(2, 0xffffff, 0.8 * k * Math.max(0, 1 - Math.abs(sh) / 20)); g.lineBetween(d.x + sh * 0.4 - 4, d.y - h * 0.3, d.x + sh * 0.4 + 4, d.y + h * 0.3); g.lineStyle(0);
      for (const s of [-1, 1]) { g.fillStyle(acc, k); g.fillRect(d.x - 1, d.y + s * (h / 2 + 3) - 1, 2, 2); }
      return;
    }
    if (d.kind === 'floor') {
      g.fillStyle(0x0c0820, 0.9 * k); g.fillEllipse(d.x, d.y, 40 * k, 8 * k);
      g.lineStyle(2, P.mid, k); g.strokeEllipse(d.x, d.y, 40 * k, 8 * k); g.lineStyle(1, 0xffffff, k); g.strokeEllipse(d.x, d.y, 34 * k, 6 * k); g.lineStyle(0);
      return;
    }
    const w = 20 * k, h = 48;
    g.fillStyle(P.mid, 0.18 * k); g.fillRect(d.x - w / 2 - 6, d.y - h / 2 - 6, w + 12, h + 12);
    g.fillStyle(0x0c0820, 0.95 * k); g.fillRect(d.x - w / 2, d.y - h / 2, w, h);
    g.lineStyle(2, P.mid, k); g.strokeRect(d.x - w / 2, d.y - h / 2, w, h);
    g.lineStyle(1, 0xffffff, k); g.strokeRect(d.x - w / 2 + 2, d.y - h / 2 + 2, Math.max(0, w - 4), h - 4); g.lineStyle(0);
    for (let i = 0; i < 4; i++) { g.fillStyle(acc, 0.6 * k); g.fillRect(d.x - 1, d.y - h / 2 + 8 + i * 10 + ((this.age + i * 3) % 10), 2, 3); }   // light drifting inside
    this.mlDrawEye(g, d.x, d.y - h / 2 - 7, 5, 0, d.t, k);
  }
  /** Her reflection: a copy of her sprite this frame, flipped round it, washed silver-lilac and see-through, a glint
   *  running down it; it flickers before it breaks. */
  mlDrawMirror(g, spr) {
    const W = this.mlMir, M = this.match;
    if (!W) { if (this.mlMirS && this.mlMirS.scene) this.mlMirS.setVisible(false); return; }
    if (!this.mlMirS || !this.mlMirS.scene) { this.mlMirS = M.add.image(0, 0, spr.texture.key); M.addWorld(this.mlMirS); }
    const age = this.age - W.at, left = W.life - age, a = Math.min(1, age / 6) * (left < 40 ? (left % 6 < 3 ? 0.35 : 0.7) : 0.7);
    this.mlMirS.setTexture(spr.texture.key, spr.frame.name).setOrigin(spr.originX, spr.originY).setFlipX(!spr.flipX).setScale(spr.scaleX, spr.scaleY)
      .setDepth(spr.depth - 0.1).setPosition(W.x - (spr.x - this.x), W.y + (spr.y - this.y)).setTint(0xd8d0ff).setAlpha(a).setVisible(true);
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, gy = W.y - 70 + ((this.age * 2) % 80);
    g.fillStyle(acc, 0.12 * a); g.fillEllipse(W.x, W.y - 1, 26, 5);
    g.fillStyle(0xffffff, 0.5 * a); g.fillRect(W.x - 9, gy, 18, 1);
    if (this.age % 5 === 0 && !M.demo) M.particles.push({ x: W.x + (Math.random() - 0.5) * 18, y: W.y - Math.random() * 56, vx: 0, vy: -0.4, life: 18, color: this.age % 10 ? acc : 0xffffff, size: 1, grav: 0 });
  }
  /** Her aura, by costume (skins.js `vfx.mlAura`): runes of light drifting up round her and a slow circle of runes on the
   *  floor under her (her own look), feathers of light falling round her (SERAPH), stars twinkling on and off round her
   *  (ASTRAL), notes of light rising off her and the keyboard of light under her (MOONLIGHT). More of them while
   *  CRESCENDO plays. */
  mlDrawAura(g) {
    if (this.state === 'respawn' || this.mlHid || !this.alive) return;
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, mv = this.mlCresc() ? 2 : 0, kind = (this.vfx && this.vfx.mlAura) || 'glyph', n = 4 + 2 * mv;
    for (let i = 0; i < n; i++) {
      const per = kind === 'feather' ? 110 : 90, ph = (this.age + i * Math.floor(per / n)) % per, k = ph / per, a = Math.sin(k * Math.PI) * 0.75;
      if (kind === 'feather') {                                                                // a feather of light, falling and rocking
        const x = this.x - this.facing * 6 + Math.sin(i * 2.1) * 20 + Math.sin(k * 9 + i) * 4, y = this.y - 74 + k * 76, tilt = Math.sin(k * 9 + i);
        g.fillStyle(i % 2 ? 0xffffff : acc, a); g.fillRect(Math.round(x), Math.round(y), 1, 4); g.fillRect(Math.round(x + tilt), Math.round(y) + 1, 1, 2);
        g.fillStyle(P.mid, a * 0.6); g.fillRect(Math.round(x - tilt), Math.round(y) + 2, 1, 2);
        continue;
      }
      if (kind === 'moon') {                                                                   // an eighth note of light rising and swaying
        const x = Math.round(this.x + Math.sin(i * 2.4) * 18 + Math.sin(k * 7 + i) * 3), y = Math.round(this.y - 10 - k * 66);
        g.fillStyle(i % 2 ? 0xffffff : acc, a); g.fillRect(x, y, 2, 2); g.fillRect(x + 1, y - 5, 1, 5); g.fillRect(x + 2, y - 5, 2, 1); g.fillRect(x + 3, y - 4, 1, 1);
        continue;
      }
      if (kind === 'star') {                                                                   // stars blinking on round her
        const ang = i * 2.4 + Math.floor((this.age + i * 30) / per) * 1.7, r = 18 + (i * 7) % 16;
        const x = Math.round(this.x + Math.cos(ang) * r), y = Math.round(this.y - 32 + Math.sin(ang) * r * 0.9), s = a > 0.5 ? 2 : 1;
        g.fillStyle(i % 3 ? 0xffffff : acc, a); g.fillRect(x, y - s, 1, 2 * s + 1); g.fillRect(x - s, y, 2 * s + 1, 1);
        continue;
      }
      const x = this.x + Math.sin(i * 2.4 + this.age * 0.02) * 16, y = this.y - 6 - k * 70;
      const glyph = GLYPHS[(i + Math.floor((this.age + i * 17) / per)) % GLYPHS.length];
      g.fillStyle(i % 3 ? acc : 0xffffff, a);
      for (let r = 0; r < 5; r++) for (let c2 = 0; c2 < 5; c2++) if (glyph[r] >> (4 - c2) & 1) g.fillRect(Math.round(x) - 2 + c2, Math.round(y) - 2 + r, 1, 1);
    }
    if (kind === 'moon' && this.grounded) this.mlDrawKeys(g, this.fxBack || g, acc);
    if (kind === 'glyph' && this.grounded) {                                                    // her circle of runes on the floor
      const B = this.fxBack || g, rx = 22 + 3 * mv, ry = 5, a0 = this.age * 0.015;                     // (behind her)
      B.lineStyle(1, acc, 0.35); B.strokeEllipse(this.x, this.y, rx * 2, ry * 2); B.lineStyle(1, P.mid, 0.25); B.strokeEllipse(this.x, this.y, rx * 1.5, ry * 1.5); B.lineStyle(0);
      for (let i = 0; i < 8; i++) { const t = a0 + i * Math.PI / 4; B.fillStyle(i % 2 ? acc : 0xffffff, 0.5); B.fillRect(Math.round(this.x + Math.cos(t) * rx) - 1, Math.round(this.y + Math.sin(t) * ry), 2, 1); }
    }
  }
  /** MOONLIGHT: a keyboard of light laid along the floor under her, fading out either side; the keys she has just
   *  passed are lit, a beam rising off each and fading as the key cools. */
  mlDrawKeys(g, B, acc) {
    const W = MOON_KEYS.w, S = MOON_KEYS.span, k0 = Math.floor((this.x - S) / W), k1 = Math.floor((this.x + S) / W), y = this.y - 1;
    for (let key = k0; key <= k1; key++) {
      const x = key * W, d = Math.abs(x + W / 2 - this.x) / S; if (d >= 1) continue;
      const a = (1 - d * d) * 0.85, lit = this.mlLit && this.mlLit.get(key), L = lit !== undefined ? Math.max(0, 1 - (this.age - lit) / MOON_KEYS.life) : 0;
      g.fillStyle(0x0c1030, a * 0.8); g.fillRect(x, y, W, 6);                                     // the case under the keys
      g.fillStyle(L > 0 ? 0xffffff : 0xe8eefc, a * (0.7 + 0.3 * L)); g.fillRect(x + 1, y, W - 1, 5);   // the white key
      if (L > 0) { g.fillStyle(acc, 0.7 * L); g.fillRect(x + 1, y + 3, W - 1, 2); }
      if ([0, 1, 3, 4, 5].includes(((key % 7) + 7) % 7)) { g.fillStyle(0x0a0a1a, a); g.fillRect(x + W - 2, y, 3, 3); }   // a black key on the seam
      if (L > 0) { B.fillStyle(acc, 0.3 * L); B.fillRect(x + 1, y - 26 * L, W - 1, 26 * L); B.fillStyle(0xffffff, 0.45 * L); B.fillRect(x + 3, y - 16 * L, 2, 16 * L); }
    }
  }
  /** VEIL charging: a dotted line the way she aims, as long as the jump will be, a ghost of the door at its end, and a
   *  ring round her filling with the charge. */
  mlDrawVeilAim(g, m) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, k = this.mlVeilK(m), A = this.mlAim, d = m.dist[0] + (m.dist[1] - m.dist[0]) * k;
    const x0 = this.x, y0 = this.y - 30, x1 = x0 + A.x * d, y1 = y0 + A.y * d;
    for (let s = 10; s < d; s += 8) { const x = Math.round(x0 + A.x * (s + this.age % 8)), y = Math.round(y0 + A.y * (s + this.age % 8)); g.fillStyle(P.mid, 0.6); g.fillRect(x - 2, y - 2, 4, 4); g.fillStyle(0xffffff, 0.95); g.fillRect(x - 1, y - 1, 2, 2); }
    g.lineStyle(1, 0xffffff, 0.5 + 0.3 * Math.sin(this.age * 0.4)); g.strokeEllipse(x1, y1, 18, 30); g.lineStyle(0);
    g.fillStyle(P.mid, 0.15); g.fillEllipse(x1, y1, 18, 30);
    g.lineStyle(2, acc, 0.9); g.beginPath(); g.arc(x0, y0, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.strokePath(); g.lineStyle(0);
  }
  /** On her player plate: THE MELODY - a little stave with the notes she's played lately (by height: ド low .. ラ high),
   *  greyed out while she RESTs after a song; beside it the song the notes could still become and the note it needs
   *  next (or REST / CRESC); her reflection's time under it while one is out. */
  drawMelodieHud(g, x, y, frame) {
    const P = this.pal, acc = P.accent ?? 0xc8b4ff, bx = x + 62, by = y + 1, rest = (this.mlRest || 0) > this.age;
    g.fillStyle(0x000000, 0.7); g.fillRect(bx - 3, by - 1, 58, 11);
    for (let i = 0; i < 5; i++) { g.fillStyle(0x4a4068, 1); g.fillRect(bx, by + i * 2, 40, 1); }
    const gap = this.def.show.melody.gap, ph = (this.mlPhrase || []).filter((n) => this.age - n.at <= gap);
    ph.forEach((n, i) => {
      const h = NOTE[n.k][2], nx = bx + 5 + i * 12, ny = by + 7 - h * 2, fade = Math.max(0.35, 1 - (this.age - n.at) / gap);
      g.fillStyle(acc, fade); g.fillRect(nx, ny, 4, 2); g.fillRect(nx + 3, ny - 5, 1, 5);
    });
    if (rest) { const k = (this.mlRest - this.age) / this.def.show.melody.rest; g.fillStyle(0x0c0820, 0.6); g.fillRect(bx, by, 40, 9); g.fillStyle(acc, 0.9); g.fillRect(bx, by + 9, 40 * k, 1); }
    if (!this.mlHudT || !this.mlHudT.scene) { this.mlHudT = this.match.add.text(0, 0, '', { fontFamily: FONT, fontSize: '5px', color: '#ffffff', stroke: '#06040c', strokeThickness: 2 }).setOrigin(0, 0.5).setDepth(12); this.match.addUI(this.mlHudT); }
    const W = this.mlMir, mir = W ? Math.max(0, W.life - (this.age - W.at)) / W.life : 0;
    if (W) { g.fillStyle(0x2a2440, 1); g.fillRect(bx, by + 11, 40, 2); g.fillStyle(acc, 1); g.fillRect(bx, by + 11, 40 * mir, 2); }   // her reflection's time
    let label = '';
    if (rest) label = this.mlCresc() ? 'CRESC' : 'REST';
    else {
      const can = ph.length ? this.mlCanBe() : [];
      if (can.length) { const c = can[Math.floor(frame / 60) % can.length]; label = c.next + ':' + c.song.name; }
      else if (this.mlCresc()) label = 'CRESC';
    }
    this.mlHudT.setText(label).setPosition(bx + 42, by + 4).setVisible(!this.eliminated);
  }

  // ------------------------------------------------------------------ Limit: SYMPHONY NO. 0
  /** SYMPHONY NO. 0 (Limit, `type: 'symphony'`): the lights go down; five stave lines stretch across the stage at the
   *  height of everyone near her (they're held where they stand); a shadow orchestra rises along the bottom of the
   *  screen; she conducts `beats` beats - on each a note lands on everyone caught - and at `chordAt` every note on the
   *  stave flies into them: the final chord. */
  symphonyLimit(L) {
    const t = this.t, M = this.match;
    if (t === 1 || !this.mlSym) {
      const foes = foesOf(this).filter((o) => o.alive && o.state !== 'respawn' && Math.abs(o.x - this.x) < L.range.x && Math.abs(o.y - this.y) < L.range.y);
      this.mlSym = { foes, notes: [], white: 0, staveY: foes.length ? foes.reduce((a, o) => a + o.center().y, 0) / foes.length : this.y - 40 };
      sfx('limit', 0.8, 0.8); this.mlSay(ML_LINES.curtain);
    }
    const Z = this.mlSym; this.invincible = Math.max(this.invincible, 2); this.vx = 0; this.vy = Math.min(this.vy, 0);
    const alive = Z.foes.filter((o) => o.alive && o.state !== 'respawn');
    if (t >= L.holdAt && t < L.chordAt) for (const o of alive) { o.hitstop = Math.max(o.hitstop || 0, 2); o.lx = o.ly = o.vx = o.vy = 0; }
    if (t === L.orchestraAt) { sfx('rumble', 0.5, 0.7); }
    const i = (t - L.beatsAt) / L.every;
    if (t >= L.beatsAt && Number.isInteger(i) && i < L.beats) {                                // a beat: a note lands on everyone caught
      const tune = SYMPH_TUNE[i % SYMPH_TUNE.length];
      for (const o of alive) {
        M.applyHit(o, { h: L.beat, owner: this, facing: this.facing, id: 'mlsym' + this.slot + ':' + t + ':' + o.slot, pillar: true, label: 'SYMPHONY NO. 0' }, this.x);
        o.lx = o.ly = 0; const c = o.center();
        Z.notes.push({ x: c.x + (i - L.beats / 2) * 7, y: Z.staveY + 8 - tune * 3, at: t, o });
        this.mlFlash(c.x, c.y, i % 2 ? this.mlRamps().main : this.mlRamps().pale, 0.6);
      }
      if (!alive.length) Z.notes.push({ x: this.x + this.facing * (30 + i * 12), y: Z.staveY + 8 - tune * 3, at: t, o: null });
      sfx('ding', 0.45, 0.9 + tune * 0.12); if (i % 4 === 0) sfx('hit', 0.4, 0.8); M.shake(2, 3);
    }
    if (t === L.chordAt) {                                                                      // the final chord
      for (const o of alive) {
        M.applyHit(o, { h: L.chord, owner: this, facing: Math.sign(o.x - this.x) || this.facing, id: 'mlsymF' + this.slot + ':' + o.slot, pillar: true, label: 'SYMPHONY NO. 0' }, this.x);
        const c = o.center(); this.mlFlash(c.x, c.y, this.mlRamps().pale, 2.2);
      }
      Z.white = 16; sfx('bighit', 1, 0.5); sfx('glass', 0.8, 0.8); sfx('ding', 0.6, 0.7); M.shake(16, 22);
      this.mlSay(ML_LINES.end);
    }
    if (Z.white > 0) Z.white--;
    if (t >= L.frames) { this.mlSymphonyEnd(); this.invincible = 24; this.setState(this.grounded ? 'idle' : 'air'); }
  }
  /** SYMPHONY NO. 0 is over: its layers away. */
  mlSymphonyEnd() {
    this.mlSym = null; const U = this.mlSymU;
    if (U && U.g.scene) { U.g.clear(); U.o.clear(); U.jp.setVisible(false); U.en.setVisible(false); }
    if (this.showSky) this.showSky.clear();
  }
  /** SYMPHONY NO. 0's look: the dark, a spotlight on her, the stave across the stage with its clef and every note that
   *  has landed (they fly into the foes at the chord), the shadow orchestra rising along the bottom of the screen and
   *  bowing on the beat, the white, and the title. */
  drawSymphony(g, T, L, Z) {
    const t = this.t, M = this.match, P = this.pal, acc = P.accent ?? 0xc8b4ff;
    const k = Math.min(1, Math.max(0, (t - 2) / 10)) * (t > L.frames - 14 ? (L.frames - t) / 14 : 1);
    const sky = skyLayer(this); sky.clear(); sky.fillStyle(0x07050f, 0.92 * k); sky.fillRect(0, 0, 640, 360);
    if (!this.mlSymU || !this.mlSymU.g.scene) {
      const gg = M.add.graphics().setDepth(43); M.addUI(gg);
      const jp = M.add.text(320, 74, '交響曲 第零番', { fontFamily: JP_FONT, fontSize: '22px', fontStyle: 'bold', color: '#ffffff', stroke: '#' + (P.mid >>> 0).toString(16).padStart(6, '0'), strokeThickness: 6 }).setOrigin(0.5).setDepth(44).setVisible(false);
      const en = M.add.text(320, 94, 'SYMPHONY NO. 0', { fontFamily: FONT, fontSize: '8px', color: '#' + (acc >>> 0).toString(16).padStart(6, '0'), stroke: '#06040c', strokeThickness: 3 }).setOrigin(0.5, 0).setDepth(44).setVisible(false);
      const og = M.add.graphics().setDepth(9); M.addUI(og);                                    // (the orchestra: behind the player plates)
      M.addUI(jp, en); this.mlSymU = { g: gg, o: og, jp, en };
    }
    T.fillStyle(0xfff4d8, 0.1 * k); T.fillTriangle(this.x - 8, this.y - 320, this.x + 8, this.y - 320, this.x + 34, this.y); T.fillTriangle(this.x - 8, this.y - 320, this.x - 34, this.y, this.x + 34, this.y);   // the spotlight
    T.fillStyle(0xfff4d8, 0.16 * k); T.fillEllipse(this.x, this.y, 72, 12);
    if (t >= L.staveAt) {                                                                       // the stave across the stage
      const grow = Math.min(1, (t - L.staveAt) / 14), x0 = this.x - 340, x1 = x0 + 680 * grow, sy = Z.staveY, fly = t >= L.chordAt ? Math.min(1, (t - L.chordAt + 6) / 6) : 0;
      for (let j = 0; j < 5; j++) { T.fillStyle(j === 2 ? 0xffffff : acc, (0.75 - 0.6 * fly) * k); T.fillRect(x0, sy - 6 + j * 3, x1 - x0, 1); }
      T.lineStyle(2, 0xffffff, k * (1 - fly)); T.beginPath(); T.arc(x0 + 10, sy + 1, 4, 0.6, Math.PI * 2.2); T.strokePath(); T.lineBetween(x0 + 12, sy - 12, x0 + 9, sy + 10); T.lineStyle(0);   // a clef
      for (const n of Z.notes) {
        const pop = Math.min(1, (t - n.at) / 3), c = n.o ? n.o.center() : { x: n.x, y: n.y }, q = fly * fly;
        const x = n.x + (c.x - n.x) * q, y = n.y + (c.y - n.y) * q, s = 1 + (1 - pop) * 0.8;
        T.fillStyle(0xffffff, k); T.fillEllipse(x, y, 6 * s, 4.5 * s); T.fillRect(x + 2, y - 11, 1, 11);
        T.fillStyle(acc, k); T.fillRect(x + 2, y - 11, 4, 1); T.fillRect(x + 5, y - 10, 1, 3);
      }
    }
    const U = this.mlSymU.g, O = this.mlSymU.o; U.clear(); O.clear();
    if (t >= L.orchestraAt) {                                                                   // the shadow orchestra
      const rise = Math.min(1, (t - L.orchestraAt) / 18) * k, beat = t >= L.beatsAt ? ((t - L.beatsAt) % L.every) / L.every : 0;
      for (let i = 0; i < 7; i++) {
        const x = 46 + i * 91, base = 360 + 70 - 70 * rise, cello = i % 3 === 1, bow = Math.sin(beat * Math.PI) * 10 * (i % 2 ? 1 : -1);
        O.fillStyle(0x0a0614, 1); O.fillCircle(x, base - 58, 9); O.fillRect(x - 12, base - 48, 24, 48);
        if (cello) { O.fillEllipse(x + 4, base - 22, 22, 34); O.fillRect(x + 3, base - 60, 2, 26); }
        else { O.fillEllipse(x - 10, base - 50, 16, 9); }
        O.lineStyle(2, 0x0a0614, 1); O.lineBetween(cello ? x - 12 + bow : x - 4 + bow, cello ? base - 30 : base - 56, cello ? x + 18 + bow : x - 22 + bow, cello ? base - 18 : base - 44); O.lineStyle(0);
        O.lineStyle(1, P.mid, 0.6 * rise); O.strokeCircle(x, base - 58, 9); O.lineBetween(x - 12, base - 48, x + 12, base - 48); O.lineStyle(0);   // the stage light on their edges
      }
    }
    if (Z.white > 0) { U.fillStyle(0xffffff, Z.white / 16); U.fillRect(0, 0, 640, 360); }
    const show = t >= L.chordAt && t < L.frames - 4, a = Math.min(1, (t - L.chordAt) / 8);
    this.mlSymU.jp.setVisible(show).setAlpha(a); this.mlSymU.en.setVisible(show).setAlpha(a);
  }
}
