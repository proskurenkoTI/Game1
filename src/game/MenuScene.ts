/**
 * Главное меню: выбор режима игры, рекорды и настройки.
 * Оформлено как аркадный терминал: карточки режимов, неоновые акценты.
 */
import Phaser from 'phaser';
import { SHAPE_COLORS, TEXT_COLORS, applyCanvasTheme, uiText } from './theme';
import { createIcon, type IconKind } from './uiIcons';
import { createButton } from './uiButton';

const TITLE = 'Печатай и стреляй';
const TAGLINE = 'TYPING ARCADE · DEFENSE PROTOCOL';
const HINT = 'Печатай слова, защищай базу и собирай способности.';

const DEFENSE_TITLE = 'Оборона базы';
const DEFENSE_DESCRIPTION = 'Волны, боссы, события и прокачка';
const ALPHABET_TITLE = 'Азбука';
const ALPHABET_DESCRIPTION = '50 уровней слепой печати';

const RECORDS_LABEL = 'Рекорды';
const SETTINGS_LABEL = 'Настройки';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    applyCanvasTheme(this);

    const { width, height } = this.scale;
    const centerX = width / 2;
    const portrait = height > width;

    const titleY = portrait ? 154 : 92;
    const taglineY = titleY + 42;
    const hintY = titleY + 78;

    const signWidth = portrait ? Math.min(width - 64, 480) : 620;
    this.add
      .rectangle(
        centerX,
        titleY + 25,
        signWidth,
        150,
        SHAPE_COLORS.panel,
        0.96,
      )
      .setStrokeStyle(4, SHAPE_COLORS.buttonBorder);

    this.add
      .text(centerX, titleY, TITLE, uiText('50px', TEXT_COLORS.primary, true))
      .setOrigin(0.5);

    this.add
      .text(centerX, taglineY, TAGLINE, uiText('12px', TEXT_COLORS.hint, true))
      .setOrigin(0.5)
      .setAlpha(0.9);

    this.add
      .text(centerX, hintY, HINT, uiText('17px', TEXT_COLORS.subtitle))
      .setOrigin(0.5)
      .setAlign('center')
      .setWordWrapWidth(width - 80);

    const cardWidth = portrait ? Math.min(width - 64, 440) : 360;
    const cardHeight = portrait ? 140 : 150;
    const cardGap = portrait ? 18 : 36;
    const firstCardY = portrait ? 380 : 305;
    const sideOffset = portrait ? 0 : (cardWidth + cardGap) / 2;

    this.createModeCard(
      centerX - sideOffset,
      firstCardY,
      cardWidth,
      cardHeight,
      'castle',
      DEFENSE_TITLE,
      DEFENSE_DESCRIPTION,
      SHAPE_COLORS.buttonBorder,
      () => this.startGame(),
    );

    this.createModeCard(
      centerX + sideOffset,
      portrait ? firstCardY + cardHeight + cardGap : firstCardY,
      cardWidth,
      cardHeight,
      'book',
      ALPHABET_TITLE,
      ALPHABET_DESCRIPTION,
      SHAPE_COLORS.accentAlt,
      () => this.openAlphabetLevels(),
    );

    const smallWidth = portrait ? 210 : 220;
    const smallGap = 16;
    const smallY = portrait
      ? firstCardY + 2 * cardHeight + cardGap + 84
      : 505;
    const smallOffset = (smallWidth + smallGap) / 2;

    createButton(this, centerX - smallOffset, smallY, {
      label: RECORDS_LABEL,
      width: smallWidth,
      height: 52,
      fontSize: '18px',
      variant: 'secondary',
      onPress: () => this.openRecords(),
    });

    createButton(this, centerX + smallOffset, smallY, {
      label: SETTINGS_LABEL,
      width: smallWidth,
      height: 52,
      fontSize: '18px',
      variant: 'secondary',
      onPress: () => this.openSettings(),
    });

    this.add
      .text(
        centerX,
        height - 24,
        'v1.0 · TYPING ARCADE',
        uiText('12px', TEXT_COLORS.onField),
      )
      .setOrigin(0.5)
      .setStroke('#1f2a12', 3)
      .setAlpha(0.8);
  }

  private createModeCard(
    x: number,
    y: number,
    width: number,
    height: number,
    icon: IconKind,
    title: string,
    description: string,
    accent: number,
    onPress: () => void,
  ): void {
    const container = this.add.container(x, y);

    const shadow = this.add
      .rectangle(0, 7, width, height, SHAPE_COLORS.shadow, 0.7)
      .setOrigin(0.5);

    const background = this.add
      .rectangle(0, 0, width, height, SHAPE_COLORS.panel)
      .setStrokeStyle(2, SHAPE_COLORS.line)
      .setInteractive({ useHandCursor: true });

    const accentLine = this.add
      .rectangle(-width / 2 + 2, 0, 4, height - 24, accent)
      .setOrigin(0, 0.5);

    const iconContainer = createIcon(this, icon, 46, accent);
    iconContainer.setPosition(-width / 2 + 42, -4);

    const titleText = this.add
      .text(-width / 2 + 78, -24, title, uiText('24px', TEXT_COLORS.primary, true))
      .setOrigin(0, 0.5);

    const descriptionText = this.add
      .text(
        -width / 2 + 78,
        16,
        description,
        uiText('14px', TEXT_COLORS.muted),
      )
      .setOrigin(0, 0.5)
      .setWordWrapWidth(width - 130);

    const arrow = this.add
      .text(width / 2 - 28, 0, '→', uiText('26px', TEXT_COLORS.accent, true))
      .setOrigin(0.5);

    container.add([
      shadow,
      background,
      accentLine,
      iconContainer,
      titleText,
      descriptionText,
      arrow,
    ]);

    background.on('pointerdown', () => {
      this.tweens.add({ targets: container, scale: 0.985, duration: 55 });
      onPress();
    });
    background.on('pointerover', () => {
      background.setFillStyle(SHAPE_COLORS.panelAlt, 1);
      background.setStrokeStyle(2, accent);
      arrow.setX(width / 2 - 22);
      this.tweens.add({ targets: container, scale: 1.015, duration: 100 });
    });
    background.on('pointerout', () => {
      background.setFillStyle(SHAPE_COLORS.panel, 1);
      background.setStrokeStyle(2, SHAPE_COLORS.line);
      arrow.setX(width / 2 - 28);
      this.tweens.add({ targets: container, scale: 1, duration: 100 });
    });
  }

  private startGame(): void {
    this.scene.start('GameScene');
  }

  private openAlphabetLevels(): void {
    this.scene.start('AlphabetLevelsScene');
  }

  private openRecords(): void {
    this.scene.start('RecordsScene');
  }

  private openSettings(): void {
    this.scene.start('SettingsScene');
  }
}
