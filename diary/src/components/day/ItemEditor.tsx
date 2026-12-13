import { useState } from 'react';
import { addEvent, deleteEvent, overrideRepeat, updateEvent, updateTodo } from '../../db/repo';
import { DAY_END } from '../../domain/time';
import type { DateKey, TimelineItem } from '../../domain/types';
import { Sheet } from '../Sheet';
import { TimeSelect } from '../TimeSelect';

export type EditTarget = { mode: 'new'; start: number } | { mode: 'edit'; item: TimelineItem };

const KIND_LABEL = { repeat: '반복 일정', event: '내 일정', todo: '할 일' } as const;

export function ItemEditor({ date, target, onClose }: { date: DateKey; target: EditTarget; onClose: () => void }) {
  const item = target.mode === 'edit' ? target.item : null;
  const [title, setTitle] = useState(item?.title ?? '');
  const [start, setStart] = useState(item?.start ?? (target.mode === 'new' ? target.start : 540));
  const [end, setEnd] = useState(item?.end ?? Math.min(DAY_END, (target.mode === 'new' ? target.start : 540) + 60));
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!title.trim()) return setError('내용을 입력해 주세요.');
    if (end <= start) return setError('끝 시간이 시작 시간보다 늦어야 해요.');
    const t = title.trim();
    if (!item) await addEvent(date, start, end, t);
    else if (item.kind === 'event') await updateEvent(item.refId, { title: t, start, end });
    else if (item.kind === 'repeat') await overrideRepeat(date, item.refId, 'edit', { title: t, start, end });
    else await updateTodo(item.refId, { title: t, start, end });
    onClose();
  };

  const remove = async () => {
    if (!item) return;
    if (item.kind === 'event') await deleteEvent(item.refId);
    else if (item.kind === 'repeat') await overrideRepeat(date, item.refId, 'delete');
    else await updateTodo(item.refId, { start: undefined, end: undefined });
    onClose();
  };

  const removeLabel = item?.kind === 'repeat' ? '이 날만 지우기' : item?.kind === 'todo' ? '타임라인에서 빼기' : '삭제';

  return (
    <Sheet title={item ? KIND_LABEL[item.kind] : '일정 추가'} onClose={onClose}>
      <div className="field">
        <label>내용</label>
        <input className="input" autoFocus={!item} value={title} placeholder="병원 예약" onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()} />
      </div>
      <div className="field row">
        <div className="grow"><label>시작</label><TimeSelect label="시작 시간" value={start} max={DAY_END - 30} onChange={setStart} /></div>
        <div className="grow"><label>끝</label><TimeSelect label="끝 시간" value={end} min={start + 30} onChange={setEnd} /></div>
      </div>
      {item?.kind === 'repeat' && <p className="muted small">여기서 바꾸면 이 날만 바뀌어요. 반복 일정 전체는 달력 화면의 "반복 일정"에서 고쳐요.</p>}
      {item?.kind === 'todo' && (
        <label className="row field" style={{ fontSize: 14 }}>
          <input type="checkbox" checked={!!item.done} onChange={(e) => updateTodo(item.refId, { done: e.target.checked })} /> 완료
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row" style={{ marginTop: 16 }}>
        {item && <button className="btn btn-danger" onClick={remove}>{removeLabel}</button>}
        <span className="grow" />
        <button className="btn" onClick={onClose}>취소</button>
        <button className="btn btn-primary" onClick={save}>저장</button>
      </div>
    </Sheet>
  );
}
