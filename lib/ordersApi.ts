import { applyKurozomeServiceDefaults } from './kurozomeDefaults';

export interface PublicService {
  id: number;
  slug: string;
  name: string;
  tagline: string | null;
  navEnLabel: string | null;
  introHtml: string | null;
  materialsNote: string | null;
  maxLengthMm: number;
  maxWidthMm: number;
  maxHeightMm: number;
  maxWeightKg: number;
  minPriceYen: number;
  pricePerKgYen: number;
  standardLeadBusinessDays: number;
  dailyOrderLimit: number;
  isPublished: boolean;
}

export interface CalendarDay {
  date: string;
  selectable: boolean;
  reason: string | null;
  /** 持込のみ：標準納期より前で枠に空きがある日 */
  rush?: boolean;
}

export interface PickupRushPolicy {
  enabled: boolean;
  earliestDate: string;
  /** 当日の短納期持込は電話受付 */
  sameDayTel?: boolean;
  /** Web で選べる最短の短納期日（持込） */
  earliestWebDate?: string;
  /** Web で選べる最短の短納期日（宅配） */
  shippingEarliestWebDate?: string;
  shippingInboundBusinessDays?: number;
  surchargePercent: number;
}

const PICKUP_RUSH_DISABLED: PickupRushPolicy = {
  enabled: false,
  earliestDate: '',
  sameDayTel: false,
  earliestWebDate: '',
  surchargePercent: 0,
};

/** 本番 API 未デプロイ時など pickupRush が無い応答でもクラッシュしないよう正規化 */
export function normalizePickupRush(raw: unknown): PickupRushPolicy {
  if (!raw || typeof raw !== 'object') return PICKUP_RUSH_DISABLED;
  const o = raw as Record<string, unknown>;
  return {
    enabled: Boolean(o.enabled),
    earliestDate: typeof o.earliestDate === 'string' ? o.earliestDate : '',
    sameDayTel: Boolean(o.sameDayTel),
    earliestWebDate: typeof o.earliestWebDate === 'string' ? o.earliestWebDate : '',
    shippingEarliestWebDate: typeof o.shippingEarliestWebDate === 'string' ? o.shippingEarliestWebDate : '',
    shippingInboundBusinessDays:
      typeof o.shippingInboundBusinessDays === 'number' ? o.shippingInboundBusinessDays : undefined,
    surchargePercent: typeof o.surchargePercent === 'number' ? o.surchargePercent : 0,
  };
}

export function rushEarliestWebDate(pickupRush: PickupRushPolicy | undefined, method: 'pickup' | 'shipping'): string {
  if (!pickupRush?.enabled) return '';
  if (method === 'pickup') return pickupRush.earliestWebDate || '';
  return pickupRush.shippingEarliestWebDate || '';
}

export interface ServiceMeta {
  service: PublicService;
  cutoffTime: string;
  shippingInboundBusinessDays: number;
  minDeliveryDateByMethod: { pickup: string; shipping: string };
  receptionDate: string;
  pickupRush: PickupRushPolicy;
  stripeConfigured: boolean;
}

export async function fetchService(slug: string): Promise<ServiceMeta> {
  const res = await fetch(`/api/orders/service.php?slug=${encodeURIComponent(slug)}`);
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.message || 'サービス情報を取得できません');
  }
  const svc = applyKurozomeServiceDefaults({
    ...(data.service as PublicService),
    pricePerKgYen: Number((data.service as PublicService).pricePerKgYen ?? 0),
  });
  return {
    service: svc,
    cutoffTime: data.cutoffTime as string,
    shippingInboundBusinessDays: data.shippingInboundBusinessDays as number,
    minDeliveryDateByMethod: data.minDeliveryDateByMethod as ServiceMeta['minDeliveryDateByMethod'],
    receptionDate: data.receptionDate as string,
    pickupRush: normalizePickupRush(data.pickupRush),
    stripeConfigured: Boolean(data.stripeConfigured),
  };
}

export async function fetchCalendar(
  slug: string,
  year: number,
  month: number,
  deliveryMethod: 'pickup' | 'shipping'
) {
  const q = new URLSearchParams({
    slug,
    year: String(year),
    month: String(month),
    delivery_method: deliveryMethod,
  });
  const res = await fetch(`/api/orders/calendar.php?${q}`);
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.message || 'カレンダーを取得できません');
  }
  return data as {
    days: CalendarDay[];
    minDeliveryDate: string;
    minPickupRushDate?: string;
    pickupSameDayTel?: boolean;
    pickupRushSurchargePercent?: number;
  };
}

export async function fetchSubmitToken(): Promise<string> {
  const res = await fetch('/api/orders/submit_token.php');
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.message || '送信準備に失敗しました');
  }
  return data.submitToken as string;
}

export interface OrderFormPayload {
  service_slug: string;
  submit_token: string;
  company_name: string;
  contact_person: string;
  contact_name: string;
  phone: string;
  email: string;
  shipping_address: string;
  part_name: string;
  material: string;
  dim_length_mm?: string;
  dim_width_mm?: string;
  dim_height_mm?: string;
  weight_kg: string;
  quantity: string;
  desired_delivery_date: string;
  delivery_method: 'pickup' | 'shipping';
  payment_method: 'invoice' | 'card' | 'bank_transfer' | 'cash';
  notes: string;
  privacy_agreed: string;
  fax_ext?: string;
  files?: File[];
}

export async function submitOrder(payload: OrderFormPayload): Promise<string> {
  const fd = new FormData();
  Object.entries(payload).forEach(([k, v]) => {
    if (k === 'files' || v === undefined) return;
    fd.append(k, v);
  });
  payload.files?.forEach((f) => fd.append('files[]', f));

  const res = await fetch('/api/orders/submit.php', { method: 'POST', body: fd });
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.message || '送信に失敗しました');
  }
  return data.orderNumber as string;
}

export function calendarReasonLabel(reason: string | null): string {
  switch (reason) {
    case 'closed':
      return '休業日';
    case 'tel':
      return '当日特急はTEL';
    case 'before_min':
      return '最短納期前';
    case 'full':
      return '受付終了';
    case 'past':
      return '過去';
    case 'beyond_max':
      return '選択上限（3か月先まで）';
    default:
      return '';
  }
}