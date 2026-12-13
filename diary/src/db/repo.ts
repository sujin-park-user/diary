import { db } from './db';
import { addDays, newId, todayKey } from '../domain/time';
import { planCreate, planDelete, planUpdate, type RepeatChange, type RepeatInput } from '../domain/repeat';
import type {
  DateKey,
  Minutes,
  MonthKey,
  Photo,
  RepeatOverride,
  TimelineEvent,
  TimelineItem,
  Todo,
} from '../domain/types';

/* ---------- 일기 ---------- */
export async function saveDiary(date: DateKey, diary: string) {
  await db.days.put({ date, diary, updatedAt: Date.now() });
}

/* ---------- 사진 ---------- */
export async function addPhotos(photos: Photo[]) {
  await db.photos.bulkAdd(photos);
}
export async function deletePhoto(id: string) {
  await db.photos.delete(id);
}
export async function photosOfDate(date: DateKey) {
  return (await db.photos.where('date').equals(date).toArray()).sort((a, b) => a.createdAt - b.createdAt);
}
/** 한 달 날짜별 첫 사진 */
export async function firstPhotosOfMonth(month: MonthKey): Promise<Map<DateKey, Photo>> {
  const list = await db.photos.where('date').between(`${month}-01`, `${month}-31`, true, true).toArray();
  const map = new Map<DateKey, Photo>();
  for (const p of list.sort((a, b) => a.createdAt - b.createdAt)) if (!map.has(p.date)) map.set(p.date, p);
  return map;
}

/* ---------- to-do ---------- */
export async function todosOf(scope: Todo['scope'], key: string) {
  return (await db.todos.where('[scope+key]').equals([scope, key]).toArray()).sort((a, b) => a.order - b.order);
}
export async function addTodo(scope: Todo['scope'], key: string, title: string) {
  const list = await todosOf(scope, key);
  const order = list.length ? list[list.length - 1].order + 1 : 0;
  await db.todos.add({ id: newId(), scope, key, title: title.trim(), done: false, order });
}
export async function updateTodo(id: string, patch: Partial<Todo>) {
  await db.todos.update(id, patch);
}
export async function deleteTodo(id: string) {
  await db.todos.delete(id);
}
/** 못 끝낸 일별 to-do를 다음 날로 넘김 (시간 배치는 해제) */
export async function carryTodoToNextDay(todo: Todo) {
  const nextKey = addDays(todo.key, 1);
  const list = await todosOf('day', nextKey);
  const order = list.length ? list[list.length - 1].order + 1 : 0;
  await db.todos.update(todo.id, { key: nextKey, start: undefined, end: undefined, order });
}

/* ---------- 내 일정 ---------- */
export async function addEvent(date: DateKey, start: Minutes, end: Minutes, title: string) {
  await db.events.add({ id: newId(), date, start, end, title: title.trim() });
}
export async function updateEvent(id: string, patch: Partial<TimelineEvent>) {
  await db.events.update(id, patch);
}
export async function deleteEvent(id: string) {
  await db.events.delete(id);
}

/* ---------- 반복 일정 ---------- */
async function applyRepeatChange(change: RepeatChange) {
  await db.transaction('rw', db.templates, async () => {
    if (change.remove.length) await db.templates.bulkDelete(change.remove);
    if (change.put.length) await db.templates.bulkPut(change.put);
  });
}
export async function createRepeat(input: RepeatInput, today = todayKey()) {
  await applyRepeatChange(planCreate(input, today));
}
export async function updateRepeat(id: string, input: RepeatInput, today = todayKey()) {
  const cur = await db.templates.get(id);
  if (cur) await applyRepeatChange(planUpdate(cur, input, today));
}
export async function deleteRepeat(id: string, today = todayKey()) {
  const cur = await db.templates.get(id);
  if (cur) await applyRepeatChange(planDelete(cur, today));
}

/** 그날만 반복 일정을 바꿈 ((date, seriesId)당 1개로 합침) */
export async function overrideRepeat(
  date: DateKey,
  seriesId: string,
  action: RepeatOverride['action'],
  fields: Pick<RepeatOverride, 'start' | 'end' | 'title'> = {},
) {
  const existing = await db.overrides.where('[date+seriesId]').equals([date, seriesId]).first();
  const record: RepeatOverride = {
    ...(existing ?? { id: newId(), date, seriesId }),
    ...fields,
    action,
  };
  await db.overrides.put(record);
}

/* ---------- 타임라인 공통: 시간 옮기기 ---------- */
export async function moveTimelineItem(date: DateKey, item: TimelineItem, start: Minutes, end: Minutes) {
  if (item.kind === 'repeat') await overrideRepeat(date, item.refId, 'move', { start, end });
  else if (item.kind === 'event') await updateEvent(item.refId, { start, end });
  else await updateTodo(item.refId, { start, end });
}
