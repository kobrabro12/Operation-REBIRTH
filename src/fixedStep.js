// Every scene runs at the game's speed (60 steps a second) whatever the screen's refresh rate: a 120 Hz phone or a
// 144 Hz monitor used to run the menus, cutscenes and endings (which count frames in update()) two or more times too
// fast, and a 30 fps phone half as fast. MatchScene keeps its own accumulator (update(time, delta)); every scene
// whose update() takes no arguments gets wrapped here to be called once per STEP_MS of real time.
import { STEP_MS } from './config.js';

// a frame within this many ms of a full step counts as one (60 Hz screens jitter round 16.7 ms)
const SLACK = 3;
// at most this many catch-up steps a frame (a long stall doesn't fast-forward)
const MAX_STEPS = 4;

/**
 * Wraps the update() of each scene class in `scenes` that counts frames (takes no arguments) so it runs on a fixed
 * 60-a-second step. Returns the list unchanged (for the game config).
 */
export function fixedStepScenes(scenes) {
  for (const S of scenes) {
    const orig = S.prototype.update;
    if (typeof orig !== 'function' || orig.length > 0 || orig.fixedStep) continue;
    const wrapped = function (time, delta) {
      this.stepAcc = Math.max(-STEP_MS, (this.stepAcc || 0) + Math.min(delta || STEP_MS, 100));
      let n = 0;
      while (this.stepAcc >= STEP_MS - SLACK && n < MAX_STEPS) {
        this.stepAcc -= STEP_MS; n++;
        orig.call(this, time, STEP_MS);
        if (!this.sys.isActive()) { this.stepAcc = 0; break; }   // (it moved on to another scene: no more steps here)
      }
      if (n === MAX_STEPS) this.stepAcc = 0;
    };
    wrapped.fixedStep = true;
    S.prototype.update = wrapped;
  }
  return scenes;
}
