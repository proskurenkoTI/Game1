/**
 * Простые векторные пиктограммы без эмодзи и внешних ассетов.
 * Рисуются через Phaser Graphics и масштабируются под нужный размер.
 */
import Phaser from 'phaser';

export type IconKind =
  | 'castle'
  | 'book'
  | 'trophy'
  | 'gear'
  | 'home'
  | 'pause'
  | 'chain'
  | 'shield'
  | 'bomb'
  | 'flame';

export function createIcon(
  scene: Phaser.Scene,
  kind: IconKind,
  size: number,
  color: number,
): Phaser.GameObjects.Container {
  const graphics = scene.add.graphics();
  const line = Math.max(2, size * 0.07);

  graphics.lineStyle(line, color, 1);
  graphics.fillStyle(color, 1);

  switch (kind) {
    case 'castle': {
      const bodyWidth = size * 0.56;
      const bodyTop = -size * 0.18;
      const bodyBottom = size * 0.42;
      graphics.fillRect(-bodyWidth / 2, bodyTop, bodyWidth, bodyBottom - bodyTop);
      const toothWidth = bodyWidth / 5;
      for (let i = 0; i < 3; i += 1) {
        graphics.fillRect(
          -bodyWidth / 2 + i * toothWidth * 2,
          bodyTop - size * 0.14,
          toothWidth,
          size * 0.16,
        );
      }
      graphics.fillStyle(0x080d16, 1);
      graphics.fillRect(-size * 0.09, size * 0.12, size * 0.18, size * 0.3);
      break;
    }
    case 'book': {
      graphics.lineStyle(line, color, 1);
      graphics.strokeRoundedRect(-size * 0.36, -size * 0.3, size * 0.72, size * 0.6, size * 0.06);
      graphics.lineBetween(0, -size * 0.28, 0, size * 0.28);
      graphics.lineBetween(-size * 0.22, -size * 0.12, -size * 0.08, -size * 0.12);
      graphics.lineBetween(-size * 0.22, size * 0.02, -size * 0.08, size * 0.02);
      break;
    }
    case 'trophy': {
      graphics.beginPath();
      graphics.moveTo(-size * 0.24, -size * 0.34);
      graphics.lineTo(size * 0.24, -size * 0.34);
      graphics.lineTo(size * 0.16, size * 0.08);
      graphics.lineTo(0, size * 0.2);
      graphics.lineTo(-size * 0.16, size * 0.08);
      graphics.closePath();
      graphics.fillPath();
      graphics.strokePath();
      graphics.lineBetween(-size * 0.28, -size * 0.2, -size * 0.38, size * 0.02);
      graphics.lineBetween(size * 0.28, -size * 0.2, size * 0.38, size * 0.02);
      graphics.fillRect(-size * 0.2, size * 0.28, size * 0.4, size * 0.1);
      graphics.fillRect(-size * 0.08, size * 0.2, size * 0.16, size * 0.12);
      break;
    }
    case 'gear': {
      graphics.strokeCircle(0, 0, size * 0.22);
      graphics.fillCircle(0, 0, size * 0.08);
      for (let i = 0; i < 8; i += 1) {
        const angle = (Math.PI * 2 * i) / 8;
        const x = Math.cos(angle) * size * 0.32;
        const y = Math.sin(angle) * size * 0.32;
        graphics.fillCircle(x, y, size * 0.06);
      }
      break;
    }
    case 'home': {
      graphics.beginPath();
      graphics.moveTo(-size * 0.4, -size * 0.02);
      graphics.lineTo(0, -size * 0.38);
      graphics.lineTo(size * 0.4, -size * 0.02);
      graphics.closePath();
      graphics.fillPath();
      graphics.strokePath();
      graphics.fillRect(-size * 0.3, -size * 0.02, size * 0.6, size * 0.38);
      break;
    }
    case 'pause': {
      graphics.fillRect(-size * 0.24, -size * 0.3, size * 0.16, size * 0.6);
      graphics.fillRect(size * 0.08, -size * 0.3, size * 0.16, size * 0.6);
      break;
    }
    case 'chain': {
      graphics.strokeCircle(-size * 0.26, 0, size * 0.13);
      graphics.strokeCircle(0, 0, size * 0.13);
      graphics.strokeCircle(size * 0.26, 0, size * 0.13);
      graphics.lineBetween(-size * 0.13, 0, -size * 0.13, 0);
      break;
    }
    case 'shield': {
      graphics.beginPath();
      graphics.moveTo(0, -size * 0.38);
      graphics.lineTo(size * 0.32, -size * 0.2);
      graphics.lineTo(size * 0.26, size * 0.16);
      graphics.lineTo(0, size * 0.4);
      graphics.lineTo(-size * 0.26, size * 0.16);
      graphics.lineTo(-size * 0.32, -size * 0.2);
      graphics.closePath();
      graphics.fillPath();
      graphics.strokePath();
      break;
    }
    case 'bomb': {
      graphics.fillCircle(0, size * 0.08, size * 0.28);
      graphics.lineBetween(size * 0.1, -size * 0.18, size * 0.26, -size * 0.38);
      graphics.fillCircle(size * 0.28, -size * 0.4, size * 0.06);
      break;
    }
    case 'flame': {
      graphics.beginPath();
      graphics.moveTo(0, -size * 0.4);
      graphics.lineTo(size * 0.24, -size * 0.02);
      graphics.lineTo(size * 0.14, size * 0.3);
      graphics.lineTo(0, size * 0.4);
      graphics.lineTo(-size * 0.14, size * 0.3);
      graphics.lineTo(-size * 0.24, -size * 0.02);
      graphics.closePath();
      graphics.fillPath();
      graphics.strokePath();
      break;
    }
  }

  graphics.setPosition(0, 0);
  return scene.add.container(0, 0, [graphics]);
}
