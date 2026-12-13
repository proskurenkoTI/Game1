import Phaser from 'phaser';
import { AlphabetLevelsScene } from './AlphabetLevelsScene';
import { AlphabetScene } from './AlphabetScene';
import { GameScene } from './GameScene';
import { MenuScene } from './MenuScene';
import { RecordsScene } from './RecordsScene';
import { SettingsScene } from './SettingsScene';
import { getCanvasBackground } from './theme';

export function createGame(parent: string): Phaser.Game {
  // Портретный layout — только для сенсорных устройств.
  // Иначе узкое окно браузера на большом мониторе ошибочно считалось телефоном.
  const coarsePointer =
    typeof window !== 'undefined' &&
    (navigator.maxTouchPoints > 0 ||
      window.matchMedia?.('(pointer: coarse)').matches === true);
  const portrait =
    coarsePointer && window.innerHeight > window.innerWidth;
  const width = portrait ? 540 : 960;
  const height = portrait ? 960 : 640;

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width,
    height,
    backgroundColor: getCanvasBackground(),
    scene: [MenuScene, SettingsScene, RecordsScene, GameScene, AlphabetLevelsScene, AlphabetScene],
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
  };

  return new Phaser.Game(config);
}
