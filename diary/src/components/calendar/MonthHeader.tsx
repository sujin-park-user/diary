import { useEffect, useRef, useState } from 'react';
import { Icon } from '../Icon';

export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface Props {
  year: number;
  month: number;
  onGo: (y: number, m: number) => void;
  onToday: () => void;
  onRepeat: () => void;
  onExport: () => void;
  onImport: () => void;
}

export function MonthHeader({ year, month, onGo, onToday, onRepeat, onExport, onImport }: Props) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [menu]);

  const shift = (d: number) => {
    const idx = year * 12 + (month - 1) + d;
    onGo(Math.floor(idx / 12), (idx % 12) + 1);
  };

  return (
    <header className="planner-head">
      <div className="head-nav">
        <button className="icon-btn" onClick={() => shift(-12)} aria-label="이전 해" title="이전 해"><Icon name="dleft" size={16} /></button>
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="이전 달" title="이전 달"><Icon name="left" size={18} /></button>
        <h1 className="script-title" aria-label={`${year}년 ${month}월`}>{MONTH_NAMES[month - 1]}</h1>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="다음 달" title="다음 달"><Icon name="right" size={18} /></button>
        <button className="icon-btn" onClick={() => shift(12)} aria-label="다음 해" title="다음 해"><Icon name="dright" size={16} /></button>
      </div>
      <div className="head-sub">{year} · {month}월</div>
      <div className="head-actions" ref={ref}>
        <button className="btn" onClick={onToday}>오늘</button>
        <button className="btn" onClick={onRepeat}><Icon name="repeat" size={14} />반복 일정</button>
        <button className="icon-btn" onClick={() => setMenu((v) => !v)} aria-label="메뉴" aria-expanded={menu}><Icon name="menu" size={18} /></button>
        {menu && (
          <div className="menu" role="menu">
            <button role="menuitem" onClick={() => { setMenu(false); onExport(); }}>백업 내보내기</button>
            <button role="menuitem" onClick={() => { setMenu(false); onImport(); }}>백업 가져오기</button>
          </div>
        )}
      </div>
    </header>
  );
}
