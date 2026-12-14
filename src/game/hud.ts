/**
 * HUD: волна, счёт, жизни, серия, счётчик оставшихся.
 * Модуль только рисует состояние — ничего о нём не решает.
 */
import Phaser from 'phaser';
import type { DefenseBonusKind } from './defenseBonuses';
import { MAX_LIVES, START_LIVES } from './gameConfig';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createIcon, type IconKind } from './uiIcons';
import { createButton } from './uiButton';

export interface HudSnapshot {
  wave: number;
  remaining: number;
  lives: number;
  maxLives: number;
  /** Текущая серия без ошибок — из неё растёт лечение. */
  combo: number;
  /** Порог серии для лечения. */
  healStreak: number;
  score: number;
  /** Сколько зарядов щита базы осталось. */
  baseShield: number;
  /** Множитель очков от бонусов. */
  scoreMultiplier: number;
  /** Активное событие волны. */
  event: string;
  /** Уровни прокачиваемых способностей. */
  abilityLevels: Record<DefenseBonusKind, number>;
}

export interface HudOptions {
  onPause: () => void;
  onHome: () => void;
}

const PAUSE_HINT = 'Esc — пауза';
// Оба символа обязаны быть цветными emoji одинаковой ширины: без U+FE0F
// полное сердце рисуется узким текстовым глифом и в ряду появляется щель.
const HEART_FULL = '♥';
const HEART_LOST = '♡';

const HUD_DEPTH = 5;

const SIDE_MARGIN = 24;
const RIGHT_TEXT_Y = [20, 56, 92, 124, 156, 188, 220]; // волна, осталось, жизни, серия, счёт, бонусы, событие

const ABILITY_HEIGHT = 42;
const ABILITY_GAP = 8;
const ABILITY_Y = 24;

const ABILITY_SLOTS: { kind: DefenseBonusKind; icon: IconKind; color: number }[] = [
  { kind: 'chain', icon: 'chain', color: SHAPE_COLORS.buttonBorder },
  { kind: 'engineer', icon: 'shield', color: SHAPE_COLORS.accentAlt },
  { kind: 'bombardier', icon: 'bomb', color: SHAPE_COLORS.trapTint },
  { kind: 'comboMaster', icon: 'flame', color: SHAPE_COLORS.accentAlt },
];

const BUTTON_SIZE = 48;
const BUTTON_Y = 44;
const BUTTON_GAP = 12;

const HOME_LABEL = '⌂';
const PAUSE_LABEL = 'II';

export class Hud {
  private waveText!: Phaser.GameObjects.Text;
  private remainingText!: Phaser.GameObjects.Text;
  private livesText!: Phaser.GameObjects.Text;
  private comboText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private bonusText!: Phaser.GameObjects.Text;
  private eventText!: Phaser.GameObjects.Text;
  private abilityContainers: Phaser.GameObjects.Container[] = [];
  private abilityLevelTexts: Phaser.GameObjects.Text[] = [];

