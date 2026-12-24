import { CalendarDay } from './ordersApi';
import { todayIsoInJst } from './formatJpDate';

/** APIの before_min 誤判定を補正し、特急日に rush を付与 */
export function enrichCalendarDays(
  days: CalendarDay[],
  opts: {
    minDeliveryDate?: string;
    minRushDate?: string;
    deliveryMethod: 'pickup' | 'shipping';
  }
): CalendarDay[] {
  const { minDeliveryDate: minStd, minRushDate: minRush, deliveryMethod } = opts;
  if (!minStd) return days;
  const todayIso = todayIsoInJst();

  return days.map((day) => {
    const reason = day.reason ?? '';
    if (['past', 'closed', 'beyond_max', 'full', 'tel'].includes(reason)) {
      return day;
    }
    if (deliveryMethod === 'pickup' && day.date === todayIso) {
      return day;
    }

    const expressPickup = deliveryMethod === 'pickup' && day.date > todayIso && day.date < minStd;
    const expressShipping = Boolean(minRush && day.date >= minRush && day.date < minStd);
    if ((expressPickup || expressShipping) && reason === 'before_min') {
      return { ...day, selectable: true, reason: null, rush: true };
    }
    if (day.selectable && day.date < minStd) {
      return { ...day, rush: true };
    }
    return day;
  });
}