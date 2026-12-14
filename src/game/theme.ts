/**
 * Общие стили текстов и палитры.
 *
 * Тема переключается на лету: TEXT_COLORS и SHAPE_COLORS — активные цвета
 * текущей темы, их читают все модули. Уже нарисованные объекты перекрашиваются
 * при следующем запуске сцены (сцены строят визуал заново в create()), поэтому
 * экран настроек после смены темы перезапускается.
 *
 * Выбранная тема сохраняется в localStorage.
 */
import Phaser from 'phaser';

type TextStyle = Phaser.Types.GameObjects.Text.TextStyle;

const FONT_UI = 'system-ui, sans-serif';
const FONT_MONO = 'monospace';

/**
 * Текст рисуется в текстуру с запасом по разрешению (минимум 2x).
 * Canvas масштабируется под экран через FIT, поэтому текст без запаса
 * выглядит размытым, особенно на дисплеях с высоким DPI.
 */
const TEXT_RESOLUTION =
  typeof window === 'undefined' ? 2 : Math.min(3, Math.max(2, window.devicePixelRatio || 1));

export type ThemeName = 'dark' | 'light';

/**
 * CSS-цвета текстов.
 * onField — текст на фоне игрового поля, onButton — подпись на цветной плашке кнопки.
 */
export type TextKey =
  | 'primary'
  | 'muted'
  | 'hint'
  | 'trap'
  | 'danger'
  | 'accent'
  | 'success'
  | 'onField'
  | 'onButton'
  | 'subtitle'
  | 'bright';

/** Цвета заливошек (для rectangle) и тонировки обманки. */
export type ShapeKey =
  | 'canvas'
  | 'lawnLight'
  | 'lawnDark'
  | 'line'
  | 'panel'
  | 'panelAlt'
  | 'overlay'
  | 'button'
  | 'buttonHover'
  | 'buttonBorder'
  | 'shadow'
  | 'grid'
  | 'glow'
  | 'accentAlt'
  | 'sun'
  | 'bush'
  | 'bushLight'
  | 'flower'
  | 'trapTint';

interface Palette {
  text: Record<TextKey, string>;
  shape: Record<ShapeKey, number>;
  /** Фон canvas (камеры). */
  canvas: string;
  /** Фон страницы вокруг canvas. */
  page: string;
  /** Цвет мягкого свечения вокруг игры. */
  pageGlow: string;
}

const PALETTES: Record<ThemeName, Palette> = {
  dark: {
    text: {
      primary: '#f4ead0',
      muted: '#c9b98e',
      hint: '#a39066',
      trap: '#ef8b80',
      danger: '#e05a4e',
      accent: '#f5c542',
      success: '#a6d96a',
      onField: '#fff6d8',
      onButton: '#1a2411',
      subtitle: '#dbcba4',
      bright: '#fffdf2',
    },
    shape: {
      canvas: 0x244a2a,
      lawnLight: 0x2c5630,
      lawnDark: 0x244a2a,
      line: 0x132b16,
      panel: 0x3b2c1c,
      panelAlt: 0x4a3824,
      overlay: 0x0f1f13,
      button: 0x5e8f3b,
      buttonHover: 0x74a94a,
      buttonBorder: 0x1a1209,
      shadow: 0x061008,
      grid: 0x244a2a,
      glow: 0x4d7a3a,
      accentAlt: 0x4b8fb8,
      sun: 0xd9b84a,
      bush: 0x1f3a22,
      bushLight: 0x2f5530,
      flower: 0xe8e0c0,
      trapTint: 0xc94f45,
    },
    canvas: '#244a2a',
    page: '#1a351f',
    pageGlow: 'rgba(245, 197, 66, 0.10)',
  },
  light: {
    text: {
      primary: '#2b3a1a',
      muted: '#5c6e3c',
      hint: '#6b7a45',
      trap: '#b3261e',
      danger: '#c0392b',
      accent: '#a96c00',
      success: '#3f7d20',
      onField: '#fff8dc',
      onButton: '#2b3a1a',
      subtitle: '#42562a',
      bright: '#2b3a1a',
    },
    shape: {
      canvas: 0x6dbb43,
      lawnLight: 0x76c44a,
      lawnDark: 0x67b23e,
      line: 0x3e6b25,
      panel: 0xf7e8bf,
      panelAlt: 0xfff4d8,
      overlay: 0xf7e8bf,
      button: 0x8fc843,
      buttonHover: 0xaad95a,
      buttonBorder: 0x4b2f18,
      shadow: 0x2a3b1b,
      grid: 0x67b23e,
      glow: 0xa7d963,
      accentAlt: 0x5ba9d6,
      sun: 0xffd34d,
      bush: 0x3f7d20,
      bushLight: 0x5b9e34,
      flower: 0xfff8dc,
      trapTint: 0xc0392b,
    },
    canvas: '#6dbb43',
    page: '#4f8f32',
    pageGlow: 'rgba(255, 211, 77, 0.18)',
  },
};

/** Активные цвета текстов — читай напрямую, не запоминай значения. */
export const TEXT_COLORS: Record<TextKey, string> = { ...PALETTES.dark.text };

/** Активные цвета заливошек. */
export const SHAPE_COLORS: Record<ShapeKey, number> = { ...PALETTES.dark.shape };

const PAGE_BG_VARIABLE = '--page-bg';
const PAGE_GLOW_VARIABLE = '--page-glow';
const THEME_KEY = 'settings.theme.v2';

