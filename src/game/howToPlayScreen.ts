/**
 * Стартовый экран инструкции «Обороны базы»:
 * карточки с нарисованными монстрами и короткими тезисами.
 */
import Phaser from 'phaser';
import { createMonsterAvatar, type MonsterKind } from './monsters';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createButton } from './uiButton';

const DEPTH = 45;
const OVERLAY_ALPHA = 0.88;
const TITLE = 'Кого печатать';
const SUBTITLE =
  'Печатай слово над монстром.\nЗелёная рамка — печатай. Красная — не печатай.';
const BUTTON_LABEL = '▶ В бой';
const BUTTON_WIDTH = 240;
const BUTTON_HEIGHT = 56;

interface MonsterCard {
  kind: MonsterKind;
  title: string;
  action: string;
  printable: boolean;
}

const MONSTERS: MonsterCard[] = [
  { kind: 'normal', title: 'Обычный', action: 'НАБЕРИ СЛОВО', printable: true },
  { kind: 'trap', title: 'Обманка', action: 'НЕ ПЕЧАТАЙ', printable: false },
  { kind: 'anagram', title: 'Анаграмма', action: 'ЗАДОМ НАПЕРЁД', printable: true },
  { kind: 'composite', title: 'Два слова', action: 'ДВА СЛОВА', printable: true },
  { kind: 'jumper', title: 'Прыгун', action: 'ПРЫГАЕТ ПО ПОЛЮ', printable: true },
  { kind: 'ghost', title: 'Призрак', action: 'ПОЧТИ ИСЧЕЗАЕТ', printable: true },
  { kind: 'bomb', title: 'Бомба', action: 'ВЗРЫВАЕТ СОСЕДЕЙ', printable: true },
  { kind: 'shield', title: 'Щит', action: 'ЗАЩИЩАЕТ СОСЕДА', printable: true },
  { kind: 'healer', title: 'Лекарь', action: '+1 ЖИЗНЬ', printable: true },
  { kind: 'boss', title: 'Босс', action: '3 ФАЗЫ СЛОВ', printable: true },
];

export class HowToPlayScreen {
  private container: Phaser.GameObjects.Container;

  constructor(scene: Phaser.Scene, onPlay: () => void) {
    const { width, height } = scene.scale;
    const portrait = height > width;
    const centerX = width / 2;

    this.container = scene.add.container(0, 0).setDepth(DEPTH);

    const overlay = scene.add
      .rectangle(centerX, height / 2, width, height, SHAPE_COLORS.overlay, OVERLAY_ALPHA)
      .setInteractive();

    const titleY = portrait ? 58 : 34;
    const subtitleY = titleY + 38;
    const columns = portrait ? 2 : 5;
    const cardWidth = portrait ? Math.min(236, (width - 64) / 2) : 164;
    const cardHeight = portrait ? 116 : 164;
    const gapX = portrait ? 14 : 12;
    const gapY = portrait ? 10 : 12;
    const rows = Math.ceil(MONSTERS.length / columns);
    const gridWidth = columns * cardWidth + (columns - 1) * gapX;
    const gridHeight = rows * cardHeight + (rows - 1) * gapY;
    const gridLeft = centerX - gridWidth / 2;
    const gridTop = portrait ? 146 : 116;

    const titleText = scene.add
      .text(centerX, titleY, TITLE, uiText('40px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    const subtitleText = scene.add
      .text(centerX, subtitleY, SUBTITLE, uiText(portrait ? '14px' : '17px', TEXT_COLORS.subtitle))
      .setOrigin(0.5)
      .setAlign('center');

    const cards: Phaser.GameObjects.GameObject[] = [];
    MONSTERS.forEach((monster, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = gridLeft + cardWidth / 2 + col * (cardWidth + gapX);
      const y = gridTop + cardHeight / 2 + row * (cardHeight + gapY);
      const border = monster.printable ? SHAPE_COLORS.button : SHAPE_COLORS.trapTint;

      const card = scene.add.container(x, y);
      const shadow = scene.add
        .rectangle(0, 5, cardWidth, cardHeight, SHAPE_COLORS.shadow, 0.38)
        .setOrigin(0.5);
      const background = scene.add
        .rectangle(0, 0, cardWidth, cardHeight, SHAPE_COLORS.panelAlt, 0.98)
        .setStrokeStyle(3, border);

      const avatar = createMonsterAvatar(scene, monster.kind);
      avatar.container.setPosition(0, portrait ? -28 : -42);
      avatar.container.setScale(portrait ? 0.62 : 0.85);

      const nameText = scene.add
        .text(
          0,
          portrait ? 8 : 18,
          monster.title,
          uiText(portrait ? '14px' : '16px', monster.printable ? TEXT_COLORS.primary : TEXT_COLORS.danger, true),
        )
        .setOrigin(0.5);

      const actionText = scene.add
        .text(
          0,
          portrait ? 32 : 46,
          monster.action,
          uiText(portrait ? '10px' : '12px', monster.printable ? TEXT_COLORS.success : TEXT_COLORS.danger, true),
        )
        .setOrigin(0.5);

      card.add([shadow, background, avatar.container, nameText, actionText]);
      cards.push(card);
    });

    const buttonY = portrait ? height - 66 : gridTop + gridHeight + 54;

    const button = createButton(scene, centerX, buttonY, {
      label: BUTTON_LABEL,
      width: BUTTON_WIDTH,
      height: BUTTON_HEIGHT,
      onPress: onPlay,
    });

    // Порядок важен: overlay первым, кнопка последней — иначе клик не дойдёт.
    this.container.add([overlay, titleText, subtitleText, ...cards, button]);
  }

  destroy(): void {
    this.container.destroy();
  }
}
