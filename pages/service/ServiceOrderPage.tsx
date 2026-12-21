import React, { useEffect, useMemo, useState } from 'react';
import { DeliveryCalendar } from '../../components/orders/DeliveryCalendar';
import { ServiceConditions } from '../../components/service/ServiceConditions';
import { fitsInBox } from '../../lib/dimensions';
import { PublicService, fetchService, submitOrder } from '../../lib/ordersApi';
import { SiteLocation } from '../../lib/routing';

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED = ['jpg', 'jpeg', 'png', 'pdf'];

type Step = 'edit' | 'confirm' | 'done';

interface Props {
  slug: string;
  onNavigate: (loc: SiteLocation) => void;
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
  delivery_method: 'shipping' as 'pickup' | 'shipping',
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
    if (!form.contact_name || !form.phone || !form.email || !form.shipping_address) return '申込者情報を入力してください。';
    if (!form.part_name || !form.material) return '部品情報を入力してください。';
    if (!form.desired_delivery_date) return '希望納品日を選択してください。';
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
      <div className="pt-24 pb-16 max-w-2xl mx-auto px-4">
        <h1 className="text-2xl font-mincho mb-4">お申し込みを受け付けました</h1>
        <p className="mb-2">
          受付番号: <strong className="text-lg">{orderNumber}</strong>
        </p>
        <p className="text-gray-600 text-sm leading-relaxed">
          確認メールをお送りしました。確定納品日は部品到着後にご連絡します。到着が遅れた場合は納品日もずれます。
          {service && (
            <>
              {' '}
              最低料金は1ロット {service.minPriceYen.toLocaleString()} 円（税別）・送料別です。
            </>
          )}
        </p>
        <button type="button" className="mt-8 text-sm underline" onClick={() => onNavigate({ type: 'service', slug, screen: 'intro' })}>
          サービス紹介へ戻る
        </button>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-16 max-w-3xl mx-auto px-4 sm:px-6">
      <h1 className="text-2xl sm:text-3xl font-mincho mb-2">お申し込み</h1>
      {service && <p className="text-sm text-gray-600 mb-4">{service.name}</p>}
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      {meta && service && step === 'edit' && (
        <div className="mb-6">
          <ServiceConditions
            service={service}
            cutoffTime={meta.cutoffTime}
            shippingInboundBusinessDays={meta.shippingInboundBusinessDays}
          />
        </div>
      )}

