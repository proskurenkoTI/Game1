/**
 * Главное меню в стиле мультяшной обороны газона:
 * небо, облака, дом, дерево, деревянная панель и живые зомби.
 * Дом и дерево стоят на месте, зомби реагируют на наведение и клик.
 */
import Phaser from 'phaser';
import { createMonsterAvatar, type MonsterKind } from './monsters';
import { SHAPE_COLORS, TEXT_COLORS, applyCanvasTheme, uiText } from './theme';
import { createIcon, type IconKind } from './uiIcons';

const TITLE = 'ПЕЧАТАЙ И СТРЕЛЯЙ';
const TAGLINE = 'ЗАЩИТИ ГАЗОН СЛОВАМИ';
const PANEL_LABEL = 'ВЫБЕРИ РЕЖИМ';

const DEFENSE_TITLE = 'Оборона базы';
const DEFENSE_DESCRIPTION = 'Волны, зомби, боссы и способности';
const ALPHABET_TITLE = 'Азбука';
const ALPHABET_DESCRIPTION = 'Тренажёр слепой печати';

const ZOMBIE_PHRASES = ['МОЗГИ!', 'ЕЩЁ!', 'ГР-Р-Р!', 'ТУК-ТУК'];

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create(): void {
    // Фоновая тема без кустов и ромашек: в меню они не нужны.
    applyCanvasTheme(this, false);

    const { width, height } = this.scale;
    const centerX = width / 2;
    const portrait = height > width;

    this.drawWorld(width, height, portrait);

    const signY = portrait ? 74 : 62;
    this.drawTitleSign(centerX, signY, portrait ? width - 44 : 560);

    const panelTop = portrait ? 160 : 150;
    const panelHeight = portrait ? 520 : 400;
    const panelWidth = portrait ? width - 32 : 520;
    this.drawWoodPanel(centerX, panelTop + panelHeight / 2, panelWidth, panelHeight);

    const labelY = panelTop + 22;
    this.add
      .text(centerX, labelY, PANEL_LABEL, uiText(portrait ? '15px' : '16px', TEXT_COLORS.onField, true))
      .setOrigin(0.5)
      .setStroke('#3f2410', 3);

    const cardWidth = portrait ? Math.min(width - 88, 430) : 440;
    const cardHeight = portrait ? 96 : 88;
    const firstCardY = panelTop + (portrait ? 92 : 82);

    this.createModeCard(
      centerX,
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
      centerX,
      firstCardY + cardHeight + 16,
      cardWidth,
      cardHeight,
      'book',
      ALPHABET_TITLE,
      ALPHABET_DESCRIPTION,
      SHAPE_COLORS.accentAlt,
      () => this.openAlphabetLevels(),
    );

    const smallWidth = portrait ? 148 : 150;
    const smallY = panelTop + panelHeight - (portrait ? 118 : 62);
    const smallOffset = smallWidth + 8;

    this.createIconButton(
      centerX - smallOffset,
      smallY,
      smallWidth,
      48,
      'trophy',
      'Рекорды',
      () => this.openRecords(),
    );
    this.createIconButton(
      centerX,
      smallY,
      smallWidth,
      48,
      'book',
      'Обучение',
      () => this.scene.start('GameScene', { forceTutorial: true }),
    );
    this.createIconButton(
      centerX + smallOffset,
      smallY,
      smallWidth,
      48,
      'gear',
      'Настройки',
      () => this.openSettings(),
    );

    this.drawMenuZombie('normal', portrait ? width * 0.18 : width * 0.1, portrait ? height * 0.88 : height * 0.86, portrait ? 1.6 : 2.05);
    this.drawMenuZombie('jumper', portrait ? width * 0.84 : width * 0.9, portrait ? height * 0.91 : height * 0.88, portrait ? 1.4 : 1.85);
  }

  // ── Мир ────────────────────────────────────────────────────────────

  private drawWorld(width: number, height: number, portrait: boolean): void {
    const skyHeight = portrait ? height * 0.46 : height * 0.5;

    const sky = this.add.graphics().setDepth(-100);
    sky.fillGradientStyle(0x69c6eb, 0x69c6eb, 0xc7f0fb, 0xc7f0fb, 1);
    sky.fillRect(0, 0, width, skyHeight + 24);

    // Дальние холмы за газоном.
    this.add
      .ellipse(width * 0.18, skyHeight + 10, width * 0.72, 150, 0x8cce5f)
      .setDepth(-98);
    this.add
      .ellipse(width * 0.84, skyHeight + 18, width * 0.78, 176, 0x7cc251)
      .setDepth(-98);

    const lawn = this.add.graphics().setDepth(-97);
    lawn.fillGradientStyle(0x8bd35a, 0x8bd35a, 0x5cae38, 0x5cae38, 1);
    lawn.fillRect(0, skyHeight, width, height - skyHeight);

    this.drawLawnTexture(width, height, skyHeight);

    this.drawCloud(width * 0.13, skyHeight * 0.22, 1);
    this.drawCloud(width * 0.7, skyHeight * 0.16, 0.82);
    this.drawCloud(width * 0.43, skyHeight * 0.36, 0.55);

    this.drawHouse(
      portrait ? width * 0.13 : width * 0.115,
      portrait ? skyHeight - 34 : skyHeight + 26,
      portrait ? 0.58 : 0.82,
    );

    this.drawTree(
      portrait ? width * 0.86 : width * 0.9,
      portrait ? skyHeight + 18 : skyHeight + 84,
      portrait ? 0.6 : 0.92,
    );
  }

  private drawLawnTexture(width: number, height: number, skyHeight: number): void {
    const tufts = this.add.graphics().setDepth(-96);
    tufts.lineStyle(2, 0x3f8a2a, 0.2);
    const columns = width < height ? 7 : 12;
    const rows = width < height ? 10 : 6;
    const lawnHeight = height - skyHeight - 20;

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < columns; col += 1) {
        const x = width * ((col + 0.5) / columns) + (((row * 13 + col * 7) % 13) - 6);
        const y = skyHeight + 24 + lawnHeight * ((row + 0.35) / rows) + (((row * 5 + col * 11) % 11) - 5);
        tufts.lineBetween(x - 4, y, x, y - 7);
        tufts.lineBetween(x + 4, y, x, y - 7);
        tufts.lineBetween(x, y, x, y - 9);
      }
    }

    const lightPatches: [number, number, number][] = [
      [0.22, 0.7, 0.16],
      [0.76, 0.82, 0.14],
      [0.5, 0.94, 0.2],
    ];
    for (const [fx, fy, fr] of lightPatches) {
      this.add
        .ellipse(width * fx, height * fy, width * fr, width * fr * 0.38, 0x9be066, 0.14)
        .setDepth(-96);
    }
  }

  private drawCloud(x: number, y: number, scale: number): void {
    const cloud = this.add.container(x, y).setDepth(-95);
    const parts: [number, number, number][] = [
      [-34, 4, 20],
      [-12, -7, 27],
      [18, -3, 24],
      [40, 6, 17],
    ];
    for (const [px, py, radius] of parts) {
      cloud.add(this.add.circle(px * scale, py * scale, radius * scale, 0xffffff, 0.9));
    }
    cloud.setAlpha(0.88);

    this.tweens.add({
      targets: cloud,
      x: x + 24,
      duration: 6000 + Math.random() * 2500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawHouse(x: number, y: number, scale: number): Phaser.GameObjects.Container {
    const house = this.add.container(x, y).setDepth(-90).setScale(scale);

    const body = this.add
      .rectangle(0, 20, 220, 140, 0xf2d9a2)
      .setStrokeStyle(3, 0x6d4b2a);

    const roof = this.add.graphics();
    roof.fillStyle(0xb74c3e, 1);
    roof.lineStyle(3, 0x6b2d26, 1);
    roof.beginPath();
    roof.moveTo(-130, -42);
    roof.lineTo(130, -42);
    roof.lineTo(0, -138);
    roof.closePath();
    roof.fillPath();
    roof.strokePath();

    const chimney = this.add
      .rectangle(64, -96, 28, 58, 0x9c5a3c)
      .setStrokeStyle(2, 0x5e3320);

    const door = this.add
      .rectangle(-58, 56, 44, 76, 0x6b4428)
      .setStrokeStyle(2, 0x3f2814);
    const knob = this.add.circle(-43, 56, 3, 0xf5c542);

    const windowY = 34;
    const windowAX = 20;
    const windowBX = 82;
    const windowA = this.add
      .rectangle(windowAX, windowY, 38, 36, 0x9adcf2)
      .setStrokeStyle(2, 0x6d4b2a);
    const windowB = this.add
      .rectangle(windowBX, windowY, 38, 36, 0x9adcf2)
      .setStrokeStyle(2, 0x6d4b2a);
    const windowBarA1 = this.add.rectangle(windowAX, windowY, 38, 3, 0x6d4b2a);
    const windowBarA2 = this.add.rectangle(windowAX, windowY, 3, 36, 0x6d4b2a);
    const windowBarB1 = this.add.rectangle(windowBX, windowY, 38, 3, 0x6d4b2a);
    const windowBarB2 = this.add.rectangle(windowBX, windowY, 3, 36, 0x6d4b2a);

    const step = this.add
      .rectangle(-58, 96, 70, 12, 0x8a8a8a)
      .setStrokeStyle(2, 0x5f5f5f);

    house.add([
      body,
      roof,
      chimney,
      door,
      knob,
      windowA,
      windowB,
      windowBarA1,
      windowBarA2,
      windowBarB1,
      windowBarB2,
      step,
    ]);

    this.drawChimneySmoke(house, 64, -130, scale);
    return house;
  }

  private drawChimneySmoke(house: Phaser.GameObjects.Container, x: number, y: number, scale: number): void {
    for (let i = 0; i < 3; i += 1) {
      const puff = this.add
        .circle(x, y, (7 + i * 2) * scale, 0xffffff, 0.42)
        .setDepth(-89);
      house.add(puff);
      this.tweens.add({
        targets: puff,
        y: y - 46 * scale,
        x: x + 14 * scale,
        alpha: 0,
        duration: 2600 + i * 700,
        delay: i * 900,
        repeat: -1,
        ease: 'Sine.easeOut',
      });
    }
  }

  private drawTree(x: number, y: number, scale: number): Phaser.GameObjects.Container {
    const tree = this.add.container(x, y).setDepth(-91).setScale(scale);

    const trunk = this.add.rectangle(0, 34, 34, 154, 0x8a5a2b);
    const branchA = this.add.rectangle(-28, 6, 64, 16, 0x8a5a2b).setAngle(-25);
    const branchB = this.add.rectangle(28, 6, 64, 16, 0x8a5a2b).setAngle(25);

    const canopy = this.add.container(0, -48);
    const leaves: [number, number, number][] = [
      [-56, 14, 48],
      [-18, -18, 58],
      [34, -8, 52],
      [72, 18, 42],
      [8, 28, 60],
      [-34, 40, 44],
    ];
    for (const [lx, ly, radius] of leaves) {
      canopy.add(this.add.circle(lx, ly, radius, 0x3f7d20, 1));
      canopy.add(this.add.circle(lx - 9, ly - 11, radius * 0.58, 0x5b9e34, 0.8));
    }

    tree.add([trunk, branchA, branchB, canopy]);

    return tree;
  }

  // ── Живые зомби ────────────────────────────────────────────────────

  private drawMenuZombie(kind: MonsterKind, x: number, y: number, scale: number): void {
    const zombie = this.add.container(x, y).setDepth(-60);
    const shadow = this.add.ellipse(0, 30, 54, 16, 0x1f2a12, 0.26);
    const avatar = createMonsterAvatar(this, kind).container;

    const zone = this.add
      .zone(0, -4, 100, 130)
      .setInteractive({ useHandCursor: true });

    zombie.add([shadow, avatar, zone]);
    zombie.setScale(scale);

    this.tweens.add({
      targets: zombie,
      y: y - 8,
      duration: 900 + Math.random() * 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    zone.on('pointerover', () => {
      this.tweens.add({ targets: zombie, scale: scale * 1.08, duration: 140, ease: 'Sine.easeOut' });
    });
    zone.on('pointerout', () => {
      this.tweens.add({ targets: zombie, scale, duration: 140, ease: 'Sine.easeOut' });
    });
    zone.on('pointerdown', () => {
      const phrase = Phaser.Utils.Array.GetRandom(ZOMBIE_PHRASES);
      const bubble = this.add
        .text(zombie.x, zombie.y - 92, phrase, uiText('20px', TEXT_COLORS.primary, true))
        .setOrigin(0.5)
        .setDepth(30)
        .setStroke('#fff8dc', 5)
        .setScale(0.6);
      this.tweens.add({
        targets: bubble,
        y: bubble.y - 28,
        alpha: 0,
        scale: 1,
        duration: 900,
        ease: 'Sine.easeOut',
        onComplete: () => bubble.destroy(),
      });
      this.tweens.add({
        targets: zombie,
        angle: -6,
        duration: 80,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut',
        onComplete: () => zombie.setAngle(0),
      });
    });
  }

  // ── Деревянные панели и кнопки ─────────────────────────────────────

  private drawTitleSign(centerX: number, y: number, width: number): void {
    const graphics = this.add.graphics().setDepth(10);

    // Тень и деревянная доска.
    graphics.fillStyle(SHAPE_COLORS.shadow, 0.35);
    graphics.fillRoundedRect(centerX - width / 2 + 4, y - 44 + 6, width, 92, 14);
    graphics.fillStyle(0x7a4a22, 1);
    graphics.lineStyle(4, 0x3f2410, 1);
    graphics.fillRoundedRect(centerX - width / 2, y - 46, width, 92, 14);
    graphics.strokeRoundedRect(centerX - width / 2, y - 46, width, 92, 14);

    // Доски и прожилки.
    graphics.lineStyle(1, 0xa86a34, 0.75);
    graphics.lineBetween(centerX - width / 2 + 22, y - 14, centerX + width / 2 - 22, y - 14);
    graphics.lineBetween(centerX - width / 2 + 22, y + 22, centerX + width / 2 - 22, y + 22);
    graphics.lineStyle(1, 0x4a2b14, 0.6);
    graphics.lineBetween(centerX - width / 2 + 34, y - 30, centerX - width / 2 + 120, y - 30);
    graphics.lineBetween(centerX + width / 2 - 150, y + 2, centerX + width / 2 - 46, y + 2);

    // Болты по углам.
    for (const bx of [centerX - width / 2 + 14, centerX + width / 2 - 14]) {
      for (const by of [y - 34, y + 34]) {
        graphics.fillStyle(0xc9a15c, 1);
        graphics.fillCircle(bx, by, 4);
        graphics.lineStyle(1, 0x5b3a18, 1);
        graphics.strokeCircle(bx, by, 4);
      }
    }

    this.add
      .text(centerX, y - 10, TITLE, uiText(width < 500 ? '27px' : '34px', TEXT_COLORS.onField, true))
      .setOrigin(0.5)
      .setStroke('#2b1a0c', 5)
      .setDepth(11);
    this.add
      .text(centerX, y + 24, TAGLINE, uiText(width < 500 ? '11px' : '13px', '#ffe9b8', true))
      .setOrigin(0.5)
      .setDepth(11);
  }

  private drawWoodPanel(x: number, y: number, width: number, height: number): void {
    const graphics = this.add.graphics().setDepth(0);

    graphics.fillStyle(SHAPE_COLORS.shadow, 0.4);
    graphics.fillRoundedRect(x - width / 2 + 5, y - height / 2 + 7, width, height, 26);

    graphics.fillStyle(0x6b4220, 1);
    graphics.lineStyle(5, 0x3f2410, 1);
    graphics.fillRoundedRect(x - width / 2, y - height / 2, width, height, 26);
    graphics.strokeRoundedRect(x - width / 2, y - height / 2, width, height, 26);

    graphics.fillStyle(0x89582b, 1);
    graphics.fillRoundedRect(x - width / 2 + 12, y - height / 2 + 12, width - 24, height - 24, 20);

    graphics.lineStyle(1, 0xa86a34, 0.55);
    graphics.lineBetween(x - width / 2 + 34, y - height / 2 + 50, x + width / 2 - 34, y - height / 2 + 50);

    for (const bx of [x - width / 2 + 16, x + width / 2 - 16]) {
      for (const by of [y - height / 2 + 16, y + height / 2 - 16]) {
        graphics.fillStyle(0xc9a15c, 1);
        graphics.fillCircle(bx, by, 4);
        graphics.lineStyle(1, 0x4a2b14, 1);
        graphics.strokeCircle(bx, by, 4);
      }
    }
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
    const container = this.add.container(x, y).setDepth(3);
    const shadow = this.add
      .rectangle(0, 6, width, height, SHAPE_COLORS.shadow, 0.45)
      .setOrigin(0.5);
    const background = this.add
      .rectangle(0, 0, width, height, SHAPE_COLORS.panelAlt)
      .setStrokeStyle(3, SHAPE_COLORS.buttonBorder)
      .setInteractive({ useHandCursor: true });
    const accentLine = this.add
      .rectangle(-width / 2 + 4, 0, 5, height - 20, accent)
      .setOrigin(0, 0.5);

    const iconContainer = createIcon(this, icon, 38, accent);
    iconContainer.setPosition(-width / 2 + 38, 0);

    const titleText = this.add
      .text(-width / 2 + 70, -15, title, uiText('24px', TEXT_COLORS.primary, true))
      .setOrigin(0, 0.5);
    const descriptionText = this.add
      .text(-width / 2 + 70, 17, description, uiText('15px', TEXT_COLORS.subtitle))
      .setOrigin(0, 0.5)
      .setWordWrapWidth(width - 110);

    const arrow = this.add
      .text(width / 2 - 24, 0, '→', uiText('24px', TEXT_COLORS.accent, true))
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
      background.setFillStyle(SHAPE_COLORS.panel, 1);
      background.setStrokeStyle(3, accent);
      arrow.setX(width / 2 - 18);
      this.tweens.add({ targets: container, scale: 1.015, duration: 100 });
      this.tweens.add({ targets: iconContainer, y: -4, duration: 120, yoyo: true });
    });
    background.on('pointerout', () => {
      background.setFillStyle(SHAPE_COLORS.panelAlt, 1);
      background.setStrokeStyle(3, SHAPE_COLORS.buttonBorder);
      arrow.setX(width / 2 - 24);
      this.tweens.add({ targets: container, scale: 1, duration: 100 });
      this.tweens.add({ targets: iconContainer, y: 0, duration: 120 });
    });
  }

  private createIconButton(
    x: number,
    y: number,
    width: number,
    height: number,
    icon: IconKind,
    label: string,
    onPress: () => void,
  ): void {
    const container = this.add.container(x, y).setDepth(3);
    const shadow = this.add
      .rectangle(0, 4, width, height, SHAPE_COLORS.shadow, 0.35)
      .setOrigin(0.5);
    const background = this.add
      .rectangle(0, 0, width, height, SHAPE_COLORS.panelAlt)
      .setStrokeStyle(2, SHAPE_COLORS.buttonBorder)
      .setInteractive({ useHandCursor: true });
    const iconContainer = createIcon(this, icon, 24, SHAPE_COLORS.buttonBorder);
    iconContainer.setPosition(-width / 2 + 28, 0);
    const text = this.add
      .text(-width / 2 + 48, 0, label, uiText('17px', TEXT_COLORS.primary, true))
      .setOrigin(0, 0.5);

    container.add([shadow, background, iconContainer, text]);
    background.on('pointerdown', () => {
      this.tweens.add({ targets: container, scale: 0.97, duration: 55 });
      onPress();
    });
    background.on('pointerover', () => {
      background.setFillStyle(SHAPE_COLORS.panel, 1);
      this.tweens.add({ targets: container, scale: 1.03, duration: 100 });
    });
    background.on('pointerout', () => {
      background.setFillStyle(SHAPE_COLORS.panelAlt, 1);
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
