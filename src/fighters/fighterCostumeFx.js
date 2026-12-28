import {drawNavi} from './navi.js';
// Fighter methods: Costume effects drawn around the fighter: Samurai spin dragon, milestone auras, afterimage trails.
// Mixed into the Fighter class (Fighter.js) - `this` is the fighter.

import { drawSkinTheme } from './skinThemeFx.js';
import { muertosAura } from '../fx/muertosFx.js';
import { FAIRY_LINES,playFairyVoice } from '../audio/fairyVoice.js';
import { FONT } from '../config.js';

export class FighterCostumeFx {

  stepCompanionFairy() {
    if(!this.vfx?.aura?.fairy||this.match.demo||this.match.countdown>0||this.state==='respawn'){this.fairySpeech?.setVisible(false);return;}
    if(this.fairySpeechLife>0)this.fairySpeechLife--;
    this.fairyClock=(this.fairyClock||0)+1;
    if(this.fairyClock<(this.fairyNextCall??90))return;
    const line=FAIRY_LINES[(this.fairyLineIndex||0)%FAIRY_LINES.length];
    this.fairyLineIndex=(this.fairyLineIndex||0)+1;this.fairyNextCall=this.fairyClock+660;
    this.fairySpeechLife=65;this.fairyLastLine=line.key;
    if(!this.fairySpeech){
      this.fairySpeech=this.match.add.text(0,0,'',{fontFamily:FONT,fontSize:'8px',color:'#e5fcff',backgroundColor:'#142638',padding:{x:3,y:2}}).setOrigin(.5,1).setDepth(8);
      this.match.addWorld(this.fairySpeech);
    }
    this.fairySpeech.setText(line.text).setVisible(true);
    playFairyVoice(this.match,line.key);
  }

  // A cosmetic companion only: drawn into the fighter's existing world FX layer.
  drawCompanionFairy(g) {
    const targetX=this.x+this.facing*26+Math.sin(this.anim*.075)*5;
    const targetY=this.y-(this.def.headTop||46)-12+Math.sin(this.anim*.13)*4;
    let p=this.fairyPosition;
    if(!p||Math.hypot(p.x-targetX,p.y-targetY)>160)p=this.fairyPosition={x:targetX,y:targetY};
    p.x+=(targetX-p.x)*.13;p.y+=(targetY-p.y)*.17;
    if(this.fairySpeech)this.fairySpeech.setPosition(Math.round(p.x),Math.round(p.y)-10).setVisible(this.fairySpeechLife>0).setAlpha(Math.min(1,this.fairySpeechLife/12));
    drawNavi(g,p.x,p.y,this.anim);
  }

