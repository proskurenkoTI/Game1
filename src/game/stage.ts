/**
 * Декорации поля: линия базы и её подпись.
 */
import Phaser from 'phaser';
import { SHAPE_COLORS, TEXT_COLORS, uiText } from './theme';

export interface BaseStage {
  line: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
}

export function createBase(scene: Phaser.Scene, baseY: number): BaseStage {
  const { width } = scene.scale;

  const line = scene.add.rectangle(width / 2, baseY, width - 40, 2, SHAPE_COLORS.line);
  const label = scene.add
    .text(width / 2, baseY + 25, '🏠 БАЗА', uiText('26px', TEXT_COLORS.onField))
    .setOrigin(0.5);

  return { line, label };
}