function readTheme(): ThemeName {
  if (typeof window === 'undefined') return 'light';
  try {
    return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function applyPalette(theme: ThemeName): void {
  const palette = PALETTES[theme];
  Object.assign(TEXT_COLORS, palette.text);
  Object.assign(SHAPE_COLORS, palette.shape);

  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty(PAGE_BG_VARIABLE, palette.page);
    document.documentElement.style.setProperty(PAGE_GLOW_VARIABLE, palette.pageGlow);
  }
}

let currentTheme: ThemeName = readTheme();
applyPalette(currentTheme);

export function getTheme(): ThemeName {
  return currentTheme;
}

export function getCanvasBackground(): string {
  return PALETTES[currentTheme].canvas;
}

/**
 * Ставит фон камеры и рисует общий фон со свечением и сеткой.
 * decorations = false убирает кусты и ромашки (например, в главном меню).
 */
export function applyCanvasTheme(scene: Phaser.Scene, decorations = true): void {
  scene.cameras.main.setBackgroundColor(getCanvasBackground());
  drawBackdrop(scene, decorations);
}

function drawBackdrop(scene: Phaser.Scene, decorations: boolean): void {
  const { width, height } = scene.scale;
  scene.add
    .rectangle(width / 2, height / 2, width, height, SHAPE_COLORS.canvas)
    .setDepth(-100);

  // Мягкие пятна света вместо жёстких полос газона.
  const patches: [number, number, number, number][] = [
    [0.18, 0.2, 0.2, 0.12],
    [0.82, 0.36, 0.26, 0.09],
    [0.26, 0.7, 0.28, 0.08],
    [0.72, 0.86, 0.2, 0.1],
  ];
  for (const [fx, fy, fr, alpha] of patches) {
    scene.add
      .circle(width * fx, height * fy, width * fr, SHAPE_COLORS.lawnLight, alpha)
      .setDepth(-99);
  }

  // Мелкая текстура травы: короткие травинки, а не полосы.
  const tufts = scene.add.graphics().setDepth(-98);
  tufts.lineStyle(2, SHAPE_COLORS.bushLight, 0.22);
  const columns = width < height ? 7 : 10;
  const rows = width < height ? 10 : 6;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const x =
        width * ((col + 0.5) / columns) +
        (((row * 13 + col * 7) % 11) - 5);
      const y =
        height * ((row + 0.5) / rows) +
        (((row * 5 + col * 11) % 9) - 4);
      tufts.lineBetween(x - 4, y, x, y - 7);
      tufts.lineBetween(x + 4, y, x, y - 7);
    }
  }

  if (!decorations) return;

  const bushes: [number, number, number][] = [
    [0.08, 0.2, 1],
    [0.9, 0.27, 0.85],
    [0.07, 0.78, 0.9],
    [0.92, 0.88, 0.8],
  ];
  for (const [fx, fy, scale] of bushes) {
    drawBush(scene, width * fx, height * fy, scale);
  }

  const daisies: [number, number, number][] = [
    [0.18, 0.11, 0.8],
    [0.72, 0.16, 0.7],
    [0.3, 0.56, 0.6],
    [0.68, 0.64, 0.75],
    [0.16, 0.9, 0.7],
    [0.84, 0.74, 0.6],
  ];
  for (const [fx, fy, scale] of daisies) {
    drawDaisy(scene, width * fx, height * fy, scale);
  }
}

function drawBush(scene: Phaser.Scene, x: number, y: number, scale: number): void {
  const bush = scene.add.container(x, y).setDepth(-97);
  const parts: [number, number, number, number][] = [
    [-28, 2, 20, 0.9],
    [-9, -8, 24, 0.95],
    [14, -5, 22, 0.9],
    [32, 5, 18, 0.85],
    [0, 10, 21, 0.95],
  ];
  parts.forEach(([px, py, radius, alpha], index) => {
    bush.add(
      scene.add.circle(
        px,
        py,
        radius,
        index % 2 === 0 ? SHAPE_COLORS.bush : SHAPE_COLORS.bushLight,
        alpha,
      ),
    );
  });
  bush.setScale(scale);
}

function drawDaisy(scene: Phaser.Scene, x: number, y: number, scale: number): void {
  const daisy = scene.add.container(x, y).setDepth(-96);
  const petals = 5;
  const petalDistance = 6;
  for (let i = 0; i < petals; i += 1) {
    const angle = (Math.PI * 2 * i) / petals - Math.PI / 2;
    daisy.add(
      scene.add.circle(
        Math.cos(angle) * petalDistance,
        Math.sin(angle) * petalDistance,
        3.8,
        SHAPE_COLORS.flower,
        0.95,
      ),
    );
  }
  daisy.add(scene.add.circle(0, 0, 3, SHAPE_COLORS.sun, 1));
  daisy.setScale(scale);
}

export function setTheme(theme: ThemeName): void {
  currentTheme = theme;
  applyPalette(theme);

  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Хранилище недоступно — настройка остаётся только в памяти.
  }
}

/** Меняет тёмную на светлую и наоборот, возвращает новую тему. */
export function toggleTheme(): ThemeName {
  setTheme(currentTheme === 'dark' ? 'light' : 'dark');
  return currentTheme;
}

/** Стиль обычного UI-текста. */
export function uiText(size: string, color: string, bold = false): TextStyle {
  return bold
    ? { fontFamily: FONT_UI, fontSize: size, color, fontStyle: 'bold', resolution: TEXT_RESOLUTION }
    : { fontFamily: FONT_UI, fontSize: size, color, resolution: TEXT_RESOLUTION };
}

/** Стиль текста строки ввода (моноширинный, чтобы курсор не «прыгал»). */
export function monoText(size: string, color: string): TextStyle {
  return { fontFamily: FONT_MONO, fontSize: size, color, resolution: TEXT_RESOLUTION };
}
