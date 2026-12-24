import React, { useEffect, useMemo, useState } from 'react';
import { DeliveryCalendar } from '../../components/orders/DeliveryCalendar';
import {
  PublicService,
  fetchCalendar,
  fetchService,
  fetchSubmitToken,
  rushEarliestWebDate,
  submitOrder,
} from '../../lib/ordersApi';
import { enrichCalendarDays } from '../../lib/calendarDays';
import { computeWeightEstimate } from '../../lib/estimate';
import { EstimatePriceBreakdown } from '../../components/orders/EstimatePriceBreakdown';
import { WeightEstimateNotice } from '../../components/orders/WeightEstimateNotice';
import { formatDeliveryDayLabel } from '../../lib/formatJpDate';
import { NavigateQuery, SiteLocation } from '../../lib/routing';
import { Member, PAYMENT_METHOD_LABELS, PaymentMethod, fetchMemberSession } from '../../lib/memberApi';

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['jpg', 'jpeg', 'png', 'pdf'];
const FACTORY = '〒322-0011 栃木県鹿沼市白桑田515-5（平日8:00〜17:00）';
const inputClass = 'w-full border border-gray-300 p-3 rounded text-base min-h-[48px]';

type Step = 'edit' | 'confirm' | 'done';

interface Props {
  slug: string;
  onNavigate: (loc: SiteLocation, query?: NavigateQuery) => void;
}

const empty = {
  company_name: '',
  contact_person: '',
  contact_name: '',
  phone: '',
  email: '',
  shipping_address: '',
  part_name: '',
  material: '',
  weight_kg: '',
  quantity: '1',
  desired_delivery_date: '',
  delivery_method: 'pickup' as 'pickup' | 'shipping',
  payment_method: 'bank_transfer' as PaymentMethod,
  notes: '',
  privacy_agreed: false,
};

