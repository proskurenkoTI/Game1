/**
 * Кнопка поверх остальной графики: прямоугольник + подпись + hover-анимация.
 * Используется экраном паузы и экраном конца игры.
 */
import Phaser from 'phaser';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';
import { createIcon, type IconKind } from './uiIcons';

export interface ButtonOptions {
  label: string;
  width: number;
  height: number;
  /** Размер подписи, по умолчанию 22px. */
  fontSize?: string;
  /** Основная заливка или контурная кнопка. */
  variant?: 'primary' | 'secondary';
  /** Необязательная векторная иконка. */
  icon?: IconKind;
  onPress: () => void;
}

export interface PlaceholderButtonOptions {
  label: string;
  width: number;
  height: number;
  fontSize?: string;
}

const HOVER_SCALE = 1.035;
const HOVER_DURATION = 100;
const PRESS_SCALE = 0.98;
const PLACEHOLDER_FILL_ALPHA = 0.45;

/** Кликабельная кнопка с hover-анимацией. */
export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: ButtonOptions,
): Phaser.GameObjects.Container {
  const primary = options.variant !== 'secondary';
  const button = scene.add.container(x, y);

  const shadow = scene.add
    .rectangle(0, 5, options.width, options.height, SHAPE_COLORS.shadow, 0.55)
    .setOrigin(0.5);

  const background = scene.add
    .rectangle(
      0,
      0,
      options.width,
      options.height,
      primary ? SHAPE_COLORS.button : SHAPE_COLORS.panel,
      1,
    )
    .setStrokeStyle(2, primary ? SHAPE_COLORS.buttonBorder : SHAPE_COLORS.line)
    .setInteractive({ useHandCursor: true });

  const label = options.label
    ? scene.add
        .text(
          0,
          0,
          options.label,
          uiText(
            options.fontSize ?? '22px',
            primary ? TEXT_COLORS.onButton : TEXT_COLORS.primary,
            true,
          ),
        )
        .setOrigin(0.5)
        .setAlign('center')
    : null;

  const icon = options.icon
    ? createIcon(
        scene,
        options.icon,
        Math.min(options.width, options.height) * 0.52,
        SHAPE_COLORS.buttonBorder,
      )
    : null;

  button.add([shadow, background]);
  if (label) button.add(label);
  if (icon) button.add(icon);

  background.on('pointerdown', () => {
    scene.tweens.add({ targets: button, scale: PRESS_SCALE, duration: 55 });
    options.onPress();
  });
  background.on('pointerover', () => {
    background.setFillStyle(
      primary ? SHAPE_COLORS.buttonHover : SHAPE_COLORS.panelAlt,
      1,
    );
    background.setStrokeStyle(
      2,
      primary ? SHAPE_COLORS.buttonBorder : SHAPE_COLORS.buttonBorder,
    );
    scene.tweens.add({
      targets: button,
      scale: HOVER_SCALE,
      duration: HOVER_DURATION,
    });
  });
  background.on('pointerout', () => {
    background.setFillStyle(
      primary ? SHAPE_COLORS.button : SHAPE_COLORS.panel,
      1,
    );
    background.setStrokeStyle(
      2,
      primary ? SHAPE_COLORS.buttonBorder : SHAPE_COLORS.line,
    );
    scene.tweens.add({ targets: button, scale: 1, duration: HOVER_DURATION });
  });

  return button;
}

/**
 * Кнопка-заглушка: выглядит как кнопка, но не интерактивна.
 * Нужна для элементов интерфейса, которые ещё не реализованы.
 */
export function createPlaceholderButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  options: PlaceholderButtonOptions,
): Phaser.GameObjects.Container {
  const button = scene.add.container(x, y);

  const background = scene.add
    .rectangle(0, 0, options.width, options.height, SHAPE_COLORS.panelAlt)
    .setStrokeStyle(2, SHAPE_COLORS.line)
    .setAlpha(PLACEHOLDER_FILL_ALPHA);

  const label = scene.add
    .text(
      0,
      0,
      options.label,
      uiText(options.fontSize ?? '22px', TEXT_COLORS.muted, true),
    )
    .setOrigin(0.5)
    .setAlpha(PLACEHOLDER_FILL_ALPHA);

  button.add([background, label]);

  return button;
}
