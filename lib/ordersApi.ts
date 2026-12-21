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
  standardLeadBusinessDays: number;
  dailyOrderLimit: number;
  isPublished: boolean;
}

export interface CalendarDay {
  date: string;
  selectable: boolean;
  reason: string | null;
}

export async function fetchService(slug: string) {
  const res = await fetch(`/api/orders/service.php?slug=${encodeURIComponent(slug)}`);
  const data = await res.json();
  if (!data.ok) {
    throw new Error(data.message || 'サービス情報を取得できません');
  }
  return data as {
    service: PublicService;
    cutoffTime: string;
    shippingInboundBusinessDays: number;
    minDeliveryDateByMethod: { pickup: string; shipping: string };
    receptionDate: string;
    stripeConfigured: boolean;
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
  return data as { days: CalendarDay[]; minDeliveryDate: string };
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
  dim_length_mm: string;
  dim_width_mm: string;
  dim_height_mm: string;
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