export interface Member {
  id: number;
  email: string;
  companyName: string;
  contactPerson: string;
  phone: string;
  shippingAddress: string;
  invoicePaymentAllowed: boolean;
}

export type PaymentMethod = 'invoice' | 'card' | 'bank_transfer' | 'cash';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  invoice: '請求書払い（後払い・見積なし）',
  card: 'クレジットカード',
  bank_transfer: '銀行振込（前払い）',
  cash: '持込時現金',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  unpaid: '未払い',
  invoiced: '請求済み',
  paid: '支払済み',
};

export interface MemberSession {
  authenticated: boolean;
  member: Member | null;
  csrfToken: string;
  stripeConfigured: boolean;
}

let csrfToken = '';

async function parse(res: Response) {
  const data = await res.json().catch(() => ({}));
  if (!data.ok) {
    throw new Error(data.message || '処理に失敗しました');
  }
  if (data.csrfToken) csrfToken = data.csrfToken;
  return data;
}

export async function fetchMemberSession(): Promise<MemberSession> {
  const res = await fetch('/api/members.php?action=session', { credentials: 'include' });
  const data = await parse(res);
  return data as MemberSession;
}

async function post(action: string, body: Record<string, unknown>) {
  if (!csrfToken) {
    await fetchMemberSession();
  }
  const res = await fetch(`/api/members.php?action=${action}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(body),
  });
  return parse(res);
}

export interface MemberProfileInput {
  company_name: string;
  contact_person: string;
  phone: string;
  shipping_address: string;
}

export async function registerMember(email: string, password: string, profile: MemberProfileInput) {
  return post('register', { email, password, ...profile }) as Promise<{ member: Member }>;
}

export async function loginMember(email: string, password: string) {
  return post('login', { email, password }) as Promise<{ member: Member }>;
}

export async function logoutMember() {
  await post('logout', {});
  csrfToken = '';
}

export async function updateMember(profile: MemberProfileInput) {
  return post('update', { ...profile }) as Promise<{ member: Member }>;
}

export async function requestPasswordReset(email: string) {
  return post('password_reset_request', { email }) as Promise<{ message: string }>;
}

export async function resetPassword(token: string, password: string) {
  return post('password_reset', { token, password }) as Promise<{ member: Member }>;
}

export interface MemberOrder {
  order_number: string;
  status: string;
  desired_delivery_date: string;
  confirmed_delivery_date: string | null;
  quoted_amount_yen: number | null;
  confirmed_amount_yen: number | null;
  payment_method: string;
  payment_status: string;
  created_at: string;
  service_name: string;
}

export async function fetchMemberOrders() {
  // ログイン必須のため POST（CSRF付き）で取得する
  return post('orders', {}) as Promise<{
    orders: MemberOrder[];
    statusLabels: Record<string, string>;
  }>;
}
