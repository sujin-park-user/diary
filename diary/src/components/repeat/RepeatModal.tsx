import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db/db';
import { createRepeat, deleteRepeat, updateRepeat } from '../../db/repo';
import { activeTemplates, validateRepeat, type RepeatInput } from '../../domain/repeat';
import { formatMinutes, formatWeekdays, todayKey, WEEKDAY_NAMES } from '../../domain/time';
import type { RepeatTemplate } from '../../domain/types';
import { Icon } from '../Icon';
import { Sheet } from '../Sheet';
import { TimeSelect } from '../TimeSelect';

const EMPTY: RepeatInput = { weekdays: [1, 2, 3, 4, 5], start: 9 * 60, end: 18 * 60, title: '' };
const PICK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function RepeatModal({ onClose }: { onClose: () => void }) {
  const today = todayKey();
  const list = useLiveQuery(async () => activeTemplates(await db.templates.toArray(), today), [today]);
  const [form, setForm] = useState<RepeatInput>(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startEdit = (t: RepeatTemplate) => {
    setEditId(t.id);
    setForm({ weekdays: t.weekdays, start: t.start, end: t.end, title: t.title });
    setError(null);
  };
  const reset = () => { setEditId(null); setForm(EMPTY); setError(null); };

  const submit = async () => {
    const err = validateRepeat(form);
    setError(err);
    if (err) return;
    if (editId) await updateRepeat(editId, form, today);
    else await createRepeat(form, today);
    reset();
  };

  const remove = async (t: RepeatTemplate) => {
    if (!confirm(`'${t.title}' 반복 일정을 지울까요?\n오늘부터 사라지고, 지난 날짜 기록은 그대로 남아요.`)) return;
    await deleteRepeat(t.id, today);
    if (editId === t.id) reset();
  };

  const toggleDay = (d: number) =>
    setForm((f) => ({ ...f, weekdays: f.weekdays.includes(d) ? f.weekdays.filter((x) => x !== d) : [...f.weekdays, d] }));

  return (
    <Sheet title="반복 일정" onClose={onClose}>
      <div style={{ marginTop: 10 }}>
        {list?.length === 0 && <p className="muted small">등록한 반복 일정이 없어요. 아래에서 추가해 보세요.</p>}
        {list?.map((t) => (
          <div key={t.id} className={`rep-row${editId === t.id ? ' editing' : ''}`}>
            <span style={{ minWidth: 52 }}>{formatWeekdays(t.weekdays)}</span>
            <span style={{ minWidth: 92 }}>{formatMinutes(t.start)}~{formatMinutes(t.end)}</span>
            <span className="who">{t.title}</span>
            <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => startEdit(t)} aria-label={`${t.title} 수정`}><Icon name="edit" size={17} /></button>
            <button className="icon-btn" style={{ width: 34, height: 34 }} onClick={() => remove(t)} aria-label={`${t.title} 삭제`}><Icon name="trash" size={17} /></button>
          </div>
        ))}
      </div>

      <div style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 4 }}>
        <div className="field">
          <label>요일</label>
          <div className="days-pick">
            {PICK_ORDER.map((d) => (
              <button key={d} type="button" className={`day-chip${form.weekdays.includes(d) ? ' on' : ''}`} onClick={() => toggleDay(d)} aria-pressed={form.weekdays.includes(d)}>
                {WEEKDAY_NAMES[d]}
              </button>
            ))}
          </div>
        </div>
        <div className="field row">
          <div className="grow"><label>시작</label><TimeSelect label="시작 시간" value={form.start} max={23 * 60 + 30} onChange={(v) => setForm((f) => ({ ...f, start: v }))} /></div>
          <div className="grow"><label>끝</label><TimeSelect label="끝 시간" value={form.end} min={7 * 60 + 30} onChange={(v) => setForm((f) => ({ ...f, end: v }))} /></div>
        </div>
        <div className="field">
          <label>내용</label>
          <input className="input" value={form.title} placeholder="업무" onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            onKeyDown={(e) => e.key === 'Enter' && submit()} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row" style={{ marginTop: 14 }}>
          {editId && <button className="btn" onClick={reset}>취소</button>}
          <button className="btn btn-primary grow" style={{ justifyContent: 'center' }} onClick={submit}>{editId ? '수정 저장' : '추가'}</button>
        </div>
        <p className="muted small" style={{ marginBottom: 0 }}>수정하면 오늘 이후 날짜에 반영돼요. 지난 기록은 그대로예요.</p>
      </div>
    </Sheet>
  );
}
