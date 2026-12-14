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
  scene.add
    .rectangle(width / 2, baseY - 5, width - 40, 12, SHAPE_COLORS.glow, 0.45)
    .setDepth(-1);
  const label = scene.add
    .text(width / 2, baseY + 25, 'БАЗА', uiText('26px', TEXT_COLORS.onField))
    .setOrigin(0.5)
    .setStroke('#1f2a12', 4);

  return { line, label };
}
