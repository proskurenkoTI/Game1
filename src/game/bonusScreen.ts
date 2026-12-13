/**
 * Экран выбора бонуса после волны. Замораживает игру, пока игрок
 * не выберет одно из доступных улучшений.
 */
import Phaser from 'phaser';
import { MAX_BONUS_LEVEL, type DefenseBonus } from './defenseBonuses';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createButton } from './uiButton';

const DEPTH = 45;
const OVERLAY_ALPHA = 0.92;

const BUTTON_WIDTH = 380;
const BUTTON_HEIGHT = 66;
const BUTTON_GAP = 14;

export class BonusScreen {
  private container: Phaser.GameObjects.Container;

  constructor(
    scene: Phaser.Scene,
    wave: number,
    options: DefenseBonus[],
    onPick: (bonus: DefenseBonus) => void,
  ) {
    const { width, height } = scene.scale;
    const centerY = height / 2;

    this.container = scene.add.container(0, 0).setDepth(DEPTH);

    const overlay = scene.add
      .rectangle(width / 2, centerY, width, height, SHAPE_COLORS.overlay, OVERLAY_ALPHA)
      .setInteractive();

    const titleText = scene.add
      .text(width / 2, centerY - 170, `Бонус за волну ${wave}`, uiText('40px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    const hintText = scene.add
      .text(width / 2, centerY - 118, 'Выбери одно улучшение', uiText('18px', TEXT_COLORS.subtitle))
      .setOrigin(0.5);

    const totalHeight = options.length * BUTTON_HEIGHT + (options.length - 1) * BUTTON_GAP;
    const startY = centerY - totalHeight / 2 + BUTTON_HEIGHT / 2 + 10;

    const buttons = options.map((option, index) =>
      createButton(scene, width / 2, startY + index * (BUTTON_HEIGHT + BUTTON_GAP), {
        label: `${option.title} · ур. ${option.level + 1}/${MAX_BONUS_LEVEL}\n${option.description}`,
        width: BUTTON_WIDTH,
        height: BUTTON_HEIGHT,
        fontSize: '17px',
        onPress: () => onPick(option),
      }),
    );

    this.container.add([overlay, titleText, hintText, ...buttons]);
  }

  destroy(): void {
    this.container.destroy();
  }
}
