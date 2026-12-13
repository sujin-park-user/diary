import { describe, expect, it } from 'vitest';
import { buildTimeline } from './timeline';
import { planCreate, planDelete, planUpdate } from './repeat';
import type { RepeatOverride, RepeatTemplate, TimelineEvent, Todo } from './types';

const MON = '2026-12-14';
const SAT = '2026-12-19';
const work = (): RepeatTemplate => ({
  id: 't1', seriesId: 's1', weekdays: [1, 2, 3, 4, 5], start: 540, end: 1080, title: '업무', validFrom: '2026-12-01',
});

describe('buildTimeline', () => {
  it('월~금 규칙은 월요일엔 보이고 토요일엔 안 보인다', () => {
    expect(buildTimeline(MON, [work()], [], [], []).map((i) => i.title)).toEqual(['업무']);
    expect(buildTimeline(SAT, [work()], [], [], [])).toEqual([]);
  });

  it('규칙을 오늘 수정하면 어제는 이전 내용, 내일은 새 내용', () => {
    const today = '2026-12-15';
    const change = planUpdate(work(), { weekdays: [1, 2, 3, 4, 5], start: 600, end: 1140, title: '업무(변경)' }, today);
    const templates = change.put;
    expect(buildTimeline('2026-12-14', templates, [], [], [])[0]).toMatchObject({ title: '업무', start: 540 });
    expect(buildTimeline('2026-12-16', templates, [], [], [])[0]).toMatchObject({ title: '업무(변경)', start: 600 });
  });

  it('오늘 만든 규칙을 오늘 수정하면 그대로 고친다', () => {
    const today = '2026-12-15';
    const created = planCreate({ weekdays: [2], start: 600, end: 660, title: 'A' }, today).put[0];
    const change = planUpdate(created, { weekdays: [2], start: 660, end: 720, title: 'B' }, today);
    expect(change.put).toHaveLength(1);
    expect(change.put[0]).toMatchObject({ id: created.id, title: 'B', validFrom: today });
  });

  it('삭제하면 지난 날짜는 남고 오늘부터 사라진다', () => {
    const today = '2026-12-15';
    const templates = planDelete(work(), today).put;
    expect(buildTimeline('2026-12-14', templates, [], [], [])).toHaveLength(1);
    expect(buildTimeline('2026-12-15', templates, [], [], [])).toHaveLength(0);
  });

  it('특정 날짜 move 변경은 그날만 바뀐다', () => {
    const o: RepeatOverride = { id: 'o', date: MON, seriesId: 's1', action: 'move', start: 600, end: 1140 };
    expect(buildTimeline(MON, [work()], [o], [], [])[0]).toMatchObject({ start: 600, end: 1140 });
    expect(buildTimeline('2026-12-15', [work()], [o], [], [])[0]).toMatchObject({ start: 540, end: 1080 });
  });

  it('특정 날짜 delete 변경은 그날만 사라진다', () => {
    const o: RepeatOverride = { id: 'o', date: MON, seriesId: 's1', action: 'delete' };
    expect(buildTimeline(MON, [work()], [o], [], [])).toHaveLength(0);
    expect(buildTimeline('2026-12-15', [work()], [o], [], [])).toHaveLength(1);
  });

  it('반복 일정 + 내 일정 + to-do가 시간순으로 섞이고, 겹치면 나란히', () => {
    const ev: TimelineEvent = { id: 'e1', date: MON, start: 420, end: 480, title: '운동' };
    const td: Todo = { id: 'd1', scope: 'day', key: MON, title: '보고서', done: false, start: 840, end: 900, order: 0 };
    const items = buildTimeline(MON, [work()], [], [ev], [td]);
    expect(items.map((i) => i.kind)).toEqual(['event', 'repeat', 'todo']);
    const work2 = items.find((i) => i.kind === 'repeat')!;
    const todo2 = items.find((i) => i.kind === 'todo')!;
    expect(work2.cols).toBe(2);
    expect(todo2.col).toBe(1);
    expect(items[0].cols).toBe(1);
  });

  it('07:00~24:00 밖은 잘린다', () => {
    const ev: TimelineEvent = { id: 'e1', date: MON, start: 360, end: 450, title: '이른 일정' };
    expect(buildTimeline(MON, [], [], [ev], [])[0]).toMatchObject({ start: 420, end: 450 });
  });
});
