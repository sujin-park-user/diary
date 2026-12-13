import { describe, expect, it } from 'vitest';
import { addDays, clampRange, formatMinutes, formatWeekdays, isDateKey, snap30, toMinutes, weekdayOf } from './time';

describe('time', () => {
  it('시간 ↔ 분 변환', () => {
    expect(toMinutes('09:30')).toBe(570);
    expect(formatMinutes(570)).toBe('09:30');
    expect(formatMinutes(1440)).toBe('24:00');
  });
  it('30분 단위 맞춤', () => {
    expect(snap30(554)).toBe(540);
    expect(snap30(556)).toBe(570);
  });
  it('07:00 이전으로 못 감 (길이 유지)', () => {
    expect(clampRange(390, 450)).toEqual({ start: 420, end: 480 });
  });
  it('24:00 이후로 못 감 (길이 유지)', () => {
    expect(clampRange(1410, 1470)).toEqual({ start: 1380, end: 1440 });
  });
  it('요일·날짜 계산은 시간대 영향 없음', () => {
    expect(weekdayOf('2026-12-14')).toBe(1); // 월요일
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(isDateKey('2026-02-30')).toBe(false);
    expect(isDateKey('2026-02-28')).toBe(true);
  });
  it('요일 표시', () => {
    expect(formatWeekdays([1, 2, 3, 4, 5])).toBe('월~금');
    expect(formatWeekdays([1, 3])).toBe('월, 수');
    expect(formatWeekdays([0, 1, 2, 3, 4, 5, 6])).toBe('매일');
  });
});
