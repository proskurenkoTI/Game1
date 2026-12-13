/**
 * Экран выбора сложности режима «Оборона базы».
 * После выбора запускает GameScene с нужными модификаторами.
 */
import Phaser from 'phaser';
import { DEFENSE_DIFFICULTIES } from './defenseDifficulty';
import { TEXT_COLORS, applyCanvasTheme, uiText } from './theme';
import { createButton } from './uiButton';

const TITLE = 'Оборона базы';
const HINT = 'Выбери сложность забега';
const HOME_LABEL = '🏠 В меню';

const BUTTON_WIDTH = 440;
const BUTTON_HEIGHT = 78;
const BUTTON_GAP = 18;
const FIRST_BUTTON_Y = 260;
const HOME_Y = 590;

export class DifficultyScene extends Phaser.Scene {
  constructor() {
    super('DifficultyScene');
  }

  create(): void {
    applyCanvasTheme(this);

    const { width } = this.scale;
    const centerX = width / 2;

    this.add
      .text(centerX, 120, TITLE, uiText('44px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    this.add
      .text(centerX, 176, HINT, uiText('18px', TEXT_COLORS.subtitle))
      .setOrigin(0.5);

    DEFENSE_DIFFICULTIES.forEach((difficulty, index) => {
      createButton(this, centerX, FIRST_BUTTON_Y + index * (BUTTON_HEIGHT + BUTTON_GAP), {
        label: `${difficulty.title}\n${difficulty.description}`,
        width: BUTTON_WIDTH,
        height: BUTTON_HEIGHT,
        fontSize: '18px',
        onPress: () => this.startDefense(difficulty.id),
      });
    });

    createButton(this, centerX, HOME_Y, {
      label: HOME_LABEL,
      width: 220,
      height: 48,
      onPress: () => this.scene.start('MenuScene'),
    });
  }

  private startDefense(difficulty: 'calm' | 'normal' | 'hard'): void {
    this.scene.start('GameScene', { difficulty });
  }
}
