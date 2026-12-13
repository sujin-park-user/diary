import { useLiveQuery } from 'dexie-react-hooks';
import { firstPhotosOfMonth, todosOf } from '../db/repo';
import type { MonthKey } from '../domain/types';

/** 한 달 사진 썸네일 + 월별 to-do */
export function useMonth(month: MonthKey) {
  const photos = useLiveQuery(() => firstPhotosOfMonth(month), [month]);
  const todos = useLiveQuery(() => todosOf('month', month), [month]);
  return { photos, todos };
}
