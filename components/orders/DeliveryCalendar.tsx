import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { enrichCalendarDays } from '../../lib/calendarDays';
import { CalendarDay, calendarReasonLabel, fetchCalendar } from '../../lib/ordersApi';
import { formatDeliveryDayLabel, formatJpMonthDay } from '../../lib/formatJpDate';

interface Props {
  slug: string;
  deliveryMethod: 'pickup' | 'shipping';
  value: string;
  onChange: (date: string) => void;
  minDeliveryDate?: string;
  /** 持込短納期の最短日（APIより） */
  minPickupRushDate?: string;
  pickupRushSurchargePercent?: number;
  /** 日付を選んだときに遷移など追加処理 */
  onDateCommit?: (date: string) => void;
  emphasize?: boolean;
}

function toYm(d: Date) {
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

function ymToIndex(year: number, month: number) {
  return year * 12 + (month - 1);
}

function cellClass(cell: CalendarDay, selected: boolean): string {
  if (selected) {
    return cell.rush ? 'bg-yellow-500 text-white ring-2 ring-yellow-600' : 'bg-black text-white ring-2 ring-black';
  }
  if (!cell.selectable) {
    if (cell.reason === 'full') return 'bg-red-50 text-red-400 border border-red-100';
    if (cell.reason === 'tel') return 'bg-orange-100 text-orange-950 border border-orange-300 font-semibold';
    if (cell.reason === 'before_min') return 'bg-gray-100 text-gray-400 border border-gray-200';
    if (cell.reason === 'beyond_max') return 'bg-gray-100 text-gray-400 border border-gray-100';
    if (cell.reason === 'closed') return 'bg-gray-200 text-gray-400';
    return 'bg-gray-100 text-gray-400';
  }
  if (cell.rush) {
    return 'bg-yellow-100 text-yellow-950 border-2 border-yellow-400 hover:bg-yellow-200 font-semibold cursor-pointer shadow-sm';
  }
  return 'bg-emerald-50 text-emerald-900 border border-emerald-200 hover:bg-emerald-100 font-medium cursor-pointer';
}

export const DeliveryCalendar: React.FC<Props> = ({
  slug,
  deliveryMethod,
  value,
  onChange,
  minDeliveryDate,
  minPickupRushDate,
  pickupRushSurchargePercent,
  onDateCommit,
  emphasize = false,
}) => {
  const initial = useMemo(() => toYm(new Date()), []);
  const [year, setYear] = useState(initial.year);
  const [month, setMonth] = useState(initial.month);
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rushMeta, setRushMeta] = useState<{
    minPickupRushDate?: string;
    surchargePercent?: number;
    pickupSameDayTel?: boolean;
  }>({});

  const maxYm = useMemo(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return toYm(d);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    fetchCalendar(slug, year, month, deliveryMethod)
      .then((data) => {
        if (!cancelled) {
          setDays(
            enrichCalendarDays(data.days, {
              minDeliveryDate: data.minDeliveryDate,
              minRushDate: data.minPickupRushDate,
              deliveryMethod,
            })
          );
          setRushMeta({
            minPickupRushDate: data.minPickupRushDate,
            surchargePercent: data.pickupRushSurchargePercent,
            pickupSameDayTel: data.pickupSameDayTel,
          });
        }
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

  const firstWeekday = useMemo(() => new Date(year, month - 1, 1).getDay(), [year, month]);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, month - 1 + delta, 1);
    const next = toYm(d);
    if (ymToIndex(next.year, next.month) > ymToIndex(maxYm.year, maxYm.month)) return;
    setYear(next.year);
    setMonth(next.month);
  };

  const canGoNext = ymToIndex(year, month) < ymToIndex(maxYm.year, maxYm.month);

  const dayMap = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const selectedCell = value ? dayMap.get(value) : undefined;
  const effectiveMinRush = minPickupRushDate ?? rushMeta.minPickupRushDate;
  const effectiveSurcharge = pickupRushSurchargePercent ?? rushMeta.surchargePercent;
  const effectiveSameDayTel = rushMeta.pickupSameDayTel;
  const showRushHint =
    (deliveryMethod === 'pickup' && effectiveSameDayTel) ||
    Boolean(effectiveMinRush && effectiveMinRush !== minDeliveryDate);

  const cells: (CalendarDay | null)[] = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  const lastDate = new Date(year, month, 0).getDate();
  for (let day = 1; day <= lastDate; day++) {
    const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push(dayMap.get(key) ?? { date: key, selectable: false, reason: 'closed' });
  }

  const pick = (cell: CalendarDay) => {
    if (!cell.selectable || loading) return;
    onChange(cell.date);
    onDateCommit?.(cell.date);
  };

  return (
    <div
      className={`border border-gray-200 rounded-xl p-4 sm:p-5 bg-white shadow-sm ${emphasize ? 'ring-1 ring-gray-200' : 'bg-gray-50'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <p className="font-bold text-base sm:text-lg">希望納品日を選ぶ</p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => shiftMonth(-1)} className="p-2 min-h-[44px] min-w-[44px] rounded hover:bg-gray-100 touch-manipulation" aria-label="前月">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <span className="font-medium min-w-[6.5rem] text-center">
            {year}年{month}月
          </span>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => shiftMonth(1)}
            className="p-2 min-h-[44px] min-w-[44px] rounded hover:bg-gray-100 disabled:opacity-30 touch-manipulation"
            aria-label="翌月"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {minDeliveryDate && (
        <p className="text-sm text-gray-800 mb-2 font-medium">
          標準の最短希望納品日：<strong>{formatJpMonthDay(minDeliveryDate)}</strong>
        </p>
      )}
      <p className="text-xs text-gray-600 mb-2">希望日です。部品到着後に納品日を確定します。</p>
      {showRushHint && (
        <p className="text-xs text-gray-500 mb-3 leading-relaxed">
          {deliveryMethod === 'pickup' && effectiveSameDayTel && (
            <>
              当日の特急持込は TEL（
              <a href="tel:0289620511" className="text-gray-600 underline">
                0289-62-0511
              </a>
              ）でご相談ください。
              {effectiveMinRush && effectiveMinRush !== minDeliveryDate ? ' ' : null}
            </>
          )}
          {effectiveMinRush && effectiveMinRush !== minDeliveryDate && (
            <>
              翌日以降の黄色は特急枠です。枠に空きがあれば {formatDeliveryDayLabel(effectiveMinRush)} から Web
              で選べます（割増
              {typeof effectiveSurcharge === 'number' ? ` ${effectiveSurcharge}%` : ''}）。緑は標準納期。
            </>
          )}
        </p>
      )}

      {error && <p className="text-sm text-red-600 mb-2">{error}</p>}
      {loading && <p className="text-xs text-gray-500 mb-2">カレンダーを更新中…</p>}

      <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 mb-1 font-medium">
        {['日', '月', '火', '水', '木', '金', '土'].map((w, i) => (
          <div key={w} className={i === 0 ? 'text-red-500' : i === 6 ? 'text-blue-600' : ''}>
            {w}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((cell, idx) => {
          if (!cell) return <div key={`e-${idx}`} />;
          const dayNum = parseInt(cell.date.slice(-2), 10);
          const selected = value === cell.date;
          const disabled = !cell.selectable || loading;
          const title = !cell.selectable
            ? calendarReasonLabel(cell.reason)
            : cell.rush
              ? '特急（見積割増）・タップして選択'
              : 'タップして選択';
          return (
            <button
              key={cell.date}
              type="button"
              disabled={disabled}
              title={title}
              onClick={() => pick(cell)}
              className={`h-11 sm:h-12 rounded text-sm touch-manipulation transition-colors ${loading && !cell.selectable ? 'opacity-60' : ''} ${cellClass(cell, selected)}`}
            >
              {cell.reason === 'tel' ? (
                <span className="block text-[11px] leading-tight tracking-tight">TEL</span>
              ) : (
                <span className="block leading-tight">{dayNum}</span>
              )}
              {cell.selectable && !selected && (
                <span className="block text-[9px] leading-none font-semibold">{cell.rush ? '特急' : '可'}</span>
              )}
              {!cell.selectable && cell.reason === 'full' && (
                <span className="block text-[9px] leading-none text-gray-400">満</span>
              )}
            </button>
          );
        })}
      </div>
      {selectedCell?.rush && (
        <p className="text-sm text-yellow-950 mt-3 bg-yellow-50 border-2 border-yellow-300 rounded-lg px-3 py-2">
          選択中は<strong>特急</strong>のため、見積に<strong>割増</strong>が入ります（+
          {typeof effectiveSurcharge === 'number' ? <strong>{effectiveSurcharge}%</strong> : '割増'}
          ）。お支払い・入金確認後、できるだけ早く
          {deliveryMethod === 'pickup' ? 'お持ち' : 'お送り'}ください。
        </p>
      )}
    </div>
  );
};