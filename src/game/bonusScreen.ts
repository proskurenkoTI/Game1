/**
 * Экран выбора способности после волны.
 * У каждой карточки есть иконка, уровень и конкретное описание эффекта.
 */
import Phaser from 'phaser';
import {
  MAX_BONUS_LEVEL,
  type DefenseBonus,
  type DefenseBonusKind,
} from './defenseBonuses';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createIcon, type IconKind } from './uiIcons';

const DEPTH = 45;
const OVERLAY_ALPHA = 0.92;

const ABILITY_UI: Record<DefenseBonusKind, { icon: IconKind; color: number }> = {
  chain: { icon: 'chain', color: SHAPE_COLORS.accentAlt },
  engineer: { icon: 'shield', color: SHAPE_COLORS.button },
  bombardier: { icon: 'bomb', color: SHAPE_COLORS.trapTint },
  comboMaster: { icon: 'flame', color: SHAPE_COLORS.sun },
};

function lettersWord(count: number): string {
  if (count === 1) return 'букву';
  if (count >= 2 && count <= 4) return 'буквы';
  return 'букв';
}

function effectText(option: DefenseBonus): string {
  const next = option.level + 1;
  switch (option.kind) {
    case 'chain':
      return `Срезает ${next} ${lettersWord(next)} у ближайшей цели.`;
    case 'engineer': {
      const shields = next >= 5 ? 3 : next >= 3 ? 2 : 1;
      return `Щитов: ${shields}. Обновление каждые 3 волны.`;
    }
    case 'bombardier':
      return `Радиус бомб +${next * 10}%. Больше очков за цепь.`;
    case 'comboMaster': {
      const heal = Math.max(3, 5 - Math.floor(next / 2));
      return `Серия: +${next * 5} очков. Лечение за ${heal} слов.`;
    }
  }
}

export class BonusScreen {
  private container: Phaser.GameObjects.Container;

  constructor(
    scene: Phaser.Scene,
    wave: number,
    options: DefenseBonus[],
    onPick: (bonus: DefenseBonus) => void,
  ) {
    const { width, height } = scene.scale;
    const portrait = height > width;
    const centerX = width / 2;
    const centerY = height / 2;

    this.container = scene.add.container(0, 0).setDepth(DEPTH);

    const overlay = scene.add
      .rectangle(centerX, centerY, width, height, SHAPE_COLORS.overlay, OVERLAY_ALPHA)
      .setInteractive();

    const fourCards = options.length > 3;
    const titleY = centerY - (portrait ? 250 : 190);
    const hintY = titleY + (portrait ? 40 : 34);
    const cardsTop = hintY + (portrait ? 54 : 48);

    const titleText = scene.add
      .text(centerX, titleY, `Способность за волну ${wave}`, uiText(portrait ? '30px' : '38px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    const hintText = scene.add
      .text(
        centerX,
        hintY,
        'Способность остаётся до конца забега.\nПовторный выбор повышает её уровень до 5.',
        uiText('16px', TEXT_COLORS.subtitle),
      )
      .setOrigin(0.5)
      .setAlign('center');

    const cardWidth = portrait ? width - 48 : 520;
    const cardHeight = fourCards ? (portrait ? 92 : 80) : portrait ? 108 : 94;
    const gap = fourCards ? (portrait ? 8 : 10) : portrait ? 12 : 14;
    const startY = cardsTop + cardHeight / 2;

    const cards = options.map((option, index) =>
      this.createCard(
        scene,
        centerX,
        startY + index * (cardHeight + gap),
        cardWidth,
        cardHeight,
        portrait,
        option,
        () => onPick(option),
      ),
    );

    this.container.add([overlay, titleText, hintText, ...cards]);
  }

  private createCard(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    portrait: boolean,
    option: DefenseBonus,
    onPress: () => void,
  ): Phaser.GameObjects.Container {
    const ui = ABILITY_UI[option.kind];
    const next = option.level + 1;
    const card = scene.add.container(x, y);

    const shadow = scene.add
      .rectangle(0, 5, width, height, SHAPE_COLORS.shadow, 0.42)
      .setOrigin(0.5);

    const background = scene.add
      .rectangle(0, 0, width, height, SHAPE_COLORS.panelAlt)
      .setStrokeStyle(3, SHAPE_COLORS.buttonBorder)
      .setInteractive({ useHandCursor: true });

    const icon = createIcon(scene, ui.icon, portrait ? 36 : 40, ui.color);
    icon.setPosition(-width / 2 + (portrait ? 36 : 44), 0);

    const title = scene.add
      .text(-width / 2 + (portrait ? 66 : 82), -22, option.title, uiText(portrait ? '18px' : '20px', TEXT_COLORS.primary, true))
      .setOrigin(0, 0.5);

    const level = scene.add
      .text(width / 2 - 20, -22, `УР. ${next}/${MAX_BONUS_LEVEL}`, uiText('14px', TEXT_COLORS.accent, true))
      .setOrigin(1, 0.5);

    const effect = scene.add
      .text(-width / 2 + (portrait ? 66 : 82), 20, effectText(option), uiText(portrait ? '13px' : '15px', TEXT_COLORS.muted))
      .setOrigin(0, 0.5)
      .setWordWrapWidth(width - (portrait ? 84 : 110));

    card.add([shadow, background, icon, title, level, effect]);

    background.on('pointerdown', () => {
      scene.tweens.add({ targets: card, scale: 0.985, duration: 55 });
      onPress();
    });
    background.on('pointerover', () => {
      background.setFillStyle(SHAPE_COLORS.panel, 1);
      background.setStrokeStyle(3, ui.color);
      scene.tweens.add({ targets: card, scale: 1.015, duration: 100 });
    });
    background.on('pointerout', () => {
      background.setFillStyle(SHAPE_COLORS.panelAlt, 1);
      background.setStrokeStyle(3, SHAPE_COLORS.buttonBorder);
      scene.tweens.add({ targets: card, scale: 1, duration: 100 });
    });

    return card;
  }

  destroy(): void {
    this.container.destroy();
  }
}