export const ServiceOrderPage: React.FC<Props> = ({ slug, onNavigate }) => {
  const [meta, setMeta] = useState<Awaited<ReturnType<typeof fetchService>> | null>(null);
  const [form, setForm] = useState(empty);
  const [files, setFiles] = useState<File[]>([]);
  const [step, setStep] = useState<Step>('edit');
  const [orderNumber, setOrderNumber] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [faxExt, setFaxExt] = useState('');
  const [submitToken, setSubmitToken] = useState('');
  const [inheritedDateInvalid, setInheritedDateInvalid] = useState(false);
  const [pendingQueryDate, setPendingQueryDate] = useState('');
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    fetchService(slug)
      .then(setMeta)
      .catch((e) => setError(e instanceof Error ? e.message : '読み込みに失敗しました'));
  }, [slug]);

  useEffect(() => {
    fetchMemberSession()
      .then((session) => {
        if (!session.member) return;
        setMember(session.member);
        const m = session.member;
        setForm((prev) => ({
          ...prev,
          company_name: prev.company_name || m.companyName || '',
          contact_name: prev.contact_name || m.contactPerson,
          phone: prev.phone || m.phone,
          email: prev.email || m.email,
          shipping_address: prev.shipping_address || m.shippingAddress,
        }));
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const date = params.get('date');
    const method = params.get('method');
    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setPendingQueryDate(date);
    }
    setForm((prev) => ({
      ...prev,
      ...(method === 'pickup' || method === 'shipping' ? { delivery_method: method } : {}),
    }));
  }, []);

  useEffect(() => {
    if (!meta || !pendingQueryDate) return;
    const method = form.delivery_method;
    const [y, m] = pendingQueryDate.split('-').map((n) => parseInt(n, 10));
    fetchCalendar(slug, y, m, method)
      .then((data) => {
        const days = enrichCalendarDays(data.days, {
          minDeliveryDate: data.minDeliveryDate,
          minRushDate: data.minPickupRushDate,
          deliveryMethod: method,
        });
        const cell = days.find((d) => d.date === pendingQueryDate);
        if (cell?.selectable) {
          setForm((prev) => ({ ...prev, desired_delivery_date: pendingQueryDate }));
          setInheritedDateInvalid(false);
        } else {
          setInheritedDateInvalid(true);
          setForm((prev) => ({ ...prev, desired_delivery_date: '' }));
        }
      })
      .catch(() => setInheritedDateInvalid(true))
      .finally(() => setPendingQueryDate(''));
  }, [meta, pendingQueryDate, form.delivery_method, slug]);

  const service: PublicService | null = meta?.service ?? null;

  const minDeliveryDate = useMemo(() => {
    if (!meta) return '';
    return meta.minDeliveryDateByMethod[form.delivery_method];
  }, [meta, form.delivery_method]);

  const isRushDate = useMemo(() => {
    if (!meta?.pickupRush?.enabled || !form.desired_delivery_date || !minDeliveryDate) {
      return false;
    }
    return form.desired_delivery_date < minDeliveryDate;
  }, [form.desired_delivery_date, meta, minDeliveryDate]);

  const weightEstimate = useMemo(() => {
    if (!service) return null;
    const wt = parseFloat(form.weight_kg);
    const qty = parseInt(form.quantity, 10);
    if (!form.weight_kg.trim() || !Number.isFinite(wt) || wt <= 0 || !Number.isInteger(qty) || qty <= 0) {
      return null;
    }
    return computeWeightEstimate(
      service,
      wt,
      qty,
      isRushDate,
      meta?.pickupRush?.surchargePercent ?? 0
    );
  }, [service, form.weight_kg, form.quantity, isRushDate, meta?.pickupRush?.surchargePercent]);

  const setField = (k: keyof typeof empty, v: string | boolean) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const onDeliveryMethodChange = (method: 'pickup' | 'shipping') => {
    setInheritedDateInvalid(false);
    setForm((prev) => ({
      ...prev,
      delivery_method: method,
      desired_delivery_date: '',
      shipping_address: method === 'pickup' ? '' : prev.shipping_address || member?.shippingAddress || '',
      payment_method: method === 'shipping' && prev.payment_method === 'cash' ? 'bank_transfer' : prev.payment_method,
    }));
  };

  const validate = (): string | null => {
    if (!form.contact_name || !form.phone || !form.email) return 'お名前・電話・メールを入力してください。';
    if (form.delivery_method === 'shipping' && !form.shipping_address.trim()) {
      return '宅配便の場合は返送先住所を入力してください。';
    }
    if (!form.part_name || !form.quantity) return '部品名と個数を入力してください。';
    if (!form.desired_delivery_date) return '希望納品日をカレンダーで選んでください。';
    if (!form.privacy_agreed) return '個人情報の取扱いに同意してください。';
    if (form.payment_method === 'invoice' && !member?.invoicePaymentAllowed) {
      return '請求書払いは、会員登録済みで当社が承認した会社のみご利用いただけます。';
    }
    if (form.payment_method === 'card' && !meta?.stripeConfigured) {
      return 'クレジットカード払いは準備中です。別の支払方法をお選びください。';
    }
    if (form.payment_method === 'cash' && form.delivery_method !== 'pickup') {
      return '現金払いは工場持込の場合のみご利用いただけます。';
    }
    const qty = parseInt(form.quantity, 10);
    if (!qty || qty <= 0) return '個数は正の整数で入力してください。';

    if (service && service.pricePerKgYen > 0) {
      if (form.weight_kg === '') {
        return '見積のため、1個の重量（kg）を入力してください。';
      }
    }
    if (form.weight_kg !== '') {
      const wt = parseFloat(form.weight_kg);
      if (!wt || wt <= 0) return '重量の形式が正しくありません。';
      if (!service) return 'サービス情報を読み込み中です。';
      if (wt > service.maxWeightKg) {
        return 'サイズまたは重量が上限を超えています。お電話（0289-62-0511）でご相談ください。';
      }
    }
    for (const f of files) {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
      if (!ALLOWED.includes(ext)) return '添付は jpg / png / pdf のみ対応です。';
      if (f.size > MAX_FILE_BYTES) return '1ファイル5MB以内にしてください。';
    }
    if (files.length > MAX_FILES) return `添付は${MAX_FILES}ファイルまでです。`;
    return null;
  };

  const goConfirm = async () => {
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    setError('');
    try {
      const token = await fetchSubmitToken();
      setSubmitToken(token);
      setStep('confirm');
      window.scrollTo(0, 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : '確認画面へ進めませんでした');
    }
  };

  const doSubmit = async () => {
    if (submitting) return;
    const msg = validate();
    if (msg) {
      setError(msg);
      setStep('edit');
      return;
    }
    if (!submitToken) {
      setError('送信トークンがありません。確認画面からやり直してください。');
      setStep('edit');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const num = await submitOrder({
        service_slug: slug,
        submit_token: submitToken,
        company_name: form.company_name,
        contact_person: form.contact_person,
        contact_name: form.contact_name,
        phone: form.phone,
        email: form.email,
        shipping_address: form.shipping_address,
        part_name: form.part_name,
        material: form.material,
        weight_kg: form.weight_kg,
        quantity: form.quantity,
        desired_delivery_date: form.desired_delivery_date,
        delivery_method: form.delivery_method,
        payment_method: form.payment_method,
        notes: form.notes,
        privacy_agreed: '1',
        fax_ext: faxExt,
        files,
      });
      setOrderNumber(num);
      setStep('done');
    } catch (e) {
      setError(e instanceof Error ? e.message : '送信に失敗しました');
    } finally {
      setSubmitting(false);
    }
  };

  const webQuote = (service?.pricePerKgYen ?? 0) > 0;

  if (step === 'done') {
    const doneEstimate = weightEstimate;
    return (
      <div className="pt-24 pb-16 max-w-2xl mx-auto px-4 space-y-4">
        <h1 className="text-2xl font-mincho">受付完了</h1>
        <p>
          受付番号: <strong className="text-xl">{orderNumber}</strong>
        </p>
        {doneEstimate && (
          <div className="text-sm bg-emerald-50 border border-emerald-200 rounded-lg p-4">
            <EstimatePriceBreakdown
              estimate={doneEstimate}
              webQuote={webQuote}
              totalClassName="font-bold text-emerald-950 text-lg"
              lineClassName="text-emerald-900 font-mono text-sm"
            />
            <p className="text-xs text-emerald-800 mt-2">お申し込み時の見積です。</p>
          </div>
        )}
        {form.payment_method === 'invoice' ? (
          <p className="text-sm font-semibold text-green-900 bg-green-50 border border-green-200 rounded-lg p-3">
            請求書払いのため、部品をお送り／お持ちください。作業後に金額を確定し、請求書をお送りします。
          </p>
        ) : (
          <>
            <p className="text-gray-700 text-sm leading-relaxed">
              {form.payment_method === 'card'
                ? '申込内容の見積額でクレジットカード決済リンクをメールします。お支払い確認後に部品をお送りください。'
                : form.payment_method === 'cash'
                  ? '申込内容の見積額を、部品お持ち込み時に現金でお支払いください。'
                  : '申込内容の見積額の振込案内をメールします。入金確認後に部品をお送りください。'}
            </p>
            {(form.payment_method === 'card' || form.payment_method === 'bank_transfer') && (
              <p className="text-sm font-semibold text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                {form.payment_method === 'card'
                  ? 'お支払い確認前に部品を送らないでください。'
                  : '入金確認前に部品を送らないでください。'}
              </p>
            )}
          </>
        )}
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-sm space-y-2">
          {form.delivery_method === 'pickup' ? (
            <>
              <p className="font-bold">持込先</p>
              <p>有限会社 櫻井鉄工所</p>
              <p>{FACTORY}</p>
            </>
          ) : (
            <>
              <p className="font-bold">宅配での送付先</p>
              <p>有限会社 櫻井鉄工所</p>
              <p>{FACTORY}</p>
              <p className="text-gray-600">送料はお客様負担となります。返送先は申込時にご記入の住所です。</p>
            </>
          )}
        </div>
        <button type="button" className="text-sm underline min-h-[44px]" onClick={() => onNavigate({ type: 'service', slug, screen: 'intro' })}>
          黒染めトップへ
        </button>
      </div>
    );
  }

  const minPrice = service?.minPriceYen ?? 3000;
  const weightSummary = form.weight_kg ? `${form.weight_kg}kg` : '（未入力）';

  return (
    <div className="pt-24 pb-16 max-w-3xl mx-auto px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-mincho mb-1">黒染めの申込</h1>
      <p className="text-sm text-gray-600 mb-4">必要事項を入力し、確認画面へ進んでください。</p>
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {step === 'confirm' ? (
        <div className="space-y-5 text-sm">
          <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-5 sm:p-6 space-y-4 text-base">
            <p className="text-lg font-bold text-gray-900">お申し込み前のお約束</p>
            <p>
              <span className="text-gray-600 block text-sm">希望納品日</span>
              <strong className="text-xl">{formatDeliveryDayLabel(form.desired_delivery_date)}</strong>
              {isRushDate && meta?.pickupRush && (
                <span className="text-amber-900 text-sm block mt-1 font-medium">
                  特急（枠空き）— 見積に {meta.pickupRush.surchargePercent}% の割増を含みます。
                </span>
              )}
              <span className="text-gray-500 text-xs block">希望日です。部品到着後に確定します。</span>
            </p>
            <p>
              <span className="text-gray-600 block text-sm">受渡方法</span>
              <strong className="text-lg">{form.delivery_method === 'pickup' ? '工場持込・引取' : '宅配便（送料お客様負担）'}</strong>
            </p>
            <p>
              <span className="text-gray-600 block text-sm">料金</span>
              {weightEstimate ? (
                <EstimatePriceBreakdown
                  estimate={weightEstimate}
                  webQuote={webQuote}
                  totalClassName="text-lg font-bold text-gray-900"
                  lineClassName="text-gray-700 text-sm font-mono"
                />
              ) : (
                <>
                  <strong className="text-lg">
                    {form.payment_method === 'invoice'
                      ? '作業後に確定し請求書を発行'
                      : webQuote
                        ? '重量と個数を入力すると見積が表示されます'
                        : '最低料金の目安のみ表示'}
                  </strong>
                  <span className="text-gray-600 text-sm block">最低 {minPrice.toLocaleString()} 円税別／送料別</span>
                </>
              )}
            </p>
            <p>
              <span className="text-gray-600 block text-sm">お支払い</span>
              <strong className="text-lg">{PAYMENT_METHOD_LABELS[form.payment_method]}</strong>
              <span className="text-gray-600 text-sm block">
                {form.payment_method === 'invoice'
                  ? '部品をお送り／お持ちください。作業後に請求書を発行します。'
                  : form.payment_method === 'card'
                    ? '申込時の見積額で決済リンクをメールします。'
                    : form.payment_method === 'cash'
                      ? '申込時の見積額を、持込時に現金でお支払いください。'
                      : '申込時の見積額の振込案内を送ります。'}
              </span>
            </p>
          </div>

          <dl className="bg-white border rounded-lg p-4 space-y-2">
            <div>
              <dt className="text-gray-500">お名前</dt>
              <dd>
                {form.company_name ? `${form.company_name} / ` : ''}
                {form.contact_name}
                {form.contact_person ? `（担当: ${form.contact_person}）` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">連絡先</dt>
              <dd>
                {form.phone} / {form.email}
              </dd>
            </div>
            {form.delivery_method === 'shipping' && (
              <div>
                <dt className="text-gray-500">返送先</dt>
                <dd>{form.shipping_address}</dd>
              </div>
            )}
            <div>
              <dt className="text-gray-500">部品</dt>
              <dd>
                {form.part_name}
                {form.material ? `（${form.material}）` : ''}／1個 {weightSummary}・{form.quantity}個
              </dd>
            </div>
            {form.notes && (
              <div>
                <dt className="text-gray-500">備考</dt>
                <dd>{form.notes}</dd>
              </div>
            )}
            {files.length > 0 && (
              <div>
                <dt className="text-gray-500">添付</dt>
                <dd>{files.map((f) => f.name).join(', ')}</dd>
              </div>
            )}
          </dl>
          <div className="flex flex-col sm:flex-row gap-3">
            <button type="button" onClick={() => setStep('edit')} className="px-4 py-3 border rounded min-h-[48px] text-base" disabled={submitting}>
              戻る
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={doSubmit}
              className="px-6 py-3 bg-black text-white rounded-lg font-semibold disabled:opacity-50 min-h-[48px] text-base"
            >
              {submitting ? '送信中…' : 'この内容で申し込む'}
            </button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-8"
          onSubmit={(e) => {
            e.preventDefault();
            void goConfirm();
          }}
        >
          <input type="text" name="fax_ext" value={faxExt} onChange={(e) => setFaxExt(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />

          {inheritedDateInvalid && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-3">
              リンクから引き継いだ日付は、その日は受付できなくなりました。カレンダーで選び直してください。
            </p>
          )}

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">1. 受渡方法 *</legend>
            <label className={`flex items-center gap-2 border rounded-lg px-4 py-3 min-h-[48px] touch-manipulation ${form.delivery_method === 'pickup' ? 'border-black bg-gray-50' : ''}`}>
              <input type="radio" checked={form.delivery_method === 'pickup'} onChange={() => onDeliveryMethodChange('pickup')} />
              工場持込・引取
            </label>
            <label className={`flex items-center gap-2 border rounded-lg px-4 py-3 min-h-[48px] touch-manipulation ${form.delivery_method === 'shipping' ? 'border-black bg-gray-50' : ''}`}>
              <input type="radio" checked={form.delivery_method === 'shipping'} onChange={() => onDeliveryMethodChange('shipping')} />
              宅配便（送料お客様負担）
            </label>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">2. 希望納品日 *</legend>
            <DeliveryCalendar
              slug={slug}
              deliveryMethod={form.delivery_method}
              value={form.desired_delivery_date}
              minDeliveryDate={minDeliveryDate}
              minPickupRushDate={rushEarliestWebDate(meta?.pickupRush, form.delivery_method) || undefined}
              pickupRushSurchargePercent={meta?.pickupRush?.surchargePercent}
              onChange={(d) => {
                setInheritedDateInvalid(false);
                setField('desired_delivery_date', d);
              }}
            />
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">3. 支払方法 *</legend>
            {(
              [
                {
                  value: 'invoice' as PaymentMethod,
                  note: member?.invoicePaymentAllowed
                    ? '見積なし。部品到着後そのまま加工し、作業後に請求書を出します。'
                    : '登録＋当社の承認済み会員のみ選択できます。',
                  disabled: !member?.invoicePaymentAllowed,
                },
                {
                  value: 'card' as PaymentMethod,
                  note: meta?.stripeConfigured
                    ? '申込時の見積額で決済リンクをメールします。お支払い確認後に部品をお送りください。'
                    : '準備中です。',
                  disabled: !meta?.stripeConfigured,
                },
                {
                  value: 'bank_transfer' as PaymentMethod,
                  note: '申込時の見積額の振込案内を送ります。入金確認後に部品をお送りください。',
                  disabled: false,
                },
                {
                  value: 'cash' as PaymentMethod,
                  note:
                    form.delivery_method === 'pickup'
                      ? '申込時の見積額を、部品お持ち込み時に現金でお支払いください。'
                      : '工場持込の場合のみ選択できます。',
                  disabled: form.delivery_method !== 'pickup',
                },
              ]
            ).map((opt) => (
              <label
                key={opt.value}
                className={`flex items-start gap-2 border rounded-lg px-4 py-3 min-h-[48px] ${form.payment_method === opt.value ? 'border-black bg-gray-50' : ''} ${opt.disabled ? 'opacity-50' : ''}`}
              >
                <input
                  type="radio"
                  className="mt-1"
                  disabled={opt.disabled}
                  checked={form.payment_method === opt.value}
                  onChange={() => setField('payment_method', opt.value)}
                />
                <span>
                  <span className="font-medium">{PAYMENT_METHOD_LABELS[opt.value]}</span>
                  <span className="block text-xs text-gray-600 mt-0.5">{opt.note}</span>
                </span>
              </label>
            ))}
            {!member && (
              <p className="text-sm text-gray-600">
                会員登録すると連絡先が自動入力されます（ゲスト申込も可）。{' '}
                <a className="underline" href="/register" target="_blank" rel="noreferrer">会員登録</a>
                {' / '}
                <a className="underline" href="/login" target="_blank" rel="noreferrer">ログイン</a>
              </p>
            )}
            {member && (
              <p className="text-sm text-gray-600">
                {member.companyName ? `${member.companyName} / ` : ''}{member.contactPerson} 様としてログイン中です。連絡先は自動入力済みです。
              </p>
            )}
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">4. ご連絡先</legend>
            <input required placeholder="お名前 *" className={inputClass} value={form.contact_name} onChange={(e) => setField('contact_name', e.target.value)} />
            <input placeholder="会社名（任意）" className={inputClass} value={form.company_name} onChange={(e) => setField('company_name', e.target.value)} />
            <input placeholder="担当者名（任意）" className={inputClass} value={form.contact_person} onChange={(e) => setField('contact_person', e.target.value)} />
            <input required type="tel" placeholder="電話番号 *" className={inputClass} value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
            <input required type="email" placeholder="メールアドレス *" className={inputClass} value={form.email} onChange={(e) => setField('email', e.target.value)} />
            {form.delivery_method === 'shipping' && (
              <textarea
                required
                placeholder="返送先住所 *"
                className={`${inputClass} min-h-[80px]`}
                rows={2}
                value={form.shipping_address}
                onChange={(e) => setField('shipping_address', e.target.value)}
              />
            )}
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">5. 部品</legend>
            <input required placeholder="部品名 *" className={inputClass} value={form.part_name} onChange={(e) => setField('part_name', e.target.value)} />
            <input placeholder="材質（任意・鉄鋼）" className={inputClass} value={form.material} onChange={(e) => setField('material', e.target.value)} />
            {service && (
              <p className="text-xs text-gray-500">
                受付可能な目安：{service.maxLengthMm}×{service.maxWidthMm}×{service.maxHeightMm}mm まで・1個 {service.maxWeightKg}kg まで（超える場合はお電話ください）。
                料金は重量で計算し、サイズの入力は不要です。
              </p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-sm font-medium text-gray-800 mb-1">
                  1個あたりの重量（kg）
                  {service && service.pricePerKgYen > 0 ? ' *' : '（任意）'}
                </span>
                <input
                  placeholder="例: 2.5"
                  required={!!(service && service.pricePerKgYen > 0)}
                  inputMode="decimal"
                  className={inputClass}
                  value={form.weight_kg}
                  onChange={(e) => setField('weight_kg', e.target.value)}
                />
              </label>
              <label className="block">
                <span className="block text-sm font-medium text-gray-800 mb-1">個数 *</span>
                <input
                  required
                  placeholder="例: 10"
                  inputMode="numeric"
                  className={inputClass}
                  value={form.quantity}
                  onChange={(e) => setField('quantity', e.target.value)}
                />
                <span className="text-xs text-gray-500 mt-1 block">
                  1個でも受付します。少ない場合は最低料金がかかります。
                </span>
              </label>
            </div>
            <WeightEstimateNotice
              estimate={weightEstimate}
              pricePerKgConfigured={(service?.pricePerKgYen ?? 0) > 0}
              paymentMethod={form.payment_method}
            />
          </fieldset>

          <fieldset className="space-y-3 border border-gray-200 rounded-lg p-4 bg-gray-50/50">
            <legend className="font-medium px-1">任意</legend>
            <textarea placeholder="備考（マスキングなど）" className={`${inputClass} bg-white`} rows={2} value={form.notes} onChange={(e) => setField('notes', e.target.value)} />
            <div>
              <label className="block text-sm mb-1 text-gray-600">写真・図面（任意）</label>
              <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" className="text-base" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
            </div>
          </fieldset>

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 min-w-[20px] min-h-[20px]" checked={form.privacy_agreed} onChange={(e) => setField('privacy_agreed', e.target.checked)} />
            <span>
              <button type="button" className="underline" onClick={() => onNavigate({ type: 'legal', doc: 'privacy' })}>
                個人情報の取扱い
              </button>
              および
              <button type="button" className="underline" onClick={() => onNavigate({ type: 'legal', doc: 'tokushoho' })}>
                特定商取引法に基づく表記
              </button>
              に同意します *
            </span>
          </label>

          <button type="submit" className="w-full sm:w-auto bg-black text-white px-8 py-3 min-h-[48px] rounded-lg font-semibold text-base">
            確認画面へ
          </button>
        </form>
      )}
    </div>
  );
};