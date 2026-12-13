import { addDays, newId } from './time';
import type { DateKey, Minutes, RepeatTemplate } from './types';

export interface RepeatInput {
  weekdays: number[];
  start: Minutes;
  end: Minutes;
  title: string;
}

export interface RepeatChange {
  put: RepeatTemplate[];
  remove: string[];
}

/** 입력 검사. 문제가 없으면 null. */
export function validateRepeat(input: RepeatInput): string | null {
  if (input.weekdays.length === 0) return '요일을 하나 이상 골라 주세요.';
  if (!input.title.trim()) return '내용을 입력해 주세요.';
  if (Number.isNaN(input.start) || Number.isNaN(input.end)) return '시간을 확인해 주세요.';
  if (input.start < 7 * 60 || input.end > 24 * 60) return '07:00~24:00 사이로 정해 주세요.';
  if (input.end <= input.start) return '끝 시간이 시작 시간보다 늦어야 해요.';
  return null;
}

/** 오늘 기준으로 계속 적용되는 규칙만 (반복 일정 창 목록용) */
export function activeTemplates(all: RepeatTemplate[], today: DateKey): RepeatTemplate[] {
  return all
    .filter((t) => !t.validTo || t.validTo >= today)
    .sort((a, b) => a.start - b.start || a.title.localeCompare(b.title));
}

export function planCreate(input: RepeatInput, today: DateKey): RepeatChange {
  const t: RepeatTemplate = {
    id: newId(),
    seriesId: newId(),
    weekdays: [...input.weekdays].sort(),
    start: input.start,
    end: input.end,
    title: input.title.trim(),
    validFrom: today,
  };
  return { put: [t], remove: [] };
}

/** 수정: 지난 날짜는 이전 규칙 그대로, 오늘부터 새 규칙 */
export function planUpdate(current: RepeatTemplate, input: RepeatInput, today: DateKey): RepeatChange {
  const next = {
    weekdays: [...input.weekdays].sort(),
    start: input.start,
    end: input.end,
    title: input.title.trim(),
  };
  if (current.validFrom >= today) {
    // 오늘(또는 이후) 만든 규칙은 닫을 과거가 없으므로 그대로 고친다.
    return { put: [{ ...current, ...next }], remove: [] };
  }
  const closed: RepeatTemplate = { ...current, validTo: addDays(today, -1) };
  const fresh: RepeatTemplate = {
    ...next,
    id: newId(),
    seriesId: current.seriesId,
    validFrom: today,
    validTo: current.validTo && current.validTo >= today ? current.validTo : undefined,
  };
  return { put: [closed, fresh], remove: [] };
}

/** 삭제: 지난 날짜 기록은 남기고 오늘부터 적용 중단 */
export function planDelete(current: RepeatTemplate, today: DateKey): RepeatChange {
  if (current.validFrom >= today) return { put: [], remove: [current.id] };
  return { put: [{ ...current, validTo: addDays(today, -1) }], remove: [] };
}
