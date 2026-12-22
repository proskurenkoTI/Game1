import './style.css';
import { createGame, isPortraitLayout } from './game/config';
import { attachMobileInput } from './game/mobileInput';

/* ── Масштаб при открытии/закрытии клавиатуры ──────────────────────── */

/**
 * Клавиатура телефона не меняет layout viewport, поэтому canvas остался бы
 * под клавиатурой. Пишем в CSS-переменную реальную высоту видимой области —
 * style.css подгоняет #game под неё, а Phaser пересчитывает FIT-масштаб.
 * Высоту задаём ДО создания игры, чтобы Phaser сразу измерил непустой контейнер.
 */
function visibleViewportHeight(): number {
  const visual = window.visualViewport?.height ?? 0;
  const raw = visual > 100 ? visual : window.innerHeight;
  return Math.max(240, Math.round(raw));
}

function syncViewportHeight(): void {
  document.documentElement.style.setProperty(
    '--game-height',
    `${visibleViewportHeight()}px`,
  );
}

syncViewportHeight();

const initialPortrait = isPortraitLayout();
const game = createGame('game');

/* ── Мобильная клавиатура ──────────────────────────────────────────── */

// Ждём, пока Phaser создаст canvas. Дальше события получают все активные
// сцены, поэтому переход из меню в игру не отключает мобильный ввод.
requestAnimationFrame(() => {
  // Phaser 4: canvas доступен через game.canvas, не через scene.canvas.
  if (game.canvas) {
    attachMobileInput(game.canvas, game);
  }
  game.scale.refresh();
  // На iOS Safari размеры родительского контейнера иногда стабилизируются чуть позже.
  setTimeout(() => {
    syncViewportHeight();
    game.scale.refresh();
  }, 300);
});

// Дебаунс: анимация клавиатуры идёт ~150 мс, за это время высота нестабильна.
let resizeTimer: number;
function refreshAfterResize(): void {
  syncViewportHeight();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => game.scale.refresh(), 150);
}
window.visualViewport?.addEventListener('resize', refreshAfterResize);
window.visualViewport?.addEventListener('scroll', syncViewportHeight);
window.addEventListener('resize', refreshAfterResize);

// Поворот устройства: логический размер сцены выбирается при запуске,
// поэтому при смене ориентации перезагружаем страницу с нужным layout.
window.addEventListener('orientationchange', () => {
  syncViewportHeight();
  setTimeout(() => {
    if (isPortraitLayout() !== initialPortrait) {
      window.location.reload();
      return;
    }
    game.scale.refresh();
  }, 250);
});
