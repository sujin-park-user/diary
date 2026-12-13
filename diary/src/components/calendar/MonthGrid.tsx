import { daysInMonth, toDateKey, weekdayOf } from '../../domain/time';
import type { DateKey, Photo } from '../../domain/types';
import { useObjectUrl } from '../../hooks/useObjectUrl';

const WEEKDAY_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

interface Props {
  year: number;
  month: number;
  today: DateKey;
  photos: Map<DateKey, Photo> | undefined;
  onOpen: (date: DateKey) => void;
}

export function MonthGrid({ year, month, today, photos, onOpen }: Props) {
  const first = toDateKey(year, month, 1);
  const lead = weekdayOf(first);
  const count = daysInMonth(year, month);
  const cells: (DateKey | null)[] = [...Array(lead).fill(null)];
  for (let d = 1; d <= count; d++) cells.push(toDateKey(year, month, d));
  while (cells.length % 7) cells.push(null);

  return (
    <div className="box calendar">
      {WEEKDAY_EN.map((n) => <div key={n} className="weekday" aria-hidden="true">{n}</div>)}
      {cells.map((date, i) =>
        date ? (
          <DayCell key={date} date={date} today={date === today} photo={photos?.get(date)} onOpen={onOpen} />
        ) : (
          <div key={`e${i}`} className="cell empty" />
        ),
      )}
    </div>
  );
}

function DayCell({ date, today, photo, onOpen }: { date: DateKey; today: boolean; photo?: Photo; onOpen: (d: DateKey) => void }) {
  const url = useObjectUrl(photo?.thumb);
  const wd = weekdayOf(date);
  const day = Number(date.slice(8));
  const cls = ['cell', wd === 0 ? 'sun' : wd === 6 ? 'sat' : '', today ? 'today' : '', photo ? 'has-photo' : ''].join(' ');
  return (
    <button className={cls} onClick={() => onOpen(date)} aria-label={`${Number(date.slice(5, 7))}월 ${day}일${photo ? ', 사진 있음' : ''}`}>
      {url && <img src={url} alt="" draggable={false} />}
      <span className="num">{day}</span>
    </button>
  );
}
