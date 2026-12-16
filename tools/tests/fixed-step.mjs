// Every scene runs at 60 steps a second whatever the screen's refresh rate (src/fixedStep.js): a 30 Hz phone, a 60 Hz
// screen, a 120 Hz phone or a 240 Hz monitor all step a frame-counting scene 60 times a second.
import assert from 'node:assert/strict';
import { fixedStepScenes } from '../../src/fixedStep.js';
for (const hz of [30, 60, 90, 120, 144, 240]) {
  class A { constructor() { this.n = 0; this.sys = { isActive: () => true }; } update() { this.n++; } }
  fixedStepScenes([A]); const a = new A();
  for (let i = 0; i < hz * 10; i++) a.update(0, (1000 / hz) * (1 + (Math.random() - 0.5) * 0.04));
  assert.ok(Math.abs(a.n / 10 - 60) < 1, hz + ' Hz ran ' + a.n / 10 + ' steps a second');
}
class B { constructor() { this.n = 0; } update(time, delta) { this.n += delta; } }
fixedStepScenes([B]); assert.equal(B.prototype.update.fixedStep, undefined, 'a scene with its own (time, delta) update keeps it');
console.log('PASS every scene steps 60 times a second at 30-240 Hz');
