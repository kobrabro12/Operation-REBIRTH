// SIZZLE: a man made of fire with a cracked magma core - Mason's first fighter from his character creator
// ("Marvin's workshop", FLAME animation pack). A TEST FIGHTER. Everything about him - stats, every move's timeline,
// his sheets - comes from the workshop export through tools/workshop/import_workshop.py (workshop/sizzleData.js,
// generated) and workshopDef.js; his fire, motions, burns, taunts and WILDFIRE are played by fighterWorkshop.js.
// This file only adds what the export doesn't carry: his colours and taunt lines.
import { SIZZLE_DATA } from './workshop/sizzleData.js';
import { workshopDef } from './workshop/workshopDef.js';

// his colours: fire red, orange, gold and white-hot, on ember black
export const PAL_SIZZLE = { outline: 0x3a0f12, deep: 0xc92a12, mid: 0xff7a1f, light: 0xffc832, core: 0xfff6cf, shade: 0x8a1c0c, void: 0x1b1f3a };

export const SIZZLE = workshopDef(SIZZLE_DATA, {
  prefix: 'sz', pal: PAL_SIZZLE, fxColor: 0xff7a1f,
  taunt: { lines: ['TOO HOT FOR YOU?', 'FEEL THE BURN!', 'STAY BACK - I BITE.', 'WHO TURNED UP THE HEAT?'] },
});
