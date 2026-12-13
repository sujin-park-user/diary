import { describe, expect, it } from 'vitest';
import { db } from './db';
import * as repo from './repo';

describe('repo (IndexedDB)', () => {
  it('저장 후 다시 읽을 수 있다', async () => {
    await repo.saveDiary('2026-12-14', '오늘은 맑음');
    await repo.addTodo('month', '2026-12', '연말 보고서');
    await db.close();
    await db.open();
    expect((await db.days.get('2026-12-14'))?.diary).toBe('오늘은 맑음');
    expect((await repo.todosOf('month', '2026-12')).map((t) => t.title)).toEqual(['연말 보고서']);
  });

  it('반복 일정 그날 변경은 (날짜, 반복)당 하나로 합쳐진다', async () => {
    await repo.overrideRepeat('2026-12-14', 's1', 'move', { start: 600, end: 660 });
    await repo.overrideRepeat('2026-12-14', 's1', 'edit', { title: '바뀐 제목' });
    const list = await db.overrides.where('date').equals('2026-12-14').toArray();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ start: 600, end: 660, title: '바뀐 제목' });
  });

  it('to-do를 다음 날로 넘기면 시간 배치가 풀린다', async () => {
    await repo.addTodo('day', '2026-12-31', '택배');
    const [t] = await repo.todosOf('day', '2026-12-31');
    await repo.updateTodo(t.id, { start: 600, end: 630 });
    await repo.carryTodoToNextDay({ ...t, start: 600, end: 630 });
    const [moved] = await repo.todosOf('day', '2027-01-01');
    expect(moved.title).toBe('택배');
    expect(moved.start).toBeUndefined();
  });
});
