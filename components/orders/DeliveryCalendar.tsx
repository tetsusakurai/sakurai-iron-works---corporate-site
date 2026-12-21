import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CalendarDay, calendarReasonLabel, fetchCalendar } from '../../lib/ordersApi';

interface Props {
  slug: string;
  deliveryMethod: 'pickup' | 'shipping';
  value: string;
  onChange: (date: string) => void;
  minDeliveryDate?: string;
}

function toYm(d: Date) {
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

export const DeliveryCalendar: React.FC<Props> = ({ slug, deliveryMethod, value, onChange, minDeliveryDate }) => {
  const initial = useMemo(() => toYm(new Date()), []);
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchCalendar(slug, year, month, deliveryMethod)
      .then((data) => {
        if (!cancelled) setDays(data.days);
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : '取得に失敗しました');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, year, month, deliveryMethod]);

  const firstWeekday = useMemo(() => {
    return new Date(year, month - 1, 1).getDay();
  }, [year, month]);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    const next = toYm(d);
    setYear(next.year);
    setMonth(next.month);
  };

  const dayMap = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);

  const cells: (CalendarDay | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  const lastDate = new Date(year, month, 0).getDate();
  for (let day = 1; day <= lastDate; day++) {
    const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push(dayMap.get(key) ?? { date: key, selectable: false, reason: 'closed', count: 0, limit: 0 });
  }

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => shiftMonth(-1)} className="p-2 rounded hover:bg-white" aria-label="前月">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-medium">{year}年{month}月</span>
        <button type="button" onClick={() => shiftMonth(1)} className="p-2 rounded hover:bg-white" aria-label="翌月">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      {minDeliveryDate && (
        <p className="text-xs text-gray-600 mb-2">最短の希望納品日: {minDeliveryDate}（確定日ではありません）</p>
      )}
      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 mb-1">
        {['日', '月', '火', '水', '木', '金', '土'].map((w) => (
          <div key={w}>{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`e-${idx}`} />;
          const dayNum = parseInt(cell.date.slice(-2), 10);
          const selected = value === cell.date;
          const disabled = !cell.selectable || loading;
          const title = !cell.selectable ? calendarReasonLabel(cell.reason) : '選択可能';
          return (
            <button
              key={cell.date}
              type="button"
              disabled={disabled}
              title={title}
              onClick={() => onChange(cell.date)}
              className={`h-10 rounded text-sm touch-manipulation ${
                selected ? 'bg-black text-white' : disabled ? 'bg-gray-100 text-gray-400' : 'bg-white hover:bg-gray-100'
              }`}
            >
              <span className="block">{dayNum}</span>
              {!cell.selectable && cell.reason === 'full' && (
                <span className="block text-[9px] leading-none">満</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
