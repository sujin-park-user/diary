import { useEffect, useRef, useState } from 'react';
import { saveDiary } from '../../db/repo';
import type { DateKey } from '../../domain/types';

const DELAY = 800;

/** 입력이 멈추고 0.8초 뒤 자동 저장. 날짜가 바뀌면 key로 새로 만든다. */
export function DiaryBox({ date, initial }: { date: DateKey; initial: string }) {
  const [value, setValue] = useState(initial);
  const [status, setStatus] = useState<'' | 'saving' | 'saved'>('');
  const pending = useRef<string | null>(null);
  const timer = useRef<number>(undefined);

  const flush = async () => {
    window.clearTimeout(timer.current);
    if (pending.current == null) return;
    const v = pending.current;
    pending.current = null;
    await saveDiary(date, v);
    setStatus('saved');
  };

  useEffect(() => () => { void flush(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="box diary">
      <div className="band">
        DIARY
        <span className="saved" aria-live="polite">{status === 'saving' ? '저장 중…' : status === 'saved' ? '저장됨' : ''}</span>
      </div>
      <textarea
        value={value}
        placeholder="오늘 있었던 일을 적어 보세요"
        aria-label="오늘의 일기"
        onChange={(e) => {
          setValue(e.target.value);
          pending.current = e.target.value;
          setStatus('saving');
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(flush, DELAY);
        }}
        onBlur={flush}
      />
    </div>
  );
}
