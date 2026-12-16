import './phaser-global.js';                         // must stay the first import: sets the global Phaser
import './fonts/fonts.css';                          // the pixel font, served with the game (no Google Fonts request)
import { setupOffline } from './pwa.js';
import './webp.js';                                  // load the build's WebP copies of rich images (before any scene)
import {SoulUpgradeScene} from './scenes/SoulUpgradeScene.js';
import {SoulEvolutionScene} from './scenes/SoulEvolutionScene.js';
import {SoulRewardScene} from './scenes/SoulRewardScene.js';
import {SoulBattleScene} from './scenes/SoulBattleScene.js';
import {SoulTeamScene} from './scenes/SoulTeamScene.js';
import {SoulBoardScene} from './scenes/SoulBoardScene.js';
import {PHONE_DEVICE} from './performance.js';
import { fixedStepScenes } from './fixedStep.js';
// Operation REBIRTH - entry point.
import { VIEW_W, VIEW_H } from './config.js';
import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { OptionsScene } from './scenes/OptionsScene.js';
import { OtherScene } from './scenes/OtherScene.js';
import { TrinketsScene } from './scenes/TrinketsScene.js';
import { AchievementsScene } from './scenes/AchievementsScene.js';
import { TrophyHallScene } from './scenes/TrophyHallScene.js';
import { BossFightsScene } from './scenes/BossFightsScene.js';
import { BossRewardScene } from './scenes/BossRewardScene.js';
import { WiperLossScene } from './scenes/WiperLossScene.js';
import { FilesScene } from './scenes/FilesScene.js';
import { ArchiveScene } from './scenes/ArchiveScene.js';
import { RecordsScene } from './scenes/RecordsScene.js';
import { MilestoneScene } from './scenes/MilestoneScene.js';
import { TestFightersScene } from './scenes/TestFightersScene.js';
import { ShopScene } from './scenes/ShopScene.js';
import { LostScene } from './scenes/LostScene.js';
import { SetupScene } from './scenes/SetupScene.js';
import { StageSelectScene } from './scenes/StageSelectScene.js';
import { SelectScene } from './scenes/SelectScene.js';
import { MatchScene } from './scenes/MatchScene.js';
import { ResultsScene } from './scenes/ResultsScene.js';
import { ChallengesScene } from './scenes/ChallengesScene.js';
import { WinScene } from './scenes/WinScene.js';
import { ClassicScene } from './scenes/ClassicScene.js';
import { ClassicEndingScene } from './scenes/ClassicEndingScene.js';
import { StoryScene } from './scenes/StoryScene.js';
import { StoryCutScene } from './scenes/StoryCutScene.js';

const config = {
  type: Phaser.WEBGL,
  parent: 'game',
  width: VIEW_W,
  height: VIEW_H,
  backgroundColor: '#0b0a14',
  pixelArt: true,
  resolution:1,
  fps:{target:60,limit:PHONE_DEVICE?60:0},
  roundPixels: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: fixedStepScenes([BootScene, TitleScene, MenuScene, OptionsScene, OtherScene, ChallengesScene, TrinketsScene, SoulBoardScene, SoulTeamScene, SoulBattleScene, SoulRewardScene, SoulEvolutionScene, SoulUpgradeScene, AchievementsScene, TrophyHallScene, BossFightsScene, BossRewardScene, WiperLossScene, RecordsScene, FilesScene, ArchiveScene, MilestoneScene, TestFightersScene, ShopScene, LostScene, SetupScene, StageSelectScene, SelectScene, MatchScene, WinScene, ResultsScene, ClassicScene, ClassicEndingScene, StoryScene, StoryCutScene]),   // (every scene at 60 steps a second on any screen - fixedStep.js)
};

// Wait (briefly) for the pixel font so text doesn't flash in a fallback font.
const fontReady = document.fonts ? document.fonts.load('10px "Press Start 2P"') : Promise.resolve();
Promise.race([fontReady, new Promise((r) => setTimeout(r, 2500))]).finally(() => {
  window.game = new Phaser.Game(config);
  setupOffline();                                     // offline play + UPDATE READY on the title (src/pwa.js)
});
