import Phaser from 'phaser';
import { AlphabetLevelsScene } from './AlphabetLevelsScene';
import { AlphabetScene } from './AlphabetScene';
import { GameScene } from './GameScene';
import { MenuScene } from './MenuScene';
import { RecordsScene } from './RecordsScene';
import { SettingsScene } from './SettingsScene';
import { getCanvasBackground } from './theme';

/**
 * Портретный layout только для мобильных устройств.
 * Учитываем touch, мобильный user agent, размер экрана и orientation media query,
 * чтобы узкое окно десктопа не включало телефонный режим.
 */
export function isPortraitLayout(): boolean {
  if (typeof window === 'undefined') return false;

  const mobileUserAgent = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const smallTouchScreen =
    navigator.maxTouchPoints > 1 &&
    Math.min(window.screen.width, window.screen.height) <= 900;
  const mobile = mobileUserAgent || smallTouchScreen;
  if (!mobile) return false;

  const portraitQuery = window.matchMedia?.('(orientation: portrait)').matches === true;
  const screenPortrait = window.screen.height >= window.screen.width;
  const viewportPortrait = window.innerHeight > window.innerWidth;
  return portraitQuery || screenPortrait || viewportPortrait;
}

export function createGame(parent: string): Phaser.Game {
  const portrait = isPortraitLayout();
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
