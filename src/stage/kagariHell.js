// THE BURNING CITY - when KAGARI puts on THE FOURTH MASK the rooftop's world goes to hell (methods copied onto
// KagariBossStage like the other KAGARI mixins; a clash throws). Drawing only - nothing here touches the fight.
//   `hellK` (0..1) eases toward `hellTo` in render; it fades in layers painted once over the night (`hellLayers`):
//   THE SKY (`paintHellSky`): blood-red bands down to a burning horizon, a BLACK ECLIPSE where the moon was (a black disk
//   in a ring of fire), ash clouds lit from below, the dead kaiju on the skyline glowing with embers;
//   THE CITY (`paintHellCity`): the same skyline as black, broken towers with windows burning orange.
//   Every frame (`drawHell`): the eclipse's corona licks, fire on the tower tops (they catch from the middle outward
//   after the mask goes on - `hellT`), smoke columns rolling up, the searchlights die, the rain turns to falling ash and
//   embers drift up past the roof (`drawHellFx`). ROKUJIN's death puts it out again (`hellTo` = 0).
import { sfx } from '../audio/sfx.js';

const lerp = (a, b, k) => a + (b - a) * k;
// the sky's bands top to bottom, the eclipse's place and size, the burning horizon
const HSKY = { bands: [0x070104, 0x12030a, 0x24060c, 0x3e0a10, 0x5e1210, 0x8a1e12, 0xb8361a, 0xe0602a], moon: { x: 150, y: -190, r: 54 }, top: -330, bot: 40 };
// the city: tower colours, burning windows, how quickly fire spreads outward from the middle once lit (px per frame)
const HCITY = { far: 0x14060a, mid: 0x0a0306, lit: [0xff7a2a, 0xffb04a, 0xff4a1a], spread: 6 };
// how fast the world turns (in the fight - the cutscene drives it itself), embers in front
const HELL = { ease: 0.02, embers: 46 };

