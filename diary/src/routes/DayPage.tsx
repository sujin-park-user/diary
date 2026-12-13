import { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { DiaryBox } from '../components/day/DiaryBox';
import { ItemEditor, type EditTarget } from '../components/day/ItemEditor';
import { PhotoStrip } from '../components/day/PhotoStrip';
import { PPM, Timeline } from '../components/day/Timeline';
import { Icon } from '../components/Icon';
import { TodoList, type TodoDragHandlers } from '../components/todo/TodoList';
import { moveTimelineItem, updateTodo } from '../db/repo';
import { addDays, clampRange, DAY_END, DAY_START, formatMinutes, isDateKey, parseDateKey, SLOT, todayKey, WEEKDAY_NAMES, weekdayOf } from '../domain/time';
import type { DragPoint } from '../hooks/useLongPressDrag';
import { useDay } from '../hooks/useDay';
import { useToast } from '../hooks/useToast';

export function DayPage() {
  const { date = '' } = useParams();
  if (!isDateKey(date)) return <Navigate to="/" replace />;
  return <DayView key={date} date={date} />;
}

function useNowMinute(active: boolean) {
  const calc = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  const [now, setNow] = useState(calc);
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(calc()), 60_000);
    return () => window.clearInterval(id);
  }, [active]);
  return active ? now : null;
}

const WEEKDAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function DayView({ date }: { date: string }) {
  const nav = useNavigate();
  const toast = useToast();
  const { y, m, d } = parseDateKey(date);
  const { data, timeline } = useDay(date);
  const [edit, setEdit] = useState<EditTarget | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [ghost, setGhost] = useState<{ title: string; x: number; y: number } | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const isToday = date === todayKey();
  const nowMinute = useNowMinute(isToday);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  /** 손가락 위치 → 타임라인의 30분 칸 (밖이면 null) */
  const minuteAt = (p: DragPoint): number | null => {
    const r = trackRef.current?.getBoundingClientRect();
    if (!r || p.clientX < r.left - 48 || p.clientX > r.right || p.clientY < r.top || p.clientY > r.bottom) return null;
    const slot = Math.floor((p.clientY - r.top) / PPM / SLOT) * SLOT + DAY_START;
    return Math.min(Math.max(slot, DAY_START), DAY_END - SLOT);
  };

  const todoDrag: TodoDragHandlers = {
    onStart: (todo, p) => { setGhost({ title: todo.title, x: p.clientX, y: p.clientY }); setDropAt(minuteAt(p)); },
    onMove: (p) => { setGhost((g) => g && { ...g, x: p.clientX, y: p.clientY }); setDropAt(minuteAt(p)); },
    onEnd: async (todo, p, cancelled) => {
      const at = minuteAt(p);
      setGhost(null);
      setDropAt(null);
      if (cancelled || at == null) return;
      const len = todo.start != null && todo.end != null ? todo.end - todo.start : 60;
      const r = clampRange(at, at + len);
      await updateTodo(todo.id, { start: r.start, end: r.end });
      toast(`'${todo.title}'을(를) ${formatMinutes(r.start)}에 놓았어요`);
    },
  };

  return (
    <div className="page">
      <div className="pad">
      <div className="rings" aria-hidden="true" />
      <header className="planner-head">
        <div className="head-back">
          <button className="btn" onClick={() => nav(`/${y}/${m}`)}><Icon name="back" size={14} />달력</button>
        </div>
        <div className="head-nav">
          <button className="icon-btn" onClick={() => nav(`/day/${addDays(date, -1)}`)} aria-label="전날" title="전날"><Icon name="left" size={18} /></button>
          <h1 className="script-title" aria-label={`${m}월 ${d}일 ${WEEKDAY_NAMES[weekdayOf(date)]}요일`}>{WEEKDAY_EN[weekdayOf(date)]}</h1>
          <button className="icon-btn" onClick={() => nav(`/day/${addDays(date, 1)}`)} aria-label="다음 날" title="다음 날"><Icon name="right" size={18} /></button>
        </div>
        <div className="head-sub">{y} · {m}월 {d}일</div>
      </header>

      {data && <PhotoStrip date={date} photos={data.photos} />}

      <div className="day-jump" role="tablist" aria-label="바로 가기">
        {([['sec-timeline', '타임라인'], ['sec-todo', '할 일'], ['sec-diary', '일기']] as const).map(([id, label]) => (
          <button key={id} onClick={() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{label}</button>
        ))}
      </div>

      <div className="day-body">
        <div className="box" id="sec-timeline">
          <div className="band rose">TIMELINE <span className="muted">07:00 – 24:00</span></div>
          <div className="legend">
            <span><i style={{ background: 'var(--repeat-bg)', borderColor: 'var(--repeat-bar)' }} />반복 일정</span>
            <span><i style={{ background: 'var(--event-bg)', borderColor: 'var(--event-bar)' }} />내 일정</span>
            <span><i style={{ background: 'var(--todo-bg)', borderColor: 'var(--todo-bar)' }} />할 일</span>
            <span>· 길게 눌러 끌면 시간이 옮겨져요</span>
          </div>
          <Timeline
            items={timeline}
            nowMinute={nowMinute}
            dropAt={dropAt}
            trackRef={trackRef}
            onTapSlot={(min) => setEdit({ mode: 'new', start: min })}
            onTapItem={(item) => setEdit({ mode: 'edit', item })}
            onMove={async (item, s, e) => {
              await moveTimelineItem(date, item, s, e);
              toast(`${formatMinutes(s)}~${formatMinutes(e)}로 옮겼어요${item.kind === 'repeat' ? ' (이 날만)' : ''}`);
            }}
          />
        </div>
        <div className="side">
          <div className="box labeled" id="sec-todo">
            <div className="vlabel sky">TO DO</div>
            <div>
              <TodoList items={data?.todos} scope="day" listKey={date} placeholder="오늘 할 일" drag={todoDrag} />
              <p className="hint">할 일을 길게 눌러 타임라인으로 끌면 시간이 정해져요.</p>
            </div>
          </div>
          <div id="sec-diary">{data && <DiaryBox date={date} initial={data.day?.diary ?? ''} />}</div>
        </div>
      </div>
      </div>

      {ghost && <div className="drag-ghost" style={{ left: ghost.x, top: ghost.y }}>{ghost.title}{dropAt != null && ` · ${formatMinutes(dropAt)}`}</div>}
      {edit && <ItemEditor date={date} target={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
