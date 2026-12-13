import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { buildTimeline } from '../domain/timeline';
import type { DateKey } from '../domain/types';

/** 날짜 하나의 모든 데이터 + 계산된 타임라인 */
export function useDay(date: DateKey) {
  const data = useLiveQuery(async () => {
    const [day, photos, events, todos, templates, overrides] = await Promise.all([
      db.days.get(date),
      db.photos.where('date').equals(date).toArray(),
      db.events.where('date').equals(date).toArray(),
      db.todos.where('[scope+key]').equals(['day', date]).toArray(),
      db.templates.toArray(),
      db.overrides.where('date').equals(date).toArray(),
    ]);
    return {
      day,
      photos: photos.sort((a, b) => a.createdAt - b.createdAt),
      events,
      todos: todos.sort((a, b) => a.order - b.order),
      templates,
      overrides,
    };
  }, [date]);

  const timeline = useMemo(
    () => (data ? buildTimeline(date, data.templates, data.overrides, data.events, data.todos) : []),
    [data, date],
  );
  return { data, timeline };
}