      {step === 'confirm' ? (
        <div className="space-y-4 text-sm">
          <p>以下の内容で送信します。よろしければ「送信する」を押してください。</p>
          <dl className="bg-gray-50 p-4 rounded space-y-2">
            <div><dt className="text-gray-500 inline">お名前／会社: </dt><dd className="inline">{form.company_name || '（個人）'} / {form.contact_name}</dd></div>
            <div><dt className="text-gray-500 inline">連絡先: </dt><dd className="inline">{form.phone} / {form.email}</dd></div>
            <div><dt className="text-gray-500 inline">返送先: </dt><dd className="inline">{form.shipping_address}</dd></div>
            <div><dt className="text-gray-500 inline">部品: </dt><dd className="inline">{form.part_name}（{form.material}） {form.dim_length_mm}×{form.dim_width_mm}×{form.dim_height_mm}mm / {form.weight_kg}kg × {form.quantity}</dd></div>
            <div><dt className="text-gray-500 inline">希望納品日: </dt><dd className="inline">{form.desired_delivery_date}</dd></div>
            <div><dt className="text-gray-500 inline">受渡: </dt><dd className="inline">{form.delivery_method === 'pickup' ? '持込・引取' : '宅配便'}</dd></div>
            {form.notes && <div><dt className="text-gray-500">備考: </dt><dd>{form.notes}</dd></div>}
            {files.length > 0 && <div><dt className="text-gray-500">添付: </dt><dd>{files.map((f) => f.name).join(', ')}</dd></div>}
          </dl>
          <div className="flex gap-3">
            <button type="button" onClick={() => setStep('edit')} className="px-4 py-2 border rounded">戻る</button>
            <button type="button" disabled={submitting} onClick={doSubmit} className="px-4 py-2 bg-black text-white rounded disabled:opacity-50">
              {submitting ? '送信中…' : '送信する'}
            </button>
          </div>
        </div>
      ) : (
        <form className="space-y-8" onSubmit={(e) => { e.preventDefault(); goConfirm(); }}>
          <input type="text" name="fax_ext" value={faxExt} onChange={(e) => setFaxExt(e.target.value)} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden />

          <fieldset className="space-y-3">
            <legend className="font-bold">申込者情報</legend>
            <input placeholder="会社名（個人の方は空欄可）" className="w-full border p-3 rounded" value={form.company_name} onChange={(e) => setField('company_name', e.target.value)} />
            <input required placeholder="担当者名・お名前 *" className="w-full border p-3 rounded" value={form.contact_name} onChange={(e) => setField('contact_name', e.target.value)} />
            <input required placeholder="電話番号 *" className="w-full border p-3 rounded" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
            <input required type="email" placeholder="メールアドレス *" className="w-full border p-3 rounded" value={form.email} onChange={(e) => setField('email', e.target.value)} />
            <textarea required placeholder="返送先住所 *" className="w-full border p-3 rounded" rows={3} value={form.shipping_address} onChange={(e) => setField('shipping_address', e.target.value)} />
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold">部品情報</legend>
            <input required placeholder="部品名 *" className="w-full border p-3 rounded" value={form.part_name} onChange={(e) => setField('part_name', e.target.value)} />
            <input required placeholder="材質 *" className="w-full border p-3 rounded" value={form.material} onChange={(e) => setField('material', e.target.value)} />
            <div className="grid grid-cols-3 gap-2">
              <input required placeholder="長さmm *" inputMode="numeric" className="border p-3 rounded" value={form.dim_length_mm} onChange={(e) => setField('dim_length_mm', e.target.value)} />
              <input required placeholder="幅mm *" inputMode="numeric" className="border p-3 rounded" value={form.dim_width_mm} onChange={(e) => setField('dim_width_mm', e.target.value)} />
              <input required placeholder="高さmm *" inputMode="numeric" className="border p-3 rounded" value={form.dim_height_mm} onChange={(e) => setField('dim_height_mm', e.target.value)} />
            </div>
            {service && (
              <p className="text-xs text-gray-500">
                上限 {service.maxLengthMm}×{service.maxWidthMm}×{service.maxHeightMm}mm（向き変更可）・1個{service.maxWeightKg}kgまで
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="1個重量kg *" className="border p-3 rounded" value={form.weight_kg} onChange={(e) => setField('weight_kg', e.target.value)} />
              <input required placeholder="数量 *" className="border p-3 rounded" value={form.quantity} onChange={(e) => setField('quantity', e.target.value)} />
            </div>
            <div>
              <label className="block text-sm mb-1">写真・図面（任意・jpg/png/pdf・各5MB・{MAX_FILES}件まで）</label>
              <input type="file" multiple accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
            </div>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold">受渡方法</legend>
            <label className="flex items-center gap-2">
              <input type="radio" checked={form.delivery_method === 'pickup'} onChange={() => onDeliveryMethodChange('pickup')} /> 工場持込・引取
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={form.delivery_method === 'shipping'} onChange={() => onDeliveryMethodChange('shipping')} /> 宅配便（送料お客様負担）
            </label>
          </fieldset>

          <fieldset className="space-y-3">
            <legend className="font-bold">希望納品日</legend>
            <p className="text-xs text-gray-600">
              確定納品日は部品到着後にご連絡します。到着が遅れた場合は納品日もずれます。選択した日は希望日であり確定ではありません。
            </p>
            <DeliveryCalendar
              slug={slug}
              deliveryMethod={form.delivery_method}
              value={form.desired_delivery_date}
              minDeliveryDate={minDeliveryDate}
              onChange={(d) => setField('desired_delivery_date', d)}
            />
            <textarea placeholder="備考（マスキング箇所など）" className="w-full border p-3 rounded" rows={3} value={form.notes} onChange={(e) => setField('notes', e.target.value)} />
          </fieldset>

          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={form.privacy_agreed} onChange={(e) => setField('privacy_agreed', e.target.checked)} />
            <span>
              <button type="button" className="underline" onClick={() => onNavigate({ type: 'legal', doc: 'privacy' })}>個人情報の取扱い</button>
              および
              <button type="button" className="underline" onClick={() => onNavigate({ type: 'legal', doc: 'tokushoho' })}>特定商取引法に基づく表記</button>
              に同意します *
            </span>
          </label>

          <button type="submit" className="w-full sm:w-auto bg-black text-white px-8 py-3 rounded">確認画面へ</button>
        </form>
      )}
    </div>
  );
};