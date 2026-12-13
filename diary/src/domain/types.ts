export type DateKey = string; // 'YYYY-MM-DD'
export type MonthKey = string; // 'YYYY-MM'
export type Minutes = number; // 0~1440

export interface Day {
  date: DateKey;
  diary: string;
  updatedAt: number;
}

export interface Photo {
  id: string;
  date: DateKey;
  blob: Blob;
  thumb: Blob;
  createdAt: number;
}

export interface TimelineEvent {
  id: string;
  date: DateKey;
  start: Minutes;
  end: Minutes;
  title: string;
}

export interface Todo {
  id: string;
  scope: 'month' | 'day';
  key: string; // month: 'YYYY-MM', day: 'YYYY-MM-DD'
  title: string;
  done: boolean;
  start?: Minutes;
  end?: Minutes;
  order: number;
}

export interface RepeatTemplate {
  id: string;
  seriesId: string;
  weekdays: number[]; // 0=일 ... 6=토
  start: Minutes;
  end: Minutes;
  title: string;
  validFrom: DateKey;
  validTo?: DateKey;
}

/** 특정 날짜에서만 반복 일정을 바꾼 내용. (date, seriesId)당 1개. */
export interface RepeatOverride {
  id: string;
  date: DateKey;
  seriesId: string;
  action: 'move' | 'edit' | 'delete';
  start?: Minutes;
  end?: Minutes;
  title?: string;
}

export type TimelineKind = 'repeat' | 'event' | 'todo';

export interface TimelineItem {
  key: string;
  kind: TimelineKind;
  refId: string; // repeat: seriesId, event: event.id, todo: todo.id
  start: Minutes;
  end: Minutes;
  title: string;
  done?: boolean;
  col: number; // 겹칠 때 나란히 보여주기 위한 열 번호
  cols: number;
}
