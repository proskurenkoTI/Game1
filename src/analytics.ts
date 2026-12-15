/**
 * Единая отправка событий в Яндекс Метрику.
 * Если счётчик не настроен или Метрика недоступна, игра продолжает работать.
 */
type Params = Record<string, string | number | boolean>;
type Metrika = (id: number, method: string, ...args: unknown[]) => void;

interface AnalyticsWindow extends Window {
  YM_COUNTER_ID?: number;
  ym?: Metrika;
}

export const GAME_VERSION = '1.0.0';

export function track(event: string, params: Params = {}): void {
  const data: Params = { ...params, game_version: GAME_VERSION };

  if (import.meta.env.DEV) {
    console.log('[analytics]', event, data);
  }

  if (typeof window === 'undefined') return;
  const target = window as AnalyticsWindow;
  const counterId = Number(target.YM_COUNTER_ID ?? 0);
  if (!Number.isFinite(counterId) || counterId <= 0) return;

  const ym = target.ym;
  if (typeof ym !== 'function') return;

  try {
    ym(counterId, 'reachGoal', event, data);
  } catch (error) {
    console.warn('Analytics error', error);
  }
}

/** Уникальный идентификатор попытки: связывает события одного забега. */
export function createRunId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
