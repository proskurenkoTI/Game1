/**
 * Переменные события для отдельных волн «Обороны базы».
 * Событие меняет одну характеристику волны, чтобы поле не было однообразным.
 */
import { BOSS_EVERY_WAVES } from './gameConfig';

export type WaveEventKind = 'fog' | 'siege' | 'silence' | 'rush';

export interface WaveEvent {
  kind: WaveEventKind;
  title: string;
  description: string;
}

const EVENTS: WaveEvent[] = [
  {
    kind: 'fog',
    title: '🌀 Туман',
    description: 'Чаще появляются призраки',
  },
  {
    kind: 'siege',
    title: '🌊 Осада',
    description: 'Монстры приходят парами',
  },
  {
    kind: 'silence',
    title: '🔇 Тишина',
    description: 'Обманок нет, но поле плотнее',
  },
  {
    kind: 'rush',
    title: '💨 Рывок',
    description: 'Монстры падают быстрее',
  },
];

/**
 * Событие выпадает на 4-й, 7-й и далее каждой третьей не-боссовой волне.
 * Босс-волны всегда остаются отдельными.
 */
export function getWaveEvent(wave: number): WaveEvent | null {
  if (wave < 4 || wave % BOSS_EVERY_WAVES === 0) return null;
  if (wave % 3 !== 1) return null;
  return EVENTS[Math.floor((wave - 4) / 3) % EVENTS.length];
}
