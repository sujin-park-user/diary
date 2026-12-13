import { DAY_END, DAY_START, SLOT, formatMinutes } from '../domain/time';

const OPTIONS: number[] = [];
for (let m = DAY_START; m <= DAY_END; m += SLOT) OPTIONS.push(m);

export function TimeSelect({ value, onChange, min = DAY_START, max = DAY_END, label }: {
  value: number; onChange: (v: number) => void; min?: number; max?: number; label: string;
}) {
  return (
    <select className="select" aria-label={label} value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {OPTIONS.filter((m) => m >= min && m <= max).map((m) => (
        <option key={m} value={m}>{formatMinutes(m)}</option>
      ))}
    </select>
  );
}
