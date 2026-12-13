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
      primary: '#d7e2f0',
      muted: '#8192aa',
      hint: '#5b6b80',
      trap: '#e58a93',
      danger: '#e58a93',
      accent: '#7cc7df',
      success: '#93c47d',
      onField: '#d7e2f0',
      onButton: '#e6f7fb',
      subtitle: '#aebbd0',
      bright: '#f1f5f9',
    },
    shape: {
      canvas: 0x080d16,
      line: 0x22344a,
      panel: 0x0e1928,
      panelAlt: 0x132235,
      overlay: 0x05080f,
      button: 0x155e75,
      buttonHover: 0x1e7490,
      buttonBorder: 0x4f9fb3,
      shadow: 0x01040a,
      grid: 0x102033,
      glow: 0x0b2a3a,
      accentAlt: 0x8fbc6a,
      trapTint: 0xe58a93,
    },
    canvas: '#080d16',
    page: '#05080f',
    pageGlow: 'rgba(124, 199, 223, 0.09)',
  },
  light: {
    text: {
      primary: '#152238',
      muted: '#52657e',
      hint: '#64748b',
      trap: '#b8324c',
      danger: '#c53030',
      accent: '#21738a',
      success: '#557a32',
      onField: '#152238',
      onButton: '#ffffff',
      subtitle: '#334155',
      bright: '#020617',
    },
    shape: {
      canvas: 0xeef4fb,
      line: 0xb6c6d9,
      panel: 0xffffff,
      panelAlt: 0xf4f8fd,
      overlay: 0xf8fafc,
      button: 0x207083,
      buttonHover: 0x2a8298,
      buttonBorder: 0x6faebe,
      shadow: 0x94a3b8,
      grid: 0xd8e4f2,
      glow: 0xcfeff7,
      accentAlt: 0x668a43,
      trapTint: 0xd96a78,
    },
    canvas: '#eef4fb',
    page: '#dbe7f5',
    pageGlow: 'rgba(33, 115, 138, 0.08)',
  },
};

/** Активные цвета текстов — читай напрямую, не запоминай значения. */
export const TEXT_COLORS: Record<TextKey, string> = { ...PALETTES.dark.text };

/** Активные цвета заливошек. */
export const SHAPE_COLORS: Record<ShapeKey, number> = { ...PALETTES.dark.shape };

const PAGE_BG_VARIABLE = '--page-bg';
const PAGE_GLOW_VARIABLE = '--page-glow';
const THEME_KEY = 'settings.theme';

function readTheme(): ThemeName {
  if (typeof window === 'undefined') return 'dark';
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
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

/** Ставит фон камеры и рисует общий фон со свечением и сеткой. */
export function applyCanvasTheme(scene: Phaser.Scene): void {
  scene.cameras.main.setBackgroundColor(getCanvasBackground());
  drawBackdrop(scene);
}

function drawBackdrop(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;

  scene.add
    .rectangle(width / 2, height / 2, width, height, SHAPE_COLORS.canvas)
    .setDepth(-100);

  scene.add
    .circle(width / 2, height * 0.08, Math.max(width * 0.65, 360), SHAPE_COLORS.glow, 0.16)
    .setDepth(-99);
  scene.add
    .circle(width / 2, height * 0.96, width * 0.55, SHAPE_COLORS.glow, 0.08)
    .setDepth(-99);

  const step = width < height ? 44 : 64;
  for (let x = 0; x <= width; x += step) {
    scene.add
      .rectangle(x, height / 2, 1, height, SHAPE_COLORS.grid, 0.12)
      .setDepth(-98);
  }
  for (let y = 0; y <= height; y += step) {
    scene.add
      .rectangle(width / 2, y, width, 1, SHAPE_COLORS.grid, 0.08)
      .setDepth(-98);
  }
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
    ? { fontFamily: FONT_UI, fontSize: size, color, fontStyle: 'bold' }
    : { fontFamily: FONT_UI, fontSize: size, color };
}

/** Стиль текста строки ввода (моноширинный, чтобы курсор не «прыгал»). */
export function monoText(size: string, color: string): TextStyle {
  return { fontFamily: FONT_MONO, fontSize: size, color };
}
