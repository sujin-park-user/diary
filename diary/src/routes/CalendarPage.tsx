import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { MonthGrid } from '../components/calendar/MonthGrid';
import { MonthHeader } from '../components/calendar/MonthHeader';
import { RepeatModal } from '../components/repeat/RepeatModal';
import { TodoList } from '../components/todo/TodoList';
import { backupFileName, exportBackup, importBackup } from '../domain/backup';
import { parseDateKey, todayKey } from '../domain/time';
import { useMonth } from '../hooks/useMonth';
import { useToast } from '../hooks/useToast';

export function CalendarPage() {
  const params = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const today = todayKey();
  const t = parseDateKey(today);
  const year = Number(params.year ?? t.y);
  const month = Number(params.month ?? t.m);
  const valid = Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12 && year >= 1900 && year <= 2999;
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;
  const { photos, todos } = useMonth(monthKey);
  const [repeatOpen, setRepeatOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const openRepeat = (useLocation().state as { openRepeat?: number } | null)?.openRepeat;
  useEffect(() => { if (openRepeat) setRepeatOpen(true); }, [openRepeat]);

  if (!valid) return <Navigate to="/" replace />;

  const go = (y: number, m: number) => nav(`/${y}/${m}`);

  const doExport = async () => {
    try {
      const blob = await exportBackup();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = backupFileName();
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('백업 파일을 저장했어요');
    } catch {
      toast('백업을 만들지 못했어요. 다시 시도해 주세요.');
    }
  };

  const doImport = async (file: File) => {
    if (!confirm('백업을 가져오면 지금 기록이 모두 백업 내용으로 바뀌어요. 계속할까요?')) return;
    try {
      await importBackup(await file.text());
      toast('백업을 가져왔어요');
    } catch (e) {
      toast(e instanceof Error ? e.message : '백업을 가져오지 못했어요.');
    }
  };

  return (
    <div className="page">
      <div className="pad">
      <div className="rings" aria-hidden="true" />
      <MonthHeader
        year={year}
        month={month}
        onGo={go}
        onToday={() => nav('/')}
        onRepeat={() => setRepeatOpen(true)}
        onExport={doExport}
        onImport={() => fileRef.current?.click()}
      />
      <input ref={fileRef} type="file" accept="application/json,.json" hidden
        onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) doImport(f); }} />
      <div className="home">
        <MonthGrid year={year} month={month} today={today} photos={photos} onOpen={(d) => nav(`/day/${d}`)} />
        <div className="box labeled">
          <div className="vlabel rose">THIS MONTH</div>
          <TodoList items={todos} scope="month" listKey={monthKey} placeholder="이번 달 할 일" />
        </div>
      </div>
      </div>
      {repeatOpen && <RepeatModal onClose={() => setRepeatOpen(false)} />}
    </div>
  );
}
