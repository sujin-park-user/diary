import type { DateKey, MonthKey, Minutes } from './types';

export const DAY_START: Minutes = 7 * 60; // 07:00
export const DAY_END: Minutes = 24 * 60; // 24:00
export const SLOT: Minutes = 30;

const pad = (n: number) => String(n).padStart(2, '0');

/** '09:30' -> 570 */
export function toMinutes(hm: string): Minutes {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) return NaN;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** 570 -> '09:30' */
export function formatMinutes(min: Minutes): string {
  return `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

export function snap30(min: Minutes): Minutes {
  return Math.round(min / SLOT) * SLOT;
}

/** 길이를 유지한 채 07:00~24:00 안으로 밀어 넣는다. */
export function clampRange(start: Minutes, end: Minutes): { start: Minutes; end: Minutes } {
  const len = Math.min(end - start, DAY_END - DAY_START);
  let s = start;
  if (s < DAY_START) s = DAY_START;
  if (s + len > DAY_END) s = DAY_END - len;
  return { start: s, end: s + len };
}

export function toDateKey(y: number, m: number, d: number): DateKey {
  return `${y}-${pad(m)}-${pad(d)}`;
}

export function parseDateKey(key: DateKey): { y: number; m: number; d: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { y, m, d };
}

export function isDateKey(s: string | undefined): s is DateKey {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const { y, m, d } = parseDateKey(s);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/** 로컬 시간 기준 오늘 */
export function todayKey(now = new Date()): DateKey {
  return toDateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/** 0=일 ... 6=토 (시간대 영향 없음) */
export function weekdayOf(key: DateKey): number {
  const { y, m, d } = parseDateKey(key);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(key: DateKey, n: number): DateKey {
  const { y, m, d } = parseDateKey(key);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return toDateKey(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

export function monthKeyOf(key: DateKey): MonthKey {
  return key.slice(0, 7);
}

export function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export const WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

/** [1,2,3,4,5] -> '월~금', [1,3] -> '월, 수' */
export function formatWeekdays(days: number[]): string {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const sorted = order.filter((d) => days.includes(d));
  if (sorted.length === 7) return '매일';
  const idx = sorted.map((d) => order.indexOf(d));
  const consecutive = idx.length >= 3 && idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  if (consecutive) return `${WEEKDAY_NAMES[sorted[0]]}~${WEEKDAY_NAMES[sorted[sorted.length - 1]]}`;
  return sorted.map((d) => WEEKDAY_NAMES[d]).join(', ');
}

export function newId(): string {
  return crypto.randomUUID();
}
