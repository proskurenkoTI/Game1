/**
 * Стартовый экран инструкции режима «Оборона базы»:
 * таблица монстров, которых можно и нельзя печатать, и кнопка «В бой».
 */
import Phaser from 'phaser';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createButton } from './uiButton';

const DEPTH = 45;
const OVERLAY_ALPHA = 0.88;

const TITLE = 'Как играть';
const SUBTITLE = 'Печатай слово над монстром. Обманку печатать нельзя.';

interface MonsterRow {
  name: string;
  printable: boolean;
  property: string;
}

const MONSTERS: MonsterRow[] = [
  { name: 'Обычный', printable: true, property: 'набрать слово' },
  { name: 'Анаграмма', printable: true, property: 'слово задом наперёд' },
  { name: 'Два слова', printable: true, property: 'оба слова через пробел' },
  { name: 'Прыгун', printable: true, property: 'смещается по полю' },
  { name: 'Призрак', printable: true, property: 'временно исчезает' },
  { name: 'Бомба', printable: true, property: 'взрыв снимает соседей' },
  { name: 'Щит', printable: true, property: 'защищает соседа' },
  { name: 'Лекарь', printable: true, property: 'возвращает жизнь' },
  { name: 'Босс', printable: true, property: '3 фазы, +50 очков' },
  { name: 'Обманка', printable: false, property: 'полный набор отнимает жизнь' },
];

const BUTTON_LABEL = '▶ В бой';
const BUTTON_WIDTH = 240;
const BUTTON_HEIGHT = 56;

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

    const titleY = portrait ? 74 : 38;
    const subtitleY = titleY + 40;
    const panelTop = portrait ? 150 : 100;
    const panelWidth = portrait ? width - 40 : width - 80;
    const panelHeight = portrait ? 470 : 400;
    const panelCenterY = panelTop + panelHeight / 2;
    const fontSize = portrait ? '13px' : '16px';
    const headerSize = portrait ? '12px' : '14px';
    const rowHeight = portrait ? 24 : 27;
    const tableLeft = centerX - panelWidth / 2 + 24;
    const printX = tableLeft + (portrait ? 150 : 280);
    const propertyX = printX + (portrait ? 74 : 100);
    const rowStart = panelTop + 58;
    const buttonY = portrait ? panelTop + panelHeight + 58 : 558;

    const panel = scene.add
      .rectangle(
        centerX,
        panelCenterY,
        panelWidth,
        panelHeight,
        SHAPE_COLORS.panelAlt,
        0.96,
      )
      .setStrokeStyle(4, SHAPE_COLORS.buttonBorder);

    const titleText = scene.add
      .text(centerX, titleY, TITLE, uiText('42px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    const subtitleText = scene.add
      .text(centerX, subtitleY, SUBTITLE, uiText(portrait ? '15px' : '18px', TEXT_COLORS.subtitle))
      .setOrigin(0.5);

    const headerY = panelTop + 28;
    const headers = [
      scene.add
        .text(tableLeft, headerY, 'МОНСТР', uiText(headerSize, TEXT_COLORS.hint, true))
        .setOrigin(0, 0.5),
      scene.add
        .text(printX, headerY, 'ПЕЧАТАТЬ', uiText(headerSize, TEXT_COLORS.hint, true))
        .setOrigin(0, 0.5),
      scene.add
        .text(propertyX, headerY, 'СВОЙСТВО', uiText(headerSize, TEXT_COLORS.hint, true))
        .setOrigin(0, 0.5),
    ];

    const divider = scene.add
      .rectangle(centerX, headerY + 18, panelWidth - 48, 2, SHAPE_COLORS.line, 0.55);

    const rows: Phaser.GameObjects.GameObject[] = [];
    MONSTERS.forEach((monster, index) => {
      const y = rowStart + index * rowHeight;

      if (!monster.printable) {
        rows.push(
          scene.add
            .rectangle(
              centerX,
              y,
              panelWidth - 40,
              rowHeight - 2,
              SHAPE_COLORS.trapTint,
              0.12,
            )
            .setOrigin(0.5),
        );
      }

      rows.push(
        scene.add
          .text(
            tableLeft,
            y,
            monster.name,
            uiText(fontSize, monster.printable ? TEXT_COLORS.primary : TEXT_COLORS.danger, true),
          )
          .setOrigin(0, 0.5),
      );
      rows.push(
        scene.add
          .text(
            printX,
            y,
            monster.printable ? 'ДА' : 'НЕТ',
            uiText(fontSize, monster.printable ? TEXT_COLORS.success : TEXT_COLORS.danger, true),
          )
          .setOrigin(0, 0.5),
      );
      rows.push(
        scene.add
          .text(
            propertyX,
            y,
            monster.property,
            uiText(fontSize, monster.printable ? TEXT_COLORS.muted : TEXT_COLORS.danger),
          )
          .setOrigin(0, 0.5),
      );

      if (index < MONSTERS.length - 1) {
        rows.push(
          scene.add
            .rectangle(centerX, y + rowHeight / 2, panelWidth - 48, 1, SHAPE_COLORS.line, 0.3),
        );
      }
    });

    const note = scene.add
      .text(
        centerX,
        panelTop + panelHeight - 24,
        'Обманка выглядит как обычный монстр, но полный набор слова отнимает жизнь.',
        uiText(portrait ? '12px' : '14px', TEXT_COLORS.muted),
      )
      .setOrigin(0.5)
      .setWordWrapWidth(panelWidth - 48);

    const button = createButton(scene, centerX, buttonY, {
      label: BUTTON_LABEL,
      width: BUTTON_WIDTH,
      height: BUTTON_HEIGHT,
      onPress: onPlay,
    });

    // Порядок важен: overlay первым, кнопка последней — иначе клик не дойдёт.
    this.container.add([
      overlay,
      panel,
      titleText,
      subtitleText,
      ...headers,
      divider,
      ...rows,
      note,
      button,
    ]);
  }

  destroy(): void {
    this.container.destroy();
  }
}
