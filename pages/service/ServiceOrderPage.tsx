import React, { useEffect, useMemo, useState } from 'react';
import { DeliveryCalendar } from '../../components/orders/DeliveryCalendar';
import { fitsInBox } from '../../lib/dimensions';
import { PublicService, fetchService, submitOrder } from '../../lib/ordersApi';
import { NavigateQuery, SiteLocation } from '../../lib/routing';

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['jpg', 'jpeg', 'png', 'pdf'];
const FACTORY = '〒322-0011 栃木県鹿沼市白桑田515-5（平日8:00〜17:00）';

type Step = 'edit' | 'confirm' | 'done';

interface Props {
  slug: string;
  onNavigate: (loc: SiteLocation, query?: NavigateQuery) => void;
}

const empty = {
  company_name: '',
  contact_name: '',
  phone: '',
  email: '',
  shipping_address: '',
  part_name: '',
  material: '',
  dim_length_mm: '',
  dim_width_mm: '',
  dim_height_mm: '',
  weight_kg: '',
  quantity: '1',
  desired_delivery_date: '',
  delivery_method: 'pickup' as 'pickup' | 'shipping',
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

  useEffect(() => {
    fetchService(slug)
      .then(setMeta)
      .catch((e) => setError(e instanceof Error ? e.message : '読み込みに失敗しました'));
  }, [slug]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const date = params.get('date');
    const method = params.get('method');
    setForm((prev) => ({
      ...prev,
      ...(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { desired_delivery_date: date } : {}),
      ...(method === 'pickup' || method === 'shipping' ? { delivery_method: method } : {}),
    }));
  }, []);

  const service: PublicService | null = meta?.service ?? null;

  const minDeliveryDate = useMemo(() => {
    if (!meta) return '';
    return meta.minDeliveryDateByMethod[form.delivery_method];
  }, [meta, form.delivery_method]);

  const setField = (k: keyof typeof empty, v: string | boolean) => {
    setForm((prev) => ({ ...prev, [k]: v }));
  };

  const onDeliveryMethodChange = (method: 'pickup' | 'shipping') => {
    setForm((prev) => ({
      ...prev,
      delivery_method: method,
      desired_delivery_date: '',
    }));
  };

  const validate = (): string | null => {
    if (!form.contact_name || !form.phone || !form.email || !form.shipping_address) return 'お名前・連絡先・返送先を入力してください。';
    if (!form.part_name || !form.material) return '部品名と材質を入力してください。';
    if (!form.desired_delivery_date) return '希望納品日をカレンダーで選んでください。';
    if (!form.privacy_agreed) return '個人情報の取扱いに同意してください。';
    const l = parseInt(form.dim_length_mm, 10);
    const w = parseInt(form.dim_width_mm, 10);
    const h = parseInt(form.dim_height_mm, 10);
    const wt = parseFloat(form.weight_kg);
    const qty = parseInt(form.quantity, 10);
    if (!l || !w || !h || !wt || !qty) return '寸法・重量・数量は正の数で入力してください。';
    if (!service) return 'サービス情報を読み込み中です。';
    if (!fitsInBox(l, w, h, service.maxLengthMm, service.maxWidthMm, service.maxHeightMm) || wt > service.maxWeightKg) {
      return 'サイズまたは重量が上限を超えています。お電話（0289-62-0511）でご相談ください。';
    }
    for (const f of files) {
      const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
      if (!ALLOWED.includes(ext)) return '添付は jpg / png / pdf のみ対応です。';
      if (f.size > MAX_FILE_BYTES) return '1ファイル5MB以内にしてください。';
    }
    if (files.length > MAX_FILES) return `添付は${MAX_FILES}ファイルまでです。`;
    return null;
  };

  const goConfirm = () => {
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    setError('');
    setStep('confirm');
    window.scrollTo(0, 0);
  };

  const doSubmit = async () => {
    const msg = validate();
    if (msg) {
      setError(msg);
      setStep('edit');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const num = await submitOrder({
        service_slug: slug,
        company_name: form.company_name,
        contact_name: form.contact_name,
        phone: form.phone,
        email: form.email,
        shipping_address: form.shipping_address,
        part_name: form.part_name,
        material: form.material,
        dim_length_mm: form.dim_length_mm,
        dim_width_mm: form.dim_width_mm,
        dim_height_mm: form.dim_height_mm,
        weight_kg: form.weight_kg,
        quantity: form.quantity,
        desired_delivery_date: form.desired_delivery_date,
        delivery_method: form.delivery_method,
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

  if (step === 'done') {
    return (
      <div className="pt-24 pb-16 max-w-2xl mx-auto px-4 space-y-4">
        <h1 className="text-2xl font-mincho">受付完了</h1>
        <p>
          受付番号: <strong className="text-xl">{orderNumber}</strong>
        </p>
        <p className="text-gray-700 text-sm leading-relaxed">
          1〜2営業日以内に見積のご連絡をいたします。部品のお預かり後に納期・金額を確定します。
        </p>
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
        <button type="button" className="text-sm underline" onClick={() => onNavigate({ type: 'service', slug, screen: 'intro' })}>
          黒染めトップへ
        </button>
      </div>
    );
  }

  const minPrice = service?.minPriceYen ?? 3000;

  return (
    <div className="pt-24 pb-16 max-w-3xl mx-auto px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-mincho mb-1">黒染めの申込</h1>
      <p className="text-sm text-gray-600 mb-4">必要事項を入力し、確認画面へ進んでください。</p>
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {step === 'confirm' ? (
        <div className="space-y-5 text-sm">
          <p>内容をご確認のうえ送信してください。</p>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 space-y-2">
            <p>
              <span className="text-gray-600">希望納品日：</span>
              <strong className="text-lg">{form.desired_delivery_date}</strong>
              <span className="text-gray-500 text-xs block">（希望日であり、部品到着後に確定します）</span>
            </p>
            <p>
              <span className="text-gray-600">受渡：</span>
              <strong>{form.delivery_method === 'pickup' ? '工場持込・引取' : '宅配便（送料お客様負担）'}</strong>
            </p>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 space-y-1">
            <p className="font-bold text-black">料金・お支払い</p>
            <p>
              料金は見積連絡後に確定（最低 {minPrice.toLocaleString()} 円税別／1ロット・送料別）
            </p>
            <p>法人：請求書払い／個人・初回：銀行振込前払い（持込時は現金可）</p>
          </div>

          <dl className="bg-white border rounded-lg p-4 space-y-2">
            <div>
              <dt className="text-gray-500">お名前</dt>
              <dd>
                {form.company_name ? `${form.company_name} / ` : ''}
                {form.contact_name}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">連絡先</dt>
              <dd>
                {form.phone} / {form.email}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">返送先</dt>
              <dd>{form.shipping_address}</dd>
            </div>
            <div>
              <dt className="text-gray-500">部品</dt>
              <dd>
                {form.part_name}（{form.material}） {form.dim_length_mm}×{form.dim_width_mm}×{form.dim_height_mm}mm /{' '}
                {form.weight_kg}kg × {form.quantity}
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
          <div className="flex gap-3">
            <button type="button" onClick={() => setStep('edit')} className="px-4 py-2 border rounded">
              戻る
            </button>
            <button type="button" disabled={submitting} onClick={doSubmit} className="px-6 py-2 bg-black text-white rounded disabled:opacity-50">
              {submitting ? '送信中…' : '送信する'}
            </button>
          </div>
        </div>
      ) : (
        <form
          className="space-y-8"
          onSubmit={(e) => {
            e.preventDefault();
            goConfirm();
          }}
        >
          <input type="text" name="fax_ext" value={faxExt} onChange={(e) => setFaxExt(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">1. 受渡方法</legend>
            <label className="flex items-center gap-2 border rounded-lg px-4 py-3">
              <input type="radio" checked={form.delivery_method === 'pickup'} onChange={() => onDeliveryMethodChange('pickup')} />
              工場持込・引取
            </label>
            <label className="flex items-center gap-2 border rounded-lg px-4 py-3">
              <input type="radio" checked={form.delivery_method === 'shipping'} onChange={() => onDeliveryMethodChange('shipping')} />
              宅配便（送料お客様負担）
            </label>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">2. 希望納品日</legend>
            <DeliveryCalendar
              slug={slug}
              deliveryMethod={form.delivery_method}
              value={form.desired_delivery_date}
              minDeliveryDate={minDeliveryDate}
              onChange={(d) => setField('desired_delivery_date', d)}
            />
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">3. ご連絡先</legend>
            <input required placeholder="お名前 *" className="w-full border p-3 rounded" value={form.contact_name} onChange={(e) => setField('contact_name', e.target.value)} />
            <input required placeholder="電話番号 *" className="w-full border p-3 rounded" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
            <input required type="email" placeholder="メールアドレス *" className="w-full border p-3 rounded" value={form.email} onChange={(e) => setField('email', e.target.value)} />
            <textarea required placeholder="返送先住所 *" className="w-full border p-3 rounded" rows={2} value={form.shipping_address} onChange={(e) => setField('shipping_address', e.target.value)} />
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold text-lg">4. 部品</legend>
            <input required placeholder="部品名 *" className="w-full border p-3 rounded" value={form.part_name} onChange={(e) => setField('part_name', e.target.value)} />
            <input required placeholder="材質（鉄鋼） *" className="w-full border p-3 rounded" value={form.material} onChange={(e) => setField('material', e.target.value)} />
            <div className="grid grid-cols-3 gap-2">
              <input required placeholder="長さmm *" inputMode="numeric" className="border p-3 rounded" value={form.dim_length_mm} onChange={(e) => setField('dim_length_mm', e.target.value)} />
              <input required placeholder="幅mm *" inputMode="numeric" className="border p-3 rounded" value={form.dim_width_mm} onChange={(e) => setField('dim_width_mm', e.target.value)} />
              <input required placeholder="高さmm *" inputMode="numeric" className="border p-3 rounded" value={form.dim_height_mm} onChange={(e) => setField('dim_height_mm', e.target.value)} />
            </div>
            {service && (
              <p className="text-xs text-gray-500">
                上限 {service.maxLengthMm}×{service.maxWidthMm}×{service.maxHeightMm}mm・1個{service.maxWeightKg}kgまで
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="1個の重量kg *" className="border p-3 rounded" value={form.weight_kg} onChange={(e) => setField('weight_kg', e.target.value)} />
              <input required placeholder="数量 *" className="border p-3 rounded" value={form.quantity} onChange={(e) => setField('quantity', e.target.value)} />
            </div>
          </fieldset>

          <details className="border border-gray-200 rounded-lg p-4 bg-gray-50/50">
            <summary className="font-medium cursor-pointer">任意の項目（会社名・備考・図面）</summary>
            <div className="mt-4 space-y-3">
              <input placeholder="会社名（任意）" className="w-full border p-3 rounded bg-white" value={form.company_name} onChange={(e) => setField('company_name', e.target.value)} />
              <textarea placeholder="備考（任意・マスキングなど）" className="w-full border p-3 rounded bg-white" rows={2} value={form.notes} onChange={(e) => setField('notes', e.target.value)} />
              <div>
                <label className="block text-sm mb-1 text-gray-600">写真・図面（任意）</label>
                <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
              </div>
            </div>
          </details>

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={form.privacy_agreed} onChange={(e) => setField('privacy_agreed', e.target.checked)} />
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

          <button type="submit" className="w-full sm:w-auto bg-black text-white px-8 py-3 rounded-lg font-semibold">
            確認画面へ
          </button>
        </form>
      )}
    </div>
  );
};