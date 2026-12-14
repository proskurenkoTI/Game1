/**
 * Кратковременная обратная связь: всплывающие очки, баннер волны, вспышки камеры.
 */
import Phaser from 'phaser';
import { TEXT_COLORS, uiText } from './theme';

const FLOATING_DEPTH = 30;
const FLOATING_RISE = 50;
const FLOATING_DURATION = 700;

const BANNER_DEPTH = 10;
const BANNER_RISE = 40;
const BANNER_DURATION = 1200;
const BANNER_DELAY = 600;

export class Feedback {
  private scene: Phaser.Scene;
  private baseWarning: Phaser.GameObjects.Text | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** Постоянное предупреждение, пока монстр находится рядом с базой. */
  setBaseDanger(active: boolean): void {
    if (active === (this.baseWarning !== null)) return;

    if (!active) {
      if (this.baseWarning) {
        this.scene.tweens.killTweensOf(this.baseWarning);
        this.baseWarning.destroy();
        this.baseWarning = null;
      }
      return;
    }

    const { width, height } = this.scene.scale;
    this.baseWarning = this.scene.add
      .text(
        width / 2,
        height - 210,
        'База под угрозой',
        uiText('24px', TEXT_COLORS.danger, true),
      )
      .setOrigin(0.5)
      .setDepth(20);

    this.scene.tweens.add({
      targets: this.baseWarning,
      alpha: 0.35,
      duration: 420,
      yoyo: true,
      repeat: -1,
    });
  }

  /** Надпись, которая всплывает вверх и гаснет (очки, потери жизни). */
  floatingText(x: number, y: number, text: string, color: string): void {
    const label = this.scene.add
      .text(x, y, text, uiText('20px', color, true))
      .setOrigin(0.5)
      .setStroke('#1f2a12', 3)
      .setDepth(FLOATING_DEPTH);

    this.scene.tweens.add({
      targets: label,
      y: y - FLOATING_RISE,
      alpha: 0,
      duration: FLOATING_DURATION,
      onComplete: () => label.destroy(),
    });
  }

  /** Крупная надпись по центру — начало волны. */
  waveBanner(text: string): void {
    const { width, height } = this.scene.scale;
    const banner = this.scene.add
      .text(width / 2, height / 2 - 60, text, uiText('40px', TEXT_COLORS.onField, true))
      .setOrigin(0.5)
      .setStroke('#2b3a1a', 5)
      .setDepth(BANNER_DEPTH);

    this.scene.tweens.add({
      targets: banner,
      alpha: 0,
      y: height / 2 - 60 - BANNER_RISE,
      duration: BANNER_DURATION,
      delay: BANNER_DELAY,
      onComplete: () => banner.destroy(),
    });
  }

  /**
   * Сообщение о переходе на новую фазу. Показывается ниже центра,
   * чтобы не перекрывать баннер волны или события.
   */
  phaseBanner(text: string): void {
    const { width, height } = this.scene.scale;
    const banner = this.scene.add
      .text(width / 2, height / 2 + 116, text, uiText('28px', TEXT_COLORS.onField, true))
      .setOrigin(0.5)
      .setStroke('#2b3a1a', 5)
      .setDepth(BANNER_DEPTH)
      .setAlpha(0);

    this.scene.tweens.add({
      targets: banner,
      alpha: 1,
      y: height / 2 + 100,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.scene.tweens.add({
      targets: banner,
      alpha: 0,
      delay: 1300,
      duration: 300,
      onComplete: () => banner.destroy(),
    });
  }

  /** Крупный баннер события: появляется по центру примерно на секунду. */
  eventBanner(title: string, description: string): void {
    const { width, height } = this.scene.scale;
    const centerY = height / 2;
    const container = this.scene.add.container(width / 2, centerY).setDepth(35);

    const titleText = this.scene.add
      .text(0, -18, title.toUpperCase(), uiText('58px', TEXT_COLORS.onField, true))
      .setOrigin(0.5)
      .setStroke('#2b3a1a', 7)
      .setScale(0.72)
      .setAlpha(0);

    const descriptionText = this.scene.add
      .text(0, 44, description, uiText('20px', TEXT_COLORS.onField))
      .setOrigin(0.5)
      .setStroke('#2b3a1a', 5)
      .setScale(0.9)
      .setAlpha(0);

    container.add([titleText, descriptionText]);

    this.scene.tweens.add({
      targets: [titleText, descriptionText],
      alpha: 1,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.scene.tweens.add({
      targets: [titleText, descriptionText],
      alpha: 0,
      scale: 1.08,
      delay: 820,
      duration: 220,
      onComplete: () => container.destroy(),
    });

    this.scene.cameras.main.flash(120, 180, 170, 90);
  }

  /** Резкая красная вспышка — потерян жизнь. */
  dangerFlash(): void {
    this.scene.cameras.main.flash(180, 190, 70, 80);
  }

  /** Мягкая вспышка — опечатка. */
  errorFlash(): void {
    this.scene.cameras.main.flash(80, 190, 170, 170);
  }

  /** Вспышка щита — удар по прикрываемому монстру отбит. */
  shieldFlash(): void {
    this.scene.cameras.main.flash(120, 90, 150, 200);
  }

  /**
   * Показать радиус бомбы при появлении: короткое кольцо, которое гаснет,
   * чтобы игрок заранее видел зону поражения.
   */
  bombWarning(x: number, y: number, radius: number): void {
    const ring = this.scene.add
      .circle(x, y, radius, 0xffb347, 0.04)
      .setStrokeStyle(2, 0xffb347, 0.55)
      .setDepth(4);

    this.scene.tweens.add({
      targets: ring,
      alpha: 0,
      duration: 900,
      onComplete: () => ring.destroy(),
    });
  }

  /**
   * Кольцо взрыва бомбы: расходящаяся окружность, показывающая радиус
   * поражения, чтобы игрок понимал, кого зацепило.
   */
  explosion(x: number, y: number, radius: number): void {
    const ring = this.scene.add
      .circle(x, y, radius * 0.35, 0xffffff, 0)
      .setStrokeStyle(6, 0xffb347, 0.9)
      .setDepth(FLOATING_DEPTH);

    this.scene.tweens.add({
      targets: ring,
      scale: radius / (radius * 0.35),
      alpha: 0,
      duration: 380,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    this.scene.cameras.main.shake(120, 0.006);
  }

  /** Тёплая зелёная вспышка — возвращена жизнь. */
  healFlash(): void {
    this.scene.cameras.main.flash(200, 90, 200, 130);
  }

  /** Обновление щитов базы после волны. */
  shieldRefresh(): void {
    const { width } = this.scene.scale;
    const label = this.scene.add
      .text(width / 2, 250, 'Щиты базы восстановлены', uiText('20px', TEXT_COLORS.accent, true))
      .setOrigin(0.5)
      .setDepth(FLOATING_DEPTH);

    this.scene.tweens.add({
      targets: label,
      y: 220,
      alpha: 0,
      duration: 900,
      onComplete: () => label.destroy(),
    });
    this.shieldFlash();
  }
}
