import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { todayKey } from '../domain/time';
import { Icon } from './Icon';

/** 휴대폰 화면 아래 고정 탭 (PC에서는 CSS로 숨김) */
export function TabBar() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]); // 화면이 바뀌면 맨 위부터
  const today = `/day/${todayKey()}`;
  const onDay = pathname.startsWith('/day/');
  const tabs = [
    { key: 'cal', label: '달력', icon: 'calendar', active: !onDay, go: () => nav('/') },
    { key: 'today', label: '오늘', icon: 'pen', active: pathname === today, go: () => nav(today) },
    { key: 'repeat', label: '반복 일정', icon: 'repeat', active: false, go: () => nav('/', { state: { openRepeat: Date.now() } }) },
  ];
  return (
    <nav className="tabbar" aria-label="주요 메뉴">
      {tabs.map((t) => (
        <button key={t.key} className={t.active ? 'on' : ''} aria-current={t.active ? 'page' : undefined} onClick={t.go}>
          <Icon name={t.icon} size={22} />
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