  /**
   * STORMCALLER's aura: a little thundercloud hangs over his crown with rain falling out of it; every few seconds it
   * strikes him with a bolt of lightning (a flash round his head), and while he attacks, sparks crackle off him.
   */
  stormAura(g, back, cx, top) {
    const t = this.anim, cy = top - 20 + Math.round(Math.sin(t * 0.05) * 2), P = this.match.particles;
    for (let i = 0; i < 5; i++) {                                    // the cloud: grey billows with a pale top
      const x = cx - 14 + i * 7 + Math.sin(t * 0.03 + i) * 1.5, r = 6 + (i % 2) * 2;
      back.fillStyle(0x2a3448, 0.9); back.fillCircle(x, cy + 1, r); back.fillStyle(0x6a7a98, 0.9); back.fillCircle(x - 1, cy - 1, r - 2);
    }
    for (let i = 0; i < 5; i++) { const k = (t * 1.5 + i * 7) % 16, x = cx - 11 + i * 5.5; back.lineStyle(1, 0x8ab8e8, 0.55); back.lineBetween(x, cy + 6 + k, x - 1, cy + 9 + k); }   // rain
    const strike = t % 170;
    if (strike < 5) {                                               // the lightning: a jagged bolt from the cloud down to him
      let x = cx, y = cy + 6; const end = top + 10;
      g.lineStyle(3, 0xffe040, 0.55); const pts = [[x, y]];
      while (y < end) { y += 4; x = cx + ((y * 7 + t) % 9) - 4; pts.push([x, y]); }
      for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      g.lineStyle(1, 0xffffff, 1); for (let i = 1; i < pts.length; i++) g.lineBetween(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
      g.lineStyle(0); g.fillStyle(0xfff8c0, 0.35 * (1 - strike / 5)); g.fillCircle(cx, top + 10, 18);
      back.fillStyle(0xffffff, 0.4); back.fillCircle(cx, cy, 14);
    }
    if (this.state === 'attack' && t % 3 === 0) P.push({ x: this.x + (Math.random() - 0.5) * 30, y: this.y - 10 - Math.random() * 40, vx: 0, vy: 0, life: 6, color: Math.random() < 0.5 ? 0xffe040 : 0x8ae8ff, shape: 'star', size: 2, grav: 0 });
  }
  /**
   * SUN PHARAOH's aura: a sun halo turning slowly behind his head, two gold ankhs orbiting him (in front on one side,
   * behind on the other), and golden sand blowing round his feet.
   */
  pharaohAura(g, back, cx, top, mid) {
    const t = this.anim, f = this.facing, hx = cx - f * 3, hy = top + 8, P = this.match.particles;
    back.fillStyle(0xffd860, 0.12); back.fillCircle(hx, hy, 17);
    back.lineStyle(2, 0xe0aa30, 0.75); back.strokeCircle(hx, hy, 12);
    for (let i = 0; i < 10; i++) { const q = t * 0.01 + i / 10 * Math.PI * 2; back.lineStyle(1, 0xffe490, 0.7); back.lineBetween(hx + Math.cos(q) * 14, hy + Math.sin(q) * 14, hx + Math.cos(q) * (i % 2 ? 18 : 21), hy + Math.sin(q) * (i % 2 ? 18 : 21)); }
    back.lineStyle(0);
    for (let i = 0; i < 2; i++) {                                    // the ankhs
      const q = t * 0.025 + i * Math.PI, x = cx + Math.cos(q) * 24, y = mid + Math.sin(q) * 7 + Math.sin(t * 0.08 + i) * 2, L = Math.sin(q) < 0 ? back : g;
      L.lineStyle(3, 0x5a3a08, 1); L.strokeEllipse(x, y - 5, 5, 6); L.lineBetween(x, y - 2, x, y + 7); L.lineBetween(x - 4, y, x + 4, y);
      L.lineStyle(1.5, 0xffd860, 1); L.strokeEllipse(x, y - 5, 5, 6); L.lineBetween(x, y - 2, x, y + 7); L.lineBetween(x - 4, y, x + 4, y);
      L.lineStyle(0);
    }
    if (t % 5 === 0) P.push({ x: this.x + (Math.random() - 0.5) * 34, y: this.y - 2, vx: (Math.random() - 0.5) * 0.9, vy: -0.25 - Math.random() * 0.3, life: 34, color: Math.random() < 0.7 ? 0xe0c070 : 0xfff0b0, size: 1, grav: 0 });
  }
  /**
   * SPACEWALK's aura: a tiny cratered moon orbiting his dome, stars twinkling round him, and his jetpack firing (a
   * flickering flame and puffs of smoke) whenever he's off the ground.
   */
  starfarerAura(g, back, cx, top, mid) {
    const t = this.anim, f = this.facing, P = this.match.particles;
    const q = t * 0.04, mx = cx + Math.cos(q) * 22, my = top + 6 + Math.sin(q) * 6, L = Math.sin(q) < 0 ? back : g;   // the little moon
    L.fillStyle(0x3a3a4a, 1); L.fillCircle(mx, my, 3.5); L.fillStyle(0xd8d8e8, 1); L.fillCircle(mx, my, 2.8); L.fillStyle(0x9a9aae, 1); L.fillCircle(mx + 1, my + 0.5, 1);
    for (let i = 0; i < 4; i++) {                                    // twinkling stars
      const k = (t + i * 23) % 70; if (k > 30) continue;
      const a = Math.sin(k / 30 * Math.PI), x = cx + Math.cos(i * 2.4) * 26, y = mid - 8 + Math.sin(i * 1.7) * 22;
      g.fillStyle(i % 2 ? 0xc8a8ff : 0xffffff, a); g.fillRect(x - 0.5, y - 2.5, 1, 5); g.fillRect(x - 2.5, y - 0.5, 5, 1);
    }
    if (!this.grounded && this.state !== 'respawn') {                // the jetpack, firing
      const jx = this.x - f * 12, jy = this.y - 24, fl = 7 + (t % 3) * 2;
      back.fillStyle(0xff7a20, 0.9); back.fillTriangle(jx - 3, jy, jx + 3, jy, jx, jy + fl); back.fillStyle(0xffe040, 1); back.fillTriangle(jx - 1.5, jy, jx + 1.5, jy, jx, jy + fl * 0.6);
      if (t % 3 === 0) P.push({ x: jx, y: jy + fl, vx: (Math.random() - 0.5) * 0.6, vy: 1, life: 18, color: 0xc8c8d8, shape: 'smoke', size: 2, r: 2, maxLife: 18, grav: 0 });
    }
  }

  // SAMURAI costume's Cyclone Slash: a red-and-gold Eastern dragon chasing its tail around her.
  // The head leads at angle `head` on the ellipse (rx, ry) and the long body trails behind, rippling.
  drawSpinDragon(front, cx, cy, rx, ry, head, fade, big) {
    const back = this.fxBack, layer = (a) => (Math.sin(a) < 0 ? back : front);   // the upper half of the loop is behind her
    ry = Math.max(ry, 18 * big);
    const f = this.facing, N = 64, pts = [];
    for (let k = 0; k < N; k++) {
      const a = head - k * 0.1 * f;
      const wob = Math.sin(k * 0.55 - this.anim * 0.45) * 3 * big;
      pts.push({ x: cx + Math.cos(a) * (rx + wob * 0.6), y: cy + Math.sin(a) * ry + wob, a });
    }
    const thick = (k) => Math.max(1.3, (k < 6 ? 4 + k * 0.35 : 6 - (k - 6) * 0.08) * big);
    const OUT = 0x2a0406, RED = 0xc81e28, LIT = 0xf05a3c, GOLD = 0xf3c358, DGOLD = 0xb07818;
    // tail flame tuft
    const t = pts[N - 1], tp = pts[N - 3];
    let g = layer(t.a);
    for (let i = 0; i < 3; i++) {
      const ang = Math.atan2(t.y - tp.y, t.x - tp.x) + (i - 1) * 0.6 + Math.sin(this.anim * 0.5 + i) * 0.2;
      g.fillStyle(i === 1 ? GOLD : 0xe0702a, 0.95 * fade);
      g.fillTriangle(t.x, t.y - 2, t.x, t.y + 2, t.x + Math.cos(ang) * 10 * big, t.y + Math.sin(ang) * 10 * big);
    }
    // body: dark outline, red scales, gold belly, back to front so the neck sits on top
    for (let pass = 0; pass < 3; pass++) {
      for (let k = N - 1; k >= 1; k--) {
        const p = pts[k], r = thick(k); g = layer(p.a);
        if (pass === 0) { g.fillStyle(OUT, 0.95 * fade); g.fillCircle(p.x, p.y, r + 1); }
        else if (pass === 1) { g.fillStyle((k >> 1) % 2 ? RED : LIT, fade); g.fillCircle(p.x, p.y, r); }
        else {
          g.fillStyle(GOLD, 0.95 * fade); g.fillCircle(p.x, p.y + r * 0.45, r * 0.45);       // belly plates
          if (k % 5 === 0 && k < N - 6) {                                                   // dorsal spines pointing away from her
            const ox = Math.cos(p.a), oy = Math.sin(p.a) * (ry / rx);
            const n = Math.hypot(ox, oy) || 1;
            g.fillStyle(k % 10 ? GOLD : DGOLD, fade);
            g.fillTriangle(p.x - 2, p.y - r * 0.6, p.x + 2, p.y - r * 0.6, p.x + (ox / n) * (r + 5), p.y - r - 3 + (oy / n) * 3);
          }
        }
      }
    }
    // head, facing the way it travels
    const h = pts[0], n1 = pts[3];
    g = layer(h.a);
    const dx = h.x - n1.x, dy = h.y - n1.y, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, vx = -uy, vy = ux;
    const at = (fwd, side) => [h.x + ux * fwd * big + vx * side * big, h.y + uy * fwd * big + vy * side * big];
    const up = vy < 0 ? 1 : -1;                                         // "up" side of the head on screen
    const tri = (A, B, C, col) => { g.fillStyle(col, fade); g.fillTriangle(A[0], A[1], B[0], B[1], C[0], C[1]); };
    // horns sweeping back
    tri(at(-2, 3 * up), at(0, 4 * up), at(-12, 10 * up), GOLD);
    tri(at(-4, 2 * up), at(-2, 3 * up), at(-13, 6 * up), DGOLD);
    // skull and snout
    g.fillStyle(OUT, fade); g.fillCircle(h.x, h.y, 6.5 * big); { const s = at(6, 0); g.fillCircle(s[0], s[1], 4.5 * big); }
    g.fillStyle(RED, fade); g.fillCircle(h.x, h.y, 5.5 * big); { const s = at(6, 0); g.fillCircle(s[0], s[1], 3.6 * big); }
    // open jaw with fangs
    const jaw = this.anim % 12 < 6 ? 3.5 : 2;
    tri(at(1, -1 * up), at(11, -jaw * up), at(3, -4 * up), LIT);
    tri(at(8, -0.5 * up), at(9, -2.5 * up), at(10, -0.5 * up), 0xffffff);
    // mane tufts behind the head
    tri(at(-3, -4 * up), at(-5, 0), at(-12, -6 * up), GOLD);
    // eye
    { const e = at(2, 2 * up); g.fillStyle(0xfff2a0, fade); g.fillRect(Math.round(e[0]) - 1, Math.round(e[1]) - 1, 3, 2); g.fillStyle(OUT, fade); g.fillRect(Math.round(e[0]) + (ux > 0 ? 1 : -1), Math.round(e[1]) - 1, 1, 2); }
    // long whiskers streaming back
    g.lineStyle(1, GOLD, 0.9 * fade);
    for (const side of [1, -1]) {
      let [px, py] = at(9, side * up * 1.5);
      for (let i = 1; i <= 7; i++) {
        const [qx, qy] = at(9 - i * 3.2, side * up * (1.5 + i * 0.9) + Math.sin(this.anim * 0.4 + i * 0.9) * 1.5);
        g.lineBetween(px, py, qx, qy); px = qx; py = qy;
      }
    }
    // pearl of light it chases
    { const pr = at(20, 0); g.fillStyle(0xfff6d0, 0.6 * fade); g.fillCircle(pr[0], pr[1], 3.5 * big); g.fillStyle(0xffffff, fade); g.fillCircle(pr[0], pr[1], 1.5 * big); }
  }

  // ------------------------------------------------------------------ milestone costume effects
  // Ambient effects around a fighter wearing a milestone costume (skins.js vfx.aura). Higher milestones
  // stack more of them: orbiting wisps, a crown of flames, a halo, wings, bubbles, glowing spots...
  drawSkinAura(g) {
    const a = this.vfx.aura;
    if (!a || this.state === 'respawn' && this.anim % 4 < 2) return;
    const d = this.def, back = this.fxBack, t = this.anim, f = this.facing, R = Math.random, P = this.match.particles;
    if(a.fairy)this.drawCompanionFairy(g);
    if(this.theme)drawSkinTheme(this,g);
    const cx = this.x, top = this.y - (d.headTop || d.body.h + 4), mid = this.y - d.body.h * 0.55;
    const flourish=this.premiumAnimation,performance=flourish==='taunt'?Math.sin(this.premiumAnimProgress*Math.PI):flourish==='idle'?.12+.06*Math.sin(this.premiumAnimProgress*Math.PI*2):flourish?Math.sin(this.premiumAnimProgress*Math.PI)*.45:0;
    if(a.prism){
      const cols=[0xa2eee7,0xe4b5f5,0xd9e7ff];
      for(let i=0;i<6;i++){
        const angle=t*(.023+performance*.025)+i*Math.PI/3,xx=this.sprite.x+Math.cos(angle)*(27+performance*12),yy=this.sprite.y-29-performance*6+Math.sin(angle)*(13+performance*5),layer=Math.sin(angle)<0?back:g,c=cols[i%3];
        layer.fillStyle(c,.85);layer.fillTriangle(xx,yy-5,xx+3,yy,xx,yy+5);layer.fillStyle(0xffffff,.8);layer.fillTriangle(xx,yy-5,xx-2,yy,xx,yy+5);
      }
      if(performance>0){back.fillStyle(0xc9f6ff,performance*.13);back.fillEllipse(this.sprite.x,this.sprite.y-28,48,68);}
      if(['shield','counter','counterstrike'].includes(this.state))for(let i=0;i<3;i++){g.lineStyle(1,cols[i],.65);g.strokeEllipse(this.sprite.x+(i-1)*4,this.sprite.y-26,36+i*4,52);}
      if(this.state==='attack'&&t%4===0)P.push({x:this.x-f*12,y:this.y-20,vx:-f*.6,vy:-.5,life:16,color:cols[(t>>2)%3],shape:'star',size:2,grav:0});
    }
    if(a.plagueRegalia){
      const sx=this.sprite.x,sy=this.sprite.y;
      // Low miasma never obscures the face or hitboxes; moths orbit through front/back layers.
      for(let i=0;i<5;i++){const p=(t+i*23)%115/115,xx=sx+Math.sin(i*7+t*.018)*(13+p*16),yy=sy-3-p*21;back.fillStyle(i%2?0x81ae64:0x40644b,(1-p)*.12);back.fillEllipse(xx,yy,17+p*10,5+p*5);}
      for(let i=0;i<4;i++){const a=t*.022+i*Math.PI/2,xx=sx+Math.cos(a)*27,yy=sy-32+Math.sin(a)*18,layer=Math.sin(a)<0?back:g,wing=(t+i*3)%10<5?3:1;layer.fillStyle(0xbce997,.85);layer.fillTriangle(xx,yy,xx-wing-1,yy-3,xx-wing,yy+2);layer.fillTriangle(xx,yy,xx+wing+1,yy-3,xx+wing,yy+2);layer.fillStyle(0xffe1a1);layer.fillRect(Math.round(xx),Math.round(yy)-1,1,3);}
      if(this.state==='attack'&&t%5===0)P.push({x:sx-f*8,y:sy-23,vx:-f*.3,vy:-.5,life:22,color:0xa8d875,shape:'smoke',size:3,grav:0});
    }
    if(a.choir){
      for(let i=0;i<3;i++){
        const angle=t*(.015+performance*.014)+i*Math.PI*2/3,xx=this.sprite.x+Math.cos(angle)*(29+performance*8),yy=this.sprite.y-35+Math.sin(angle)*13-performance*5,layer=Math.sin(angle)<0?back:g;
        layer.lineStyle(1,0xbcb58c,.65);layer.lineBetween(xx,yy-8,xx,yy-3);layer.fillStyle(0x224957);layer.fillTriangle(xx,yy-4,xx-5,yy+3,xx+5,yy+3);layer.lineStyle(1,0xbcdac0);layer.lineBetween(xx-5,yy+3,xx+5,yy+3);layer.fillStyle(0xd2ffde);layer.fillRect(xx-1,yy+4,2,2);
        const pulse=(t+i*27)%(performance>.1?45:90)/(performance>.1?45:90);layer.lineStyle(1,0x8cebd4,(1-pulse)*.35);layer.strokeEllipse(xx,yy+4,8+pulse*22,3+pulse*8);
      }
      if(t%9===0)P.push({x:this.x+(R()-.5)*28,y:this.y-12,vx:0,vy:-.65,life:30,color:0x8cebd4,shape:'bubble',size:2,grav:0});
    }
    if(a.orrery){
      const ox=this.sprite.x,oy=this.sprite.y-30;
      for(let ring=0;ring<2;ring++){
        back.lineStyle(1,ring?0x95ebcf:0xe0ba6d,.5);back.strokeEllipse(ox,oy,52+ring*10+performance*18,18+ring*14+performance*8);
        for(let i=0;i<3;i++){
          const ang=t*(ring?-.026-performance*.02:.018+performance*.02)+i*Math.PI*2/3,px=ox+Math.cos(ang)*(26+ring*5+performance*9),py=oy+Math.sin(ang)*(9+ring*7+performance*4),layer=Math.sin(ang)<0?back:g;
          layer.fillStyle(0x283b40);layer.fillRect(Math.round(px)-3,Math.round(py)-3,7,7);
          layer.lineStyle(1,0xe0ba6d);layer.strokeRect(Math.round(px)-3,Math.round(py)-3,7,7);
          layer.lineStyle(1,0xffefb0);layer.lineBetween(px,py,px+Math.cos(t*.06+i)*2,py+Math.sin(t*.06+i)*2);
        }
      }
    }
    if (a.phoenix || a.kitsune || a.wyrm) this.drawMythicAura(g, back, a);   // the mythical MIRACLE costumes (fighterMythic.js)
    if (a.muertos) muertosAura(this);   // Lacy's DE LOS MUERTOS: petals and marigold sparks as she moves (src/fx/muertosFx.js)
    if (a.storm) this.stormAura(g, back, cx, top);
    if (a.pharaoh) this.pharaohAura(g, back, cx, top, mid);
    if (a.starfarer) this.starfarerAura(g, back, cx, top, mid);
    if (a.wings) {                                   // feathered wings of light behind her back, slowly beating
      const sx = cx - f * 4, sy = this.y - d.body.h * 0.78, flap = Math.sin(t * 0.08);
      for (const far of [1, 0]) {                     // far wing first (dimmer, a little higher), then the near one
        const ox = far ? f * 3 : 0, oy = far ? -3 : 0, lift = flap * (far ? 0.12 : 0.18);
        const arm = [];                               // the wing's leading edge, sweeping up and back
        for (let k = 0; k <= 8; k++) {
          const u = k / 8, rise = 30 * (1 + lift);
          arm.push([sx + ox - f * (u * 26 + u * u * 6), sy + oy - u * rise + u * u * rise * 0.45]);
        }
        for (let k = 8; k >= 1; k--) {                // feathers hanging off the arm: long primaries at the tip
          const [px, py] = arm[k], u = k / 8, len = 12 + u * 18, bk = -f * (0.15 + u * 0.4);
          const ex = px + bk * len, ey = py + len * 0.92 - flap * 2 * u;
          this.fxBack.fillStyle(a.wings[far ? 2 : (k > 5 ? 0 : 1)], far ? 0.55 : 0.9);
          this.fxBack.fillTriangle(px - 3, py, px + 3, py, ex, ey);
          this.fxBack.fillStyle(0xffffff, far ? 0.3 : 0.75); this.fxBack.lineStyle(1, 0xffffff, far ? 0.25 : 0.6);
          this.fxBack.lineBetween(px, py, (px + ex) / 2, (py + ey) / 2);
        }
        for (let k = 0; k < 8; k++) {                 // the arm itself: soft coverts along the top
          const [ax, ay] = arm[k], [bx, by] = arm[k + 1];
          this.fxBack.lineStyle(4 - (k >> 2), a.wings[far ? 2 : 0], far ? 0.6 : 1); this.fxBack.lineBetween(ax, ay, bx, by);
        }
      }
      back.fillStyle(0xffffff, 0.22); back.fillCircle(sx, sy, 6 + Math.sin(t * 0.2));
    }
    if (a.halo !== undefined) {                      // a thin ring of light floating over the head
      const hy = top - 6 + Math.round(Math.sin(t * 0.07));
      back.lineStyle(2, a.halo, 0.9); back.strokeEllipse(cx, hy, 16, 5);
      g.lineStyle(1, 0xffffff, 0.7); g.strokeEllipse(cx, hy, 12, 3);
    }
    if (a.crown) {                                   // a crown of floating flames above the head
      const n = a.crown.n, sp = a.crown.big ? 6 : 5, base = top - 4 + Math.round(Math.sin(t * 0.06));
      g.fillStyle(a.crown.colors[0], 0.22); g.fillEllipse(cx, base - 5, n * sp + 12, 14);
      for (let k = 0; k < n; k++) {
        const off = k - (n - 1) / 2, x = Math.round(cx + off * sp), lift = Math.round((n / 2 - Math.abs(off)) * 2);
        const h = 7 + ((t >> 2) + k * 3) % 3 + (a.crown.big ? 3 : 0), y = base - lift;
        for (let r = 0; r < h; r++) {                // a tapering, flickering tongue of flame
          const u = r / h, w = Math.max(1, Math.round(5 * Math.pow(1 - u, 0.7))), sx = x + Math.round(Math.sin(t * 0.25 + k * 1.3 + r * 0.6) * u * 1.4) - (w >> 1);
          g.fillStyle(a.crown.colors[0], 0.95); g.fillRect(sx, y - r, w, 1);
          if (w >= 3) { g.fillStyle(a.crown.colors[1], 1); g.fillRect(sx + 1, y - r, w - 2, 1); }
          if (r < h * 0.35 && w >= 3) { g.fillStyle(a.crown.colors[2], 1); g.fillRect(sx + (w >> 1), y - r, 1, 1); }
        }
      }
    }
    if (a.coral) {                                   // a crown of coral branches on the hat
      const base = top + 1;
      g.fillStyle(a.coral[1], 1); g.fillRect(Math.round(cx) - 7, base, 15, 2);       // gold band
      for (const [dx, h, br] of [[-5, 7, -1], [0, 10, 1], [5, 7, 1], [-2, 5, 1], [3, 5, -1]]) {
        const x = Math.round(cx + dx);
        g.fillStyle(a.coral[0], 1); g.fillRect(x, base - h, 2, h);
        g.fillRect(x + br * 2, base - h + 2, 2, 1); g.fillRect(x + br * 3, base - h, 1, 3);
        g.fillStyle(a.coral[1], 1); g.fillRect(x, base - h - 1, 2, 1); g.fillRect(x + br * 3, base - h - 1, 1, 1);
      }
    }
    if (a.orbit) {                                   // wisps circling the body, passing behind it
      const o = a.orbit;
      for (let k = 0; k < o.n; k++) {
        const ang = t * 0.06 + k * Math.PI * 2 / o.n, x = cx + Math.cos(ang) * o.r, y = mid + Math.sin(ang) * o.r * 0.35 + Math.sin(t * 0.1 + k) * 3;
        const gg = Math.sin(ang) < 0 ? back : g, c = o.colors[k % o.colors.length];
        for (let j = 1; j <= 4; j++) { const pa = ang - j * 0.12; gg.fillStyle(c, 0.5 - j * 0.1); gg.fillRect(Math.round(cx + Math.cos(pa) * o.r) - 1, Math.round(mid + Math.sin(pa) * o.r * 0.35 + Math.sin(t * 0.1 + k) * 3) - 1, 2, 2); }
        gg.fillStyle(c, 0.3); gg.fillCircle(x, y, 5);
        gg.fillStyle(c, 1); gg.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
        gg.fillStyle(0xffffff, 1); gg.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
      }
    }
    if (a.ribbons) {                                 // two ribbons of water coiling around him
      for (let k = 0; k < 2; k++) {
        for (let j = 0; j < 22; j++) {
          const ang = t * 0.05 + k * Math.PI + j * 0.16, x = cx + Math.cos(ang) * 24, y = this.y - 8 - j * 2.2 + Math.sin(ang) * 6;
          const gg = Math.sin(ang) < 0 ? back : g;
          gg.fillStyle(a.ribbons.colors[(j >> 2) % 2], 0.85 - j * 0.03); gg.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 2);
        }
      }
    }
    if (a.spots) {                                   // bioluminescent spots blinking on and off around him
      for (let k = 0; k < a.spots.n; k++) {
        const h = Math.sin(k * 91.7) * 0.5 + 0.5, h2 = Math.sin(k * 37.3) * 0.5 + 0.5;
        const x = cx + (h - 0.5) * d.body.w * 1.6, y = this.y - 6 - h2 * d.body.h * 0.9, on = Math.sin(t * 0.08 + k * 1.7);
        if (on < 0) continue;
        g.fillStyle(a.spots.colors[k % a.spots.colors.length], 0.4 * on); g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5);
        g.fillStyle(0xffffff, on); g.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    }
    if (a.bling && !this.match.frozen) {            // BLOCK BOSS: his chain throws off bling; sneaker scuffs when he runs
      if (t % 46 === 0) P.push({ shape: 'glint', x: cx + f * 2, y: this.y - d.body.h * 0.62, vx: 0, vy: 0, life: 10, maxLife: 10, color: 0xffe08a, grav: 0, dir: 1 });
      if (t % 46 === 3) P.push({ shape: 'star', x: cx + f * 4 + (R() - 0.5) * 6, y: this.y - d.body.h * 0.66, vx: 0, vy: -0.3, life: 14, color: 0xfff0a8, grav: 0 });
      if (this.grounded && Math.abs(this.vx) > 2.5 && t % 6 === 0) P.push({ shape: 'smoke', x: cx - f * 8, y: this.y - 2, vx: -f * 0.4, vy: -0.3, life: 18, maxLife: 18, r: 2, color: 0xd8d4e8, grav: 0 });
    }
    if (a.school && !this.match.frozen) {           // HOMEROOM: paper airplanes glide past now and then, a little chalk dust
      if (t % 150 === 0) { const d2 = R() < 0.5 ? 1 : -1; P.push({ shape: 'plane', x: cx - d2 * 60, y: this.y - d.body.h - 10 - R() * 20, vx: d2 * 2.2, vy: 0.15, life: 60, color: 0xffffff, grav: 0, dir: d2 }); }
      if (t % 12 === 0) P.push({ x: cx + (R() - 0.5) * d.body.w, y: this.y - R() * d.body.h, vx: 0, vy: -0.2, life: 18, color: 0xf4f4f0, size: 1, grav: 0 });
    }
    if (a.spooky) {                                  // BONEZ: a ghostly green glow pulsing round him, wisps drifting off
      const pulse = 0.08 + 0.06 * Math.sin(t * 0.08);
      back.fillStyle(0x9aff6a, pulse); back.fillEllipse(cx, this.y - d.body.h * 0.5, d.body.w * 2.4, d.body.h * 1.5);
      back.fillStyle(0x9aff6a, pulse * 0.8); back.fillEllipse(cx, this.y - d.body.h * 0.5, d.body.w * 1.6, d.body.h * 1.1);
      if (!this.match.frozen && t % 8 === 0) P.push({ shape: 'wisp', x: cx + (R() - 0.5) * d.body.w * 1.6, y: this.y - R() * d.body.h, vx: (R() - 0.5) * 0.3, vy: -0.6 - R() * 0.5, life: 36 + R() * 20, color: R() < 0.7 ? 0x9aff6a : 0xe8ffd8, grav: -0.01, sway: R() * 6 });
    }
    if (a.inferno) {                                 // INFERNO: heat glow round his burning hair, embers, a scorched trail
      const hy = top + 6, fl = 0.16 + 0.06 * Math.sin(t * 0.5);
      back.fillStyle(0xff7a1a, fl); back.fillCircle(cx - f * 3, hy, 14);
      back.fillStyle(0xffd060, fl * 0.8); back.fillCircle(cx - f * 3, hy, 8);
      g.fillStyle(0xff7a1a, 0.18); g.fillEllipse(cx, this.y + 1, 26, 5);
      if (!this.match.frozen) {
        if (t % 3 === 0) P.push({ x: cx - f * (2 + R() * 10), y: top - R() * 4, vx: -f * (0.3 + R() * 0.6), vy: -0.8 - R() * 1.2, life: 20 + R() * 24, color: [0xffd060, 0xff7a1a, 0xff3a1a][t % 3], size: 1 + (R() < 0.3), grav: -0.01, sway: R() * 6 });
        if (this.grounded && Math.abs(this.vx) > 2 && t % 4 === 0) {
          P.push({ x: cx - f * 6, y: this.y - 1, vx: 0, vy: -0.6 - R(), life: 14, color: R() < 0.5 ? 0xff7a1a : 0xffd060, size: 2, grav: -0.02 });
          P.push({ shape: 'smoke', x: cx - f * 8, y: this.y - 3, vx: -f * 0.3, vy: -0.4, life: 24, maxLife: 24, r: 2, color: 0x2a1e1e, grav: -0.01 });
        }
      }
    }
    if (a.scorched) {                                // AERO's SCORCHED EARTH: heat off his rock plates, a molten pool where he stands, embers,
      const heat = 0.11 + 0.05 * Math.sin(t * 0.13) + 0.03 * Math.sin(t * 0.71);   // lava dripping off his tail, burnt footprints
      back.fillStyle(0xff4a12, heat); back.fillEllipse(cx, mid, d.body.w * 2.3, d.body.h * 1.45);
      back.fillStyle(0xffa030, heat * 0.7); back.fillEllipse(cx, mid, d.body.w * 1.4, d.body.h * 1.0);
      if (this.grounded) {
        const glow = 0.3 + 0.12 * Math.sin(t * 0.2);
        g.fillStyle(0xd8401a, glow); g.fillEllipse(cx, this.y + 1, 32, 5);
        g.fillStyle(0xffd23a, glow * 0.9); g.fillEllipse(cx + Math.sin(t * 0.05) * 3, this.y + 1, 14, 2);
      }
      if (!this.match.frozen) {
        if (t % 4 === 0) P.push({ x: cx + (R() - 0.5) * d.body.w * 1.4, y: this.y - R() * d.body.h, vx: (R() - 0.5) * 0.4, vy: -0.6 - R() * 0.9, life: 22 + R() * 26, color: [0xffd23a, 0xff8a1a, 0xd8401a][t % 3], size: 1 + (R() < 0.25), grav: -0.012, sway: R() * 5 });
        if ((this.state === 'idle' || this.state === 'run') && t % 29 === 0)   // a drop of lava off the end of his tail
          P.push({ x: cx - f * (24 + R() * 3), y: this.y - 16 - R() * 4, vx: -f * 0.2, vy: 0.4, life: 30, color: R() < 0.5 ? 0xffd23a : 0xff7a1a, size: 2, grav: 0.18 });
        if (this.grounded && Math.abs(this.vx) > 1.5 && t % 7 === 0) {         // footprints that glow, then cool to smoke
          P.push({ x: cx - f * 4, y: this.y - 1, vx: 0, vy: 0, life: 40, color: 0xff7a1a, size: 2, grav: 0 });
          P.push({ shape: 'smoke', x: cx - f * 6, y: this.y - 3, vx: -f * 0.2, vy: -0.35, life: 26, maxLife: 26, r: 2, color: 0x2a2226, grav: -0.01 });
        }
      }
    }
    if (a.rave) {                                    // LAST SEEN's AFTER HOURS: a black-light glow pulsing on the beat, lasers sweeping over her, glow sparks
      const NEON = [0xff2ad8, 0x2af0ff, 0x39ff6a, 0xfff03a], c = NEON[(t >> 4) % 4], c2 = NEON[((t >> 4) + 2) % 4], beat = t % 20 < 4 ? 1 : 0.55;
      back.fillStyle(c, 0.16 * beat); back.fillEllipse(cx, mid, d.body.w * 2.8, d.body.h * 1.7);
      back.fillStyle(c2, 0.12 * beat); back.fillEllipse(cx, mid, d.body.w * 1.7, d.body.h * 1.2);
      g.fillStyle(c, 0.35 * beat); g.fillEllipse(cx, this.y + 1, 40, 7);                   // a glowing ring on the floor
      g.fillStyle(0xffffff, 0.25 * beat); g.fillEllipse(cx, this.y + 1, 18, 3);
      for (let k = 0; k < 2; k++) {                  // two lasers from somewhere above, crossing back and forth
        const ox = cx + (k ? 70 : -70), oy = this.y - 150, sw = Math.sin(t * 0.045 + k * 2.1);
        const ex = cx + sw * 46, ey = this.y + 2, col = NEON[(k + (t >> 5)) % 4];
        back.lineStyle(3, col, 0.18); back.lineBetween(ox, oy, ex, ey);
        back.lineStyle(1, col, 0.75); back.lineBetween(ox, oy, ex, ey);
        back.fillStyle(0xffffff, 0.7); back.fillRect(Math.round(ex) - 1, ey - 1, 3, 2);
      }
      if (!this.match.frozen && t % 4 === 0) P.push({ shape: 'pixel2', x: cx + (R() - 0.5) * d.body.w * 1.6, y: this.y - R() * d.body.h, vx: (R() - 0.5) * 0.4, vy: -0.4 - R() * 0.4, life: 18 + R() * 14, color: NEON[Math.floor(R() * 4)], grav: 0, drag: 0.97 });
    }
    if (a.showtime) {                                // GRAND OPENING: a stage spotlight following her, a glint now and then
      const sx = cx + Math.sin(t * 0.03) * 3, topY = this.y - 170, w = d.body.w * 1.5;
      back.fillStyle(0xfff4c0, 0.07); back.fillTriangle(sx - 6, topY, sx + 6, topY, sx + w, this.y); back.fillTriangle(sx - 6, topY, sx - w, this.y, sx + w, this.y);
      back.fillStyle(0xfff4c0, 0.06); back.fillTriangle(sx - 3, topY, sx + 3, topY, sx + w * 0.6, this.y); back.fillTriangle(sx - 3, topY, sx - w * 0.6, this.y, sx + w * 0.6, this.y);
      g.fillStyle(0xfff4c0, 0.3); g.fillEllipse(cx, this.y + 1, w * 2, 7);
      if (!this.match.frozen && t % 40 === 0) P.push({ shape: 'glint', x: cx + (R() - 0.5) * d.body.w, y: this.y - R() * d.body.h, vx: 0, vy: 0, life: 10, maxLife: 10, color: 0xffffff, grav: 0, dir: 1 });
    }
    if (a.angler) {                                  // DEEP SEA: the deep closing in round her, bubbles, glowing spots - and as SEEN, the lure's light
      back.fillStyle(0x02101e, 0.22); back.fillEllipse(cx, mid, d.body.w * 3, d.body.h * 1.8);
      for (let k = 0; k < 6; k++) {
        const h = Math.sin(k * 77.1) * 0.5 + 0.5, h2 = Math.sin(k * 23.9) * 0.5 + 0.5, on = Math.sin(t * 0.06 + k * 2.1);
        if (on < 0) continue;
        g.fillStyle(0x9af0ff, 0.35 * on); g.fillRect(Math.round(cx + (h - 0.5) * d.body.w * 1.8) - 1, Math.round(this.y - 6 - h2 * d.body.h) - 1, 3, 3);
      }
      if (this.def.wrong) {                          // the lure: up over its head and out in front, swaying
        const lx = cx + f * (11 + Math.sin(t * 0.05)), ly = this.y - d.body.h - 8 + Math.sin(t * 0.07) * 2, fl = 0.5 + 0.25 * Math.sin(t * 0.2);
        back.fillStyle(0xe8ffb0, 0.12 * fl); back.fillCircle(lx, ly, 22);
        back.fillStyle(0xe8ffb0, 0.22 * fl); back.fillCircle(lx, ly, 11);
        g.fillStyle(0xffffff, 0.6 * fl); g.fillCircle(lx, ly, 2);
      }
      if (!this.match.frozen && t % 16 === 0) P.push({ shape: 'bubble', x: cx + (R() - 0.5) * d.body.w * 1.6, y: this.y - R() * d.body.h, vx: 0, vy: -0.6, life: 46, color: 0xc8f4ff, grav: -0.01, r: 1 + Math.floor(R() * 2), sway: R() * 6 });
    }
    if (a.drowned) {                                 // LAKEBED: water streaming off her, a puddle, bubbles rising from nowhere
      g.fillStyle(0x4a8070, 0.3); g.fillEllipse(cx, this.y + 1, 34 + Math.sin(t * 0.05) * 3, 5);
      g.fillStyle(0x8ab8c8, 0.25); g.fillEllipse(cx - 4, this.y + 1, 16, 2);
      if (!this.match.frozen) {
        if (t % 5 === 0) P.push({ shape: 'drop', x: cx + (R() - 0.5) * d.body.w * 1.2, y: this.y - d.body.h * (0.3 + R() * 0.6), vx: 0, vy: 0.4, life: 24, color: R() < 0.6 ? 0x8ab8c8 : 0xc8e4ec, grav: 0.18 });
        if (t % 22 === 0) P.push({ shape: 'bubble', x: cx + (R() - 0.5) * d.body.w * 1.6, y: this.y - R() * d.body.h, vx: 0, vy: -0.5, life: 40, color: 0xc8e4ec, grav: -0.01, r: 1 + Math.floor(R() * 2), sway: R() * 6 });
      }
    }
    if (!this.match.frozen) {                        // particles that drift off the body
      if (a.motes && t % a.motes.rate === 0) {
        const c = a.motes.colors[(t / a.motes.rate) % a.motes.colors.length | 0];
        if (a.motes.feathers && t % (a.motes.rate * 3) === 0) P.push({ shape: 'feather', x: cx - f * 6 + (R() - 0.5) * 30, y: this.y - d.body.h, vx: (R() - 0.5) * 0.5, vy: 0.2, life: 70, color: c, grav: 0.004, sway: R() * 6 });
        else P.push({ shape: a.motes.shape, x: cx + (R() - 0.5) * d.body.w * 1.4, y: this.y - R() * d.body.h, vx: 0, vy: -0.3 - R() * 0.4, life: 30 + R() * 20, color: c, size: 1 + (R() < 0.4), grav: -0.004, ang: t * 0.3, spin: 0.12, r: 2 });   // (motes.shape: e.g. CARTRIDGE's 'polygem')
      }
      if (a.bubbles && t % a.bubbles.rate === 0) P.push({ shape: 'bubble', x: cx + (R() - 0.5) * d.body.w * 1.4, y: this.y - R() * d.body.h * 0.8, vx: 0, vy: -0.4 - R() * 0.4, life: 40 + R() * 20, color: a.bubbles.colors[(t / a.bubbles.rate) % a.bubbles.colors.length | 0], grav: -0.01, r: 1 + Math.floor(R() * 2), sway: R() * 6 });
    }
  }

  // Afterimages (the 100-KO costumes): faded copies of the last few frames trail behind when moving fast.
  drawTrail(spr) {
    if (!this.ghosts.length) return;
    const h = this.trailHist;
    h.push({ x: spr.x, y: spr.y, key: spr.texture.key, frame: spr.frame.name, flip: spr.flipX, rot: spr.rotation, sx: spr.scaleX, sy: spr.scaleY, ox: spr.originX, oy: spr.originY });
    if (h.length > 12) h.shift();
    const fast = Math.hypot(this.vx + this.lx, this.vy + this.ly) > 2.6 || ['attack', 'upb', 'airdodge', 'roll', 'limit', 'counterstrike'].includes(this.state);
    this.ghosts.forEach((gh, i) => {
      const e = h[h.length - 1 - (i + 1) * 3];
      if (!fast || !e) { gh.setVisible(false); return; }
      gh.setVisible(true).setTexture(e.key, e.frame).setPosition(e.x, e.y).setFlipX(e.flip).setRotation(e.rot).setScale(e.sx, e.sy).setOrigin(e.ox, e.oy)
        .setTint(this.vfx.trail).setTintMode(Phaser.TintModes.FILL).setAlpha(0.42 - i * 0.12);
    });
  }
}