/** THE BURNING CITY: the hellscape behind ROKUJIN. */
export class KagariHell {
  /** Adds the hell's layers over the night (faded out): `which` = 'sky' (after the sky) or 'city' (after the city). */
  hellLayers(which, bg) {
    const s = this.scene;
    if (which === 'sky') {
      this.hellSky = s.add.graphics().setScrollFactor(0.12).setPosition(320, 250).setAlpha(0); bg.push(this.hellSky); this.paintHellSky(this.hellSky);
      this.hellSkyFx = s.add.graphics().setScrollFactor(0.12).setPosition(320, 250); bg.push(this.hellSkyFx);
    } else {
      this.hellCity = s.add.graphics().setScrollFactor(0.3).setPosition(320, 270).setAlpha(0); bg.push(this.hellCity); this.paintHellCity(this.hellCity);
      this.hellFire = s.add.graphics().setScrollFactor(0.3).setPosition(320, 270); bg.push(this.hellFire);
    }
    this.hellK = this.hellK || 0; this.hellTo = this.hellTo || 0; this.hellT = this.hellT || 0;
  }
  /** Paints the hell sky once: red bands, the black eclipse in its ring of fire, ash clouds, the dead kaiju burning on the skyline. */
  paintHellSky(g) {
    const { bands, top, bot, moon: M } = HSKY;
    bands.forEach((c, i) => { g.fillStyle(c, 1); g.fillRect(-420, top + i * (bot - top) / bands.length, 840, (bot - top) / bands.length + 1); });
    for (let i = 8; i > 0; i--) { g.fillStyle(i % 2 ? 0xff5a1a : 0xffa030, 0.05 * i); g.fillCircle(M.x, M.y, M.r + i * 9); }
    g.fillStyle(0xffd080, 1); g.fillCircle(M.x, M.y, M.r + 3); g.fillStyle(0x000000, 1); g.fillCircle(M.x, M.y, M.r);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(M.x + M.r * 0.7, M.y - M.r * 0.7, 3);                       // the diamond-ring glint
    for (const [cx, cy, w] of [[60, -150, 260], [230, -236, 180], [-210, -120, 280], [-60, -260, 200], [-300, -200, 160]]) {   // ash clouds lit from below
      g.fillStyle(0x1a0608, 0.85); g.fillEllipse(cx, cy, w, 22); g.fillStyle(0x6a1a10, 0.6); g.fillEllipse(cx + 6, cy + 7, w * 0.8, 6);
    }
    g.fillStyle(0x0a0204, 1);                                                                // THE DEAD KAIJU, now smouldering
    g.fillEllipse(-210, 18, 300, 70);
    for (let i = 0; i < 9; i++) { const x = -330 + i * 28; g.fillTriangle(x, -6, x + 10, -46 - (i % 3) * 12 - Math.sin(i) * 8, x + 20, -6); }
    g.fillEllipse(-60, 6, 70, 40); g.fillTriangle(-40, -6, -10, -34, -24, 2);
    g.fillStyle(0xff5a1a, 0.9); g.fillCircle(-54, 0, 3);
    for (let i = 0; i < 14; i++) { g.fillStyle(i % 2 ? 0xff7a2a : 0xffc04a, 0.8); g.fillRect(-320 + i * 22, -4 - (i * 7) % 14, 2, 2); }
    g.fillStyle(0xff3a1a, 0.35); g.fillRect(-420, 10, 840, 30);                                   // the horizon on fire
  }
  /** Paints the burning city once: a skyline like the night's (same seed) as black broken towers with burning windows; remembers each tower's top for its fire. */
  paintHellCity(g) {
    let s = 9; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.hellTops = [];
    for (const [col, top, w0] of [[HCITY.far, -150, 26], [HCITY.mid, -110, 40]]) {
      let x = -460;
      while (x < 460) {
        const w = w0 + R() * w0, h = 60 + R() * (top < -120 ? 130 : 160);
        g.fillStyle(col, 1); g.fillRect(x, -h, w, h + 60);
        if (R() < 0.6) { g.fillStyle(col, 1);                                                 // a broken top: a jagged spire of what's left
          g.fillTriangle(x, -h, x + w * 0.4, -h - 10 - R() * 14, x + w * 0.6, -h); }
        if (R() < 0.3) g.fillRect(x + w / 2 - 1, -h - 16, 2, 16);
        for (let wy = -h + 6; wy < 40; wy += 7) for (let wx = x + 3; wx < x + w - 3; wx += 5) if (R() < 0.18) { g.fillStyle(HCITY.lit[Math.floor(R() * 3)], 0.55 + R() * 0.45); g.fillRect(wx, wy, 2, 3); }
        this.hellTops.push({ x: x + w / 2, y: -h, w, far: top < -120, seed: this.hellTops.length });
        x += w + 2;
      }
    }
    g.fillStyle(0xff4a1a, 0.18); g.fillRect(-460, -40, 920, 100);                              // the streets on fire below
    g.fillStyle(0xff8a2a, 0.12); g.fillRect(-460, 10, 920, 50);
  }
  /** Every frame: eases the world toward hell (or back), fades the layers, dims the searchlights, and draws the corona, the city's fires and the smoke. */
  drawHell(t) {
    if (!this.hellSky) return;
    if (!this.cut || this.cut.kind !== 'kaiju') this.hellK = lerp(this.hellK, this.hellTo, HELL.ease);
    if (Math.abs(this.hellK - this.hellTo) < 0.002) this.hellK = this.hellTo;
    const k = this.hellK; this.hellT = this.hellTo > 0 ? this.hellT + 1 : 0;
    this.hellSky.setAlpha(k); this.hellCity.setAlpha(k); this.lightG.setAlpha(1 - k);
    const sg = this.hellSkyFx, fg = this.hellFire; sg.clear(); fg.clear();
    if (k < 0.01) return;
    const M = HSKY.moon;
    for (let i = 0; i < 18; i++) {                                                            // the eclipse's corona licking
      const q = i / 18 * Math.PI * 2 + t * 0.004, L = 14 + Math.sin(t * 0.13 + i * 1.7) * 8, r = M.r + 2;
      sg.fillStyle(i % 2 ? 0xff7a2a : 0xffc04a, 0.75 * k);
      sg.fillTriangle(M.x + Math.cos(q - 0.12) * r, M.y + Math.sin(q - 0.12) * r, M.x + Math.cos(q + 0.12) * r, M.y + Math.sin(q + 0.12) * r, M.x + Math.cos(q) * (r + L), M.y + Math.sin(q) * (r + L));
    }
    for (let i = 0; i < 6; i++) { const y = ((t * 0.25 + i * 60) % 360) - 330; sg.fillStyle(0x2a0a0a, 0.25 * k); sg.fillEllipse(((i * 151) % 700) - 350 + Math.sin(t * 0.01 + i) * 30, y, 220, 18); }   // ash drifting across
    const lit = this.cut && this.cut.kind === 'kaiju' ? this.hellT * HCITY.spread : 9999;
    for (const T of this.hellTops || []) {
      if (Math.abs(T.x) > lit) continue;
      const a = k * (T.far ? 0.7 : 1), n = T.w > 50 ? 4 : 3;
      fg.fillStyle(0xff4a1a, 0.18 * a); fg.fillEllipse(T.x, T.y, T.w * 1.6, 34);
      for (let i = 0; i < n; i++) this.flame(fg, T.x - T.w * 0.35 + i * T.w * 0.7 / Math.max(1, n - 1), T.y + 2, (T.far ? 4 : 6), (T.far ? 14 : 22) + Math.sin(t * 0.2 + T.seed + i) * 6, t + T.seed * 13 + i * 7, i % 2 ? 0xffa030 : 0xff4a1a);
      if (T.seed % 3 === 0) for (let j = 0; j < 5; j++) {                                      // a smoke column rolling up
        const p = ((t * 0.6 + j * 34 + T.seed * 11) % 170), y = T.y - 10 - p;
        fg.fillStyle(0x140608, (0.5 - p / 400) * a); fg.fillCircle(T.x + Math.sin(t * 0.02 + j + T.seed) * 8 + p * 0.15, y, 8 + p * 0.12);
      }
    }
  }
  /** In front: ash falling, embers drifting up past the roof (world layer). */
  drawHellFx(g, t) {
    const k = this.hellK; if (!(k > 0.01)) return;
    const cam = this.match && (this.match.worldCam || this.match.cameras.main), v = cam ? cam.worldView : { x: -400, y: -400, width: 800, height: 600 };
    for (let i = 0; i < HELL.embers; i++) {
      const up = i % 3 !== 0, sp = up ? 1.4 + (i % 5) * 0.3 : 0.9;
      const x = v.x + ((i * 97 + Math.sin(t * 0.02 + i) * 30 + t * (up ? 0.6 : -0.4)) % (v.width + 60) + v.width + 60) % (v.width + 60) - 30;
      const y = up ? v.y + v.height - ((i * 61 + t * sp) % (v.height + 40)) + 20 : v.y + ((i * 53 + t * sp) % (v.height + 40)) - 20;
      if (up) { g.fillStyle(i % 2 ? 0xff7a2a : 0xffc04a, (0.5 + 0.5 * Math.sin(t * 0.3 + i)) * k); g.fillRect(x, y, 2, 2); }
      else { g.fillStyle(0x3a2a2a, 0.6 * k); g.fillRect(x, y, 2, 2); }
    }
    g.fillStyle(0xff3a1a, 0.06 * k); g.fillRect(v.x, v.y + v.height * 0.55, v.width, v.height * 0.45);   // the fire's light from below
  }
  /** THE FOURTH MASK in his hand during the cutscene: bone, cracked, red light pulsing in the cracks and smoke curling off it (`fm`). */
  drawFourthMask(g, t) {
    const F = this.fm, d = this.k.dir;
    for (let i = 4; i > 0; i--) { g.fillStyle(0xff2a2a, 0.06 * i * F.glow); g.fillCircle(F.x, F.y, 10 + i * 6 * F.s); }
    this.drawMask(g, 'kaiju', F.x, F.y, F.s, d, F.face ? 0 : Math.sin(t * 0.05) * 0.1, true);
    g.lineStyle(1.5, 0xff3a2a, 0.5 + 0.5 * F.glow);
    for (let i = 0; i < 3; i++) { const a = -1.2 + i * 1.1; g.lineBetween(F.x, F.y, F.x + Math.cos(a) * 9 * F.s, F.y + Math.sin(a) * 9 * F.s); }
    g.lineStyle(0);
    for (let i = 0; i < 4; i++) { const p = ((t * 0.8 + i * 15) % 60) / 60; g.fillStyle(0x3a0a0a, 0.5 * (1 - p)); g.fillCircle(F.x + Math.sin(t * 0.07 + i * 2) * 8 * p, F.y - 6 - p * 30, 3 + p * 6); }
  }
  /** The screen closing in as he raises the mask: black creeping in from the edges, red at its rim (`hellDark`). */
  drawHellScreen(g) {
    const k = this.hellDark || 0; if (k < 0.01) return;
    const W = 640, H = 360;
    for (let i = 0; i < 10; i++) { const m = (i / 10) * k * 170; g.fillStyle(i < 2 ? 0x3a0000 : 0x000000, 0.12 + 0.06 * i); g.fillRect(0, 0, W, m * 0.55); g.fillRect(0, H - m * 0.55, W, m * 0.55); g.fillRect(0, 0, m, H); g.fillRect(W - m, 0, m, H); }
    g.fillStyle(0x2a0000, 0.25 * k); g.fillRect(0, 0, W, H);
  }
  /** Puts the world straight into hell (the sim / a skipped cutscene) or starts it turning (`now` = false). */
  goHell(now) { this.hellTo = 1; if (now) this.hellK = 1; }
  /** ROKUJIN is dead: the fires die down and the rain comes back. */
  leaveHell() { if (this.hellTo) { this.hellTo = 0; sfx('rumble', 0.4, 0.4); } }
}
