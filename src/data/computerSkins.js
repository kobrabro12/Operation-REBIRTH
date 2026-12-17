// The COMPUTER and VIDEO-GAME costumes: anyone wearing one in WIPERWARE's fight unlocks his secret phase - THE POP-UP
// HEART, fought inside his screen instead of FORMAT C: (src/stage/wiperwareTV.js). Mason's pick: "anything computer
// and video game related". Fighter id -> costume names ('*' = every costume of that fighter).
import { skinInfo } from '../fighters/skins.js';

export const COMPUTER_SKINS = {
  'soul-summoner': ['1-BIT'],
  'hero-knight': ['1-BIT', '16-BIT HERO', 'CYBERBLADE', 'HYLIAN HERO'],
  nu: ['1-BIT', 'VAPORWAVE', 'BLOCK BOSS'],
  'what-once-was': ['1-BIT', 'DIAL-UP', 'ROOT ACCESS', 'FRUTIGER'],
  aero: ['1-BIT', 'HOLO 2K', 'AERO64'],
  'mr-wake': ['1-BIT'],
  devoted: ['CARTRIDGE'],
  gnash: ['HIGH SCORE', 'INFECTED.EXE'],
  vanta: ['GLITCHWAVE', 'OUTRUN'],
  null: ['DOT MATRIX', 'NIGHT CARTRIDGE', 'WORLD WARRIOR', 'CRYSTAL HERO'],
  melodie: ['NEW GAME+', 'TRUE ENDING', 'BAD ENDING'],
  webw: '*',
  'young-link': '*',
};

/** Is fighter `id` in costume number `skin` wearing a computer / video-game costume? */
export function isComputerSkin(id, skin) {
  const list = COMPUTER_SKINS[id]; if (!list) return false;
  if (list === '*') return true;
  const s = skinInfo(id, skin);
  return !!s && list.includes(s.name);
}
