import { DAY_END, DAY_START, weekdayOf } from './time';
import type {
  DateKey,
  RepeatOverride,
  RepeatTemplate,
  TimelineEvent,
  TimelineItem,
  Todo,
} from './types';

type Raw = Omit<TimelineItem, 'col' | 'cols'>;

export function templatesForDate(templates: RepeatTemplate[], date: DateKey): RepeatTemplate[] {
  const wd = weekdayOf(date);
  return templates.filter(
    (t) => t.weekdays.includes(wd) && t.validFrom <= date && (!t.validTo || date <= t.validTo),
  );
}

/**
 * 하루 타임라인 =
 *   그날 적용되는 반복 규칙 + 그날 변경(move/edit/delete) + 내 일정 + 시간이 정해진 to-do
 *   → 07:00~24:00로 자르고 시간순 정렬, 겹치면 나란히 배치
 */
export function buildTimeline(
  date: DateKey,
  templates: RepeatTemplate[],
  overrides: RepeatOverride[],
  events: TimelineEvent[],
  todos: Todo[],
): TimelineItem[] {
  const raw: Raw[] = [];

  for (const t of templatesForDate(templates, date)) {
    const o = overrides.find((x) => x.date === date && x.seriesId === t.seriesId);
    if (o?.action === 'delete') continue;
    raw.push({
      key: `repeat:${t.seriesId}`,
      kind: 'repeat',
      refId: t.seriesId,
      start: o?.start ?? t.start,
      end: o?.end ?? t.end,
      title: o?.title ?? t.title,
    });
  }
  for (const e of events) {
    if (e.date !== date) continue;
    raw.push({ key: `event:${e.id}`, kind: 'event', refId: e.id, start: e.start, end: e.end, title: e.title });
  }
  for (const td of todos) {
    if (td.scope !== 'day' || td.key !== date || td.start == null || td.end == null) continue;
    raw.push({
      key: `todo:${td.id}`,
      kind: 'todo',
      refId: td.id,
      start: td.start,
      end: td.end,
      title: td.title,
      done: td.done,
    });
  }

  const clipped = raw
    .map((r) => ({ ...r, start: Math.max(r.start, DAY_START), end: Math.min(r.end, DAY_END) }))
    .filter((r) => r.end > r.start)
    .sort((a, b) => a.start - b.start || b.end - a.end || a.key.localeCompare(b.key));

  return layoutColumns(clipped);
}

/** 겹치는 일정 묶음마다 열을 나눠 나란히 보여준다. */
export function layoutColumns(sorted: Raw[]): TimelineItem[] {
  const out: TimelineItem[] = [];
  let group: TimelineItem[] = [];
  let groupEnd = -1;
  let colEnds: number[] = [];

  const flush = () => {
    const cols = colEnds.length || 1;
    for (const g of group) g.cols = cols;
    out.push(...group);
    group = [];
    colEnds = [];
  };

  for (const r of sorted) {
    if (group.length && r.start >= groupEnd) flush();
    let col = colEnds.findIndex((end) => end <= r.start);
    if (col === -1) {
      col = colEnds.length;
      colEnds.push(r.end);
    } else {
      colEnds[col] = r.end;
    }
    group.push({ ...r, col, cols: 1 });
    groupEnd = Math.max(group.length === 1 ? r.end : groupEnd, r.end);
  }
  if (group.length) flush();
  return out;
}