  constructor(scene: Phaser.Scene, options: HudOptions) {
    const { width, height } = scene.scale;
    const rightX = width - SIDE_MARGIN;
    const portrait = height > width;
    const abilityWidth = width < 420 ? 72 : width < 600 ? 84 : 96;
    const abilityGap = width < 420 ? 4 : 8;
    const abilityY = portrait ? height - 100 : ABILITY_Y;

    // ── Левая сторона: кнопки ──────────────────────────────────────

    // Кнопка «Домой» — выход в главное меню.
    createButton(scene, SIDE_MARGIN, BUTTON_Y, {
      label: HOME_LABEL,
      width: BUTTON_SIZE,
      height: BUTTON_SIZE,
      onPress: options.onHome,
    }).setDepth(HUD_DEPTH);

    // Кнопка паузы — кликабельна, вызывает togglePause.
    createButton(scene, SIDE_MARGIN + BUTTON_SIZE + BUTTON_GAP, BUTTON_Y, {
      label: PAUSE_LABEL,
      width: BUTTON_SIZE,
      height: BUTTON_SIZE,
      onPress: options.onPause,
    }).setDepth(HUD_DEPTH);

    // ── Панель способностей сверху по центру ───────────────────────
    const totalWidth =
      ABILITY_SLOTS.length * abilityWidth +
      (ABILITY_SLOTS.length - 1) * abilityGap;
    const startX = width / 2 - totalWidth / 2 + abilityWidth / 2;

    ABILITY_SLOTS.forEach((slot, index) => {
      const x = startX + index * (abilityWidth + abilityGap);
      const container = scene.add.container(x, abilityY).setDepth(HUD_DEPTH);
      const background = scene.add
        .rectangle(0, 0, abilityWidth, ABILITY_HEIGHT, SHAPE_COLORS.panel, 0.82)
        .setStrokeStyle(1, SHAPE_COLORS.line);
      const icon = createIcon(scene, slot.icon, 22, slot.color);
      icon.setPosition(-abilityWidth / 2 + 21, 0);
      const levelText = scene.add
        .text(abilityWidth / 2 - 18, 0, '0/5', uiText('14px', TEXT_COLORS.muted, true))
        .setOrigin(0.5);

      container.add([background, icon, levelText]);
      this.abilityContainers.push(container);
      this.abilityLevelTexts.push(levelText);
    });

    // ── Правая сторона: статистика столбцом ─────────────────────────

    this.waveText = scene.add
      .text(rightX, RIGHT_TEXT_Y[0], 'Волна 1', uiText('24px', TEXT_COLORS.onField, true))
      .setOrigin(1, 0)
      .setStroke('#1f2a12', 4)
      .setDepth(HUD_DEPTH);

    this.remainingText = scene.add
      .text(rightX, RIGHT_TEXT_Y[1], 'Осталось: 5', uiText('18px', TEXT_COLORS.onField))
      .setOrigin(1, 0)
      .setStroke('#1f2a12', 3)
      .setDepth(HUD_DEPTH);

    this.livesText = scene.add
      .text(
        rightX,
        RIGHT_TEXT_Y[2],
        HEART_FULL.repeat(START_LIVES) + HEART_LOST.repeat(MAX_LIVES - START_LIVES),
        uiText('24px', TEXT_COLORS.danger),
      )
      .setOrigin(1, 0)
      .setStroke('#1f2a12', 3)
      .setDepth(HUD_DEPTH);

    this.comboText = scene.add
      .text(rightX, RIGHT_TEXT_Y[3], '', uiText('16px', TEXT_COLORS.accent, true))
      .setOrigin(1, 0)
      .setStroke('#1f2a12', 3)
      .setDepth(HUD_DEPTH);

    this.scoreText = scene.add
      .text(rightX, RIGHT_TEXT_Y[4], 'Счёт: 0', uiText('24px', TEXT_COLORS.onField, true))
      .setOrigin(1, 0)
      .setStroke('#1f2a12', 4)
      .setDepth(HUD_DEPTH);

    this.bonusText = scene.add
      .text(rightX, RIGHT_TEXT_Y[5], '', uiText('16px', TEXT_COLORS.accent, true))
      .setOrigin(1, 0)
      .setStroke('#1f2a12', 3)
      .setDepth(HUD_DEPTH);

    this.eventText = scene.add
      .text(
        rightX,
        RIGHT_TEXT_Y[6],
        'Событие: обычная волна',
        uiText('14px', TEXT_COLORS.onField),
      )
      .setOrigin(1, 0)
      .setStroke('#1f2a12', 3)
      .setDepth(HUD_DEPTH);

    // ── Подсказки ───────────────────────────────────────────────────
    // Правила игры показывает стартовый экран инструкции, поэтому
    // верхняя часть поля остаётся свободной.

    scene.add
      .text(rightX, height - 50, PAUSE_HINT, uiText('14px', TEXT_COLORS.onField))
      .setOrigin(1, 0.5)
      .setStroke('#1f2a12', 3);
  }

  update(snapshot: HudSnapshot): void {
    this.waveText.setText(`Волна ${snapshot.wave}`);
    this.scoreText.setText(`Счёт: ${snapshot.score}`);
    this.remainingText.setText(`Осталось: ${snapshot.remaining}`);

    // Жизни: полные, пустые и максимальный порог.
    this.livesText.setText(
      HEART_FULL.repeat(Math.max(0, snapshot.lives)) +
        HEART_LOST.repeat(Math.max(0, snapshot.maxLives - snapshot.lives)),
    );

    // Серия до следующего лечения.
    this.comboText.setText(
      snapshot.combo > 0 ? `Серия: ${snapshot.combo}/${snapshot.healStreak}` : '',
    );

    // Активные бонусы.
    const bonuses: string[] = [];
    if (snapshot.baseShield > 0) bonuses.push(`Щит ${snapshot.baseShield}`);
    if (Math.abs(snapshot.scoreMultiplier - 1) > 0.001) {
      bonuses.push(`×${snapshot.scoreMultiplier.toFixed(1)} очков`);
    }
    this.bonusText.setText(bonuses.join('  ·  '));
    this.eventText.setText(snapshot.event);

    ABILITY_SLOTS.forEach((slot, index) => {
      const level = snapshot.abilityLevels[slot.kind];
      const unlocked = level > 0;
      this.abilityLevelTexts[index].setText(`${level}/5`);
      this.abilityLevelTexts[index].setColor(
        unlocked ? TEXT_COLORS.accent : TEXT_COLORS.muted,
      );
      this.abilityContainers[index].setAlpha(unlocked ? 1 : 0.45);
    });
  }
}
