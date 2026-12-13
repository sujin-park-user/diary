import { useEffect, useState, type Ref } from 'react';
import { clampRange, DAY_END, DAY_START, formatMinutes, SLOT, snap30 } from '../../domain/time';
import type { TimelineItem } from '../../domain/types';
import { useLongPressDrag } from '../../hooks/useLongPressDrag';
import { Icon } from '../Icon';

export const SLOT_PX = 28;
export const PPM = SLOT_PX / SLOT; // 1분당 픽셀

const SLOTS: number[] = [];
for (let m = DAY_START; m < DAY_END; m += SLOT) SLOTS.push(m);
const HOURS: number[] = [];
for (let h = DAY_START / 60; h <= DAY_END / 60; h++) HOURS.push(h * 60);

interface Props {
  items: TimelineItem[];
  nowMinute: number | null;
  dropAt: number | null;
  trackRef: Ref<HTMLDivElement>;
  onTapSlot: (min: number) => void;
  onTapItem: (item: TimelineItem) => void;
  onMove: (item: TimelineItem, start: number, end: number) => void;
}

export function Timeline({ items, nowMinute, dropAt, trackRef, onTapSlot, onTapItem, onMove }: Props) {
  const height = (DAY_END - DAY_START) * PPM;
  return (
    <div className="timeline">
      <div className="tl-labels" style={{ height }}>
        {HOURS.filter((m) => m < DAY_END).map((m) => (
          <span key={m} className="tl-label" style={{ top: (m - DAY_START) * PPM }}>{formatMinutes(m)}</span>
        ))}
      </div>
      <div className="tl-track" ref={trackRef} style={{ height }}>
        {SLOTS.map((m) => (
          <div key={m} className={`tl-slot${m % 60 === 0 ? ' hour' : ''}`} onClick={() => onTapSlot(m)}
            role="button" aria-label={`${formatMinutes(m)}에 일정 추가`} />
        ))}
        {nowMinute != null && nowMinute >= DAY_START && nowMinute <= DAY_END && (
          <div className="tl-now" style={{ top: (nowMinute - DAY_START) * PPM }} aria-hidden="true" />
        )}
        {items.map((it) => <Item key={it.key} item={it} onTap={onTapItem} onMove={onMove} />)}
        {dropAt != null && <div className="tl-drop" style={{ top: (dropAt - DAY_START) * PPM }} aria-hidden="true" />}
      </div>
    </div>
  );
}

function Item({ item, onTap, onMove }: { item: TimelineItem; onTap: (i: TimelineItem) => void; onMove: Props['onMove'] }) {
  const len = item.end - item.start;
  const [preview, setPreview] = useState<number | null>(null);

  // 저장된 시간이 바뀌면 미리보기를 걷는다 (깜빡임 방지)
  useEffect(() => setPreview(null), [item.start, item.end]);

  const lp = useLongPressDrag({
    onTap: () => onTap(item),
    onDragMove: (p) => {
      const s = snap30(item.start + p.dy / PPM);
      setPreview(clampRange(s, s + len).start);
    },
    onDragEnd: (p, cancelled) => {
      const s = snap30(item.start + p.dy / PPM);
      const r = clampRange(s, s + len);
      if (!cancelled && r.start !== item.start) onMove(item, r.start, r.end);
      else setPreview(null);
    },
  });

  const start = preview ?? item.start;
  const w = 100 / item.cols;
  return (
    <div
      ref={lp.ref}
      onPointerDown={lp.onPointerDown}
      className={`tl-item ${item.kind}${item.done ? ' done' : ''}${lp.dragging ? ' dragging' : ''}`}
      style={{
        top: (start - DAY_START) * PPM + 1,
        height: Math.max(len * PPM - 2, 18),
        left: `calc(${item.col * w}% + 4px)`,
        width: `calc(${w}% - 8px)`,
        zIndex: lp.dragging ? 10 : 2,
      }}
      role="button"
      tabIndex={0}
      aria-label={`${item.title}, ${formatMinutes(item.start)}~${formatMinutes(item.end)}. 길게 눌러 끌면 시간을 옮겨요`}
      onKeyDown={(e) => e.key === 'Enter' && onTap(item)}
    >
      <span className="t">
        {item.kind === 'repeat' && <span style={{ verticalAlign: -2, marginRight: 3, display: 'inline-flex' }}><Icon name="repeat" size={12} /></span>}
        {item.title}
      </span>
      {len >= 60 && <span className="s">{formatMinutes(start)}~{formatMinutes(start + len)}</span>}
    </div>
  );
}
