import Dexie, { type EntityTable } from 'dexie';
import type { Day, Photo, RepeatOverride, RepeatTemplate, TimelineEvent, Todo } from '../domain/types';

export class DiaryDB extends Dexie {
  days!: EntityTable<Day, 'date'>;
  photos!: EntityTable<Photo, 'id'>;
  events!: EntityTable<TimelineEvent, 'id'>;
  todos!: EntityTable<Todo, 'id'>;
  templates!: EntityTable<RepeatTemplate, 'id'>;
  overrides!: EntityTable<RepeatOverride, 'id'>;

  constructor(name = 'auto-diary') {
    super(name);
    this.version(1).stores({
      days: 'date',
      photos: 'id, date',
      events: 'id, date',
      todos: 'id, [scope+key]',
      templates: 'id, seriesId, validFrom',
      overrides: 'id, date, [date+seriesId]',
    });
  }
}

export const db = new DiaryDB();

export const TABLES = ['days', 'photos', 'events', 'todos', 'templates', 'overrides'] as const;
export type TableName = (typeof TABLES)[number];

export async function requestPersistence() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) {
      await navigator.storage.persist();
    }
  } catch {
    /* 지원하지 않는 브라우저는 무시 */
  }
}
